// Sprengkammern (Backlog-Idee 7, Schritt 1): Lunte und Pulver im Zellautomaten.
// Der Zellautomat (state/sim.js, react) meldet jede Lunten- oder Pulverzelle, die Feuer oder Lava berührt, in IGN. Dieses System arbeitet sie ab:
// Lunte brennt Zelle für Zelle im festen Takt FUSET und zündet ihre Nachbarn; Wasser daneben löscht sie. Pulver explodiert als Ganzes (zusammenhängende
// Pulverzellen) mit dem Radius der kleinen Bombe. Kein Zufall, damit eine Kammer immer gleich abläuft.
// Schritt 3: Einbau der Kammerorte (Vorraum, Trennwand, leerer Rätselraum in Grundgestein), sobald der Held in die Nähe kommt.
// Schritt 4: Das Rätsel im Raum zeichnet und spielt ui/spreng.js.
import { grid } from '../state/world.js';
import { IGN, put } from '../state/sim.js';
import { setCell } from '../state/queries.js';
import { CELL, TOP, GX, GY, FIRE, FUSE, POWDER, WATER, BED, CORE, SHELL, GLUT } from '../core/world/const.js';
import { sk } from '../state/spreng.js';
import { P } from '../state/game.js';
import { rng } from '../core/rng.js';
import { SKM, skCands, skDepth, skPlan } from '../core/world/spreng.js';
import { blocked } from './rohrwand.js';
import { ST } from '../state/facade.js';

/** @typedef {Record<string, any>} Port */

/** Sekunden, die eine Lunten-Zelle brennt, bevor sie die nächste zündet. Größte Pulvermenge, die auf einmal explodiert. */
export const FUSET=.12, POWMAX=200;
/** Brennende Lunten-Zellen: Zellindex → Restzeit in Sekunden. @type {Map<number, number>} */
export const BURN=new Map();

/** Vier Nachbarn einer Zelle. @param {number} i @returns {number[]} */
function nb(i){ return [i-GX,i+GX,i-1,i+1]; }
/** Liegt Wasser neben der Zelle? @param {number} i @returns {boolean} */
function wet(i){ return nb(i).some(function(n){ return grid[n]===WATER; }); }

/** Zündet eine Zelle, wenn sie Lunte oder Pulver ist. @param {Port} SK @param {number} i */
export function igniteWith(SK,i){
  const m=grid[i];
  if(m===FUSE){ if(!BURN.has(i)&&!wet(i)) BURN.set(i,FUSET); }
  else if(m===POWDER) powderWith(SK,i);
}

/** Zusammenhängendes Pulver ab Zelle i entfernen und in seiner Mitte explodieren lassen. @param {Port} SK @param {number} i */
export function powderWith(SK,i){
  const seen=new Set([i]), todo=[i];
  let sx=0, sy=0;
  while(todo.length&&seen.size<=POWMAX){
    const c=/** @type {number} */ (todo.pop()), y=(c/GX)|0, x=c-y*GX;
    sx+=x; sy+=y; setCell(x,y,0,0);
    for(const n of nb(c)) if(grid[n]===POWDER&&!seen.has(n)){ seen.add(n); todo.push(n); }
  }
  const k=seen.size-todo.length, cx=sx/k, cy=sy/k;
  SK.blast((cx+.5)*CELL,TOP+(cy+.5)*CELL,false);
}

/** Ein Schritt: neue Zündungen abarbeiten, brennende Lunte weiterbrennen lassen. @param {Port} SK @param {number} dt */
export function sprengTickWith(SK,dt){
  while(IGN.length) igniteWith(SK,/** @type {number} */ (IGN.shift()));
  if(!BURN.size) return;
  const done=[];
  for(const [i,t] of BURN){
    if(grid[i]!==FUSE){ done.push(i); continue; }
    const r=t-dt;
    if(r>0){ BURN.set(i,r); continue; }
    done.push(i);
  }
  /* Ausgebrannte Zellen erst nach der Schleife zünden: So wandert das Feuer pro Takt genau eine Zelle weiter. */
  for(const i of done){
    if(grid[i]!==FUSE){ BURN.delete(i); continue; }
    BURN.delete(i);
    const y=(i/GX)|0, x=i-y*GX, out=wet(i);
    setCell(x,y,0,0);
    if(out){ SK.steam(x,y); continue; }
    put(x,y,FIRE);
    for(const n of nb(i)) igniteWith(SK,n);
    SK.spark((x+.5)*CELL,TOP+(y+.5)*CELL);
  }
}

/** Schalter für den Einbau der Kammerorte (seit Schritt 4 an; Tests schalten ihn ab). */
export const SKON={on:true};
let skT=0;

/** Eigener Zufallsstrom je Welt und Ort. @param {number} seed @param {number} k @returns {() => number} */
export function skRand(seed,k){ return rng(Math.imul(seed|0,0x2f6b)+k*7919+0x5b1d); }
/** Bodenzeile von Ort k an Spalte cx: Oberfläche plus Tiefe. @param {Port} SK @param {number} k @param {number} cx */
function skRow(SK,k,cx){ return Math.floor((SK.surfaceY((cx+.5)*CELL)-TOP)/CELL)+skDepth(k); }

/**
 * Wo liegt die nächste ungelöste Kammer? Für die Markierung auf der Karte (Entscheidung 20.12.). Eingebaut: an der Tür;
 * noch nicht eingebaut: der erste Kandidat ohne Höhenausgleich, den der Einbau meist auch nimmt. Alle gelöst: null.
 * @param {Port} SK @returns {{x:number,y:number,k:number}|null}
 */
export function skNextWith(SK){
  for(let k=0;k<SKM.N;k++){
    const o=sk[k];
    if(o&&(o.no||o.st)) continue;
    if(o) return {x:(o.cx+.5)*CELL,y:TOP+o.cy*CELL,k};
    const c=skCands(skRand(ST.SEED,k))[0];
    return {x:(c.cx+.5)*CELL,y:TOP+skRow(SK,k,c.cx)*CELL,k};
  }
  return null;
}
/**
 * Versucht den Einbau von Ort k. Ergebnis: der Ort, null (kein Platz, endgültig) oder 'wait' (der Held steht im Weg).
 * Nur in schon erzeugten Spalten, nie über harte Schichten, Glutstein oder Grundgestein (auch keine Rohrwand), nur wo der Held laut Nebelkarte nie war und nichts liegt.
 * @param {Port} SK Port: SEED, genF, surfaceY und alles, was blocked() aus systems/rohrwand.js braucht
 * @param {number} k
 * @returns {any}
 */
export function skBuildWith(SK,k){
  if(sk[k]) return null;
  const pc=Math.floor(P.x/CELL), pr=Math.floor((P.y-2-TOP)/CELL);
  let wait=false;
  /* Je Kandidat auch 30 und 60 Zeilen höher: In manchen Welten liegt die harte Schale genau in der Tiefe eines Ortes. */
  for(const c of skCands(skRand(ST.SEED,k))) for(const dy of [0,-30,-60]){
    const sp={cx:c.cx,cy:skRow(SK,k,c.cx)+dy,s:c.s}, pl=skPlan(sp);
    if(pl.x0<1||pl.x1>=ST.genF-8||pl.y0<1||pl.y1>=GY-4) continue;
    if(blocked(SK,{x:-1e9},pl)) continue;
    let ok=true;
    for(let j=0;j<pl.cells.length;j+=2){ const m=grid[pl.cells[j]]; if(m===BED||m===CORE||m===SHELL||m===GLUT){ ok=false; break; } }
    if(!ok) continue;
    if(pc>=pl.x0-4&&pc<=pl.x1+4&&pr>=pl.y0-4&&pr<=pl.y1+4){ wait=true; continue; }
    for(let j=0;j<pl.cells.length;j+=2){ const i=pl.cells[j], y=(i/GX)|0; setCell(i-y*GX,y,pl.cells[j+1],0); }
    sk[k]={cx:sp.cx,cy:sp.cy,s:sp.s,st:0};
    SK.scanMobile();
    return sp;
  }
  if(wait) return 'wait';
  sk[k]={no:1};
  return null;
}
/** Alle halbe Sekunde: der nächste Ort ohne Einbau, wenn der Held in seiner Nähe gräbt. @param {Port} SK @param {number} dt */
export function skTickWith(SK,dt){
  if(!SKON.on||SK.realm) return;
  skT-=dt; if(skT>0) return; skT=.5;
  for(let k=0;k<SKM.N;k++){
    if(sk[k]) continue;
    const row=skRow(SK,k,Math.floor(P.x/CELL)), py=TOP+row*CELL;
    if(Math.abs(P.y-py)<900&&P.x>(SKM.X0-200)*CELL&&P.x<(SKM.X1+200)*CELL){ skBuildWith(SK,k); return; }
  }
}

/** Liste für register(): ein Nebensystem, läuft über safe(). @param {Port} SK */
export function sprengWith(SK){
  return [
    {name:'sprengTick',tick:/** @param {any} dt */ function(dt){ sprengTickWith(SK,dt); }},
    {name:'sprengBau',tick:/** @param {any} dt */ function(dt){ skTickWith(SK,dt); }},
  ];
}
