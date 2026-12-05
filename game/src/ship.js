// One survey ship: Newtonian thrust and drift, a hull, a fuel tank and a
// hold full of whatever the survey found. Steering is the angle, thrust is
// the only way to change velocity, and the drag is light enough that every
// burn keeps coasting — routes are decisions, not reflexes.

import {
  SHIP_THRUST, SHIP_TURN, SHIP_DRAG, SHIP_MAX_SPEED,
  FUEL_BURN, BRAKE_BURN, START_FUEL, START_HULL,
} from './config.js';

/** A fresh ship, parked beside Beacon Home at the inner edge. */
export function createShip() {
  return {
    x: 900, y: 120,
    vx: 0, vy: 0,
    angle: Math.PI / 2, // nose pointing "up" the map, away from the star
    thrusting: false,
    braking: false,
    fuel: START_FUEL,
    hull: START_HULL,
    credits: 0,
    data: 0,
    scanned: 0, // worlds and sites surveyed
  };
}

function clampSpeed(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }
}

/**
 * Step the ship one fixed step. `drive` is { steer (-1..1), thrust, brake }.
 * Returns true while the main engine is burning.
 */
export function stepShip(ship, drive, dt) {
  ship.angle += drive.steer * SHIP_TURN * dt;
  ship.thrusting = false;
  ship.braking = false;
  if (drive.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP_THRUST * dt;
    ship.vy += Math.sin(ship.angle) * SHIP_THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL_BURN * dt);
    ship.thrusting = true;
  }
  if (drive.brake) {
    // Retro burn: thrust against the velocity, cheap and slow.
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1 && ship.fuel > 0) {
      const k = Math.min(1, (SHIP_THRUST * 0.8 * dt) / speed);
      ship.vx -= ship.vx * k;
      ship.vy -= ship.vy * k;
      ship.fuel = Math.max(0, ship.fuel - BRAKE_BURN * dt);
      ship.braking = true;
    }
  }
  // Light drag: the ship keeps most of its drift, but never forever.
  const drag = Math.max(0, 1 - SHIP_DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  clampSpeed(ship);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  return ship.thrusting;
}

/** Current speed, for the HUD and the scan's "too fast" rule. */
export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

/** Distance from the ship to a point. */
export function distanceTo(ship, x, y) {
  return Math.hypot(ship.x - x, ship.y - y);
}

/** Refuel at a dock or a cache: returns the fuel actually taken. */
export function refuel(ship, amount) {
  const room = START_FUEL - ship.fuel;
  const taken = Math.min(room, amount);
  ship.fuel += taken;
  return taken;
}
