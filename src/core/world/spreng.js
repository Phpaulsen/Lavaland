// Sprengkammern (Backlog-Idee 7, Schritt 2): die 12 Kammern als Zeichenketten und ein Löser auf Kachelebene.
// Eine Kachel sind 3×3 Zellen der Welt. Der Löser rechnet die Kette ohne Zufall und ohne Zellautomat nach: Feuer wandert pro Schritt eine Kachel
// durch Lunte und Holz, Pulver und Riesenbombe sprengen alles Feste im Radius (Pulver im Radius zündet mit), Flüssiges fällt nach unten,
// Lava und Wasser werden zu Fels. Er prüft, ob eine Belegung der Felder die Zielwand (Sprengfels) ganz wegsprengt.
// Wo der echte Zellautomat davon abweicht (Wasser fließt zur Seite, Eis schmilzt langsam), sind die Kammern so gebaut, dass es nicht zählt:
// Flüssiges liegt in Becken oder fällt durch einspurige Schächte. Der Abgleich mit dem echten Zellautomaten kommt mit dem Einbau (Schritt 3).

/** Kachelarten. */
export const T={E:0,WALL:1,ROCK:2,ZUND:3,FUSE:4,POW:5,CRACK:6,WATER:7,ICE:8,LAVA:9,WOOD:10,RIESE:11};
/** Zeichen in den Karten. Ziffern 1–9 sind freie Felder, auf die das Kind Teile legt. @type {Record<string, number>} */
export const CH={'.':T.E,'#':T.WALL,'R':T.ROCK,'z':T.ZUND,'-':T.FUSE,'P':T.POW,'X':T.CRACK,'W':T.WATER,'I':T.ICE,'L':T.LAVA,'H':T.WOOD,'B':T.RIESE};
/** Sprengradius in Kacheln: Pulver wie die kleine Bombe (58 px), Riesenbombe 2,5-fach. Eine Kachel = 3 Zellen à 6 px. */
export const RPOW=58/18, RRIESE=58*2.5/18;
/** Schritte, die eine Kachel brennt: Lunte einen, Holz drei. */
/** @type {Record<number, number>} */
const BURNT={[T.FUSE]:1,[T.WOOD]:3};

/**
 * @typedef {{id: string, map: string[], parts: string, sol: string}} Kammer
 * map: Zeilen gleicher Länge, Rand aus #. parts: Teile, die das Kind bekommt (Zeichen aus CH). sol: vorgesehene Lösung, je Teil die Feldziffer.
 */
/** @type {Kammer[]} */
export const KAMMERN=[
  /* 1 Lunte trägt Feuer: Lücke zwischen Zünder und Fass schließen. */
  {id:'k1',parts:'-',sol:'1',map:[
    '############',
    '#..........#',
    '#......2...#',
    '#.z-1--PXX.#',
    '#RRRRRRRRRR#',
    '############']},
  /* 2 Fass sprengt Wand: Das Fass muss nah an die Zielwand. */
  {id:'k2',parts:'P',sol:'3',map:[
    '############',
    '#...2......#',
    '#..........#',
    '#.z----3XX.#',
    '#R1RRRRRRRR#',
    '############']},
  /* 3 Weg wählen: Nur der obere Weg führt zum Fass. */
  {id:'k3',parts:'--',sol:'14',map:[
    '############',
    '#.1-4-PXX..#',
    '#.-........#',
    '#z-........#',
    '#.-........#',
    '#.2-3-R....#',
    '############']},
  /* 4 Wasser löscht: Über der Pfütze geht die Lunte aus, also obenherum. */
  {id:'k4',parts:'-',sol:'2',map:[
    '############',
    '#..-2-..3..#',
    '#..-.-.....#',
    '#z--1--PX..#',
    '#RRRWRRRRRR#',
    '############']},
  /* 5 Holzbrücke: Zwei Teile schließen die Lücke über der Grube. */
  {id:'k5',parts:'H-',sol:'12',map:[
    '############',
    '#..........#',
    '#z-12-PX...#',
    '#RR.3RRRRRR#',
    '#RR..RRRRRR#',
    '############']},
  /* 6 Kette aus Fässern: Abstand so, dass ein Fass das nächste trifft. */
  {id:'k6',parts:'PP',sol:'24',map:[
    '################',
    '#..............#',
    '#....1...4.....#',
    '#z-P..2.3..5X..#',
    '#RRRRRRRRRRRRRR#',
    '################']},
  /* 7 Riesenbombe: Nur sie reicht durch die dicke Wand. */
  {id:'k7',parts:'B',sol:'3',map:[
    '################',
    '#..1...........#',
    '#...2..........#',
    '#z---------3RRX#',
    '#RRRRRRRRRRRRRX#',
    '################']},
  /* 8 Lava fällt: Das Fass sprengt den Boden des Lavabeckens, die Lava zündet die Lunte darunter. */
  {id:'k8',parts:'P',sol:'2',map:[
    '##############',
    '#.LLL2...1...#',
    '#.RRR........#',
    '#..........3.#',
    '#............#',
    '#..------PX..#',
    '#RRRRRRRRRRRR#',
    '##############']},
  /* 9 Zwei Wände: Die Lunte teilt sich, an jedes Ende gehört ein Fass. */
  {id:'k9',parts:'PP',sol:'14',map:[
    '##############',
    '#.---1X......#',
    '#.-......2...#',
    '#z-....3.....#',
    '#.-......5...#',
    '#.---4X......#',
    '##############']},
  /* 10 Nicht zu früh: Ein Fass direkt an der Lunte sprengt sie weg, bevor das Feuer am Ende ist. */
  {id:'k10',parts:'PP',sol:'45',map:[
    '###############',
    '#.............#',
    '#..1.2.3......#',
    '#z---------45X#',
    '#RRRRRRRRRRRRR#',
    '###############']},
  /* 11 Weg und Kette: erst den richtigen Ast wählen, dann zwei Fässer hintereinander. */
  {id:'k11',parts:'-PP',sol:'125',map:[
    '################',
    '#.1-P..2..5..X.#',
    '#.-............#',
    '#z-.....4......#',
    '#.-............#',
    '#.3-R....6.....#',
    '################']},
  /* 12 Große Kette: Die Lunte teilt sich. Oben zwei Fässer hintereinander, unten Holz über die Lücke: eine Zündung räumt beide Wände. */
  {id:'k12',parts:'HPP',sol:'125',map:[
    '################',
    '#.------2..5..X#',
    '#.-............#',
    '#z-....3...4...#',
    '#.-............#',
    '#.--1------PX..#',
    '#RRRRRRRRRRRRRR#',
    '################']},
];

/**
 * Karte einlesen. @param {Kammer} k
 * @returns {{w: number, h: number, t: Uint8Array, slots: number[]}} slots[d-1] = Kachelindex des Feldes d
 */
export function parseKammer(k){
  const h=k.map.length, w=k.map[0].length, t=new Uint8Array(w*h), slots=[];
  for(let y=0;y<h;y++){
    if(k.map[y].length!==w) throw new Error(k.id+': Zeile '+y+' hat falsche Länge');
    for(let x=0;x<w;x++){
      const c=k.map[y][x], i=y*w+x;
      if(c>='1'&&c<='9'){ slots[+c-1]=i; t[i]=T.E; }
      else if(c in CH) t[i]=CH[c];
      else throw new Error(k.id+': unbekanntes Zeichen '+c);
    }
  }
  for(let d=0;d<slots.length;d++) if(slots[d]===undefined) throw new Error(k.id+': Feld '+(d+1)+' fehlt');
  return {w,h,t,slots};
}

/**
 * Kette ablaufen lassen. place[j] = Feldziffer (1…) für Teil j aus k.parts.
 * @param {Kammer} k @param {number[]} place
 * @returns {{ok: boolean, steps: number, booms: number, t: Uint8Array}}
 */
export function runKammer(k,place){
  const P=parseKammer(k), w=P.w, h=P.h, t=P.t;
  place.forEach(function(d,j){ t[P.slots[d-1]]=CH[k.parts[j]]; });
  /** @type {Map<number, number>} */
  const burn=new Map();
  const nb=/** @param {number} i */ function(i){ const x=i%w, o=[]; if(i>=w) o.push(i-w); if(i<w*(h-1)) o.push(i+w); if(x>0) o.push(i-1); if(x<w-1) o.push(i+1); return o; };
  const wet=/** @param {number} i */ function(i){ return nb(i).some(function(n){ return t[n]===T.WATER; }); };
  /* Flüssiges fällt, bis etwas darunter liegt. Lava und Wasser, die sich berühren, werden zu Fels; Eis neben Lava wird zu Wasser. */
  const settle=function(){
    for(let guard=0,moved=true;moved&&guard<200;guard++){
      moved=false;
      for(let i=w*h-1;i>=0;i--){
        const c=t[i];
        if(c===T.ICE&&nb(i).some(function(n){ return t[n]===T.LAVA; })){ t[i]=T.WATER; moved=true; continue; }
        if(c!==T.WATER&&c!==T.LAVA) continue;
        if(c===T.LAVA){ const wn=nb(i).find(function(n){ return t[n]===T.WATER; }); if(wn!==undefined){ t[i]=T.ROCK; t[wn]=T.E; moved=true; continue; } }
        const d=i+w;
        if(d<w*h&&t[d]===T.E){ t[d]=c; t[i]=T.E; moved=true; }
      }
    }
  };
  let booms=0;
  const blast=/** @param {number[]} q */ function(q){
    while(q.length){
      const p=/** @type {number} */ (q.shift()), c=t[p];
      if(c!==T.POW&&c!==T.RIESE) continue;
      booms++; t[p]=T.E;
      const R=c===T.RIESE?RRIESE:RPOW, px=p%w, py=(p/w)|0;
      for(let y=Math.max(0,Math.floor(py-R));y<=Math.min(h-1,Math.ceil(py+R));y++) for(let x=Math.max(0,Math.floor(px-R));x<=Math.min(w-1,Math.ceil(px+R));x++){
        if((x-px)*(x-px)+(y-py)*(y-py)>R*R) continue;
        const i=y*w+x, m=t[i];
        if(m===T.POW||m===T.RIESE) q.push(i);
        else if(m===T.ROCK||m===T.CRACK||m===T.FUSE||m===T.WOOD||m===T.ICE){ t[i]=T.E; burn.delete(i); }
      }
    }
  };
  settle();
  let steps=0;
  for(;steps<300;steps++){
    const src=[];
    for(let i=0;i<w*h;i++) if(t[i]===T.ZUND||t[i]===T.LAVA) src.push(i);
    for(const i of burn.keys()) src.push(i);
    const ign=[], q=[];
    for(const s of src) for(const n of nb(s)){
      const m=t[n];
      if((m===T.FUSE||m===T.WOOD)&&!burn.has(n)&&!wet(n)&&ign.indexOf(n)<0) ign.push(n);
      else if(m===T.POW||m===T.RIESE) q.push(n);
    }
    let live=ign.length+q.length;
    for(const [i,r] of [...burn]){ if(r<=1){ burn.delete(i); t[i]=T.E; } else burn.set(i,r-1); live++; }
    for(const n of ign) if(t[n]===T.FUSE||t[n]===T.WOOD) burn.set(n,BURNT[t[n]]);
    blast(q); settle();
    if(!live) break;
  }
  return {ok:!t.some(function(c){ return c===T.CRACK; }), steps, booms, t};
}

/**
 * Alle Belegungen durchprobieren: jedes Teil auf ein eigenes Feld. Gleiche Teile zählen nur einmal.
 * @param {Kammer} k
 * @returns {{total: number, wins: string[]}} wins: Lösungen als Ziffernfolge in der Reihenfolge von k.parts
 */
export function solveKammer(k){
  const n=parseKammer(k).slots.length, m=k.parts.length, seen=new Set(), /** @type {string[]} */ wins=[];
  let total=0;
  const rec=/** @param {number[]} cur */ function(cur){
    if(cur.length===m){
      /* Gleiche Teile vertauscht = dieselbe Belegung. */
      const key=Array.from({length:n},function(_,d){ const j=cur.indexOf(d+1); return j<0?'.':k.parts[j]; }).join('');
      if(seen.has(key)) return; seen.add(key); total++;
      if(runKammer(k,cur).ok) wins.push(cur.join(''));
      return;
    }
    for(let d=1;d<=n;d++) if(cur.indexOf(d)<0) rec(cur.concat(d));
  };
  rec([]);
  return {total, wins};
}
