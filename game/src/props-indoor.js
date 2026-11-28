// GOBBLE GETAWAY: FARMAGEDDON — handcrafted indoor props (barn + kitchen).
// One clear job: replace the generic primitive side props of zones 2 and 3 with
// low-poly storybook art. Decorative ONLY: builders return a THREE.Group with
// origin at ground level, front facing +z, sized to read at gameplay-camera
// distance. Nothing here touches gameplay, collision, lanes or speeds.
// Classic script, ES5 only: IIFE, 'use strict', var only, shared materials.
(function () {
  'use strict';

  var GG = window.GG || (window.GG = {});
  var THREE = window.THREE;

  // ---- Shared materials (defined once; every builder reuses them). ----
  function std(color, rough, metal, emissive, ei) {
    var m = new THREE.MeshStandardMaterial({ color: color, roughness: rough == null ? 0.9 : rough, metalness: metal == null ? 0.02 : metal });
    if (emissive != null) {
      m.emissive = new THREE.Color(emissive);
      m.emissiveIntensity = ei == null ? 1 : ei;
    }
    return m;
  }

  var M = {
    woodDark: std(0x5d3f1f, 0.95),
    wood: std(0x6b4a26, 0.95),
    woodMid: std(0x8a6b42, 0.95),
    woodLight: std(0xc9a06a, 0.9),
    woodPale: std(0xd9b98a, 0.9),
    plankRed: std(0x8a4a30, 0.9),
    hay: std(0xd9a83a, 1),
    hayDark: std(0xb8862e, 1),
    straw: std(0xe8c96a, 1),
    iron: std(0x3a3a3a, 0.5, 0.6),
    steel: std(0x9aa4a8, 0.35, 0.7),
    steelBright: std(0xc7d3da, 0.25, 0.8),
    brass: std(0xc9a227, 0.35, 0.7),
    black: std(0x1a1a1a, 0.9),
    darkGrey: std(0x444444, 0.5, 0.3),
    red: std(0xa8432e, 0.85),
    brickRed: std(0xb05038, 0.9),
    cream: std(0xf0e2c4, 0.85),
    creamTile: std(0xe8dcc0, 0.6),
    white: std(0xf5f0e0, 0.9),
    orange: std(0xe67e22, 0.85),
    pumpkin: std(0xd96c1e, 0.9),
    green: std(0x2e7d32, 0.9),
    olive: std(0x6b7a3a, 0.9),
    leafGreen: std(0x43a047, 0.9),
    teal: std(0x3a7a6a, 0.8),
    mustard: std(0xe0a52e, 0.85),
    flour: std(0xfaf6ee, 1),
    glassAmber: std(0xffc46b, 0.3, 0, 0xff9a2a, 1.8),
    glowHot: std(0x7a2a00, 0.4, 0, 0xff5a00, 2.4),
    glowWarm: std(0xffd98a, 0.4, 0, 0xff9a2a, 1.4),
    ovenRed: std(0x9e3b2a, 0.6),
    ovenCream: std(0xf5e9d0, 0.5),
    tileBlue: std(0x5a7a8a, 0.7),
    tileGreen: std(0x7a8a4a, 0.7),
  };
  var cageIron = std(0x2a1a0a, 0.8, 0.4);
  cageIron.side = THREE.DoubleSide;
  var haloMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
  var steamMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.55 });

  // ---- Mesh helpers (geometry per mesh, material always shared). ----
  function mesh(geo, material) {
    var m = new THREE.Mesh(geo, material);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
  function box(w, h, d, material) {
    return mesh(new THREE.BoxGeometry(w, h, d), material);
  }
  function cyl(rt, rb, h, material, seg) {
    return mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), material);
  }
  function sph(r, material, w, h) {
    return mesh(new THREE.SphereGeometry(r, w || 12, h || 10), material);
  }
  function cone(r, h, material, seg) {
    return mesh(new THREE.ConeGeometry(r, h, seg || 10), material);
  }
  function torus(r, tube, material, seg) {
    return mesh(new THREE.TorusGeometry(r, tube, 8, seg || 14), material);
  }
  function put(parent, m, x, y, z, rz, ry, rx) {
    m.position.set(x, y, z);
    if (rz) m.rotation.z = rz;
    if (ry) m.rotation.y = ry;
    if (rx) m.rotation.x = rx;
    parent.add(m);
    return m;
  }

  // ================= BARN (zone 2) =================

  // Structural bent: two chunky posts, top beam, collar tie, diagonal braces,
  // wooden pegs and stone feet. Reads as a barn frame, not a flat rectangle.
  function barnBentProp() {
    var g = new THREE.Group();
    var i, peg;
    for (i = -1; i <= 1; i += 2) {
      put(g, box(0.55, 5.4, 0.55, M.woodDark), i * 2.6, 2.7, 0);
      put(g, box(0.7, 0.25, 0.7, M.woodMid), i * 2.6, 5.45, 0); // cap
      put(g, box(0.9, 0.3, 0.9, M.iron), i * 2.6, 0.15, 0); // stone foot
      put(g, box(0.4, 2.2, 0.4, M.wood), i * 1.7, 4.2, 0, i * 0.6); // brace
    }
    put(g, box(6.0, 0.55, 0.6, M.woodDark), 0, 5.6, 0); // top beam
    put(g, box(4.4, 0.35, 0.4, M.wood), 0, 4.4, 0); // collar tie
    for (i = 0; i < 4; i += 1) {
      peg = cyl(0.07, 0.07, 0.14, M.woodLight, 8);
      peg.rotation.x = Math.PI / 2;
      put(g, peg, (i - 1.5) * 1.4, 5.6, 0.34);
    }
    return g;
  }

  // Double barn doors, one swung ajar, cross-braced, iron hinges, hay spilling.
  function barnDoorsProp() {
    var g = new THREE.Group();
    var i;
    for (i = -1; i <= 1; i += 2) {
      put(g, box(0.5, 4.6, 0.5, M.woodDark), i * 2.2, 2.3, 0); // frame posts
    }
    put(g, box(4.9, 0.5, 0.5, M.woodDark), 0, 4.6, 0); // lintel
    var left = box(1.9, 4.2, 0.18, M.plankRed);
    put(g, left, -1.05, 2.1, 0.1);
    var right = new THREE.Group();
    var panel = box(1.9, 4.2, 0.18, M.plankRed);
    panel.position.set(0, 2.1, 0);
    right.add(panel);
    var brace1 = box(1.7, 0.22, 0.06, M.woodDark);
    brace1.position.set(0, 2.1, 0.12);
    brace1.rotation.z = 0.7;
    right.add(brace1);
    var brace2 = box(1.7, 0.22, 0.06, M.woodDark);
    brace2.position.set(0, 2.1, 0.12);
    brace2.rotation.z = -0.7;
    right.add(brace2);
    right.position.set(1.05, 0, 0.1);
    right.rotation.y = -0.85; // swung ajar, dark gap behind
    g.add(right);
    var braceL = box(1.7, 0.22, 0.06, M.woodDark);
    put(g, braceL, -1.05, 2.1, 0.22, 0.7);
    for (i = 0; i < 4; i += 1) {
      put(g, box(0.5, 0.12, 0.05, M.iron), -1.9 + (i % 2) * 0.3 + Math.floor(i / 2) * 1.6, 1.2 + Math.floor(i / 2) * 1.8, 0.22);
    }
    put(g, box(4.6, 0.22, 0.8, M.woodMid), 0, 0.11, 0.3); // threshold
    for (i = 0; i < 3; i += 1) { // spilled hay tufts
      var tuft = sph(0.28, M.hay, 8, 6);
      tuft.scale.set(1, 0.45, 1);
      put(g, tuft, 1.4 + i * 0.45, 0.12, 0.9 - i * 0.25);
    }
    return g;
  }

  // Hayloft edge: plank floor, edge beam, hanging hay, ladder.
  function hayloftProp() {
    var g = new THREE.Group();
    var i;
    put(g, box(4.6, 0.35, 1.6, M.woodMid), 0, 3.6, -0.4); // loft floor
    put(g, box(4.6, 0.4, 0.4, M.woodDark), 0, 3.5, 0.45); // edge beam
    for (i = -1; i <= 1; i += 2) {
      put(g, box(0.35, 3.6, 0.35, M.woodDark), i * 2.1, 1.8, 0.3); // supports
    }
    for (i = 0; i < 3; i += 1) { // hay hanging over the edge
      put(g, cone(0.3, 0.9, M.hay, 8), (i - 1) * 1.3, 3.0, 0.5, 0, 0, Math.PI);
    }
    for (i = -1; i <= 1; i += 2) {
      put(g, cyl(0.05, 0.05, 3.6, M.woodLight, 6), i * 0.35 + 1.6, 1.8, 0.55); // ladder rails
    }
    for (i = 0; i < 3; i += 1) {
      put(g, cyl(0.04, 0.04, 0.7, M.woodLight, 6), 1.6, 0.7 + i * 0.9, 0.55, 0, 0, Math.PI / 2); // rungs
    }
    return g;
  }

  // Hay bale pyramid: three bales below, two above, twine bands.
  function hayPyramidProp() {
    var g = new THREE.Group();
    var i, bale, band;
    var spots = [[-1.1, 0.75, 0], [1.1, 0.75, 0], [0, 0.75, 0.9], [-0.55, 2.2, 0.3], [0.55, 2.2, 0.3]];
    for (i = 0; i < 5; i += 1) {
      bale = cyl(0.72, 0.72, 1.4, M.hay, 12);
      bale.rotation.z = Math.PI / 2;
      bale.rotation.y = (i % 2) * 0.5;
      put(g, bale, spots[i][0], spots[i][1], spots[i][2]);
    }
    for (i = 0; i < 3; i += 1) {
      band = cyl(0.74, 0.74, 0.18, M.hayDark, 12);
      band.rotation.z = Math.PI / 2;
      put(g, band, spots[i][0], spots[i][1], spots[i][2]);
    }
    return g;
  }

  // Vintage barn tractor, chunkier than the farmyard one: big rear wheels with
  // hubs, tall exhaust, open steering wheel, seat and grille.
  function barnTractorProp() {
    var g = new THREE.Group();
    var i, wheel, hub;
    put(g, box(2.4, 0.8, 1.3, M.red), 0, 1.0, 0); // body
    put(g, box(1.1, 0.7, 1.1, M.red), 0.75, 1.6, 0); // hood
    put(g, box(0.18, 0.6, 1.0, M.iron), 1.35, 1.5, 0); // grille
    put(g, box(0.7, 0.12, 0.7, M.woodDark), -0.7, 1.55, 0); // seat
    put(g, cyl(0.06, 0.06, 0.7, M.iron, 8), -0.2, 1.7, 0, 0.5); // steering column
    put(g, torus(0.32, 0.05, M.woodDark, 12), -0.05, 2.0, 0, 0, 0, 0.5); // steering wheel
    put(g, cyl(0.09, 0.11, 1.3, M.iron, 8), 0.9, 2.3, 0.35); // exhaust pipe
    put(g, cyl(0.13, 0.13, 0.18, M.black, 8), 0.9, 3.0, 0.35); // exhaust tip
    for (i = -1; i <= 1; i += 2) {
      wheel = cyl(0.85, 0.85, 0.4, M.black, 12);
      wheel.rotation.x = Math.PI / 2;
      put(g, wheel, -0.85, 0.85, i * 0.75);
      hub = cyl(0.3, 0.3, 0.44, M.mustard, 10);
      hub.rotation.x = Math.PI / 2;
      put(g, hub, -0.85, 0.85, i * 0.75);
      wheel = cyl(0.5, 0.5, 0.3, M.black, 12);
      wheel.rotation.x = Math.PI / 2;
      put(g, wheel, 0.9, 0.5, i * 0.75);
      hub = cyl(0.18, 0.18, 0.34, M.mustard, 10);
      hub.rotation.x = Math.PI / 2;
      put(g, hub, 0.9, 0.5, i * 0.75);
    }
    return g;
  }

  // Wooden farm wagon with spoked wheels, side rails, shaft and a hay load.
  function wagonProp() {
    var g = new THREE.Group();
    var i, wheel, spoke;
    put(g, box(2.6, 0.25, 1.5, M.woodMid), 0, 0.85, 0); // bed
    for (i = -1; i <= 1; i += 2) {
      put(g, box(2.6, 0.5, 0.12, M.wood), 0, 1.2, i * 0.72); // side rails
      put(g, box(0.12, 0.5, 1.5, M.wood), i * 1.25, 1.2, 0); // end rails
    }
    put(g, cyl(0.07, 0.07, 1.8, M.iron, 8), 0, 0.55, 0, 0, 0, Math.PI / 2); // axle
    for (i = -1; i <= 1; i += 2) {
      wheel = torus(0.62, 0.09, M.woodDark, 14);
      wheel.rotation.y = Math.PI / 2;
      put(g, wheel, 0.2, 0.62, i * 0.85);
      put(g, cyl(0.14, 0.14, 0.16, M.iron, 8), 0.2, 0.62, i * 0.85, 0, 0, Math.PI / 2); // hub
      for (var s = 0; s < 2; s += 1) {
        spoke = box(0.06, 1.1, 0.06, M.woodLight);
        spoke.position.set(0.2, 0.62, i * 0.85);
        spoke.rotation.x = s * Math.PI / 2;
        g.add(spoke);
      }
    }
    put(g, cyl(0.08, 0.08, 1.6, M.wood), 1.9, 0.7, 0, 0, 0, Math.PI / 2 - 0.15); // shaft
    var load = sph(0.9, M.hay, 10, 8);
    load.scale.set(1.3, 0.55, 0.8);
    put(g, load, -0.2, 1.2, 0);
    return g;
  }

  // Hanging tools board: pegboard with hammer, saw, pitchfork and coiled rope.
  function toolsBoardProp() {
    var g = new THREE.Group();
    var i;
    put(g, box(2.4, 2.6, 0.12, M.wood), 0, 2.4, 0); // pegboard
    for (i = -1; i <= 1; i += 2) {
      put(g, box(0.16, 1.1, 0.16, M.woodDark), i * 1.0, 0.55, 0); // legs
    }
    put(g, cyl(0.05, 0.06, 1.0, M.woodLight, 6), -0.7, 2.7, 0.1, 0.15); // hammer handle
    put(g, box(0.34, 0.22, 0.1, M.iron), -0.82, 3.25, 0.1, 0.15); // hammer head
    put(g, box(0.7, 0.3, 0.05, M.steelBright), 0.55, 2.2, 0.1, -0.35); // saw blade
    put(g, box(0.25, 0.28, 0.06, M.woodDark), 0.95, 2.05, 0.1, -0.35); // saw grip
    put(g, cyl(0.05, 0.05, 1.3, M.woodLight, 6), 0.1, 2.9, 0.1); // pitchfork handle
    put(g, box(0.4, 0.12, 0.06, M.iron), 0.1, 3.6, 0.1); // pitchfork head bar
    for (i = -1; i <= 1; i += 1) {
      put(g, cone(0.05, 0.4, M.iron, 6), 0.1 + i * 0.15, 3.85, 0.1); // tines
    }
    put(g, torus(0.32, 0.09, M.straw, 12), -0.65, 1.6, 0.1); // coiled rope
    return g;
  }

  // Barrel, milk churn, a fallen pumpkin and boots by the door.
  function barrelChurnProp() {
    var g = new THREE.Group();
    put(g, cyl(0.55, 0.5, 1.15, M.woodMid, 12), -0.9, 0.58, 0); // barrel
    put(g, cyl(0.57, 0.57, 0.09, M.iron, 12), -0.9, 0.9, 0); // barrel ring
    put(g, cyl(0.57, 0.57, 0.09, M.iron, 12), -0.9, 0.3, 0); // barrel ring
    put(g, cyl(0.34, 0.42, 0.9, M.steel, 12), 0.3, 0.45, 0.1); // milk churn
    put(g, cyl(0.2, 0.3, 0.25, M.steel, 10), 0.3, 1.0, 0.1); // churn neck
    put(g, cyl(0.22, 0.22, 0.08, M.brass, 10), 0.3, 1.15, 0.1); // churn lid
    var pumpkin = sph(0.45, M.pumpkin, 12, 10);
    pumpkin.scale.set(1, 0.8, 1);
    put(g, pumpkin, 1.15, 0.36, 0.5); // fallen pumpkin
    put(g, cyl(0.05, 0.08, 0.25, M.green, 6), 1.15, 0.75, 0.5, 0.3); // stem
    put(g, box(0.3, 0.35, 0.55, M.woodDark), 1.3, 0.18, -0.5); // boot
    put(g, box(0.3, 0.35, 0.55, M.woodDark), 0.9, 0.18, -0.55, 0, 0.3); // boot
    return g;
  }

  // Rustic hanging lantern: beam stub, chain, caged lamp with warm glow.
  function lanternHangingProp() {
    var g = new THREE.Group();
    put(g, box(2.2, 0.3, 0.3, M.woodDark), 0, 4.6, 0); // beam stub
    put(g, cyl(0.03, 0.03, 0.9, M.iron, 6), 0, 4.0, 0); // chain
    put(g, torus(0.12, 0.03, M.iron, 8), 0, 3.5, 0); // hanging ring
    put(g, cyl(0.3, 0.36, 0.5, M.iron, 10), 0, 3.2, 0); // cage top
    var cage = mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.55, 10, 1, true), cageIron);
    put(g, cage, 0, 2.85, 0);
    put(g, sph(0.22, M.glassAmber, 10, 8), 0, 2.85, 0); // glowing glass
    put(g, cyl(0.3, 0.3, 0.08, M.iron, 10), 0, 2.55, 0); // cage base
    put(g, torus(0.2, 0.03, M.iron, 10), 0, 3.5, 0, 0, Math.PI / 2); // handle arc
    return g;
  }

  // ================= KITCHEN (zone 3) =================

  // Oversized rounded refrigerator: two doors, handles, magnets, freezer line.
  function fridgeProp() {
    var g = new THREE.Group();
    var i;
    put(g, box(2.6, 4.6, 1.6, M.cream), 0, 2.3, 0); // body
    var top = cyl(1.3, 1.3, 1.6, M.cream, 12);
    top.rotation.x = Math.PI / 2;
    put(g, top, 0, 4.6, 0); // rounded top
    put(g, box(2.4, 1.3, 0.1, M.ovenCream), 0, 3.8, 0.82); // freezer door
    put(g, box(2.4, 2.4, 0.1, M.ovenCream), 0, 1.85, 0.82); // fridge door
    put(g, box(2.4, 0.08, 0.12, M.iron), 0, 3.1, 0.85); // freezer line
    put(g, box(0.12, 0.9, 0.1, M.iron), 1.0, 3.8, 0.9); // freezer handle
    put(g, box(0.12, 0.9, 0.1, M.iron), 1.0, 1.85, 0.9); // fridge handle
    var magnetColors = [M.red, M.mustard, M.teal, M.orange];
    for (i = 0; i < 4; i += 1) {
      put(g, box(0.22, 0.22, 0.04, magnetColors[i]), -0.8 + (i % 2) * 0.5, 2.2 - Math.floor(i / 2) * 0.5, 0.9);
    }
    for (i = -1; i <= 1; i += 2) {
      put(g, box(0.3, 0.25, 0.3, M.iron), i * 1.0, 0.12, 0); // feet
    }
    return g;
  }

  // Huge cutting board with a MASSIVE carving knife lying flat on it.
  // Echoes the obstacle knife (steel blade, brass bolster, wood handle, rivets)
  // but lies flat, off-track, clearly decor — never plunged, never on a lane.
  function boardKnifeProp() {
    var g = new THREE.Group();
    put(g, box(2.8, 0.35, 1.6, M.woodLight), 0, 0.55, 0); // thick board
    put(g, box(2.9, 0.1, 1.7, M.woodMid), 0, 0.32, 0); // groove edge / rim
    put(g, box(0.5, 0.12, 0.5, M.woodDark), -1.2, 0.18, 0); // board foot
    put(g, box(0.5, 0.12, 0.5, M.woodDark), 1.2, 0.18, 0); // board foot
    var shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(-0.28, 0.5);
    shape.lineTo(-0.28, 1.5);
    shape.lineTo(0.28, 1.5);
    shape.lineTo(0.28, 0.5);
    shape.lineTo(0, 0);
    var bladeGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false });
    bladeGeo.translate(0, 0, -0.035);
    var blade = mesh(bladeGeo, M.steelBright);
    blade.rotation.x = -Math.PI / 2;
    blade.rotation.z = 0.35;
    put(g, blade, -0.4, 0.78, -0.1);
    put(g, box(0.62, 0.1, 0.2, M.brass), 0.55, 0.78, 0.35, 0.35); // bolster
    put(g, box(0.38, 0.12, 0.85, M.wood), 0.95, 0.78, 0.62, 0.35); // handle
    for (var r = 0; r < 2; r += 1) {
      put(g, cyl(0.05, 0.05, 0.14, M.steelBright, 8), 0.8 + r * 0.3, 0.8, 0.55, 0, 0, 0.35);
    }
    return g;
  }

  // Big lidded pot with steam puffs, stacked pans and a leaning ladle.
  function potStackProp() {
    var g = new THREE.Group();
    var i;
    put(g, cyl(0.85, 0.7, 1.1, M.darkGrey, 12), 0, 0.55, 0); // big pot
    put(g, cyl(0.9, 0.9, 0.12, M.iron, 12), 0, 1.15, 0); // lid
    put(g, sph(0.14, M.brass, 8, 6), 0, 1.28, 0); // lid knob
    for (i = 0; i < 3; i += 1) { // steam puffs
      put(g, sph(0.22 - i * 0.04, steamMat, 8, 6), (i - 1) * 0.18, 1.5 + i * 0.25, 0);
    }
    put(g, cyl(0.6, 0.6, 0.14, M.iron, 12), 1.25, 0.25, 0.3); // stacked pan
    put(g, cyl(0.5, 0.5, 0.14, M.iron, 12), 1.25, 0.42, 0.3); // stacked pan
    put(g, cyl(0.04, 0.04, 0.9, M.woodLight, 6), -1.1, 0.9, 0.2, 0.4); // ladle handle
    var bowl = sph(0.2, M.steel, 10, 8);
    bowl.scale.set(1, 1.3, 0.4);
    put(g, bowl, -1.28, 0.45, 0.2);
    return g;
  }

  // Hanging utensils rail: ladle, spatula and whisk as simple designed shapes.
  function utensilRailProp() {
    var g = new THREE.Group();
    var i;
    put(g, box(3.4, 0.14, 0.14, M.iron), 0, 4.4, 0); // rail
    for (i = -1; i <= 1; i += 2) {
      put(g, box(0.14, 1.2, 0.14, M.iron), i * 1.6, 3.8, 0); // rail posts
    }
    for (i = 0; i < 3; i += 1) {
      put(g, cyl(0.03, 0.03, 0.5, M.iron, 6), (i - 1) * 1.1, 4.1, 0); // hooks
    }
    put(g, cyl(0.05, 0.05, 1.0, M.woodLight, 6), -1.1, 3.3, 0); // ladle handle
    var ladle = sph(0.26, M.steel, 10, 8);
    ladle.scale.set(1, 1.3, 0.4);
    put(g, ladle, -1.1, 2.65, 0);
    put(g, cyl(0.05, 0.05, 1.0, M.woodLight, 6), 0, 3.3, 0); // spatula handle
    put(g, box(0.35, 0.55, 0.06, M.steel), 0, 2.55, 0); // spatula head
    put(g, cyl(0.05, 0.05, 0.9, M.woodLight, 6), 1.1, 3.35, 0); // whisk handle
    put(g, cone(0.22, 0.7, M.steel, 8), 1.1, 2.6, 0, 0, 0, Math.PI); // whisk head
    return g;
  }

  // Kitchen counter with tiled front, shelf above with jars, pumpkin, spice tins.
  function counterShelfProp() {
    var g = new THREE.Group();
    var i;
    put(g, box(3.4, 2.2, 1.5, M.brickRed), 0, 1.1, 0); // counter body
    put(g, box(3.6, 0.16, 1.7, M.creamTile), 0, 2.28, 0); // counter top
    put(g, box(3.0, 0.5, 0.06, M.cream), 0, 1.5, 0.78); // tile band
    put(g, box(0.4, 0.4, 0.06, M.tileBlue), -0.9, 1.5, 0.8); // tile
    put(g, box(0.4, 0.4, 0.06, M.tileGreen), 0.9, 1.5, 0.8); // tile
    put(g, box(3.0, 0.14, 1.2, M.wood), 0, 3.6, 0); // shelf
    var jarColors = [M.mustard, M.red, M.olive];
    for (i = 0; i < 3; i += 1) {
      put(g, cyl(0.22, 0.22, 0.5, jarColors[i], 10), -1.0 + i * 0.7, 3.92, 0); // jars
    }
    put(g, cyl(0.24, 0.24, 0.08, M.woodDark, 10), -1.0, 4.2, 0); // jar lid
    put(g, cyl(0.24, 0.24, 0.08, M.woodDark, 10), -0.3, 4.2, 0); // jar lid
    var pumpkin = sph(0.32, M.pumpkin, 10, 8);
    pumpkin.scale.set(1, 0.85, 1);
    put(g, pumpkin, 1.05, 3.95, 0);
    put(g, cyl(0.04, 0.06, 0.18, M.green, 6), 1.05, 4.25, 0, 0.25); // stem
    put(g, cyl(0.18, 0.18, 0.35, M.brass, 10), -1.25, 2.55, 0.3); // spice tin
    put(g, cyl(0.18, 0.18, 0.35, M.teal, 10), -0.85, 2.55, 0.3); // spice tin
    return g;
  }

  // Warm pendant lamp: cord, shade, glowing bulb.
  function pendantLampProp() {
    var g = new THREE.Group();
    put(g, cyl(0.03, 0.03, 1.6, M.black, 6), 0, 5.0, 0); // cord
    put(g, cone(0.55, 0.7, M.red, 12), 0, 3.9, 0); // shade
    put(g, torus(0.55, 0.05, M.brass, 12), 0, 3.55, 0, Math.PI / 2); // shade rim
    put(g, sph(0.22, M.glassAmber, 10, 8), 0, 3.45, 0); // glowing bulb
    put(g, cyl(0.5, 0.5, 0.04, M.glowWarm, 12), 0, 3.3, 0); // warm glow disc
    return g;
  }

  // Oversized kitchen tools: giant rolling pin and giant wooden spoon.
  function giantToolsProp() {
    var g = new THREE.Group();
    var pin = cyl(0.32, 0.32, 1.8, M.woodPale, 12);
    pin.rotation.z = Math.PI / 2;
    put(g, pin, 0, 0.45, 0.2); // rolling pin body
    for (var i = -1; i <= 1; i += 2) {
      put(g, cyl(0.09, 0.09, 0.5, M.woodDark, 8), i * 1.15, 0.45, 0.2, 0, 0, Math.PI / 2); // handles
    }
    put(g, cyl(0.05, 0.05, 1.6, M.woodLight, 6), 1.1, 1.5, -0.3, 0.35); // spoon handle
    var bowl = sph(0.42, M.woodMid, 12, 10);
    bowl.scale.set(1, 1.4, 0.45);
    put(g, bowl, 1.55, 2.35, -0.3, 0.35); // giant spoon bowl
    put(g, box(0.5, 0.7, 0.08, M.steel), -1.2, 1.1, -0.2, 0.2); // leaning spatula
    put(g, cyl(0.05, 0.05, 1.1, M.woodLight, 6), -1.2, 0.35, -0.2, 0.2); // spatula handle
    return g;
  }

  // Roast turkey platter — the dark joke, kept charming: a golden roast bird
  // on a platter with garnish, clearly a still-life side prop, not a hazard.
  function turkeyPlatterProp() {
    var g = new THREE.Group();
    var i;
    put(g, cyl(1.1, 0.8, 0.18, M.creamTile, 14), 0, 0.9, 0); // platter
    put(g, torus(1.05, 0.06, M.brass, 14), 0, 1.0, 0, Math.PI / 2); // platter rim
    put(g, box(1.4, 0.7, 1.4, M.woodDark), 0, 0.45, 0); // platter stand
    var bird = sph(0.75, M.orange, 12, 10);
    bird.scale.set(1.2, 0.8, 1);
    put(g, bird, 0, 1.45, 0); // roast bird body
    for (i = -1; i <= 1; i += 2) {
      put(g, cyl(0.09, 0.13, 0.6, M.pumpkin, 8), i * 0.75, 1.35, 0.5, 0.5 * i, 0, 0.9); // drumsticks
      var wing = sph(0.28, M.pumpkin, 8, 6);
      wing.scale.set(1, 0.6, 1.4);
      put(g, wing, i * 0.8, 1.3, -0.2); // wings
    }
    for (i = 0; i < 3; i += 1) {
      put(g, cone(0.14, 0.3, M.leafGreen, 6), -0.7 + i * 0.7, 1.05, 0.6); // garnish
    }
    return g;
  }

  // Thanksgiving bunting overhead, spilled flour patch and a dropped spoon.
  function buntingFlourProp() {
    var g = new THREE.Group();
    var i;
    var string = cyl(0.02, 0.02, 3.6, M.black, 6);
    string.rotation.z = Math.PI / 2;
    put(g, string, 0, 3.4, 0); // bunting string
    var flagColors = [M.red, M.mustard, M.teal, M.orange, M.brickRed];
    for (i = 0; i < 5; i += 1) {
      var flag = cone(0.2, 0.42, flagColors[i], 4);
      flag.rotation.x = Math.PI;
      flag.rotation.y = Math.PI / 4;
      put(g, flag, -1.4 + i * 0.7, 3.15, 0);
    }
    var flour = cyl(0.9, 1.0, 0.06, M.flour, 12);
    put(g, flour, 0.6, 0.03, 0.8); // spilled flour patch
    put(g, cyl(0.04, 0.04, 0.6, M.steel, 6), -0.8, 0.06, 0.9, 0, 1.1); // dropped spoon handle
    var bowl = sph(0.14, M.steel, 8, 6);
    bowl.scale.set(1, 1.2, 0.4);
    put(g, bowl, -0.5, 0.06, 1.05, 0, 1.1);
    return g;
  }

  // ---- GG.KITCHEN_OVEN: the giant goal oven, distant backdrop. ----
  // Big rounded colorful body, glowing door window, knobs, stovetop pot,
  // warm halo behind so it reads as an oven from 70 m away in fog.
  function kitchenOvenProp() {
    var g = new THREE.Group();
    var i;
    var halo = mesh(new THREE.PlaneGeometry(11, 9), haloMat);
    halo.position.set(0, 3.6, -0.9);
    g.add(halo);
    put(g, box(6.6, 5.8, 1.5, M.ovenRed), 0, 2.9, 0); // body
    var topCap = cyl(0.75, 0.75, 6.6, M.ovenRed, 14);
    topCap.rotation.z = Math.PI / 2;
    put(g, topCap, 0, 5.8, 0); // rounded roof ridge across the full width
    put(g, box(6.6, 1.0, 1.6, M.ovenCream), 0, 5.6, 0); // dial panel band
    put(g, box(4.8, 3.4, 0.18, M.iron), 0, 2.6, 0.78); // door frame
    put(g, box(4.0, 2.4, 0.2, M.glowHot), 0, 2.5, 0.85); // glowing door window
    put(g, cyl(0.09, 0.09, 4.6, M.steelBright, 8), 0, 4.4, 0.95, 0, 0, Math.PI / 2); // door handle
    for (i = 0; i < 3; i += 1) {
      put(g, cyl(0.2, 0.2, 0.14, M.cream, 10), (i - 1) * 1.6, 5.6, 0.85, Math.PI / 2); // knobs
    }
    put(g, box(6.6, 0.18, 1.6, M.darkGrey), 0, 6.35, 0); // stovetop
    put(g, cyl(0.7, 0.6, 0.8, M.iron, 12), -1.6, 6.85, 0); // pot on stovetop
    put(g, cyl(0.74, 0.74, 0.1, M.iron, 12), -1.6, 7.3, 0); // pot lid
    for (i = -1; i <= 1; i += 2) {
      put(g, box(0.18, 0.9, 0.3, M.steel), i * 3.4, 3.2, 0.4); // side handles
    }
    put(g, box(1.4, 0.5, 0.06, M.cream), 0, 5.6, 0.85); // brand plate (wordless)
    put(g, box(6.8, 0.4, 1.7, M.iron), 0, 0.2, 0); // plinth
    return g;
  }

  GG.BARN_PROPS = [
    barnBentProp,
    barnDoorsProp,
    hayloftProp,
    hayPyramidProp,
    barnTractorProp,
    wagonProp,
    toolsBoardProp,
    barrelChurnProp,
    lanternHangingProp,
  ];

  GG.KITCHEN_PROPS = [
    fridgeProp,
    boardKnifeProp,
    potStackProp,
    utensilRailProp,
    counterShelfProp,
    pendantLampProp,
    giantToolsProp,
    turkeyPlatterProp,
    buntingFlourProp,
  ];

  GG.KITCHEN_OVEN = kitchenOvenProp;
})();
