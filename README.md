# GOBBLE GETAWAY: FARMAGEDDON

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/airplanestar888/GOBBLE-GETAWAY/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/airplanestar888/GOBBLE-GETAWAY/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

**Thanksgiving is coming… and you are dinner.** A clever turkey discovers it is about to become the main dish and bolts — chased by the farmer through the farmyard, the cornfield, the barn, and finally the terrifying kitchen, past the glowing oven and the giant carving knife, to the back door and freedom.

An entry for the [make.fun turkey-run-game-01 bounty](https://make.fun/bounty/turkey-run-game-01).

**Play it here: https://xeno.envi.web.id/turkey/index.html**

## Play

Open `game/index.html` in desktop Chrome — it also opens straight from `file://`, no server needed, no network, no install. Or serve it: `node serve.ts` then open http://localhost:8080.

| Key | Action |
| --- | --- |
| A / ←, D / → | Change lanes |
| SPACE | Jump (hay bales, fences, knives, stalks) |
| S / ↓ | Slide (under boards and beams) |
| SHIFT | Wing Dash — a short speed burst |
| G or H | Gobble Burst — when the meter is full, the farmer stumbles and falls back 15 m |
| ESC | Pause |

Mouse for every menu button, restart and settings.

## The game

- **3-lane 3D runner** (Three.js, vendored locally): third-person chase camera, smooth lane changes, jump physics with gravity, sliding, sprint acceleration and air control.
- **The farmer chases you.** His distance is the central pressure: hits pull him 4 m closer, pickups and near-misses push him back, and he drifts closer over time. At 0 m, dinner is served. Three hearts.
- **Gobble Burst** (G or H): a gobbling shockwave — expanding gold ring, feather burst, screen flash — that knocks the farmer back 15 m. Charged by golden feathers.
- **Four zones, 1600 m:** Farmyard (fences, hay, tractors, chickens) → Cornfield (tall corn, windmill, falling stalks) → The Barn (beams, lanterns, rolling barrels) → Kitchen Nightmare (giant glowing oven, huge carving knife, counters, steam).
- **Pickups:** golden feathers (+50, charge the burst) and corn (+25), with a combo multiplier up to x3.
- **Full game:** title screen, HUD (score, distance, zone, hearts, Gobble meter, farmer chase meter), pause, a funny caught screen and a cinematic escaped screen with a final grade — every button works.
- **Sound:** everything synthesized live with the Web Audio API (gobbles, footsteps, pickups, oven hum, victory) — no audio files, no streaming.

## Tech

- Three.js 0.152.2 (UMD, vendored as `game/vendor/three.min.js`), classic `<script>` tags only — no modules, no build step, no CDN, no network request of any kind.
- Deterministic seeded runs: `?shot=title|play|kitchen|escaped&seed=1` stages each screenshot by playing the real rules forward with an autopilot, so the same seed always gives the same frame.
- Screenshots in `screenshots/` are real renders of the running game, captured in headless Chrome at 1280×720.
- `main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library. See `dossier.md` for gameplay, controls, architecture and offline verification.

## License

MIT — see [LICENSE](LICENSE).
