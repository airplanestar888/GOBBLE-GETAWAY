# GOBBLE GETAWAY: FARMAGEDDON — dossier

An original 3D turkey escape game for make.fun turkey-run-game-01: a turkey
runs 1600 m from the farmyard gate to the kitchen back door while the farmer
chases it, dodging the oven and the carving knife.

## Gameplay

- **Goal:** survive the run and escape. Distance 0–1600 m, four zones —
  Farmyard (0–400 m), Cornfield (400–800 m), The Barn (800–1200 m),
  Kitchen Nightmare (1200–1600 m) — then the escape event and a grade (S/A/B/C).
- **Lose:** three hearts, or the farmer reaching 0 m. A hit costs one heart and
  pulls the farmer 4 m closer; pickups and near-misses push him back; he also
  drifts closer over time, so standing still is not an option.
- **Controls:** A/← and D/→ change lanes, SPACE jumps, S/↓ slides, SHIFT is
  Wing Dash (short speed burst), G or H fires Gobble Burst when the golden
  feather meter is full (farmer stumbles, +15 m), ESC pauses. Mouse for all
  menus, restart and settings.
- **Obstacles:** hay bales and fences (jump), rolling barrels and pots (moving,
  jump), tractors and the giant glowing oven (too tall — change lanes), falling
  corn stalks (jump), low boards and beams (slide), and the huge carving knife
  plunged into the kitchen floor (change lanes). Rows are always fair: never
  all three lanes blocked, with reaction time scaled to speed (8 → 16 m/s).
- **Pickups:** golden feathers (+50 score, +20 Gobble meter) and corn (+25).
  Consecutive pickups without a hit build a combo multiplier up to x3.
- **States:** TITLE (attract mode: the turkey runs toward the camera, farmer
  behind), PLAYING, PAUSED, CAUGHT (funny failure animation + final score and
  distance + RETRY), ESCAPED (turkey celebrates, score/distance/time/grade +
  PLAY AGAIN). HOW TO PLAY, SETTINGS (volume/mute) and CREDITS all work.

## Controls (summary)

A/← left · D/→ right · SPACE jump · S/↓ slide · SHIFT wing dash ·
G or H gobble burst · ESC pause · mouse for menus.

## Tech architecture

- `game/index.html` — canvas, HUD DOM, all screens, classic `<script>` tags in
  dependency order. `game/style.css` — warm autumn UI.
- `game/vendor/three.min.js` — Three.js 0.152.2 UMD, vendored (allowed by the
  kit; listed as vendored in dossier.json, left out of the transcript count).
- `game/src/config.js` — every tuning number (speeds, zones, chase, scoring).
- `game/src/random.js` — seeded RNG (mulberry32) for deterministic runs.
- `game/src/audio.js` — all sound synthesized with the Web Audio API
  (gobbles, steps, pickups, hits, burst, victory, ambience); silent until the
  first user gesture; no audio files.
- `game/src/input.js` — keyboard + mouse; G and H both fire Gobble Burst.
- `game/src/turkey.js` — the hero turkey (layered feather fan, wattle, beak,
  articulated wings, strong legs) and its animation states: idle, run, jump,
  fall, slide, dash, celebrate, caught.
- `game/src/farmer.js` — the farmer (straw hat, overalls, boots, expressive
  face) and the chase-distance system (hit/reward/near-miss/burst/drift).
- `game/src/zones.js` — the four environments: canvas-painted ground textures,
  side props (fences, farmhouse, tractor, chickens, corn, windmill, barn beams,
  lanterns, kitchen counters, hanging utensils, the distant giant oven),
  fog/sky/lighting per zone, scrolling ground segments.
- `game/src/obstacles.js` — all nine hazard types, the fair spawn director,
  movement, and hit/clear/near-miss collision.
- `game/src/pickups.js` — golden feathers and corn, arcs down the free lanes.
- `game/src/hud.js` — HUD, zone banner, screen flash, all menus and end screens.
- `game/src/shots.js` — deterministic `?shot=` staging: an autopilot plays the
  real rules forward from a fresh seeded world (title 5 s, play 26 s, kitchen
  from 1215 m, escaped from 1550 m), then renders and sets `window.__shotReady`.
- `game/src/main.js` — the game: fixed-step loop, state machine, turkey
  physics, collisions, scoring, chase meter, camera, particles, burst ring.
- `main.ts` — Node 22 stdlib only; copies `game/` + `screenshots/` to /output
  and writes `dossier.json` via `vendor/makefun-game.ts` (unchanged kit file).
- No build step, no modules, no network: every script, texture and sound is a
  local file or generated at runtime. `index.html` opens from `file://` in
  desktop Chrome. No eval, no `new Function`, no service workers, no cookies.

## Offline verification (what was checked before hand-in)

- Launched in headless desktop Chrome (SwiftShader) via Playwright, both from
  a local static server and from `file://`: zero console errors, zero failed
  requests, zero network requests.
- Played with real keyboard input: lane changes (A/D), jump (SPACE, clears hay),
  slide (S, clears boards), Wing Dash (SHIFT), Gobble Burst on G and on H
  (meter drains, farmer pushed back), pause/resume (ESC), all four zone
  transitions at 400/800/1200 m, hit costs a heart and pulls the farmer closer,
  caught at 0 hearts / 0 m with the caught screen, escaped at 1600 m with the
  escaped screen and grade, retry and play-again restart cleanly, every menu
  button (How to Play, Settings, Credits, Main Menu) works.
- Four screenshots captured from the running game at 1280×720 JPEG, each
  ≤ 256 KiB, and read visually: title (turkey running at the camera, farmer
  behind), gameplay (HUD run in the farmyard), kitchen (glowing oven + carving
  knives), escaped (grade screen).
- `main.ts` run twice with `MAKEFUN_OUTPUT_DIR=out`: identical `dossier.json`
  bytes (sha256 compared), `dossier.json` ≤ 1.5 MiB, `game/` ≤ 48 MiB,
  `index.html` ≤ 1 MiB, no symlinks in `game/`.
