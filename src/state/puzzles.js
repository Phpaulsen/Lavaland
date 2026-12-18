/* ---------- Rätsel-Zustand (Aufräumen B, Schritt 2): offenes Rätsel, Rätsel-Zeitgeber, Frage an der Wissenstür, Frage am Fernrohr ---------- */
// Unverändert aus app/wire.js bewegt. Alle vier werden nur über Ports neu zugewiesen: app/wire.js liest und schreibt sie als ST.x,
// die Fassade ruft die Setter.

/** Offenes Rätsel (Fenster oder Rohrwand) oder null @type {any} */
export let pzc=null;
/** @type {any[]} */
export let pzTm=[];
/** Wissenstür, deren Aufgaben gerade laufen @type {any} */
export let doorQ=null;
/** Sternwarte: aktuelle Frage am Fernrohr @type {any} */
export let SCQ=null;

/** @param {any} v */ export function setPzc(v){ pzc=v; }
/** @param {any[]} v */ export function setPzTm(v){ pzTm=v; }
/** @param {any} v */ export function setDoorQ(v){ doorQ=v; }
/** @param {any} v */ export function setSCQ(v){ SCQ=v; }
