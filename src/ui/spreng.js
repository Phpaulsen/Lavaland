/* ---------- Sprengkammer im Nah-Modus (Backlog-Idee 7, Schritt 4) ---------- */
// Steht der Held im Vorraum einer eingebauten Kammer (systems/spreng.js), zoomt die Kamera heran wie an der Rohrwand.
// Im Rätselraum dahinter liegt Kammer k aus core/world/spreng.js (Ort k = Kammer k, tiefer = schwerer), Kachel = 3×3 Zellen.
// Tippen auf ein gelbes Feld legt reihum ein freies Teil hin (und nimmt es beim letzten Tippen wieder weg), Tippen auf den Zünder zündet.
// Die Kette läuft im Kachelmodell (skSim) ab, Schritt für Schritt gezeichnet; nur Funken, Knall und Wackeln kommen aus der Welt.
// Der echte Zellautomat rechnet die Kammer nicht: Wasser fließt dort zur Seite und Feuer fällt, die Kammer würde vom Zufall abhängen.
// Fehlversuch kostet nichts: Nach kurzer Pause liegen die Teile wieder da. Nach je drei Fehlversuchen legt das Spiel ein Teil richtig fest.
// Erste Lösung einer Kammer: drei Riesenbomben in den Vorrat (hero.mg), danach ist sie wiederholbar ohne Lohn.
// Was das Modul vom übrigen Spiel braucht, kommt über den Port SQ.
import { sk } from '../state/spreng.js';
import { P, cam, hero } from '../state/game.js';
import { CELL, TOP } from '../core/world/const.js';
import { KAMMERN, SKM, T, CH, parseKammer, skSim, skLeft } from '../core/world/spreng.js';
import { sfx } from '../audio/sound.js';
import { ST } from '../state/facade.js';

/** @typedef {Record<string, any>} Port */

/** Kachelgröße in Weltpixeln, Takt der Kette in Sekunden, Pause nach Fehlversuch, Zoom höchstens. */
export const SKT=3*CELL, SKSTEP=.3, SKWAIT=1.6, SKZ=1.8;
/** Die laufende Kammer, oder null. @type {any} */
export let skc=null;
let skZk=0, skCool=0;
/** Zuletzt gelöste Kammer: startet erst wieder, wenn der Held den Vorraum verlassen hat. @type {number} */
let skRest=-1;

/** Lage von Ort k in Weltpixeln: Vorraum (vx0…vx1), Boden des Helden (fy), Rätselraum (rx0, ry0, Breite rw, Höhe rh), Kachelursprung der Kammer (ox, oy).
 * @param {number} k @param {{w: number, h: number}} [dim] */
export function skGeo(k,dim){
  const o=sk[k], M=SKM, s=o.s, inner=M.V+M.D;
  const v0=s>0?o.cx:o.cx-M.V+1, r0=s>0?o.cx+inner:o.cx-inner-M.W+1, top=o.cy-M.H+1;
  const w=dim?dim.w:16, h=dim?dim.h:8;
  return {vx0:v0*CELL,vx1:(v0+M.V)*CELL,fy:TOP+(o.cy+1)*CELL,rx0:r0*CELL,ry0:TOP+top*CELL,rw:M.W*CELL,rh:M.H*CELL,
    ox:(r0+Math.floor((M.W/3-w)/2)*3)*CELL,oy:TOP+(top+(M.H/3-h)*3)*CELL,door:(s>0?o.cx-1:o.cx+1)*CELL+CELL/2};
}
/** Steht der Held im Vorraum von Ort k? @param {number} k @param {number} [pad] */
function skIn(k,pad){ const g=skGeo(k), p=pad||0; return P.x>g.vx0-p&&P.x<g.vx1+p&&Math.abs(P.y-g.fy)<30+p; }
/** Ist Ort k gebaut? @param {number} k */
function skBuilt(k){ const o=sk[k]; return !!o&&o.cx!==undefined; }

/** Belegung in place[] umrechnen: je Teil aus k.parts die Feldziffer. @param {any} c @returns {number[]|null} */
function skPlaceOf(c){
  const used=new Set(), out=[];
  for(const ch of c.kam.parts){
    let d=-1;
    for(let j=0;j<c.lay.length;j++) if(c.lay[j]===ch&&!used.has(j)){ d=j; break; }
    if(d<0) return null;
    used.add(d); out.push(d+1);
  }
  return out;
}
/** Kacheln zum Zeichnen in der Legephase: Karte plus gelegte Teile. @param {any} c */
function skLayTiles(c){ const t=c.base.slice(); c.lay.forEach(/** @param {string} ch @param {number} j */ function(ch,j){ if(ch) t[c.P.slots[j]]=CH[ch]; }); return t; }

/** @param {Port} SQ @param {number} k */
function skStartWith(SQ,k){
  const kam=KAMMERN[k], Pk=parseKammer(kam);
  /* Gezündet wird am Zünder; eine Kammer ohne Zünder startet an der Lava (Kammer 8). */
  let ign=[]; for(let p=0;p<Pk.t.length;p++) if(Pk.t[p]===T.ZUND) ign.push(p);
  if(!ign.length) for(let p=0;p<Pk.t.length;p++) if(Pk.t[p]===T.LAVA) ign.push(p);
  skc={k:k,kam:kam,P:Pk,base:Pk.t.slice(),ign:ign,lava:Pk.t[ign[0]]===T.LAVA,lay:Pk.slots.map(function(){ return ''; }),lock:Pk.slots.map(function(){ return false; }),
    phase:'lay',sim:null,fx:null,stepT:0,waitT:0,T:{id:'spreng'},m:{quiz:false},lv:k,fails:0,hint:0,won:false,busy:false,wall:true};
  ST.pzc=skc; SQ.LOG.pStart(skc);
  const go=skc.lava?'tippe auf die Lava':'tippe auf die Flamme';
  SQ.speak(k===0?'Eine Sprengkammer! Leg die Teile auf die gelben Felder. Dann '+go+'. Die Kette soll den Sprengfels wegsprengen.':'Leg die Teile auf die gelben Felder und '+go+'.');
}
/** Nah-Modus beginnen, halten oder beenden; Kette weiterlaufen lassen; Kamera und Zoom nachführen. @param {Port} SQ @param {number} dt */
export function skUiTickWith(SQ,dt){
  skCool-=dt;
  if(skRest>=0&&(!skBuilt(skRest)||!skIn(skRest,20))) skRest=-1;
  if(skc){
    const c=skc;
    if(ST.pzc!==c){ if(c.won) skRest=c.k; skc=null; skCool=1; }
    else if(SQ.realm||!skBuilt(c.k)||!skIn(c.k,20)||P.mode!=='walk'){ SQ.LOG.pQuit(c); ST.pzc=null; skc=null; skCool=1; }
    else if(c.phase==='run'){
      c.stepT-=dt;
      while(c.stepT<=0&&c.phase==='run'){ c.stepT+=SKSTEP; skStepWith(SQ,c); }
    }else if(c.phase==='fail'||c.phase==='won'){
      c.waitT-=dt;
      if(c.waitT<=0){
        if(c.phase==='won'){ skRest=c.k; ST.pzc=null; skc=null; skCool=1; }
        else{ c.phase='lay'; c.sim=null; c.fx=null; }
      }
    }
  }else if(skCool<=0&&!SQ.realm&&!ST.pzc&&P.on&&P.mode==='walk'&&!SQ.uiOpen()){
    for(let k=0;k<SKM.N;k++) if(skBuilt(k)&&k!==skRest&&KAMMERN[k]&&skIn(k)){ skStartWith(SQ,k); break; }
  }
  skZk+=((skc?1:0)-skZk)*Math.min(1,dt*5); if(skZk<.002) skZk=0;
  const g=skc?skGeo(skc.k):null, zt=g?Math.max(1,Math.min(SKZ,SQ.vw()/((SKM.V+SKM.D+SKM.W+8)*CELL))):1;
  SQ.zoom(1+(zt-1)*skZk);
  if(g){
    const tx=(Math.min(g.vx0,g.rx0)+Math.max(g.vx1,g.rx0+g.rw))/2, ty=g.ry0+g.rh/2-6;
    cam.x+=(tx-cam.x)*skZk; cam.y+=(ty-cam.y)*skZk;
  }
}
/** Ein Schritt der Kette: Knall in der Welt zeigen, am Ende gewonnen oder Fehlversuch. @param {Port} SQ @param {any} c */
function skStepWith(SQ,c){
  const S=c.sim, o=S.step(), g=skGeo(c.k,S);
  c.fx=o;
  for(const b of o.booms){ const x=b.p%S.w, y=(b.p/S.w)|0; SQ.boom(g.ox+(x+.5)*SKT,g.oy+(y+.5)*SKT,b.big); }
  if(o.fire.length) sfx('tick');
  if(!S.done) return;
  if(!skLeft(S.t)){ skWinWith(SQ,c); return; }
  c.fails++; c.phase='fail'; c.waitT=SKWAIT;
  if(c.fails%3===0&&skHintWith(SQ,c)) return;
  SQ.speak(c.fails===1?'Fast! Der Sprengfels steht noch. Leg die Teile anders hin.':'Probier es noch einmal anders.');
}
/** Tipp nach je drei Fehlversuchen: ein Teil der vorgesehenen Lösung festlegen (höchstens alle bis auf eins). @param {Port} SQ @param {any} c @returns {boolean} */
function skHintWith(SQ,c){
  const sol=c.kam.sol, parts=c.kam.parts;
  if(c.hint>=parts.length-1) return false;
  for(let j=0;j<parts.length;j++){
    const d=+sol[j]-1;
    if(c.lock[d]) continue;
    /* Liegt dasselbe Teil woanders, nimmt der Tipp es dort weg, damit die Zahl der Teile stimmt. */
    if(c.lay[d]!==parts[j]){ const o=c.lay.findIndex(/** @param {string} ch @param {number} i */ function(ch,i){ return ch===parts[j]&&!c.lock[i]; }); if(o>=0) c.lay[o]=''; }
    c.lay[d]=parts[j]; c.lock[d]=true; c.hint++; SQ.LOG.pHint(c);
    SQ.speak('Ein Teil lege ich dir richtig hin. Es leuchtet golden. Den Rest schaffst du!');
    return true;
  }
  return false;
}
/** Gewonnen: beim ersten Mal drei Riesenbomben in den Vorrat. @param {Port} SQ @param {any} c */
function skWinWith(SQ,c){
  c.won=true; c.phase='won'; c.waitT=2.6; SQ.LOG.pWin(c);
  const o=sk[c.k], first=!o.st;
  SQ.confetti(P.x,P.y-30);
  if(first){
    o.st=1; hero.mg=(hero.mg|0)+3; SQ.heroDirty(); SQ.hudLoot();
    SQ.banner('💣💣💣',2600);
    SQ.say('','Geschafft! Dafür bekommst du drei Riesenbomben.');
  }else SQ.say('','Geschafft! Super gesprengt.');
  /* Fass und Lunte, die das Kind in der Kammer gelegt hat, werden im Sprengkasten frei (Entscheidung 18.12.: erst im Rätsel benutzen, dann in der Sandbox). */
  const spr=hero.spr||'';
  let add='';
  for(const ch of c.kam.parts) if((ch==='-'||ch==='P')&&spr.indexOf(ch)<0&&add.indexOf(ch)<0) add+=ch;
  if(add){ hero.spr=spr+add; SQ.heroDirty(); SQ.hudLoot(); SQ.pulse('tool-'+(add.indexOf('P')>=0?'powder':'fuse')); }
  /* Letzte Kammer: Die Megabombe wird frei (Endgame, Entscheidung 20.12.). Gebaut wird sie in der Werkstatt aus Meistersteinen. */
  if(c.k===SKM.N-1&&(hero.spr||'').indexOf('M')<0){
    hero.spr=(hero.spr||'')+'M'; SQ.heroDirty(); SQ.hudLoot();
    setTimeout(function(){ SQ.banner('🌟💣🌟',3200); SQ.say('','Alle Sprengkammern geschafft! In der Werkstatt kannst du jetzt die Megabombe bauen.'); },2800);
  }
}
/** Tippen im Nah-Modus. Gibt true zurück, wenn die Kammer das Tippen nimmt (dann malt und sprengt nichts). @param {Port} SQ @param {number} wx @param {number} wy @returns {boolean} */
export function skTapWith(SQ,wx,wy){
  const c=skc; if(!c) return false;
  if(c.phase!=='lay') return true;
  const Pk=c.P, g=skGeo(c.k,Pk), fx=(wx-g.ox)/SKT, fy=(wy-g.oy)/SKT;
  /* Nächstes Feld oder Zünder im Umkreis von einer Kachel: Kleine Finger treffen nicht genau. */
  let best=-1, bd=1.1;
  for(let j=0;j<Pk.slots.length;j++){ const p=Pk.slots[j], d=Math.hypot(fx-(p%Pk.w+.5),fy-((p/Pk.w|0)+.5)); if(d<bd){ bd=d; best=j; } }
  let zd=1e9;
  for(const p of c.ign) zd=Math.min(zd,Math.hypot(fx-(p%Pk.w+.5),fy-((p/Pk.w|0)+.5)));
  if(zd<1.1&&zd<=bd){ skFireWith(SQ,c); return true; }
  if(best<0) return true;
  if(c.lock[best]){ sfx('pop'); return true; }
  skCycle(c,best); sfx('tick');
  return true;
}
/** Nächstes freie Teil auf Feld j, nach dem letzten wieder leer. @param {any} c @param {number} j */
function skCycle(c,j){
  const kinds=[...new Set(c.kam.parts)], cur=c.lay[j];
  c.lay[j]='';
  for(let i=kinds.indexOf(cur)+1;i<kinds.length;i++){
    const ch=kinds[i], have=c.kam.parts.split(ch).length-1, used=c.lay.filter(/** @param {string} x */ function(x){ return x===ch; }).length;
    if(used<have){ c.lay[j]=ch; return; }
  }
}
/** Zünden: nur wenn alle Teile liegen. @param {Port} SQ @param {any} c */
function skFireWith(SQ,c){
  const pl=skPlaceOf(c);
  if(!pl){ sfx('pop'); SQ.speak('Leg erst alle Teile auf die gelben Felder.'); return; }
  c.sim=skSim(c.kam,pl); c.phase='run'; c.stepT=SKSTEP; c.fx=null;
  sfx('pop');
}

/** Farben der Kacheln. @type {Record<number, string>} */
const SKCOL={[T.WALL]:'#2a2533',[T.ROCK]:'#6b6170',[T.CRACK]:'#8a6a4a',[T.WATER]:'#3b8fe0',[T.ICE]:'#bfe9ff',[T.LAVA]:'#ff5a1f',[T.WOOD]:'#9a6b3c'};
/** Emoji der Teile. @type {Record<number, string>} */
const SKEMO={[T.POW]:'🧨',[T.RIESE]:'💣'};

/** Eine Kammer zeichnen: Kacheln t mit Lunten, Feldern und Feuer. @param {Port} SQ @param {CanvasRenderingContext2D} ctx @param {any} g @param {{w: number, h: number, slots: number[]}} Pk @param {Uint8Array} t @param {any} c */
function skTiles(SQ,ctx,g,Pk,t,c){
  const w=Pk.w, h=Pk.h, now=performance.now()/1000;
  const fire=new Set(c&&c.fx?c.fx.fire:[]);
  const lit=!!(c&&(c.phase==='run'||c.phase==='won'||c.phase==='fail'));
  const isF=/** @param {number} x @param {number} y */ function(x,y){ if(x<0||y<0||x>=w||y>=h) return false; const m=t[y*w+x]; return m===T.FUSE||m===T.ZUND||m===T.POW||m===T.RIESE||m===T.WOOD; };
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const p=y*w+x, m=t[p], X=g.ox+x*SKT, Y=g.oy+y*SKT, cx=X+SKT/2, cy=Y+SKT/2;
    ctx.fillStyle=(x+y)&1?'#1f1b28':'#231e2d'; ctx.fillRect(X,Y,SKT,SKT);
    if(SKCOL[m]){
      ctx.fillStyle=SKCOL[m]; ctx.fillRect(X+(m===T.WALL?0:1),Y+(m===T.WALL?0:1),SKT-(m===T.WALL?0:2),SKT-(m===T.WALL?0:2));
      if(m===T.CRACK){ ctx.strokeStyle='#3a2a1c'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(X+3,Y+4); ctx.lineTo(cx,cy-1); ctx.lineTo(X+5,Y+SKT-3); ctx.moveTo(cx,cy-1); ctx.lineTo(X+SKT-3,cy+3); ctx.stroke(); }
      if(m===T.WOOD){ ctx.strokeStyle='#6e4a28'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(X+1,cy); ctx.lineTo(X+SKT-1,cy); ctx.stroke(); }
      if(m===T.LAVA){ ctx.fillStyle='rgba(255,210,63,'+(.35+.25*Math.sin(now*4+x)).toFixed(2)+')'; ctx.fillRect(X+3,Y+3,SKT-6,4); }
    }
    if(m===T.FUSE){
      ctx.lineCap='round'; ctx.strokeStyle=fire.has(p)?'#ffb347':'#d9c7a3'; ctx.lineWidth=3; ctx.beginPath();
      let any=false;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) if(isF(x+dx,y+dy)){ ctx.moveTo(cx,cy); ctx.lineTo(cx+dx*SKT/2,cy+dy*SKT/2); any=true; }
      if(!any){ ctx.moveTo(X+3,cy); ctx.lineTo(X+SKT-3,cy); }
      ctx.stroke();
    }
    if(m===T.ZUND){
      ctx.fillStyle='#c0392b'; SQ.circle(cx,cy,SKT*.36);
      SQ.emo('🔥',cx,cy,SKT*(lit?.9:.62));
      if(c&&c.phase==='lay'&&!c.lava){ ctx.strokeStyle='rgba(255,210,63,'+(.5+.4*Math.sin(now*5)).toFixed(2)+')'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(cx,cy,SKT*.55,0,Math.PI*2); ctx.stroke(); }
    }
    if(m===T.LAVA&&c&&c.lava&&c.phase==='lay'&&c.ign.indexOf(p)>=0){ ctx.strokeStyle='rgba(255,210,63,'+(.5+.4*Math.sin(now*5)).toFixed(2)+')'; ctx.lineWidth=2; ctx.strokeRect(X+1,Y+1,SKT-2,SKT-2); }
    if(SKEMO[m]) SQ.emo(SKEMO[m],cx,cy,SKT*(m===T.RIESE?.95:.8));
    if(fire.has(p)) SQ.emo('🔥',cx,cy-2,SKT*(.6+.15*Math.sin(now*12+p)));
  }
  /* Felder: gelb umrandet, solange die Kammer zu sehen ist; ein vom Tipp gelegtes Teil hat einen goldenen Punkt. */
  if(!c||c.phase==='lay') for(let j=0;j<Pk.slots.length;j++){
    const p=Pk.slots[j], X=g.ox+(p%w)*SKT, Y=g.oy+((p/w)|0)*SKT, has=c&&c.lay[j];
    ctx.strokeStyle=has?'rgba(255,210,63,.55)':'rgba(255,210,63,'+(.6+.3*Math.sin(now*3+j)).toFixed(2)+')'; ctx.lineWidth=1.5;
    ctx.setLineDash([3,2]); ctx.strokeRect(X+1.5,Y+1.5,SKT-3,SKT-3); ctx.setLineDash([]);
    if(c&&c.lock[j]){ ctx.fillStyle='#ffd23f'; SQ.circle(X+SKT-3,Y+3,2.2); }
  }
}
/** Teilevorrat über dem Vorraum: was noch nicht liegt, leuchtet, Gelegtes ist blass. @param {Port} SQ @param {CanvasRenderingContext2D} ctx @param {any} g @param {any} c */
function skTray(SQ,ctx,g,c){
  const parts=c.kam.parts, left=[...c.lay], n=parts.length, cx=(g.vx0+g.vx1)/2, y=g.ry0+10;
  for(let j=0;j<n;j++){
    const ch=parts[j], i=left.indexOf(ch), on=i<0; if(i>=0) left[i]='';
    const x=cx+(j-(n-1)/2)*SKT*1.05;
    ctx.globalAlpha=on?1:.3;
    ctx.fillStyle='#3b3448'; SQ.rr(x-SKT/2,y-SKT/2,SKT,SKT,4);
    const m=CH[ch];
    if(SKEMO[m]) SQ.emo(SKEMO[m],x,y,SKT*.75);
    else if(m===T.FUSE){ ctx.strokeStyle='#d9c7a3'; ctx.lineWidth=3; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(x-6,y); ctx.lineTo(x+6,y); ctx.stroke(); }
    else{ ctx.fillStyle=SKCOL[m]||'#888'; ctx.fillRect(x-6,y-6,12,12); }
    ctx.globalAlpha=1;
  }
}
/** Zeichnet alle sichtbaren Kammern in der Ebene 'glow' (über der Dunkelheit), damit man sie von weitem leuchten sieht. @param {Port} SQ @param {CanvasRenderingContext2D} ctx @param {string} layer @param {number} x0 @param {number} x1 */
export function skDrawWith(SQ,ctx,layer,x0,x1){
  if(layer!=='glow'||SQ.realm) return;
  for(let k=0;k<SKM.N;k++){
    if(!skBuilt(k)||!KAMMERN[k]) continue;
    const g0=skGeo(k); if(g0.rx0>x1+40||g0.rx0+g0.rw<x0-40) continue;
    const c=skc&&skc.k===k?skc:null, Pk=c?c.P:parseKammer(KAMMERN[k]), g=skGeo(k,Pk);
    ctx.fillStyle='#14111b'; SQ.rr(g.rx0-4,g.ry0-4,g.rw+8,g.rh+8,6);
    const t=c?(c.sim?c.sim.t:skLayTiles(c)):Pk.t;
    skTiles(SQ,ctx,g,Pk,t,c);
    if(c&&c.phase==='lay') skTray(SQ,ctx,g,c);
    /* Schild über der Tür: Bombe, solange die Kammer noch nie gelöst ist, danach ein Haken. */
    SQ.emo(sk[k].st?'✅':'💣',g.door,g.fy-SKM.DH*CELL-10,14);
  }
}
/** Nah-Modus aktiv? @returns {boolean} */
export function skNah(){ return !!skc; }
/** Gelöste Kammern in dieser Welt (für die Elternansicht). @returns {number} */
export function skSolved(){ let n=0; for(const k in sk) if(sk[k]&&sk[k].st) n++; return n; }
