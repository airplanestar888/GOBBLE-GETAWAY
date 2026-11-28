// GOBBLE GETAWAY: FARMAGEDDON — the game itself.
// One clear job: wire everything together. The state machine (title, playing, paused,
// caught, escaped), the fixed-step loop, turkey physics, collisions, scoring, the
// chase meter, the camera, particles, the Gobble Burst ring, and the ?shot= staging
// hook the screenshots use. Every other file does one job; this one conducts.
(function () {
  'use strict';

  var GG = window.GG || (window.GG = {});
  var THREE = window.THREE;
  var CONFIG = GG.CONFIG;
  var STEP = 1 / 60;

  var STATE_TITLE = 'title';
  var STATE_PLAYING = 'playing';
  var STATE_PAUSED = 'paused';
  var STATE_CAUGHT = 'caught';
  var STATE_ESCAPED = 'escaped';

  function createParticles(scene) {
    var MAX = 420;
    var positions = new Float32Array(MAX * 3);
    var colors = new Float32Array(MAX * 3);
    var pool = [];
    for (var i = 0; i < MAX; i += 1) {
      positions[i * 3 + 1] = -1000;
      pool.push({ life: 0, vx: 0, vy: 0, vz: 0, grav: 0, sway: 0 });
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    var material = new THREE.PointsMaterial({ size: 0.32, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false });
    var points = new THREE.Points(geo, material);
    points.frustumCulled = false;
    scene.add(points);
    var cursor = 0;
    var color = new THREE.Color();

    function spawn(x, y, z, count, hex, opt) {
      opt = opt || {};
      color.set(hex);
      for (var n = 0; n < count; n += 1) {
        var i = cursor;
        cursor = (cursor + 1) % MAX;
        var p = pool[i];
        p.life = opt.life || 0.9;
        p.maxLife = p.life;
        p.vx = (Math.random() - 0.5) * (opt.spread || 4);
        p.vy = (opt.up || 3) * (0.6 + Math.random() * 0.8);
        p.vz = (Math.random() - 0.5) * (opt.spread || 4) + (opt.drift || 0);
        p.grav = opt.grav == null ? -6 : opt.grav;
        p.sway = opt.sway || 0;
        positions[i * 3] = x + (Math.random() - 0.5) * (opt.area || 0.4);
        positions[i * 3 + 1] = y + (Math.random() - 0.5) * (opt.area || 0.4);
        positions[i * 3 + 2] = z + (Math.random() - 0.5) * (opt.area || 0.4);
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
      }
      geo.attributes.color.needsUpdate = true;
    }

    function update(dt, time) {
      for (var i = 0; i < MAX; i += 1) {
        var p = pool[i];
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) {
          positions[i * 3 + 1] = -1000;
          continue;
        }
        p.vy += p.grav * dt;
        positions[i * 3] += (p.vx + Math.sin(time * 3 + i) * p.sway) * dt;
        positions[i * 3 + 1] += p.vy * dt;
        positions[i * 3 + 2] += p.vz * dt;
        if (positions[i * 3 + 1] < 0.05) { positions[i * 3 + 1] = 0.05; p.vy = 0; }
      }
      geo.attributes.position.needsUpdate = true;
    }

    return { spawn: spawn, update: update };
  }

  function createGame(canvas, options) {
    options = options || {};
    // Touch devices (the player's phone) get the cheap caps, secondary to
    // the prewarm: no MSAA, pixel ratio capped at 1.25 (the sibling XENO
    // game caps touch basePR at 1.25 the same way), 1024 shadow map.
    // Desktop keeps full quality: AA on, ratio up to 2, 2048 shadows.
    var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !isTouch });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.25 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(58, 1, 0.1, 220);

    function resize() {
      var w = canvas.clientWidth || window.innerWidth;
      var h = canvas.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);

    var rng = GG.createRandom(options.seed || 1);
    var audio = GG.createAudio();
    var zones = GG.createZoneWorld(scene, rng, {
      shadowMapSize: isTouch ? 1024 : 2048,
      onZoneChange: function (name) {
        if (game.state === STATE_PLAYING) {
          hud.banner(name);
          audio.zoneChange();
        }
      },
    });
    // Handcrafted terrain (rolling side strips, hills, rocks, grass, ponds)
    // rides alongside the zone world; same lifecycle calls as zones.
    var terrain = GG.createTerrain(scene, rng);
    var director = GG.createObstacleDirector(rng, scene);
    var pickups = GG.createPickups(rng, scene);
    var chase = GG.createChase();
    var particles = createParticles(scene);
    var turkey = GG.buildTurkey();
    var farmer = GG.buildFarmer();
    scene.add(turkey.root);
    scene.add(farmer.root);

    // The Gobble Burst ring: an expanding gold shockwave.
    var ringGeo = new THREE.RingGeometry(0.6, 0.85, 40);
    var ringMat = new THREE.MeshBasicMaterial({ color: 0xf5c542, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
    var ring = new THREE.Mesh(ringGeo, ringMat);
    ring.visible = false;
    scene.add(ring);

    var hud = null;
    var game = null;

    var state = {
      state: STATE_TITLE,
      time: 0,
      distance: 0,
      speed: 0,
      score: 0,
      best: 0,
      hearts: CONFIG.START_HEARTS,
      meter: 0,
      combo: 0,
      lane: 1,
      turkeyX: 0,
      turkeyY: 0,
      velY: 0,
      sliding: false,
      slideTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      invulnTimer: 0,
      hitTimer: 0,
      stumbleTimer: 0,
      shakeTimer: 0,
      ringTimer: 0,
      endTimer: 0,
      runSeconds: 0,
      zoneIndex: 0,
      turkeyAnim: 'idle',
      farmerAnim: 'run',
      ambientTimer: 0,
    };

    try {
      state.best = parseInt(window.localStorage.getItem(CONFIG.BEST_KEY) || '0', 10) || 0;
    } catch (e) {
      state.best = 0;
    }

    function saveBest() {
      try { window.localStorage.setItem(CONFIG.BEST_KEY, String(Math.floor(state.best))); } catch (e) { /* storage off */ }
    }

    function currentSpeed() {
      var progress = Math.min(1, state.distance / CONFIG.ESCAPE_DISTANCE);
      var base = CONFIG.SPEED_START + (CONFIG.SPEED_END - CONFIG.SPEED_START) * progress;
      if (state.dashTimer > 0) base *= CONFIG.DASH_MULTIPLIER;
      return base;
    }

    function reset(seed) {
      rng = GG.createRandom(seed == null ? Math.floor(Math.random() * 4294967296) : seed);
      zones.reset();
      terrain.reset();
      director.reset();
      pickups.reset();
      chase.reset();
      state.time = 0;
      state.distance = 0;
      state.speed = 0;
      state.score = 0;
      state.hearts = CONFIG.START_HEARTS;
      state.meter = 0;
      state.combo = 0;
      state.lane = 1;
      state.turkeyX = 0;
      state.turkeyY = 0;
      state.velY = 0;
      state.sliding = false;
      state.slideTimer = 0;
      state.dashTimer = 0;
      state.dashCooldown = 0;
      state.invulnTimer = 0;
      state.hitTimer = 0;
      state.stumbleTimer = 0;
      state.shakeTimer = 0;
      state.ringTimer = 0;
      state.endTimer = 0;
      state.runSeconds = 0;
      state.zoneIndex = 0;
      state.turkeyAnim = 'idle';
      state.farmerAnim = 'run';
      turkey.root.position.set(0, 0, 0);
      // The turkey's face (+z: beak, eyes, wattle) must point AWAY from the
      // gameplay camera (which sits at +z, behind the turkey) and toward the
      // direction of travel (-z). Rotation 0 would run the hero backwards,
      // face toward the viewer. The title attract mode sets PI every step
      // too, so the title framing (face toward its -z camera) is unchanged.
      turkey.root.rotation.set(0, Math.PI, 0);
      turkey.root.visible = true;
      farmer.root.position.set(0, 0, 6);
    }

    function startGame() {
      reset();
      state.state = STATE_PLAYING;
      audio.unlock();
      audio.startAmbience();
      if (hud) hud.showHudOnly();
    }

    function pauseGame() {
      if (state.state !== STATE_PLAYING) return;
      state.state = STATE_PAUSED;
      if (hud) hud.showScreen('paused');
    }

    function resumeGame() {
      if (state.state !== STATE_PAUSED) return;
      state.state = STATE_PLAYING;
      if (hud) hud.showHudOnly();
    }

    function toTitle() {
      reset();
      state.state = STATE_TITLE;
      if (hud) hud.showScreen('title');
    }

    function triggerCaught() {
      if (state.state !== STATE_PLAYING) return;
      state.state = STATE_CAUGHT;
      state.endTimer = 1.5;
      state.turkeyAnim = 'caught';
      state.farmerAnim = 'catch';
      audio.caught();
      particles.spawn(state.turkeyX, 1.5, 0, 24, 0xf5c542, { up: 4, spread: 5, life: 1.2 });
      if (state.score > state.best) {
        state.best = state.score;
        saveBest();
      }
    }

    function triggerEscaped() {
      if (state.state !== STATE_PLAYING) return;
      state.state = STATE_ESCAPED;
      state.endTimer = 2.2;
      state.turkeyAnim = 'celebrate';
      state.farmerAnim = 'idle';
      audio.victory();
      if (state.score > state.best) {
        state.best = state.score;
        saveBest();
      }
    }

    function doBurst() {
      if (state.meter < CONFIG.METER_MAX || state.state !== STATE_PLAYING) return false;
      state.meter = 0;
      chase.burst();
      state.stumbleTimer = 1.3;
      state.ringTimer = 0.7;
      ring.visible = true;
      ring.position.set(state.turkeyX, 1.2, 0);
      audio.burst();
      if (hud) hud.flash('rgba(245,197,66,0.4)');
      particles.spawn(state.turkeyX, 1.2, 0, 40, 0xf5c542, { up: 5, spread: 7, life: 1.4 });
      particles.spawn(state.turkeyX, 1.2, 0, 20, 0xffffff, { up: 4, spread: 6, life: 1.0 });
      return true;
    }

    function applyHit() {
      state.hearts -= 1;
      state.combo = 0;
      chase.hit();
      state.invulnTimer = CONFIG.INVULNERABLE_SECONDS;
      state.hitTimer = 0.45;
      state.shakeTimer = CONFIG.HIT_SHAKE;
      audio.hit();
      if (hud) hud.flash('rgba(255,60,40,0.35)');
      particles.spawn(state.turkeyX, 1.0, 0, 18, 0xd63031, { up: 3, spread: 5, life: 0.9 });
      if (state.hearts <= 0 || chase.isCaught()) triggerCaught();
    }

    function applyPickup(kind) {
      var mult = 1 + Math.min(CONFIG.COMBO_MAX - 1, Math.floor(state.combo / CONFIG.COMBO_STEP));
      if (kind === 'feather') {
        state.score += CONFIG.SCORE_FEATHER * mult;
        state.meter = Math.min(CONFIG.METER_MAX, state.meter + CONFIG.METER_FEATHER);
        audio.pickup();
      } else {
        state.score += CONFIG.SCORE_CORN * mult;
        state.meter = Math.min(CONFIG.METER_MAX, state.meter + CONFIG.METER_CORN);
        audio.coin();
      }
      state.combo += 1;
      chase.reward();
      particles.spawn(state.turkeyX, 1.4, -0.5, 8, 0xf5c542, { up: 2, spread: 2, life: 0.6 });
    }

    // One fixed step. actions: {left,right,jump,slide,dash,burst} booleans for this step.
    function step(dt, actions) {
      actions = actions || {};
      state.time += dt;

      if (state.state === STATE_TITLE) {
        // Attract mode: the farm scrolls by, the turkey runs in place, no danger.
        // The turkey faces the camera (running toward the viewer) on the title.
        turkey.root.rotation.y = Math.PI;
        state.speed = 6;
        zones.update(dt, state.speed, state.time * 6);
        terrain.update(dt, state.speed, state.time * 6);
        director.update(dt, state.speed, state.time * 6);
        pickups.update(dt, state.speed, state.time * 6, state.time);
        state.turkeyAnim = 'run';
        state.farmerAnim = 'run';
        state.turkeyX += (0 - state.turkeyX) * Math.min(1, dt * 4);
        turkey.root.position.set(state.turkeyX, 0, 0);
        updateFarmer(dt);
        updateAmbient(dt);
        particles.update(dt, state.time);
        animateCharacters(dt);
        return;
      }

      if (state.state === STATE_PAUSED) return;

      if (state.state === STATE_CAUGHT || state.state === STATE_ESCAPED) {
        state.endTimer -= dt;
        if (state.state === STATE_ESCAPED) {
          particles.spawn(state.turkeyX + (Math.random() - 0.5) * 4, 3 + Math.random() * 2, -2 - Math.random() * 4, 2, Math.random() > 0.5 ? 0xf5c542 : 0xc0392b, { up: 1, spread: 2, life: 1.6, grav: -1 });
        }
        updateFarmer(dt);
        particles.update(dt, state.time);
        animateCharacters(dt);
        if (state.endTimer <= 0 && hud) {
          if (state.state === STATE_CAUGHT) {
            hud.setCaughtStats(hudState());
            hud.showScreen('caught');
          } else {
            hud.setEscapedStats(hudState());
            hud.showScreen('escaped');
          }
          state.endTimer = 9999;
        }
        return;
      }

      // ---- PLAYING ----
      state.runSeconds += dt;
      if (actions.left) state.lane = Math.max(0, state.lane - 1);
      if (actions.right) state.lane = Math.min(2, state.lane + 1);
      if (actions.jump && state.turkeyY <= 0.01 && !state.sliding) {
        state.velY = CONFIG.JUMP_VELOCITY;
        audio.jump();
        particles.spawn(state.turkeyX, 0.15, 0.3, 6, 0xc9b18a, { up: 1, spread: 2, life: 0.5 });
      }
      if (actions.slide && state.turkeyY <= 0.01 && !state.sliding) {
        state.sliding = true;
        state.slideTimer = CONFIG.SLIDE_SECONDS;
        audio.slide();
      }
      if (actions.dash && state.dashCooldown <= 0 && state.dashTimer <= 0) {
        state.dashTimer = CONFIG.DASH_SECONDS;
        state.dashCooldown = CONFIG.DASH_COOLDOWN;
        audio.dash();
      }
      if (actions.burst) doBurst();

      state.speed = currentSpeed();
      state.distance += state.speed * dt;
      state.score += state.speed * dt * CONFIG.SCORE_PER_METRE;

      // Turkey physics: lane glide, gravity, slide timer.
      var targetX = CONFIG.LANES[state.lane];
      state.turkeyX += (targetX - state.turkeyX) * Math.min(1, dt * 10);
      if (state.turkeyY > 0 || state.velY > 0) {
        state.velY += CONFIG.GRAVITY * dt;
        state.turkeyY += state.velY * dt;
        if (state.turkeyY <= 0) {
          state.turkeyY = 0;
          state.velY = 0;
          audio.land();
          particles.spawn(state.turkeyX, 0.15, 0.3, 5, 0xc9b18a, { up: 1, spread: 2, life: 0.4 });
        }
      }
      if (state.sliding) {
        state.slideTimer -= dt;
        if (state.slideTimer <= 0) state.sliding = false;
      }
      state.dashTimer = Math.max(0, state.dashTimer - dt);
      state.dashCooldown = Math.max(0, state.dashCooldown - dt);
      state.invulnTimer = Math.max(0, state.invulnTimer - dt);
      state.hitTimer = Math.max(0, state.hitTimer - dt);
      state.stumbleTimer = Math.max(0, state.stumbleTimer - dt);
      state.shakeTimer = Math.max(0, state.shakeTimer - dt);

      // The chase: slow drift closer, unless the farmer just stumbled.
      if (state.stumbleTimer <= 0) chase.drift(dt);
      if (chase.isCaught()) { triggerCaught(); return; }

      // Zone tracking.
      var zoneIndex = Math.min(3, Math.floor(state.distance / 400));
      if (zoneIndex !== state.zoneIndex) {
        state.zoneIndex = zoneIndex;
        zones.setZone(zoneIndex, false);
        terrain.setZone(zoneIndex);
      }

      zones.update(dt, state.speed, state.time);
      terrain.update(dt, state.speed, state.time);
      director.update(dt, state.speed, state.distance);
      pickups.update(dt, state.speed, state.distance, state.time);

      // Pickups.
      pickups.collectAll(state.turkeyX, state.turkeyY).forEach(applyPickup);

      // Obstacles: hit, clear, or near miss.
      var obs = director.obstacles;
      for (var i = 0; i < obs.length; i += 1) {
        var result = director.checkCollision(obs[i], state.turkeyX, state.turkeyY, state.sliding);
        if (result === 'hit') {
          if (state.invulnTimer <= 0) applyHit();
          else obs[i].resolved = true;
        } else if (result === 'near') {
          chase.nearMiss();
          state.score += 10;
          audio.nearMiss();
        }
      }

      // Turkey animation state.
      if (state.hitTimer > 0) state.turkeyAnim = 'caught';
      else if (state.sliding) state.turkeyAnim = 'slide';
      else if (state.turkeyY > 0.05) state.turkeyAnim = state.velY > 0 ? 'jump' : 'fall';
      else if (state.dashTimer > 0) state.turkeyAnim = 'dash';
      else state.turkeyAnim = 'run';
      state.farmerAnim = state.stumbleTimer > 0 ? 'stumble' : 'run';

      // Footstep ticks.
      if (state.turkeyAnim === 'run' && Math.sin(state.time * (6 + state.speed * 0.55)) > 0.96) audio.step();

      turkey.root.position.set(state.turkeyX, state.turkeyY, 0);
      // Face away from the gameplay camera: the hero runs toward -z, so the
      // back and tail fan are what the player sees, beak pointing ahead.
      turkey.root.rotation.y = Math.PI;
      turkey.root.visible = state.invulnTimer <= 0 || Math.floor(state.time * 12) % 2 === 0;
      updateFarmer(dt);
      updateAmbient(dt);
      particles.update(dt, state.time);

      if (state.ringTimer > 0) {
        state.ringTimer -= dt;
        var t = 1 - state.ringTimer / 0.7;
        ring.scale.setScalar(1 + t * 14);
        ringMat.opacity = 0.9 * (1 - t);
        ring.lookAt(camera.position);
        if (state.ringTimer <= 0) ring.visible = false;
      }

      if (state.distance >= CONFIG.ESCAPE_DISTANCE) triggerEscaped();
      animateCharacters(dt);
    }

    function updateFarmer(dt) {
      // While playing, the farmer hangs exactly 3 m behind the turkey
      // (user, 28 Nov): a fixed visual gap, so he reads as chasing, not
      // glued to the tail. He sits 5.8 m from the camera at that gap, so
      // he looks bigger than the 0.8-1.6 m mapping did (~37% of frame
      // height) — that is the geometry of 3 m, not a bug. Title, caught
      // and escaped keep the old chase-distance mapping (at distance 0 he
      // still drifts in to 1.6 m for the grab), and the HUD chase distance
      // (0-30 m) and the catch-at-0 logic are untouched — visual only.
      var targetZ = state.state === STATE_PLAYING
        ? 3.0
        : 1.6 - (chase.distance / CONFIG.FARMER_MAX) * 0.8;
      var fz = farmer.root.position.z + (targetZ - farmer.root.position.z) * Math.min(1, dt * 3);
      // Off to the turkey's left, so the farmer never covers the hero on screen.
      var fx = farmer.root.position.x + ((state.turkeyX * 0.55 - 1.4) - farmer.root.position.x) * Math.min(1, dt * 2);
      farmer.root.position.set(fx, 0, fz);
      void dt;
    }

    function updateAmbient(dt) {
      state.ambientTimer -= dt;
      if (state.ambientTimer > 0) return;
      state.ambientTimer = 0.28;
      var zone = state.zoneIndex;
      if (zone === 0 || zone === 1) {
        particles.spawn((Math.random() - 0.5) * 12, 5 + Math.random() * 2, -18 - Math.random() * 8, 1,
          Math.random() > 0.5 ? 0xe67e22 : 0xf5c542, { up: -0.4, spread: 0.6, life: 2.2, grav: -0.7, sway: 1.2, drift: 2 });
      } else if (zone === 2) {
        particles.spawn((Math.random() - 0.5) * 8, 2 + Math.random() * 3, -14 - Math.random() * 8, 1,
          0xd9b380, { up: 0.1, spread: 0.4, life: 2.5, grav: -0.1, sway: 0.4, drift: 1 });
      } else {
        particles.spawn((Math.random() - 0.5) * 8, 0.5, -12 - Math.random() * 8, 1,
          0xffffff, { up: 1.6, spread: 0.5, life: 1.8, grav: 0.6, sway: 0.5, drift: 1 });
      }
    }

    function animateCharacters(dt) {
      GG.animateTurkey(turkey, state.turkeyAnim, state.speed, state.time, dt);
      GG.animateFarmer(farmer, state.farmerAnim, state.time, dt);
    }

    var camTarget = new THREE.Vector3();
    var camPos = new THREE.Vector3();
    var lastCamState = null;

    function render() {
      var snap = lastCamState !== state.state;
      lastCamState = state.state;
      if (state.state === STATE_TITLE) {
        camPos.set(-0.5, 2.4, -7.0);
        camTarget.set(2.5, 1.2, 2);
        if (snap) camera.position.copy(camPos);
        else camera.position.lerp(camPos, 0.08);
        camera.lookAt(camTarget);
      } else {
        var fovTarget = state.dashTimer > 0 ? 68 : 58;
        // The fov eases asymptotically, so once it is within 0.01 deg of
        // target the matrix is identical to the eye: skip the recompute
        // instead of rebuilding the projection every frame.
        if (Math.abs(fovTarget - camera.fov) > 0.01) {
          camera.fov += (fovTarget - camera.fov) * 0.12;
          camera.updateProjectionMatrix();
        }
        camPos.set(state.turkeyX * 0.45, CONFIG.CAMERA_HEIGHT + state.turkeyY * 0.22, CONFIG.CAMERA_BACK);
        camTarget.set(state.turkeyX * 0.55, 1.25, CONFIG.CAMERA_LOOK_AHEAD);
        if (snap) camera.position.copy(camPos);
        else camera.position.lerp(camPos, 0.12);
        if (state.shakeTimer > 0) {
          camera.position.x += (Math.random() - 0.5) * 0.25 * (state.shakeTimer / CONFIG.HIT_SHAKE);
          camera.position.y += (Math.random() - 0.5) * 0.2 * (state.shakeTimer / CONFIG.HIT_SHAKE);
        }
        camera.lookAt(camTarget);
      }
      renderer.render(scene, camera);
    }

    function hudState() {
      return {
        score: state.score,
        distance: state.distance,
        zone: CONFIG.ZONES[state.zoneIndex].name,
        best: state.best,
        hearts: state.hearts,
        meter: state.meter,
        farmerDist: chase.distance,
        combo: state.combo,
        // The real score multiplier (1..COMBO_MAX), derived exactly as the
        // scoring does: +1 every COMBO_STEP pickups. The HUD must show this,
        // never the raw pickup count, or "COMBO x21" reads as a x21 multiplier.
        comboMult: 1 + Math.min(CONFIG.COMBO_MAX - 1, Math.floor(state.combo / CONFIG.COMBO_STEP)),
        seconds: state.runSeconds,
      };
    }

    // ---- Stage prep (XENO-style prewarm) ----
    // Compile every shader program and upload every geometry up front, so
    // the first render of a new zone or a pooled object does not hitch
    // mid-run (measured before this: first render after the barn flip
    // took ~390 ms, after the kitchen flip ~607 ms, vs ~4 ms steady).
    // Shows all zone groups + the kitchen oven + every pooled obstacle /
    // pickup + the burst ring for one warm frame, then restores everything
    // and paints the real title frame, so the warm frame never shows.
    // No rng is consumed and no game state moves — visibility and
    // frustum flags only, all restored below.
    (function prewarm() {
      var all = [];
      var savedCulled = [];
      scene.traverse(function (o) { all.push(o); });
      all.forEach(function (o) { savedCulled.push(o.frustumCulled); o.frustumCulled = false; });
      zones.setAllZonesVisible(true);
      director.setPoolVisible(true);
      pickups.setPoolVisible(true);
      ring.visible = true;
      renderer.compile(scene, camera);
      renderer.render(scene, camera);
      zones.setAllZonesVisible(false);
      director.setPoolVisible(false);
      pickups.setPoolVisible(false);
      ring.visible = false;
      all.forEach(function (o, i) { o.frustumCulled = savedCulled[i]; });
      render();
    })();

    game = {
      state: state,
      chase: chase,
      director: director,
      pickups: pickups,
      zones: zones,
      terrain: terrain,
      turkey: turkey,
      farmer: farmer,
      audio: audio,
      step: step,
      render: render,
      reset: reset,
      startGame: startGame,
      pauseGame: pauseGame,
      resumeGame: resumeGame,
      toTitle: toTitle,
      doBurst: doBurst,
      hudState: hudState,
      setHud: function (h) { hud = h; },
      resize: resize,
    };
    return game;
  }

  // ---- Boot: input, HUD wiring, the rAF loop, and ?shot= staging. ----
  function bootGame() {
    var params = new URLSearchParams(window.location.search);
    var shot = params.get('shot');
    var seedParam = parseInt(params.get('seed') || '', 10);
    var seed = Number.isInteger(seedParam) ? seedParam : 1;
    var canvas = document.getElementById('game');
    var game = createGame(canvas, { seed: seed });
    window.__gg = game;

    var hud = GG.createHud({
      onPlay: function () { game.audio.click(); game.startGame(); },
      onResume: function () { game.audio.click(); game.resumeGame(); },
      onRestart: function () { game.audio.click(); game.startGame(); },
      onMenu: function () { game.audio.click(); game.toTitle(); },
      onHowto: function () { game.audio.click(); hud.showScreen('howto'); },
      onSettings: function () { game.audio.click(); hud.showScreen('settings'); },
      onCredits: function () { game.audio.click(); hud.showScreen('credits'); },
      onMute: function () {
        game.audio.setMuted(!game.audio.isMuted());
        hud.setMuteLabel(game.audio.isMuted());
      },
      onVolume: function (v) { game.audio.setVolume(v); },
    });
    game.setHud(hud);

    if (shot) {
      GG.stageShot(game, hud, shot, seed);
      return game;
    }

    hud.showScreen('title');
    var input = GG.createInput();

    function applyAction(action) {
      var s = game.state.state;
      if (action === GG.ACTION_PAUSE) {
        if (s === STATE_PLAYING) game.pauseGame();
        else if (s === STATE_PAUSED) game.resumeGame();
        return { pause: true };
      }
      if (s === STATE_TITLE) {
        if (action === GG.ACTION_CONFIRM || action === GG.ACTION_JUMP) game.startGame();
        return {};
      }
      if (s === STATE_CAUGHT || s === STATE_ESCAPED) {
        if (action === GG.ACTION_RESTART || action === GG.ACTION_CONFIRM) game.startGame();
        return {};
      }
      if (s !== STATE_PLAYING) return {};
      var out = {};
      if (action === GG.ACTION_LEFT) out.left = true;
      if (action === GG.ACTION_RIGHT) out.right = true;
      if (action === GG.ACTION_JUMP) out.jump = true;
      if (action === GG.ACTION_SLIDE) out.slide = true;
      if (action === GG.ACTION_DASH) out.dash = true;
      if (action === GG.ACTION_BURST) out.burst = true;
      return out;
    }

    var last = performance.now();
    var accumulator = 0;
    function loop(now) {
      requestAnimationFrame(loop);
      var frame = Math.min(0.25, (now - last) / 1000);
      last = now;
      var actions = {};
      input.drain().forEach(function (action) {
        var a = applyAction(action);
        Object.keys(a).forEach(function (k) { actions[k] = a[k]; });
      });
      if (game.state.state === STATE_PLAYING) {
        if (input.isHeld(GG.ACTION_DASH)) actions.dash = true;
        accumulator += frame;
        var steps = 0;
        while (accumulator >= STEP && steps < 5) {
          game.step(STEP, actions);
          actions = {};
          accumulator -= STEP;
          steps += 1;
        }
        if (steps === 5) accumulator = 0;
      } else {
        game.step(frame, {});
      }
      game.render();
      hud.update(game.hudState());
    }
    requestAnimationFrame(loop);
    return game;
  }

  GG.createGame = createGame;
  GG.bootGame = bootGame;
  GG.STATE_TITLE = STATE_TITLE;
  GG.STATE_PLAYING = STATE_PLAYING;
  GG.STATE_PAUSED = STATE_PAUSED;
  GG.STATE_CAUGHT = STATE_CAUGHT;
  GG.STATE_ESCAPED = STATE_ESCAPED;
})();
