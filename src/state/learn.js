/* ---------- Lernkern-Zustand (Aufräumen B, Schritt 1): aktuelle Aufgabe, wartende Aktion, Akku-Anzeige, Faktenstand, Schulstand, Wiederholung und Abwechslung ---------- */
// Unverändert aus app/wire.js bewegt. Neu zugewiesen werden qcur, pending, battShown, battLow, warnS, FS, lastF und lastDom (nur über Ports):
// app/wire.js liest und schreibt sie als ST.x, die Fassade ruft die Setter. SCH, retry und kindHist werden nur verändert, nie neu zugewiesen:
// app/wire.js importiert sie direkt (Live-Binding).

/** @type {any} */ export let qcur=null;
/** @type {any} */ export let pending=null;
export let battShown=-1, battLow=false, warnS=0;
/** Faktenstand des Lernkerns (Fächer nach Leitner, Meistersteine), geladen von loadFacts() @type {any} */
export let FS=null;
/** Schulstand aus der Elternansicht */
export let SCH={on:false,zr:3,l:'',at:0};
/** @type {any[]} */
export const retry=[];
export let lastF='', lastDom='';
/** @type {string[]} */
export let kindHist=[];

/** @param {any} v */ export function setQcur(v){ qcur=v; }
/** @param {any} v */ export function setPending(v){ pending=v; }
/** @param {number} v */ export function setBattShown(v){ battShown=v; }
/** @param {boolean} v */ export function setBattLow(v){ battLow=v; }
/** @param {number} v */ export function setWarnS(v){ warnS=v; }
/** @param {any} v */ export function setFS(v){ FS=v; }
/** @param {string} v */ export function setLastF(v){ lastF=v; }
/** @param {string} v */ export function setLastDom(v){ lastDom=v; }
