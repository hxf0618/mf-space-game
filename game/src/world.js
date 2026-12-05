// The world: the ship, the system, the scan and the mission, stepped
// together one fixed step at a time. Nothing here draws and nothing here
// listens to keys — it is the rules, so the screenshots stage it by playing
// it forward with the same autopilot a player could use.

import { STEP } from './config.js';
import { createShip, stepShip, distanceTo } from './ship.js';
import { createSystem, stepSystem } from './system.js';
import { createScan, stepScan, tryRefuel } from './scan.js';
import { createMission, stepMission, asteroidHit } from './mission.js';

/** A fresh world for a seed: ship parked, system built, log empty. */
export function createWorld(seed) {
  return {
    seed,
    time: 0, // wall time of the world (orbits run on it, even on the title)
    ship: createShip(),
    system: createSystem(seed),
    scan: createScan(),
    mission: createMission(),
    particles: [], // engine sparks and scan motes, drawn only
    lastHitAt: -10, // asteroid hits at most once a second
  };
}

function spawnThrustParticles(world) {
  const ship = world.ship;
  if (!ship.thrusting) return;
  const back = ship.angle + Math.PI;
  for (let i = 0; i < 2; i++) {
    world.particles.push({
      x: ship.x + Math.cos(back) * 14 + (Math.random() - 0.5) * 6,
      y: ship.y + Math.sin(back) * 14 + (Math.random() - 0.5) * 6,
      vx: Math.cos(back) * 60 + (Math.random() - 0.5) * 30,
      vy: Math.sin(back) * 60 + (Math.random() - 0.5) * 30,
      life: 0.4 + Math.random() * 0.2,
      max: 0.6,
      size: 2 + Math.random() * 2,
      colour: Math.random() < 0.5 ? '#ffb347' : '#7ec8ff',
    });
  }
}

function stepParticles(world, dt) {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  if (world.particles.length > 400) world.particles.splice(0, world.particles.length - 400);
}

function checkAsteroidHits(world) {
  const ship = world.ship;
  if (world.time - world.lastHitAt < 1) return;
  for (const rock of world.system.asteroids) {
    if (distanceTo(ship, rock.x, rock.y) < rock.radius + 10) {
      world.lastHitAt = world.time;
      // A glancing blow: knock the ship aside and mark the hull.
      ship.vx += (ship.x - rock.x) * 2;
      ship.vy += (ship.y - rock.y) * 2;
      asteroidHit(world.mission, ship, world.scan);
      return;
    }
  }
}

/**
 * Step the world one fixed step. `drive` is the ship's controls; on the
 * title screen the world idles (orbits turn, nothing else moves).
 */
export function stepWorld(world, drive, dt = STEP) {
  world.time += dt;
  stepSystem(world.system, dt, world.time);
  if (world.mission.phase === 'playing') {
    stepShip(world.ship, drive, dt);
    stepScan(world.scan, world.ship, world.system, world.mission.time, dt);
    tryRefuel(world.scan, world.ship, world.system, world.mission.time);
    checkAsteroidHits(world);
    stepMission(world.mission, world.ship, world.system, world.scan, dt);
  }
  spawnThrustParticles(world);
  stepParticles(world, dt);
}

/** No input: the ship coasts, used on menus and between scenes. */
export function idleDrive() {
  return { steer: 0, thrust: false, brake: false };
}
