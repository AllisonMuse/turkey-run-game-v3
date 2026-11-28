// Gobble Run 3D v3 — a small seeded random number generator.
// The world is generated from a seed so a play-test can replay the exact
// same farm, and so two runs with the same seed build the same track.
// v3 rule: NOTHING in gameplay uses Math.random — every die roll, every
// gust direction, every dog decision comes from a seeded stream, so the
// autopilot replays byte-identical runs and the dossier stays
// deterministic. Each system gets its own stream so one system's rolls
// never shift another's.

function GobbleRandom(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next: next,
    range: function (min, max) { return min + next() * (max - min); },
    int: function (min, max) { return Math.floor(min + next() * (max - min + 1)); },
    pick: function (list) { return list[Math.floor(next() * list.length)]; },
    chance: function (p) { return next() < p; },
    // A child stream, seeded from this one, for one subsystem's rolls.
    fork: function (salt) { return GobbleRandom((state ^ Math.imul(salt, 0x85ebca6b)) >>> 0); },
  };
}

window.GobbleRandom = GobbleRandom;
