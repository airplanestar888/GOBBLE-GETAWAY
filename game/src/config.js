// GOBBLE GETAWAY: FARMAGEDDON — tuning constants.
// One clear job: every number the game balances on lives here, so a tune is one edit.
(function () {
  'use strict';

  var GG = window.GG || (window.GG = {});

  GG.CONFIG = {
    // Lanes: three of them, turkey runs down the middle one by default.
    LANES: [-2.2, 0, 2.2],
    LANE_COUNT: 3,

    // The run: 1600 m from the farmyard gate to the kitchen back door.
    ESCAPE_DISTANCE: 1600,
    START_HEARTS: 3,

    // Speed in metres per second: starts gentle, ends frantic.
    SPEED_START: 8,
    SPEED_END: 16,
    DASH_MULTIPLIER: 1.6,
    DASH_SECONDS: 1.2,
    DASH_COOLDOWN: 3.0,

    // The farmer chase: distance in metres behind the turkey.
    FARMER_START: 25,
    FARMER_MAX: 30,
    FARMER_HIT_CLOSER: 4,
    FARMER_PICKUP_FARTHER: 0.6,
    FARMER_NEAR_MISS_FARTHER: 1.0,
    FARMER_DRIFT_CLOSER_PER_SECOND: 0.22,
    FARMER_BURST_FARTHER: 15,

    // Gobble Burst meter: 0..100, full means the farmer eats feathers.
    METER_MAX: 100,
    METER_FEATHER: 20,
    METER_CORN: 8,

    // Scoring.
    SCORE_FEATHER: 50,
    SCORE_CORN: 25,
    SCORE_PER_METRE: 1,
    COMBO_STEP: 8,
    COMBO_MAX: 3,

    // Jump / slide feel.
    JUMP_VELOCITY: 9.5,
    GRAVITY: -26,
    SLIDE_SECONDS: 0.7,

    // Hit feedback.
    INVULNERABLE_SECONDS: 1.5,
    HIT_SHAKE: 0.5,

    // Spawning: rows of obstacles ahead of the turkey.
    SPAWN_AHEAD: 78,
    ROW_GAP_MIN: 13,
    ROW_GAP_MAX: 19,

    // The four zones, by distance along the run.
    ZONES: [
      { name: 'FARMYARD', from: 0, sky: 0x7fb2e0, fog: 0xd8e6b8, ground: 0x6b8f3e, light: 0xffe9b8 },
      { name: 'CORNFIELD', from: 400, sky: 0xe8b96a, fog: 0xe8d9a0, ground: 0xa8823f, light: 0xffd98a },
      { name: 'THE BARN', from: 800, sky: 0x241811, fog: 0x4a3520, ground: 0x6b4a26, light: 0xffb45e },
      { name: 'KITCHEN NIGHTMARE', from: 1200, sky: 0x2a160c, fog: 0x6b3a1c, ground: 0x8a4a3a, light: 0xff8a3d },
    ],

    // Camera: third person, behind and above the turkey.
    CAMERA_HEIGHT: 4.6,
    CAMERA_BACK: 8.8,
    CAMERA_LOOK_AHEAD: -9,

    BEST_KEY: 'gobble-getaway-best',
  };
})();
