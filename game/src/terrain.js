// GOBBLE GETAWAY: FARMAGEDDON — handcrafted low-poly storybook terrain.
// One clear job: rolling side terrain, distant hill silhouettes, rocks, grass tufts
// and small ponds that scroll past the turkey, zone-aware, without ever touching
// the flat 3-lane track (|x| < 4.5 stays perfectly flat at y = 0).
(function () {
  'use strict';

  var GG = window.GG || (window.GG = {});
  var THREE = window.THREE;

  var STRIP_WIDTH = 36;   // from |x| = 4.5 out to |x| = 40.5
  var STRIP_LENGTH = 20;  // matches the ground segments in zones.js
  var STRIPS_PER_SIDE = 5;
  var SEG_X = 24;
  var SEG_Z = 8;

  // Zone tints for the side terrain, hills and grass. Kitchen (index 3) hides the
  // outdoors entirely and shows a checker-tile floor extension instead.
  var ZONE_TERRAIN = [
    { ground: 0x5d8a3c, hill: 0x6a8a52, grassA: 0x7fae4a, grassB: 0xc9b458 },
    { ground: 0xc9a24a, hill: 0xa88a4a, grassA: 0xd9b45a, grassB: 0x8a7a34 },
    { ground: 0x7a5230, hill: 0x5a3d24, grassA: 0x9a6b34, grassB: 0x6b4a26 },
    { ground: 0x8a5a44, hill: 0x5a3d24, grassA: 0x9a6b34, grassB: 0x6b4a26 },
  ];

  // Elevation of the side terrain: 0 at the track edge, rising to ~4 m at the
  // outer edge. t is 0..1 across the strip. Jitter grows with t so the strip is
  // dead flat where it meets the track and rolling further out.
  function elev(t, phase, z) {
    var base = Math.pow(t, 1.6) * 3.2 + t * 0.6;
    var roll = (Math.sin(t * 5.0 + phase) * 0.25 + Math.sin(z * 0.35 + phase * 2.0) * 0.3) * t;
    return base + roll;
  }

  function mat(color, rough) {
    return new THREE.MeshStandardMaterial({
      color: color, roughness: rough == null ? 0.95 : rough, metalness: 0,
      flatShading: true,
    });
  }

  function checkerTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var g = canvas.getContext('2d');
    for (var y = 0; y < 4; y += 1) {
      for (var x = 0; x < 4; x += 1) {
        g.fillStyle = (x + y) % 2 === 0 ? '#f0e2c4' : '#a84a34';
        g.fillRect(x * 64, y * 64, 64, 64);
      }
    }
    g.strokeStyle = 'rgba(60,30,15,0.45)';
    g.lineWidth = 3;
    for (var i = 0; i <= 4; i += 1) {
      g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke();
    }
    g.fillStyle = 'rgba(60,30,15,0.12)';
    for (var s = 0; s < 120; s += 1) g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createTerrain(scene, rng) {
    var sideMat = mat(ZONE_TERRAIN[0].ground, 0.95);
    var hillMat = mat(ZONE_TERRAIN[0].hill, 1);
    var rockMat = mat(0x8a7f72, 0.9);
    var grassMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.95, metalness: 0, flatShading: true,
    });
    var pondMat = new THREE.MeshStandardMaterial({
      color: 0x4a8a7a, roughness: 0.25, metalness: 0.05, flatShading: true,
    });
    var rimMat = new THREE.MeshStandardMaterial({
      color: 0x9ac9b8, roughness: 0.6, metalness: 0, flatShading: true,
    });
    var floorMat = new THREE.MeshStandardMaterial({
      map: checkerTexture(), roughness: 0.6, metalness: 0,
    });

    // ---- Rolling side strips: 5 per side, recycling like the ground segments. ----
    var strips = [];
    var floors = [];
    for (var side = -1; side <= 1; side += 2) {
      for (var i = 0; i < STRIPS_PER_SIDE; i += 1) {
        var phase = rng.range(0, Math.PI * 2);
        var geo = new THREE.PlaneGeometry(STRIP_WIDTH, STRIP_LENGTH, SEG_X, SEG_Z);
        geo.rotateX(-Math.PI / 2);
        var pos = geo.attributes.position;
        for (var v = 0; v < pos.count; v += 1) {
          var lx = pos.getX(v);
          var lz = pos.getZ(v);
          var worldX = side * (4.5 + STRIP_WIDTH / 2) + lx;
          var t = Math.min(1, Math.max(0, (Math.abs(worldX) - 4.5) / STRIP_WIDTH));
          pos.setY(v, elev(t, phase, lz));
        }
        geo.computeVertexNormals();
        var strip = new THREE.Mesh(geo, sideMat);
        strip.position.set(side * (4.5 + STRIP_WIDTH / 2), 0, 10 - i * STRIP_LENGTH);
        strip.receiveShadow = true;
        scene.add(strip);
        strips.push(strip);

        var floor = new THREE.Mesh(new THREE.PlaneGeometry(STRIP_WIDTH, STRIP_LENGTH), floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(side * (4.5 + STRIP_WIDTH / 2), 0.02, 10 - i * STRIP_LENGTH);
        floor.receiveShadow = true;
        floor.visible = false;
        scene.add(floor);
        floors.push(floor);
      }
    }

    // ---- Distant hill silhouettes: static, far ahead/behind, fog-faded. ----
    var hills = [];
    var hillDefs = [
      { x: -34, z: -72, r: 26, h: 16, sy: 0.55 },
      { x: 6, z: -84, r: 32, h: 20, sy: 0.5 },
      { x: 40, z: -66, r: 22, h: 13, sy: 0.6 },
      { x: -18, z: 52, r: 24, h: 14, sy: 0.5 },
      { x: 30, z: 46, r: 28, h: 15, sy: 0.55 },
    ];
    for (var h = 0; h < hillDefs.length; h += 1) {
      var def = hillDefs[h];
      var hill = new THREE.Mesh(new THREE.ConeGeometry(def.r, def.h, 6), hillMat);
      hill.scale.set(1.4, def.sy, 1);
      hill.rotation.y = rng.range(0, Math.PI);
      hill.position.set(def.x, def.h * def.sy / 2 - 1.5, def.z);
      scene.add(hill);
      hills.push(hill);
    }

    // ---- Scattered angular boulders, pooled and recycled. ----
    var rockGeo = new THREE.DodecahedronGeometry(1, 0);
    var rocks = [];
    for (var r = 0; r < 14; r += 1) {
      var rock = new THREE.Mesh(rockGeo, rockMat);
      rock.castShadow = true;
      rock.receiveShadow = true;
      var rx = (rng.chance(0.5) ? -1 : 1) * rng.range(6.5, 30);
      var rs = rng.range(0.4, 1.3);
      rock.scale.set(rs, rs * rng.range(0.6, 0.9), rs * rng.range(0.8, 1.2));
      rock.rotation.set(rng.range(0, 3), rng.range(0, 3), rng.range(0, 3));
      rock.position.set(rx, elev((Math.abs(rx) - 4.5) / STRIP_WIDTH, 0, 0) + rs * 0.15, rng.range(-80, 15));
      scene.add(rock);
      rocks.push(rock);
    }

    // ---- Grass tufts: one InstancedMesh of angular blades. ----
    var GRASS_COUNT = 120;
    var grassGeo = new THREE.ConeGeometry(0.14, 0.85, 4);
    var grass = new THREE.InstancedMesh(grassGeo, grassMat, GRASS_COUNT);
    grass.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // Never frustum-cull the grass: the mesh scrolls as one unit while the
    // blades recycle in local space, so the bounding sphere three.js caches
    // from the first render goes stale and the whole field gets culled once
    // the mesh has scrolled ~90 m. The blades span the whole visible side
    // field anyway, so culling saves nothing.
    grass.frustumCulled = false;
    var grassItems = [];
    var dummy = new THREE.Object3D();
    var grassColA = new THREE.Color(ZONE_TERRAIN[0].grassA);
    var grassColB = new THREE.Color(ZONE_TERRAIN[0].grassB);
    for (var gi = 0; gi < GRASS_COUNT; gi += 1) {
      var gx = (rng.chance(0.5) ? -1 : 1) * rng.range(5.2, 30);
      grassItems.push({
        x: gx,
        z: rng.range(-80, 15),
        s: rng.range(0.7, 1.6),
        rot: rng.range(0, Math.PI * 2),
        tilt: rng.range(-0.25, 0.25),
      });
      grass.setColorAt(gi, rng.chance(0.5) ? grassColA : grassColB);
    }
    if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
    scene.add(grass);

    function placeGrassItem(item, index) {
      var t = Math.min(1, Math.max(0, (Math.abs(item.x) - 4.5) / STRIP_WIDTH));
      // Elevation tracks the blade's WORLD z (local z + mesh scroll), so a
      // blade recycled after riding the mesh stays planted on the terrain.
      var worldZ = item.z + grass.position.z;
      dummy.position.set(item.x, elev(t, 0, worldZ) + 0.32 * item.s, item.z);
      dummy.rotation.set(item.tilt, item.rot, item.tilt);
      dummy.scale.set(item.s, item.s, item.s);
      dummy.updateMatrix();
      grass.setMatrixAt(index, dummy.matrix);
    }
    for (var pi = 0; pi < GRASS_COUNT; pi += 1) placeGrassItem(grassItems[pi], pi);
    grass.instanceMatrix.needsUpdate = true;

    // ---- Small ponds: farm/corn zones only, well off-track. ----
    var ponds = [];
    for (var pd = 0; pd < 2; pd += 1) {
      var pg = new THREE.Group();
      var pr = rng.range(2.2, 3.2);
      var disc = new THREE.Mesh(new THREE.CircleGeometry(pr, 14), pondMat);
      disc.rotation.x = -Math.PI / 2;
      pg.add(disc);
      var rim = new THREE.Mesh(new THREE.RingGeometry(pr, pr + 0.35, 14), rimMat);
      rim.rotation.x = -Math.PI / 2;
      rim.position.y = 0.01;
      pg.add(rim);
      var px = (pd === 0 ? -1 : 1) * rng.range(9.5, 12);
      var pt = Math.min(1, Math.max(0, (Math.abs(px) - 4.5) / STRIP_WIDTH));
      pg.position.set(px, elev(pt, 0, 0) + 0.12, -30 - pd * 40);
      scene.add(pg);
      ponds.push(pg);
    }

    var currentZone = 0;

    function setZone(index, instant) {
      currentZone = index;
      var zt = ZONE_TERRAIN[index];
      var kitchen = index === 3;
      sideMat.color.setHex(zt.ground);
      hillMat.color.setHex(zt.hill);
      strips.forEach(function (s) { s.visible = !kitchen; });
      floors.forEach(function (f) { f.visible = kitchen; });
      hills.forEach(function (hill) { hill.visible = !kitchen; });
      rocks.forEach(function (rock) { rock.visible = !kitchen; });
      grass.visible = !kitchen;
      ponds.forEach(function (pond) { pond.visible = index === 0 || index === 1; });
      grassColA.setHex(zt.grassA);
      grassColB.setHex(zt.grassB);
      for (var i = 0; i < GRASS_COUNT; i += 1) {
        grass.setColorAt(i, (i % 2 === 0) ? grassColA : grassColB);
      }
      if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
    }

    function update(dt, speed, time) {
      var dz = speed * dt;
      var i;
      for (i = 0; i < strips.length; i += 1) {
        strips[i].position.z += dz;
        if (strips[i].position.z > 20) strips[i].position.z -= STRIPS_PER_SIDE * STRIP_LENGTH;
        floors[i].position.z += dz;
        if (floors[i].position.z > 20) floors[i].position.z -= STRIPS_PER_SIDE * STRIP_LENGTH;
      }
      for (i = 0; i < rocks.length; i += 1) {
        var rock = rocks[i];
        rock.position.z += dz;
        if (rock.position.z > 16) {
          rock.position.z -= 96;
          var nx = (rng.chance(0.5) ? -1 : 1) * rng.range(6.5, 30);
          rock.position.x = nx;
          var nt = Math.min(1, Math.max(0, (Math.abs(nx) - 4.5) / STRIP_WIDTH));
          rock.position.y = elev(nt, 0, rock.position.z) + rock.scale.x * 0.15;
        }
      }
      // Grass: scroll the whole InstancedMesh instead of recomposing all
      // 120 blade matrices every step. Only blades that recycle past the
      // camera get a new matrix (and a new random x); the rest ride the
      // mesh, so the instance buffer uploads only when a blade recycles
      // (~10-20/s at run speed, instead of every step).
      grass.position.z += dz;
      var grassChanged = false;
      for (i = 0; i < GRASS_COUNT; i += 1) {
        var item = grassItems[i];
        if (item.z + grass.position.z > 16) {
          item.z -= 96;
          item.x = (rng.chance(0.5) ? -1 : 1) * rng.range(5.2, 30);
          placeGrassItem(item, i);
          grassChanged = true;
        }
      }
      if (grassChanged) grass.instanceMatrix.needsUpdate = true;
      for (i = 0; i < ponds.length; i += 1) {
        var pond = ponds[i];
        pond.position.z += dz;
        if (pond.position.z > 16) {
          pond.position.z -= 96;
          var pnx = (rng.chance(0.5) ? -1 : 1) * rng.range(9.5, 12);
          pond.position.x = pnx;
          var pnt = Math.min(1, Math.max(0, (Math.abs(pnx) - 4.5) / STRIP_WIDTH));
          pond.position.y = elev(pnt, 0, pond.position.z) + 0.12;
        }
      }
    }

    function reset() {
      var i;
      for (i = 0; i < strips.length; i += 1) {
        var z = 10 - (i % STRIPS_PER_SIDE) * STRIP_LENGTH;
        strips[i].position.z = z;
        floors[i].position.z = z;
      }
      setZone(0, true);
    }

    return {
      update: update,
      setZone: setZone,
      reset: reset,
    };
  }

  GG.createTerrain = createTerrain;
})();
