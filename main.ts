// main.ts — hands LAYANG POS in: copies game/ and screenshots/ to the output
// directory and writes dossier.json with the kit's buildDossier.
// Node 22, standard library only, deterministic output.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outputDir, { recursive: true });
for (const name of ['game', 'screenshots']) {
  const destination = join(outputDir, name);
  rmSync(destination, { recursive: true, force: true });
  cpSync(join(repoDir, name), destination, { recursive: true });
}

const dossier = buildDossier(repoDir, {
  text_max_bytes: 262144,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`LAYANG POS handed in: game + screenshots + dossier.json (${dossier.length} bytes) -> ${outputDir}`);
