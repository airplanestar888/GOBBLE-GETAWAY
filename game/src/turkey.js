// GOBBLE GETAWAY: FARMAGEDDON — the hero turkey.
// One clear job: build the turkey from layered, stylised parts and animate every state
// the brief lists: idle breathing, running, jumping, falling, sliding, wing flapping,
// sprinting, celebrating victory, and getting caught.
(function () {
  'use strict';

  var GG = window.GG || (window.GG = {});
  var THREE = window.THREE;

  var BODY_BROWN = 0x7a4a22;
  var BELLY_CREAM = 0xd9b380;
  var FEATHER_DARK = 0x5a3418;
  var FEATHER_GOLD = 0xe8a13a;
  var FEATHER_RED = 0xc0392b;
  var FEATHER_ORANGE = 0xd35400;
  var WATTLE_RED = 0xd63031;
  var BEAK_YELLOW = 0xf5b942;
  var LEG_ORANGE = 0xe67e22;

  function mat(color, rough) {
    return new THREE.MeshStandardMaterial({ color: color, roughness: rough == null ? 0.85 : rough, metalness: 0.05 });
  }

  function sphere(r, color, sx, sy, sz) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), mat(color));
    m.scale.set(sx || 1, sy || 1, sz || 1);
    m.castShadow = true;
    return m;
  }

  function cone(r, h, color) {
    var m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 12), mat(color));
    m.castShadow = true;
    return m;
  }

  function buildTurkey() {
    var root = new THREE.Group();
    var body = new THREE.Group();
    root.add(body);

    // Round but athletic body, with a cream belly patch.
    var torso = sphere(0.62, BODY_BROWN, 1, 0.92, 1.15);
    torso.position.y = 0.95;
    body.add(torso);
    var belly = sphere(0.5, BELLY_CREAM, 0.85, 0.8, 0.9);
    belly.position.set(0, 0.82, 0.22);
    body.add(belly);

    // Layered tail fan: five feathers, gold-red-orange, fanned behind.
    var tail = new THREE.Group();
    tail.position.set(0, 1.05, -0.62);
    var tailColors = [FEATHER_RED, FEATHER_ORANGE, FEATHER_GOLD, FEATHER_ORANGE, FEATHER_RED];
    for (var i = 0; i < 5; i += 1) {
      var feather = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.15, 8), mat(tailColors[i], 0.7));
      feather.scale.set(1, 1, 0.22);
      feather.position.set((i - 2) * 0.24, 0.42, -0.05 * Math.abs(i - 2));
      feather.rotation.x = -0.5;
      feather.rotation.z = (i - 2) * -0.22;
      feather.castShadow = true;
      tail.add(feather);
    }
    body.add(tail);

    // Head on a short neck, with big expressive eyes.
    var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.5, 10), mat(BODY_BROWN));
    neck.position.set(0, 1.62, 0.42);
    neck.castShadow = true;
    body.add(neck);
    var head = sphere(0.3, 0x8a5a2e, 1, 1, 1);
    head.position.set(0, 1.95, 0.48);
    body.add(head);
    var eyeL = sphere(0.1, 0xffffff, 1, 1, 0.6);
    eyeL.position.set(-0.13, 2.02, 0.72);
    body.add(eyeL);
    var eyeR = eyeL.clone();
    eyeR.position.x = 0.13;
    body.add(eyeR);
    var pupilL = sphere(0.05, 0x14100c, 1, 1, 0.6);
    pupilL.position.set(-0.13, 2.02, 0.8);
    body.add(pupilL);
    var pupilR = pupilL.clone();
    pupilR.position.x = 0.13;
    body.add(pupilR);
    // Distinctive beak, slightly open, with the red wattle under it.
    var beak = cone(0.11, 0.34, BEAK_YELLOW);
    beak.rotation.x = Math.PI / 2 + 0.25;
    beak.position.set(0, 1.92, 0.82);
    body.add(beak);
    var wattle = sphere(0.09, WATTLE_RED, 0.7, 1.4, 0.7);
    wattle.position.set(0, 1.78, 0.72);
    body.add(wattle);
    var snood = sphere(0.045, WATTLE_RED, 0.7, 1.6, 0.7);
    snood.position.set(0, 2.02, 0.78);
    body.add(snood);

    // Small wings with articulated feather tips.
    function buildWing(side) {
      var wing = new THREE.Group();
      var arm = sphere(0.34, FEATHER_DARK, 0.45, 1, 1.25);
      arm.position.y = -0.1;
      wing.add(arm);
      for (var f = 0; f < 3; f += 1) {
        var tip = cone(0.09, 0.5, f === 1 ? FEATHER_GOLD : FEATHER_DARK);
        tip.rotation.x = Math.PI;
        tip.position.set((f - 1) * 0.12, -0.55, -0.05);
        wing.add(tip);
      }
      wing.position.set(side * 0.58, 1.15, 0.05);
      return wing;
    }
    var wingL = buildWing(-1);
    var wingR = buildWing(1);
    body.add(wingL);
    body.add(wingR);

    // Strong orange legs with three-toed feet.
    function buildLeg(side) {
      var leg = new THREE.Group();
      var shin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.5, 8), mat(LEG_ORANGE));
      shin.position.y = -0.25;
      shin.castShadow = true;
      leg.add(shin);
      for (var t = -1; t <= 1; t += 1) {
        var toe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.28), mat(LEG_ORANGE));
        toe.position.set(t * 0.11, -0.5, 0.08);
        toe.rotation.y = t * 0.35;
        leg.add(toe);
      }
      leg.position.set(side * 0.22, 0.55, 0);
      return leg;
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);
    body.add(legL);
    body.add(legR);

    return {
      root: root,
      body: body,
      tail: tail,
      head: head,
      wingL: wingL,
      wingR: wingR,
      legL: legL,
      legR: legR,
      eyeL: eyeL,
      eyeR: eyeR,
    };
  }

  // state: 'idle' | 'run' | 'jump' | 'fall' | 'slide' | 'dash' | 'celebrate' | 'caught'
  // speed: current run speed; time: clock in seconds.
  function animateTurkey(turkey, state, speed, time, dt) {
    var body = turkey.body;
    var runPhase = time * (6 + speed * 0.55);
    var flap = Math.sin(runPhase);

    // Defaults, then each state bends them.
    var bobY = 0;
    var pitch = 0;
    var wingSpread = 0.25;
    var legSwing = 0;
    var tailLift = 0;

    if (state === 'idle') {
      bobY = Math.sin(time * 2.2) * 0.03;
      wingSpread = 0.15 + Math.sin(time * 2.2) * 0.05;
      turkey.head.position.y = 1.95 + Math.sin(time * 2.2) * 0.02;
    } else if (state === 'run') {
      bobY = Math.abs(Math.sin(runPhase)) * 0.09;
      legSwing = flap * 0.7;
      wingSpread = 0.35 + Math.sin(runPhase) * 0.12;
      pitch = 0.08;
    } else if (state === 'jump' || state === 'fall') {
      wingSpread = 1.15;
      legSwing = 0.5;
      pitch = state === 'jump' ? -0.12 : 0.18;
      tailLift = 0.35;
    } else if (state === 'slide') {
      pitch = 0.55;
      bobY = -0.28;
      wingSpread = 0.9;
      legSwing = 0.9;
    } else if (state === 'dash') {
      bobY = Math.abs(Math.sin(runPhase * 1.4)) * 0.12;
      legSwing = flap * 1.0;
      wingSpread = 0.7;
      pitch = 0.22;
    } else if (state === 'celebrate') {
      bobY = Math.abs(Math.sin(time * 6)) * 0.35;
      wingSpread = 1.25 + Math.sin(time * 9) * 0.2;
      pitch = -0.1;
      tailLift = 0.5;
    } else if (state === 'caught') {
      pitch = 0.35;
      wingSpread = 0.6 + Math.sin(time * 14) * 0.25;
      body.rotation.z = Math.sin(time * 7) * 0.18;
      bobY = 0.05;
    }

    body.position.y = bobY;
    body.rotation.x = pitch;
    turkey.wingL.rotation.z = wingSpread;
    turkey.wingR.rotation.z = -wingSpread;
    turkey.wingL.rotation.x = -0.2 - wingSpread * 0.25;
    turkey.wingR.rotation.x = -0.2 - wingSpread * 0.25;
    turkey.legL.rotation.x = legSwing;
    turkey.legR.rotation.x = -legSwing;
    turkey.tail.rotation.x = -tailLift * 0.5;
    if (state !== 'caught') body.rotation.z = 0;
    void dt;
  }

  GG.buildTurkey = buildTurkey;
  GG.animateTurkey = animateTurkey;
})();
