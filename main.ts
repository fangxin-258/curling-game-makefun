// Northlight Curling Club — entrypoint for the make.fun curling bounty.
//
// Running `node main.ts` assembles the hand-in under the output directory
// (/output in the grading sandbox, or $MAKEFUN_OUTPUT_DIR locally):
//   game/         the static browser game, copied file for file
//   screenshots/  the four renders, copied as they are
//   dossier.json  written by the vendored buildDossier over that output
//
// Node 22 standard library only; no network access.

import { chmodSync, cpSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Start from an empty output so a rerun can never leave stale files behind.
// Refuse a misconfigured output path that would wipe the entry itself.
// Never remove the output directory itself: in the grading sandbox /output
// is a mount point, and rmSync on it fails with EBUSY. Clear only its
// contents, the way the starter kit just mkdirs into it.
if (resolve(out) === resolve(here) || resolve(out) === resolve('/')) {
  throw new Error(`refusing to clear output directory ${out}`);
}
mkdirSync(out, { recursive: true });
for (const name of readdirSync(out)) {
  rmSync(join(out, name), { recursive: true, force: true });
}

// The game itself: index.html, styles.css and the src/ modules.
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });

// Screenshots are real JPEG renders in the repository; hand in exactly the
// image files, in name order, cover first.
const shots = readdirSync(join(here, 'screenshots'))
  .filter((name) => /\.(png|jpe?g)$/i.test(name))
  .sort();
if (shots.length < 3 || shots.length > 4) {
  throw new Error(`expected 3 or 4 screenshots, found ${shots.length}`);
}
mkdirSync(join(out, 'screenshots'), { recursive: true });
for (const name of shots) {
  cpSync(join(here, 'screenshots', name), join(out, 'screenshots', name));
}

// Dossier caps for this bounty: 160 KiB of dossier text, at most 4
// screenshots of 256 KiB each, game/ within 993 entries and 48 MiB.
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);

// The grading sandbox requires exact output permissions (directories 0755,
// files 0644) regardless of the process umask, so normalize them explicitly
// instead of inheriting whatever mode the copies were created with.
function normalizeModes(dir: string): void {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      chmodSync(path, 0o755);
      normalizeModes(path);
    } else {
      chmodSync(path, 0o644);
    }
  }
}
// Only the entries we created: the output directory itself is the grader's
// mount point, whose mode it owns.
normalizeModes(out);

console.log(`wrote ${out}: game/, screenshots/ (${shots.join(', ')}), dossier.json (${dossier.length} bytes)`);
