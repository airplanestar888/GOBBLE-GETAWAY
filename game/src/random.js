// GOBBLE GETAWAY: FARMAGEDDON — a tiny seeded random generator.
// One clear job: deterministic randomness, so the same seed always deals the same run
// (the screenshot scenes and any replay depend on it).
(function () {
  'use strict';

  var GG = window.GG || (window.GG = {});

  // Mulberry32: small, fast, good enough for a game, and fully deterministic.
  function createRandom(seed) {
    var state = (seed >>> 0) || 1;
    function next() {
      state = (state + 0x6d2b79f5) >>> 0;
      var t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      next: next,
      range: function (min, max) { return min + next() * (max - min); },
      int: function (min, max) { return Math.floor(next() * (max - min + 1)) + min; },
      pick: function (list) { return list[Math.floor(next() * list.length)]; },
      chance: function (p) { return next() < p; },
    };
  }

  GG.createRandom = createRandom;
})();
