// Tidebinder Atlas hand-in program.
//
// Copies game/ and screenshots/ from this repository into the output
// directory (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere) and
// writes dossier.json there with the kit's buildDossier. Node 22 standard
// library only; running it twice produces byte-identical output.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps this bounty gates on, handed to buildDossier so the dossier it
// writes is exactly the one the gate rebuilds and compares byte for byte.
const caps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1_000,
};

function copyTree(name: string): void {
  cpSync(join(repoRoot, name), join(outDir, name), {
    recursive: true,
    dereference: false,
    force: true,
  });
}

mkdirSync(outDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

const dossier = buildDossier(outDir, caps);
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`Tidebinder Atlas: game/ + screenshots/ copied, dossier.json written (${dossier.length} bytes) to ${outDir}`);
