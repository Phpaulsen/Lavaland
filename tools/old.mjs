// Baut den Testbuild eines anderen Stands (Standard: origin/main) für Update-Test und Bildvergleich.
// Aufruf: node tools/old.mjs [ref] [ziel]   z. B. node tools/old.mjs origin/main alt.html
// Warum nicht einfach index.html von main: Seit ADR 0003 (#192) ist der Produktionsbuild minifiziert. esbuild setzt dabei Konstanten
// (GX, GY, TOP …) ein, die Tests über eval im Spiel-Scope nicht mehr finden. Der Testbuild ist nicht minifiziert und hat window.__ev schon.
// Gleicher Quelltext, gleicher Bundler: Spielstand und Zeichnen sind dieselben wie im ausgelieferten Build.
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ref = process.argv[2] || 'origin/main', out = path.resolve(process.argv[3] || 'alt.html');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lavaland-old-'));
const git = (...a) => execFileSync('git', a, { cwd: ROOT, stdio: 'inherit' });
git('worktree', 'add', '--detach', dir, ref);
try {
  // Pakete aus diesem Checkout leihen; neue Pakete brauchen ohnehin ein ADR, die Bäume sind gleich.
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'), 'dir');
  execFileSync(process.execPath, ['tools/build.mjs'], { cwd: dir, stdio: 'inherit' });
  fs.copyFileSync(path.join(dir, 'dist', 'index.test.html'), out);
  console.log('ok   Testbuild von ' + ref + ' -> ' + out);
} finally {
  git('worktree', 'remove', '--force', dir);
}
