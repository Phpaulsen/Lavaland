// Sprengkammern (Backlog-Idee 7, Schritt 1): Lunte und Pulver im Zellautomaten.
// Der Zellautomat (state/sim.js, react) meldet jede Lunten- oder Pulverzelle, die Feuer oder Lava berührt, in IGN. Dieses System arbeitet sie ab:
// Lunte brennt Zelle für Zelle im festen Takt FUSET und zündet ihre Nachbarn; Wasser daneben löscht sie. Pulver explodiert als Ganzes (zusammenhängende
// Pulverzellen) mit dem Radius der kleinen Bombe. Kein Zufall, damit eine Kammer immer gleich abläuft. Noch liegt keine Lunte in der Welt (Schritt 3).
import { grid } from '../state/world.js';
import { IGN, put } from '../state/sim.js';
import { setCell } from '../state/queries.js';
import { CELL, TOP, GX, FIRE, FUSE, POWDER, WATER } from '../core/world/const.js';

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

/** Liste für register(): ein Nebensystem, läuft über safe(). @param {Port} SK */
export function sprengWith(SK){
  return [
    {name:'sprengTick',tick:/** @param {any} dt */ function(dt){ sprengTickWith(SK,dt); }},
  ];
}
