// Sprengkammer-Orte der aktuellen Welt (Backlog-Idee 7, Schritt 3): je Ort k {cx, cy, s, st} (gebaut, st 0 = noch nie gelöst) oder {no: 1} (kein Platz).
// Liegt im Spielstand der Welt unter dem neuen Feld sk, zusammen mit dem Gitter, wie rw bei der Rohrwand.
/** @type {Record<string, any>} */
export let sk={};
/** @param {Record<string, any>} v */
export function setSk(v){ sk=v; }
