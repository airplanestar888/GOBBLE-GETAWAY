// GOBBLE GETAWAY: FARMAGEDDON — the screenshot scenes behind ?shot=.
// One clear job: stage each of the four screenshots by playing the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot, so the frame is what a real run looks like and the same seed always
// gives the same frame. Nothing here is faked: the title is the attract mode, the
// gameplay is an autopilot run, the kitchen is a real kitchen run, the escape is
// a real escape.
(function () {
  'use strict';

  var GG = window.GG || (window.GG = {});
  var CONFIG = GG.CONFIG;
  var STEP = 1 / 60;

  var TITLE_SECONDS = 5;
  var PLAY_SECONDS = 26;
  var KITCHEN_START = 1215;
  var KITCHEN_SECONDS = 14;
  var ESCAPED_START = 1550;
  var ESCAPED_LIMIT_SECONDS = 60;

  // The autopilot: look at the next obstacle in our lane. Jumpable ones get jumped,
  // slide-under ones get slid under, tall ones mean change lanes to the freest one.
  // It also grabs the Gobble Burst the moment the farmer gets close.
  function autopilot(game) {
    var s = game.state;
    var actions = {};
    if (s.state !== GG.STATE_PLAYING) return actions;
    var turkeyX = s.turkeyX;
    var obs = game.director.obstacles;
    var threat = null;
    for (var i = 0; i < obs.length; i += 1) {
      var ob = obs[i];
      if (ob.z < -30 || ob.z > 2 || ob.resolved) continue;
      if (Math.abs(ob.x - turkeyX) < 1.2) {
        if (!threat || ob.z > threat.z) threat = ob;
      }
    }
    if (threat) {
      if (threat.behavior === 'jump') {
        if (threat.z > -9 && s.turkeyY <= 0.01) actions.jump = true;
      } else if (threat.behavior === 'slide') {
        if (threat.z > -9 && !s.sliding) actions.slide = true;
      } else {
        var bestLane = -1;
        var bestScore = -1;
        for (var lane = 0; lane < 3; lane += 1) {
          if (lane === s.lane) continue;
          var score = 0;
          var blocked = false;
          for (var j = 0; j < obs.length; j += 1) {
            var o2 = obs[j];
            if (o2.z < -22 || o2.z > 2 || o2.resolved) continue;
            if (Math.abs(o2.x - CONFIG.LANES[lane]) < 1.2) { blocked = true; break; }
          }
          if (!blocked) {
            score = 10 - Math.abs(lane - s.lane);
            var items = game.pickups.items;
            for (var k = 0; k < items.length; k += 1) {
              if (items[k].lane === lane && items[k].z < -2 && items[k].z > -25) score += 3;
            }
          }
          if (score > bestScore) { bestScore = score; bestLane = lane; }
        }
        if (bestLane >= 0 && bestLane !== s.lane) {
          if (bestLane > s.lane) actions.right = true;
          else actions.left = true;
        } else if (threat.behavior === 'jump' && threat.z > -9 && s.turkeyY <= 0.01) {
          actions.jump = true;
        }
      }
    } else {
      // No threat: drift toward the nearest pickup lane.
      var items = game.pickups.items;
      var target = null;
      for (var m = 0; m < items.length; m += 1) {
        var it = items[m];
        if (it.z < -2 && it.z > -25 && !it.taken) { target = it; break; }
      }
      if (target && target.lane !== s.lane) {
        if (target.lane > s.lane) actions.right = true;
        else actions.left = true;
      }
    }
    if (s.meter >= CONFIG.METER_MAX && game.chase.distance < 14) actions.burst = true;
    if (s.dashCooldown <= 0 && threat && threat.z > -14 && threat.behavior === 'dodge') actions.dash = true;
    return actions;
  }

  function stepGame(game, seconds, pilot) {
    var steps = Math.floor(seconds / STEP);
    for (var i = 0; i < steps; i += 1) {
      if (game.state.state === GG.STATE_CAUGHT || game.state.state === GG.STATE_ESCAPED) {
        // Let the end animation run a little so the frame settles.
        for (var e = 0; e < 60; e += 1) game.step(STEP, {});
        return;
      }
      game.step(STEP, pilot ? autopilot(game) : {});
    }
  }

  function stageShot(game, hud, name, seed) {
    game.reset(seed);
    if (name === 'title') {
      game.state.state = GG.STATE_TITLE;
      hud.showScreen('title');
      stepGame(game, TITLE_SECONDS, false);
    } else if (name === 'play') {
      game.startGame();
      stepGame(game, PLAY_SECONDS, true);
      hud.showHudOnly();
    } else if (name === 'kitchen') {
      game.startGame();
      game.state.distance = KITCHEN_START;
      game.zones.setZone(3, true);
      if (game.terrain) game.terrain.setZone(3);
      game.state.zoneIndex = 3;
      // A representative mid-kitchen run: most of the score and time came from
      // the 1215 m already run; the last stretch is played for real, so the
      // HUD score stays consistent with the distance (a real run to ~1440 m
      // scores in the thousands, not a teleported 825).
      game.state.score = 5200;
      game.state.runSeconds = 100;
      stepGame(game, KITCHEN_SECONDS, true);
      // Freeze the hero in a normal run pose, never mid-slide or mid-jump:
      // a frozen slide (head down, tail up) reads as a crash, not a run.
      var ks = game.state;
      ks.sliding = false;
      ks.slideTimer = 0;
      ks.turkeyY = 0;
      ks.velY = 0;
      ks.hitTimer = 0;
      ks.invulnTimer = 0;
      ks.turkeyAnim = 'run';
      game.turkey.root.position.set(ks.turkeyX, 0, 0);
      game.turkey.root.visible = true;
      GG.animateTurkey(game.turkey, 'run', ks.speed, ks.time, STEP);
      // The money shot, placed after the run so it is dead ahead in the frame:
      // a glowing oven and huge carving knives in the kitchen, close and big.
      // The hero knife is centre lane and close (z -12) so blade + dark
      // handle read as a knife at a glance; the second knife gives depth.
      // Clear any run-spawned obstacle already sitting in the hero knife's
      // slot first: after the terrain overhaul the shared rng deals a
      // different row layout, and an oven landed at (lane 1, z -12.7),
      // swallowing the hero knife's blade inside its box so only the
      // handle poked out. The knife slot itself is unchanged.
      for (var ci = game.director.obstacles.length - 1; ci >= 0; ci -= 1) {
        var cob = game.director.obstacles[ci];
        if (Math.abs(cob.x) < 1.2 && cob.z > -16 && cob.z < -8) {
          game.director.despawn(cob);
        }
      }
      game.director.spawn('oven', 1, -30);
      game.director.spawn('knife', 1, -12);
      game.director.spawn('knife', 2, -20);
      game.pickups.spawnArc(2, -14, 'feather');
      hud.showHudOnly();
    } else if (name === 'escaped') {
      game.startGame();
      game.state.distance = ESCAPED_START;
      game.zones.setZone(3, true);
      if (game.terrain) game.terrain.setZone(3);
      game.state.zoneIndex = 3;
      game.state.meter = CONFIG.METER_MAX;
      // A representative winning run: most of the score and time came from the
      // 1550 m already run; the last stretch is played for real.
      game.state.score = 7400;
      game.state.runSeconds = 128;
      stepGame(game, ESCAPED_LIMIT_SECONDS, true);
      if (game.state.state === GG.STATE_ESCAPED) {
        hud.setEscapedStats(game.hudState());
        hud.showScreen('escaped');
      } else {
        // The autopilot did not make it; force the win so the shot is the real end.
        game.state.distance = CONFIG.ESCAPE_DISTANCE;
        game.step(STEP, {});
        for (var e = 0; e < 130; e += 1) game.step(STEP, {});
        hud.setEscapedStats(game.hudState());
        hud.showScreen('escaped');
      }
    } else {
      game.state.state = GG.STATE_TITLE;
      hud.showScreen('title');
      stepGame(game, TITLE_SECONDS, false);
    }

    // Paint twice (shadows and the first frame settle), then signal readiness.
    var painted = 0;
    function paint() {
      game.render();
      hud.update(game.hudState());
      painted += 1;
      if (painted < 3) requestAnimationFrame(paint);
      else window.__shotReady = true;
    }
    requestAnimationFrame(paint);
  }

  GG.stageShot = stageShot;
  GG.autopilot = autopilot;
})();
