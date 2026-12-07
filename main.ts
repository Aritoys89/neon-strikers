// NEON STRIKERS — the entry program (Node 22, standard library only).
//
// It hands the game in: it copies this repository's game/ and screenshots/
// beside it into the output directory (MAKEFUN_OUTPUT_DIR, or /output in the
// grader) and writes /output/dossier.json with buildDossier from the vendored
// make.fun library. The run is deterministic: same files in, same bytes out,
// so the grader's two runs agree.
//
// Run it locally to check the entry before submitting:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: the text budget for the dossier, at most
// four screenshots of at most 256 KiB each, and the game tree limits.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryTree() {
  const gameSource = join(REPO_ROOT, 'game');
  const shotsSource = join(REPO_ROOT, 'screenshots');
  if (!existsSync(gameSource)) {
    console.error('main.ts: game/ is missing from the repository');
    process.exitCode = 1;
    return false;
  }
  mkdirSync(join(OUTPUT_DIR, 'game'), { recursive: true });
  cpSync(gameSource, join(OUTPUT_DIR, 'game'), { recursive: true, force: true });
  mkdirSync(join(OUTPUT_DIR, 'screenshots'), { recursive: true });
  if (existsSync(shotsSource)) {
    cpSync(shotsSource, join(OUTPUT_DIR, 'screenshots'), { recursive: true, force: true });
  }
  return true;
}

function writeDossier() {
  try {
    const dossier = buildDossier(OUTPUT_DIR, CAPS);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
    return true;
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`main.ts: no dossier.json written — the entry fails a dossier cap:\n  ${error.message}`);
    } else {
      console.error(`main.ts: no dossier.json written — unexpected error: ${error}`);
    }
    process.exitCode = 1;
    return false;
  }
}

mkdirSync(OUTPUT_DIR, { recursive: true });
if (copyEntryTree()) {
  if (writeDossier()) {
    console.log(`main.ts: wrote ${join(OUTPUT_DIR, 'dossier.json')} for NEON STRIKERS`);
  }
}
