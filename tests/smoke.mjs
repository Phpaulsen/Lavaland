// Rauchtest: startet das Spiel in einem Handy-Browser und prüft die wichtigsten Abläufe.
// Aufruf: node tests/smoke.mjs   (braucht das npm-Paket playwright und einen Chromium)
// Optional: CHROMIUM=/pfad/zu/chrome
import { serve } from './server.mjs';
import { launch, phone, FIREFOX } from './browser.mjs';


const tests = [];
const test = (name, fn) => tests.push({ name, fn });
// Braucht das Chrome-Protokoll (CDP), das es in Firefox nicht gibt.
const testCdp = (name, fn) => tests.push({ name, fn, cdp: true });

test('Start ohne Fehler, Welt erzeugt', async ({ ev }) => {
  const s = await ev('({ready: ST.ready, w:GX, x:P.x, mode:P.mode})');
  if (!s.ready) throw new Error('Spiel nicht bereit');
  if (s.w < 10000) throw new Error('Welt zu klein: ' + s.w);
});

test('Lernschrift kommt aus dem Repo', async ({ page }) => {
  const ok = await page.evaluate(() => document.fonts.load('700 20px Andika').then(f => f.length > 0));
  if (!ok) throw new Error('Andika nicht geladen');
});

test('Laufen bewegt den Helden', async ({ ev, page }) => {
  await ev('OVS.forEach(o=>o.hidden=true); ST.paused=false');
  const x0 = await ev('P.x');
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(1200); await page.keyboard.up('ArrowRight');
  const x1 = await ev('P.x');
  if (Math.abs(x1 - x0) < 20) throw new Error('Held hat sich nicht bewegt: ' + x0 + ' -> ' + x1);
});

test('Lernaufgabe mit Ziffernblock richtig lösen', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; ST.energy=0; pickFact=function(){return '2+3'}; openQuiz(); for(let i=0;i<20&&lastF!=='2+3';i++) nextQ()");
  await page.waitForTimeout(400);
  if (await ev("$('quiz').hidden")) throw new Error('Aufgabe nicht geöffnet');
  await ev("padKey('5'); padSubmit()");
  await page.waitForTimeout(2500);
  const e = await ev('ST.energy');
  if (!(e > 0)) throw new Error('Akku nicht geladen: ' + e);
});

test('Wort lesen: Wort steht da, Bilder zur Wahl, Ablenker nicht über den Anlaut lösbar', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; ST.energy=0; window.__pf=pickFact; pickFact=function(){return 'lies:Tonne'}; openQuiz(); for(let i=0;i<20&&lastF!=='lies:Tonne';i++) nextQ()");
  await page.waitForTimeout(400);
  const q = await ev("({t:$('q').textContent, say:qcur.say, o:qcur.opts, pics:$('ans').querySelectorAll('.opt.pic svg path,.opt.pic svg *').length>0})");
  if (q.t.trim() !== 'Tonne') throw new Error('Wort fehlt: ' + q.t);
  if (/Tonne/.test(q.say)) throw new Error('Wort wird vorgelesen: ' + q.say);
  if (q.o.length !== 3 || q.o.indexOf('Tanne') < 0 || q.o.indexOf('Sonne') < 0) throw new Error('Ablenker: ' + q.o.join(','));
  if (!q.pics) throw new Error('Keine Bilder in den Antworten');
  await ev("[...$('ans').children].find(b=>b.dataset.v==='Tonne').click()");
  await page.waitForTimeout(1200);
  if (!(await ev('ST.energy') > 0)) throw new Error('Akku nicht geladen');
  await ev("pickFact=window.__pf; OVS.forEach(o=>o.hidden=true); ST.paused=false");
});

test('Zurück-Geste verlässt das Spiel nicht, sondern schließt nur das Fenster', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false");
  await page.mouse.click(200, 400); await page.waitForTimeout(200);
  await ev("ST.energy=MAXE; openQuiz()"); await page.waitForTimeout(300);
  // Echtes Zurück des Browsers, in beiden Browsern. Firefox überspringt Verlaufseinträge ohne Berührung; daran ist der erste Fix auf dem Handy gescheitert.
  for (let i = 0; i < 3; i++) { await page.goBack({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(400); }
  if (!(await ev('ready'))) throw new Error('Seite verlassen');
  if (!(await ev("$('quiz').hidden")) || await ev('ST.paused')) throw new Error('Aufgabe nach Zurück noch offen');
  // Weiterspielen und noch einmal zurück: Die Falle muss sich jedes Mal erneuern.
  await page.mouse.click(220, 420); await page.waitForTimeout(200);
  await ev("ST.energy=MAXE; openQuiz()"); await page.waitForTimeout(300);
  await page.goBack({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(400);
  if (!(await ev('ready'))) throw new Error('Seite verlassen');
  if (!(await ev("$('quiz').hidden")) || await ev('ST.paused')) throw new Error('Aufgabe nach Zurück noch offen');
});

test('Escape schließt die Aufgabe und gibt das Spiel frei', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; ST.energy=MAXE; openQuiz()");
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  if (!(await ev("$('quiz').hidden")) || await ev('ST.paused')) throw new Error('Aufgabe offen oder Spiel pausiert');
});

test('Zahnrad 3 s halten öffnet die Rechensperre, kurz tippen das Menü', async ({ ev, page }) => {
  // Zeigerereignisse von Hand: Playwrights Maus erzeugt in Firefox mit Touch-Emulation kein pointerdown, und touchscreen kann nur tippen.
  // Der Klick am Ende räumt den Geister-Klick-Schutz ab wie bei einem echten Tippen.
  const press = (ms) => page.evaluate((ms) => new Promise((ok) => {
    const b = document.getElementById('btn-menu'), o = { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', isPrimary: true };
    b.dispatchEvent(new PointerEvent('pointerdown', o));
    setTimeout(() => { (document.elementFromPoint(innerWidth / 2, innerHeight / 2) || document.body).dispatchEvent(new PointerEvent('pointerup', o)); b.click(); ok(); }, ms);
  }), ms);
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false");
  await press(150); await page.waitForTimeout(300);
  if (await ev("$('menu').hidden") || !(await ev("$('pgate').hidden"))) throw new Error('Kurzes Tippen öffnet nicht nur das Menü');
  await page.waitForTimeout(3000);
  if (!(await ev("$('pgate').hidden"))) throw new Error('Rechensperre nach kurzem Tippen doch noch offen');
  await ev("OVS.forEach(o=>o.hidden=true)");
  await press(3300); await page.waitForTimeout(300);
  if (await ev("$('pgate').hidden")) throw new Error('Rechensperre nach 3 s Halten nicht offen');
  if (!(await ev("$('menu').hidden"))) throw new Error('Menü bleibt unter der Rechensperre offen');
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false");
});

test('Elternansicht zeigt das Protokoll', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; parOpen()");
  await page.waitForTimeout(1500);
  if (await ev("$('par').hidden")) throw new Error('Elternansicht nicht geöffnet');
  const t = await ev("$('par-body').textContent");
  if (!/Lernanteil/.test(t)) throw new Error('Zeitauswertung fehlt in der Elternansicht');
  if (await ev("$('par').querySelectorAll('script').length")) throw new Error('Skript in der Elternansicht');
  await ev("$('par').hidden=true");
});

test('Elternansicht zählt Sandbox-Zeit je Fahrzeug', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; ST.energy=MAXE; setMode('car'); for(let i=0;i<40;i++) LOG.tick(1); LOG.flush(); setMode('walk')");
  await page.waitForTimeout(500);
  await ev('parOpen()'); await page.waitForTimeout(1500);
  const t = await ev("$('par-body').textContent");
  if (!/Sandbox: womit/.test(t) || !/Auto/.test(t)) throw new Error('Fahrzeugzeit fehlt in der Elternansicht');
  await ev("$('par').hidden=true");
});

test('Schaufel gräbt zu Fuß ohne Akku', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; ST.energy=0; setMode('walk'); P.x=1500; P.y=ground(1500); P.on=true; $('tool-cards').querySelector('[data-tool=shovel]').click()");
  const y0 = await ev('P.y');
  await ev('keys.d=true; keys.a=true'); await page.waitForTimeout(1500); await ev('keys.a=false; keys.d=false; setTool(null,true)');
  if (!(await ev('P.y') > y0 + 30)) throw new Error('nicht nach unten gegraben');
  if (!(await ev("$('quiz').hidden"))) throw new Error('Schaufel hat die Lernaufgabe verlangt');
});

// Ein Hohlraum mitten im Fels, weit weg von allem anderen, damit nur Fels um den Helden ist.
const ROCKBOX = (x, extra) => `OVS.forEach(o=>o.hidden=true); ST.paused=false; ST.energy=MAXE; hero.dr=0; OPT.mon=false; ST.tool=null; syncUI(); ${extra || ''};
  const X=${x}, Y=ground(X)+900, c0=Math.floor((X-260)/CELL), c1=Math.floor((X+260)/CELL);
  for(let r=Math.floor((Y-500-TOP)/CELL);r<=Math.floor((Y+200-TOP)/CELL);r++) for(let c=c0;c<=c1;c++) grid[r*GX+c]=ROCK;
  for(let r=Math.floor((Y-60-TOP)/CELL);r<Math.floor((Y-TOP)/CELL);r++) for(let c=Math.floor((X-30)/CELL);c<=Math.floor((X+30)/CELL);c++) grid[r*GX+c]=0;
  P.x=X; P.y=Y; P.vx=0; P.vy=0; P.on=false; P.face=1; P.da=0; 1`;
const hold = async (ev, page, k, ms) => { await ev(k.map(x => 'keys.' + x + '=true').join(';')); await page.waitForTimeout(ms); await ev('keys.l=keys.r=keys.u=keys.d=keys.a=false; OPT.mon=true'); };

test('Unter der Erde gräbt Drücken nach oben, unten und zur Seite, ohne Akku', async ({ ev, page }) => {
  for (const [k, ax, sg] of [[['u'], 1, -1], [['d'], 1, 1], [['r'], 0, 1]]) {
    await ev("setMode('walk'); " + ROCKBOX(20000, 'energy=0'));
    await page.waitForTimeout(300);
    const a = await ev('[P.x,P.y]');
    await hold(ev, page, k, 2500);
    const b = await ev('[P.x,P.y]');
    if (!((b[ax] - a[ax]) * sg > 120)) throw new Error('Drücken ' + k + ' gräbt nicht: ' + Math.round(b[ax] - a[ax]));
    if (!(await ev("$('quiz').hidden"))) throw new Error('Graben zu Fuß hat die Lernaufgabe verlangt');
  }
});

test('Tunnelbohrer bohrt senkrecht nach oben und hält sich im Schacht', async ({ ev, page }) => {
  await ev("setMode('tbm'); " + ROCKBOX(21000));
  await page.waitForTimeout(300);
  const y0 = await ev('P.y');
  await hold(ev, page, ['u'], 3500);
  const y1 = await ev('P.y');
  if (!(y0 - y1 > 120)) throw new Error('Bohrer kommt nicht nach oben: ' + Math.round(y0 - y1));
  await page.waitForTimeout(800);
  if (!(Math.abs(await ev('P.y') - y1) < 8)) throw new Error('Bohrer rutscht im Schacht zurück');
  await ev("setMode('walk')");
});

test('Glutstein hält Bohrer, Bombe, Spitzhacke und Malen stand', async ({ ev }) => {
  const r = await ev("setMode('walk'); " + ROCKBOX(22000, '') + "; const c=Math.floor(P.x/CELL), rr=Math.floor((P.y-17-TOP)/CELL), G=16; for(let r=rr-6;r<=rr+6;r++) for(let x=c-12;x<=c+12;x++) grid[r*GX+x]=G;"
    + " const cnt=()=>{ let n=0; for(let r=rr-6;r<=rr+6;r++) for(let x=c-12;x<=c+12;x++) n+=grid[r*GX+x]===G; return n; }, n0=cnt(); bore(P.x+40,P.y-17,40); disc(c,rr,5,WATER); disc(c,rr,5,LAVA); ST.tool='pick'; handDig(P.x+15,P.y-17); ST.tool=null;"
    + " const n1=cnt(); for(let r=rr-6;r<=rr+6;r++) for(let x=c-12;x<=c+12;x++) grid[r*GX+x]=0; [n0,n1]");
  if (!(r[0] > 300 && r[1] === r[0])) throw new Error('Glutstein abgebaut: ' + r[0] + ' -> ' + r[1]);
});

// Sprengkammern (Backlog-Idee 7, Schritt 1): Lunte im Fels, dahinter Pulver und eine Wand aus Sprengfels.
const SPRENG = (wetAt) => ROCKBOX(24000, '') + `; const c=Math.floor(P.x/CELL), rr=Math.floor((P.y-17-TOP)/CELL);
  for(let x=c+2;x<=c+30;x++) grid[rr*GX+x]=17;
  for(let r=rr-1;r<=rr+1;r++) for(let x=c+31;x<=c+33;x++) grid[r*GX+x]=18;
  for(let r=rr-4;r<=rr+4;r++) for(let x=c+34;x<=c+37;x++) grid[r*GX+x]=19;
  ${wetAt ? 'grid[(rr-1)*GX+c+' + wetAt + ']=WATER;' : ''}
  window.__sk={c,rr}; window.__skn=(m,x0,x1,r0,r1)=>{ let n=0; for(let r=rr+r0;r<=rr+r1;r++) for(let x=c+x0;x<=c+x1;x++) n+=grid[r*GX+x]===m; return n; };
  const crk=__skn(19,34,37,-4,4); bore((c+36.5)*CELL,TOP+(rr+.5)*CELL,12); ST.tool='pick'; handDig((c+36)*CELL,TOP+(rr+.5)*CELL); ST.tool=null;
  const after=__skn(19,34,37,-4,4); put(c+1,rr,FIRE); [crk,after]`;

test('Sprengkammer-Zellen: Lunte brennt zum Pulver, die Explosion bricht Sprengfels, Werkzeuge nicht', async ({ ev, page }) => {
  const r = await ev(SPRENG(0));
  if (!(r[0] === 36 && r[1] === 36)) throw new Error('Sprengfels hält Bohrer und Spitzhacke nicht: ' + r[0] + ' -> ' + r[1]);
  await page.waitForFunction(() => window.__ev('__skn(19,34,37,-4,4)<36'), null, { timeout: 10000 }).catch(() => {});
  const e = await ev('({fuse:__skn(17,2,30,0,0), pow:__skn(18,31,33,-1,1), crk:__skn(19,34,37,-4,4)})');
  if (e.fuse !== 0 || e.pow !== 0 || !(e.crk < 20)) throw new Error('Kette nicht durchgelaufen: ' + JSON.stringify(e));
});

test('Sprengkammer-Zellen: Wasser löscht die Lunte, die Wand bleibt stehen', async ({ ev, page }) => {
  await ev(SPRENG(15));
  await page.waitForTimeout(6000);
  const e = await ev('({fuse:__skn(17,2,30,0,0), pow:__skn(18,31,33,-1,1), crk:__skn(19,34,37,-4,4)})');
  if (!(e.fuse >= 14 && e.pow === 9 && e.crk === 36)) throw new Error('Lunte nicht gelöscht: ' + JSON.stringify(e));
  await ev('const {c,rr}=__sk; for(let r=rr-4;r<=rr+4;r++) for(let x=c+1;x<=c+37;x++) grid[r*GX+x]=ROCK; 1');
});

test('Sprengkammer-Zellen: Pulver im Sprengradius zündet mit (Kette aus Fässern)', async ({ ev, page }) => {
  await ev(ROCKBOX(24000, '') + `; const c=Math.floor(P.x/CELL), rr=Math.floor((P.y-17-TOP)/CELL);
    for(const x0 of [c+20,c+29]) for(let r=rr-1;r<=rr+1;r++) for(let x=x0;x<x0+3;x++) grid[r*GX+x]=18;
    for(let r=rr-4;r<=rr+4;r++) for(let x=c+38;x<=c+40;x++) grid[r*GX+x]=19;
    window.__sk={c,rr}; window.__skn=(m,x0,x1,r0,r1)=>{ let n=0; for(let r=rr+r0;r<=rr+r1;r++) for(let x=c+x0;x<=c+x1;x++) n+=grid[r*GX+x]===m; return n; };
    grid[rr*GX+c+19]=0; put(c+19,rr,FIRE); 1`);
  await page.waitForFunction(() => window.__ev('__skn(19,38,40,-4,4)<27'), null, { timeout: 8000 }).catch(() => {});
  const e = await ev('({pow:__skn(18,20,31,-1,1), crk:__skn(19,38,40,-4,4)})');
  if (e.pow !== 0 || !(e.crk < 27)) throw new Error('Kette aus Fässern: ' + JSON.stringify(e));
  await ev('const {c,rr}=__sk; for(let r=rr-6;r<=rr+6;r++) for(let x=c+1;x<=c+48;x++) grid[r*GX+x]=ROCK; 1');
});

test('Sprengkammer-Orte: Einbau in Grundgestein, im Spielstand gemerkt und wiederhergestellt', async ({ ev }) => {
  const r = await ev(`(function(){
    const empty = Object.keys(sk).length ? JSON.stringify(snapshot().sk)===JSON.stringify(sk) : snapshot().sk===undefined;
    const fa=fogArr(); fa.fill(0); const px=P.x, py=P.y; P.x=30000; P.y=-3500;
    let got=null, k=-1, tried=[];
    for(let j=0;j<12&&!got;j++){ const o=skBuild(j); tried.push(o===null?(sk[j]&&sk[j].no?'no':'x'):o); if(o&&o!=='wait'){ got=o; k=j; } }
    P.x=px; P.y=py;
    if(!got) return {empty, got:null, tried:JSON.stringify(tried)};
    const pl=skPlan(got); let bad=0, bed=0, open=0;
    for(let j=0;j<pl.cells.length;j+=2){ const c=grid[pl.cells[j]]; if(c!==pl.cells[j+1]) bad++; if(c===8) bed++; else open++; }
    const sv=snapshot(), saved=JSON.stringify(sv.sk[k]); deepRestore({}); const cleared=Object.keys(sk).length; deepRestore(sv);
    return {empty, got:true, k, bad, bed, open, saved, cleared, back:JSON.stringify(sk[k]), again:skBuild(k)===null&&JSON.stringify(sk[k])===saved, on:SKON.on};
  })()`);
  if (!r.empty) throw new Error('Spielstand passt nicht zu sk');
  if (!r.got) throw new Error('kein Platz für eine Sprengkammer: ' + r.tried);
  if (r.bad || !(r.bed > 400) || !(r.open > 1500)) throw new Error('Kammer falsch gebaut: ' + JSON.stringify(r));
  if (r.cleared !== 0 || r.back !== r.saved || !r.again || !/"st":0/.test(r.saved)) throw new Error('Spielstand: ' + JSON.stringify(r));
  if (!r.on) throw new Error('Einbau ist ausgeschaltet, soll seit Schritt 4 an sein');
});

test('Sprengkammer spielen: Nah-Modus, Fehlversuch kostenlos, Lösung gibt drei Riesenbomben aus dem Vorrat', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); setTool(null); hero.mg=0; bombs.length=0");
  const k = await ev(`(function(){
    for(let j=0;j<12;j++) if(sk[j]&&sk[j].cx!==undefined&&!sk[j].st) return j;
    fogArr().fill(0); const px=P.x, py=P.y; P.x=30000; P.y=-3500; let k=-1;
    for(let j=0;j<12&&k<0;j++){ const o=skBuild(j); if(o&&o!=='wait') k=j; }
    P.x=px; P.y=py; return k; })()`);
  if (k < 0) throw new Error('keine Sprengkammer gebaut');
  const home = await ev('[P.x,P.y]');
  await ev(`(function(){ const g=skGeo(${k}); P.x=(g.vx0+g.vx1)/2; P.y=g.fy-1; P.vx=0; P.vy=0; cam.x=P.x; cam.y=P.y; scanMobile(); })()`);
  for (let i = 0; i < 30 && !(await ev('skNah()')); i++) await page.waitForTimeout(100);
  if (!(await ev('skNah()&&skc.k===' + k + '&&ST.pzc===skc'))) throw new Error('Nah-Modus startet nicht in Kammer ' + k + ': ' + await ev('[P.x,P.y,P.on,P.mode]'));
  /* Feld j durch Tippen auf ch bringen ('' = leer); Tippen kurz neben die Mitte, wie ein Kinderfinger. */
  const set = (j, ch) => ev(`(function(){ const Pk=skc.P, g=skGeo(skc.k,Pk), p=Pk.slots[${j}];
    for(let n=0;n<6&&skc.lay[${j}]!=='${ch}';n++) skTap(g.ox+(p%Pk.w+.7)*SKT, g.oy+((p/Pk.w|0)+.3)*SKT); return skc.lay[${j}]; })()`);
  const fire = () => ev(`(function(){ const Pk=skc.P, g=skGeo(skc.k,Pk), p=skc.ign[0]; return skTap(g.ox+(p%Pk.w+.5)*SKT, g.oy+((p/Pk.w|0)+.5)*SKT); })()`);
  const plan = await ev(`(function(){ const K=KAMMERN[${k}], n=parseKammer(K).slots.length;
    /* eine Belegung, die nicht gewinnt: jedes Teil der Reihe nach auf ein anderes Feld */
    let bad=null; const rec=(cur)=>{ if(bad) return; if(cur.length===K.parts.length){ const S=skSim(K,cur); while(!S.done) S.step(); if(skLeft(S.t)) bad=cur.slice(); return; } for(let d=1;d<=n;d++) if(cur.indexOf(d)<0) rec(cur.concat(d)); };
    rec([]); return {parts:K.parts, sol:K.sol.split('').map(Number), bad, n}; })()`);
  if (!plan.bad) throw new Error('keine falsche Belegung gefunden');
  await fire();
  if (await ev("skc.phase") !== 'lay') throw new Error('zündet ohne alle Teile');
  for (const [j, d] of plan.bad.entries()) if (await set(d - 1, plan.parts[j]) !== plan.parts[j]) throw new Error('Teil lässt sich nicht legen');
  await fire();
  if (await ev("skc.phase") !== 'run') throw new Error('Zünden startet die Kette nicht');
  for (let i = 0; i < 80 && await ev("skc&&skc.phase==='run'"); i++) await page.waitForTimeout(100);
  if (await ev("skc.phase") !== 'fail' || await ev('skc.fails') !== 1) throw new Error('Fehlversuch nicht erkannt: ' + await ev('skc.phase'));
  for (let i = 0; i < 40 && await ev("skc.phase==='fail'"); i++) await page.waitForTimeout(100);
  if (await ev("skc.phase") !== 'lay' || await ev('hero.mg') !== 0) throw new Error('nach Fehlversuch nicht zurück');
  if (await ev("skc.lay.filter(x=>x).length") !== plan.parts.length) throw new Error('Teile nach Fehlversuch weg');
  for (let d = 0; d < plan.n; d++) await set(d, '');
  for (const [j, d] of plan.sol.entries()) if (await set(d - 1, plan.parts[j]) !== plan.parts[j]) throw new Error('Lösung lässt sich nicht legen');
  await fire();
  for (let i = 0; i < 80 && await ev("skc&&skc.phase==='run'"); i++) await page.waitForTimeout(100);
  if (!(await ev('sk[' + k + '].st===1')) || await ev('hero.mg') !== 3) throw new Error('Lösung ohne Lohn: ' + await ev('JSON.stringify([sk[' + k + '],hero.mg,skc&&skc.phase])'));
  if (!(await ev("snapshot().sk[" + k + "].st===1"))) throw new Error('gelöst nicht im Spielstand');
  const want = [...new Set(plan.parts.replace(/[^P-]/g, ''))].sort().join('');
  if ((await ev("(hero.spr||'').split('').sort().join('')")) !== want) throw new Error('Sprengkasten-Teile nicht frei: ' + await ev('hero.spr') + ' statt ' + want);
  for (let i = 0; i < 40 && await ev('skNah()'); i++) await page.waitForTimeout(100);
  if (await ev('skNah()')) throw new Error('Nah-Modus endet nach dem Lösen nicht');
  await page.waitForTimeout(1300);
  if (await ev('skNah()')) throw new Error('gelöste Kammer startet sofort wieder');
  await ev('ST.energy=MAXE; bombs.length=0; dropBomb(P.x+200,P.y-300,true)');
  if (await ev('hero.mg') !== 2 || await ev('ST.energy') !== await ev('MAXE') || !(await ev('bombs.length===1&&bombs[0].big'))) throw new Error('Riesenbombe nicht aus dem Vorrat');
  if (await ev("$('mega-n').textContent") !== '2') throw new Error('Vorrat nicht im HUD');
  await ev(`bombs.length=0; hero.mg=0; delete hero.spr; hudLoot(); P.x=${home[0]}; P.y=${home[1]}; P.vx=0; P.vy=0`);
  await page.waitForTimeout(600);
});

test('Rohrwand: Grotte wird eingebaut, im Spielstand gemerkt und wiederhergestellt', async ({ ev }) => {
  const r = await ev(`(function(){
    const empty = Object.keys(rw).length ? JSON.stringify(snapshot().rw)===JSON.stringify(rw) : snapshot().rw===undefined;
    grow(WORLD_W-100); for(const m of MACH) if(m.sf) m.y=surfaceY(m.x);
    const fa=fogArr(); fa.fill(0); const px=P.x, py=P.y; P.x=30000; P.y=-3500;
    let got=null, m=null;
    for(const q of MACH) if(q.t==='rohre'&&q.y===q.y&&q.y>-3000){ const o=rwBuild(q); if(o&&o!=='wait'){ got=o; m=q; break; } }
    P.x=px; P.y=py;
    if(!got) return {empty, got:null};
    const sp={mc:got.mc,fr:got.fr,s:got.s,dp:got.dp}, pl=rwPlan(sp,rwRand(SEED,m.id,sp));
    let glut=0, bed=0, n=0; for(let k=0;k<pl.cells.length;k+=2){ const c=grid[pl.cells[k]]; n++; if(c===16) glut++; if(c===8) bed++; }
    const sv=snapshot(), again=rwBuild(m);
    const saved=JSON.stringify(sv.rw[m.id]); deepRestore({}); const cleared=Object.keys(rw).length; deepRestore(sv);
    return {empty, got:!!got, glut, want:pl.plug.length+pl.door.length, bed, n, saved, cleared, back:JSON.stringify(rw[m.id]), again:JSON.stringify(rw[m.id])===saved&&again===null};
  })()`);
  if (!r.empty) throw new Error('Spielstand passt nicht zu rw');
  if (!r.got) throw new Error('keine Rohr-Maschine mit Platz gefunden');
  if (r.glut !== r.want) throw new Error('Glutstein ' + r.glut + ' statt ' + r.want);
  if (!(r.bed > 1000)) throw new Error('Rahmen fehlt: ' + r.bed + ' von ' + r.n);
  if (r.cleared !== 0 || r.back !== r.saved || !/"st":0/.test(r.saved)) throw new Error('Spielstand: ' + JSON.stringify(r));
});

// Ort für die Rohrwand-Tests: zuerst ein schon gebauter, noch nie gelöster (z. B. aus dem Test davor), sonst ein neuer.
// Wie viele Rohr-Maschinen Platz haben, hängt von der zufälligen Welt ab (manchmal nur zwei); jeder Test einen eigenen Ort ließe die Tests sonst je nach Welt scheitern.
const RWSITE = `(function(){ const ok=q=>q.t==='rohre'&&q.y===q.y&&q.y>-3000;
  for(const q of MACH) if(ok(q)&&rw[q.id]&&rw[q.id].mc!==undefined&&rw[q.id].st===0) return q;
  for(const q of MACH) if(ok(q)&&!rw[q.id]){ const o=rwBuild(q); if(o&&o!=='wait') return q; }
  return null; })()`;

test('Rohrwand: Nah-Modus zoomt, Tippen dreht ein Rohr, kein Fenster, Weggehen beendet ihn', async ({ ev, page }) => {
  const m = await ev(`(function(){ OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); OPT.mon=false; ST.tool=null;
    grow(WORLD_W-100); for(const q of MACH) if(q.sf) q.y=surfaceY(q.x); fogArr().fill(0); P.x=30000; P.y=-3500;
    const q=${RWSITE}; if(!q) return ''; window.__rwm=q; P.x=q.x; P.y=q.y-2; P.vx=P.vy=0; P.on=false; return q.id; })()`);
  if (!m) throw new Error('keine Rohr-Maschine mit Platz gefunden');
  await page.waitForFunction(() => window.__ev('rwNah()&&S/S0>1.8'), null, { timeout: 6000 }).catch(() => {});
  const a = await ev(`JSON.stringify({nah:rwNah(), wall:!!(pzc&&pzc.wall), z:S/S0, pzc:!!pzc, ui:uiOpen(), mode:P.mode, on:P.on, dx:P.x-window.__rwm.x|0, dy:P.y-window.__rwm.y|0, m:window.__rwm.id, rw:JSON.stringify(rw[window.__rwm.id])})`);
  const A = JSON.parse(a);
  if (!A.nah || !A.wall || !(A.z > 1.8)) throw new Error('Nah-Modus nicht aktiv: ' + a);
  const q = JSON.parse(await ev(`(function(){ const m=window.__rwm, st=pzc.st, s=rw[m.id].s, lx0=-st.w*11, top=m.y-46-st.h*22; let p=0; while(st.t[p]===3||st.lk[p]) p++; const x=p%st.w, y=(p-x)/st.w, wx=m.x+s*(lx0+(x+.5)*22), wy=top+(y+.5)*22; return JSON.stringify({p, r:st.r[p], sx:(wx-cam.x)*S+W/2, sy:(wy-cam.y)*S+H/2}); })()`));
  await page.mouse.click(q.sx, q.sy); await page.waitForTimeout(200);
  const r = await ev(`JSON.stringify({r:pzc.st.r[${q.p}], ptr:pointers.size})`);
  if (JSON.parse(r).r !== (q.r + 1) % 4 || JSON.parse(r).ptr !== 0) throw new Error('Tippen hat nicht gedreht oder gemalt: ' + r);
  await ev('pzOpen(window.__rwm)');
  if (!(await ev("$('pz').hidden"))) throw new Error('Rohr-Maschine mit Grotte öffnet das Fenster');
  // Weg von der Wand, und nichts darf den Helden zurückbringen, sonst startet der Nah-Modus neu (CI 19.12.). Gefunden in Zufallswelten:
  // eine Wespe an der Zielstelle sticht und schubst ihn zurück (Welt 597183); eine Bananenschale lässt ihn in Blickrichtung zur Wand rutschen (Welt 548802).
  // Darum eine Stelle ohne Tier und ohne Fundsache (Schalen liegen auch als feste Sachen in ST.PICKS) im Umkreis von 250 px, Blick weg von der Wand, kein Rutschen.
  await ev(`(function(){ const x0=P.x;
    const near=a=>a.some(o=>Math.abs(o.x-(x0+d))<250); let d=200;
    for(const k of [200,300,400,500,600,-300,-400,-500,-600]){ d=k; if(!near(ST.CRE)&&!near(ST.DROPS)&&!near(ST.PICKS)) break; }
    P.x=x0+d; P.y=ground(P.x)-10; P.vx=P.vy=0; P.face=Math.sign(d); FX.slip=0; })()`);
  await page.waitForTimeout(1500);
  const b = await ev(`JSON.stringify({nah:rwNah(), pzc:!!pzc, z:S/S0, px:P.x|0, py:P.y|0, mx:window.__rwm.x|0, my:window.__rwm.y|0})`);
  await ev('OPT.mon=true');
  if (JSON.parse(b).nah || JSON.parse(b).pzc || !(JSON.parse(b).z < 1.05)) throw new Error('Nah-Modus endet nicht: ' + b);
});

// Löst die laufende Rohrwand mit einem echten Tipp: alle Rohre richtig bis auf eins, das dann gedreht wird.
const RWSOLVE = `(function(){ const c=pzc, st=c.st, a=c.a, lx0=-st.w*11, top=a.y-46-st.h*22; let p=-1;
  for(let i=0;i<st.t.length;i++) if(st.sr[i]>=0&&!st.lk[i]&&st.t[i]!==3){ st.r[i]=st.sr[i]; if(p<0) p=i; }
  st.r[p]=(st.sr[p]+3)%4; const x=p%st.w, y=(p-x)/st.w, wx=a.x+a.s*(lx0+(x+.5)*22), wy=top+(y+.5)*22;
  return JSON.stringify({sx:(wx-cam.x)*S+W/2, sy:(wy-cam.y)*S+H/2}); })()`;

test('Rohrwand: Lösen öffnet Sperre und Grotte, die zweite Wand die Nebenkammer', async ({ ev, page }) => {
  const id = await ev(`(function(){ OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); OPT.mon=false; ST.tool=null;
    grow(WORLD_W-100); for(const q of MACH) if(q.sf) q.y=surfaceY(q.x); fogArr().fill(0); P.x=30000; P.y=-3500;
    const q=${RWSITE}; if(!q) return ''; window.__rwm=q; P.x=q.x; P.y=q.y-2; P.vx=P.vy=0; return q.id; })()`);
  if (!id) throw new Error('keine Rohr-Maschine mit Platz gefunden');
  const state = () => ev(`(function(){ const m=window.__rwm, o=rw[m.id], sp={mc:o.mc,fr:o.fr,s:o.s,dp:o.dp}, pl=rwPlan(sp,rwRand(SEED,m.id,sp)), keep=new Set(pl.keep);
    let bed=0, bedFree=0; for(let k=0;k<pl.cells.length;k+=2){ const i=pl.cells[k]; if(grid[i]===8){ bed++; if(!keep.has(i)) bedFree++; } }
    return JSON.stringify({st:o.st, plug:pl.plug.filter(i=>grid[i]===16).length, door:pl.door.filter(i=>grid[i]===16).length, bed, bedFree,
      finds:ST.hidden.filter(h=>h.rw===m.id).length, got:!!ST.pzGot[m.id], nah:rwNah(), k:pzc&&pzc.a?pzc.a.k:-1, lv:pzc?pzc.lv:-1}); })()`).then(JSON.parse);
  await page.waitForFunction(() => window.__ev('rwNah()'), null, { timeout: 6000 }).catch(() => {});
  if (!(await ev('rwNah()'))) throw new Error('Nah-Modus startet nicht: ' + await ev(`JSON.stringify({pzc:!!pzc, ui:uiOpen(), mode:P.mode, on:P.on, dx:P.x-window.__rwm.x|0, dy:P.y-window.__rwm.y|0})`));
  await page.waitForTimeout(1500); // Kamera fährt heran
  let q = JSON.parse(await ev(RWSOLVE));
  await page.mouse.click(q.sx, q.sy); await page.waitForTimeout(300);
  const A = await state();
  if (A.st !== 1 || A.plug !== 0 || A.bedFree !== 0 || !(A.bed > 0) || A.finds !== 2 || !A.got) throw new Error('Sperre nicht offen: ' + JSON.stringify(A));
  const lv = await ev('Math.min(9,(hero.pz.rohre|0)+(window.__rwm.zb|0)+2)');
  await ev('(function(){ const d=rwDoorAt(window.__rwm); P.x=d.x; P.y=d.y-2; P.vx=P.vy=0; ST.talkLock=0; })()');
  // Erst kommt das Lob, dann der Satz zur Grotte; danach startet die zweite Wand.
  await page.waitForFunction(() => window.__ev('rwNah()&&pzc.a.k===1'), null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const B = await state();
  if (!B.nah || B.k !== 1 || B.lv !== lv) throw new Error('Zweite Wand startet nicht mit Stufe +2: ' + JSON.stringify(B) + ' lv ' + lv);
  q = JSON.parse(await ev(RWSOLVE));
  await page.mouse.click(q.sx, q.sy); await page.waitForTimeout(300);
  const C = await state();
  if (C.st !== 2 || C.door !== 0 || C.bed !== 0 || C.finds !== 3) throw new Error('Nebenkammer nicht offen: ' + JSON.stringify(C));
  const sv = await ev(`(function(){ const s=snapshot(); return JSON.stringify({st:s.rw[window.__rwm.id].st, h:s.hidden.filter(h=>h.rw===window.__rwm.id).length}); })()`);
  if (sv !== '{"st":2,"h":3}') throw new Error('Spielstand: ' + sv);
  await page.waitForTimeout(1800);
  await ev('teleport(1500); OPT.mon=true');
});

test('Harte Schicht hält auch beim Graben nach oben ohne Bohrer', async ({ ev, page }) => {
  await ev("setMode('walk'); " + ROCKBOX(22000, '') + "; const c=Math.floor(P.x/CELL), rr=Math.floor((P.y-100-TOP)/CELL); for(let r=rr-3;r<=rr;r++) for(let x=c-10;x<=c+10;x++) grid[r*GX+x]=SHELL; 1");
  await page.waitForTimeout(300);
  const y0 = await ev('P.y');
  await hold(ev, page, ['u'], 2000);
  if (!(y0 - await ev('P.y') < 90)) throw new Error('Held gräbt durch die harte Schicht');
});

test('Sternschnuppe landet und lässt sich aufheben', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); P.x=1500; P.y=ground(1500); P.on=true; METS=[]; MROCKS=[]; nightOn=true; nightA=1; METS.push({x:P.x-300,y:P.y-400,vx:0,vy:0,t:.05,land:true,tr:[]})");
  await page.waitForTimeout(400);
  if (await ev('MROCKS.length') !== 1) throw new Error('kein Sternstein gelandet');
  await ev('P.x=MROCKS[0].x; P.y=ground(P.x); P.vy=0'); await page.waitForTimeout(400);
  if (await ev('MROCKS.length')) throw new Error('Sternstein nicht aufgehoben');
  await ev('nightOn=false; nightA=0; metNext=time+999');
});

test('Schiffswrack: Truhe gibt einmal einen Schatz', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); teleport(WRECKS[0].x+400)");
  await page.waitForTimeout(800);
  await ev("$('banner-in').innerHTML=''");
  // Jedes Banner seit hier mitschreiben: In Firefox im CI überschrieb ein goldenes Ei im selben Bild das Banner der Truhe (9.11., #149, #147).
  // Darum die eingefügten Knoten jeder Änderung prüfen, nicht den Inhalt zur Zeit des Rückrufs.
  await page.evaluate(() => { const el = document.getElementById('banner-in'); window.__wreck = false; window.__wreckObs = new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if ((n.textContent || '').includes('🏴')) window.__wreck = true; }); window.__wreckObs.observe(el, { childList: true, subtree: true, characterData: true }); });
  await ev('OVS.forEach(o=>o.hidden=true); ST.paused=false; P.x=WRECKS[0].x; P.y=ground(P.x)-10; P.vy=0');
  // Warten, bis ein Tick die Truhe gesehen hat und das Banner kam: In Firefox im CI lief in 150 ms manchmal keiner (9.11., #135).
  await page.waitForFunction(() => window.__wreck && window.__ev('orbGot[WRECKS[0].k]'), null, { timeout: 3000 }).catch(() => {});
  const got = await ev("({orb:!!orbGot[WRECKS[0].k], banner:$('banner-in').innerHTML, x:P.x|0, wx:WRECKS[0].x|0, n:WRECKS.length})");
  got.seen = await page.evaluate(() => { window.__wreckObs.disconnect(); return window.__wreck; });
  if (!got.seen || !got.orb) throw new Error('kein Schatz ' + JSON.stringify(got));
  await ev("$('banner-in').innerHTML=''");
  await page.evaluate(() => { window.__wreck = false; window.__wreckObs.observe(document.getElementById('banner-in'), { childList: true, subtree: true, characterData: true }); });
  await ev('P.x=WRECKS[0].x+2; P.y=ground(P.x)-10'); await page.waitForTimeout(400);
  if (await page.evaluate(() => { window.__wreckObs.disconnect(); return window.__wreck; })) throw new Error('Schatz doppelt');
  await ev('teleport(1500)'); await page.waitForTimeout(500);
});

test('Fernrohr: Sterne zählen', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); for(const k in FX) FX[k]=0; P.x=SCOPEX+10; P.y=surfaceY(P.x); P.on=true; P.vy=0");
  await page.waitForTimeout(300);
  if (await ev('actIcon()') !== 'scope') throw new Error('Fernrohr-Knopf fehlt: ' + await ev('actIcon()'));
  await ev('doAction()'); await page.waitForTimeout(300);
  if (await ev("$('scope').hidden")) throw new Error('Fernrohr nicht geöffnet');
  await ev("$('banner-in').innerHTML=''");
  await ev("$('scope-b').querySelector('[data-sc=\"'+SCQ.n+'\"]').click()");
  if (!(await ev("$('banner-in').innerHTML")).includes('🔭')) throw new Error('richtige Zahl ohne Belohnung');
  await ev("$('scope').hidden=true");
});

test('Glühwürmchen fangen', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); JAR=[]; FLIES=[{hx:P.x,hy:P.y-20,x:P.x,y:P.y-20,ph:0,t:0}]; nightOn=true; nightA=1");
  await page.waitForTimeout(300);
  if (await ev('JAR.length') !== 1) throw new Error('Glühwürmchen nicht gefangen');
  await ev('nightOn=false; nightA=0; JAR=[]; FLIES=[]');
});

test('Kristallharfe von klein nach groß', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); for(const k in FX) FX[k]=0; teleport(HARPS[0].x0-80)");
  await page.waitForTimeout(800);
  for (let i = 0; i < 5; i++) { await ev('OVS.forEach(o=>o.hidden=true); P.x=HARPS[0].x0+' + i + '*34; P.y=ground(P.x); P.vy=0'); await page.waitForTimeout(150); }
  if (!(await ev('orbGot[HARPS[0].k]'))) throw new Error('Tonleiter nicht erkannt');
  await ev('teleport(1500)'); await page.waitForTimeout(500);
});

test('Vulkanausbruch wirft Lavabrocken', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); METS=[]; MROCKS=[]; P.x=2380; P.y=surfaceY(P.x); P.vy=0; eruT=0");
  await page.waitForTimeout(2400);
  if (!(await ev('MROCKS.length') >= 1)) throw new Error('kein Lavabrocken gelandet');
  await ev('MROCKS=[]; METS=[]; teleport(1500)'); await page.waitForTimeout(500);
});

test('Fundsachen, Sprungpilz, goldenes Ei und Banane wirken', async ({ ev }) => {
  const r = await ev(`(function(){
    OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); P.zip=null;
    const o={}, eg0=hero.eggs|0;
    FX.hot=0; const q={ty:'chili',x:P.x,y:P.y-14,t:0}; ST.PICKS.push(q); pickTick(0); o.chili=FX.hot; ST.PICKS.splice(ST.PICKS.indexOf(q),1); FX.hot=0;
    FX.tiny=0; const pd={x:P.x,y:P.y,w:20,pow:600}; ST.PADS.push(pd); P.vy=100; padsTick(); o.pad=P.vy; ST.PADS.splice(ST.PADS.indexOf(pd),1);
    const e={b:99999,x:P.x,y:P.y-16}; ST.EGGS.push(e); secretsTick(); o.egg=!!ST.eggGot[99999]&&hero.eggs===eg0+1; ST.EGGS.splice(ST.EGGS.indexOf(e),1); delete ST.eggGot[99999]; hero.eggs=eg0;
    throws.push({e:'🍌',x:P.x,y:P.y-20,vx:0,vy:0}); P.vy=0; pickTick(0); o.bonk=throws.length===0&&P.vy===-200;
    return o; })()`);
  if (r.chili !== 6) throw new Error('Chili wirkt nicht: ' + r.chili);
  if (r.pad !== -600) throw new Error('Sprungpilz wirkt nicht: ' + r.pad);
  if (!r.egg) throw new Error('goldenes Ei nicht gezählt');
  if (!r.bonk) throw new Error('Banane trifft nicht');
});

test('Fund, Planetenkern, Leuchtmarke und Erkundungsnebel wirken', async ({ ev }) => {
  const r = await ev(`(function(){
    OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); P.zip=null;
    const o={}, tick=n=>SIDE.find(s=>s.name===n).tick(0), x0=P.x, y0=P.y, pk0=hero.mat.pk|0;
    const h={id:'testfund',e:'🦴',name:'den Testfund',zone:'sky',x:P.x,y:P.y-18,hint:false,tree:-1,got:false}; ST.hidden.push(h);
    tick('findsTick'); o.find=h.got&&ST.found.testfund===1; ST.hidden.splice(ST.hidden.indexOf(h),1); delete ST.found.testfund;
    const m={id:'testpk',k:'pk',x:P.x,y:P.y-16}; MATS.push(m);
    tick('deepTick'); o.pk=ST.matGot.testpk===1&&(hero.mat.pk|0)===pk0+1; MATS.splice(MATS.indexOf(m),1); delete ST.matGot.testpk; hero.mat.pk=pk0;
    mkShown=null; tick('mkTick'); o.mkTop=$('mark').hidden;
    P.y=ground(P.x)+200; P.on=true; mkShown=null; tick('mkTick'); o.mkDeep=!$('mark').hidden;
    const n0=marks().length; mkTap(); o.mkSet=marks().length===n0+1; mkTap(); o.mkGet=marks().length===n0; mkSave();
    const a=fogArr(), tx=Math.floor(P.x/CELL/FGT), ty=fRow(P.y), i=ty*FGW+tx; a[i>>3]&=~(1<<(i&7));
    fogT=0; tick('fogTick'); o.fog=fogHas(a,tx,ty);
    P.x=x0; P.y=y0; P.vy=0; mkShown=null; OVS.forEach(o=>o.hidden=true);
    return o; })()`);
  for (const k of ['find', 'pk', 'mkTop', 'mkDeep', 'mkSet', 'mkGet', 'fog']) if (!r[k]) throw new Error('wirkt nicht: ' + k + ' ' + JSON.stringify(r));
});

test('Elternansicht: Monster aus, ruhige Darstellung an', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; parOpen()"); await page.waitForTimeout(1500);
  await ev("$('par-body').querySelector('[data-opt=mon0]').click()"); await page.waitForTimeout(800);
  await ev("$('par-body').querySelector('[data-opt=calm1]').click()"); await page.waitForTimeout(800);
  if (await ev('OPT.mon') || !(await ev('OPT.calm && reduced && document.body.classList.contains("calm")'))) throw new Error('Optionen nicht übernommen');
  await ev("$('par').hidden=true; MONS.push({x:P.x,y:P.y,lv:0,face:1,hp:1,hit:0,sq:0,vx:0,vy:0,t:0}); ST.paused=false"); await page.waitForTimeout(300);
  if (await ev('MONS.length')) throw new Error('Monster trotz aus');
  await ev("OPT.mon=true; OPT.calm=false; reduced=reducedSys; document.body.classList.remove('calm'); optSave()");
});

test('Tastenkürzel: F öffnet Fahrzeuge, X steigt aus', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk')");
  await page.keyboard.press('f'); await page.waitForTimeout(200);
  if (await ev("$('garage').hidden")) throw new Error('F öffnet die Garage nicht');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  await ev("ST.energy=MAXE; setMode('car')"); await page.keyboard.press('x'); await page.waitForTimeout(200);
  if (await ev('P.mode') !== 'walk') throw new Error('X steigt nicht aus');
});

test('Absturzschutz: kaputtes Nebensystem friert das Spiel nicht ein', async ({ ev, page, errs }) => {
  const names = await ev("SIDE.map(s=>s.name).join(' ')");
  if (names !== 'arrowsTick monTick geyTick metTick wreckTick flyTick harpTick worldTick deepTick winterTick findsTick questTick autosave drain fogTick mkTick rohrTick rohrWand sprengTick sprengBau sprengNah') throw new Error('SIDE: ' + names);
  const n = errs.length;
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); for(const k in FX) FX[k]=0; teleport(1200); window.__keep=SIDE.slice(); SIDE.push({name:'testKaputt',tick:function(){ throw new Error('Test: absichtlich kaputt'); }})");
  const x0 = await ev('P.x');
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(1000); await page.keyboard.up('ArrowRight');
  const moved = Math.abs(await ev('P.x') - x0);
  const logged = await ev("errLoad().some(e=>/testKaputt \\(abgeschaltet\\)/.test(e.w))");
  await ev('SIDE.length=0; window.__keep.forEach(f=>SIDE.push(f)); localStorage.removeItem(ERRK)');
  errs.length = n;
  if (moved < 20) throw new Error('Spiel steht nach Fehler still');
  if (!logged) throw new Error('Fehler nicht im Protokoll');
});

test('Teilchen-Grenze hält, Ausrufe kommen trotzdem', async ({ ev }) => {
  const r = await ev("(function(){ for(let i=0;i<3000;i++) spawn(6,P.x,P.y,0,-100,2,3,'#fff'); shout(P.x,P.y-50,'TEST'); return {n:parts.length,max:pmax(),last:parts[parts.length-1].c}; })()");
  if (r.n > r.max) throw new Error('zu viele Teilchen: ' + r.n);
  if (r.last !== 'TEST') throw new Error('Ausruf verdrängt');
});

test('Reise zum Mond und zurück', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; ST.energy=MAXE; travel('moon')");
  await page.waitForTimeout(3500);
  if (await ev('realm') !== 'moon') throw new Error('Nicht auf dem Mond: ' + await ev('realm'));
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; travel('')");
  await page.waitForTimeout(3500);
  if (await ev('realm') !== '') throw new Error('Nicht zurück auf der Erde');
});

test('Vorlesen nimmt die Aufnahmen, fehlende Sätze die Browserstimme', async ({ ev, page }) => {
  await page.waitForFunction(() => window.__ev('VCLIP!==null'), null, { timeout: 5000 });
  const r = await ev(`(function(){ ST.talkLock=0; localStorage.removeItem('lavaland-vmiss');
    const u=speak('Hallo! Wie viel ist 3 plus 4?'), ids=speakSplit('Hallo! Wie viel ist 3 plus 4?').map(s=>VCLIP[s]);
    speak('Diesen Satz gibt es nicht als Aufnahme.');
    return {clip:!!u&&!('text' in u), ids:ids, miss:localStorage.getItem('lavaland-vmiss')};
  })()`);
  if (!r.clip || r.ids.length !== 2 || !r.ids.every(Boolean)) throw new Error('Keine Aufnahme benutzt: ' + JSON.stringify(r));
  if (!/Diesen Satz/.test(r.miss || '')) throw new Error('Fehlender Satz nicht gemerkt');
  const ok = await page.evaluate(id => window.__ev(`clipGet('${id}').then(u=>!!u)`), r.ids[1]);
  if (!ok) throw new Error('Aufnahme nicht ladbar');
  if (await ev("synthText('Hier fehlt die 8. 21 und 100 – 🐻')") !== 'Hier fehlt die acht. einundzwanzig und einhundert,') throw new Error('Zahlwörter falsch: ' + await ev("synthText('Hier fehlt die 8. 21 und 100 – 🐻')"));
});

test('Rätsel statt Aufgabe: Abbrechen mit Ladung erledigt den Auftrag, ohne Ladung nicht', async ({ ev }) => {
  const r = await ev(`(function(){
    OVS.forEach(o=>o.hidden=true); ST.paused=false; pzClose(); let n=0;
    ST.energy=0; openQuiz(function(){ n++; }); $('quiz-pz').click(); ST.energy=SEG; pzClose();
    const a=n, p1=pending;
    ST.energy=0; openQuiz(function(){ n++; }); $('quiz-pz').click(); pzClose();
    const b=n, p2=pending; ST.energy=SEG; closeQuiz();
    return {a, b, p1, p2, c:n};
  })()`);
  if (r.a !== 1) throw new Error('Auftrag nach Rätselabbruch mit Ladung nicht ausgeführt');
  if (r.p1 || r.p2 || r.c !== 1) throw new Error('Auftrag bleibt liegen und kommt später aus dem Nichts');
});

test('Waage hält sich an den Schulstand', async ({ ev }) => {
  const max = await ev(`(function(){
    const o=Object.assign({},SCH); SCH.on=true; let m=[0,0,0,0];
    for(let zr=0;zr<4;zr++){ SCH.zr=zr; for(let lv=0;lv<10;lv++) for(let i=0;i<30;i++){ const st=mkWaage(lv); const t=st.L.reduce((s,v)=>s+(v<0?st.box:v),0); m[zr]=Math.max(m[zr],t); } }
    Object.assign(SCH,o); return m;
  })()`);
  if (max[0] > 5 || max[1] > 10 || max[2] > 20 || max[3] > 20) throw new Error('Zahlen zu groß je Zahlenraum: ' + max.join(', '));
});

test('Bombe kostet 15 Akku, alter Vorrat zuerst', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); hero.tnt=1; ST.energy=MAXE; setTool('tnt')");
  await page.waitForTimeout(300);
  if (await ev('ST.energy') !== await ev('MAXE')) throw new Error('Bombenwerkzeug zieht Akku ohne Bombe');
  await ev('dropBomb(P.x+200,P.y-300)');
  if (await ev('hero.tnt') !== 0 || await ev('ST.energy') !== await ev('MAXE')) throw new Error('alte Bombe nicht zuerst verbraucht');
  await ev('dropBomb(P.x+200,P.y-300)');
  if (await ev('MAXE-ST.energy') !== 15) throw new Error('Bombe kostet ' + await ev('MAXE-ST.energy'));
  await ev('setTool(null); ST.energy=MAXE'); await page.waitForTimeout(2200);
});

test('Riesenbombe kostet 375 Akku, sprengt größer, nur mit genug Akku', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); hero.tnt=1; hero.mg=0; ST.energy=MAXE; setTool('mega')");
  await page.waitForTimeout(300);
  if (await ev('ST.energy') !== await ev('MAXE')) throw new Error('Riesenbombe zieht Akku ohne Bombe');
  await ev('dropBomb(P.x+200,P.y-300,true)');
  if (await ev('hero.tnt') !== 1) throw new Error('Riesenbombe verbraucht alten Vorrat');
  if (await ev('MAXE-ST.energy') !== 375) throw new Error('Riesenbombe kostet ' + await ev('MAXE-ST.energy'));
  if (!(await ev('bombs[bombs.length-1].big'))) throw new Error('Bombe nicht als Riesenbombe markiert');
  await ev('ST.energy=374; bombs.length=0; dropBomb(P.x+200,P.y-300,true)');
  if (await ev('bombs.length') !== 0 || await ev('ST.energy') !== 374) throw new Error('Riesenbombe ohne genug Akku gelegt');
  const n = await ev(`(()=>{ const x=3000, y=ground(3000)+400; let a=0, b=0;
    const fill=()=>{ for(let r=Math.floor((y-170-TOP)/CELL);r<=Math.floor((y+170-TOP)/CELL);r++) for(let c=Math.floor((x-170)/CELL);c<=Math.floor((x+170)/CELL);c++) grid[r*GX+c]=EARTH; };
    const cnt=()=>{ let c=0; for(let dy=-160;dy<=160;dy+=CELL) for(let dx=-160;dx<=160;dx+=CELL){ const t=cellAt(x+dx,y+dy); if(t) c++; } return c; };
    fill(); a=cnt(); blast(x,y,false); b=cnt(); const s=a-b; fill(); a=cnt(); blast(x,y,true); b=cnt(); return [s,a-b]; })()`);
  if (!(n[1] > n[0] * 2)) throw new Error('Riesenbombe nicht größer: ' + n.join(' / '));
  await ev('setTool(null); hero.tnt=0; ST.energy=MAXE'); await page.waitForTimeout(500);
});

test('Sprengkasten: Bomben, Fass und Lunte in einer Karte, Fass und Lunte erst nach einer Kammer', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); setTool(null); delete hero.spr; hudLoot()");
  const r0 = await ev("[$('tool-cards').contains($('tool-boom')), !$('tool-cards').contains($('tool-tnt')), $('boom-cards').contains($('tool-mega')), $('tool-fuse').hidden, $('tool-powder').hidden].join()");
  if (r0 !== 'true,true,true,true,true') throw new Error('Sprengkasten falsch aufgebaut: ' + r0);
  await ev("$('tool-boom').click()");
  if (await ev("$('boom').hidden")) throw new Error('Sprengkasten öffnet nicht');
  await ev("hero.spr='-P'; hudLoot(); $('tool-powder').click()");
  if (await ev("$('tool-fuse').hidden||$('tool-powder').hidden")) throw new Error('Fass und Lunte nicht frei');
  if (await ev("ST.tool") !== 'powder' || !(await ev("$('boom').hidden"))) throw new Error('Fass nicht gewählt: ' + await ev('ST.tool'));
  const r = await ev(`(()=>{ const x=3000, y=ground(3000)-200, cx=Math.floor(x/CELL), cy=Math.floor((y-TOP)/CELL);
    for(let r=cy-12;r<=cy+12;r++) for(let c=cx-40;c<=cx+40;c++) grid[r*GX+c]=0;
    ST.energy=MAXE; dropBarrel(x,y); let pw=0; for(let r=cy-2;r<=cy+2;r++) for(let c=cx-2;c<=cx+2;c++) if(grid[r*GX+c]===POWDER) pw++;
    const e1=MAXE-ST.energy; for(let r=cy-2;r<=cy+2;r++) for(let c=cx-2;c<=cx+2;c++) grid[r*GX+c]=0;
    ST.tool='fuse'; ST.energy=MAXE; for(let k=0;k<30;k++) paintAtWith(PT,x+k*CELL,y);
    let fu=0; for(let c=cx;c<cx+30;c++) if(grid[cy*GX+c]===FUSE) fu++;
    return {pw, e1, fu, e2:MAXE-ST.energy, x, y}; })()`);
  if (r.pw !== 9 || r.e1 !== 15) throw new Error('Fass falsch: ' + JSON.stringify(r));
  if (r.fu !== 30 || !(r.e2 > 0 && r.e2 < 1)) throw new Error('Lunte falsch: ' + JSON.stringify(r));
  await ev(`BURN.clear(); IGN.length=0; blast(${r.x}-40,${r.y},false)`);
  await page.waitForTimeout(400);
  if (!(await ev('BURN.size>0'))) throw new Error('Bombe zündet die Lunte nicht');
  await page.waitForTimeout(4500);
  if (await ev(`(()=>{ const cy=Math.floor((${r.y}-TOP)/CELL), cx=Math.floor(${r.x}/CELL); let n=0; for(let c=cx;c<cx+30;c++) if(grid[cy*GX+c]===FUSE) n++; return n; })()`)) throw new Error('Lunte brennt nicht ab');
  await ev("setTool(null); delete hero.spr; hudLoot(); ST.energy=MAXE; OVS.forEach(o=>o.hidden=true)");
});

test('Megabombe: frei nach Kammer 12, gebaut aus 2 Meistersteinen, nur aus dem Vorrat, sprengt am größten', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); setTool(null); delete hero.spr; delete hero.ub; hudLoot()");
  if (!(await ev("$('tool-ultra').hidden"))) throw new Error('Megabombe vor Kammer 12 sichtbar');
  const u = await ev(`(function(){ const old=sk[11]; sk[11]={cx:0,cy:0,s:1,st:1};
    skWinWith(SQ,{k:11,kam:KAMMERN[11],T:{id:'spreng'},m:{quiz:false},lv:11,fails:0,hint:0});
    if(old) sk[11]=old; else delete sk[11]; return hero.spr; })()`);
  if (!/M/.test(u || '')) throw new Error('Kammer 12 schaltet die Megabombe nicht frei: ' + u);
  if (await ev("$('tool-ultra').hidden")) throw new Error('Megabombe nach Kammer 12 nicht im Sprengkasten');
  await ev("hero.mat.ms=3; openLab(); $('lab-rcp').querySelector('[data-ub=\"mk\"]').click()");
  if (await ev('hero.mat.ms') !== 1 || await ev('hero.ub') !== 1) throw new Error('Werkstatt baut falsch: ' + await ev('[hero.mat.ms,hero.ub]'));
  await ev("$('lab-rcp').querySelector('[data-ub=\"mk\"]').click()");
  if (await ev('hero.mat.ms') !== 1 || await ev('hero.ub') !== 1) throw new Error('baut ohne genug Meistersteine');
  await ev("OVS.forEach(o=>o.hidden=true); ST.energy=MAXE; bombs.length=0; dropBomb(P.x+200,P.y-300,2)");
  if (await ev('hero.ub') !== 0 || await ev('ST.energy') !== await ev('MAXE') || !(await ev('bombs.length===1&&bombs[0].big===2'))) throw new Error('Megabombe nicht aus dem Vorrat');
  await ev('bombs.length=0; dropBomb(P.x+200,P.y-300,2)');
  if (await ev('bombs.length') !== 0 || await ev('ST.energy') !== await ev('MAXE')) throw new Error('Megabombe ohne Vorrat gelegt');
  const n = await ev(`(()=>{ const x=3000, y=ground(3000)+500, R=320;
    const fill=()=>{ for(let r=Math.floor((y-R-TOP)/CELL);r<=Math.floor((y+R-TOP)/CELL);r++) for(let c=Math.floor((x-R)/CELL);c<=Math.floor((x+R)/CELL);c++) grid[r*GX+c]=EARTH; };
    const cnt=()=>{ let c=0; for(let dy=-R+10;dy<=R-10;dy+=CELL) for(let dx=-R+10;dx<=R-10;dx+=CELL){ if(cellAt(x+dx,y+dy)) c++; } return c; };
    fill(); let a=cnt(); blast(x,y,true); const s=a-cnt(); fill(); a=cnt(); blast(x,y,2); return [s,a-cnt()]; })()`);
  if (!(n[1] > n[0] * 3)) throw new Error('Megabombe nicht größer: ' + n.join(' / '));
  await ev("delete hero.spr; delete hero.ub; hero.mat.ms=0; hudLoot(); ST.energy=MAXE; parts.length=0"); await page.waitForTimeout(800);
});

test('Karte zeigt die nächste ungelöste Sprengkammer, auch im Dunkel', async ({ ev }) => {
  const r = await ev(`(function(){ const old=Object.assign({},sk); for(const k in sk) delete sk[k];
    const a=skNext(); sk[0]={cx:a?Math.floor(a.x/CELL):0,cy:300,s:1,st:1}; sk[1]={no:1}; const b=skNext();
    renderFog(); const h=+$('map-c').style.height.replace('px',''), sy=b?fRow(b.y):0;
    for(const k in sk) delete sk[k]; Object.assign(sk,old);
    return a&&b&&{a:a.k,ay:Math.round((a.y-ground(a.x))/CELL),b:b.k,fits:h>=sy*4}; })()`);
  if (!r || r.a !== 0 || r.b !== 2) throw new Error('falsche Kammer markiert: ' + JSON.stringify(r));
  if (!(r.ay > 60)) throw new Error('Markierung nicht in der Tiefe: ' + JSON.stringify(r));
  if (!r.fits) throw new Error('Karte reicht nicht bis zur Markierung: ' + JSON.stringify(r));
});

test('Schutz wird in der Werkstatt gebaut', async ({ ev }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); hero.up.heat=0; hero.mat.zr=9; P.x=WSX; P.y=ground(WSX); P.on=true");
  await ev("openLab(); $('lab-rcp').querySelector('[data-mk=\"hs\"]').click()");
  if (await ev('hero.up.heat') !== 1 || await ev('hero.mat.zr') !== 7) throw new Error('Schutz nicht gebaut: ' + await ev('hero.up.heat') + ', ' + await ev('hero.mat.zr'));
  await ev('OVS.forEach(o=>o.hidden=true); hero.up.heat=0');
});

test('Werkstatt braucht nur Zahnräder und Meistersteine, Eisen bleibt liegen', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; setMode('walk'); hero.dr=0; hero.mat.zr=3; hero.mat.ms=0; hero.mat.fe=0");
  if (!(await ev("canBuild('dr')"))) throw new Error('Bohrer 1 nicht für 3 Zahnräder baubar');
  await ev("hero.dr=1; hero.mat.zr=99");
  if (await ev("canBuild('dr')")) throw new Error('Bohrer 2 ohne Meistersteine baubar');
  await ev("hero.mat.ms=2");
  if (!(await ev("canBuild('dr')"))) throw new Error('Bohrer 2 mit 6 Zahnrädern und 2 Meistersteinen nicht baubar');
  const m = await ev("(function(){ const m=MATS.find(function(q){ return q.k==='fe'&&!q.off; }); if(!m) return null; P.x=m.x; P.y=m.y+16; P.vy=0; return m.id; })()");
  if (m === null) throw new Error('kein Eisen in der Welt (Weltliste soll gleich bleiben)');
  await page.waitForTimeout(1300);
  if (await ev('hero.mat.fe') || await ev('ST.matGot[' + m + ']')) throw new Error('Eisen wurde eingesammelt');
  await ev("hero.dr=0; hero.mat.zr=0; hero.mat.ms=0; teleport(1500)"); await page.waitForTimeout(500);
});

test('Zonen schenken Feuerwerk, goldene Ski und Drachen', async ({ ev }) => {
  const own = await ev('JSON.stringify(hero.own)'), zn = await ev('hero.zn');
  await ev("hero.own={}; hero.zn=0; zoneGifts(false)");
  if (await ev('!!(hero.own.fw||hero.own.goldski||hero.own.dragon)')) throw new Error('Geschenk ohne Zone');
  await ev("hero.zn=1; zoneGifts(false)");
  if (!(await ev('hero.own.fw')) || await ev('!!hero.own.goldski')) throw new Error('Zone 1: nur Feuerwerk erwartet');
  await ev("hero.zn=4; zoneGifts(false)");
  if (!(await ev('hero.own.goldski')) || await ev('!!hero.own.dragon')) throw new Error('Zone 4: goldene Ski ohne Drachen erwartet');
  await ev("hero.zn=5; zoneGifts(false)");
  if (!(await ev('hero.own.dragon')) || await ev("$('mode-dragon').classList.contains('gone')")) throw new Error('Zone 5: Drache fehlt');
  if (await ev("!!document.getElementById('btn-story')")) throw new Error('Geschichte-Knopf noch da');
  if (await ev("!!document.getElementById('tasks')||!!document.getElementById('panel')")) throw new Error('Bau-Aufgaben noch da');
  if (await ev("!!document.getElementById('mis')||typeof misTick!=='undefined'")) throw new Error('Missionsbrett noch da');
  await ev('hero.own=' + own + '; hero.zn=' + zn + '; syncOwn()');
});

test('Auftrag nach der Einführung zeigt auf die nächste Zone oder ins All', async ({ ev }) => {
  const keep = await ev('JSON.stringify({q:hero.quest,qn:hero.qn,zn:hero.zn,dr:hero.dr,rk:hero.rk,h:hero.up.heat,zr:hero.mat.zr|0,ms:hero.mat.ms|0,mk:hero.mk,fin:hero.fin})');
  const q = (s) => ev("(function(){ " + s + "; const q=newQuest(); return q.type+(q.z?':'+q.z:'')+(q.k?':'+q.k:'')+(q.g?':'+q.g:''); })()");
  const base = "hero.qn=QSCRIPT.length+1; hero.zn=0; hero.dr=0; hero.rk=0; hero.up.heat=0; hero.mat.zr=0; hero.mat.ms=0; hero.mk={}; hero.fin=0";
  let r;
  if ((r = await q(base)) !== 'zone:1') throw new Error('gerade Nummer: Zone 1 erwartet, kam ' + r);
  if ((r = await q(base + '; hero.qn++')) !== 'orb:moon') throw new Error('ungerade Nummer: Mond erwartet, kam ' + r);
  if ((r = await q(base + '; hero.zn=2')) !== 'pz:dr') throw new Error('ohne Bohrer: Rätsel für den Bohrer erwartet, kam ' + r);
  if ((r = await q(base + '; hero.zn=2; hero.mat.zr=3')) !== 'make:dr') throw new Error('Bohrer baubar: Werkstatt erwartet, kam ' + r);
  if ((r = await q(base + '; hero.zn=4; hero.dr=1; hero.mat.zr=9')) !== 'orb:moon') throw new Error('Bohrer 2 wartet auf Meistersteine: Mond erwartet, kam ' + r);
  if (/^(zone|orb|make|core)/.test(r = await q(base + '; hero.zn=4; hero.dr=1; hero.mat.zr=9; hero.rk=1; hero.mk.o=3'))) throw new Error('beide warten auf Meistersteine: Zufall erwartet, kam ' + r);
  if ((r = await q(base + '; hero.zn=6; hero.dr=3; hero.up.heat=3; hero.rk=3; hero.mk.o=31')) !== 'core') throw new Error('am Ende Erdkern erwartet, kam ' + r);
  if (/^(zone|orb|make|core)/.test(r = await q(base + '; hero.zn=6; hero.dr=3; hero.up.heat=3; hero.rk=3; hero.mk.o=31; hero.fin=3'))) throw new Error('alles erreicht: Zufall erwartet, kam ' + r);
  await ev(base + "; hero.quest={type:'zone',z:1,goal:1,p:0}; showQuest(false); hero.zn=1; questTick(0)");
  if (!(await ev('quest.done'))) throw new Error('Zonen-Auftrag nicht erledigt');
  const k = JSON.parse(keep);
  await ev('hero.qn=' + k.qn + '; hero.zn=' + k.zn + '; hero.dr=' + k.dr + '; hero.rk=' + k.rk + '; hero.up.heat=' + k.h + '; hero.mat.zr=' + k.zr + '; hero.mat.ms=' + k.ms + '; hero.mk=' + JSON.stringify(k.mk) + '; hero.fin=' + k.fin + '; hero.quest=' + JSON.stringify(k.q) + '; qDoneT=0; if(hero.quest) showQuest(false)');
});

test('Altes Gold wird einmal zu Zahnrädern', async ({ ev }) => {
  await ev('OVS.forEach(o=>o.hidden=true); ST.paused=false; hero.mat.zr=0; ST.gold=120; ST.gems=11; goldSwap()');
  if (await ev('hero.mat.zr') !== 5 || await ev('ST.gold') || await ev('ST.gems')) throw new Error('Tausch falsch: ' + await ev('hero.mat.zr'));
  await ev('goldSwap()');
  if (await ev('hero.mat.zr') !== 5) throw new Error('Tausch doppelt');
});

test('Spielstand übersteht Neuladen', async ({ ev, page }) => {
  await ev('OVS.forEach(o=>o.hidden=true); ST.paused=false; hero.mat.ms=4321; saveHero(); saveGame(false)');
  await page.waitForTimeout(1500);
  await page.reload(); await page.waitForFunction(() => window.__ev && window.__ev('ST.ready'), null, { timeout: 20000 });
  const g = await ev('hero.mat.ms');
  if (g !== 4321) throw new Error('Edelsteine der Rechentafel nach Neuladen: ' + g);
});

// Echte Wischgeste per Touch (CDP), damit das globale Wisch-Verbot mitgeprüft wird.
async function swipeUp(page, x, y) {
  const cdp = await page.context().newCDPSession(page);
  x = Math.round(x); y = Math.round(y);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 15 }] }); await page.waitForTimeout(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

testCdp('Elternansicht lässt sich bis unten wischen', async ({ ev, page }) => {
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; parOpen()");
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => { const b = document.querySelector('.pars').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height * 0.7 }; });
  await swipeUp(page, r.x, r.y);
  await page.waitForTimeout(300);
  const top = await ev("document.querySelector('.pars').scrollTop");
  await ev("$('par').hidden=true");
  if (!(top > 50)) throw new Error('Elternansicht scrollt nicht: ' + top);
});

testCdp('Zu hohe Fenster im Querformat lassen sich wischen, die Welt nicht', async ({ ev, page }) => {
  const vp = page.viewportSize();
  await page.setViewportSize({ width: 640, height: 360 });
  try {
    await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; openLab()");
    await page.waitForTimeout(400);
    const m = await ev("({sh:$('lab').scrollHeight, ch:$('lab').clientHeight, top:$('lab').firstElementChild.getBoundingClientRect().top})");
    if (m.top < 0) throw new Error('Werkstatt beginnt oberhalb des Bildschirms: ' + m.top);
    if (!(m.sh > m.ch)) throw new Error('Werkstatt passt doch, Test prüft nichts');
    await swipeUp(page, 320, 250);
    await page.waitForTimeout(300);
    if (!(await ev("$('lab').scrollTop") > 0)) throw new Error('Werkstatt scrollt nicht');
    await ev("OVS.forEach(o=>o.hidden=true)");
    const blocked = await page.evaluate(() => { const t = document.getElementById('c'); const e = new TouchEvent('touchmove', { cancelable: true, bubbles: true, touches: [] }); t.dispatchEvent(e); return e.defaultPrevented; });
    if (!blocked) throw new Error('Wischen auf der Spielwelt ist nicht gesperrt');
  } finally { await page.setViewportSize(vp); await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false"); }
});

test('Dreimal am Tag falsch: Fakt ruht bis morgen', async ({ ev }) => {
  const r = await ev(`(function(){
    var bak=JSON.stringify(FS), k='rhy:Tanne', n=0, seen=0;
    for(var i=0;i<3;i++) factDone({f:k},'miss');
    for(var j=0;j<300;j++){ var f=pickFact(); lastF=f; if(f===k) seen++; }
    var due=FS.f[k][1]-dayNo();
    FS=JSON.parse(bak); retry.length=0; saveFacts();
    return [seen,due];
  })()`);
  if (r[0]) throw new Error('Geparkter Fakt kam noch ' + r[0] + '× dran');
  if (r[1] !== 1) throw new Error('Geparkter Fakt nicht morgen fällig: ' + r[1]);
});

test('Nichts fällig: Neues statt immer derselben paar Fakten (Protokoll 18.12.)', async ({ ev }) => {
  const r = await ev(`(function(){
    var bak=JSON.stringify(FS), lf=lastF, seen={}, n=0;
    FS={v:1,u:{m:0,l:0},f:{},nd:0,nn:{m:0,l:0},ft:{m:0,l:0}}; retry.length=0;
    for(var i=0;i<150;i++){ var k=pickFact0(); lastF=k; factDone({f:k},'ok',false); if(i>=90){ if(!seen[k]) n++; seen[k]=1; } }
    var u=[FS.u.m,FS.u.l];
    FS=JSON.parse(bak); lastF=lf; retry.length=0; saveFacts();
    return [n,u];
  })()`);
  if (r[0] < 40) throw new Error('Nur ' + r[0] + ' verschiedene Fakten in 60 Aufgaben');
  if (!(r[1][0] > 0 && r[1][1] > 0)) throw new Error('Keine Stufe aufgestiegen: ' + r[1]);
});

test('Rätsel aus der Welt bleibt nach dem Antippen offen (kein Geister-Klick)', async ({ ev, page }) => {
  // Die Kamera schaut tiefer, damit die Maschine oben im Bild über dem Rätselblatt steht. Dort trifft der Klick nach dem Loslassen den Hintergrund, der das Fenster schließt.
  await ev("OVS.forEach(o=>o.hidden=true); ST.paused=false; setTool(null,true); setMode('walk'); var m=MACH.find(m=>m.y===m.y); P.x=m.x+20; P.y=m.y; P.vx=P.vy=0; window.__m=m; window.__po=0; if(!window.__pzO){ window.__pzO=pzOpen; pzOpen=function(x){ __po++; return __pzO(x); }; } window.__pan=setInterval(function(){ pan.y=380; },10)");
  try {
    await page.waitForTimeout(1500);
    const pt = await ev(`(function(){
      __pzO(__m); var r=$('pz-sheet').getBoundingClientRect(); pzClose();
      for(var dy=6;dy>=-72;dy-=6){ var x=W/2+(__m.x-cam.x)*S, y=H/2+(__m.y+dy-cam.y)*S; if(y<r.top-8&&document.elementFromPoint(x,y)===$('c')) return [x,y]; }
      return null; })()`);
    if (!pt) throw new Error('Kein freier Punkt der Maschine über dem Rätselblatt');
    await page.waitForTimeout(300);
    const n = await ev('__po');
    await page.touchscreen.tap(pt[0], pt[1]);
    await page.waitForTimeout(500);
    if (await ev('__po') === n) throw new Error('Antippen hat die Maschine nicht getroffen');
    if (await ev("$('pz').hidden")) throw new Error('Rätsel nach dem Antippen sofort wieder zu ' + await ev('JSON.stringify(window.__dbg)'));
  } finally { await ev("clearInterval(__pan); pzClose(); pzOpen=__pzO; OVS.forEach(o=>o.hidden=true); ST.paused=false"); }
});

const srv = await serve();
const url = 'http://127.0.0.1:' + srv.address().port + '/';
const browser = await launch();
const ctx = await browser.newContext({ ...phone(), serviceWorkers: 'block', bypassCSP: true });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message));
// Firefox ab 157 meldet beim Neuladen aus dem Browser selbst (ohne Fundstelle im Spiel) "Navigated away from page"; das ist kein Spielfehler.
page.on('console', m => { const l = m.location(); if (m.type() === 'error' && !/Failed to load resource|fonts\.g/.test(m.text()) && !(!(l && l.url) && /InvalidStateError: Navigated away from page/.test(m.text()))) { errs.push(m.text() + (l && l.url ? ' @ ' + l.url.replace(/^.*\//, '') + ':' + l.lineNumber + ':' + l.columnNumber : ' @ ?')); } });
const ev = s => page.evaluate(s => window.__ev(s), s);
await page.goto(url);
await page.waitForFunction(() => window.__ev && window.__ev('ST.ready'), null, { timeout: 20000 });

// Zum Schluss: Fehler, die das Spiel selbst abgefangen hat, stehen nur im Fehlerprotokoll. Auch die zählen.
test('Fehlerprotokoll ist leer', async ({ ev }) => {
  const e = await ev("errLoad().map(e=>e.m+' ('+e.w+')')");
  if (e.length) throw new Error(e.join(' | '));
});

let failed = 0;
await ev('localStorage.removeItem(ERRK)');
for (const t of tests) {
  if (t.cdp && FIREFOX) { console.log('skip ' + t.name + ' (nur Chromium)'); continue; }
  const n = errs.length;
  try {
    await t.fn({ ev, page, errs });
    if (errs.length > n) throw new Error('Seitenfehler: ' + errs.slice(n).join(' | '));
    console.log('ok   ' + t.name);
  } catch (e) {
    failed++;
    console.log('FAIL ' + t.name + '\n     ' + (e.message || e));
  }
}
await browser.close(); srv.close();
console.log(failed ? failed + ' von ' + tests.length + ' Tests fehlgeschlagen' : 'alle ' + tests.length + ' Tests ok');
process.exit(failed ? 1 : 0);
