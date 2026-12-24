// Spielstand-Test: Der Spielstand des Kindes darf nie verloren gehen.
// 1. Ein Stand, der sich nicht laden lässt, wird gerettet statt überschrieben.
// 2. Ist die Datenbank beim Start nicht lesbar, schreibt das Spiel nichts hinein; beim nächsten Start ist der alte Stand wieder da.
// 3. Ein alter Lernstand ohne Meistersteine (FS.mg) startet und bekommt sie nachgerüstet (Fund R12).
// 4. Sichern und Laden über die Datei bringt alles zurück (Welt, Held, Lernstand, Protokoll, Karte).
// Aufruf: node tests/save.mjs
import { serve } from './server.mjs';
import { launch, phone, FIREFOX } from './browser.mjs';


const srv = await serve();
const url = 'http://127.0.0.1:' + srv.address().port + '/';
const browser = await launch();
const ctx = await browser.newContext({ ...phone(), serviceWorkers: 'block', bypassCSP: true });
// Schalter für Teil 2: Bis zu dieser Uhrzeit lässt sich keine Datenbank öffnen, danach wieder (kurze Störung wie auf Android bei vollem Speicher).
await ctx.addInitScript(() => {
  const open = indexedDB.open.bind(indexedDB);
  indexedDB.open = function () { if (+sessionStorage.getItem('test-idb-kaputt-bis') > Date.now()) throw new Error('Test: Datenbank kaputt'); return open.apply(null, arguments); };
});
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message));
const ev = s => page.evaluate(s => window.__ev(s), s);
const ready = () => page.waitForFunction(() => window.__ev && window.__ev('ST.ready'), null, { timeout: 20000 });
// Liest einen Eintrag direkt aus der Datenbank, ohne das Spiel.
const raw = key => page.evaluate(k => new Promise((res, rej) => {
  const rq = indexedDB.open('lavaland', 1);
  rq.onsuccess = () => { const db = rq.result, g = db.transaction('save').objectStore('save').get(k); g.onsuccess = () => { db.close(); res(g.result === undefined ? null : { seed: g.result.seed, n: (g.result.runs || []).length, px: g.result.px }); }; g.onerror = () => rej(g.error); };
  rq.onerror = () => rej(rq.error);
}), key);
const keys = () => page.evaluate(() => new Promise(res => { const rq = indexedDB.open('lavaland', 1); rq.onsuccess = () => { const db = rq.result, g = db.transaction('save').objectStore('save').getAllKeys(); g.onsuccess = () => { db.close(); res(g.result); }; }; }));

const tests = [];
const test = (name, fn) => tests.push({ name, fn });
// Braucht das Chrome-Protokoll (CDP), das es in Firefox nicht gibt.
const testCdp = (name, fn) => tests.push({ name, fn, cdp: true });

test('Nicht ladbarer Spielstand wird gerettet, nicht überschrieben', async () => {
  await page.goto(url); await ready();
  await ev('saveGame(false)'); await page.waitForTimeout(1200);
  const good = await raw('world2');
  // Kaputt machen: Die Läufe passen nicht mehr zur Welt, restore() wirft.
  await page.evaluate(() => new Promise(res => { const rq = indexedDB.open('lavaland', 1); rq.onsuccess = () => { const db = rq.result, tx = db.transaction('save', 'readwrite'), st = tx.objectStore('save'), g = st.get('world2'); g.onsuccess = () => { const v = g.result; v.runs = v.runs.slice(0, v.runs.length - 5); st.put(v, 'world2'); }; tx.oncomplete = () => { db.close(); res(); }; }; }));
  const broken = await raw('world2');
  await page.reload(); await ready();
  await ev('saveGame(false)'); await page.waitForTimeout(1200);
  const ks = await keys();
  const rk = ks.find(k => /^rescue-world2-/.test(k));
  if (!rk) throw new Error('kein Rettungseintrag: ' + ks.join(', '));
  const r = await raw(rk);
  if (r.seed !== good.seed || r.n !== broken.n) throw new Error('Rettung enthält nicht den alten Stand');
  if (!(await ev("errLoad().some(e=>/gerettet/.test(e.m))"))) throw new Error('Rettung fehlt im Fehlerprotokoll');
  await ev('localStorage.removeItem(ERRK)');
});

test('Datenbank beim Start kurz nicht lesbar: nichts wird überschrieben', async () => {
  await page.goto(url); await ready();
  await ev('saveGame(false)'); await page.waitForTimeout(1200);
  const before = await raw('world2');
  // Kurzer Aussetzer: Der zweite Versuch klappt, der alte Stand ist sofort da.
  await page.evaluate(() => sessionStorage.setItem('test-idb-kaputt-bis', String(Date.now() + 400)));
  await page.reload(); await ready();
  if (await ev('SEED') !== before.seed || await ev('ST.diskLock')) throw new Error('Nach kurzem Aussetzer nicht der alte Stand');
  // Längerer Aussetzer: Ersatzwelt, die nach der Störung nicht gespeichert wird.
  await page.evaluate(() => sessionStorage.setItem('test-idb-kaputt-bis', String(Date.now() + 3000)));
  await page.reload(); await ready();
  await page.waitForTimeout(3200);
  await ev('saveGame(false); packStart(); for(let i=0;i<500&&packJob;i++) packStep()'); await page.waitForTimeout(800);
  await page.reload(); await ready();
  const after = await raw('world2');
  if (after.seed !== before.seed || await ev('SEED') !== before.seed) throw new Error('Alter Stand weg: Seed ' + before.seed + ' -> ' + after.seed);
  await ev('localStorage.removeItem(ERRK)');
});

// Fund R12: Die Meisterstein-Nachrüstung las MBOX vor seiner Deklaration. Ein alter Stand mit Fakten, aber ohne FS.mg, brach wire() ab.
test('Alter Lernstand ohne Meistersteine startet und bekommt sie nachgerüstet', async () => {
  await page.goto(url); await ready();
  await page.evaluate(() => localStorage.setItem('lavaland-facts', JSON.stringify({ v: 1, u: { m: 1, l: 1 }, f: { 'm:2+2': [4, 1], 'm:3+1': [5, 1], 'm:1+1': [2, 1] }, nd: 0, nn: { m: 0, l: 0 }, ft: { m: 0, l: 0 } })));
  const ms0 = await ev('hero.mat.ms|0');
  await page.reload(); await ready();
  const mg = await ev('JSON.stringify(ST.FS.mg)');
  if (mg !== JSON.stringify({ 'm:2+2': 1, 'm:3+1': 1 })) throw new Error('Nachrüstung falsch: ' + mg);
  const ms = await ev('hero.mat.ms|0');
  if (ms !== ms0 + 2) throw new Error('Meistersteine ' + ms0 + ' → ' + ms + ', erwartet +2');
  await page.evaluate(() => localStorage.removeItem('lavaland-facts'));
});

test('Sichern und Laden bringt alles zurück', async () => {
  await page.goto(url); await ready();
  await ev("OVS.forEach(o=>o.hidden=true); hero.mat.ms=2468; hero.xp=33; saveHero(); FS.f['2+3']=[4,dayNo()+3]; saveFacts(); fogSet(fogArr(),3,3); fogSave(); LOG.qOpen(); LOG.flush()");
  await page.waitForTimeout(800);
  const want = await ev("({ms:hero.mat.ms, xp:hero.xp, seed:SEED, f:FS.f['2+3'][0], fog:localStorage.getItem(fogKey())})");
  const bak = await page.evaluate(() => window.__ev('bakMake()').then(b => JSON.stringify(b)));
  // Danach alles anders: neue Welt, andere Heldenwerte, Lernstand weg.
  await ev("resetWorld(newSeed()); hero.mat.ms=1; hero.xp=0; FS.f={}; saveFacts(); saveFinds(); saveHero(); saveGame(false); fogSet(fogArr(),9,9); fogDirty=true");
  await page.waitForTimeout(1200);
  await page.evaluate(s => { window.__ev('bakIn=' + s + '; bakLoad()'); }, bak);
  await page.waitForEvent('load', { timeout: 20000 }); await ready();
  await page.waitForTimeout(500);
  const got = await ev("({ms:hero.mat.ms, xp:hero.xp, seed:SEED, f:(FS.f['2+3']||[0])[0], fog:localStorage.getItem(fogKey())})");
  for (const k in want) if (got[k] !== want[k]) throw new Error(k + ': ' + JSON.stringify(want[k]).slice(0, 40) + ' -> ' + JSON.stringify(got[k]).slice(0, 40));
  const ev0 = await page.evaluate(() => window.__ev('parGet()').then(o => o.ev.length));
  if (!(ev0 > 0)) throw new Error('Protokoll nicht zurück');
});

test('Geschlossene Protokoll-Datenbank wird neu geöffnet', async () => {
  await page.goto(url); await ready();
  // Wie auf Android: Die gemerkte Verbindung ist plötzlich zu.
  await page.evaluate(() => window.__ev('LOG.open().then(db => db.close())'));
  await ev('LOG.qOpen(); LOG.flush()'); await page.waitForTimeout(500);
  const n = await page.evaluate(() => window.__ev('parGet().then(o => o.ev.length, () => -1)'));
  if (!(n > 0)) throw new Error('Protokoll nach geschlossener Verbindung nicht lesbar: ' + n);
  await ev('localStorage.removeItem(ERRK)');
});

testCdp('Absturz wird beim nächsten Start erkannt, normales Neuladen nicht', async () => {
  await page.goto(url); await ready();
  await ev("localStorage.removeItem(ERRK); OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('sub')");
  await page.waitForTimeout(2600);
  // Normales Neuladen ist kein Absturz.
  await page.reload(); await ready(); await page.waitForTimeout(300);
  if (await ev("errLoad().some(e=>e.w==='Absturz')")) throw new Error('Neuladen als Absturz gezählt');
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('sub')");
  await page.waitForTimeout(2600);
  // Absturz: Der Tab stirbt ohne pagehide, wie wenn Android ihn wegen Speichermangel beendet.
  const p2 = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  cdp.send('Page.crash').catch(() => {});
  await page.waitForEvent('crash', { timeout: 5000 }).catch(() => {});
  p2.on('pageerror', e => errs.push(e.message));
  await p2.goto(url); await p2.waitForFunction(() => window.__ev && window.__ev('ST.ready'), null, { timeout: 20000 });
  await p2.waitForTimeout(500);
  const e2 = s => p2.evaluate(s => window.__ev(s), s);
  const m = await e2("(errLoad().find(e=>e.w==='Absturz')||{}).m");
  if (!m || !/sub/.test(m)) throw new Error('Absturz nicht im Fehlerprotokoll: ' + m);
  await e2('LOG.flush()'); await p2.waitForTimeout(500);
  const c = await p2.evaluate(() => window.__ev('parGet()').then(o => o.ev.filter(e => e.k === 'c')));
  if (c.length !== 1 || c[0].m !== 'sub') throw new Error('Absturz nicht im Protokoll: ' + JSON.stringify(c));
  await e2('localStorage.removeItem(ERRK)');
  await p2.close();
});

let failed = 0;
for (const t of tests) {
  if (t.cdp && FIREFOX) { console.log('skip ' + t.name + ' (nur Chromium)'); continue; }
  const n = errs.length;
  try {
    await t.fn();
    if (errs.length > n) throw new Error('Seitenfehler: ' + errs.slice(n).join(' | '));
    console.log('ok   ' + t.name);
  } catch (e) { failed++; console.log('FAIL ' + t.name + '\n     ' + (e.message || e)); }
}
await browser.close(); srv.close();
console.log(failed ? failed + ' von ' + tests.length + ' Tests fehlgeschlagen' : 'alle ' + tests.length + ' Spielstand-Tests ok');
process.exit(failed ? 1 : 0);
