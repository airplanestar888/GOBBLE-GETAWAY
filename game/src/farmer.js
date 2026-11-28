// GOBBLE GETAWAY: FARMAGEDDON — the farmer and his chase.
// One clear job: build the farmer (straw hat, overalls, boots, expressive face) and run
// the chase-distance system: mistakes pull him closer, good play pushes him back,
// distance zero means caught.
(function () {
  'use strict';

  var GG = window.GG || (window.GG = {});
  var THREE = window.THREE;
  var CONFIG = GG.CONFIG;

  var SHIRT_RED = 0xb03a2e;
  var SHIRT_WHITE = 0xf5e9d0;
  var OVERALL_BLUE = 0x2e5fa3;
  var SKIN = 0xe8b98a;
  var HAT_STRAW = 0xd9b64a;
  var BOOT_BROWN = 0x4a2c14;

  function mat(color, rough) {
    return new THREE.MeshStandardMaterial({ color: color, roughness: rough == null ? 0.9 : rough, metalness: 0.02 });
  }

  function buildFarmer() {
    var root = new THREE.Group();
    // He reads too close on screen (2.8 m tall, 5.6-7.8 m from the camera):
    // scale him down a touch so he never fills the frame, even at his
    // nearest. Still ~2.4x the turkey's height — a big menacing farmer,
    // just not looming. Feet stay on the ground (scale is about y=0).
    root.scale.setScalar(0.85);
    // The farmer's face (+z: nose, moustache, eyes) must point the same way
    // as the turkey's: away from the gameplay camera (+z) and toward the
    // direction of travel (-z). Rotation 0 faced him at the viewer — the
    // "kepala kebalik" the player saw. The title camera sits at -z, so PI
    // still faces him toward it there, matching the turkey.
    root.rotation.y = Math.PI;
    var body = new THREE.Group();
    root.add(body);

    // Overalls: blue torso and legs.
    var torso = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.9, 0.5), mat(OVERALL_BLUE));
    torso.position.y = 1.45;
    torso.castShadow = true;
    body.add(torso);
    // Red plaid shirt: sleeves and a chest patch over the overalls.
    var chest = new THREE.Mesh(new THREE.BoxGeometry(0.87, 0.4, 0.52), mat(SHIRT_RED));
    chest.position.y = 1.72;
    body.add(chest);
    for (var s = -1; s <= 1; s += 2) {
      var strap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.54), mat(OVERALL_BLUE));
      strap.position.set(s * 0.28, 1.85, 0);
      body.add(strap);
    }

    // Head: round face, big nose, moustache, angry eyebrows.
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14), mat(SKIN));
    head.position.y = 2.25;
    head.castShadow = true;
    body.add(head);
    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mat(0xd98a5a));
    nose.position.set(0, 2.22, 0.32);
    body.add(nose);
    var moustache = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.08), mat(0x3a2a18));
    moustache.position.set(0, 2.12, 0.3);
    body.add(moustache);
    for (var e = -1; e <= 1; e += 2) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mat(0x1a1210));
      eye.position.set(e * 0.13, 2.32, 0.29);
      body.add(eye);
      var brow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.04), mat(0x3a2a18));
      brow.position.set(e * 0.13, 2.42, 0.3);
      brow.rotation.z = e * -0.4;
      body.add(brow);
    }
    // Straw hat: wide brim and a tall crown.
    var brim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.06, 18), mat(HAT_STRAW, 0.95));
    brim.position.y = 2.52;
    brim.castShadow = true;
    body.add(brim);
    var crown = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.3, 14), mat(HAT_STRAW, 0.95));
    crown.position.y = 2.68;
    body.add(crown);
    var band = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 14), mat(SHIRT_RED));
    band.position.y = 2.56;
    body.add(band);

    // Arms: red sleeves, skin hands, pumping as he runs.
    function buildArm(side) {
      var arm = new THREE.Group();
      var sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.6, 8), mat(SHIRT_RED));
      sleeve.position.y = -0.3;
      sleeve.castShadow = true;
      arm.add(sleeve);
      var hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mat(SKIN));
      hand.position.y = -0.65;
      arm.add(hand);
      arm.position.set(side * 0.52, 1.85, 0);
      return arm;
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);
    body.add(armL);
    body.add(armR);

    // Legs: blue overalls, big brown boots.
    function buildLeg(side) {
      var leg = new THREE.Group();
      var thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.7, 8), mat(OVERALL_BLUE));
      thigh.position.y = -0.35;
      thigh.castShadow = true;
      leg.add(thigh);
      var boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.42), mat(BOOT_BROWN));
      boot.position.set(0, -0.78, 0.08);
      leg.add(boot);
      leg.position.set(side * 0.24, 1.0, 0);
      return leg;
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);
    body.add(legL);
    body.add(legR);

    return {
      root: root,
      body: body,
      armL: armL,
      armR: armR,
      legL: legL,
      legR: legR,
      head: head,
    };
  }

  // state: 'run' | 'stumble' | 'catch' | 'idle'
  function animateFarmer(farmer, state, time, dt) {
    var phase = time * 9;
    var swing = Math.sin(phase);
    var stumble = state === 'stumble' ? Math.sin(time * 18) * 0.3 : 0;

    farmer.legL.rotation.x = swing * 0.85;
    farmer.legR.rotation.x = -swing * 0.85;
    farmer.armL.rotation.x = -swing * 0.9;
    farmer.armR.rotation.x = swing * 0.9;
    farmer.body.position.y = Math.abs(Math.cos(phase)) * 0.08;
    farmer.body.rotation.x = state === 'stumble' ? 0.35 + stumble : 0.14;
    farmer.body.rotation.z = stumble * 0.5;
    if (state === 'catch') {
      farmer.armL.rotation.x = -2.4;
      farmer.armR.rotation.x = -2.4;
      farmer.body.rotation.x = -0.15;
    }
    if (state === 'idle') {
      farmer.legL.rotation.x = 0;
      farmer.legR.rotation.x = 0;
      farmer.armL.rotation.x = 0;
      farmer.armR.rotation.x = 0;
      farmer.body.position.y = Math.sin(time * 2) * 0.02;
      farmer.body.rotation.x = 0;
    }
    void dt;
  }

  // Chase-distance system: one object, one job.
  // distance: metres behind the turkey. hit() pulls him closer, reward() pushes him
  // back, burst() throws him backwards, drift() is the slow pressure of the chase.
  function createChase() {
    var distance = CONFIG.FARMER_START;
    return {
      get distance() { return distance; },
      reset: function () { distance = CONFIG.FARMER_START; },
      set: function (value) { distance = Math.max(0, Math.min(CONFIG.FARMER_MAX, value)); },
      hit: function () { distance = Math.max(0, distance - CONFIG.FARMER_HIT_CLOSER); },
      reward: function () { distance = Math.min(CONFIG.FARMER_MAX, distance + CONFIG.FARMER_PICKUP_FARTHER); },
      nearMiss: function () { distance = Math.min(CONFIG.FARMER_MAX, distance + CONFIG.FARMER_NEAR_MISS_FARTHER); },
      burst: function () { distance = Math.min(CONFIG.FARMER_MAX, distance + CONFIG.FARMER_BURST_FARTHER); },
      drift: function (dt) { distance = Math.max(0, distance - CONFIG.FARMER_DRIFT_CLOSER_PER_SECOND * dt); },
      isCaught: function () { return distance <= 0; },
    };
  }

  GG.buildFarmer = buildFarmer;
  GG.animateFarmer = animateFarmer;
  GG.createChase = createChase;
})();
