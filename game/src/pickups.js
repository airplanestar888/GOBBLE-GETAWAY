// GOBBLE GETAWAY: FARMAGEDDON — pickups.
// One clear job: golden feathers (score + Gobble meter) and corn cobs (bonus points),
// strung in arcs down the free lanes, spinning, bobbing, and collected on touch.
(function () {
  'use strict';

  var GG = window.GG || (window.GG = {});
  var THREE = window.THREE;
  var CONFIG = GG.CONFIG;

  function mat(color, rough, emissive, ei) {
    var m = new THREE.MeshStandardMaterial({ color: color, roughness: rough == null ? 0.6 : rough, metalness: 0.1 });
    if (emissive != null) {
      m.emissive = new THREE.Color(emissive);
      m.emissiveIntensity = ei == null ? 1 : ei;
    }
    return m;
  }

  function buildFeather() {
    var g = new THREE.Group();
    var blade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 8), mat(0xf5c542, 0.5, 0xf5c542, 0.7));
    blade.scale.set(1, 1, 0.25);
    blade.castShadow = true;
    g.add(blade);
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), mat(0x8a6b42, 0.7));
    shaft.position.y = -0.1;
    g.add(shaft);
    var glow = new THREE.PointLight(0xf5c542, 0.7, 4);
    g.add(glow);
    g.position.y = 1.1;
    return g;
  }

  function buildCorn() {
    var g = new THREE.Group();
    var cob = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.8, 10), mat(0xf5d76e, 0.6, 0xf5d76e, 0.35));
    cob.rotation.x = Math.PI / 2;
    cob.castShadow = true;
    g.add(cob);
    for (var i = 0; i < 3; i += 1) {
      var leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 6), mat(0x43a047, 0.8));
      leaf.position.set(0, 0, -0.45 + i * 0.06);
      leaf.rotation.x = -0.6 - i * 0.3;
      g.add(leaf);
    }
    g.position.y = 1.0;
    return g;
  }

  function createPickups(rng, scene) {
    var items = [];
    var nextPickupDistance = 18;

    // ---- Object pool, same reason as obstacles: every arc used to build
    // fresh geometries/materials mid-run (and every feather its own
    // PointLight), so new programs compiled as the player ran. Now the
    // feathers and corns are built once at load and reused.
    var POOL_PER_KIND = 10;
    var pools = { feather: [], corn: [] };
    (function buildPools() {
      var kinds = ['feather', 'corn'];
      for (var k = 0; k < kinds.length; k += 1) {
        for (var i = 0; i < POOL_PER_KIND; i += 1) {
          var g = kinds[k] === 'feather' ? buildFeather() : buildCorn();
          g.visible = false;
          scene.add(g);
          pools[kinds[k]].push(g);
        }
      }
    })();

    function takeFromPool(kind) {
      var list = pools[kind];
      for (var i = 0; i < list.length; i += 1) {
        if (!list[i].visible) return list[i];
      }
      var g = kind === 'feather' ? buildFeather() : buildCorn();
      g.visible = false;
      scene.add(g);
      list.push(g);
      return g;
    }

    function returnToPool(group) {
      group.visible = false;
    }

    // Boot-only: show/hide every pooled group for the prewarm render.
    function setPoolVisible(v) {
      Object.keys(pools).forEach(function (kind) {
        pools[kind].forEach(function (g) { g.visible = v; });
      });
    }

    function spawn(kind, lane, z, y) {
      var group = takeFromPool(kind);
      group.visible = true;
      group.position.set(CONFIG.LANES[lane], y || 1.1, z);
      var item = { group: group, kind: kind, lane: lane, x: CONFIG.LANES[lane], z: z, baseY: y || 1.1, taken: false };
      items.push(item);
      return item;
    }

    // A line of pickups down one lane, with a little hop in the middle.
    function spawnArc(lane, z, kind) {
      for (var i = 0; i < 5; i += 1) {
        spawn(kind, lane, z - i * 2.2, 1.0 + Math.sin((i / 4) * Math.PI) * 0.5);
      }
    }

    function update(dt, speed, distance, time) {
      if (distance >= nextPickupDistance && distance < CONFIG.ESCAPE_DISTANCE - 30) {
        var lane = rng.int(0, 2);
        var kind = rng.chance(0.55) ? 'feather' : 'corn';
        spawnArc(lane, -CONFIG.SPAWN_AHEAD, kind);
        nextPickupDistance = distance + rng.range(24, 40);
      }
      for (var i = items.length - 1; i >= 0; i -= 1) {
        var item = items[i];
        item.z += speed * dt;
        item.group.position.z = item.z;
        item.group.position.y = item.baseY + Math.sin(time * 3 + item.z) * 0.15;
        item.group.rotation.y += dt * 2.5;
        if (item.z > 12) {
          returnToPool(item.group);
          items.splice(i, 1);
        }
      }
    }

    // Returns the kind collected, or null.
    function checkCollect(item, turkeyX, turkeyY) {
      if (item.taken || Math.abs(item.z) > 1.2) return null;
      if (Math.abs(item.x - turkeyX) > 1.1) return null;
      if (Math.abs(item.group.position.y - (turkeyY + 1.0)) > 1.2) return null;
      item.taken = true;
      returnToPool(item.group);
      return item.kind;
    }

    // Reused scratch array: the old version allocated a fresh array every
    // frame, which is exactly the kind of per-frame garbage that forces
    // the GC to pause mid-run. Callers consume it synchronously.
    var collectedScratch = [];
    function collectAll(turkeyX, turkeyY) {
      collectedScratch.length = 0;
      for (var i = items.length - 1; i >= 0; i -= 1) {
        var kind = checkCollect(items[i], turkeyX, turkeyY);
        if (kind) {
          collectedScratch.push(kind);
          items.splice(i, 1);
        }
      }
      return collectedScratch;
    }

    function reset() {
      items.forEach(function (item) { returnToPool(item.group); });
      items.length = 0;
      nextPickupDistance = 18;
    }

    return {
      update: update,
      spawn: spawn,
      spawnArc: spawnArc,
      setPoolVisible: setPoolVisible,
      collectAll: collectAll,
      reset: reset,
      items: items,
    };
  }

  GG.createPickups = createPickups;
})();
