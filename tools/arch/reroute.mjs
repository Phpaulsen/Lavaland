// Ports verkleinern (Aufräumen B): Port-Einträge in app/wire.js, die nur an die Fassade ST weiterreichen
// (get x(){ return ST.x; } und set x(v){ ST.x=v; }), fallen weg; die Module lesen und schreiben ST.x direkt.
// Aufruf: node tools/arch/reroute.mjs [--write]   (ohne --write nur Bericht)
// Ein Port wird nur umgestellt, wenn jede Datei, die ihn als Parameter bekommt, state/ importieren darf (deps.mjs ALLOW).
// Ausgabe: der reroute-Eintrag für tools/arch/moves/ (movecheck prüft QZ.x → ST.x).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as acorn from 'acorn';
import { ALLOW, layerOf } from './deps.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), SRC = path.join(ROOT, 'src');
const WRITE = process.argv.includes('--write');
const parse = c => acorn.parse(c, { ecmaVersion: 'latest', sourceType: 'module' });
const files = []; (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.js')) files.push(path.relative(SRC, p).split(path.sep).join('/')); } })(SRC);
const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');

// Namen der Fassade
const facAst = parse(read('state/facade.js'));
const facNames = new Set();
(function find(n) { if (!n || typeof n !== 'object') return; if (n.type === 'VariableDeclarator' && n.id.name === 'ST') for (const p of n.init.properties) facNames.add(p.key.name); for (const k in n) if (k !== 'parent') find(n[k]); })(facAst);

// Port-Objekte im Körper von wire()
const WIRE = 'app/wire.js', wsrc = read(WIRE), wast = parse(wsrc);
const ports = new Map();
const isST = (e, n) => e && e.type === 'MemberExpression' && !e.computed && e.object.type === 'Identifier' && e.object.name === 'ST' && e.property.name === n;
(function find(n) {
  if (!n || typeof n !== 'object') return;
  if (n.type === 'VariableDeclarator' && n.init && n.init.type === 'ObjectExpression' && /^[A-Z]{2,3}$/.test(n.id.name)) {
    const hits = [];
    for (const p of n.init.properties) {
      if (p.type !== 'Property' || p.computed || (p.kind !== 'get' && p.kind !== 'set')) continue;
      const k = p.key.name, b = p.value.body.body;
      if (!facNames.has(k) || b.length !== 1) continue;
      if (p.kind === 'get' && b[0].type === 'ReturnStatement' && isST(b[0].argument, k)) hits.push(p);
      if (p.kind === 'set' && b[0].type === 'ExpressionStatement' && b[0].expression.type === 'AssignmentExpression' && b[0].expression.operator === '=' && isST(b[0].expression.left, k)
        && b[0].expression.right.type === 'Identifier' && b[0].expression.right.name === p.value.params[0].name) hits.push(p);
    }
    // Ein Name wird nur umgestellt, wenn der Port ihn ausschließlich weiterreicht (Getter, ggf. Setter, kein anderer Eintrag gleichen Namens).
    const all = n.init.properties.filter(p => p.type === 'Property' && !p.computed);
    const names = [...new Set(hits.map(p => p.key.name))].filter(k => all.filter(p => p.key.name === k).every(p => hits.includes(p)) && hits.some(p => p.key.name === k && p.kind === 'get'));
    if (names.length) ports.set(n.id.name, { names, props: hits.filter(p => names.includes(p.key.name)) });
  }
  for (const k in n) if (k !== 'parent') find(n[k]);
})(wast);

// Wer bekommt den Port als Parameter?
const users = new Map();
for (const f of files) {
  if (f === WIRE) continue;
  const ast = parse(read(f));
  (function find(n) {
    if (!n || typeof n !== 'object') return;
    if (/Function/.test(n.type) && n.params) for (const p of n.params) if (p.type === 'Identifier' && ports.has(p.name)) { if (!users.has(p.name)) users.set(p.name, new Set()); users.get(p.name).add(f); }
    for (const k in n) find(n[k]);
  })(ast);
}
const ok = [...ports.keys()].filter(P => users.has(P) && [...users.get(P)].every(f => (ALLOW[layerOf(f)] || []).includes('state')));
const skip = [...ports.keys()].filter(P => !ok.includes(P));

// Umschreiben: P.x → ST.x in den Modulen (nur wo P ein Parameter der umgebenden Funktion ist), Import von ST ergänzen; Einträge im Port entfernen.
const edits = new Map(); const add = (f, a, b, t) => { if (!edits.has(f)) edits.set(f, []); edits.get(f).push([a, b, t]); };
const per = {};
for (const f of new Set(ok.flatMap(P => [...users.get(P)]))) {
  const src = read(f), ast = parse(src); let n0 = 0;
  const walk = (n, scope) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { for (const x of n) walk(x, scope); return; }
    if (/Function/.test(n.type)) { const ps = new Set(scope); for (const p of n.params) if (p.type === 'Identifier') { if (ok.includes(p.name)) ps.add(p.name); } walk(n.body, ps); return; }
    if (n.type === 'MemberExpression' && !n.computed && n.object.type === 'Identifier' && scope.has(n.object.name) && ports.get(n.object.name).names.includes(n.property.name)) {
      add(f, n.object.start, n.object.end, 'ST'); n0++; per[n.object.name] = (per[n.object.name] || 0) + 1; walk(n.object, scope); return;
    }
    for (const k in n) if (k !== 'type') walk(n[k], scope);
  };
  walk(ast, new Set());
  if (n0 && !/import \{[^}]*\bST\b[^}]*\} from '[./]*state\/facade\.js'/.test(src)) {
    const rel = path.relative(path.dirname(path.join(SRC, f)), path.join(SRC, 'state/facade.js')).split(path.sep).join('/');
    const imps = ast.body.filter(x => x.type === 'ImportDeclaration'), at = imps.length ? imps[imps.length - 1].end : 0;
    add(f, at, at, `${at ? '\n' : ''}import { ST } from '${rel.startsWith('.') ? rel : './' + rel}';${at ? '' : '\n'}`);
  }
}
for (const P of ok) for (const p of ports.get(P).props) {
  // Eintrag samt folgendem Komma und Leerraum (bzw. vorangehendem Komma beim letzten Eintrag) entfernen
  let a = p.start, b = p.end; const after = wsrc.slice(b).match(/^\s*,[ \t]*\n?[ \t]*/);
  if (after) b += after[0].length; else { const before = wsrc.slice(0, a).match(/,\s*$/); if (before) a -= before[0].length; }
  add(WIRE, a, b, '');
}
for (const [f, es] of edits) {
  es.sort((x, y) => y[0] - x[0]);
  let s = read(f); for (const [a, b, t] of es) s = s.slice(0, a) + t + s.slice(b);
  if (WRITE) fs.writeFileSync(path.join(SRC, f), s);
}
for (const P of ok) console.log(`     ${P}: ${ports.get(P).names.length} Einträge, ${per[P] || 0} Bezüge in ${[...users.get(P)].join(', ')}`);
if (skip.length) console.log(`     übersprungen (Modul darf state/ nicht importieren oder nicht gefunden): ${skip.join(', ')}`);
console.log(JSON.stringify(ok.map(P => ({ param: P, to: 'ST', names: ports.get(P).names }))));
console.log(`${WRITE ? 'ok   umgeschrieben' : 'ok   nur gezählt (--write schreibt)'}: ${ok.length} Ports`);
