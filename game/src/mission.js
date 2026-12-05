// The mission: a clock, a data quota, and the win/lose line. Survey enough
// of the system before the clock runs out; run dry or break the hull and
// the Kestrel never comes home. The mission never ends mid-sentence: the
// summary screen shows what the survey found.

import { MISSION_SECONDS, DATA_QUOTA, SUN_HEAT_DPS, STORM_DAMAGE, ASTEROID_HIT_DAMAGE } from './config.js';import { inSunHeat, inStorm } from './system.js';
import { logLine } from './scan.js';

/** A fresh mission: the clock running, nothing surveyed yet. */
export function createMission() {
  return {
    phase: 'title', // title | playing | complete | failed
    time: 0, // seconds since launch
    failReason: '',
    warnedFuel: false,
    warnedTime: false,
    warnedHull: false,
  };
}

/** Start the mission: launch from Beacon Home. */
export function launchMission(mission, scan) {
  mission.phase = 'playing';
  mission.time = 0;
  logLine(scan, 0, '00:00 — Kestrel away from Beacon Home. Survey the system.', 'nav');
  logLine(scan, 0, `00:00 — Objective: ${DATA_QUOTA} survey data before the clock runs out.`, 'nav');
}

/**
 * Step the mission one fixed step: the clock, the hazards, the warnings,
 * and the win/lose checks. Returns nothing; the phase says what happened.
 */
export function stepMission(mission, ship, system, scan, dt) {
  if (mission.phase !== 'playing') return;
  mission.time += dt;

  // The star cooks the hull; the storm batters it.
  if (inSunHeat(ship)) {
    ship.hull = Math.max(0, ship.hull - SUN_HEAT_DPS * dt);
    if (!mission.warnedHull) {
      logLine(scan, mission.time, '— Warning: hull temperature critical near the star.', 'warn');
      mission.warnedHull = true;
    }
  }
  if (inStorm(ship, system)) {
    ship.hull = Math.max(0, ship.hull - STORM_DAMAGE * dt);
  }
  // Asteroid hits are checked by the world (they need the rock's position).

  // Warnings, once each.
  if (ship.fuel < 20 && !mission.warnedFuel) {
    logLine(scan, mission.time, '— Warning: fuel low. Return to Beacon Home or find a cache.', 'warn');
    mission.warnedFuel = true;
  }
  if (MISSION_SECONDS - mission.time < 120 && !mission.warnedTime) {
    logLine(scan, mission.time, '— Two minutes left on the mission clock.', 'warn');
    mission.warnedTime = true;
  }

  // The ends.
  if (ship.hull <= 0) {
    mission.phase = 'failed';
    mission.failReason = 'Hull lost — the Kestrel broke apart.';
    logLine(scan, mission.time, '— Hull failure. Mission lost.', 'warn');
    return;
  }
  if (ship.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 5) {
    mission.phase = 'failed';
    mission.failReason = 'Out of fuel, adrift — the Kestrel never came home.';
    logLine(scan, mission.time, '— Fuel exhausted. Adrift.', 'warn');
    return;
  }
  if (ship.data >= DATA_QUOTA) {
    mission.phase = 'complete';
    logLine(scan, mission.time, '— Survey quota reached. The system is mapped.', 'find');
    return;
  }
  if (mission.time >= MISSION_SECONDS) {
    mission.phase = 'failed';
    mission.failReason = 'The clock ran out with the survey unfinished.';
    logLine(scan, mission.time, '— Mission clock expired.', 'warn');
  }
}

/** Apply an asteroid hit: hull damage and a log line. */
export function asteroidHit(mission, ship, scan) {
  ship.hull = Math.max(0, ship.hull - ASTEROID_HIT_DAMAGE);
  logLine(scan, mission.time, '— Asteroid strike! Hull damaged.', 'warn');
}

/** Seconds left on the mission clock. */
export function timeLeft(mission) {
  return Math.max(0, MISSION_SECONDS - mission.time);
}

/** The mission score: data first, then credits, then hull kept. */
export function missionScore(ship) {
  return Math.round(ship.data * 10 + ship.credits + ship.hull);
}
