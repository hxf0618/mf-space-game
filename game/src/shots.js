// Staged scenes for screenshots (?shot=title|orbit|survey|complete). Each
// one plays the real rules forward from a fresh world for a fixed stretch,
// the ship steered by the same autopilot logic a player could follow, so
// the frame is what real play looks like and the same seed always gives the
// same frame. Nothing here draws: the game's own renderer draws the staged
// state.

import { STEP, SCAN_RANGE } from './config.js';
import { createWorld, stepWorld, idleDrive } from './world.js';
import { orbitPosition } from './system.js';
import { beaconHomePosition } from './scan.js';
import { distanceTo, shipSpeed } from './ship.js';
import { launchMission } from './mission.js';

/**
 * Steer the ship toward a point: turn to face it, thrust when roughly
 * aligned, brake when close and fast. Returns a drive for one step.
 */
export function autopilotDrive(world, targetX, targetY) {
  const ship = world.ship;
  const dx = targetX - ship.x;
  const dy = targetY - ship.y;
  const dist = Math.hypot(dx, dy);
  const wantAngle = Math.atan2(dy, dx);
  let diff = wantAngle - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 2.2));
  // Slow down as we arrive: desired speed grows with distance.
  const desired = Math.min(240, Math.max(0, dist * 0.55));
  const speed = shipSpeed(ship);
  const aligned = Math.abs(diff) < 0.5;
  return {
    steer,
    thrust: aligned && speed < desired && dist > 40,
    brake: speed > desired + 25,
  };
}

/** The next survey target: nearest unscanned world or site. */
function nextTarget(world) {
  const ship = world.ship;
  let best = null;
  let bestD = Infinity;
  for (const body of [...world.system.worlds, ...world.system.sites]) {
    if (body.scanned) continue;
    const p = orbitPosition(body, world.time);
    const d = distanceTo(ship, p.x, p.y);
    if (d < bestD) {
      best = body;
      bestD = d;
    }
  }
  return best;
}

/**
 * One autopilot step: refuel when low, otherwise fly to the nearest
 * unscanned world, brake into scan range and hold still until the survey
 * completes, then move on.
 */
function autopilotStep(world) {
  const ship = world.ship;
  const mission = world.mission;
  if (mission.phase !== 'playing') return idleDrive();
  // Refuel when the tank is low and a dock is the sensible move.
  if (ship.fuel < 28) {
    const home = beaconHomePosition();
    if (distanceTo(ship, home.x, home.y) < 60) return idleDrive();
    return autopilotDrive(world, home.x, home.y);
  }
  const target = nextTarget(world);
  if (!target) return idleDrive();
  const p = orbitPosition(target, world.time);
  const d = distanceTo(ship, p.x, p.y) - target.radius;
  if (d < SCAN_RANGE * 0.7 && shipSpeed(ship) < 40) {
    // In range and slow: hold position and let the scan finish.
    return { steer: 0, thrust: false, brake: shipSpeed(ship) > 15 };
  }
  // Approach a standoff point just outside the body, on the ship's side.
  const approach = 1.0;
  const ax = p.x + ((ship.x - p.x) / Math.max(1, d + target.radius)) * (target.radius + 60) * approach;
  const ay = p.y + ((ship.y - p.y) / Math.max(1, d + target.radius)) * (target.radius + 60) * approach;
  return autopilotDrive(world, ax, ay);
}

/** Run `seconds` of real play with the autopilot flying. */
function play(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    if (world.mission.phase === 'complete' || world.mission.phase === 'failed') break;
    stepWorld(world, autopilotStep(world), STEP);
  }
}

/**
 * Stage one scene. `name` is title, orbit, survey or complete; `seed`
 * fixes the random stream. Returns the world, ready for the renderer.
 */
export function stageShot(name, seed) {
  const world = createWorld(seed);
  if (name === 'title') {
    // The whole system on screen, the title over it.
    world.time = 12;
    return world;
  }
  launchMission(world.mission, world.scan);
  if (name === 'orbit') {
    // Mid-flight: one world surveyed, the ship braking into scan range of
    // the next, the log already holding a discovery.
    play(world, 45);
    return world;
  }
  if (name === 'survey') {
    // Deep in the survey: several worlds mapped, a fuel cache revealed,
    // the log full of finds.
    play(world, 75);
    return world;
  }
  // complete: the autopilot flies the whole survey until the quota lands.
  play(world, 900);
  return world;
}
