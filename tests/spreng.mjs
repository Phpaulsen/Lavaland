// Sprengkammern (Backlog-Idee 7, Schritt 2): Kammerdaten und Löser, ohne Browser.
// Aufruf: node tests/spreng.mjs
// Jede Kammer: Karte gültig, höchstens 16×8 Kacheln, vorgesehene Lösung räumt die Zielwand, und ab Kammer 3 trifft Raten über alle
// Belegungen höchstens jede dritte. Ändert jemand eine Kammer, zeigt der Test die neue Trefferquote.
import { KAMMERN, CH, parseKammer, runKammer, solveKammer } from '../src/core/world/spreng.js';

let fail = 0;
const ids = new Set();
for (const [n, k] of KAMMERN.entries()) {
  const msg = [];
  try {
    if (ids.has(k.id)) msg.push('id doppelt'); ids.add(k.id);
    const P = parseKammer(k);
    if (P.w > 16 || P.h > 8) msg.push('zu groß: ' + P.w + '×' + P.h);
    if (![...k.parts].every(c => c in CH)) msg.push('unbekanntes Teil in ' + k.parts);
    if (k.sol.length !== k.parts.length) msg.push('Lösung passt nicht zu den Teilen');
    if (P.slots.length < k.parts.length) msg.push('weniger Felder als Teile');
    if (!k.map.some(r => /[zL]/.test(r))) msg.push('weder Zünder noch Lava');
    if (!k.map.some(r => r.includes('X'))) msg.push('keine Zielwand');
    if (!runKammer(k, k.sol.split('').map(Number)).ok) msg.push('vorgesehene Lösung räumt die Zielwand nicht');
    const s = solveKammer(k), q = s.wins.length / s.total;
    if (!s.wins.includes(k.sol)) msg.push('Löser findet die Lösung nicht');
    if (n >= 2 && q > 1 / 3 + 1e-9) msg.push('Raten zu leicht: ' + s.wins.length + ' von ' + s.total);
    console.log((msg.length ? 'FAIL ' : 'ok   ') + k.id.padEnd(4) + ' Teile ' + k.parts.padEnd(4) + ' Treffer beim Raten ' + s.wins.length + '/' + s.total + (msg.length ? '  ' + msg.join('; ') : ''));
  } catch (e) { msg.push(e.message); console.log('FAIL ' + k.id + '  ' + e.message); }
  if (msg.length) fail++;
}
if (KAMMERN.length !== 12) { fail++; console.log('FAIL 12 Kammern erwartet, ' + KAMMERN.length + ' gefunden'); }
console.log(fail ? fail + ' Kammern fehlerhaft' : 'alle ' + KAMMERN.length + ' Kammern ok');
process.exit(fail ? 1 : 0);
