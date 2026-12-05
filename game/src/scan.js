// Scanning and the survey log: hold near a world, slow, and the survey
// completes — the find lands in the log, pays credits and data, and can
// change the next move (a fuel cache revealed, a warning about the storm).
// The log is the game's memory: every discovery, timestamped.

import { SCAN_RANGE, SCAN_SPEED_MAX, SCAN_SECONDS, DOCK_RANGE } from './config.js';
import { orbitPosition } from './system.js';
import { distanceTo, shipSpeed, refuel } from './ship.js';

/** A fresh scan state: nothing in progress, an empty log. */
export function createScan() {
  return {
    target: null, // the body being scanned, or null
    progress: 0, // 0..1
    log: [], // { time, text, kind } newest last
    banner: null, // { text, until } shown big when a find lands
    lastTick: 0,
  };
}

/** Add a line to the log, newest last, capped so the panel stays readable. */
export function logLine(scan, time, text, kind = 'info') {
  scan.log.push({ time, text, kind });
  if (scan.log.length > 40) scan.log.shift();
}

function clock(time) {
  const m = Math.floor(time / 60);
  const s = Math.floor(time % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** The nearest unscanned target within scan range, or null. */
export function scanTargetNear(ship, system, time) {
  let best = null;
  let bestD = Infinity;
  for (const body of [...system.worlds, ...system.sites]) {
    if (body.scanned) continue;
    const p = orbitPosition(body, time);
    const d = distanceTo(ship, p.x, p.y) - body.radius;
    if (d < SCAN_RANGE && d < bestD) {
      best = body;
      bestD = d;
    }
  }
  return best;
}

/**
 * Step scanning one fixed step. The survey only advances while the ship is
 * slow and near an unscanned world; drifting away or speeding up stalls it.
 * Completing a survey pays out and may reveal a fuel cache.
 */
export function stepScan(scan, ship, system, time, dt, onFind) {
  const target = scanTargetNear(ship, system, time);
  if (target === null) {
    scan.target = null;
    scan.progress = 0;
    return;
  }
  scan.target = target;
  const speed = shipSpeed(ship);
  if (speed > SCAN_SPEED_MAX) {
    // Too fast: the scan holds, it does not reset.
    return;
  }
  scan.progress += dt / SCAN_SECONDS;
  if (scan.progress >= 1) {
    completeSurvey(scan, ship, system, target, time, onFind);
    scan.target = null;
    scan.progress = 0;
  }
}

function completeSurvey(scan, ship, system, body, time, onFind) {
  body.scanned = true;
  ship.credits += body.credits;
  ship.data += body.data;
  ship.scanned += 1;
  const line = `${clock(time)} — ${body.name}: ${body.find}`;
  logLine(scan, time, line, 'find');
  scan.banner = { text: `DISCOVERY — ${body.name}: ${body.resource}  +${body.credits} CR`, until: time + 4 };
  // A find can change the next move: reveal the fuel cache it marks.
  for (const cache of system.caches) {
    if (cache.revealedBy === body.id && !cache.revealed) {
      cache.revealed = true;
      logLine(scan, time, `${clock(time)} — Nav update: fuel cache plotted on the map.`, 'nav');
    }
  }
  if (onFind) onFind(body);
}

/**
 * Docking: at Beacon Home (beside Aurel's orbit start) or at a revealed
 * fuel cache, the tank fills. Returns the fuel taken, 0 when out of range.
 */
export function tryRefuel(scan, ship, system, time) {
  // Beacon Home sits just off Aurel's orbit, at a fixed bearing.
  const home = { x: 900, y: -90 };
  if (distanceTo(ship, home.x, home.y) < DOCK_RANGE && ship.fuel < 100) {
    const taken = refuel(ship, 100);
    if (taken >= 5) logLine(scan, time, `${clock(time)} — Docked at Beacon Home: tank refilled (+${taken.toFixed(0)} fuel).`, 'nav');
    return taken;
  }
  for (const cache of system.caches) {
    if (!cache.revealed || cache.used) continue;
    const p = orbitPosition(cache, time);
    if (distanceTo(ship, p.x, p.y) < DOCK_RANGE && ship.fuel < 100) {
      cache.used = true;
      const taken = refuel(ship, cache.fuel);
      logLine(scan, time, `${clock(time)} — Fuel cache tapped: +${taken.toFixed(0)} fuel.`, 'nav');
      return taken;
    }
  }
  return 0;
}

/** Beacon Home's fixed position, for the renderer and the autopilot. */
export function beaconHomePosition() {
  return { x: 900, y: -90 };
}
