// The star system: the star, its worlds on their orbits, the derelict, the
// anomaly, the asteroid belt and the drifting ion storm. Everything moves on
// fixed orbits, so the map is the same every run and the player learns it.

import {
  WORLDS, SITES, FUEL_CACHES, ASTEROID_BELT, STORM,
  SUN_RADIUS, SUN_HEAT_RANGE,
} from './config.js';
import { makeRandom, range } from './random.js';

/** Build the system for a seed: world positions, belt rocks, starfield. */
export function createSystem(seed) {
  const random = makeRandom(seed);
  const worlds = WORLDS.map((w) => ({
    ...w,
    scanned: false,
    // Jitter the starting angle a little so seeds differ, orbits stay fixed.
    angle: w.angle + (random() - 0.5) * 0.08,
  }));
  const sites = SITES.map((s) => ({
    ...s,
    scanned: false,
    angle: s.angle + (random() - 0.5) * 0.08,
  }));
  const caches = FUEL_CACHES.map((c) => ({
    ...c,
    revealed: false,
    used: false,
    angle: c.angle + (random() - 0.5) * 0.08,
  }));
  const asteroids = [];
  for (let i = 0; i < ASTEROID_BELT.count; i++) {
    const a = range(random, 0, Math.PI * 2);
    const r = range(random, ASTEROID_BELT.inner, ASTEROID_BELT.outer);
    asteroids.push({
      x: Math.cos(a) * r, y: Math.sin(a) * r,
      radius: range(random, 3, 9),
      spin: range(random, -1, 1),
      angle: range(random, 0, Math.PI * 2),
      orbitSpeed: range(random, 0.004, 0.009) * (random() < 0.5 ? 1 : -1),
      orbitAngle: a,
      orbitRadius: r,
    });
  }
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: range(random, -4200, 4200), y: range(random, -4200, 4200),
      size: range(random, 0.6, 2.2),
      twinkle: range(random, 0, Math.PI * 2),
      warm: random() < 0.25,
    });
  }
  const storm = { ...STORM, drift: 0 };
  return { worlds, sites, caches, asteroids, stars, storm };
}

/** Where a body on a circular orbit is right now. */
export function orbitPosition(body, time) {
  const a = body.angle + body.speed * time;
  return { x: Math.cos(a) * body.orbit, y: Math.sin(a) * body.orbit };
}

/** Step the system: planets along their orbits, the storm drifting. */
export function stepSystem(system, dt, time) {
  for (const rock of system.asteroids) {
    rock.orbitAngle += rock.orbitSpeed * dt;
    rock.angle += rock.spin * dt;
    rock.x = Math.cos(rock.orbitAngle) * rock.orbitRadius;
    rock.y = Math.sin(rock.orbitAngle) * rock.orbitRadius;
  }
  system.storm.drift += dt * 6;
  system.storm.x = STORM.x + Math.sin(system.storm.drift * 0.05) * 120;
  system.storm.y = STORM.y + Math.cos(system.storm.drift * 0.04) * 90;
}

/** Every surveyable target: worlds first, then sites. */
export function surveyTargets(system) {
  return [...system.worlds, ...system.sites];
}

/** Distance from the ship to the star. */
export function distanceToStar(ship) {
  return Math.hypot(ship.x, ship.y);
}

/** True while the ship is inside the star's cooking range. */
export function inSunHeat(ship) {
  return distanceToStar(ship) < SUN_HEAT_RANGE;
}

/** True while the ship is inside the ion storm. */
export function inStorm(ship, system) {
  return Math.hypot(ship.x - system.storm.x, ship.y - system.storm.y) < system.storm.radius;
}
