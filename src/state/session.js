/* ---------- Sitzungs-Zustand (Aufräumen B, Schritt 3): Elternoptionen, Händigkeit, Tagesbilanz, Elternlimit, Lagerfeuer, Elternansicht, Spielstand-Umzug ---------- */
// Unverändert aus app/wire.js bewegt. Gelesen wird der gespeicherte Wert weiter in app/wire.js (localStorage gehört nicht in state/).
// OPT wird nur verändert, nie neu zugewiesen: app/wire.js importiert es direkt (Live-Binding). Die übrigen Namen werden neu zugewiesen:
// app/wire.js liest und schreibt sie als ST.x, die Fassade ruft die Setter.

/** Elternoptionen: Höhlenmonster an/aus, ruhige Darstellung */
export let OPT={mon:true,calm:false};
/** Bedienknöpfe links (Linkshänder) */
export let lefty=false;
/** Tagesbilanz (systems/day.js) @type {any} */
export let DAY=null;
export let dayT=0;
/** Elternlimit in Minuten, 0 = aus */
export let LIM=0;
/** @type {any} */
export let campT=null;
/** Elternansicht: offene Neuigkeiten, Speicherstatus, Stolperaufgaben fürs Übungsblatt, Reiter der Rechentafel @type {any} */
export let newsOpen=null;
export let parStore='';
/** @type {any[]} */
export let parStum=[];
export let tafTab='p';
/** Datei-Eingabe beim Spielstand-Umzug @type {any} */
export let bakIn=null;

/** @param {boolean} v */ export function setLefty(v){ lefty=v; }
/** @param {any} v */ export function setDAY(v){ DAY=v; }
/** @param {number} v */ export function setDayT(v){ dayT=v; }
/** @param {number} v */ export function setLIM(v){ LIM=v; }
/** @param {any} v */ export function setCampT(v){ campT=v; }
/** @param {any} v */ export function setNewsOpen(v){ newsOpen=v; }
/** @param {string} v */ export function setParStore(v){ parStore=v; }
/** @param {any[]} v */ export function setParStum(v){ parStum=v; }
/** @param {string} v */ export function setTafTab(v){ tafTab=v; }
/** @param {any} v */ export function setBakIn(v){ bakIn=v; }
