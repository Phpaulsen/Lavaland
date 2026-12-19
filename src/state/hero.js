/* ---------- Zustand rund um den Helden (Aufräumen B, Schritt 4): Auftrag, Hinweise, Handwerkzeug, Hubschrauber-Last, nächster Fund, gezeigte Leuchtmarke ---------- */
// Unverändert aus app/wire.js bewegt. Alle Namen werden nur über Ports neu zugewiesen: app/wire.js liest und schreibt sie als ST.x,
// die Fassade ruft die Setter. Held, Spielfigur und Kamera selbst stehen in state/game.js.

/** Laufender Auftrag (systems/quests.js) @type {any} */
export let quest=null;
export let qShown='', qDoneT=0, bannerT=0;
/** Handwerkzeug (Schaufel, Spitzhacke, Bogen): Zeitgeber und Hinweis */
export let handT=0, handHint=0;
/** Was der Hubschrauber am Haken trägt */
export let heliLoad='';
/** Nächster Fund in der Nähe (systems/deep.js) und Abstand dazu @type {any} */
export let nearF=null;
export let nearD=1e9;
export let nearT=0;
/** @type {any} */
export let mkShown=null;

/** @param {any} v */ export function setQuest(v){ quest=v; }
/** @param {string} v */ export function setQShown(v){ qShown=v; }
/** @param {number} v */ export function setQDoneT(v){ qDoneT=v; }
/** @param {number} v */ export function setBannerT(v){ bannerT=v; }
/** @param {number} v */ export function setHandT(v){ handT=v; }
/** @param {number} v */ export function setHandHint(v){ handHint=v; }
/** @param {string} v */ export function setHeliLoad(v){ heliLoad=v; }
/** @param {any} v */ export function setNearF(v){ nearF=v; }
/** @param {number} v */ export function setNearD(v){ nearD=v; }
/** @param {number} v */ export function setNearT(v){ nearT=v; }
/** @param {any} v */ export function setMkShown(v){ mkShown=v; }
