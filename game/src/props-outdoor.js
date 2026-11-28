// GOBBLE GETAWAY: FARMAGEDDON — handcrafted outdoor props (farmyard + cornfield).
// One clear job: replace the generic primitive props of zones.js with designed
// low-poly storybook art for the two outdoor zones, plus the shared vegetation
// family both zones draw from. Decorative only: every builder returns a
// THREE.Group with its origin at ground level, front facing +z (toward the
// gameplay camera), sized to read at gameplay-camera distance. Nothing here
// touches gameplay, collision, lanes or speeds; zones.js stays in charge of
// placement (props live at |x| 4.2-9, farmhouse forced to |x| = 11).
// Classic script, ES5 only, same conventions as zones.js. Materials are shared
// at module level — no per-prop unique materials.
(function () {
  'use strict';

  var GG = window.GG || (window.GG = {});
  var THREE = window.THREE;

  // ---- Shared materials (module level, reused by every builder) ----
  function std(color, rough, emissive, ei) {
    var m = new THREE.MeshStandardMaterial({ color: color, roughness: rough == null ? 0.9 : rough, metalness: 0.02 });
    if (emissive != null) {
      m.emissive = new THREE.Color(emissive);
      m.emissiveIntensity = ei == null ? 1 : ei;
    }
    return m;
  }

  var M = {
    woodDark: std(0x5d3f1f),
    wood: std(0x8a6b42),
    woodLight: std(0x9a7b52),
    woodPale: std(0xc9a86a),
    cream: std(0xf5e9d0),
    creamWall: std(0xf2e3c2),
    brick: std(0xa8432e),
    brickDark: std(0x8a3524),
    stone: std(0x9a938a),
    stoneDark: std(0x7a7268),
    hay: std(0xd9a83a, 1),
    hayDark: std(0xb8862e, 1),
    straw: std(0xe8c860, 1),
    strawDark: std(0xc9a227, 1),
    pumpkin: std(0xe67e22, 0.85),
    pumpkinDeep: std(0xd35400, 0.85),
    pumpkinPale: std(0xf39c12, 0.85),
    leafGreen: std(0x2e7d32),
    leafMid: std(0x43a047),
    leafOlive: std(0x7a8c3f),
    leafGold: std(0xc9a227),
    stalkGreen: std(0x4a7c2e),
    cornYellow: std(0xf5d76e, 0.7),
    cornGold: std(0xe8b93a, 0.7),
    canopyOrange: std(0xe67e22, 0.95),
    canopyGold: std(0xf0a030, 0.95),
    canopyRed: std(0xc0392b, 0.95),
    canopyYellow: std(0xf5d76e, 0.95),
    canopyOlive: std(0x8a9a3b, 0.95),
    pineGreen: std(0x2f6b33),
    pineDark: std(0x26522a),
    trunk: std(0x6b4a26),
    trunkDark: std(0x4a2f16),
    iron: std(0x555555, 0.5),
    ironDark: std(0x2a2a2a, 0.55),
    black: std(0x1a1a1a, 0.6),
    white: std(0xf5f0e0),
    featherWhite: std(0xfaf5e8),
    chickenBrown: std(0x8a5a2b),
    chickenGold: std(0xd9a03a),
    combRed: std(0xd63031),
    beakOrange: std(0xe67e22, 0.7),
    plaid: std(0xa83232),
    shirtBlue: std(0x3a6ea5),
    mushroomRed: std(0xc0392b, 0.8),
    mushroomBrown: std(0x8a5a2b, 0.8),
    stemCream: std(0xf5e9d0, 0.8),
    flowerPink: std(0xe87ea1, 0.8),
    flowerPurple: std(0x9b59b6, 0.8),
    flowerYellow: std(0xf5d76e, 0.8),
    soil: std(0x4a3220, 1),
    soilDark: std(0x3a2618, 1),
    shutterGreen: std(0x3f6b34),
    footprint: std(0x2e2018, 1),
    glowBulb: std(0xffc46b, 0.4, 0xff9a2a, 1.6),
    glowWindow: std(0xffd98a, 0.4, 0xffd98a, 0.9),
    darkHole: std(0x1c1208, 1)
  };

  // ---- Mesh helpers (geometry per mesh, material always shared) ----
  function box(w, h, d, material) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function cyl(rt, rb, h, material, seg) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), material);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function cone(r, h, material, seg) {
    var m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg || 10), material);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function sph(r, material, wSeg, hSeg) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(r, wSeg || 10, hSeg || 8), material);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function blob(r, material) {
    // Low-poly canopy blob: icosahedron reads chunky and handcrafted.
    var m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), material);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // Add a mesh to a group with position / rotation / scale in one call.
  // Rotation and scale args are optional; 0 means "leave default".
  function A(g, m, x, y, z, rx, ry, rz, sx, sy, sz) {
    m.position.set(x || 0, y || 0, z || 0);
    if (rx) m.rotation.x = rx;
    if (ry) m.rotation.y = ry;
    if (rz) m.rotation.z = rz;
    if (sx != null) m.scale.set(sx, sy == null ? sx : sy, sz == null ? sx : sz);
    g.add(m);
    return m;
  }

  // One chicken: body + head + beak + comb. `peck` lowers the head.
  function chicken(colorMat, peck) {
    var g = new THREE.Group();
    A(g, sph(0.32, colorMat, 12, 10), 0, 0.42, 0, 0, 0, 0, 1, 0.9, 1.2);
    if (peck) {
      A(g, sph(0.16, colorMat, 10, 8), 0, 0.55, 0.38);
      A(g, cone(0.05, 0.14, M.beakOrange, 8), 0, 0.5, 0.52, Math.PI / 2 + 0.5);
    } else {
      A(g, sph(0.16, colorMat, 10, 8), 0, 0.72, 0.3);
      A(g, cone(0.05, 0.14, M.beakOrange, 8), 0, 0.7, 0.48, Math.PI / 2);
    }
    A(g, sph(0.07, M.combRed, 8, 6), 0, peck ? 0.68 : 0.86, 0.3);
    return g;
  }

  // One pumpkin with a stem, squashed sphere so it sits like a pumpkin.
  function pumpkin(r, material) {
    var g = new THREE.Group();
    A(g, sph(r, material, 10, 8), 0, r * 0.72, 0, 0, 0, 0, 1, 0.75, 1);
    A(g, cyl(0.035, 0.05, r * 0.45, M.trunkDark, 6), 0, r * 1.42, 0, 0, 0, 0.25);
    return g;
  }

  // One flower: stem + petal-cluster head.
  function flower(material, h) {
    var g = new THREE.Group();
    A(g, cyl(0.02, 0.02, h, M.leafGreen, 5), 0, h / 2, 0);
    A(g, sph(0.12, material, 8, 6), 0, h + 0.08, 0, 0, 0, 0, 1, 0.8, 1);
    return g;
  }

  // One feather: flat pale oval, lying on the ground.
  function feather(x, z, ry) {
    var g = new THREE.Group();
    A(g, sph(0.1, M.featherWhite, 6, 4), x, 0.03, z, 0, ry, 0, 1, 0.25, 1.8);
    return g;
  }

  // ================= VEGETATION FAMILY (shared by both zones) =================
  // Each variant has a distinct silhouette: round canopy, tall canopy, pine
  // tiers, leaning orchard. No two trees share the same shape.

  // Large round-canopy autumn tree: twisted trunk, clustered orange blobs.
  function autumnTreeProp() {
    var g = new THREE.Group();
    A(g, cyl(0.18, 0.32, 1.9, M.trunkDark, 8), 0, 0.95, 0, 0, 0, 0.08);
    A(g, cyl(0.08, 0.13, 1.2, M.trunkDark, 6), 0.55, 1.9, 0, 0, 0, -0.6);
    A(g, blob(1.15, M.canopyOrange), 0, 3.1, 0);
    A(g, blob(0.9, M.canopyGold), -0.85, 2.7, 0.2);
    A(g, blob(0.9, M.canopyRed), 0.85, 2.75, -0.15);
    A(g, blob(0.75, M.canopyYellow), 0.1, 3.8, 0.1);
    A(g, blob(0.6, M.canopyGold), -0.4, 2.5, 0.7);
    return g;
  }

  // Tall autumn tree: taller trunk, higher canopy, gold-dominant.
  function bigAutumnTreeProp() {
    var g = new THREE.Group();
    A(g, cyl(0.22, 0.38, 2.6, M.trunk, 8), 0, 1.3, 0, 0, 0, -0.06);
    A(g, cyl(0.1, 0.16, 1.5, M.trunk, 6), -0.6, 2.9, 0, 0, 0, 0.7);
    A(g, blob(1.3, M.canopyGold), 0, 4.1, 0);
    A(g, blob(1.0, M.canopyOrange), -1.0, 3.6, 0.3);
    A(g, blob(1.0, M.canopyYellow), 1.0, 3.7, -0.2);
    A(g, blob(0.85, M.canopyRed), 0.2, 4.9, -0.1);
    A(g, blob(0.7, M.canopyGold), 0.6, 3.3, 0.8);
    A(g, blob(0.6, M.canopyOrange), -0.6, 4.6, 0.5);
    return g;
  }

  // Layered pine: stacked angular tiers, deep green with a gold topper.
  function pineTreeProp() {
    var g = new THREE.Group();
    A(g, cyl(0.12, 0.2, 0.9, M.trunkDark, 8), 0, 0.45, 0);
    A(g, cone(1.35, 1.7, M.pineDark, 8), 0, 1.5, 0);
    A(g, cone(1.05, 1.5, M.pineGreen, 8), 0, 2.5, 0);
    A(g, cone(0.7, 1.3, M.pineDark, 8), 0, 3.4, 0);
    A(g, cone(0.22, 0.5, M.leafGold, 8), 0, 4.2, 0);
    return g;
  }

  // Twisted orchard tree: leaning trunk, sparse canopy, a few red apples.
  function orchardTreeProp() {
    var g = new THREE.Group();
    A(g, cyl(0.14, 0.26, 2.1, M.trunk, 8), -0.35, 1.08, 0, 0, 0, 0.3);
    A(g, blob(0.85, M.canopyOlive), -0.75, 2.3, 0);
    A(g, blob(0.65, M.canopyGold), -0.1, 2.7, 0.3);
    A(g, blob(0.55, M.canopyOlive), -1.2, 1.9, -0.2);
    A(g, sph(0.09, M.canopyRed, 8, 6), -0.55, 1.85, 0.45);
    A(g, sph(0.09, M.canopyRed, 8, 6), -1.0, 2.35, 0.55);
    return g;
  }

  // Rounded multi-blob bush with two flowers on top.
  function bushProp() {
    var g = new THREE.Group();
    A(g, blob(0.65, M.leafMid), 0, 0.6, 0);
    A(g, blob(0.5, M.leafOlive), -0.55, 0.5, 0.15);
    A(g, blob(0.5, M.leafGreen), 0.55, 0.5, -0.1);
    var f1 = flower(M.flowerPink, 0.7);
    f1.position.set(-0.3, 0.55, 0.3);
    g.add(f1);
    var f2 = flower(M.flowerYellow, 0.6);
    f2.position.set(0.35, 0.6, -0.2);
    g.add(f2);
    return g;
  }

  // Tall grass tuft: thin cones in greens and golds, one wildflower.
  function grassTuftProp() {
    var g = new THREE.Group();
    var cols = [M.leafGreen, M.leafOlive, M.leafMid, M.leafGold, M.leafGreen];
    var xs = [-0.35, -0.15, 0.05, 0.22, 0.38];
    var hs = [0.9, 1.15, 0.75, 1.0, 0.65];
    for (var i = 0; i < 5; i += 1) {
      A(g, cone(0.09, hs[i], cols[i], 6), xs[i], hs[i] / 2, (i % 2) * 0.15 - 0.07, 0, 0, (i - 2) * 0.08);
    }
    var f = flower(M.flowerPurple, 0.55);
    f.position.set(0.1, 0, 0.25);
    g.add(f);
    return g;
  }

  // Mushroom cluster: big red cap, small brown cap, tiny red cap.
  function mushroomClusterProp() {
    var g = new THREE.Group();
    A(g, cyl(0.13, 0.2, 0.55, M.stemCream, 8), 0, 0.28, 0);
    A(g, sph(0.4, M.mushroomRed, 10, 6), 0, 0.62, 0, 0, 0, 0, 1, 0.6, 1);
    A(g, cyl(0.09, 0.13, 0.35, M.stemCream, 8), 0.55, 0.18, 0.25);
    A(g, sph(0.26, M.mushroomBrown, 10, 6), 0.55, 0.4, 0.25, 0, 0, 0, 1, 0.6, 1);
    A(g, cyl(0.06, 0.09, 0.22, M.stemCream, 8), -0.5, 0.11, 0.3);
    A(g, sph(0.17, M.mushroomRed, 8, 6), -0.5, 0.25, 0.3, 0, 0, 0, 1, 0.6, 1);
    return g;
  }

  // Wildflower tuft: three small flowers and a pebble.
  function wildflowerProp() {
    var g = new THREE.Group();
    var f1 = flower(M.flowerPink, 0.5);
    f1.position.set(-0.3, 0, 0.1);
    g.add(f1);
    var f2 = flower(M.flowerYellow, 0.65);
    f2.position.set(0.05, 0, -0.15);
    g.add(f2);
    var f3 = flower(M.flowerPurple, 0.45);
    f3.position.set(0.35, 0, 0.2);
    g.add(f3);
    A(g, sph(0.14, M.stone, 8, 6), -0.1, 0.07, 0.35, 0, 0, 0, 1, 0.5, 1);
    return g;
  }

  // ================= FARMYARD (zone 0) =================

  // Farmhouse: main block + side wing, cross-gable pyramid roofs, chimney,
  // porch with posts, shuttered glowing windows. Front faces +z.
  function farmhouseProp() {
    var g = new THREE.Group();
    A(g, box(4.6, 2.6, 3.6, M.creamWall), 0, 1.3, 0);
    A(g, box(2.0, 1.8, 2.4, M.creamWall), -3.1, 0.9, -0.4);
    A(g, cone(3.5, 1.9, M.brick, 4), 0, 3.55, 0, 0, Math.PI / 4);
    A(g, cone(1.8, 1.2, M.brick, 4), -3.1, 2.4, -0.4, 0, Math.PI / 4);
    A(g, box(0.5, 1.9, 0.5, M.brickDark), 1.5, 3.9, -0.8);
    A(g, box(0.66, 0.18, 0.66, M.stone), 1.5, 4.92, -0.8);
    A(g, box(0.9, 1.6, 0.1, M.woodDark), 0, 0.8, 1.83);
    A(g, box(2.4, 0.12, 1.0, M.wood), 0, 2.25, 2.25);
    A(g, cyl(0.07, 0.07, 2.2, M.wood, 8), -1.0, 1.1, 2.6);
    A(g, cyl(0.07, 0.07, 2.2, M.wood, 8), 1.0, 1.1, 2.6);
    A(g, box(1.05, 0.85, 0.05, M.shutterGreen), -1.5, 1.7, 1.81);
    A(g, box(0.7, 0.65, 0.06, M.glowWindow), -1.5, 1.7, 1.84);
    A(g, box(1.05, 0.85, 0.05, M.shutterGreen), 1.5, 1.7, 1.81);
    A(g, box(0.7, 0.65, 0.06, M.glowWindow), 1.5, 1.7, 1.84);
    // Wide footprint: zones.js forces the farmhouse out to |x| = 11.
    g.userData.isFarmhouse = true;
    return g;
  }

  // Chicken coop on legs: sloped roof, open dark doorway, ramp, nesting boxes.
  function chickenCoopProp() {
    var g = new THREE.Group();
    A(g, box(2.0, 1.4, 1.6, M.wood), 0, 1.5, 0);
    var legXs = [-0.85, 0.85];
    var legZs = [-0.65, 0.65];
    for (var i = 0; i < 2; i += 1) {
      for (var j = 0; j < 2; j += 1) {
        A(g, cyl(0.06, 0.06, 0.8, M.woodDark, 6), legXs[i], 0.4, legZs[j]);
      }
    }
    A(g, cone(1.7, 0.9, M.brick, 4), 0, 2.65, 0, 0, Math.PI / 4);
    A(g, box(0.6, 0.8, 0.06, M.darkHole), 0, 1.3, 0.83);
    A(g, box(0.5, 0.06, 1.2, M.woodLight), 0, 0.45, 1.3, -0.5);
    A(g, box(0.5, 0.4, 0.4, M.woodLight), 1.2, 1.3, -0.3);
    A(g, box(0.5, 0.4, 0.4, M.woodLight), 1.2, 1.3, 0.4);
    A(g, cyl(0.04, 0.04, 1.2, M.woodDark, 6), 0, 2.1, 0.85, 0, 0, Math.PI / 2);
    A(g, sph(0.09, M.cream, 8, 6), 0.25, 0.12, 1.55);
    return g;
  }

  // Three chickens pecking: white, brown, golden. Bobs like zones.js chickens.
  function chickenGroupProp() {
    var g = new THREE.Group();
    var c1 = chicken(M.white, true);
    c1.position.set(-0.6, 0, 0.2);
    c1.rotation.y = 0.6;
    g.add(c1);
    var c2 = chicken(M.chickenBrown, false);
    c2.position.set(0.1, 0, -0.3);
    c2.rotation.y = -0.4;
    g.add(c2);
    var c3 = chicken(M.chickenGold, true);
    c3.position.set(0.7, 0, 0.3);
    c3.rotation.y = 2.4;
    g.add(c3);
    g.userData.isChicken = true;
    return g;
  }

  // Windmill: tapered stone tower with brick band, shingled cap, lattice blades.
  // Blades spin via userData.blades, same as the zones.js windmill.
  function windmillProp() {
    var g = new THREE.Group();
    A(g, cyl(0.7, 1.3, 6.2, M.stone, 8), 0, 3.1, 0);
    A(g, cyl(0.98, 1.08, 0.5, M.brick, 8), 0, 1.2, 0);
    A(g, cone(1.0, 1.4, M.brick, 8), 0, 6.9, 0);
    A(g, box(0.7, 1.2, 0.1, M.woodDark), 0, 0.6, 1.28);
    A(g, box(0.5, 0.5, 0.08, M.glowWindow), 0, 4.2, 0.92);
    A(g, sph(0.22, M.woodDark, 10, 8), 0, 6.0, 1.0);
    var blades = new THREE.Group();
    blades.position.set(0, 6.0, 1.05);
    for (var i = 0; i < 4; i += 1) {
      var holder = new THREE.Group();
      holder.rotation.z = i * Math.PI / 2;
      A(holder, box(0.3, 1.8, 0.05, M.cream), 0, 1.0, 0);
      A(holder, box(0.55, 0.35, 0.06, M.woodLight), 0, 1.4, 0);
      blades.add(holder);
    }
    g.add(blades);
    g.userData.blades = blades;
    return g;
  }

  // Colorful wooden fence: posts in cream / brick red / olive / wood, varied heights.
  function fenceColorfulProp() {
    var g = new THREE.Group();
    var xs = [-1.65, -0.55, 0.55, 1.65];
    var hs = [1.0, 1.25, 0.9, 1.15];
    var cols = [M.cream, M.brick, M.leafOlive, M.wood];
    for (var i = 0; i < 4; i += 1) {
      A(g, box(0.16, hs[i], 0.16, cols[i]), xs[i], hs[i] / 2, 0);
    }
    A(g, box(3.6, 0.1, 0.06, M.woodLight), 0, 0.5, 0);
    A(g, box(3.6, 0.1, 0.06, M.woodLight), 0, 0.85, 0);
    A(g, cone(0.14, 0.18, M.woodDark, 4), -0.55, 1.34, 0);
    A(g, cone(0.14, 0.18, M.woodDark, 4), 1.65, 1.24, 0);
    return g;
  }

  // Broken fence: the turkey's escape route. Tilted post, gap, fallen rail,
  // scattered feathers and footprints trailing away.
  function brokenFenceProp() {
    var g = new THREE.Group();
    A(g, box(0.16, 1.1, 0.16, M.wood), -1.5, 0.55, 0);
    A(g, box(0.16, 1.1, 0.16, M.wood), -0.4, 0.56, 0, 0, 0, 0.28);
    A(g, box(0.16, 1.1, 0.16, M.woodDark), 1.5, 0.16, 0.4, Math.PI / 2 - 0.12);
    A(g, box(1.3, 0.1, 0.06, M.woodLight), -1.0, 0.75, 0, 0, 0, -0.12);
    A(g, box(1.6, 0.1, 0.06, M.woodLight), 0.9, 0.08, 0.7, 0, 0.5, 0);
    g.add(feather(0.3, 0.9, 0.5));
    g.add(feather(0.8, 1.2, 2.1));
    g.add(feather(-0.2, 1.4, 1.2));
    A(g, sph(0.09, M.footprint, 6, 4), 0.2, 0.03, 1.6, 0, 0.3, 0, 1, 0.3, 1.7);
    A(g, sph(0.09, M.footprint, 6, 4), 0.55, 0.03, 2.0, 0, -0.2, 0, 1, 0.3, 1.7);
    return g;
  }

  // Hay stack: rounded cone with a cap, tied bands, straw tuft, two pumpkins.
  function hayStackProp() {
    var g = new THREE.Group();
    A(g, cone(1.5, 2.2, M.hay, 10), 0, 1.1, 0);
    A(g, cone(0.9, 0.9, M.hayDark, 10), 0, 2.4, 0);
    A(g, cyl(0.86, 0.86, 0.14, M.strawDark, 10), 0, 1.0, 0);
    A(g, cyl(0.36, 0.36, 0.14, M.strawDark, 10), 0, 1.7, 0);
    A(g, cone(0.25, 0.5, M.straw, 8), 0, 2.95, 0);
    var p1 = pumpkin(0.32, M.pumpkin);
    p1.position.set(1.5, 0, 0.4);
    g.add(p1);
    var p2 = pumpkin(0.24, M.pumpkinPale);
    p2.position.set(-1.4, 0, 0.6);
    g.add(p2);
    return g;
  }

  // Barrels and a feed sack: one standing barrel with iron bands, one on its
  // side, a tied cream sack.
  function barrelClusterProp() {
    var g = new THREE.Group();
    A(g, cyl(0.42, 0.42, 0.9, M.wood, 12), -0.5, 0.45, 0);
    A(g, cyl(0.44, 0.44, 0.08, M.iron, 12), -0.5, 0.7, 0);
    A(g, cyl(0.44, 0.44, 0.08, M.iron, 12), -0.5, 0.2, 0);
    A(g, cyl(0.34, 0.34, 0.7, M.woodLight, 12), 0.6, 0.34, 0.4, 0, 0, Math.PI / 2);
    A(g, cyl(0.36, 0.36, 0.07, M.iron, 12), 0.6, 0.34, 0.4, 0, 0, Math.PI / 2);
    A(g, sph(0.45, M.cream, 10, 8), 0.5, 0.32, -0.55, 0, 0, 0, 1, 0.75, 1);
    A(g, cone(0.14, 0.3, M.cream, 8), 0.5, 0.75, -0.55);
    return g;
  }

  // Overturned feed bucket: bucket on its side, handle arc, spilled feed.
  function overturnedBucketProp() {
    var g = new THREE.Group();
    A(g, cyl(0.32, 0.26, 0.5, M.iron, 10), 0, 0.3, 0, 0, 0, Math.PI / 2);
    var handle = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 6, 12, Math.PI), M.ironDark);
    handle.castShadow = true;
    A(g, handle, 0.1, 0.32, 0.25, 0, Math.PI / 2, 0);
    A(g, sph(0.22, M.cornGold, 8, 6), 0.55, 0.07, 0.3, 0, 0, 0, 1, 0.3, 1);
    A(g, sph(0.16, M.cornGold, 8, 6), 0.85, 0.05, 0.1, 0, 0, 0, 1, 0.3, 1);
    A(g, sph(0.12, M.cornYellow, 8, 6), 0.45, 0.04, 0.55, 0, 0, 0, 1, 0.3, 1);
    A(g, sph(0.05, M.cornYellow, 6, 5), 1.1, 0.05, 0.4);
    A(g, sph(0.05, M.cornYellow, 6, 5), 0.7, 0.05, 0.7);
    return g;
  }

  // Pumpkin patch: five pumpkins of varied sizes, vines and leaves.
  function pumpkinPatchProp() {
    var g = new THREE.Group();
    var spots = [
      [0, 0, 0.5, M.pumpkin], [0.85, 0.3, 0.4, M.pumpkinDeep],
      [-0.8, 0.2, 0.36, M.pumpkinPale], [0.3, -0.5, 0.3, M.pumpkin],
      [-0.35, -0.55, 0.26, M.pumpkinDeep]
    ];
    for (var i = 0; i < spots.length; i += 1) {
      var p = pumpkin(spots[i][2], spots[i][3]);
      p.position.set(spots[i][0], 0, spots[i][1]);
      g.add(p);
    }
    A(g, cyl(0.02, 0.02, 0.9, M.leafGreen, 5), 0.4, 0.05, -0.2, 0, 0, Math.PI / 2 - 0.1);
    A(g, cyl(0.02, 0.02, 0.7, M.leafGreen, 5), -0.5, 0.05, 0.5, 0, 0.7, Math.PI / 2);
    A(g, cone(0.22, 0.5, M.leafMid, 6), 1.1, 0.23, -0.3, -Math.PI / 2, 0.4, 0, 1, 1, 0.3);
    A(g, cone(0.22, 0.5, M.leafGreen, 6), -1.0, 0.23, -0.4, -Math.PI / 2, 2.2, 0, 1, 1, 0.3);
    return g;
  }

  // Vegetable garden rows: soil mounds with leafy sprouts and carrot tops.
  function vegGardenProp() {
    var g = new THREE.Group();
    var zs = [-0.7, 0, 0.7];
    for (var r = 0; r < 3; r += 1) {
      A(g, box(2.2, 0.25, 0.5, M.soilDark), 0, 0.12, zs[r]);
    }
    var sprouts = [
      [-0.8, -0.7, M.leafGreen], [-0.2, -0.7, M.leafMid], [0.5, -0.7, M.leafGreen],
      [-0.5, 0, M.leafMid], [0.3, 0, M.leafGreen], [-0.9, 0.7, M.leafGreen],
      [0.0, 0.7, M.leafMid], [0.7, 0.7, M.leafGreen]
    ];
    for (var s = 0; s < sprouts.length; s += 1) {
      A(g, cone(0.14, 0.4, sprouts[s][2], 6), sprouts[s][0], 0.45, sprouts[s][1]);
    }
    A(g, cone(0.1, 0.3, M.pumpkin, 6), 0.85, 0.3, 0);
    A(g, cone(0.1, 0.3, M.pumpkin, 6), -0.35, 0.3, 0.7);
    return g;
  }

  // Painted farm sign: board on two posts, pumpkin emblem, red arrow.
  function farmSignProp() {
    var g = new THREE.Group();
    A(g, box(0.14, 1.5, 0.14, M.woodDark), -0.65, 0.75, 0);
    A(g, box(0.14, 1.5, 0.14, M.woodDark), 0.65, 0.75, 0);
    A(g, box(1.6, 0.8, 0.08, M.cream), 0, 1.6, 0);
    A(g, sph(0.22, M.pumpkin, 8, 6), -0.4, 1.6, 0.07, 0, 0, 0, 1, 0.8, 1);
    A(g, box(0.5, 0.14, 0.05, M.brick), 0.25, 1.6, 0.06);
    A(g, box(1.8, 0.1, 0.16, M.wood), 0, 2.05, 0);
    return g;
  }

  // Rustic lantern on a post: stone base, hanging cage, warm glowing bulb.
  function lanternPostProp() {
    var g = new THREE.Group();
    A(g, cyl(0.3, 0.35, 0.25, M.stone, 8), 0, 0.12, 0);
    A(g, cyl(0.09, 0.11, 2.4, M.woodDark, 8), 0, 1.2, 0);
    A(g, box(0.7, 0.08, 0.08, M.woodDark), 0.25, 2.3, 0);
    A(g, cyl(0.22, 0.18, 0.4, M.ironDark, 8), 0.55, 1.95, 0);
    A(g, sph(0.16, M.glowBulb, 10, 8), 0.55, 1.95, 0);
    A(g, cone(0.24, 0.18, M.ironDark, 8), 0.55, 2.22, 0);
    return g;
  }

  // Flower patch: five stemmed flowers, grass blades, a pebble.
  function flowerPatchProp() {
    var g = new THREE.Group();
    var cols = [M.flowerPink, M.flowerYellow, M.flowerPurple, M.flowerPink, M.flowerYellow];
    var xs = [-0.7, -0.3, 0.1, 0.5, 0.8];
    var zs = [0.2, -0.3, 0.35, -0.1, 0.3];
    var hs = [0.5, 0.65, 0.45, 0.6, 0.5];
    for (var i = 0; i < 5; i += 1) {
      var f = flower(cols[i], hs[i]);
      f.position.set(xs[i], 0, zs[i]);
      g.add(f);
    }
    A(g, cone(0.07, 0.5, M.leafGreen, 6), -0.5, 0.25, 0.5);
    A(g, cone(0.07, 0.4, M.leafOlive, 6), 0.65, 0.2, 0.45);
    A(g, sph(0.12, M.stone, 8, 6), 0.2, 0.06, -0.45, 0, 0, 0, 1, 0.5, 1);
    return g;
  }

  // Farm tools leaning on a post: pitchfork, shovel, small bucket.
  function farmToolsProp() {
    var g = new THREE.Group();
    A(g, box(0.18, 2.0, 0.18, M.wood), 0, 1.0, -0.3, 0, 0, 0.08);
    A(g, cyl(0.04, 0.04, 1.6, M.woodLight, 6), -0.45, 0.95, 0.1, 0, 0, 0.25);
    A(g, box(0.3, 0.05, 0.05, M.iron), -0.66, 1.68, 0.1, 0, 0, 0.25);
    A(g, box(0.04, 0.4, 0.04, M.iron), -0.76, 1.85, 0.1, 0, 0, 0.25);
    A(g, box(0.04, 0.4, 0.04, M.iron), -0.66, 1.88, 0.1, 0, 0, 0.25);
    A(g, box(0.04, 0.4, 0.04, M.iron), -0.56, 1.85, 0.1, 0, 0, 0.25);
    A(g, cyl(0.04, 0.04, 1.4, M.wood, 6), 0.45, 0.85, 0.1, 0, 0, -0.2);
    A(g, box(0.28, 0.4, 0.04, M.iron), 0.6, 0.25, 0.1, 0, 0, -0.2);
    A(g, cyl(0.25, 0.2, 0.35, M.woodLight, 10), -0.1, 0.18, 0.55);
    return g;
  }

  // Farmer footprints trailing across the yard, with two lost feathers.
  function footprintTrailProp() {
    var g = new THREE.Group();
    for (var i = 0; i < 8; i += 1) {
      var side = (i % 2 === 0) ? -0.14 : 0.14;
      A(g, sph(0.09, M.footprint, 6, 4), side, 0.03, -1.4 + i * 0.4, 0, (i % 2 ? -0.2 : 0.2), 0, 1, 0.3, 1.7);
    }
    g.add(feather(0.5, 0.9, 1.0));
    g.add(feather(-0.4, 1.3, 2.4));
    return g;
  }

  // ================= CORNFIELD (zone 1) =================

  // Dense corn cluster: five stalks of varied heights, angular layered leaves,
  // visible yellow ears. Reads as a corn clump, not three sticks.
  function cornClusterProp() {
    var g = new THREE.Group();
    var stalks = [
      [0, 0, 2.9, 0], [0.5, 0.3, 2.5, 0.5], [-0.5, 0.2, 2.7, -0.4],
      [0.25, -0.4, 2.4, 0.3], [-0.3, -0.35, 2.6, 2.6]
    ];
    for (var i = 0; i < stalks.length; i += 1) {
      var s = stalks[i];
      A(g, cyl(0.05, 0.08, s[2], M.stalkGreen, 6), s[0], s[2] / 2, s[1]);
      A(g, cone(0.32, 1.3, (i % 2 ? M.leafMid : M.leafGreen), 6), s[0] + 0.2, s[2] * 0.62, s[1], 0, 0, s[3], 1, 1, 0.25);
      if (i < 2) {
        A(g, cone(0.26, 1.0, M.leafOlive, 6), s[0] - 0.18, s[2] * 0.8, s[1], 0.3, 0, -s[3], 1, 1, 0.25);
      }
    }
    // Three ears are enough to keep the mesh budget; leaves carry the rest.
    A(g, cyl(0.09, 0.09, 0.5, M.cornYellow, 8), 0.2, 1.5, 0.15, 0, 0, 0.3);
    A(g, cyl(0.09, 0.09, 0.5, M.cornYellow, 8), -0.35, 1.6, 0.35, 0, 0, -0.3);
    A(g, cyl(0.09, 0.09, 0.5, M.cornGold, 8), 0.45, 1.4, -0.25, 0, 0, 0.35);
    return g;
  }

  // Tall single row: four stalks in a line receding along z, tassel on top.
  function cornRowProp() {
    var g = new THREE.Group();
    var zs = [-1.5, -0.5, 0.5, 1.5];
    var hs = [3.1, 3.4, 3.0, 3.3];
    for (var i = 0; i < 4; i += 1) {
      A(g, cyl(0.05, 0.09, hs[i], M.stalkGreen, 6), 0, hs[i] / 2, zs[i]);
      A(g, cone(0.3, 1.4, (i % 2 ? M.leafGreen : M.leafMid), 6), 0.2, hs[i] * 0.6, zs[i], 0, 0, 0.5, 1, 1, 0.25);
      A(g, cone(0.24, 1.0, M.leafGold, 6), -0.18, hs[i] * 0.82, zs[i], 0.2, 0, -0.5, 1, 1, 0.25);
    }
    A(g, cyl(0.09, 0.09, 0.5, M.cornYellow, 8), 0.18, 1.9, -0.5, 0, 0, 0.3);
    A(g, cyl(0.09, 0.09, 0.5, M.cornYellow, 8), -0.18, 1.8, 1.5, 0, 0, -0.3);
    A(g, cone(0.14, 0.4, M.cornGold, 6), 0, 3.6, -0.5);
    return g;
  }

  // Scarecrow: post + crossbar, plaid shirt, straw hat, crow on the shoulder.
  function scarecrowProp() {
    var g = new THREE.Group();
    A(g, cyl(0.07, 0.09, 2.2, M.woodDark, 6), 0, 1.1, 0);
    A(g, box(1.6, 0.09, 0.09, M.woodDark), 0, 1.7, 0);
    A(g, box(0.9, 0.8, 0.25, M.plaid), 0, 1.5, 0);
    A(g, sph(0.28, M.straw, 10, 8), 0, 2.15, 0);
    A(g, cyl(0.42, 0.42, 0.05, M.strawDark, 10), 0, 2.32, 0);
    A(g, cone(0.3, 0.35, M.strawDark, 10), 0, 2.5, 0);
    A(g, cone(0.08, 0.3, M.straw, 6), -0.85, 1.7, 0, 0, 0, 1.2);
    A(g, cone(0.08, 0.3, M.straw, 6), 0.85, 1.7, 0, 0, 0, -1.2);
    A(g, sph(0.14, M.black, 8, 6), 0.55, 1.95, 0.12, 0, 0, 0, 1, 0.8, 1.4);
    A(g, sph(0.08, M.black, 8, 6), 0.55, 2.08, 0.24);
    A(g, cone(0.04, 0.12, M.beakOrange, 6), 0.55, 2.06, 0.36, Math.PI / 2);
    return g;
  }

  // Cornfield pumpkin patch: three pumpkins, leaves, one corn-stalk remnant.
  function cornPumpkinPatchProp() {
    var g = new THREE.Group();
    var p1 = pumpkin(0.45, M.pumpkin);
    p1.position.set(-0.5, 0, 0.2);
    g.add(p1);
    var p2 = pumpkin(0.34, M.pumpkinDeep);
    p2.position.set(0.5, 0, -0.3);
    g.add(p2);
    var p3 = pumpkin(0.28, M.pumpkinPale);
    p3.position.set(0.2, 0, 0.7);
    g.add(p3);
    A(g, cone(0.22, 0.5, M.leafMid, 6), 0.9, 0.23, 0.4, -Math.PI / 2, 0.8, 0, 1, 1, 0.3);
    A(g, cone(0.22, 0.5, M.leafGold, 6), -0.9, 0.23, -0.5, -Math.PI / 2, 2.0, 0, 1, 1, 0.3);
    A(g, cyl(0.05, 0.08, 1.4, M.stalkGreen, 6), -0.2, 0.7, -0.8, 0, 0, 0.35);
    return g;
  }

  // Tall field sign: post, board, red arrow, corn-ear emblem.
  function cornSignProp() {
    var g = new THREE.Group();
    A(g, cyl(0.09, 0.11, 2.4, M.woodDark, 8), 0, 1.2, 0);
    A(g, box(1.5, 0.7, 0.08, M.woodPale), 0, 2.2, 0);
    A(g, box(0.5, 0.14, 0.05, M.brick), 0.2, 2.2, 0.06);
    A(g, cyl(0.09, 0.09, 0.45, M.cornYellow, 8), -0.45, 2.2, 0.06, 0, 0, 0.4);
    A(g, box(1.7, 0.1, 0.16, M.wood), 0, 2.6, 0);
    return g;
  }

  // Wheelbarrow with a hay load: basin, wheel, legs, handles.
  function wheelbarrowProp() {
    var g = new THREE.Group();
    A(g, box(1.0, 0.35, 0.6, M.wood), 0, 0.55, 0);
    A(g, cyl(0.28, 0.28, 0.12, M.ironDark, 12), 0, 0.28, 0.45, Math.PI / 2);
    A(g, box(0.08, 0.4, 0.08, M.woodDark), -0.35, 0.2, -0.35);
    A(g, box(0.08, 0.4, 0.08, M.woodDark), 0.35, 0.2, -0.35);
    A(g, cyl(0.03, 0.03, 0.9, M.wood, 6), -0.25, 0.45, -0.6, -0.5, 0, 0);
    A(g, cyl(0.03, 0.03, 0.9, M.wood, 6), 0.25, 0.45, -0.6, -0.5, 0, 0);
    A(g, sph(0.5, M.hay, 10, 8), 0, 0.75, 0, 0, 0, 0, 1, 0.45, 1);
    return g;
  }

  // Stacked crates with corn cobs on top.
  function crateStackProp() {
    var g = new THREE.Group();
    A(g, box(0.9, 0.5, 0.9, M.wood), 0, 0.25, 0);
    A(g, box(0.7, 0.45, 0.7, M.woodLight), 0.1, 0.72, -0.05, 0, 0.3);
    A(g, box(0.92, 0.08, 0.06, M.woodDark), 0, 0.42, 0.46);
    A(g, box(0.92, 0.08, 0.06, M.woodDark), 0, 0.12, 0.46);
    A(g, cyl(0.08, 0.08, 0.45, M.cornYellow, 8), -0.15, 1.05, 0.1, 0, 0, 0.3);
    A(g, cyl(0.08, 0.08, 0.45, M.cornGold, 8), 0.15, 1.05, -0.1, 0, 0, -0.3);
    A(g, cyl(0.08, 0.08, 0.4, M.cornYellow, 8), 0.3, 1.02, 0.2, 0, 0, 0.5);
    return g;
  }

  // Round hay bale with tied bands, straw tuft, small pumpkin.
  function hayBaleRoundProp() {
    var g = new THREE.Group();
    A(g, cyl(0.85, 0.85, 1.3, M.hay, 14), 0, 0.85, 0, 0, 0, Math.PI / 2);
    A(g, cyl(0.87, 0.87, 0.15, M.hayDark, 14), 0, 0.85, -0.35, 0, 0, Math.PI / 2);
    A(g, cyl(0.87, 0.87, 0.15, M.hayDark, 14), 0, 0.85, 0.35, 0, 0, Math.PI / 2);
    A(g, cone(0.2, 0.4, M.straw, 8), 0.3, 1.75, 0, 0, 0, 0.3);
    var p = pumpkin(0.26, M.pumpkin);
    p.position.set(1.1, 0, 0.5);
    g.add(p);
    return g;
  }

  // Field light: post with a crossarm and two warm glowing bulbs.
  function fieldLightProp() {
    var g = new THREE.Group();
    A(g, cyl(0.3, 0.35, 0.25, M.stone, 8), 0, 0.12, 0);
    A(g, cyl(0.08, 0.1, 3.0, M.woodDark, 8), 0, 1.5, 0);
    A(g, box(0.9, 0.08, 0.08, M.woodDark), 0, 2.9, 0);
    A(g, cyl(0.015, 0.015, 0.2, M.ironDark, 5), -0.35, 2.76, 0);
    A(g, cyl(0.015, 0.015, 0.2, M.ironDark, 5), 0.35, 2.76, 0);
    A(g, sph(0.14, M.glowBulb, 10, 8), -0.35, 2.6, 0);
    A(g, sph(0.14, M.glowBulb, 10, 8), 0.35, 2.6, 0);
    return g;
  }

  // Fallen leaves: flat orange / yellow leaf shapes scattered at the base.
  function fallenLeavesProp() {
    var g = new THREE.Group();
    var cols = [M.canopyOrange, M.canopyGold, M.canopyRed, M.canopyYellow, M.canopyOrange, M.canopyGold, M.canopyRed, M.canopyYellow];
    var xs = [-0.9, -0.4, 0.1, 0.6, 0.9, -0.7, 0.3, 0.0];
    var zs = [0.4, -0.5, 0.6, -0.2, 0.5, 0.8, -0.8, 0.0];
    for (var i = 0; i < 8; i += 1) {
      A(g, cone(0.16, 0.42, cols[i], 5), xs[i], 0.17, zs[i], -Math.PI / 2 + 0.15, i * 0.9, 0, 1, 1, 0.3);
    }
    A(g, cyl(0.02, 0.02, 0.7, M.trunkDark, 5), 0.2, 0.03, 0.3, 0, 0.7, Math.PI / 2);
    return g;
  }

  // ================= EXPORTS =================
  // zones.js (via the coordinator's wiring) cycles these per zone, 14 props
  // each, recycled. Vegetation builders are shared between both arrays.

  GG.FARM_PROPS = [
    farmhouseProp, chickenCoopProp, chickenGroupProp, windmillProp,
    fenceColorfulProp, brokenFenceProp, hayStackProp, barrelClusterProp,
    overturnedBucketProp, pumpkinPatchProp, vegGardenProp, farmSignProp,
    lanternPostProp, flowerPatchProp, farmToolsProp, footprintTrailProp,
    autumnTreeProp, bigAutumnTreeProp, pineTreeProp, orchardTreeProp,
    bushProp, grassTuftProp, mushroomClusterProp, wildflowerProp
  ];

  GG.CORN_PROPS = [
    cornClusterProp, cornRowProp, scarecrowProp, cornPumpkinPatchProp,
    cornSignProp, wheelbarrowProp, crateStackProp, hayBaleRoundProp,
    fieldLightProp, fallenLeavesProp,
    autumnTreeProp, bigAutumnTreeProp, pineTreeProp, orchardTreeProp,
    bushProp, grassTuftProp, mushroomClusterProp, wildflowerProp
  ];
})();
