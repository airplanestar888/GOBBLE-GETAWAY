// GOBBLE GETAWAY: FARMAGEDDON — the four zones.
// One clear job: build and run the farmyard, the cornfield, the barn and the kitchen
// nightmare, with their own ground, props, landmarks, lighting and fog, and move the
// world past the turkey as it runs. New-zone props always arrive out of the fog,
// never popping in beside the turkey.
(function () {
  'use strict';

  var GG = window.GG || (window.GG = {});
  var THREE = window.THREE;
  var CONFIG = GG.CONFIG;

  var SEGMENT_LENGTH = 20;
  var SEGMENTS = 5;
  var PROP_RANGE = 100;

  function mat(color, rough, emissive, emissiveIntensity) {
    var m = new THREE.MeshStandardMaterial({ color: color, roughness: rough == null ? 0.9 : rough, metalness: 0.02 });
    if (emissive != null) {
      m.emissive = new THREE.Color(emissive);
      m.emissiveIntensity = emissiveIntensity == null ? 1 : emissiveIntensity;
    }
    return m;
  }

  // Ground textures are painted on a canvas at load: local, no files, no network.
  function groundTexture(kind) {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var g = canvas.getContext('2d');
    var i, x, y;
    if (kind === 'kitchen') {
      // Cream/brick checker tiles with grout lines, wear and a few cracks.
      for (y = 0; y < 4; y += 1) {
        for (x = 0; x < 4; x += 1) {
          g.fillStyle = (x + y) % 2 === 0 ? '#f0e2c4' : '#a84a34';
          g.fillRect(x * 64, y * 64, 64, 64);
          // Baked-on wear: a soft darker blotch on some tiles.
          if (Math.random() < 0.4) {
            g.fillStyle = 'rgba(90,40,15,0.10)';
            g.beginPath();
            g.arc(x * 64 + 16 + Math.random() * 32, y * 64 + 16 + Math.random() * 32, 8 + Math.random() * 14, 0, Math.PI * 2);
            g.fill();
          }
        }
      }
      g.strokeStyle = 'rgba(60,30,15,0.5)';
      g.lineWidth = 3;
      for (i = 0; i <= 4; i += 1) {
        g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke();
        g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke();
      }
      // A few hairline cracks across tiles.
      g.strokeStyle = 'rgba(40,20,10,0.55)';
      g.lineWidth = 1.5;
      for (i = 0; i < 5; i += 1) {
        var cx = Math.random() * 256, cy = Math.random() * 256;
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(cx + 12 - Math.random() * 24, cy + 10);
        g.lineTo(cx + 20 - Math.random() * 40, cy + 22);
        g.stroke();
      }
      g.fillStyle = 'rgba(0,0,0,0.08)';
      for (i = 0; i < 200; i += 1) g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    } else if (kind === 'barn') {
      // Wooden planks with grain lines, gaps, knots and warm browns.
      g.fillStyle = '#5d3f1f';
      g.fillRect(0, 0, 256, 256);
      for (var p = 0; p < 8; p += 1) {
        g.fillStyle = p % 2 ? '#7a5630' : '#6b4a26';
        g.fillRect(0, p * 32, 256, 30);
        // Grain: a few wavy darker lines along each plank.
        g.strokeStyle = 'rgba(40,22,8,0.35)';
        g.lineWidth = 1;
        for (var gl = 0; gl < 4; gl += 1) {
          var gy = p * 32 + 4 + gl * 7 + Math.random() * 3;
          g.beginPath();
          g.moveTo(0, gy);
          for (var gx = 0; gx <= 256; gx += 32) g.lineTo(gx, gy + Math.sin(gx * 0.05 + p) * 2);
          g.stroke();
        }
        // Knot on some planks.
        if (Math.random() < 0.6) {
          g.fillStyle = 'rgba(45,25,8,0.6)';
          g.beginPath();
          g.ellipse(20 + Math.random() * 216, p * 32 + 15, 5, 3.5, 0, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = 'rgba(45,25,8,0.4)';
          g.beginPath();
          g.ellipse(20 + Math.random() * 216, p * 32 + 15, 9, 6, 0, 0, Math.PI * 2);
          g.stroke();
        }
        g.fillStyle = 'rgba(0,0,0,0.4)';
        g.fillRect(0, p * 32 + 30, 256, 2);
      }
      // Scattered straw flecks.
      g.fillStyle = 'rgba(217,168,58,0.5)';
      for (i = 0; i < 60; i += 1) g.fillRect(Math.random() * 256, Math.random() * 256, 4, 1);
    } else if (kind === 'corn') {
      // Tilled soil rows with furrow lines, clods and scattered leaves.
      g.fillStyle = '#9a7b46';
      g.fillRect(0, 0, 256, 256);
      for (var r = 0; r < 8; r += 1) {
        var rx = r * 32;
        g.fillStyle = r % 2 ? '#8a6b38' : '#a8884f';
        g.fillRect(rx, 0, 30, 256);
        // Furrow shadow down the middle of each row.
        g.fillStyle = 'rgba(50,32,10,0.45)';
        g.fillRect(rx + 13, 0, 4, 256);
        g.fillStyle = 'rgba(255,220,150,0.18)';
        g.fillRect(rx + 2, 0, 3, 256);
      }
      // Soil clods.
      g.fillStyle = 'rgba(60,40,15,0.5)';
      for (i = 0; i < 160; i += 1) g.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
      g.fillStyle = 'rgba(210,170,100,0.5)';
      for (i = 0; i < 60; i += 1) g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
      // Fallen corn leaves: small gold slivers.
      g.fillStyle = 'rgba(217,180,90,0.8)';
      for (i = 0; i < 40; i += 1) {
        g.save();
        g.translate(Math.random() * 256, Math.random() * 256);
        g.rotate(Math.random() * Math.PI);
        g.fillRect(-6, -1, 12, 2);
        g.restore();
      }
    } else {
      // Farmyard grass: layered greens, dirt patches, worn path edges, blade speckles.
      g.fillStyle = '#6b8f3e';
      g.fillRect(0, 0, 256, 256);
      // Broad tonal patches in two more greens.
      var greens = ['#5d8034', '#7ba348', '#648c38'];
      for (i = 0; i < 26; i += 1) {
        g.fillStyle = greens[i % 3];
        g.globalAlpha = 0.35;
        g.beginPath();
        g.arc(Math.random() * 256, Math.random() * 256, 12 + Math.random() * 26, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
      // Dirt patches.
      for (i = 0; i < 7; i += 1) {
        g.fillStyle = 'rgba(160,124,78,0.75)';
        g.beginPath();
        g.ellipse(Math.random() * 256, Math.random() * 256, 10 + Math.random() * 18, 7 + Math.random() * 10, Math.random() * 3, 0, Math.PI * 2);
        g.fill();
      }
      // Worn path down the middle, edges softened by grass tufts.
      g.fillStyle = '#a07c4e';
      g.fillRect(96, 0, 64, 256);
      g.fillStyle = 'rgba(140,105,60,0.6)';
      for (i = 0; i < 40; i += 1) g.fillRect(96 + Math.random() * 64, Math.random() * 256, 4, 3);
      g.fillStyle = '#6b8f3e';
      for (i = 0; i < 50; i += 1) {
        g.fillRect(92 + Math.random() * 6, Math.random() * 256, 5, 3);
        g.fillRect(155 + Math.random() * 6, Math.random() * 256, 5, 3);
      }
      // Grass-blade speckles in 2-3 greens.
      var blades = ['rgba(30,60,15,0.5)', 'rgba(140,180,80,0.55)', 'rgba(90,130,45,0.5)'];
      for (i = 0; i < 320; i += 1) {
        g.fillStyle = blades[i % 3];
        g.fillRect(Math.random() * 256, Math.random() * 256, 1, 3 + Math.random() * 3);
      }
    }
    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 1);
    return tex;
  }

  function box(w, h, d, color, rough, emissive, ei) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, rough, emissive, ei));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function cyl(rt, rb, h, color, rough, seg) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), mat(color, rough));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // ---- Prop builders: each returns a THREE.Group placed at the side of the track. ----
  function fenceProp() {
    var g = new THREE.Group();
    for (var i = 0; i < 3; i += 1) {
      var post = box(0.14, 1.1, 0.14, 0x8a6b42);
      post.position.set(i * 1.1 - 1.1, 0.55, 0);
      g.add(post);
    }
    for (var r = 0; r < 2; r += 1) {
      var rail = box(2.6, 0.1, 0.06, 0x9a7b52);
      rail.position.set(0, 0.45 + r * 0.35, 0);
      g.add(rail);
    }
    return g;
  }

  function hayBaleProp() {
    var g = new THREE.Group();
    var bale = cyl(0.8, 0.8, 1.2, 0xd9a83a, 1, 14);
    bale.rotation.z = Math.PI / 2;
    g.add(bale);
    var band = cyl(0.82, 0.82, 0.2, 0xb8862e, 1, 14);
    band.rotation.z = Math.PI / 2;
    g.add(band);
    return g;
  }

  function farmhouseProp() {
    var g = new THREE.Group();
    var house = box(5, 3.2, 4, 0xf5e9d0);
    house.position.y = 1.6;
    g.add(house);
    var roof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.8, 4), mat(0xa8432e));
    roof.position.y = 4.1;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    g.add(roof);
    var door = box(0.9, 1.6, 0.1, 0x5a3418);
    door.position.set(0, 0.8, 2.02);
    g.add(door);
    var win = box(0.8, 0.8, 0.1, 0xffd98a, 0.4, 0xffd98a, 0.9);
    win.position.set(-1.4, 2.0, 2.02);
    g.add(win);
    var win2 = win.clone();
    win2.position.x = 1.4;
    g.add(win2);
    return g;
  }

  function tractorProp() {
    var g = new THREE.Group();
    var bodyM = box(2.2, 0.9, 1.2, 0xc0392b);
    bodyM.position.y = 0.9;
    g.add(bodyM);
    var cab = box(1.0, 0.9, 1.1, 0x922b21);
    cab.position.set(-0.3, 1.7, 0);
    g.add(cab);
    var wheelBig = cyl(0.55, 0.55, 0.3, 0x1a1a1a, 1, 12);
    wheelBig.rotation.x = Math.PI / 2;
    wheelBig.position.set(-0.8, 0.55, 0.6);
    g.add(wheelBig);
    var wheelBig2 = wheelBig.clone();
    wheelBig2.position.z = -0.6;
    g.add(wheelBig2);
    var wheelSmall = cyl(0.35, 0.35, 0.25, 0x1a1a1a, 1, 12);
    wheelSmall.rotation.x = Math.PI / 2;
    wheelSmall.position.set(0.85, 0.35, 0.6);
    g.add(wheelSmall);
    var wheelSmall2 = wheelSmall.clone();
    wheelSmall2.position.z = -0.6;
    g.add(wheelSmall2);
    return g;
  }

  function chickenProp() {
    var g = new THREE.Group();
    var bodyM = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), mat(0xf5f0e0));
    bodyM.scale.set(1, 0.9, 1.2);
    bodyM.position.y = 0.42;
    bodyM.castShadow = true;
    g.add(bodyM);
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat(0xf5f0e0));
    head.position.set(0, 0.72, 0.3);
    g.add(head);
    var beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 8), mat(0xe67e22));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.7, 0.48);
    g.add(beak);
    var comb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mat(0xd63031));
    comb.position.set(0, 0.86, 0.3);
    g.add(comb);
    g.userData.isChicken = true;
    return g;
  }

  function cornPlantProp() {
    var g = new THREE.Group();
    for (var i = 0; i < 3; i += 1) {
      var stalk = cyl(0.06, 0.09, 2.6 + i * 0.3, 0x2e7d32, 1, 6);
      stalk.position.set((i - 1) * 0.5, 1.3, (i % 2) * 0.3 - 0.15);
      g.add(stalk);
      var leaf = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.4, 6), mat(0x43a047, 0.9));
      leaf.scale.set(1, 1, 0.25);
      leaf.position.set((i - 1) * 0.5, 1.9, (i % 2) * 0.3 - 0.15);
      leaf.rotation.z = (i - 1) * 0.4;
      g.add(leaf);
      var cob = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 8), mat(0xf5d76e, 0.7));
      cob.position.set((i - 1) * 0.5 + 0.15, 1.5, (i % 2) * 0.3 + 0.05);
      cob.rotation.z = 0.3;
      g.add(cob);
    }
    return g;
  }

  function signProp() {
    var g = new THREE.Group();
    var post = box(0.14, 1.6, 0.14, 0x6b4a26);
    post.position.y = 0.8;
    g.add(post);
    var board = box(1.4, 0.7, 0.08, 0x8a6b42);
    board.position.y = 1.7;
    g.add(board);
    var arrow = box(0.5, 0.16, 0.09, 0xf5e9d0);
    arrow.position.set(0.2, 1.7, 0.05);
    g.add(arrow);
    return g;
  }

  function windmillProp() {
    var g = new THREE.Group();
    var tower = cyl(0.4, 0.9, 7, 0xd9c9a8, 1, 8);
    tower.position.y = 3.5;
    g.add(tower);
    var cap = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.2, 8), mat(0xa8432e));
    cap.position.y = 7.4;
    g.add(cap);
    var blades = new THREE.Group();
    for (var i = 0; i < 4; i += 1) {
      var blade = box(0.28, 2.6, 0.06, 0xf5e9d0);
      blade.position.y = 1.4;
      var holder = new THREE.Group();
      holder.rotation.z = i * Math.PI / 2;
      holder.add(blade);
      blades.add(holder);
    }
    blades.position.set(0, 6.2, 0.75);
    g.add(blades);
    g.userData.blades = blades;
    return g;
  }

  function barnBeamProp() {
    var g = new THREE.Group();
    var beam = box(9, 0.5, 0.5, 0x5d3f1f);
    beam.position.y = 5.2;
    g.add(beam);
    for (var s = -1; s <= 1; s += 2) {
      var post = box(0.5, 5.2, 0.5, 0x6b4a26);
      post.position.set(s * 4.4, 2.6, 0);
      g.add(post);
    }
    return g;
  }

  function lanternProp() {
    var g = new THREE.Group();
    var cord = cyl(0.02, 0.02, 1.2, 0x1a1a1a, 1, 6);
    cord.position.y = 4.4;
    g.add(cord);
    var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mat(0xffc46b, 0.4, 0xff9a2a, 1.6));
    lamp.position.y = 3.7;
    g.add(lamp);
    var cage = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.5, 8, 1, true), mat(0x2a1a0a, 0.8));
    cage.material.side = THREE.DoubleSide;
    cage.position.y = 3.7;
    g.add(cage);
    return g;
  }

  function hayStackProp() {
    var g = new THREE.Group();
    var stack = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.4, 10), mat(0xd9a83a, 1));
    stack.position.y = 1.2;
    stack.castShadow = true;
    g.add(stack);
    return g;
  }

  function toolProp() {
    var g = new THREE.Group();
    var board = box(1.8, 2.2, 0.1, 0x6b4a26);
    board.position.y = 2.6;
    g.add(board);
    var handle = cyl(0.05, 0.05, 0.9, 0x8a6b42, 1, 6);
    handle.position.set(-0.5, 2.8, 0.1);
    g.add(handle);
    var headM = box(0.3, 0.4, 0.06, 0x888888, 0.4);
    headM.position.set(-0.5, 3.35, 0.1);
    g.add(headM);
    var saw = box(0.5, 0.25, 0.04, 0xb0b0b0, 0.35);
    saw.position.set(0.45, 2.5, 0.1);
    saw.rotation.z = -0.4;
    g.add(saw);
    return g;
  }

  function counterProp() {
    var g = new THREE.Group();
    var counter = box(3.2, 2.6, 1.6, 0x7a4a3a);
    counter.position.y = 1.3;
    g.add(counter);
    var top = box(3.4, 0.18, 1.8, 0xe8dcc0, 0.5);
    top.position.y = 2.68;
    g.add(top);
    var pot = cyl(0.5, 0.42, 0.6, 0x555555, 0.35, 12);
    pot.position.set(-0.8, 3.05, 0);
    g.add(pot);
    var pan = cyl(0.45, 0.45, 0.1, 0x333333, 0.35, 12);
    pan.position.set(0.7, 2.85, 0.2);
    g.add(pan);
    return g;
  }

  function utensilProp() {
    var g = new THREE.Group();
    var rod = cyl(0.04, 0.04, 3.4, 0x444444, 0.5, 6);
    rod.rotation.z = Math.PI / 2;
    rod.position.y = 5.4;
    g.add(rod);
    for (var i = 0; i < 3; i += 1) {
      var hook = cyl(0.03, 0.03, 0.8, 0x666666, 0.5, 6);
      hook.position.set((i - 1) * 1.0, 5.0, 0);
      g.add(hook);
      var spoon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat(0xb0b0b0, 0.3));
      spoon.scale.set(1, 1.4, 0.4);
      spoon.position.set((i - 1) * 1.0, 4.35, 0);
      g.add(spoon);
    }
    return g;
  }

  function ovenBackdropProp() {
    var g = new THREE.Group();
    var oven = box(6, 5.5, 1.2, 0x3a3a3a, 0.5);
    oven.position.y = 2.75;
    g.add(oven);
    var door = box(4.6, 3.2, 0.2, 0x1a1a1a, 0.4, 0xff6b1a, 1.8);
    door.position.set(0, 2.0, 0.65);
    g.add(door);
    var handle = cyl(0.08, 0.08, 4.4, 0x888888, 0.35, 8);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0, 3.9, 0.7);
    g.add(handle);
    for (var k = 0; k < 3; k += 1) {
      var knob = cyl(0.14, 0.14, 0.1, 0xdddddd, 0.4, 10);
      knob.rotation.x = Math.PI / 2;
      knob.position.set((k - 1) * 1.2, 4.9, 0.65);
      g.add(knob);
    }
    return g;
  }

  // Side decor, one pool per zone. Builders come from the handcrafted prop
  // modules (props-outdoor.js, props-indoor.js); the old local builders below
  // are kept for reference but no longer used.
  var ZONE_BUILDERS = [
    { kind: 'farm', builders: GG.FARM_PROPS },
    { kind: 'corn', builders: GG.CORN_PROPS },
    { kind: 'barn', builders: GG.BARN_PROPS },
    { kind: 'kitchen', builders: GG.KITCHEN_PROPS },
  ];

  function createZoneWorld(scene, rng, callbacks) {
    var groundTextures = {
      farm: groundTexture('farm'),
      corn: groundTexture('corn'),
      barn: groundTexture('barn'),
      kitchen: groundTexture('kitchen'),
    };
    var groundMaterials = {};
    Object.keys(groundTextures).forEach(function (kind) {
      groundMaterials[kind] = new THREE.MeshStandardMaterial({ map: groundTextures[kind], roughness: 0.95, metalness: 0 });
    });

    // Ground: five 20 m segments that recycle as the turkey runs.
    var groundGroup = new THREE.Group();
    var segments = [];
    for (var s = 0; s < SEGMENTS; s += 1) {
      var seg = new THREE.Mesh(new THREE.PlaneGeometry(16, SEGMENT_LENGTH), groundMaterials.farm);
      seg.rotation.x = -Math.PI / 2;
      seg.position.set(0, 0, 10 - s * SEGMENT_LENGTH);
      seg.receiveShadow = true;
      groundGroup.add(seg);
      segments.push(seg);
    }
    scene.add(groundGroup);
    // A wide, plain far ground under the strip, so the horizon never shows a void.
    var farGroundMat = new THREE.MeshStandardMaterial({ color: CONFIG.ZONES[0].ground, roughness: 1, metalness: 0 });
    var farGround = new THREE.Mesh(new THREE.PlaneGeometry(220, 140), farGroundMat);
    farGround.rotation.x = -Math.PI / 2;
    farGround.position.set(0, -0.08, -30);
    farGround.receiveShadow = true;
    scene.add(farGround);

    // Side decor, one pool per zone.
    var zoneGroups = [];
    var zoneState = [];
    for (var z = 0; z < 4; z += 1) {
      var group = new THREE.Group();
      var defs = ZONE_BUILDERS[z];
      var props = [];
      for (var p = 0; p < 14; p += 1) {
        var builder = defs.builders[p % defs.builders.length];
        var prop = builder();
        var side = p % 2 === 0 ? -1 : 1;
        var spread = prop.userData.isChicken ? 3.4 : 6.5;
        prop.position.set(side * rng.range(4.2, spread + 2.5), 0, 15 - p * 7 - rng.range(0, 4));
        if (defs.kind === 'farm' && prop.userData.isFarmhouse) prop.position.x = side * 11;
        if (defs.kind === 'kitchen' && builder === ovenBackdropProp) prop.position.set(0, 0, prop.position.z);
        group.add(prop);
        props.push(prop);
      }
      group.visible = z === 0;
      scene.add(group);
      zoneGroups.push(group);
      zoneState.push({ active: z === 0, props: props, kind: defs.kind });
    }

    // Warm autumn sunlight outdoors, soft shadows; the warm point light is the
    // barn lantern / kitchen oven glow and lerps in per zone (see update()).
    var hemi = new THREE.HemisphereLight(0xcfe4ff, 0x9a7a4a, 0.75);
    scene.add(hemi);
    var sun = new THREE.DirectionalLight(0xffe9b8, 1.55);
    sun.position.set(6, 12, 6);
    sun.castShadow = true;
    // Touch devices get a 1024 shadow map (callbacks.shadowMapSize) — the
    // 2048 map is a quarter of the fill cost for the same soft look at
    // phone viewing distance. Desktop keeps 2048.
    var shadowSize = (callbacks && callbacks.shadowMapSize) || 2048;
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    sun.shadow.camera.left = -14;
    sun.shadow.camera.right = 14;
    sun.shadow.camera.top = 20;
    sun.shadow.camera.bottom = -30;
    sun.shadow.camera.far = 50;
    sun.shadow.radius = 4;
    sun.shadow.bias = -0.0005;
    scene.add(sun);
    scene.add(sun.target);
    var warm = new THREE.PointLight(0xff9a2a, 0, 30);
    warm.position.set(0, 4, -6);
    scene.add(warm);
    // Soft fill from the camera side, so the turkey's front is never black.
    var fill = new THREE.PointLight(0xffe0b0, 0.6, 26);
    fill.position.set(0, 4, 7);
    scene.add(fill);
    // The kitchen's distant goal: one giant glowing oven at the end of the room.
    // GG.KITCHEN_OVEN is ~7.35 m tall at base scale; 1.8x keeps the same
    // silhouette height as the old backdrop (~13 m) with far more character.
    var kitchenOven = GG.KITCHEN_OVEN();
    kitchenOven.scale.setScalar(1.8);
    kitchenOven.position.set(0, 0, -72);
    kitchenOven.visible = false;
    scene.add(kitchenOven);

    scene.background = new THREE.Color(CONFIG.ZONES[0].sky);
    scene.fog = new THREE.Fog(CONFIG.ZONES[0].fog, 22, 85);

    var currentZone = 0;
    var targetFog = new THREE.Color(CONFIG.ZONES[0].fog);
    var targetSky = new THREE.Color(CONFIG.ZONES[0].sky);
    var targetLight = new THREE.Color(CONFIG.ZONES[0].light);
    var lerpSpeed = 1.2;

    function setZone(index, instant) {
      if (index === currentZone && !instant) return;
      var prev = currentZone;
      currentZone = index;
      var zone = CONFIG.ZONES[index];
      targetFog.set(zone.fog);
      targetSky.set(zone.sky);
      targetLight.set(zone.light);
      var kind = ZONE_BUILDERS[index].kind;
      segments.forEach(function (seg) { seg.material = groundMaterials[kind]; });
      farGroundMat.color.set(zone.ground);
      kitchenOven.visible = index === 3;
      if (instant) {
        scene.fog.color.copy(targetFog);
        scene.background.copy(targetSky);
        sun.color.copy(targetLight);
        warm.intensity = [0, 0, 1.4, 2.4][index];
      }
      // Old props keep scrolling out; new props arrive from the fog. When the
      // zone is set instantly (screenshot staging), hide the old props at once.
      zoneState[prev].active = false;
      zoneState[index].active = true;
      zoneGroups[index].visible = true;
      if (instant && prev !== index) zoneGroups[prev].visible = false;
      zoneState[index].props.forEach(function (prop) {
        prop.position.z = -30 - rng.range(0, 65);
      });
      if (callbacks && callbacks.onZoneChange) callbacks.onZoneChange(zone.name);
    }

    function update(dt, speed, time) {
      // Lerp lighting toward the zone target.
      scene.fog.color.lerp(targetFog, Math.min(1, dt * lerpSpeed));
      scene.background.lerp(targetSky, Math.min(1, dt * lerpSpeed));
      sun.color.lerp(targetLight, Math.min(1, dt * lerpSpeed));
      var warmTargets = [0, 0, 1.4, 2.4];
      warm.intensity += (warmTargets[currentZone] - warm.intensity) * Math.min(1, dt * lerpSpeed);

      var dz = speed * dt;
      segments.forEach(function (seg) {
        seg.position.z += dz;
        if (seg.position.z > 20) seg.position.z -= SEGMENTS * SEGMENT_LENGTH;
      });
      for (var z = 0; z < 4; z += 1) {
        var state = zoneState[z];
        var group = zoneGroups[z];
        if (!group.visible) continue;
        var anyInRange = false;
        state.props.forEach(function (prop) {
          prop.position.z += dz;
          if (prop.position.z > 16) {
            if (state.active) {
              prop.position.z -= PROP_RANGE;
              var side = rng.chance(0.5) ? -1 : 1;
              prop.position.x = side * rng.range(4.2, 9);
              anyInRange = true;
            } else {
              prop.position.z = 60;
            }
          } else if (prop.position.z < 16) {
            anyInRange = true;
          }
          if (prop.userData.blades) prop.userData.blades.rotation.z += dt * 0.9;
          if (prop.userData.isChicken) {
            prop.position.x += Math.sin(time * 1.3 + prop.position.z) * dt * 0.6;
            prop.position.y = Math.abs(Math.sin(time * 6 + prop.position.z)) * 0.05;
          }
        });
        if (!state.active && !anyInRange) group.visible = false;
      }
    }

    // Show (or restore) every zone group at once for the boot prewarm:
    // all programs compile up front instead of hitching on the first
    // render after a zone change. No rng is consumed, no game state moves
    // — visibility only, all restored by the caller.
    function setAllZonesVisible(v) {
      zoneGroups.forEach(function (g, i) { g.visible = v ? true : i === currentZone; });
      kitchenOven.visible = v ? true : currentZone === 3;
    }

    function reset() {
      currentZone = 0;
      setZone(0, true);
      zoneGroups.forEach(function (g, i) { g.visible = i === 0; });
      zoneState.forEach(function (state, i) {
        state.active = i === 0;
        state.props.forEach(function (prop, p) {
          prop.position.z = 15 - p * 7;
        });
      });
      segments.forEach(function (seg, i) { seg.position.z = 10 - i * SEGMENT_LENGTH; });
    }

    return {
      update: update,
      setZone: setZone,
      setAllZonesVisible: setAllZonesVisible,
      reset: reset,
      zoneIndex: function () { return currentZone; },
    };
  }

  GG.createZoneWorld = createZoneWorld;
})();
