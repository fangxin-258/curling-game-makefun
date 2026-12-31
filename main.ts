// Northlight Curling Club — make.fun entry hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ (open game/index.html in a desktop
// browser; it plays offline with no network request). This program copies game/ and
// screenshots/ beside it into /output and writes /output/dossier.json with the
// vendored make.fun library, exactly as the kit's starter lays out. The screenshots
// travel as base64 text (screenshots/*.jpg.b64) because the repository was pushed
// through a text-only channel; they are materialised back into JPEGs here, byte for
// byte the renders that were taken. Locally, MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this competition: at most 4 screenshots of 256 KiB each,
// at most 993 entries under game/ and 48 MiB of game files in all.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryIntoOutput(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(here, 'game'), join(outputDir, 'game'), { recursive: true });
  const screenshotsOut = join(outputDir, 'screenshots');
  mkdirSync(screenshotsOut, { recursive: true });
  const screenshots = join(here, 'screenshots');
  if (!existsSync(screenshots)) return;
  for (const name of readdirSync(screenshots).sort()) {
    if (name.endsWith('.b64')) {
      const encoded = readFileSync(join(screenshots, name), 'utf8').trim();
      writeFileSync(join(screenshotsOut, name.slice(0, -'.b64'.length)), Buffer.from(encoded, 'base64'));
    } else if (/\.(png|jpe?g)$/i.test(name)) {
      cpSync(join(screenshots, name), join(screenshotsOut, name));
    }
  }
}

function writeDossier(): void {
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  }
}

copyEntryIntoOutput();
writeDossier();
