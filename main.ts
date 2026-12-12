// INKBOUND DESCENT — hand-in program (Node 22, standard library only).
//
// The entry is the static roguelike deckbuilder in game/ beside this file
// plus the real renders in screenshots/. Running this file copies both into
// the output directory (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere)
// and writes dossier.json there using the kit's vendored buildDossier, so
// the judge reads exactly the game and screenshots this entry ships.
//
// Local check:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps from the bounty gate: at most 4 screenshots of 256 KiB, at most 993
// files / 48 MiB under game/, no game path over 1000 bytes. Only
// text_max_bytes shapes the dossier bytes; the rest refuse an entry the
// scorer would refuse anyway.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(OUT, { recursive: true });
  cpSync(join(ROOT, 'game'), join(OUT, 'game'), { recursive: true });
  const shotsOut = join(OUT, 'screenshots');
  mkdirSync(shotsOut, { recursive: true });
  if (existsSync(join(ROOT, 'screenshots'))) {
    cpSync(join(ROOT, 'screenshots'), shotsOut, { recursive: true });
  }
  writeFileSync(join(OUT, 'dossier.json'), buildDossier(OUT, CAPS));
}

handIn();
