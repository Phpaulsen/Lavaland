/* ---------- Welt-Zustand (Aufräumen B, Schritt 5): Seed und Generierungsstand, Grenzen der alten Welthälfte, Schnittkante,
   Maschinen, Material, Zonen-Deko, Weltraum, Schatzkammern, Erkundungsnebel ---------- */
// Unverändert aus app/wire.js bewegt. Gitter, Lebewesen und Funde der Welt stehen in state/world.js, die aktuelle Welt in state/realm.js.
// Alle Namen werden nur über Ports oder das Weltobjekt neu zugewiesen: app/wire.js liest und schreibt sie als ST.x, die Fassade ruft die Setter.

/** Seed der Welt */
export let SEED=1;
/** Bis zu welcher Spalte die Welt erzeugt ist */
export let genF=0;
/** Anzahl der Länder und Ende der alten Welthälfte (Welt doppelt so breit, alte Länder bleiben gleich) */
export let OLD_N=0, OLD_END=0;
export let cutX=0;
/** @type {any[]} */ export let MATS=[];
/** Rätselmaschinen der Welt @type {any[]} */ export let MACH=[];
/** @type {any[]} */ export let ZDEC=[];
/** @type {Record<string, any>} */ export let SPACE={};
/** Schatzkammern mit Wissenstür @type {any[]} */ export let VAULTS=[];
/** Erkundungsnebel: ungespeicherte Änderung, Zeitgeber */
export let fogDirty=false, fogT=0;

/** @param {number} v */ export function setSEED(v){ SEED=v; }
/** @param {number} v */ export function setGenF(v){ genF=v; }
/** @param {number} v */ export function setOLD_N(v){ OLD_N=v; }
/** @param {number} v */ export function setOLD_END(v){ OLD_END=v; }
/** @param {number} v */ export function setCutX(v){ cutX=v; }
/** @param {any[]} v */ export function setMATS(v){ MATS=v; }
/** @param {any[]} v */ export function setMACH(v){ MACH=v; }
/** @param {any[]} v */ export function setZDEC(v){ ZDEC=v; }
/** @param {Record<string, any>} v */ export function setSPACE(v){ SPACE=v; }
/** @param {any[]} v */ export function setVAULTS(v){ VAULTS=v; }
/** @param {boolean} v */ export function setFogDirty(v){ fogDirty=v; }
/** @param {number} v */ export function setFogT(v){ fogT=v; }
