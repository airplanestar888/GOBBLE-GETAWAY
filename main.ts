// GOBBLE GETAWAY: FARMAGEDDON — the entrypoint for make.fun turkey-run-game-01.
// Node 22, standard library only. It hands the game in: copies this repository's
// game/ (plain static files, Three.js vendored under game/vendor/) and screenshots/
// into /output, then writes /output/dossier.json with the vendored make.fun
// library, so the judge reads exactly what the scorer rebuilds.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps from the bounty gate: the game stays well inside them
// (game/ is a few hundred KiB, four screenshots, one dossier), and passing the
// same caps here makes this program fail exactly where the scorer would.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));

// A short hand-in summary, so a run that silently copied nothing is obvious:
// how many game files and screenshots went in, and how big the dossier is.
const gameFiles = readdirSync(join(out, 'game'), { recursive: true }).length;
const shotFiles = readdirSync(join(out, 'screenshots')).length;
const dossierBytes = statSync(join(out, 'dossier.json')).size;
console.log(`Gobble Getaway handed in: ${gameFiles} game files, ${shotFiles} screenshots, dossier.json ${dossierBytes} bytes -> ${out}`);
