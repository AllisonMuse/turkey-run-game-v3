// Gobble Run 3D v3 — the entrypoint for turkey-run-game-01 (Node 22, stdlib only).
// It hands the game in: it copies game/ and screenshots/ from beside this
// file into the output directory and writes dossier.json there, the summary
// the judge reads, using the vendored make.fun library. Two runs over the
// same files write byte-identical output, because nothing here depends on
// time, randomness or the environment.
//
// v3 is a fresh rebuild of the v2 entry (Gobble Run 3D): a camera
// director, a particle system, weather that changes play, the
// dog-and-farmer pincer, net throws and Turkey Fury — all new code in
// this session. The entrypoint itself stays the same shape on purpose:
// the kit's gate expects exactly this contract.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs it with /output as the target instead.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The bounty caps from the kit's gate: at most 4 screenshots of 256 KiB
// each, at most 993 files and 48 MiB inside game/, and the dossier's text
// budget of 160 KiB. buildDossier refuses anything over those caps.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
