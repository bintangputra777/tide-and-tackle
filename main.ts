// Tide & Tackle hands itself in (Node 22+, standard library only): copies
// the static game/ and screenshots/ beside this file into /output and
// writes /output/dossier.json with the vendored make.fun library, exactly
// as the competition kit requires. It never writes into the repository.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: 4 screenshots of at most 256 KiB, game/ within
// 993 entries / 48 MiB / 1000-byte paths, dossier text shaped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Tide & Tackle: game/, screenshots/ and dossier.json written to', out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(refusalHint(err.message));
  process.exitCode = 1;
}

/**
 * Turn a buildDossier refusal into the one fix that matters locally:
 * shrink or rename a screenshot, trim game/, or shorten a path. The
 * grader keeps a run's output from you, so this local run is where a
 * refusal gets read before submitting.
 */
function refusalHint(message: string): string {
  if (/screenshot/i.test(message)) {
    return 'hint: screenshots/ holds 3-4 PNG/JPEG files, each at most 256 KiB, long side at most 1280px.';
  }
  if (/index\.html/i.test(message)) {
    return 'hint: game/index.html must exist at the root of game/ and stay under 1 MiB.';
  }
  if (/path/i.test(message)) {
    return 'hint: every path under game/ must stay within 1000 UTF-8 bytes.';
  }
  return 'hint: game/ is plain static files only — no symlinks, at most 993 entries and 48 MiB.';
}
