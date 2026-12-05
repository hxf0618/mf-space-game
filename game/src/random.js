// A tiny seeded random stream (mulberry32): the starfield, the asteroid
// belt and the screenshot scenes all draw from it, so the same seed always
// builds the same system.

export function makeRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick a value in [min, max) from a stream. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one item from an array with a stream. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
