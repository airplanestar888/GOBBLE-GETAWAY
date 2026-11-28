// GOBBLE GETAWAY: FARMAGEDDON — obstacles and the spawn director.
// One clear job: build every hazard (hay, fence, barrel, tractor, corn stalk, board,
// oven, knife, pot), deal fair rows of them ahead of the turkey, move them, and say
// when one is hit, cleared or narrowly missed. No row ever blocks all three lanes.
(function () {
  'use strict';

  var GG = window.GG || (window.GG = {});
  var THREE = window.THREE;
  var CONFIG = GG.CONFIG;

  function mat(color, rough, emissive, ei) {
    var m = new THREE.MeshStandardMaterial({ color: color, roughness: rough == null ? 0.85 : rough, metalness: 0.05 });
    if (emissive != null) {
      m.emissive = new THREE.Color(emissive);
      m.emissiveIntensity = ei == null ? 1 : ei;
    }
    return m;
  }

  function box(w, h, d, color, rough, emissive, ei) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, rough, emissive, ei));
    m.castShadow = true;
    return m;
  }

  function cyl(rt, rb, h, color, rough, seg) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), mat(color, rough));
    m.castShadow = true;
    return m;
  }

  // kind -> { behavior: 'jump' | 'slide' | 'dodge', height, build() }
  // jump: leap it. slide: duck under it. dodge: too tall — change lanes.
  var KINDS = {
    hay: {
      behavior: 'jump', height: 1.0,
      build: function () {
        var g = new THREE.Group();
        var bale = cyl(0.75, 0.75, 1.5, 0xd9a83a, 1, 12);
        bale.rotation.z = Math.PI / 2;
        bale.position.y = 0.75;
        g.add(bale);
        var band = cyl(0.77, 0.77, 0.25, 0xb8862e, 1, 12);
        band.rotation.z = Math.PI / 2;
        band.position.y = 0.75;
        g.add(band);
        return g;
      },
    },
    fence: {
      behavior: 'jump', height: 1.1,
      build: function () {
        var g = new THREE.Group();
        for (var i = 0; i < 2; i += 1) {
          var post = box(0.16, 1.3, 0.16, 0x8a6b42);
          post.position.set(i * 1.8 - 0.9, 0.65, 0);
          g.add(post);
        }
        for (var r = 0; r < 2; r += 1) {
          var rail = box(2.2, 0.12, 0.08, 0x9a7b52);
          rail.position.set(0, 0.5 + r * 0.4, 0);
          g.add(rail);
        }
        return g;
      },
    },
    barrel: {
      behavior: 'jump', height: 0.9, moving: true,
      build: function () {
        var g = new THREE.Group();
        var bodyM = cyl(0.55, 0.55, 1.1, 0x7a4a26, 0.9, 12);
        bodyM.position.y = 0.55;
        g.add(bodyM);
        var ring = cyl(0.57, 0.57, 0.1, 0x333333, 0.5, 12);
        ring.position.y = 0.55;
        g.add(ring);
        return g;
      },
    },
    tractor: {
      behavior: 'dodge', height: 2.4,
      build: function () {
        var g = new THREE.Group();
        var bodyM = box(1.6, 0.8, 2.2, 0xc0392b);
        bodyM.position.y = 0.9;
        g.add(bodyM);
        var cab = box(1.2, 0.9, 1.1, 0x922b21);
        cab.position.set(0, 1.7, -0.3);
        g.add(cab);
        var pipe = cyl(0.09, 0.09, 0.9, 0x333333, 0.5, 8);
        pipe.position.set(0.6, 1.6, 0.8);
        g.add(pipe);
        for (var s = -1; s <= 1; s += 2) {
          var big = cyl(0.6, 0.6, 0.3, 0x1a1a1a, 1, 12);
          big.rotation.x = Math.PI / 2;
          big.position.set(s * 0.8, 0.6, -0.7);
          g.add(big);
          var small = cyl(0.38, 0.38, 0.25, 0x1a1a1a, 1, 12);
          small.rotation.x = Math.PI / 2;
          small.position.set(s * 0.8, 0.38, 0.8);
          g.add(small);
        }
        return g;
      },
    },
    stalk: {
      behavior: 'jump', height: 1.2, falling: true,
      build: function () {
        var g = new THREE.Group();
        var pile = new THREE.Group();
        for (var i = 0; i < 5; i += 1) {
          var stalk = cyl(0.07, 0.1, 2.4, 0x2e7d32, 1, 6);
          stalk.position.set((i - 2) * 0.32, 1.1, (i % 2) * 0.2 - 0.1);
          stalk.rotation.z = (i - 2) * 0.18;
          pile.add(stalk);
          var cob = cyl(0.1, 0.1, 0.5, 0xf5d76e, 0.7, 8);
          cob.position.set((i - 2) * 0.32 + 0.15, 1.6, 0.1);
          cob.rotation.z = 0.4;
          pile.add(cob);
        }
        g.add(pile);
        g.userData.pile = pile;
        return g;
      },
    },
    board: {
      behavior: 'slide', height: 1.0,
      build: function () {
        var g = new THREE.Group();
        var plank = box(2.2, 0.25, 1.4, 0x6b4a26);
        plank.position.y = 1.05;
        g.add(plank);
        for (var s = -1; s <= 1; s += 2) {
          var post = box(0.18, 1.2, 0.18, 0x5d3f1f);
          post.position.set(s * 1.0, 0.6, 0);
          g.add(post);
        }
        var sign = box(1.2, 0.4, 0.06, 0xc0392b);
        sign.position.set(0, 1.05, 0.75);
        g.add(sign);
        return g;
      },
    },
    oven: {
      behavior: 'dodge', height: 3.2,
      build: function () {
        var g = new THREE.Group();
        var bodyM = box(2.4, 3.2, 1.4, 0x3a3a3a, 0.5);
        bodyM.position.y = 1.6;
        g.add(bodyM);
        var door = box(1.9, 2.0, 0.15, 0x7a2a00, 0.4, 0xff5a00, 2.6);
        door.position.set(0, 1.3, 0.75);
        g.add(door);
        var handle = cyl(0.07, 0.07, 1.8, 0x888888, 0.35, 8);
        handle.rotation.z = Math.PI / 2;
        handle.position.set(0, 2.6, 0.8);
        g.add(handle);
        var glow = new THREE.PointLight(0xff6b1a, 1.2, 9);
        glow.position.set(0, 1.3, 1.2);
        g.add(glow);
        return g;
      },
    },
    knife: {
      behavior: 'dodge', height: 2.2,
      build: function () {
        // A giant carving knife plunged blade-first into the floor, handle up:
        // tall, silver, unmistakable. Change lanes — you cannot jump this.
        // The blade tapers to a point at the floor (a plain rectangle read as
        // a grey slab), the handle is big and dark, and a brass bolster sits
        // between them — the three cues that make it read as a knife at a
        // glance. No full-face white panel: the old one covered the steel
        // and left only a pale slab with a bright dot.
        var g = new THREE.Group();
        var steel = new THREE.MeshStandardMaterial({ color: 0xc7d3da, roughness: 0.3, metalness: 0.7 });
        var bladeShape = new THREE.Shape();
        bladeShape.moveTo(0, 0);
        bladeShape.lineTo(-0.45, 0.8);
        bladeShape.lineTo(-0.45, 2.35);
        bladeShape.lineTo(0.45, 2.35);
        bladeShape.lineTo(0.45, 0.8);
        bladeShape.lineTo(0, 0);
        var bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.14, bevelEnabled: false });
        bladeGeo.translate(0, 0, -0.07);
        var blade = new THREE.Mesh(bladeGeo, steel);
        blade.rotation.x = -0.28;
        blade.castShadow = true;
        g.add(blade);
        var bolster = box(0.98, 0.18, 0.24, 0xc9a227, 0.35);
        bolster.material.metalness = 0.7;
        bolster.position.set(0, 2.38, -0.55);
        bolster.rotation.x = -0.28;
        g.add(bolster);
        // Warm wood handle (dark-on-dark vanished against the kitchen wall),
        // with two steel rivets: the classic carving-knife grip cue.
        var handleG = new THREE.Group();
        var handle = box(0.58, 1.05, 0.3, 0x8a5a2e, 0.6);
        handleG.add(handle);
        for (var r = 0; r < 2; r += 1) {
          var rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0xd8d8d8, roughness: 0.25, metalness: 0.9 }));
          rivet.rotation.x = Math.PI / 2;
          rivet.position.set(0, -0.28 + r * 0.56, 0.16);
          rivet.castShadow = true;
          handleG.add(rivet);
        }
        handleG.position.set(0, 2.95, -0.62);
        handleG.rotation.x = -0.28;
        g.add(handleG);
        var glint = new THREE.PointLight(0xffffff, 0.6, 7);
        glint.position.set(0, 1.8, 0.6);
        g.add(glint);
        g.scale.setScalar(1.35);
        return g;
      },
    },
    pot: {
      behavior: 'jump', height: 1.0, moving: true,
      build: function () {
        var g = new THREE.Group();
        var bodyM = cyl(0.62, 0.5, 0.9, 0x444444, 0.35, 12);
        bodyM.position.y = 0.5;
        g.add(bodyM);
        var lid = cyl(0.66, 0.66, 0.1, 0x666666, 0.35, 12);
        lid.position.y = 1.0;
        g.add(lid);
        var steam = cyl(0.3, 0.45, 0.5, 0xffffff, 1, 8);
        steam.material.transparent = true;
        steam.material.opacity = 0.35;
        steam.position.y = 1.3;
        g.add(steam);
        return g;
      },
    },
  };

  var ZONE_KINDS = [
    ['hay', 'fence', 'barrel', 'tractor'],
    ['stalk', 'hay', 'barrel', 'board'],
    ['board', 'barrel', 'tractor', 'hay'],
    ['oven', 'knife', 'pot', 'board'],
  ];

  function createObstacleDirector(rng, scene) {
    var obstacles = [];
    var nextRowDistance = 30;
    var lastRow = null;

    // ---- Object pool: the stage is prepared up front (XENO-style prewarm).
    // Every obstacle kind is built once at load (5 copies each) and reused
    // for the whole run. Before this, every row built fresh geometries and
    // materials mid-run, so the first render of each new row compiled new
    // shader programs — the hitches the player felt as FPS drops. Now no
    // geometry or material is ever allocated after load, and nothing is
    // ever disposed mid-run either (removal just hides the group).
    var POOL_PER_KIND = 5;
    var pools = {};
    Object.keys(KINDS).forEach(function (kind) {
      var list = [];
      for (var i = 0; i < POOL_PER_KIND; i += 1) {
        var g = KINDS[kind].build();
        g.visible = false;
        scene.add(g);
        list.push(g);
      }
      pools[kind] = list;
    });

    function takeFromPool(kind) {
      var list = pools[kind];
      for (var i = 0; i < list.length; i += 1) {
        if (!list[i].visible) return list[i];
      }
      // Pool exhausted (near-impossible in a real run; staging can stack a
      // hero obstacle on top of live rows): grow the pool instead of ever
      // dropping a spawn, so every live obstacle is still a pooled one.
      var g = KINDS[kind].build();
      g.visible = false;
      scene.add(g);
      list.push(g);
      return g;
    }

    function returnToPool(group) {
      group.visible = false;
    }

    // Boot-only: show/hide every pooled group for the prewarm render.
    // Never call mid-run — it would hide live obstacles.
    function setPoolVisible(v) {
      Object.keys(pools).forEach(function (kind) {
        pools[kind].forEach(function (g) { g.visible = v; });
      });
    }

    // Remove one obstacle record and return its group to the pool
    // (used by screenshot staging, which used to detach the group
    // directly and leak it out of the pool).
    function despawn(ob) {
      var i = obstacles.indexOf(ob);
      if (i >= 0) obstacles.splice(i, 1);
      returnToPool(ob.group);
    }

    function spawn(kind, lane, z) {
      var def = KINDS[kind];
      var group = takeFromPool(kind);
      var x = CONFIG.LANES[lane];
      group.visible = true;
      group.position.set(x, 0, z == null ? -CONFIG.SPAWN_AHEAD : z);
      if (group.userData.pile) group.userData.pile.rotation.x = 0;
      var ob = {
        group: group,
        kind: kind,
        behavior: def.behavior,
        height: def.height,
        lane: lane,
        x: x,
        z: group.position.z,
        moving: !!def.moving,
        moveDir: rng.chance(0.5) ? 1 : -1,
        moveSpeed: rng.range(1.2, 2.4),
        falling: !!def.falling,
        passed: false,
        resolved: false,
      };
      obstacles.push(ob);
      return ob;
    }

    function spawnRow(distance) {
      var zoneIndex = Math.min(3, Math.floor(distance / 400));
      var kinds = ZONE_KINDS[zoneIndex];
      var difficulty = distance / CONFIG.ESCAPE_DISTANCE;
      var roll = rng.next();
      var lanes = [0, 1, 2];
      var freeLane;
      var z = -CONFIG.SPAWN_AHEAD;
      if (roll < 0.35 || difficulty < 0.15) {
        var lane = rng.int(0, 2);
        spawn(rng.pick(kinds), lane, z);
        freeLane = lanes.filter(function (l) { return l !== lane; })[rng.int(0, 1)];
      } else if (roll < 0.75) {
        freeLane = rng.int(0, 2);
        lanes.forEach(function (l) {
          if (l !== freeLane) spawn(rng.pick(kinds), l, z);
        });
      } else {
        freeLane = rng.int(0, 2);
        lanes.forEach(function (l) {
          if (l === freeLane) return;
          spawn(rng.pick(kinds), l, z);
        });
      }
      lastRow = { freeLane: freeLane, z: z, distance: distance };
      var gap = Math.max(CONFIG.ROW_GAP_MIN, CONFIG.ROW_GAP_MAX - difficulty * 5) + rng.range(0, 5);
      nextRowDistance = distance + gap;
      return lastRow;
    }

    function update(dt, speed, distance) {
      if (distance >= nextRowDistance && distance < CONFIG.ESCAPE_DISTANCE - 40) {
        spawnRow(distance);
      }
      for (var i = obstacles.length - 1; i >= 0; i -= 1) {
        var ob = obstacles[i];
        ob.z += speed * dt;
        if (ob.moving) {
          ob.x += ob.moveDir * ob.moveSpeed * dt;
          if (ob.x > 4.4) { ob.x = 4.4; ob.moveDir = -1; }
          if (ob.x < -4.4) { ob.x = -4.4; ob.moveDir = 1; }
        }
        if (ob.falling && ob.z > -18 && ob.group.userData.pile) {
          var t = Math.min(1, (ob.z + 18) / 18);
          ob.group.userData.pile.rotation.x = -t * 1.1;
        }
        ob.group.position.set(ob.x, 0, ob.z);
        if (ob.z > 14) {
          returnToPool(ob.group);
          obstacles.splice(i, 1);
        }
      }
    }

    // Turkey at (turkeyX, turkeyY, 0), sliding or not. Returns 'hit', 'near' or null.
    // An obstacle is resolved once: a hit, a clean clear, or a near miss.
    function checkCollision(ob, turkeyX, turkeyY, sliding) {
      if (ob.resolved || ob.z < -1.1 || ob.z > 1.1) return null;
      var dx = Math.abs(ob.x - turkeyX);
      if (dx < 1.15) {
        if (ob.behavior === 'jump' && turkeyY > 0.55) { ob.resolved = true; return 'clear'; }
        if (ob.behavior === 'slide' && sliding) { ob.resolved = true; return 'clear'; }
        if (ob.behavior === 'dodge') { ob.resolved = true; return 'hit'; }
        ob.resolved = true;
        return 'hit';
      }
      if (dx < 2.1) { ob.resolved = true; return 'near'; }
      return null;
    }

    function reset() {
      obstacles.forEach(function (ob) { returnToPool(ob.group); });
      obstacles.length = 0;
      nextRowDistance = 30;
      lastRow = null;
    }

    return {
      update: update,
      spawn: spawn,
      despawn: despawn,
      setPoolVisible: setPoolVisible,
      checkCollision: checkCollision,
      reset: reset,
      obstacles: obstacles,
      lastRow: function () { return lastRow; },
    };
  }

  GG.KINDS = KINDS;
  GG.createObstacleDirector = createObstacleDirector;
})();
