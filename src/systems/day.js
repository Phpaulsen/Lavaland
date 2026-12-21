/* ---------- Tagesbilanz und Lagerfeuer: Spielzeit des Tages, Elternlimit, Lagerfeuer zur Pause; dazu der einmalige Umtausch von altem Gold in Zahnräder ---------- */
// PR 29f2. Bewegt aus legacy.js. Zustand (DAY, dayT, LIM, campT) bleibt vorerst in app/wire.js und kommt mit Settern über den Port DY; K_DAY über den Port (Schichtregel).
// app/wire.js ruft alle Funktionen über Einzeiler.
import { ST } from '../state/facade.js';
import { sfx } from '../audio/sound.js';
import { hero } from '../state/game.js';

/** @typedef {Record<string, any>} Port */

/** @param {Port} DY */
export function dayLoadWith(DY){
  const d=new Date().toDateString();
  if(!ST.DAY){ try{ ST.DAY=JSON.parse(localStorage.getItem(DY.K_DAY)||'null'); }catch(_){ ST.DAY=null; } }
  if(!ST.DAY||typeof ST.DAY!=='object'||ST.DAY.d!==d) ST.DAY={d:d,q:0,pz:0,ms:0,mat:0,z:[],t:0,fire:0};
  if(!Array.isArray(ST.DAY.z)) ST.DAY.z=[];
  ['q','pz','ms','mat','t','fire','lim'].forEach(function(k){ ST.DAY[k]=+ST.DAY[k]||0; }); ST.DAY.z=ST.DAY.z.filter(/** @param {any} z */ function(z){ return typeof z==='string'&&z.length<9; }).slice(0,12);
  return ST.DAY;
}
/** @param {Port} DY */
export function daySaveWith(DY){ try{ localStorage.setItem(DY.K_DAY,JSON.stringify(ST.DAY)); }catch(_){} }
/** @param {Port} DY @param {any} k @param {any} v */
export function dayAddWith(DY,k,v){ dayLoadWith(DY); if(k==='z'){ if(ST.DAY.z.length<12) ST.DAY.z.push(v); } else ST.DAY[k]=(ST.DAY[k]|0)+1; daySaveWith(DY); }
/** @param {Port} DY @param {any} dt */
export function dayTickWith(DY,dt){ ST.dayT+=dt; if(ST.dayT>=5){ dayLoadWith(DY); ST.DAY.t+=ST.dayT; ST.dayT=0; daySaveWith(DY); limCheckWith(DY); } }
/** @param {Port} DY */
export function limCheckWith(DY){
  if(!ST.LIM||ST.DAY.t<ST.LIM*60||DY.$('camp').hidden===false) return;
  if(ST.DAY.lim&&ST.DAY.t-ST.DAY.lim<DY.CAMPGAP) return;
  if(DY.uiOpen()||ST.paused) return;
  ST.DAY.lim=ST.DAY.t; daySaveWith(DY); openCampWith(DY,'lim');
}
/* Höchstens alle zehn Spielminuten, und nur wenn gerade nichts anderes offen ist. */
/** @param {Port} DY */
export function campSoonWith(DY){
  dayLoadWith(DY); if(ST.DAY.t-ST.DAY.fire<DY.CAMPGAP||ST.campT) return;
  ST.campT=setTimeout(function tryCamp(){ if(DY.uiOpen()||ST.paused||!ST.ready){ ST.campT=setTimeout(tryCamp,3000); return; } ST.campT=null; openCampWith(DY,''); },4500);
}
/** @param {Port} DY @param {any} n @param {any} a @param {any} b */
export function pluralWith(DY,n,a,b){ return n+' '+(n===1?a:b); }
/** @param {Port} DY @param {any} why */
export function openCampWith(DY,why){
  dayLoadWith(DY); ST.DAY.fire=ST.DAY.t; daySaveWith(DY);
  const st=[['✅',ST.DAY.q,'Aufgaben richtig'],['⚙️',ST.DAY.pz,'Rätsel gelöst'],['💠',ST.DAY.ms,'Meistersteine'],['🎒',ST.DAY.mat,'Fundstücke']];
  DY.$('camp-st').innerHTML=st.filter(function(x){ return x[1]>0; }).map(function(x){ return '<span aria-label="'+x[1]+' '+x[2]+'"><i aria-hidden="true">'+x[0]+'</i>'+x[1]+'</span>'; }).join('');
  DY.$('camp-z').textContent=ST.DAY.z.join('');
  DY.$('camp-s').classList.remove('night'); DY.$('camp-s').classList.toggle('lim',why==='lim');
  DY.$('camp').hidden=false; sfx('pop');
  const bits=[];
  if(ST.DAY.q) bits.push(pluralWith(DY,ST.DAY.q,'Aufgabe','Aufgaben')+' richtig gelöst');
  if(ST.DAY.pz) bits.push(pluralWith(DY,ST.DAY.pz,'Rätsel','Rätsel')+' geknackt');
  if(ST.DAY.ms) bits.push(pluralWith(DY,ST.DAY.ms,'Meisterstein','Meistersteine')+' bekommen');
  if(ST.DAY.z.length) bits.push(pluralWith(DY,ST.DAY.z.length,'neuen Ort','neue Orte')+' entdeckt');
  const sum=bits.length?'Heute hast du '+(bits.length>1?bits.slice(0,-1).join(', ')+' und '+bits[bits.length-1]:bits[0])+'. ':'';
  if(why==='lim') DY.speak('Für heute ist die Spielzeit um, die deine Eltern eingestellt haben. '+sum+'Tippe auf den Mond. Morgen geht es genau hier weiter.');
  else DY.speak('Ein Lagerfeuer! Zeit für eine kleine Pause. '+sum+'Du kannst weiterspielen, oder für heute Schluss machen.');
}
/** @param {Port} DY */
export function campRestWith(DY){
  DY.saveGame(false);
  DY.$('camp-s').classList.add('night');
  DY.speak('Gute Nacht! Dein Spiel ist gespeichert. Morgen geht es genau hier weiter.');
}
/** @param {Port} DY */
export function goldSwapWith(DY){
  const g=Math.max(0,ST.gold|0), m=Math.max(0,ST.gems|0);
  if(!g&&!m) return;
  const z=Math.ceil(g/DY.GOLDZ)+Math.ceil(m/DY.GEMZ);
  hero.mat.zr=(hero.mat.zr|0)+z; hero.mk.zr=1; ST.gold=0; ST.gems=0;
  DY.saveHero(); DY.saveFinds(); DY.labBadge(false);
  setTimeout(function(){ DY.banner('⚙️ +'+z,2600); DY.say('','Professor Zahnrad hat deinen Schatz in '+z+(z>1?' Zahnräder':' Zahnrad')+' getauscht. Damit kannst du in der Werkstatt bauen.'); },1300);
}
