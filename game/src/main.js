// Starfall Survey — the fixed-step loop and screen state. Title, playing,
// paused, and the mission summary. `?shot=title|orbit|survey|complete&seed=N`
// stages a deterministic screenshot scene instead of starting the game.

import { STEP, VIEW_W, VIEW_H } from './config.js';
import { createWorld, stepWorld, idleDrive } from './world.js';
import { createCamera, render } from './render.js';
import { attachInput, readDrive, takePressed, takeClick, scanHeld } from './input.js';
import { createAudio, startAudio, setThrustHum, playScanPing, playDiscovery, playAlarm, toggleMute } from './audio.js';
import { launchMission } from './mission.js';
import { stageShot, autopilotDrive } from './shots.js';
import { orbitPosition } from './system.js';
import { distanceTo } from './ship.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Keep the game's 1280x720 framing: letterbox by scaling the view.
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (window.innerWidth - VIEW_W * scale) / 2, dpr * (window.innerHeight - VIEW_H * scale) / 2);
}

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 7) || 7;
const frozen = shotName !== null && params.get('freeze') === '1'; // staged stills: render, never step

let world;
let screen; // title | playing | paused | complete | failed
let camera = createCamera();
let input = attachInput(canvas);
let audio = createAudio();
let beacon = null;
let lastPingAt = 0;
let lastScanTarget = null;
let lastAlarmAt = -10;

if (shotName) {
  world = stageShot(shotName, seed);
  screen = shotName === 'title' ? 'title' : world.mission.phase === 'playing' ? 'playing' : world.mission.phase;
  // The camera eases onto the ship over frames; for a still shot, snap it.
  camera.x = world.ship.x;
  camera.y = world.ship.y;
  camera.zoom = 0.85;
  if (shotName === 'title') {
    camera.x = 0;
    camera.y = 0;
    camera.zoom = 0.15;
  }
} else {
  world = createWorld(seed);
  screen = 'title';
}

fitCanvas();
window.addEventListener('resize', fitCanvas);

// A staged still renders once right away, so the frame exists even where
// requestAnimationFrame never fires (headless screenshots).
if (frozen) render(ctx, world, camera, screen, beacon);

/** The ship flies to the player's nav beacon on its own. */
function beaconDrive() {
  if (!beacon) return null;
  if (distanceTo(world.ship, beacon.x, beacon.y) < 30) {
    beacon = null;
    return null;
  }
  return autopilotDrive(world, beacon.x, beacon.y);
}

let last = performance.now();
let accumulator = 0;

function frame(now) {
  if (frozen) {
    render(ctx, world, camera, screen, beacon);
    return; // one still frame: the staged scene, exactly as staged
  }
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const pressed = takePressed(input);
  if (pressed.has('KeyM')) toggleMute(audio);
  if (pressed.has('KeyP') && screen === 'playing') screen = 'paused';
  else if (pressed.has('KeyP') && screen === 'paused') screen = 'playing';
  if (pressed.has('KeyR') && screen !== 'title') {
    world = createWorld(seed);
    screen = 'title';
    beacon = null;
  }

  const clicked = takeClick(input);
  if (clicked) {
    startAudio(audio);
    if (screen === 'title') {
      launchMission(world.mission, world.scan);
      screen = 'playing';
    } else if (screen === 'playing') {
      // Drop a nav beacon where the player clicked (world coordinates).
      const rect = canvas.getBoundingClientRect();
      const scale = Math.min(rect.width / VIEW_W, rect.height / VIEW_H);
      const ox = (rect.width - VIEW_W * scale) / 2;
      const oy = (rect.height - VIEW_H * scale) / 2;
      const mx = (input.mouse.x - rect.left - ox) / scale;
      const my = (input.mouse.y - rect.top - oy) / scale;
      beacon = {
        x: camera.x + (mx - VIEW_W / 2) / camera.zoom,
        y: camera.y + (my - VIEW_H / 2) / camera.zoom,
      };
    }
  }
  if (pressed.has('Enter') && screen === 'title') {
    startAudio(audio);
    launchMission(world.mission, world.scan);
    screen = 'playing';
  }

  if (screen === 'playing') {
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const keys = readDrive(input);
      const auto = keys.thrust || keys.brake || keys.steer !== 0 ? null : beaconDrive();
      const drive = auto ?? keys;
      stepWorld(world, drive, STEP);
      // Scan ping while a survey is running.
      if (world.scan.target && world.mission.time - lastPingAt > 1) {
        lastPingAt = world.mission.time;
        playScanPing(audio);
      }
      if (world.scan.target !== lastScanTarget) {
        if (world.scan.target === null && lastScanTarget && lastScanTarget.scanned) playDiscovery(audio);
        lastScanTarget = world.scan.target;
      }
      if ((world.ship.fuel < 20 || world.ship.hull < 30) && world.mission.time - lastAlarmAt > 3) {
        lastAlarmAt = world.mission.time;
        playAlarm(audio);
      }
      setThrustHum(audio, world.ship.thrusting, STEP);
      if (world.mission.phase === 'complete') screen = 'complete';
      if (world.mission.phase === 'failed') screen = 'failed';
    }
  } else if (screen === 'title') {
    // The system idles behind the title: orbits turn, nothing else moves.
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      stepWorld(world, idleDrive(), STEP);
    }
  }

  render(ctx, world, camera, screen, beacon);
  status.textContent = screen === 'playing'
    ? `Fuel ${Math.floor(world.ship.fuel)}, hull ${Math.floor(world.ship.hull)}, ${world.ship.credits} credits, data ${world.ship.data} of 100, ${Math.floor(world.mission.time)} seconds in.`
    : screen === 'title'
      ? 'Starfall Survey. Press Enter to launch.'
      : screen === 'paused'
        ? 'Paused.'
        : `Mission ${screen}.`;
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
