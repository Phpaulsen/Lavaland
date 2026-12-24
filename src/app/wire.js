/* ---------- Verdrahtung (Composition Root): Zustand, Ports und Einzeiler, die die Module verbinden, Handler beim Laden und der Start ---------- */
// Der Körper der früheren IIFE aus legacy.js (PR 29g2e), main.js ruft wire(). Reihenfolge und Gültigkeitsbereich sind dieselben wie dort.
// An der Testmarke (Kommentar test-hook) setzt der Testbuild window.__lv ein: Getter (und Setter für let/var/function) aller Namen dieses Scopes (tools/build.mjs).
// Aufräumen B (Dez. 2026): Der Spielzustand liegt in state/ (Fassade ST); hier bleiben Ports, Einzeiler, Bedienzustand und der Start.
// tsc prüft die Datei (kein @ts-nocheck mehr); Typen meist als any per JSDoc, Laufzeit unverändert.
import { SIDE, register, safeWith, drawLayer } from '../systems/index.js';
import { rng, hash2, riWith, shuffleWith } from '../core/rng.js';
import { HOME_W, HOME_GX, WORLD_W0, WORLD_W, CELL, GX, GY, GY0, KEEPR, WINW, SW, ROWW, SH, TOP, VOLC, G, TAU, LAVA, FIRE, WATER, EARTH, ROCK, ICE, WOOD, BED, DEEP, HOT, CORE, GOLD, GEM, SNOW, SHELL, FUSE, POWDER, MAX_LAVA, MAX_WATER, MAX_FIRE, SKY_TOP, SKYL, SKY_END, MOON, STALL_X, SITE, FLAT, clamp, baseG, bump, siteY, rawH, B0, EXT_X, EXC, HOME_END, WL, WLR } from '../core/world/const.js';
import { idxs } from '../core/puzzles/util.js';
import { tkKey, mkMusterWith } from '../core/puzzles/muster.js';
import { mkSternWith } from '../core/puzzles/stern.js';
import { mkSpiegelWith } from '../core/puzzles/spiegel.js';
import { RBD, mkRoboWith } from '../core/puzzles/robo.js';
import { mkWaageWith } from '../core/puzzles/waage.js';
import { rhFlow, rhDone, mkRohreWith } from '../core/puzzles/rohre.js';
import { rwBuildWith, rohrWith, rwRand, rwSolvedWith, rwDoorAt } from '../systems/rohrwand.js';
import { rw } from '../state/rohrwand.js';
import { sprengWith, skBuildWith, skNextWith, SKON } from '../systems/spreng.js';
import { sk } from '../state/spreng.js';
import { skPlan } from '../core/world/spreng.js';
import { rwUiTickWith, rwTapWith, rwHintWith, rwDrawWith, rwNah, rwHas, rwCalmWith } from '../ui/rohrwand.js';
import { skUiTickWith, skTapWith, skDrawWith, skNah, skSolved } from '../ui/spreng.js';
import { rwPlan } from '../core/world/rohrwand.js';
import { WORDS, SYL, RHYW, CASES, STAGES, fDom, fStage, fKind, fName } from '../core/learn/facts.js';
import { BOXD, NEWDAY, FASTMS, schoolOkWith, fUnlockWith, mixPreferWith, fParkedWith } from '../core/learn/leitner.js';
import { mkQWith, mkSeqWith } from '../core/learn/tasks.js';
import { g0, grid, stamp, LIFE, zS1, z4, zS2, zS3, grow0, rA, rB, rD, rH, rC, mtop, bio, bio2, bmx, bix, noCave, liqM, liqY } from '../state/world.js';
import { ST } from '../state/facade.js';
import { OPT } from '../state/session.js';
import { SCH, retry, kindHist } from '../state/learn.js';
import { hero, P, parked, cam, pan, keys } from '../state/game.js';
import { ERRK, SAVEKEY, K_HERO, K_FINDS, K_SKILL, K_FACTS, K_SCHOOL, K_LIMIT, K_DAY, K_REALM, K_FOG, K_MARKS, K_MUTE, K_LEFTY, K_NEWS, K_BAK_AT, K_VOICE, K_VMISS, K_OPT, realmKey } from '../persistence/keys.js';
import { idbOpen, idbDoWith } from '../persistence/db.js';
import { packRunsWith, unpackRunsWith, runsOk } from '../core/world/pack.js';
import { bx0, bx1, by0, by1, lavaCount, waterCount, fireCount, tick, sx0, winR, rx0, rx1, qx0, qx1, px0, px1, py0, py1, winC, ext, extI, react, cellAt, hotAt, lifeS, put, stepWith, scanMobileWith, steamWith } from '../state/sim.js';
import { winterColWith, carveCaveWith, carveCircleWith, carvePathWith, fillBlockWith, rawXWith, rawGWith, layoutWith, addTreeWith, addCreWith, populateWith, zoneColsWith, shapeWorldWith, blkWith, buildWith, genColWith, genWith, makeTrackWith, deepWorldWith, deepFarWith, planetDeepWith, vaultPlanWith } from '../core/world/gen.js';
import { SNX, SL0, PEAK, BACK, BEND, MH, SNB, CHX, CAVE, SNC0, SNC1, msurf, vnoise, inGrid, ellipse, PX0, PM, PMC, LANDX, PADH, BT, sm, colOf, hBio, craters, roomY, vFloor, WSX, LIFTX, SEA_T, SEA_L, SEA_B, HOUSE, FH } from '../core/world/shape.js';
import { BAK_DBS, BAK_ST, BAK_MAX, TYPED, BADK, bakOk, b64, unb64, enc, dec, dbDump, dbLoad, bakMakeWith, bakLoadWith } from '../persistence/transfer.js';
import { K_ALIVE, logWith } from '../log/log.js';
import { snapshotWith, saveGameWith, autosaveWith, packStartWith, packStepWith, saveHeroWith, saveFindsWith, saveFactsWith } from '../persistence/save.js';
import { AU, audio, jingle, VRATES, VOICE, voicesDe, VCLIP, speakStop, synth, speakWith, blip, sfx, tone } from '../audio/sound.js';
import { sightsWith, METS, MROCKS, FLIES, JAR } from '../systems/sights.js';
import { mobsWith, shootWith, monStrikeWith, ARROWS, MONS } from '../systems/mobs.js';
import { creHitWith, creTickWith, drawCresWith, throws } from '../systems/creatures.js';
import { pickTickWith, padsTickWith, secretsTickWith } from '../systems/finds.js';
import { worldWith } from '../systems/worldtick.js';
import { questsWith, questTickWith, qEventWith, skyMarkWith, newQuestWith, showQuestWith, questPointWith } from '../systems/quests.js';
import { winterWith, throwBallWith, fireworkWith, burstWith, addManWith, drawManWith, pinFlyWith, yetiHitWith, stEnterWith } from '../systems/winter.js';
import { deepWith, findsWith, marksWith, findOpenWith, mkTapWith, zoneGiftsWith, deepIntroWith } from '../systems/deep.js';
import { moodWith, drawMoodWith, drawFloraWith, drawOrbWith, drawWorldBackWith, drawWorldFrontWith, drawDeepWith } from '../render/world.js';
import { drawSnowmanWith, drawDragonWith, drawGondolaWith, drawSkierWith, drawRollWith, drawWinterWith, drawFrontWith, drawSnowfallWith } from '../render/winter.js';
import { drawWith } from '../render/draw.js';
import { pzOpenWith, pzCloseWith, pzHintMaxWith, pzHintUiWith, drMusterWith, acMusterWith, hiMusterWith, syMusterWith, drSternWith, acSternWith, hiSternWith, sySternWith, drSpiegelWith, acSpiegelWith, hiSpiegelWith, sySpiegelWith, drRoboWith, acRoboWith, hiRoboWith, syRoboWith, drWaageWith, poWaageWith, acWaageWith, hiWaageWith, syWaageWith, drRohreWith, acRohreWith, hiRohreWith, syRohreWith } from '../ui/puzzles.js';
import { renderBattWith, needWith, openQuizWith, closeQuizWith, nextQWith, padKeyWith, padSubmitWith, tafCellWith, renderTafelWith, openTafelWith } from '../ui/learn.js';
import { renderMapWith, renderFogWith, mapClickWith, renderEggsWith, eggClickWith, missingWith, openLabWith, labBuildWith, ubBuildWith, openMineWith, liftGoWith } from '../ui/map.js';
import { pgOpenWith, pgDrawWith, parOpenWith, parGetWith, guessedWith, parLoadWith, parRenderWith, sheetPrintWith } from '../ui/parent.js';
import { hudLootWith, svg24With, armGhostWith, tapWith, holdWith, syncHandWith, fsSyncWith, fsToggleWith } from '../ui/controls.js';
import { toWorldWith, discWith, paintPayWith, paintStepWith, endPointerWith } from '../ui/paint.js';
import { takeWith, baggerActWith, loaderActWith, dumperActWith, boreWith, updCarWith, updBaggerWith, updLoaderWith, updDumperWith, updTbmWith, updRocketWith, updPlaneWith, updCoasterWith, onSnowWith, updSkiWith, skiActWith, updDragonWith, updSubWith, updBalloonWith, updHeliWith, heliHookWith, heliDropWith, boatWetWith, updBoatWith, updBugWith } from '../systems/player/vehicles.js';
import { gravWith, parkWith, setModeWith, rotWith, bucketWith, scoopWith, drillHeadWith, doActionWith, burnWith, moverWith, updateWith, nearLiftWith, rideLiftWith, liftRideWith, zipOkWith, zipAddWith, zipNearWith, handDigWith } from '../systems/player/player.js';
import { restoreWith, newRealmWith, travelWith, resetWorldWith, frameWith, startWith } from '../app/app.js';
import { migrateSnowWith, planetGenWith, growWith, loadCellsWith } from '../core/world/grow.js';
import { rlmWith, setRealmWith, wcWith, realm, RW, RX0, RC0, RC1, newSeed } from '../state/realm.js';
import { pal, setPal, drawCellsWith } from '../render/cells.js';
import { headWith, drawKidWith, drawChuteWith, drawCarWith, drawBaggerWith, drawLoaderWith, drawDumperWith, drawTbmWith, drawRocketWith, drawPlaneWith, drawCartWith, drawSubWith, drawBalloonWith, drawHeliWith, drawBoatWith, drawBugWith, drawZipsWith, drawHandToolWith } from '../render/vehicles.js';
import { rrWith, circleWith, mixWith, lerpCWith, emoWith, arrowWith, knobWith, drawTreeWith, drawCloudWith, drawSpaceWith, hillsWith, drawDarkWith, drawFarWith, drawNebulaWith, drawFindsWith, drawPropWith, drawDoorWith, drawScopeWith } from '../render/scenery.js';
import { drainWith, numOptsWith, dayNoWith, loadFactsWith, pickFactWith, pickFact0With, factDoneWith, masterGiveWith, genQWith, saveSchoolWith } from '../systems/learn.js';
import { ORBS, ground, inMoon, solidW, burns, colTop, floorAt, surfaceY, putUp, setCell } from '../state/queries.js';
import { pmaxWith, spawnWith, smokeWith, dustWith, confettiWith, explodeWith } from '../systems/particles.js';
import { boxCountWith, teleportWith, placeFindWith, hideFindsWith, renderAlbumWith, orbsOfWith, portalTickWith, dropBombWith, blastWith, sonarTargetWith, discoverWith, discoWith, pupsWith, keyTapWith, rainCloudWith, shakeTreeWith, tapWorldWith, nearScopeWith, scopeOpenWith, scopeRenderWith, scopePickWith, sonarWith } from '../systems/play.js';
import { fRowWith, fogKeyWith, fogArrWith, fogSetWith, fogHasWith, fogSeedWith, fogSaveWith, gearLvWith, gearSetWith, stationYWith, zoneAtWith, shellOkWith, doorColsWith, doorShutWith, nearDoorWith, doorPzWith, doorAskWith, doorOpenWith, deepHomeWith, deepRestoreWith, canBuildWith, labBadgeWith, nextMachWith, nearMachWith, nearCabWith, atLabWith, deepIconWith, deepActWith, deepTapWith, matWhereWith, guidePointWith, mkKeyWith, mkSaveWith, darkAtWith } from '../systems/zones.js';
import { setToolWith, syncUIWith, pulseWith, flashWith, bannerWith, postMaxWith, uiOpenWith, syncSoundWith, puffWith, shoutWith, flXWith, sayWith, laterWith, tellWith, rewardWith, syncOwnWith, qEmoWith, actIconWith } from '../ui/hud.js';
import { dayLoadWith, daySaveWith, dayAddWith, dayTickWith, limCheckWith, campSoonWith, pluralWith, openCampWith, campRestWith, goldSwapWith } from '../systems/day.js';
import { errLoad, errAdd, vcMiss } from '../persistence/errlog.js';
import { skyLim, nextLand, eggLand } from '../state/progress.js';
import { optSaveWith, voiceSaveWith, marksLoadWith } from '../persistence/prefs.js';
import { star4With, pointToWith } from '../render/hints.js';
import { bakDoneWith, bakSaveWith, bakPickWith } from '../ui/backup.js';
import { keyShortWith, canScrollWith } from '../ui/keys.js';
import { demoTrackWith } from '../systems/tracks.js';
import { Q, trackAt } from '../core/world/track.js';
import { FX, fxSpeed, kidScale } from '../state/fx.js';
import { K, S1, IC, AI, S2, QI } from '../ui/icons.js';
import { HOME_T, HOME_C, trees, clouds } from '../state/home.js';
import { uiBindWith } from '../ui/bind.js';
import { keysBindWith } from '../ui/keys.js';
import { parBindWith } from '../ui/parent.js';
import { pzBindWith } from '../ui/puzzles.js';
import { labBindWith } from '../ui/map.js';
import { ptrBindWith } from '../ui/paint.js';

export function wire(){
'use strict';
const $=(/** @type {any} */ id)=>/** @type {any} */ (document.getElementById(id));
/* Ports für den Zellautomaten in state/sim.js (PR 9). Getter lesen erst beim Aufruf. */
const SP={
  get cam(){ return cam; }, get trees(){ return trees; }, dust, spawn, wc
};
/* Port für persistence/transfer.js (Spielstand umziehen): Speichern, Ton, aktuelle Welt, bakIn (setzt bakPick), Herzschlag-Schlüssel aus log/. */
const TP={
  get realm(){ return realm; },
  idbDo,
  tone,
  get K_ALIVE(){ return K_ALIVE; },
  saveFinds,
  saveHero,
  snapshot
};
/* Port für persistence/save.js: was das Speichern vom übrigen Spiel braucht (Rückmeldung, Welt, Lernkern). */
const SV={
  get realm(){ return realm; },
  get trees(){ return trees; },
  banner,
  flash,
  hudLoot,
  idbDo,
  packRuns,
  park,
  speak,
  svg24,
  tone,
  get $(){ return $; },
  get QI(){ return QI; }
};
/* Weltobjekt für die Weltgenerierung in core/world/gen.js (PR 8b): Felder direkt, neu zugewiesene Namen über get/set, dazu Ports
   für Funktionen, die noch hier stehen. Die Getter lesen erst beim Aufruf, deshalb darf WD vor den Deklarationen stehen. */
const WD={
  LIFE, bio, bio2, bix, bmx, g0, grid, grow0, liqM, liqY, mtop, noCave, rA, rB, rC, rD, rH, stamp, z4, zS1, zS2, zS3,
  get BIO(){ return ST.BIO; }, set BIO(v){ ST.BIO=v; },
  get CRE(){ return ST.CRE; }, set CRE(v){ ST.CRE=v; },
  get DECO(){ return ST.DECO; }, set DECO(v){ ST.DECO=v; },
  get PICKS(){ return ST.PICKS; }, set PICKS(v){ ST.PICKS=v; },
  get LOOT(){ return ST.LOOT; }, set LOOT(v){ ST.LOOT=v; },
  get PADS(){ return ST.PADS; }, set PADS(v){ ST.PADS=v; },
  get EGGS(){ return ST.EGGS; }, set EGGS(v){ ST.EGGS=v; },
  get STR(){ return ST.STR; }, set STR(v){ ST.STR=v; },
  get DROPS(){ return ST.DROPS; }, set DROPS(v){ ST.DROPS=v; },
  get stI(){ return ST.stI; }, set stI(v){ ST.stI=v; },
  get MACH(){ return ST.MACH; }, set MACH(v){ ST.MACH=v; },
  get MATS(){ return ST.MATS; }, set MATS(v){ ST.MATS=v; },
  get OLD_END(){ return ST.OLD_END; }, set OLD_END(v){ ST.OLD_END=v; },
  get OLD_N(){ return ST.OLD_N; }, set OLD_N(v){ ST.OLD_N=v; },
  get RC0(){ return RC0; },
  get RC1(){ return RC1; },
  get RW(){ return RW; },
  get SEED(){ return ST.SEED; },
  get SPACE(){ return ST.SPACE; }, set SPACE(v){ ST.SPACE=v; },
  get VAULTS(){ return ST.VAULTS; }, set VAULTS(v){ ST.VAULTS=v; },
  get ZDEC(){ return ST.ZDEC; }, set ZDEC(v){ ST.ZDEC=v; },
  get genF(){ return ST.genF; }, set genF(v){ ST.genF=v; },
  get realm(){ return realm; },
  get tracks(){ return ST.tracks; },
  get BUILD(){ return BUILD; },
  get HOME_C(){ return HOME_C; },
  get HOME_T(){ return HOME_T; },
  get ORBS(){ return ORBS; },
  get RLM(){ return RLM; },
  get ZN(){ return ZN; },
  get clouds(){ return clouds; },
  get trees(){ return trees; },
  colTop, ext, ground, lifeS, rlm, scanMobile, setCell, skyLim, wc
};
/* Fehlerprotokoll: Technische Fehler bleiben nur auf diesem Gerät (höchstens 20, gleiche zusammengefasst) und stehen in der Elternansicht. So lässt sich ein Problem auf dem Handy des Kindes nachvollziehen. */
window.addEventListener('error',function(e){ if(e&&e.message) errAdd(e.message,(String(e.filename||'').split('/').pop()||'')+':'+(e.lineno|0)); });
window.addEventListener('unhandledrejection',function(e){ const r=e&&e.reason; errAdd('Promise: '+(r&&r.message||r),''); });
const cv=$('c'); let ctx=cv.getContext('2d');
/* Elternoptionen: Höhlenmonster an/aus, ruhige Darstellung (wie „Bewegung reduzieren“ im System). */
try{ const o=JSON.parse(localStorage.getItem(K_OPT)||'{}')||{}; OPT.mon=o.mon!==false; OPT.calm=o.calm===true; }catch(_){}
function optSave(){ return optSaveWith(PF); }
/* Einstellungen und Leuchtmarken speichern (persistence/prefs.js) */
const PF={
  get OPT(){ return OPT; },
  get VOICE(){ return VOICE; },
  get MKS(){ return MKS; },
  get MKMAX(){ return MKMAX; },
  mkKey
};
// @ts-ignore matchMedia fehlt in alten Browsern, darum die Prüfung
const reducedSys=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
let reduced=reducedSys||OPT.calm;

/* Eine Spalte vom Berg: oben Schnee, innen Fels mit Eiskristallen. Am Fuß liegt eine dünne Schneedecke. */
/** @param {any} cx */ function winterCol(cx){ return winterColWith(WD,cx); }
/* Die Höhle, aus der das Hick kommt */
function carveCave(){ return carveCaveWith(WD); }
function migrateSnow(){ return migrateSnowWith(WG); }

/** @param {any} x @param {any} y @param {any} r */ function carveCircle(x,y,r){ return carveCircleWith(WD,x,y,r); }
/** @param {any} bx @param {any} by */ function fillBlock(bx,by){ return fillBlockWith(WD,bx,by); }
/* ---------- Große Welt: Hinter dem Schneeberg folgen Länder, die aus der Welt-Nummer berechnet werden.
   Ihre Spalten entstehen erst, wenn der Held in die Nähe kommt. Flüssigkeiten rechnen nur rund um die Kamera. ---------- */
/* ---------- Andere Welten: Der Mond und die Planeten sind ganze Welten mit Ländern, Höhlen und Tiefe, so rund wie die Erde.
   Wer auf einem landet, reist dorthin. Die Erde wird so lange gespeichert. Eine fremde Welt liegt im Gitter ab x=PX0 und ist RW breit;
   wer an einem Ende hinausläuft, kommt am anderen wieder herein. Links und rechts liegt je ein Streifen, der das andere Ende zeigt. ---------- */
const RLM=/** @type {Record<string, any>} */ ({
  moon:{e:'🌙',n:'den Mond',w:28800,salt:101,lands:[13,14],exit:-2600,orb:function(){ return MOON; },
    pal:{deep:[86,88,102],hot:[110,84,70],z:[[[70,110,150],[150,200,235],[20,40,62]],[[44,120,110],[90,200,170],[10,44,40]],[[110,80,170],[180,150,240],[30,20,60]],[[120,70,40],[190,110,60],[40,18,12]]]},
    zn:[['🪨','den Mondfels'],['🟤','das Glühgestein'],['🧊','die Eisgrotten'],['✨','die Leuchthöhlen'],['🔮','die Kristallkammern'],['⚙️','den Eisenkern']],
    mat:[['mo',18,0],['fe',10,1],['kr',5,5]],
    zc:[null,null,null,['🐧','sit',1,'BRRR!','',22],['🐛','sit',1,'GLÜH!','sparkle',18],['👾','sit',1,'PIEP?','sparkle',22],['🤖','sit',1,'BIEP BUUP!','',24]],
    lk:[0,0,0,ICE,WATER,WATER,LAVA],
    hello:'Du bist auf dem Mond gelandet! Er ist eine ganze Welt mit Bergen, Kratern und tiefen Höhlen. Lauf herum und grab tiefe Löcher. Wenn du heim willst, flieg mit der Rakete ganz hoch hinauf.'}
});
RLM.ice={e:'❄️',n:'den Eisplaneten',w:43200,salt:202,lands:[15,16],exit:-2600,orb:function(){ return ST.SPACE.ice||{x:1900,y:-16000,r:420}; },
  pal:{deep:[96,130,170],hot:[150,90,96],z:[[[150,200,230],[220,240,255],[40,70,100]],[[120,96,80],[190,160,130],[44,32,26]],[[60,140,120],[120,230,170],[14,40,44]],[[130,40,30],[210,90,50],[40,10,8]]]},
  zn:[['🧊','das Eisgestein'],['🔥','das warme Gestein'],['❄️','die Frostgrotten'],['🦣','die Mammuthöhlen'],['🌌','die Polarlichtgrotten'],['🌋','das Lavaherz']],
  mat:[['ei',20,0],['fe',8,1],['kn',6,3],['fp',5,6]],
  zc:[null,null,null,['🦭','sit',1,'ORK ORK!','',24],['🦣','walk',1,'TÖRÖÖÖ!','bront',40],['🐧','sit',1,'BRRR!','',22],['🐲','sit',1,'FAUCH!','',26]],
  lk:[0,0,0,ICE,WATER,ICE,LAVA],
  hello:'Du bist auf dem Eisplaneten gelandet! Er ist riesig, mit Gletschern, einem zugefrorenen Meer und Höhlen voller Eis. Wenn du heim willst, flieg mit der Rakete ganz hoch hinauf.'};
RLM.jun={e:'🫧',n:'den Blubberplaneten',w:36000,salt:303,lands:[17,18],exit:-2600,orb:function(){ return ST.SPACE.jun||{x:6100,y:-19200,r:330}; },
  pal:{deep:[96,70,120],hot:[150,70,100],z:[[[60,130,70],[120,220,110],[16,44,20]],[[150,90,60],[230,170,110],[50,26,16]],[[190,110,170],[255,190,235],[60,24,54]],[[140,40,60],[230,90,90],[44,10,16]]]},
  zn:[['🟣','das Blubbergestein'],['🔥','das Glutgestein'],['🟢','die Schleimhöhlen'],['🍄','die Riesenpilzgrotten'],['🫧','die Seifenblasenhallen'],['🌋','den Glutkern']],
  mat:[['fe',8,1],['pi',10,3],['kn',6,4],['kr',5,5]],
  zc:[null,null,null,['🐌','walk',1,'SCHLEIM!','slow',22],['🐛','sit',1,'GLÜH!','sparkle',18],['👾','sit',1,'BLUBB?','sparkle',22],['🐲','sit',1,'FAUCH!','',26]],
  lk:[0,0,0,WATER,WATER,WATER,LAVA],
  hello:'Du bist auf dem Blubberplaneten gelandet! Hier wachsen lila Wälder und Riesenpilze, und im Sumpf blubbert grüner Glibber. Blubb wohnt hier. Wenn du heim willst, flieg mit der Rakete ganz hoch hinauf.'};
function rlm(){ return rlmWith(RM); }
/** @param {any} id */ function setRealm(id){ return setRealmWith(RM,id); }
/** @param {any} cx */ function wc(cx){ return wcWith(RM,cx); }



/* Reihenfolge der Länder: Alle Arten kommen einmal dran, dann wird neu gemischt. Am Schluss liegt das Ende der Welt.
   Die Welt ist doppelt so breit wie früher. Die Länder der alten Hälfte bleiben genau so, wie sie waren; wo früher das Ende der Welt lag, geht es mit neuen Ländern weiter. */
/* Port für state/realm.js: die Welten (RLM) und die Farben der Welt (setPal). */
const RM={
  RLM:RLM,
  setPal
};
/** @param {any} x @param {any} k @param {any} r */ function addTree(x,k,r){ return addTreeWith(WD,x,k,r); }
/** @param {any} b @param {any} f @param {any} r @param {any} x @param {any} y */ function addCre(b,f,r,x,y){ return addCreWith(WD,b,f,r,x,y); }
/* Bauwerke, goldene Eier und Besonderes für jede Land-Art */
const BUILD=/** @type {any} */ ([]);
BUILD[1]=function(/** @type {any} */ b,/** @type {any} */ r){
  ST.STR.push({k:'pyr',x:b.qx,y:b.hq,c1:colOf(b.qx+170)});
  ST.EGGS.push({b:b.i,x:b.qx-10,y:b.hq-12});
  addCre(b,['🧟','sit',1,'UAAAH!','mummy',24],r,b.qx+14,b.hq);
  addTree(b.px-86,'palm',r); addTree(b.px+90,'palm',r);
};
BUILD[2]=function(/** @type {any} */ b,/** @type {any} */ r){
  addTree(b.qx,'giant',r);
  ST.EGGS.push({b:b.i,x:b.qx,y:ground(b.qx)-264});
  addCre(b,['🗿','sit',1,'UGA UGA!','',34],r,b.px,ground(b.px));
};
BUILD[3]=function(/** @type {any} */ b,/** @type {any} */ r){
  ST.STR.push({k:'house',x:b.qx,y:b.hq,w:5,h:3,m:WOOD,c1:colOf(b.qx+80)});
  ST.EGGS.push({b:b.i,x:b.qx+26,y:b.hq-12});
  addCre(b,['👵','sit',1,'KEKSE?','gift',22],r,b.qx-2,b.hq);
};
BUILD[4]=function(/** @type {any} */ b,/** @type {any} */ r){
  const hs=[70,128,192], xs=[-150,-60,40];
  for(let k=0;k<3;k++){ const x=b.qx+xs[k]; ST.PADS.push({k:'shroom',x:x,y:ground(x)-hs[k],w:30+k*4,h:hs[k],pow:560+k*60,c:k,bt:0}); }
  ST.EGGS.push({b:b.i,x:b.qx+40,y:ground(b.qx+40)-216});
  for(let n=0;n<6;n++){ const x=b.x0+300+r()*(b.x1-b.x0-600), h=40+r()*60; if(Math.abs(x-b.qx)>240) ST.PADS.push({k:'shroom',x:x,y:ground(x)-h,w:26+r()*10,h:h,pow:520+h,c:n,bt:0}); }
};
BUILD[5]=function(/** @type {any} */ b,/** @type {any} */ r){
  ST.STR.push({k:'tower',x:b.qx,y:b.hq,c1:colOf(b.qx+80)});
  ST.EGGS.push({b:b.i,x:b.qx+12,y:b.hq-108});
  addCre(b,['🧛','sit',1,'TOMATENSAFT?','',24],r,b.qx+14,b.hq);
};
BUILD[6]=function(/** @type {any} */ b,/** @type {any} */ r){
  ST.STR.push({k:'pillar',x:b.px,y:b.ly-18,c1:colOf(b.px+20)});
  ST.EGGS.push({b:b.i,x:b.px,y:b.ly-32});
  addCre(b,['🥚','sit',1,'KNACK?','nest',30],r,b.qx,ground(b.qx));
};
BUILD[7]=function(/** @type {any} */ b,/** @type {any} */ r,/** @type {any} */ tier){
  ST.STR.push({k:'wreck',x:b.qx,y:b.hq,c1:colOf(b.qx+110)});
  ST.EGGS.push({b:b.i,x:b.qx+12,y:b.hq-12});
  ST.DECO.push({k:'mast',x:b.qx+12,y:b.hq-72});
  ST.LOOT.push({id:b.i*4+3,x:b.px+26,y:ground(b.px+26)+46,g:60+20*tier,bur:true,xm:true});
  addTree(b.px-44,'palm',r); addTree(b.px+52,'palm',r);
};
BUILD[8]=function(/** @type {any} */ b,/** @type {any} */ r){
  const y=ground(b.qx)+150;
  ST.STR.push({k:'geode',x:b.qx,y:y,c1:colOf(b.qx+140)});
  ST.EGGS.push({b:b.i,x:b.qx,y:y+30,hint:true});
};
BUILD[9]=function(/** @type {any} */ b,/** @type {any} */ r){
  const g=ground(b.qx); let ix=b.qx, iy=g;
  for(let k=0;k<5;k++){
    ix=b.qx-k*170; iy=g-(150+k*100);
    ST.STR.push({k:'isle',x:ix,y:iy,rx:58+r()*24,c1:colOf(ix+90)});
    if(k===1||k===3) addCre(b,['🐑','sit',1,'MÄH!','',22],r,ix-18,iy-13);
    if(k===2) ST.LOOT.push({id:b.i*4+3,x:ix,y:iy-26,g:40,bur:false,pot:true});
  }
  ST.EGGS.push({b:b.i,x:ix,y:iy-28});
  ST.STR.push({k:'rb',x:ix-44,y:iy-34,x2:ix-560,y2:ground(ix-560)-26,c1:colOf(ix)});
};
BUILD[10]=function(/** @type {any} */ b,/** @type {any} */ r,/** @type {any} */ tier){
  const qb=b.qx/24, hT=11+tier, bxE=Math.floor((b.x1-340)/24); let bx=Math.ceil((b.x0+430)/24);
  ST.STR.push({k:'bld',bx:qb-2,w:5,h:hT,y:b.hq,c1:colOf((qb+3)*24+6)});
  ST.EGGS.push({b:b.i,x:b.qx+12,y:b.hq-24*hT-12});
  while(bx<bxE){
    const wB=2+Math.floor(r()*3), hB=3+Math.floor(r()*(6+2*tier));
    if(bx+wB<qb-3||bx>qb+4) ST.STR.push({k:'bld',bx:bx,w:wB,h:hB,y:b.hq,c1:colOf((bx+wB)*24+6)});
    bx+=wB+1+Math.floor(r()*3);
  }
};
BUILD[11]=function(/** @type {any} */ b,/** @type {any} */ r){
  ST.STR.push({k:'house',x:b.qx,y:b.hq,w:6,h:3,m:WOOD,c1:colOf(b.qx+110)});
  ST.EGGS.push({b:b.i,x:b.qx+50,y:b.hq-12});
  ST.DECO.push({k:'mill',x:b.px,y:ground(b.px)});
  for(let n=0;n<5;n++){ const x=b.x0+300+r()*(b.x1-b.x0-600); if(Math.abs(x-b.qx)>180) ST.PADS.push({k:'hay',x:x,y:ground(x)-20,w:17,h:20,pow:540,c:n,bt:0}); }
};
BUILD[12]=function(/** @type {any} */ b,/** @type {any} */ r){
  ST.DECO.push({k:'sign',x:b.qx-220,y:ground(b.qx-220),e:'🏁'});
  addCre(b,['🐑','sit',1,'MÄH. ENDE.','',24],r,b.qx-60,b.hq);
  ST.LOOT.push({id:b.i*4+3,x:b.qx+40,y:b.hq-16,g:200,bur:false,tro:true});
  ST.DECO.push({k:'door',x:WORLD_W-12,y:ground(WORLD_W-40)});
};
BUILD[13]=function(/** @type {any} */ b,/** @type {any} */ r){
  ST.STR.push({k:'house',x:b.qx,y:b.hq,w:5,h:3,m:ROCK,c1:colOf(b.qx+80)});
  ST.DECO.push({k:'sign',x:b.qx+90,y:b.hq,e:'🚩'});
  addCre(b,['👩‍🚀','sit',1,'WILLKOMMEN IN DER MONDSTATION!','',24],r,b.qx-2,b.hq);
  ST.LOOT.push({id:b.i*4+3,x:b.qx+26,y:b.hq-16,g:40,bur:false});
};
BUILD[14]=function(/** @type {any} */ b,/** @type {any} */ r){
  const y=ground(b.qx)+150;
  ST.STR.push({k:'geode',x:b.qx,y:y,c1:colOf(b.qx+140)});
  ST.LOOT.push({id:b.i*4+3,x:b.qx,y:y+30,g:60,bur:false});
};
function shapeWorld(){ return shapeWorldWith(WD); }

/* Setzt ein Bauwerk in die fertig erzeugten Spalten. */
/** @param {any} s */ function build(s){ return buildWith(WD,s); }

function scanMobile(){ return scanMobileWith(SP); }
/* Erzeugt eine Spalte der Welt: Schichten, Höhlen, Gold und Edelsteine, Wasser oder Lava in Becken, den Schneeberg. */
/** @param {any} cx @param {any} from */ function genCol(cx,from){ return genColWith(WD,cx,from); }
/* Die Heimat entsteht sofort, der Rest der Welt wächst beim Reisen. */
function gen(){ return genWith(WD); }
function planetGen(){ return planetGenWith(WG); }
/** @param {any} toX */ function grow(toX){ return growWith(WG,toX); }
/** @param {any} f */ function packRuns(f){ return packRunsWith(grid,f); }
/** @param {any} b @param {any} f */ function unpackRuns(b,f){ return unpackRunsWith(grid,b,f); }
/* Port für core/world/grow.js: Welt wachsen lassen, Planeten erzeugen, Zellen laden und den Schneeberg nachrüsten. core/ darf state/ nicht importieren, darum kommen Gitter, Held, Fahrzeuge und Fassade über den Port. */
const WG={
  get genF(){ return ST.genF; },
  set genF(v){ ST.genF=v; },
  parked:parked,
  ST:ST,
  P:P,
  get trees(){ return trees; },
  grid:grid,
  LIFE:LIFE,
  stamp:stamp,
  get OLD_END(){ return ST.OLD_END; },
  get cutX(){ return ST.cutX; },
  set cutX(v){ ST.cutX=v; },
  build,
  carveCave,
  genCol,
  unpackRuns,
  winterCol
};
/** @param {any} sv */ function loadCells(sv){ return loadCellsWith(WG,sv); }


/** @param {any} x @param {any} y */ function steam(x,y){ return steamWith(SP,x,y); }

function step(){ return stepWith(SP); }


/* ---------- Schienen ---------- */
/** @param {any} raw @param {any} user */ function makeTrack(raw,user){ return makeTrackWith(WD,raw,user); }
function demoTrack(){ return demoTrackWith(TK); }
/* Vorführbahn (systems/tracks.js) */
const TK={
  makeTrack
};

/* ---------- Teilchen ---------- */
const parts=/** @type {any} */ ([]);
function pmax(){ return pmaxWith(PA); }
/** @param {any} type @param {any} x @param {any} y @param {any} vx @param {any} vy @param {any} lf @param {any} size @param {any} [c] @param {any} [col] */ function spawn(type,x,y,vx,vy,lf,size,c,col){ return spawnWith(PA,type,x,y,vx,vy,lf,size,c,col); }
/** @param {any} x @param {any} y @param {any} n */ function smoke(x,y,n){ return smokeWith(PA,x,y,n); }
/** @param {any} x @param {any} y */ function dust(x,y){ return dustWith(PA,x,y); }
const CONF=['#e63946','#ffd23f','#3aa0e8','#58b548','#7b4fd6','#ff8a1f'];
/** @param {any} x @param {any} y */ function confetti(x,y){ return confettiWith(PA,x,y); }
let shake=0, popG=0, popM=0, popT=0;
/* Teilchen erzeugen (systems/particles.js) */
const PA={
  get maxDpr(){ return maxDpr; },
  parts,
  get reduced(){ return reduced; },
  CONF,
  get shake(){ return shake; },
  set shake(v){ shake=v; }
};
/** @param {any} x @param {any} y */ function explode(x,y){ return explodeWith(PA,x,y); }

/* ---------- Spielfigur ---------- */
function grav(){ return gravWith(PL); }
let ghost=/** @type {any} */ (null);
let time=0, volT=3, stroke=/** @type {any} */ (null), strokeId=/** @type {any} */ (null), strokeExt=/** @type {any} */ (null);
/* Oberfläche (ui/hud.js) */
const HU={
  get stroke(){ return stroke; },
  set stroke(v){ stroke=v; },
  get strokeId(){ return strokeId; },
  set strokeId(v){ strokeId=v; },
  get MODES(){ return MODES; },
  get $(){ return $; },
  get TOOLN(){ return TOOLN; },
  IC,
  QI,
  get PAINT(){ return PAINT; },
  get BOOMT(){ return BOOMT; },
  get SCH(){ return SCH; },
  get OVS(){ return OVS; },
  get FLX(){ return FLX; },
  get sayT(){ return sayT; },
  set sayT(v){ sayT=v; },
  get stq(){ return stq; },
  get DIGT(){ return DIGT; },
  boatWet,
  confetti,
  deepIcon,
  nearLift,
  nearScope,
  spawn,
  speak,
  svg24,
  zipNear
};

function park(){ return parkWith(PL); }
/** @param {any} m */ function setMode(m){ return setModeWith(PL,m); }
/** @param {any} t @param {any} force */ function setTool(t,force){ return setToolWith(HU,t,force); }
function syncUI(){ return syncUIWith(HU); }
/** @param {any} id */ function pulse(id){ return pulseWith(HU,id); }
/** @param {any} id @param {any} cls */ function flash(id,cls){ return flashWith(HU,id,cls); }
/** @param {any} lx @param {any} ly */ function rot(lx,ly){ return rotWith(PL,lx,ly); }
function bucket(){ return bucketWith(PL); }
function scoop(){ return scoopWith(PL); }
function drillHead(){ return drillHeadWith(PL); }
/** @param {any} i */ function take(i){ return takeWith(VH,i); }
/* Graben-Taste: gräbt, was der Löffel trifft. Trifft er nichts, senkt sich der Arm; ist er ganz unten, rollt der Bagger vor.
   Auskippen nur mit hochgehobenem Arm, damit Halten der Taste nicht abwechselnd gräbt und wieder zuschüttet. */
function baggerAct(){ return baggerActWith(VH); }
function loaderAct(){ return loaderActWith(VH); }
function dumperAct(){ return dumperActWith(VH); }
/** @param {any} x @param {any} y @param {any} r @param {any} boom */ function bore(x,y,r,boom){ return boreWith(VH,x,y,r,boom); }
function doAction(){ return doActionWith(PL); }
function burn(){ return burnWith(PL); }
/** @param {any} dt @param {any} hw @param {any} h @param {any} step @param {any} half */ function mover(dt,hw,h,step,half){ return moverWith(PL,dt,hw,h,step,half); }

/** @param {any} dt @param {any} ix @param {any} u @param {any} d */ function updCar(dt,ix,u,d){ return updCarWith(VH,dt,ix,u,d); }
/** @param {any} dt @param {any} ix @param {any} u @param {any} d */ function updBagger(dt,ix,u,d){ return updBaggerWith(VH,dt,ix,u,d); }
/** @param {any} dt @param {any} ix @param {any} u @param {any} d */ function updLoader(dt,ix,u,d){ return updLoaderWith(VH,dt,ix,u,d); }
/** @param {any} dt @param {any} ix @param {any} u @param {any} d */ function updDumper(dt,ix,u,d){ return updDumperWith(VH,dt,ix,u,d); }
/* Tunnelbohrmaschine: bohrt beim Fahren ein rundes Loch in Fahrtrichtung, auch durch Fels. ▲/▼ kippt den Bohrkopf, bis senkrecht nach oben oder unten. Ganz gekippt bohrt ▲ oder ▼ allein weiter.
   Steil nach oben fährt sie dem Bohrkopf nach statt waagerecht, und im Schacht hält sie sich fest, statt zurückzurutschen. */
/** @param {any} dt @param {any} ix @param {any} u @param {any} d */ function updTbm(dt,ix,u,d){ return updTbmWith(VH,dt,ix,u,d); }
/** @param {any} dt @param {any} ix @param {any} u @param {any} d */ function updRocket(dt,ix,u,d){ return updRocketWith(VH,dt,ix,u,d); }
/** @param {any} dt @param {any} ix @param {any} u @param {any} d */ function updPlane(dt,ix,u,d){ return updPlaneWith(VH,dt,ix,u,d); }
/** @param {any} dt @param {any} ix */ function updCoaster(dt,ix){ return updCoasterWith(VH,dt,ix); }

/** @param {any} dt */ function update(dt){ return updateWith(PL,dt); }

/* ---------- Malen mit dem Finger ---------- */
const pointers=new Map();
/* Port für ui/paint.js: Malen, Radieren und Werkzeuge mit dem Finger */
const PT={
  get W(){ return W; },
  get S(){ return S; },
  get H(){ return H; },
  get PAINTM(){ return PAINTM; },
  get PAINTC(){ return PAINTC; },
  get BOOMT(){ return BOOMT; },
  dropBarrel,
  get pointers(){ return pointers; },
  get HANDT(){ return HANDT; },
  get time(){ return time; },
  get strokeId(){ return strokeId; },
  set strokeId(v){ strokeId=v; },
  get strokeExt(){ return strokeExt; },
  set strokeExt(v){ strokeExt=v; },
  get stroke(){ return stroke; },
  set stroke(v){ stroke=v; },
  addMan,
  drain,
  dropBomb,
  fillBlock,
  firework,
  handDig,
  makeTrack,
  pulse,
  putUp,
  setMode,
  shoot,
  throwBall,
  zipAdd
};
/** @param {any} sx @param {any} sy */ function toWorld(sx,sy){ return toWorldWith(PT,sx,sy); }
/** @param {any} cx @param {any} cy @param {any} r @param {any} m */ function disc(cx,cy,r,m){ return discWith(PT,cx,cy,r,m); }
/* Zauberkasten: Malen kostet Akku je Zelle, die wirklich neu den Stoff bekommt (Entscheidung 8.11.). Gezählt wird im Pinselbereich vorher und nachher;
   putUp klettert bis zu 8 Zellen nach oben, darum reicht das Fenster 11 Zellen hoch. Wählen und Stillhalten kosten nichts. */
const PAINTM={lava:LAVA,fire:FIRE,water:WATER,ice:ICE,earth:EARTH,snow:SNOW,fuse:FUSE}, PAINTC=.012;
/** @param {any} e */ function paintPay(e){ return paintPayWith(PT,e); }
/* Sprengkasten: Ein Tippen stellt ein Fass aus 3×3 Pulverzellen hin, nur auf freie Zellen. Es kostet wie eine kleine Bombe, denn es knallt genauso. */
/** @param {any} wx @param {any} wy */ function dropBarrel(/** @type {number} */ wx,/** @type {number} */ wy){
  if(ST.energy<=0) return;
  const cx=Math.floor(wx/CELL), cy=Math.floor((wy-TOP)/CELL);
  let n=0;
  for(let y=cy-1;y<=cy+1;y++) for(let x=cx-1;x<=cx+1;x++) if(x>0&&x<GX-1&&y>0&&y<GY-4&&grid[y*GX+x]===0){ grid[y*GX+x]=POWDER; n++; }
  if(n){ paintPay(BOMBE); sfx('tick'); }
}
function paintStep(){ return paintStepWith(PT); }
/** @param {any} e */ function endPointer(e){ return endPointerWith(PT,e); }
function ptrBind(){ return ptrBindWith(PN); }
/* Zeiger auf der Leinwand verdrahten (ui/paint.js) */
const PN={
  get cv(){ return cv; },
  get pointers(){ return pointers; },
  get strokeId(){ return strokeId; },
  set strokeId(v){ strokeId=v; },
  get strokeExt(){ return strokeExt; },
  set strokeExt(v){ strokeExt=v; },
  get stroke(){ return stroke; },
  set stroke(v){ stroke=v; },
  armGhost,
  endPointer,
  tapWorld,
  toWorld,
  wallTap
};
ptrBind();

/* ---------- Ton und Sprache (Klänge und Vorlesen in src/audio/sound.js; hier, was Speicher und Spielzustand braucht) ---------- */
try{ const o=JSON.parse(localStorage.getItem(K_VOICE)||'null'); if(o&&typeof o==='object'){ if(typeof o.v==='string') VOICE.v=o.v.slice(0,120); if(VRATES.indexOf(o.r)>=0) VOICE.r=o.r; } }catch(_){}
try{ if('speechSynthesis' in window) speechSynthesis.addEventListener('voiceschanged',function(){ if(typeof parLoad==='function'&&!$('par').hidden) parLoad(); }); }catch(_){}
function voiceSave(){ return voiceSaveWith(PF); }
/* Sätze ohne Aufnahme merken (die letzten 40), damit sie beim nächsten Erzeugen dazukommen. Sie stehen in der Elternansicht. */
/** @param {any} text */ function speak(text){ return speakWith(AP,text); }
const AP={ get talkLock(){ return ST.talkLock; }, vcMiss };
/* Port für systems/mobs.js: Zeit, Welt, Einstellungen, Teilchen und Zeichenhelfer für Pfeile und Höhlenmonster. */
const MP={
  get OPT(){ return OPT; },
  get S(){ return S; },
  get W(){ return W; },
  get realm(){ return realm; },
  get time(){ return time; },
  get INK(){ return INK; },
  banner,
  burst,
  circle,
  confetti,
  ground,
  ri,
  shout,
  solidW,
  spawn
};
/* Port für systems/sights.js: Zeit, Welt, Teilchen, Belohnung und Zeichenhelfer für Geysire, Sternschnuppen, Wracks, Glühwürmchen und Harfen. */
const SY={
  get S(){ return S; },
  get W(){ return W; },
  get nightA(){ return nightA; },
  get realm(){ return realm; },
  get time(){ return time; },
  get INK(){ return INK; },
  get trees(){ return trees; },
  banner,
  circle,
  confetti,
  ground,
  reward,
  shout,
  spawn
};
/* Port für systems/creatures.js: Zeit, Welt, Effekte, Wackeln, Belohnung und Zeichenhelfer für die Tiere. */
const CR={
  calm: rwCalm,
  get time(){ return time; },
  get shake(){ return shake; },
  set shake(v){ shake=v; },
  get FX(){ return FX; },
  get reduced(){ return reduced; },
  get discoT(){ return discoT; },
  boxCount,
  confetti,
  emo,
  floorAt,
  qEvent,
  saveHero,
  say,
  shout,
  solidW,
  spawn,
  surfaceY
};
/* Port für systems/finds.js: Zeit, Welt, Effekte, Belohnung, Oberfläche und Werkzeugspitzen für Fundsachen, Sprungpilze, goldene Eier und Schätze. */
const FP={
  calm: rwCalm,
  get FX(){ return FX; },
  get time(){ return time; },
  get EGGSVG(){ return EGGSVG; },
  get WEAR(){ return WEAR; },
  banner,
  bucket,
  confetti,
  drillHead,
  firework,
  pulse,
  qEvent,
  renderAlbum,
  saveHero,
  say,
  scoop,
  shout,
  solidW,
  spawn,
  surfaceY
};
/* Port für systems/worldtick.js: Welt, Tag und Nacht, Disco, Wolken, Blitz, UFO und die Ticks der Tiere und Fundsachen. Zustände, die worldTick schreibt, haben einen Setter. */
const WT={
  get FX(){ return FX; },
  get nightA(){ return nightA; },
  set nightA(v){ nightA=v; },
  get nightOn(){ return nightOn; },
  get realm(){ return realm; },
  get ORBS(){ return ORBS; },
  get ORBN(){ return ORBN; },
  get clouds(){ return clouds; },
  get bolt(){ return bolt; },
  set bolt(v){ bolt=v; },
  get time(){ return time; },
  get skyBonk(){ return skyBonk; },
  set skyBonk(v){ skyBonk=v; },
  get skySay(){ return skySay; },
  set skySay(v){ skySay=v; },
  get idleT(){ return idleT; },
  set idleT(v){ idleT=v; },
  get zT(){ return zT; },
  set zT(v){ zT=v; },
  get discoT(){ return discoT; },
  set discoT(v){ discoT=v; },
  get beatT(){ return beatT; },
  set beatT(v){ beatT=v; },
  get CONF(){ return CONF; },
  get slipWas(){ return slipWas; },
  set slipWas(v){ slipWas=v; },
  get ufo(){ return ufo; },
  set ufo(v){ ufo=v; },
  get ufoNext(){ return ufoNext; },
  set ufoNext(v){ ufoNext=v; },
  banner,
  confetti,
  creTick,
  disco,
  discover,
  dust,
  grow,
  padsTick,
  pickTick,
  portalTick,
  pulse,
  saveHero,
  say,
  secretsTick,
  shout,
  skyLim,
  smoke,
  spawn
};
/* Port für systems/quests.js: Auftragsdaten, Welt, Werkstatt, Rätselmaschinen, Oberfläche und Sprache für die Aufträge. Der Auftrag selbst (quest, qShown, qDoneT) bleibt in app/wire.js, weil Zeichnen, Speichern und Tests ihn lesen; geschrieben wird er über Setter. */
const QP={
  get QSKY(){ return QSKY; },
  get realm(){ return realm; },
  get GEAR(){ return GEAR; },
  get QDEEP(){ return QDEEP; },
  get QSCRIPT(){ return QSCRIPT; },
  get QDEF(){ return QDEF; },
  get $(){ return $; },
  get LIFT0(){ return LIFT0; },
  banner,
  canBuild,
  confetti,
  eggLand,
  gearLv,
  ground,
  nextLand,
  nextMach,
  onSnow,
  pulse,
  ri,
  saveHero,
  solidW,
  speak,
  stationY,
  surfaceY
};
/* Port für systems/winter.js: Winterzustand (Schneebälle, Feuerwerk, Figuren, Warteschlange), Welt, Teilchen und Zeichenhelfer für Schneebälle, Feuerwerk, Schneemänner, Pinguine und die Figuren am Schneeberg und am Vulkan. */
const WP={
  get balls(){ return balls; },
  get N(){ return N; },
  get fws(){ return fws; },
  get CONF(){ return CONF; },
  get reduced(){ return reduced; },
  get time(){ return time; },
  get pinT(){ return pinT; },
  set pinT(v){ pinT=v; },
  get pinN(){ return pinN; },
  set pinN(v){ pinN=v; },
  get PENX(){ return PENX; },
  get YETX(){ return YETX; },
  get RIMY(){ return RIMY; },
  get stq(){ return stq; },
  get realm(){ return realm; },
  get manT(){ return manT; },
  set manT(v){ manT=v; },
  confetti,
  disc,
  drawSnowman,
  flX,
  floorAt,
  puff,
  ri,
  shout,
  solidW,
  spawn,
  steam,
  surfaceY
};
/* Port für systems/deep.js: Welt, Tiefe (Maschinen, Planetenkerne, Zonen), Funde, Erkundungsnebel, Leuchtmarken und Oberflächenhelfer für Tiefe, Funde, Nebel und Leuchtmarken. */
const DP={
  get trees(){ return trees; },
  get $(){ return $; },
  get FGT(){ return FGT; },
  get MKMAX(){ return MKMAX; },
  get ZGIFT(){ return ZGIFT; },
  get mhT(){ return mhT; },
  set mhT(v){ mhT=v; },
  get ZN(){ return ZN; },
  get MATON(){ return MATON; },
  get realm(){ return realm; },
  get guide(){ return guide; },
  set guide(v){ guide=v; },
  get time(){ return time; },
  banner,
  bucket,
  campSoon,
  confetti,
  dayAdd,
  drillHead,
  fRow,
  firework,
  fogArr,
  fogSet,
  ground,
  labBadge,
  later,
  marks,
  mkSave,
  pulse,
  qEvent,
  renderAlbum,
  renderEggs,
  rlm,
  saveFinds,
  saveHero,
  say,
  scoop,
  showQuest,
  skyMark,
  solidW,
  spawn,
  speak,
  surfaceY,
  syncOwn,
  tell,
  zoneAt
};
/* Port für render/world.js: Stimmung, Zeit, Bildschirm, Zeichenhelfer, Welt (Maschinen, Türen, Planetenkerne, Leuchtmarken), Tiere, Ufo und Blitz zum Malen der großen Welt und der Tiefe. */
const RP={
  get throws(){ return throws; },
  get nightA(){ return nightA; },
  get MD(){ return MD; },
  get discoT(){ return discoT; },
  get DPR(){ return DPR; },
  get W(){ return W; },
  get H(){ return H; },
  get reduced(){ return reduced; },
  get time(){ return time; },
  get S(){ return S; },
  get CONF(){ return CONF; },
  get INK(){ return INK; },
  get OHOLE(){ return OHOLE; },
  get bolt(){ return bolt; },
  get ufo(){ return ufo; },
  get FX(){ return FX; },
  get PZI(){ return PZI; },
  get MAT(){ return MAT; },
  get CRYH(){ return CRYH; },
  get CRYC(){ return CRYC; },
  get ZN(){ return ZN; },
  get MATON(){ return MATON; },
  circle,
  doorShut,
  drawCres,
  drawDoor,
  emo,
  ground,
  kidScale,
  lerpC,
  marks,
  rr,
  solidW,
  star4,
  stationY,
  surfaceY
};
/* Port für render/winter.js: Zeichenhelfer, Zeit, Bildschirm, Winterzustand (Figuren, Schneebälle, Feuerwerk, Flocken), Lift und Schneeberg zum Malen des Winters. */
const WM={
  get INK(){ return INK; },
  get LIFT(){ return LIFT; },
  get reduced(){ return reduced; },
  get time(){ return time; },
  get LIFT0(){ return LIFT0; },
  get LIFT1(){ return LIFT1; },
  get N(){ return N; },
  get RIMY(){ return RIMY; },
  get IGX(){ return IGX; },
  get balls(){ return balls; },
  get fws(){ return fws; },
  get CONF(){ return CONF; },
  get DPR(){ return DPR; },
  get FLK(){ return FLK; },
  get W(){ return W; },
  get S(){ return S; },
  get H(){ return H; },
  circle,
  emo,
  flX,
  head,
  mix,
  rr,
  surfaceY,
  trackAt
};
/* Drei Stufen: alles an, nur Sprache (ohne Piepen und Klänge), alles aus. Sprache braucht das Kind, Effekte nerven manchmal die Großen. */
try{ const mv=localStorage.getItem(K_MUTE); AU.muted=mv==='1'; AU.fxOff=mv==='s'; }catch(_){}
document.addEventListener('pointerdown',function(/** @type {any} */ e){
  audio(); AU.tapT=performance.now();
  if(e.target&&e.target.closest&&e.target.closest('.btn,.card,.opt,.round,.xb,#batt,#quest,.album button')) sfx('tick');
},true);

/* ---------- Hilfen: Zellen zählen, an einen Ort springen. Die Bau-Aufgaben mit Sternen gibt es nicht mehr (Vereinfachungsplan Schritt 3). ---------- */
/** @param {any} x0 @param {any} x1 @param {any} y0 @param {any} y1 @param {any} fn */ function boxCount(x0,x1,y0,y1,fn){ return boxCountWith(TW,x0,x1,y0,y1,fn); }
/** @param {any} x */ function teleport(x){ return teleportWith(TW,x); }
/* ---------- Funde: In jeder Welt sind 14 Dinge versteckt, bevorzugt solche, die im Album noch fehlen. ---------- */
const FINDS=[
  ['bone','🦴','einen Dino-Knochen','shallow'],['key','🔑','einen alten Schlüssel','shallow'],['bell','🔔','eine Glocke','shallow'],['boot','👢','einen Stiefel','shallow'],
  ['ball','⚽','einen Fußball','tree'],['owl','🦉','eine Eule','tree'],
  ['vase','🏺','eine uralte Vase','deep'],['skull','💀','einen Schädel','deep'],['sword','⚔️','zwei Schwerter','deep'],['turtle','🐢','eine Schildkröte','deep'],
  ['rex','🦖','einen T-Rex','deeper'],['dino','🦕','einen Langhals-Dino','deeper'],['crown','👑','eine Krone','deeper'],['trumpet','🎺','eine Trompete','deeper'],
  ['diamond','💎','einen Riesen-Diamanten','hot'],['dragon','🐉','einen Drachen','hot'],['crystal','🔮','den Kristall vom Erdkern','core'],
  ['bat','🦇','eine Fledermaus','cave'],['spider','🕷️','eine Spinne','cave'],['ghost','👻','ein Gespenst','cave'],['mush','🍄','einen Pilz','cave'],
  ['anchor','⚓','einen Anker','lake'],['octo','🐙','einen Tintenfisch','lake'],['shell','🐚','eine Muschel','pond'],
  ['ufo','🛸','ein UFO','space'],['sat','🛰️','einen Satelliten','space'],['comet','☄️','einen Kometen','space'],['alien','👽','einen Außerirdischen','moon'],
  ['rainbow','🌈','einen Regenbogen','sky'],['unicorn','🦄','ein Einhorn','sky'],
  ['robot','🤖','einen Roboter','volcano'],['trophy','🏆','einen Pokal','house'],['statue','🗿','eine Steinfigur','edge'],['gift','🎁','ein Geschenk','edge']
];
try{ const o=JSON.parse(localStorage.getItem(K_FINDS)||'{}')||{}; ST.found=o.ids||{}; ST.gold=o.gold|0; ST.gems=o.gems|0; }catch(_){ ST.found={}; }
function saveFinds(){ return saveFindsWith(SV); }
/** @param {any} zone @param {any} r */ function placeFind(zone,r){ return placeFindWith(TW,zone,r); }
function hideFinds(){ return hideFindsWith(TW); }
/** @param {any} h */ function findOpen(h){ return findOpenWith(DP,h); }
/** @param {any} x @param {any} y @param {any} r */ function star4(x,y,r){ return star4With(HI,ctx,x,y,r); }
/* Funkeln und Zielpfeil (render/hints.js) */
const HI={
  get S(){ return S; },
  get W(){ return W; },
  get H(){ return H; },
  get reduced(){ return reduced; },
  get time(){ return time; },
  get DPR(){ return DPR; },
  get INK(){ return INK; },
  arrow,
  circle
};
/** @param {any} front @param {any} x0 @param {any} x1 @param {any} y0 @param {any} y1 */ function drawFinds(front,x0,x1,y0,y1){ return drawFindsWith(SC,ctx,front,x0,x1,y0,y1); }
function renderAlbum(){ return renderAlbumWith(TW); }

/* ---------- Speichern: Die ganze Welt liegt als ein Eintrag in der Browser-Datenbank dieses Geräts. ---------- */
/** @param {any} mode @param {any} fn */ function idbDo(mode,fn){ return idbDoWith(ST.diskLock,mode,fn); }
/** @param {any} pre @param {any} pf */ function snapshot(pre,pf){ return snapshotWith(SV,pre,pf); }
function packStart(){ return packStartWith(SV); }
function packStep(){ return packStepWith(SV); }
/** @param {any} manual */ function saveGame(manual){ return saveGameWith(SV,manual); }
/** @param {any} dt */ function autosave(dt){ return autosaveWith(SV,dt); }
/** @param {any} sv */ function restore(sv){ return restoreWith(APP,sv); }

/* ---------- Reisen zwischen den Welten: Die Welt, die man verlässt, wird gespeichert, die neue geladen oder zum ersten Mal erzeugt. ---------- */
let portalT=0, portalOff='', exitHint=false, portO=/** @type {any} */ (null);
/** @param {any} id */ function orbsOf(id){ return orbsOfWith(TW,id); }
function newRealm(){ return newRealmWith(APP); }
/** @param {any} to */ function travel(to){ return travelWith(APP,to); }
/** @param {any} dt */ function portalTick(dt){ return portalTickWith(TW,dt); }

/* ---------- Held: Stufen der Verbesserungen, Bomben aus dem alten Vorrat, Aufträge und Werkstatt-Stand. ---------- */
try{
  const o=JSON.parse(localStorage.getItem(K_HERO)||'null');
  if(o&&o.up){ for(const k in hero.up) hero.up[k]=clamp(o.up[k]|0,0,3); hero.xp=o.xp|0; hero.lvl=Math.max(1,o.lvl|0); hero.own=o.own||{}; hero.pet=''; hero.hat=''; hero.tnt=o.tnt|0; hero.qn=o.qn|0; hero.quest=o.quest||null; hero.day=o.day||'';  hero.eggs=o.eggs|0; hero.trail=!!o.trail; hero.ext=!!o.ext; hero.big=!!o.big; hero.dr=clamp(o.dr|0,0,3); hero.rk=clamp(o.rk|0,0,3); hero.lp=clamp(o.lp|0,0,3); hero.zn=clamp(o.zn|0,0,6); hero.mat=o.mat||{}; hero.mk=o.mk||{}; hero.pz=o.pz||{}; hero.pzn=o.pzn|0; hero.deep=!!o.deep; hero.fin=o.fin|0; if(o.mg>0) hero.mg=o.mg|0; if(typeof o.spr==='string') hero.spr=o.spr; if(o.ub>0) hero.ub=o.ub|0; }
}catch(_){}
const bombs=/** @type {any} */ ([]), pet={x:820,y:0};
function saveHero(){ return saveHeroWith(SV); }
function hudLoot(){ return hudLootWith(CT); }
/* Eine Bombe kostet BOMBE Akku. Bomben aus dem alten Vorrat werden zuerst verbraucht. */
const BOMBE=15, RIESE=375;
/** @param {any} x @param {any} y @param {any} big */ function dropBomb(x,y,big){ return dropBombWith(TW,x,y,big); }
/** @param {any} x @param {any} y @param {any} big */ function blast(x,y,big){ return blastWith(TW,x,y,big); }
/** @param {any} o */ function drawProp(o){ return drawPropWith(SC,ctx,o); }
/** @param {any} mx @param {any} my @param {any} col */ function pointTo(mx,my,col){ return pointToWith(HI,ctx,mx,my,col); }

/* ---------- Aufträge: Immer ein kleines Ziel mit Belohnung. Die ersten sieben führen durch das Spiel. Danach zeigt der Auftrag auf das nächste Ziel
   in der Tiefe oder im Weltraum (Vereinfachungsplan Schritt 3). Ist es noch zu, nennt er das fehlende Gerät und schickt zu den Rätselmaschinen.
   Nur wenn dafür Meistersteine fehlen oder alles erreicht ist, kommt ein Zufallsauftrag. ---------- */
const QSCRIPT=[{type:'quiz',goal:1},{type:'drive',goal:400,veh:'car'},{type:'dig',goal:200},{type:'find',goal:1},{type:'pz',goal:1},{type:'deep',goal:500},{type:'high',goal:2500}];
const VNAME=/** @type {Record<string, any>} */ ({car:'dem Auto',dumper:'dem Kipper',loader:'dem Radlader',tbm:'der Tunnelbohrmaschine'});
const QDEF={
  quiz:{ic:function(){return QI.bolt;},say:function(/** @type {any} */ q){return q.goal>1?'Löse '+q.goal+' Lernaufgaben beim ersten Versuch.':'Tippe auf den Akku und löse eine Lernaufgabe.';},hint:function(){return 'batt';}},
  drive:{ic:function(/** @type {any} */ q){return IC[q.veh];},say:function(/** @type {any} */ q){return 'Fahre ein Stück mit '+VNAME[q.veh]+'.';},hint:function(/** @type {any} */ q){return 'mode-'+q.veh;}},
  dig:{ic:function(){return IC.bagger;},say:function(){return 'Grabe mit dem Bagger. Halte die rote Taste gedrückt.';},hint:function(){return 'mode-bagger';}},
  find:{ic:function(){return QI.gem;},say:function(){return 'Finde etwas Verstecktes. Folge dem grünen Pfeil und grabe dort.';},hint:function(){return 'mode-bagger';}},
  deep:{ic:function(){return IC.tbm;},say:function(/** @type {any} */ q){return 'Bohre dich '+q.goal+' tief in die Erde.';},hint:function(){return 'mode-tbm';}},
  high:{ic:function(){return IC.rocket;},say:function(){return 'Fliege mit der Rakete hoch in den Weltraum.';},hint:function(){return 'mode-rocket';}},
  ride:{ic:function(){return IC.coaster;},say:function(){return 'Fahre eine Runde Achterbahn.';},hint:function(){return 'mode-coaster';}},
  moon:{ic:function(){return QI.mond;},say:function(){return 'Lande auf dem Mond.';},hint:function(){return 'mode-rocket';}},
  core:{ic:function(){return IC.lava;},say:function(){return 'Grabe bis zum glühenden Erdkern.';},hint:function(){return 'mode-tbm';}},
  bomb:{ic:function(){return IC.tnt;},say:function(){return 'Sprenge etwas mit einer Bombe.';},hint:function(){return 'tool-tnt';}},
  ski:{ic:function(){return IC.ski;},say:function(){return 'Fahre Ski auf dem Schneeberg. Der Lift bringt dich hoch.';},hint:function(){return 'mode-ski';}},
  salto:{ic:function(){return IC.ski;},say:function(/** @type {any} */ q){return (q.goal>1?'Mach '+q.goal+' Saltos':'Mach einen Salto')+' mit den Ski. Spring und drück in der Luft die rote Taste.';},hint:function(){return 'mode-ski';}},
  land:{ic:function(){return QI.map;},say:function(){return 'Entdecke ein neues Land. Es liegt rechts hinter dem Schneeberg.';},hint:function(){return 'btn-map';}},
  poke:{ic:function(){return QI.fisch;},say:function(/** @type {any} */ q){return 'Begrüße '+q.goal+' Tiere. Lauf zu ihnen hin oder tippe sie an.';},hint:function(){return 'btn-map';}},
  egg:{ic:function(){return QI.egg;},say:function(){return 'Finde ein goldenes Ei. In jedem Land ist eins versteckt.';},hint:function(){return 'btn-map';}},
  pz:{ic:function(){return QI.lab;},say:function(/** @type {any} */ q){return (q.g?'Für '+GEAR[q.g].art+' braucht Professor Zahnrad noch '+(q.goal>1?q.goal+' Zahnräder. ':'ein Zahnrad. '):'')+(q.goal>1?'Löse '+q.goal+' Rätselmaschinen.':'Löse eine Rätselmaschine.')+' Über ihnen schwebt ein Zahnrad. Folge dem grünen Pfeil.';},hint:function(){return 'btn-lab';}},
  zone:{ic:function(/** @type {any} */ q){return qEmo(ZN[q.z].e);},say:function(/** @type {any} */ q){return 'Entdecke '+ZN[q.z].n+'. Fahr mit dem Aufzug so tief du kannst und bohr dich weiter nach unten.';},hint:function(){return 'mode-tbm';}},
  orb:{ic:function(/** @type {any} */ q){return qEmo(QSKY[q.k][1]);},say:function(/** @type {any} */ q){return QSKY[q.k][2];},hint:function(){return 'mode-rocket';}},
  make:{ic:function(/** @type {any} */ q){return qEmo(GEAR[q.g].e);},say:function(/** @type {any} */ q){return 'Du hast alles für '+GEAR[q.g].art+'. Geh zur Werkstatt und lass Professor Zahnrad bauen.';},hint:function(){return 'btn-lab';}},
};
/** @param {any} e */ function qEmo(e){ return qEmoWith(HU,e); }
/* Die Kette: Zonen mit der nötigen Bohrerstufe, Ziele im Weltraum mit der nötigen Raketenstufe, ganz unten der Erdkern mit Schutz Stufe 3.
   Besuchte Weltraumziele merkt sich hero.mk.o als Bitmaske (neu, fehlt in alten Spielständen; dort zählen ST.orbGot, hero.fin und hero.rk). */
const QDEEP=[[1,0],[2,0],[3,1],[4,1],[5,2],[6,3]];
const QSKY=/** @type {Record<string, any>} */ ({moon:[1,'🌙','Lande mit der Rakete auf dem Mond.',0],stn:[2,'🛰️','Flieg mit der Rakete über den Mond hinaus und lande auf der Raumstation.',1],
  ice:[4,'🧊','Flieg mit der Rakete weit hinauf und lande auf dem Eisplaneten.',2],jun:[8,'🟣','Flieg mit der Rakete weit hinauf und lande auf dem Blubberplaneten.',2],
  gate:[16,'🌀','Flieg mit der Rakete bis zum Sternentor am Ende des Weltraums.',3]});
/** @param {any} k */ function skyMark(k){ return skyMarkWith(QP,k); }
/** @param {any} html @param {any} ms */ function banner(html,ms){ return bannerWith(HU,html,ms); }
/** @param {any} type @param {any} n */ function qEvent(type,n){ return qEventWith(QP,type,n); }
function newQuest(){ return newQuestWith(QP); }
/** @param {any} talk */ function showQuest(talk){ return showQuestWith(QP,talk); }
function questPoint(){ return questPointWith(QP); }
/** @param {any} dt */ function questTick(dt){ return questTickWith(QP,dt); }
function postMax(){ return postMaxWith(HU); }

const OVS=Array.prototype.slice.call(document.querySelectorAll('.ov,#quiz,#pz'));
function uiOpen(){ return uiOpenWith(HU); }
function syncSound(){ return syncSoundWith(HU); }

/* ---------- Winter: Ski, Lift, Schneebälle, Schneemänner, Pinguine, Feuerwerk, Drachenflug und die Geschichte vom Hick im Berg ---------- */
const FLX=5892, HAREX=6885, YETX=7052, IGX=7128, LIFT0=5790, LIFT1=6935, PENX=5952, RIMY=Math.min(ground(VOLC-92),ground(VOLC+92));
const balls=/** @type {any} */ ([]), fws=/** @type {any} */ ([]), stq=/** @type {any} */ ([]), FLK=/** @type {any} */ ([]);
for(let i=0;i<70;i++) FLK.push([Math.random(),Math.random(),.6+Math.random()*1.6,22+Math.random()*30,Math.random()*TAU]);
let sayT=0, swishT=0, manT=0, pinT=-9, pinN=0;
const N=/** @type {Record<string, any>} */ ({hare:{x:HAREX,y:0},yeti:{x:YETX,y:0,hits:0,laugh:0,roll:0,hick:6,hop:0},fau:{x:CAVE[0],y:CAVE[1]+30,face:-1},mama:{up:0},pen:[]});
for(let i=0;i<6;i++) N.pen.push({hx:PENX+i*15,x:PENX+i*15,y:0,vx:0,vy:0,rot:0,vr:0,s:0,t:0});
const LIFT=(function(){
  const raw=[[LIFT0,msurf(LIFT0)-62]];
  for(let x=5860;x<=6900;x+=65) raw.push([x,msurf(x)-94]);
  raw.push([LIFT1,msurf(LIFT1)-62]);
  const T=makeTrack(raw,false); T.lift=true; return T;
})();

/** @param {any} x @param {any} y @param {any} n */ function puff(x,y,n){ return puffWith(HU,x,y,n); }
/** @param {any} x @param {any} y @param {any} s @param {any} col */ function shout(x,y,s,col){ return shoutWith(HU,x,y,s,col); }
/** @param {any} e @param {any} x @param {any} y @param {any} sz */ function emo(e,x,y,sz){ return emoWith(SC,ctx,e,x,y,sz); }
function flX(){ return flXWith(HU); }

/** @param {any} who @param {any} text */ function say(who,text){ return sayWith(HU,who,text); }
/** @param {any} sec @param {any} fn */ function later(sec,fn){ return laterWith(HU,sec,fn); }
/** @param {any} lines @param {any} done */ function tell(lines,done){ return tellWith(HU,lines,done); }
function reward(){ return rewardWith(HU); }

/* ---------- Lift ---------- */
function nearLift(){ return nearLiftWith(PL); }
function rideLift(){ return rideLiftWith(PL); }
/** @param {any} dt */ function liftRide(dt){ return liftRideWith(PL,dt); }

function onSnow(){ return onSnowWith(VH); }
/* ---------- Ski: ◀ ▶ anschieben, ▼ bremsen, ▲ Düse, rote Taste springt und macht in der Luft einen Salto ---------- */
/** @param {any} dt @param {any} ix @param {any} u @param {any} d */ function updSki(dt,ix,u,d){ return updSkiWith(VH,dt,ix,u,d); }
function skiAct(){ return skiActWith(VH); }

/* ---------- Drachenflug auf Mama Glut: fliegt frei in alle Richtungen, die rote Taste spuckt Feuer und schmilzt Schnee ---------- */
/** @param {any} dt @param {any} ix @param {any} u @param {any} d */ function updDragon(dt,ix,u,d){ return updDragonWith(VH,dt,ix,u,d); }

/* ---------- Schneebälle ---------- */
/** @param {any} tx @param {any} ty @param {any} from */ function throwBall(tx,ty,from){ return throwBallWith(WP,tx,ty,from); }

/* ---------- Feuerwerk ---------- */
/** @param {any} x @param {any} y */ function firework(x,y){ return fireworkWith(WP,x,y); }
/** @param {any} x @param {any} y @param {any} c */ function burst(x,y,c){ return burstWith(WP,x,y,c); }

/* ---------- Schneemänner zum Hinstellen. Sie winken, wenn der Held kommt, und schmelzen neben Feuer und Lava. ---------- */
/** @param {any} x */ function addMan(x){ return addManWith(WP,x); }
/** @param {any} o */ function drawMan(o){ return drawManWith(WP,o); }

/* ---------- Pinguine: Sie stehen unten an der Piste wie Kegel. Wer hineinsaust, lässt sie fliegen. ---------- */
/** @param {any} p @param {any} vx */ function pinFly(p,vx){ return pinFlyWith(WP,p,vx); }

/* ---------- Die Figuren am Schneeberg und am Vulkan. Die Geschichte gibt es nicht mehr (Vereinfachungsplan Schritt 3), sie stehen so da wie nach ihrem Ende. ---------- */
function yetiHit(){ return yetiHitWith(WP); }

function stEnter(){ return stEnterWith(WP); }
function syncOwn(){ return syncOwnWith(HU); }
/* ---------- Winter malen ---------- */
/** @param {any} x @param {any} y @param {any} s @param {any} nose @param {any} wave @param {any} hat @param {any} sad */ function drawSnowman(x,y,s,nose,wave,hat,sad){ return drawSnowmanWith(WM,ctx,x,y,s,nose,wave,hat,sad); }
/** @param {any} x @param {any} y @param {any} s @param {any} face @param {any} warm @param {any} flap @param {any} rider */ function drawDragon(x,y,s,face,warm,flap,rider){ return drawDragonWith(WM,ctx,x,y,s,face,warm,flap,rider); }
/** @param {any} x @param {any} y @param {any} occ */ function drawGondola(x,y,occ){ return drawGondolaWith(WM,ctx,x,y,occ); }
/** @param {any} x @param {any} y @param {any} ang @param {any} face @param {any} brake @param {any} air */ function drawSkier(x,y,ang,face,brake,air){ return drawSkierWith(WM,ctx,x,y,ang,face,brake,air); }
function drawRoll(){ return drawRollWith(WM,ctx); }
/** @param {any} x0 @param {any} x1 */ function drawWinter(x0,x1){ return drawWinterWith(WM,ctx,x0,x1); }
function drawFront(){ return drawFrontWith(WM,ctx); }
function drawSnowfall(){ return drawSnowfallWith(WM,ctx); }

/* ---------- Leben in der großen Welt: Tiere, Fundsachen, Sprungpilze, goldene Eier, Schätze, Planeten, U-Boot, Karte und versteckte Späße ---------- */
const PETS={dog:'🐕',cat:'🐈',dragon:'🐉',chick:'🐥',dino:'🦕',rex:'🦖',uni:'🦄',ghost:'👻',robot:'🤖',ufo:'🛸',alien:'👽',sala:'🦎'}, EHAT={cap:'🧢',grad:'🎓',helm:'⛑️'};
/* Belohnungen für goldene Eier: Anzahl, Art, Kennung, Name */
/* Haustiere und Hüte gibt es nicht mehr (Vereinfachungsplan Schritt 2). Für goldene Eier bleibt die Regenbogen-Spur. */
const WEAR=[[5,'trail','trail','eine Regenbogen-Spur']];
const ORBN=['Du bist auf dem Käsemond gelandet! Hier wohnen die Mäuse.','Ein Planet aus Keks! Bitte nicht alles aufessen.','Der Disco-Planet! Hier tanzen alle.','Hilfe, der Planet guckt dich an! Das ist Glubschi.'];
/* Die vier kleinen Planeten. Zu jeder Art gibt es mehrere Planeten am Himmel, die alle in dieselbe kleine Welt führen. */
[['cheese',19,[[250,200,90],[200,120,60],['🪨','den Käsefels'],['🧀','das warme Käsegestein'],['🐭','die Mäusehöhlen'],['🕳️','die Käselöcher'],['💎','die Kristallkäsehallen'],['🫕','den Fonduekern']]],
 ['cookie',20,[[150,100,60],[120,70,50],['🍪','den Keksboden'],['🍫','die Schokoschicht'],['🥐','die Krümelhöhlen'],['🍬','die Zuckergrotten'],['🍭','die Bonbonhallen'],['🍯','den Karamellkern']]],
 ['disco',21,[[70,40,120],[150,40,120],['🔊','den Bassfels'],['✨','die Glitzerschicht'],['🕺','die Tanzhöhlen'],['💡','die Lichtgrotten'],['🪞','die Spiegelhallen'],['🌟','den Funkelkern']]],
 ['eye',22,[[170,90,130],[150,60,80],['👁️','den Glubschfels'],['👀','die Glotzschicht'],['😵','die Augenhöhlen'],['😉','die Zwinkergrotten'],['🦋','die Wimpernhallen'],['⚫','den Pupillenkern']]]].forEach(function(/** @type {any} */ q,k){
  const c=q[2];
  RLM[q[0]]={e:BT[q[1]].e,n:'diesen kleinen Planeten',w:12000,salt:404+k,lands:[q[1]],exit:-2600,small:k,
    orbs:function(){ return ORBS.filter(function(/** @type {any} */ o){ return o.i&&o.k===k; }); },
    pal:{deep:c[0],hot:c[1],z:[[c[0],BT[q[1]].cg,[30,20,40]],[c[1],BT[q[1]].ce,[40,20,20]],[BT[q[1]].cr,BT[q[1]].cg,[20,20,40]],[[130,40,30],[210,90,50],[40,10,8]]]},
    zn:c.slice(2), mat:[['fe',5,1],['pi',3,3]],
    zc:[null,null,null,BT[q[1]].fauna[0],null,BT[q[1]].fauna[1],['🐲','sit',1,'FAUCH!','',26]],
    lk:[0,0,0,WATER,0,WATER,LAVA],
    hello:ORBN[k]+' Diese kleine Welt ist rund. Lauf einmal ganz herum! Zum Heimflug flieg mit der Rakete ganz hoch hinauf.'};
});
const NIGHT_T=[10,14,44], NIGHT_B=[40,40,96], MD={st:[84,191,230],sb:[212,244,238],h1:'#9bd8c4',h2:'#74c493',nl:0,w1:'rgba(48,140,224,.74)',w2:'rgba(132,204,246,.8)'};
const EGGSVG='<svg viewBox="0 0 24 24" aria-hidden="true">'+QI.egg+'</svg>';
let eruT=40, eruOn=0;
let skySay=0, ufo=/** @type {any} */ (null), ufoNext=20, skyRb=0, tkN=0, tkT=0, nightOn=false, nightA=0, discoT=0, beatT=0, keySeq='', dTaps=/** @type {any} */ ([]), idleT=0, zT=0, skyBonk=0, bolt=/** @type {any} */ (null), mapPg=0, slipWas=false;


/* ---------- Tiere ---------- */
/** @param {any} c @param {any} tap */ function creHit(c,tap){ return creHitWith(CR,c,tap); }
/** @param {any} dt */ function creTick(dt){ return creTickWith(CR,dt); }
/** @param {any} x0 @param {any} x1 @param {any} y0 @param {any} y1 */ function drawCres(x0,x1,y0,y1){ return drawCresWith(CR,ctx,x0,x1,y0,y1); }

/* ---------- Fundsachen: Jede macht etwas anderes mit dem Helden. ---------- */
/** @param {any} dt */ function pickTick(dt){ return pickTickWith(FP,dt); }
function padsTick(){ return padsTickWith(FP); }
function secretsTick(){ return secretsTickWith(FP); }
function sonarTarget(){ return sonarTargetWith(TW); }
/** @param {any} b */ function discover(b){ return discoverWith(TW,b); }
/** @param {any} n */ function disco(n){ return discoWith(TW,n); }
function pups(){ return pupsWith(TW); }
/** @param {any} k */ function keyTap(k){ return keyTapWith(TW,k); }
/** @param {any} c */ function rainCloud(c){ return rainCloudWith(TW,c); }
/** @param {any} tr */ function shakeTree(tr){ return shakeTreeWith(TW,tr); }
/** @param {any} sx @param {any} sy */ function tapWorld(sx,sy){ return tapWorldWith(TW,sx,sy); }

/* ---------- U-Boot: fährt frei durchs Wasser, die rote Taste ist das Sonar und zeigt zum nächsten Geheimnis. ---------- */
/** @param {any} dt @param {any} ix @param {any} u @param {any} d */ function updSub(dt,ix,u,d){ return updSubWith(VH,dt,ix,u,d); }
/* Heißluftballon: Hoch heizt, dann steigt er. Ohne Heizen sinkt er langsam, Runter lässt Luft ab. Der Wind treibt ihn sanft, mit Links und Rechts lenkt man nur ein wenig. Höher als die Wolken kommt er nicht, die Luft wird zu dünn. */
const BALLOON_TOP=-1250;
/** @param {any} dt @param {any} ix @param {any} u @param {any} d */ function updBalloon(dt,ix,u,d){ return updBalloonWith(VH,dt,ix,u,d); }
/* Hubschrauber: steht in der Luft still, wenn man nichts drückt. Mit der Aktionstaste hängt er ein geparktes Fahrzeug unter sich an den Haken und lässt es wieder los. So kommt das U-Boot zum Meer und der Bagger auf den Berg. */
/* Port für systems/player/vehicles.js: Fahrzeuge (Bagger, Radlader, Kipper, Bohrer, Auto, Flugzeug, Rakete, Achterbahn, Ski, Drache, U-Boot, Ballon, Hubschrauber, Boot, Kletterkäfer). heliLoad bleibt hier, weil update, setMode, Laden und Zeichnen ihn lesen; geschrieben wird er über den Setter. */
const VH={
  get shake(){ return shake; },
  set shake(v){ shake=v; },
  get swishT(){ return swishT; },
  set swishT(v){ swishT=v; },
  get trees(){ return trees; },
  get time(){ return time; },
  get reduced(){ return reduced; },
  get BALLOON_TOP(){ return BALLOON_TOP; },
  bucket,
  colTop,
  drillHead,
  dust,
  floorAt,
  grav,
  liftRide,
  mover,
  nearLift,
  puff,
  pulse,
  putUp,
  qEvent,
  rideLift,
  rot,
  say,
  scoop,
  shellOk,
  shout,
  smoke,
  solidW,
  spawn,
  steam,
  syncUI,
  trackAt
};
/** @param {any} dt @param {any} ix @param {any} u @param {any} d */ function updHeli(dt,ix,u,d){ return updHeliWith(VH,dt,ix,u,d); }
function heliHook(){ return heliHookWith(VH); }
function heliDrop(){ return heliDropWith(VH); }
function boatWet(){ return boatWetWith(VH); }
/** @param {any} dt @param {any} ix @param {any} u @param {any} d */ function updBoat(dt,ix,u,d){ return updBoatWith(VH,dt,ix,u,d); }
/** @param {any} dt @param {any} ix @param {any} u @param {any} d */ function updBug(dt,ix,u,d){ return updBugWith(VH,dt,ix,u,d); }
/* Seilrutsche: Mit dem Werkzeug zieht man ein Seil von einem Punkt zum anderen. Am oberen Ende hängt man sich mit der Aktionstaste dran und saust hinunter. Rutschen kostet keinen Akku, nur das Spannen. */
const ZIPMAX=8;
/** @param {any} z */ function zipOk(z){ return zipOkWith(PL,z); }
/** @param {any} x0 @param {any} y0 @param {any} x1 @param {any} y1 */ function zipAdd(x0,y0,x1,y1){ return zipAddWith(PL,x0,y0,x1,y1); }
function zipNear(){ return zipNearWith(PL); }
/** @param {any} x0 @param {any} x1 */ function drawZips(x0,x1){ return drawZipsWith(VR,ctx,x0,x1); }
/* Schaufel und Spitzhacke: zu Fuß graben, ohne Akku. Die Schaufel ist schnell, schafft aber nur Erde, Sand und Schnee. Die Spitzhacke schafft auch Fels und Eis, nur langsamer. Harte Schichten bleiben wie beim Bagger dem Bohrer vorbehalten. Aktionstaste gräbt in die Richtung, die man drückt: nach vorn, oben, unten oder schräg. */
const HANDT={shovel:1,pick:1,bow:1}, DIGT={shovel:1,pick:1}, SOFT={4:1,14:1};
/** @param {any} wx @param {any} wy */ function handDig(wx,wy){ return handDigWith(PL,wx,wy); }
/** @param {any} wx @param {any} wy */ function shoot(wx,wy){ return shootWith(MP,wx,wy); }
/** @param {any} wx @param {any} wy @param {any} r */ function monStrike(wx,wy,r){ return monStrikeWith(MP,wx,wy,r); }
/* Sternwarte: Zwischen Missionsbrett und Zielscheiben steht ein Fernrohr. Ein Blick hinein zeigt ein Sternbild. Wie viele Sterne hat es? Drei große Zahlen zum Antippen. Bei einem Fehler zählt das Fernrohr die Sterne laut vor. Zahlenraum aus dem Schulstand. */
const SCOPEX=1450;
/* Spielen in der Welt (systems/play.js) */
const TW={
  get LOG(){ return LOG; },
  trees,
  clouds,
  FINDS,
  get $(){ return $; },
  RLM,
  get exitHint(){ return exitHint; },
  set exitHint(v){ exitHint=v; },
  get portalOff(){ return portalOff; },
  set portalOff(v){ portalOff=v; },
  get portO(){ return portO; },
  set portO(v){ portO=v; },
  get portalT(){ return portalT; },
  set portalT(v){ portalT=v; },
  BOMBE,
  RIESE,
  bombs,
  get shake(){ return shake; },
  set shake(v){ shake=v; },
  get discoT(){ return discoT; },
  set discoT(v){ discoT=v; },
  get beatT(){ return beatT; },
  set beatT(v){ beatT=v; },
  get idleT(){ return idleT; },
  set idleT(v){ idleT=v; },
  get keySeq(){ return keySeq; },
  set keySeq(v){ keySeq=v; },
  get dTaps(){ return dTaps; },
  set dTaps(v){ dTaps=v; },
  get time(){ return time; },
  get skyRb(){ return skyRb; },
  set skyRb(v){ skyRb=v; },
  get bolt(){ return bolt; },
  set bolt(v){ bolt=v; },
  get W(){ return W; },
  get H(){ return H; },
  get S(){ return S; },
  get nightOn(){ return nightOn; },
  set nightOn(v){ nightOn=v; },
  get tkN(){ return tkN; },
  set tkN(v){ tkN=v; },
  get tkT(){ return tkT; },
  set tkT(v){ tkT=v; },
  N,
  SCOPEX,
  FX,
  banner,
  bore,
  burn,
  confetti,
  creHit,
  deepTap,
  flX,
  grow,
  hudLoot,
  paintPay,
  pulse,
  pinFly,
  postMax,
  puff,
  qEvent,
  renderEggs,
  rlm,
  say,
  setMode,
  shout,
  shuffle,
  smoke,
  spawn,
  speak,
  toWorld,
  travel,
  uiOpen,
  yetiHit
};
function nearScope(){ return nearScopeWith(TW); }
function scopeOpen(){ return scopeOpenWith(TW); }
/** @param {any} cnt */ function scopeRender(cnt){ return scopeRenderWith(TW,cnt); }
/** @param {any} v */ function scopePick(v){ return scopePickWith(TW,v); }
$('scope-b').addEventListener('click',function(/** @type {any} */ e){ const b=e.target.closest('[data-sc]'); if(!b) return; if(b.dataset.sc==='next') scopeOpen(); else scopePick(+b.dataset.sc); });
/** @param {any} x0 @param {any} x1 */ function drawScope(x0,x1){ return drawScopeWith(SC,ctx,x0,x1); }
function drawHandTool(){ return drawHandToolWith(VR,ctx); }
function sonar(){ return sonarWith(TW); }
/** @param {any} x @param {any} y @param {any} ang @param {any} face @param {any} occ */ function drawSub(x,y,ang,face,occ){ return drawSubWith(VR,ctx,x,y,ang,face,occ); }

/** @param {any} x @param {any} y @param {any} ang @param {any} occ @param {any} heat */ function drawBalloon(x,y,ang,occ,heat){ return drawBalloonWith(VR,ctx,x,y,ang,occ,heat); }

/** @param {any} x @param {any} y @param {any} ang @param {any} face @param {any} occ @param {any} spin */ function drawHeli(x,y,ang,face,occ,spin){ return drawHeliWith(VR,ctx,x,y,ang,face,occ,spin); }

/** @param {any} x @param {any} y @param {any} ang @param {any} face @param {any} occ @param {any} wind */ function drawBoat(x,y,ang,face,occ,wind){ return drawBoatWith(VR,ctx,x,y,ang,face,occ,wind); }

/** @param {any} x @param {any} y @param {any} ang @param {any} face @param {any} occ @param {any} run */ function drawBug(x,y,ang,face,occ,run){ return drawBugWith(VR,ctx,x,y,ang,face,occ,run); }

/* ---------- Stimmung: Jedes Land färbt Himmel, Hügel und Wasser. Nachts wird es dunkel. ---------- */
function mood(){ return moodWith(RP); }
function drawMood(){ return drawMoodWith(RP,ctx); }

/* ---------- Die große Welt malen ---------- */
/** @param {any} tr @param {any} x @param {any} y @param {any} h @param {any} s */ function drawFlora(tr,x,y,h,s){ return drawFloraWith(RP,ctx,tr,x,y,h,s); }
const OHOLE=[[-.4,-.3,.2],[.3,-.45,.13],[.45,.1,.22],[-.1,.35,.16],[-.55,.25,.11],[.1,-.05,.09]];
/** @param {any} o */ function drawOrb(o){ return drawOrbWith(RP,ctx,o); }
/** @param {any} x0 @param {any} x1 @param {any} y0 @param {any} y1 */ function drawWorldBack(x0,x1,y0,y1){ return drawWorldBackWith(RP,ctx,x0,x1,y0,y1); }
function drawWorldFront(){ return drawWorldFrontWith(RP,ctx); }
/* Fahrzeuge und Held malen (render/vehicles.js) */
const VR={
  get INK(){ return INK; },
  EHAT,
  FX,
  get time(){ return time; },
  get reduced(){ return reduced; },
  pointers,
  HANDT,
  circle,
  colTop,
  emo,
  kidScale,
  rr,
  toWorld
};

/* ---------- Karte zum Reisen und die Belohnungen für goldene Eier ---------- */
function renderMap(){ return renderMapWith(LM); }
/* ---------- Erkundungskarte: Ein Querschnitt der Welt. Sichtbar ist nur, wo man schon war; die Lampe deckt mehr auf. ---------- */
const FGT=40, FGW=Math.ceil(GX/FGT), FGH=Math.ceil(GY/FGT), FOG={};
/* Unter Tage (systems/zones.js) */
const ZO={
  FGT,
  FGH,
  get K_FOG(){ return K_FOG; },
  FOG,
  FGW,
  get ZN(){ return ZN; },
  get time(){ return time; },
  get klT(){ return klT; },
  set klT(v){ klT=v; },
  get shake(){ return shake; },
  set shake(v){ shake=v; },
  get klS(){ return klS; },
  set klS(v){ klS=v; },
  get klN(){ return klN; },
  set klN(v){ klN=v; },
  get DOORPZ(){ return DOORPZ; },
  get $(){ return $; },
  trees,
  get guide(){ return guide; },
  set guide(v){ guide=v; },
  get dkA(){ return dkA; },
  set dkA(v){ dkA=v; },
  get GEAR(){ return GEAR; },
  get GEARK(){ return GEARK; },
  get labHi(){ return labHi; },
  set labHi(v){ labHi=v; },
  get K_MARKS(){ return K_MARKS; },
  banner,
  campSoon,
  canBuild,
  confetti,
  dayAdd,
  later,
  marks,
  openLab,
  openMine,
  openQuiz,
  pulse,
  get pzOpen(){ return pzOpen; },
  say,
  scanMobile,
  shout,
  spawn
};
/** @param {any} y */ function fRow(y){ return fRowWith(ZO,y); }
function fogKey(){ return fogKeyWith(ZO); }
function fogArr(){ return fogArrWith(ZO); }
/** @param {any} a @param {any} tx @param {any} ty */ function fogSet(a,tx,ty){ return fogSetWith(ZO,a,tx,ty); }
/** @param {any} a @param {any} tx @param {any} ty */ function fogHas(a,tx,ty){ return fogHasWith(ZO,a,tx,ty); }
/** @param {any} a */ function fogSeed(a){ return fogSeedWith(ZO,a); }
function fogSave(){ return fogSaveWith(ZO); }
setInterval(fogSave,15000);
document.addEventListener('visibilitychange',function(){ if(document.hidden) fogSave(); });
const FCOL=['','#ff6a1f','#ffb02e','#3a8fe0','#8a5a35','#7a7a84','#bfe8ff','#8a5a2b','#2b2b36','#4d4660','#8c3a2a','#ff3d00','#f2c84b','#61d6e8','#ffffff','#e8d6b0','#c2401a'];
function renderFog(){ return renderFogWith(LM); }
/** @param {any} e */ function mapClick(e){ return mapClickWith(LM,e); }
function renderEggs(){ return renderEggsWith(LM); }
/** @param {any} e */ function eggClick(e){ return eggClickWith(LM,e); }

/* ---------- Tiefe und Höhe: Unter dem heißen Gestein liegen vier neue Zonen, getrennt durch harte Schichten. Über dem Mond geht der Weltraum weiter.
   Bohrer, Rakete, Lampe und Schutz werden in der Werkstatt stufenweise besser. Dafür braucht es Zahnräder aus den Rätselmaschinen und ab Stufe 2 Meistersteine. ---------- */
QI.lab='<path d="M14.5 3a5 5 0 0 0-4.6 6.9L3.6 16.2a2.3 2.3 0 0 0 3.2 3.2l6.300-6.300A5 5 0 0 0 20 8.500l-3 3-3.500-1-1-3.500 3-3z" fill="#9aa7b4" '+S1+' stroke-width="1.6"/><circle cx="5.300" cy="17.700" r="1" fill="'+K+'"/>';
AI.lab='<path d="M14.5 3a5 5 0 0 0-4.6 6.9L3.6 16.2a2.3 2.3 0 0 0 3.2 3.2l6.300-6.300A5 5 0 0 0 20 8.500l-3 3-3.500-1-1-3.500 3-3z" fill="currentColor"/>';
AI.pz='<path d="M8.300 9a3.700 3.700 0 1 1 5.600 3.200c-1.200.7-1.900 1.500-1.900 2.800" stroke="currentColor" stroke-width="3.200" fill="none" stroke-linecap="round"/><circle cx="12" cy="19.500" r="2" fill="currentColor"/>';
/* Stationen vom Aufzug, von oben nach unten */
const ZN=[
  {e:'🏠',n:'dein Zuhause',need:''},
  {e:'⛏️',n:'das Tiefengestein',s:'Tiefengestein',row:412,need:'Bohr dich mit der Tunnelbohrmaschine nach unten, bis das Gestein dunkel wird.'},
  {e:'♨️',n:'das heiße Gestein',s:'Heißes Gestein',row:586,need:'Bohr dich mit der Tunnelbohrmaschine nach unten, bis das Gestein rot wird.'},
  {e:'🍄',n:'die Pilzgrotten',s:'Pilzgrotten',row:700,need:'Sie liegen unter der rostroten Schicht. Dafür brauchst du den Bohrer Stufe 1.'},
  {e:'🦕',n:'die Urzeit-Höhlen',s:'Urzeit-Höhlen',row:1010,need:'Sie liegen unter den Pilzgrotten. Dafür brauchst du den Bohrer Stufe 1.'},
  {e:'🔮',n:'die Kristalltiefen',s:'Kristalltiefen',row:1360,need:'Sie liegen unter der lila Schicht. Dafür brauchst du den Bohrer Stufe 2.'},
  {e:'🌋',n:'das Lavameer',s:'Lavameer',row:1710,need:'Es liegt unter der schwarzen Schicht. Dafür brauchst du den Bohrer Stufe 3.'}
];
/* Werkstatt-Zählstand: Bild, Name, Mehrzahl, wo man es bekommt */
const MAT={
  ms:['💠','Meisterstein','Meistersteine','Meistersteine bekommst du, wenn eine Aufgabe richtig gut sitzt: Wenn du sie an verschiedenen Tagen immer wieder richtig weißt. Auf der Rechentafel siehst du, welche schon fast so weit sind.'],
  pk:['🪐','Planetenkern','Planetenkerne','Planetenkerne liegen ganz unten in den großen Planeten, unter der schwarzen Schicht: einer im Mond, einer im Eisplaneten und einer im Blubberplaneten. Dafür brauchst du den Bohrer Stufe 3.'],
  zr:['⚙️','Zahnrad','Zahnräder','Zahnräder bekommst du, wenn du eine Rätselmaschine löst. Über jeder schwebt ein Zahnrad.'],
};
/* Eisen, Mondsteine und die anderen Bauteile gibt es nicht mehr (Vereinfachungsplan Schritt 2). Sie bleiben in der Weltliste MATS,
   damit die Welt gleich entsteht, werden aber weder gezeigt noch eingesammelt. Gesammelte Stücke bleiben im Spielstand liegen. Planetenkerne bleiben als Fund. */
const MATK=['zr','ms','pk'], MATON={pk:1};
/* Die Geräte und ihre Preise: nur Zahnräder (aus Rätseln) und Meistersteine (aus gemeisterten Aufgaben), Vereinfachungsplan Schritt 2. */
const GEAR=/** @type {Record<string, any>} */ ({
  dr:{e:'⛏️',n:'Bohrer',art:'den Bohrer',rc:[{zr:3},{zr:6,ms:2},{zr:9,ms:5}],
    what:['Er kommt dann durch die rostrote Schicht. Darunter liegen die Pilzgrotten.','Er kommt dann durch die lila Schicht. Darunter liegen die Kristalltiefen.','Er kommt dann durch die schwarze Schicht. Darunter liegt das Lavameer.'],
    done:['Der Eisenbohrer ist fertig! Jetzt kommst du durch die rostrote Schicht unter dem heißen Gestein.','Der Sternenbohrer ist fertig! Jetzt kommst du durch die lila Schicht unter den Urzeit-Höhlen.','Der Kristallbohrer ist fertig! Jetzt kommst du durch die schwarze Schicht bis zum Lavameer.']},
  rk:{e:'🚀',n:'Rakete',art:'die Rakete',rc:[{zr:3},{zr:5,ms:1},{zr:8,ms:3}],
    what:['Sie fliegt dann höher als der Mond, bis zu den Felsbrocken.','Sie fliegt dann bis zu den fernen Planeten.','Sie fliegt dann bis zum Sternentor am Ende des Weltraums.'],
    done:['Die Rakete ist stärker! Sie fliegt jetzt bis zu den Felsbrocken über dem Mond.','Die Rakete ist noch stärker! Sie fliegt jetzt bis zu den fernen Planeten.','Die Rakete ist fertig! Sie fliegt jetzt bis zum Sternentor.']},
  lp:{e:'🔦',n:'Lampe',art:'die Lampe',rc:[{zr:1},{zr:2},{zr:4}],
    what:['Sie leuchtet dann weiter.','Sie leuchtet dann noch weiter.','Dann ist es unter der Erde überall hell.'],
    done:['Die Lampe leuchtet jetzt weiter.','Die Lampe leuchtet jetzt noch weiter.','Die Sonnenlampe ist fertig! Jetzt ist es unter der Erde überall hell.']}
});
/* Schutz kam früher vom Markt und hat seine Stufe in hero.up.heat. Er kostet nur Zahnräder (Vereinfachungsplan Schritt 2). */
GEAR.hs={e:'🛡️',n:'Schutz',art:'den Schutz',rc:[{zr:2},{zr:3},{zr:4}],
  what:['Dann tut dir Feuer nichts mehr.','Dann tut dir Lava nichts mehr.','Dann tut dir der glühende Erdkern nichts mehr.'],
  done:['Der Schutz ist fertig! Feuer tut dir jetzt nichts mehr.','Der Schutz ist stärker! Lava tut dir jetzt nichts mehr.','Der Schutz ist ganz stark! Jetzt tut dir sogar der Erdkern nichts mehr.']};
const GEARK=['dr','rk','lp','hs'];
/** @param {any} g */ function gearLv(g){ return gearLvWith(ZO,g); }
/** @param {any} g @param {any} v */ function gearSet(g,v){ return gearSetWith(ZO,g,v); }
let guide=/** @type {any} */ (null), klT=0, klS=0, klN=0, labHi=false, dkA=0, mhT=0, liftBusy=false;
const dkc=document.createElement('canvas'), dkx=dkc.getContext('2d');

/** @param {any} k */ function stationY(k){ return stationYWith(ZO,k); }
/** @param {any} x @param {any} y */ function zoneAt(x,y){ return zoneAtWith(ZO,x,y); }
/** @param {any} i */ function shellOk(i){ return shellOkWith(ZO,i); }

/* ---------- Wissenstüren: Tief unten liegen Schatzkammern mit fester Wand. Die Tür geht auf, wenn man drei Lernaufgaben richtig löst.
   Sie haben eine eigene Zufallsreihe, damit sich an allem anderen nichts ändert. ---------- */
/** @param {any} v */ function doorCols(v){ return doorColsWith(ZO,v); }
/** @param {any} v */ function doorShut(v){ return doorShutWith(ZO,v); }
function nearDoor(){ return nearDoorWith(ZO); }
/* Jede zweite Tür ist eine Rätseltür: Statt drei Aufgaben öffnet sie ein Rätsel, eine Stufe kniffliger als sonst. Das Zeichen an der Tür verrät vorher, welches. */
const DOORPZ=['muster','spiegel','waage','robo','stern'];
/** @param {any} v */ function doorPz(v){ return doorPzWith(ZO,v); }
/** @param {any} v */ function doorAsk(v){ return doorAskWith(ZO,v); }
/** @param {any} v */ function doorOpen(v){ return doorOpenWith(ZO,v); }
/** @param {any} v */ function drawDoor(v){ return drawDoorWith(SC,ctx,v); }
function deepHome(){ return deepHomeWith(ZO); }
/** @param {any} sv */ function deepRestore(sv){ return deepRestoreWith(ZO,sv); }

/* ---------- Jede Sekunde: Zonen entdecken, Planetenkerne einsammeln, Maschinen auf den Boden stellen, Ziele erreichen ---------- */
/** @param {any} g */ function canBuild(g){ return canBuildWith(ZO,g); }
/** @param {any} talk */ function labBadge(talk){ return labBadgeWith(ZO,talk); }
function deepIntro(){ return deepIntroWith(DP); }
/* Was früher die Geschichte schenkte, gibt es jetzt für Zonen (Vereinfachungsplan Schritt 3): Feuerwerk, goldene Ski, Drache.
   Wer es schon hat, behält es. Beim Start wird nachgeholt, was zur erreichten Zone gehört. */
const ZGIFT=[[1,'fw','Das Feuerwerk','Es liegt bei den Werkzeugen.','tool-fw'],[3,'goldski','Die goldenen Ski','Nimm die Ski, dann siehst du sie.','mode-ski'],[5,'dragon','Mama Glut, der Drache','Sie wartet bei den Fahrzeugen. Jetzt kannst du auf ihr fliegen.','mode-dragon']];
/** @param {any} talk */ function zoneGifts(talk){ return zoneGiftsWith(DP,talk); }
function nextMach(){ return nextMachWith(ZO); }
function nearMach(){ return nearMachWith(ZO); }
function nearCab(){ return nearCabWith(ZO); }
function atLab(){ return atLabWith(ZO); }
function deepIcon(){ return deepIconWith(ZO); }
function deepAct(){ return deepActWith(ZO); }
/** @param {any} wx @param {any} wy */ function deepTap(wx,wy){ return deepTapWith(ZO,wx,wy); }
/** @param {any} k */ function matWhere(k){ return matWhereWith(ZO,k); }
function guidePoint(){ return guidePointWith(ZO); }

/* ---------- Werkstatt ---------- */
/* Port für ui/map.js: Karten, Werkstatt und Aufzug */
const LM={
  get mapPg(){ return mapPg; },
  set mapPg(v){ mapPg=v; },
  get $(){ return $; },
  get RC0(){ return RC0; },
  get FGT(){ return FGT; },
  get FGW(){ return FGW; },
  get RC1(){ return RC1; },
  get FGH(){ return FGH; },
  get FCOL(){ return FCOL; },
  get realm(){ return realm; },
  skNext,
  get EGGSVG(){ return EGGSVG; },
  get WEAR(){ return WEAR; },
  get PETS(){ return PETS; },
  get EHAT(){ return EHAT; },
  get GEAR(){ return GEAR; },
  get MAT(){ return MAT; },
  get MATK(){ return MATK; },
  get GEARK(){ return GEARK; },
  get PZT(){ return PZT; },
  get guide(){ return guide; },
  set guide(v){ guide=v; },
  get time(){ return time; },
  get ZN(){ return ZN; },
  get liftBusy(){ return liftBusy; },
  set liftBusy(v){ liftBusy=v; },
  get dkA(){ return dkA; },
  set dkA(v){ dkA=v; },
  atLab,
  banner,
  canBuild,
  confetti,
  darkAt,
  doorShut,
  fRow,
  fogArr,
  fogHas,
  gearLv,
  gearSet,
  ground,
  grow,
  hudLoot,
  labBadge,
  marks,
  nearCab,
  nextLand,
  rlm,
  saveHero,
  say,
  scanMobile,
  setMode,
  smoke,
  speak,
  stationY,
  teleport
};
/** @param {any} g */ function missing(g){ return missingWith(LM,g); }
function openLab(){ return openLabWith(LM); }
/** @param {any} g */ function labBuild(g){ return labBuildWith(LM,g); }
/** @param {any} make */ function ubBuild(make){ return ubBuildWith(LM,make); }

/* ---------- Aufzug: fährt zu jeder Zone, die man selbst schon erreicht hat. Bodenfahrzeuge fahren mit. ---------- */
function openMine(){ return openMineWith(LM); }
/** @param {any} k */ function liftGo(k){ return liftGoWith(LM,k); }

/* ---------- Zeichnen ---------- */
const CRYC=['#7fe3f0','#c77dff','#ff9fd0'], CRYH=[30,46,38,24];
/* ---------- Leuchtmarken: Unter der Erde kann man bis zu acht Lichter setzen, um sich Stellen zu merken. Sie leuchten im Dunkeln und stehen auf der Karte. ---------- */
const MKMAX=8, MKS=/** @type {Record<string, any>} */ ({});
function mkKey(){ return mkKeyWith(ZO); }
function marks(){ return marksLoadWith(PF); }
function mkSave(){ return mkSaveWith(ZO); }
function mkTap(){ return mkTapWith(DP); }
/** @param {any} x0 @param {any} x1 @param {any} y0 @param {any} y1 */ function drawDeep(x0,x1,y0,y1){ return drawDeepWith(RP,ctx,x0,x1,y0,y1); }
/** @param {any} y */ function darkAt(y){ return darkAtWith(ZO,y); }
function drawDark(){ return drawDarkWith(SC,ctx); }
function drawFar(){ return drawFarWith(SC,ctx); }
function labBind(){ return labBindWith(LH); }
/* Klicks in Werkstatt, Aufzug und Leuchtmarke verdrahten (ui/map.js) */
const LH={
  get $(){ return $; },
  get MAT(){ return MAT; },
  get guide(){ return guide; },
  set guide(v){ guide=v; },
  get time(){ return time; },
  get GEAR(){ return GEAR; },
  get PZI(){ return PZI; },
  get ZN(){ return ZN; },
  canBuild,
  gearLv,
  labBuild,
  ubBuild,
  liftGo,
  missing,
  mkTap,
  speak
};
labBind();
function drawNebula(){ return drawNebulaWith(SC,ctx); }

/* ---------- Rätselmaschinen: sechs Arten von Denkaufgaben. Jede Art hat zehn Stufen und wird schwerer, wenn ein Rätsel ohne Fehler und ohne Tipp gelingt.
   Muster fortsetzen, Spiegelbild malen, Roboter programmieren, Waage ausgleichen, Rohre verbinden, Sternbild zählen.
   Falsche Versuche kosten nichts. Der Roboter behält sein Programm, damit man den Fehler suchen kann. ---------- */
const PCOL=['#e63946','#3aa0e8','#ffd23f','#58b548','#9b5de5','#ff8a1f'];
const PSHP=['<circle cx="12" cy="12" r="8.5"','<rect x="4" y="4" width="16" height="16" rx="2.5"','<path d="M12 3.5l9 16H3z"','<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"','<path d="M12 2.5l8.5 9.5-8.5 9.5L3.500 12z"'];
const PZT=[
  {id:'muster',e:'🎨',n:'Muster',col:'#ffb3d1',make:mkMuster,draw:drMuster,act:acMuster,hint:hiMuster,say:syMuster},
  {id:'spiegel',e:'🦋',n:'Spiegelbild',col:'#9bd8ff',make:mkSpiegel,draw:drSpiegel,act:acSpiegel,hint:hiSpiegel,say:sySpiegel},
  {id:'robo',e:'🤖',n:'Roboter',col:'#c9d2dc',make:mkRobo,draw:drRobo,act:acRobo,hint:hiRobo,say:syRobo},
  {id:'waage',e:'⚖️',n:'Waage',col:'#ffd38a',make:mkWaage,draw:drWaage,act:acWaage,hint:hiWaage,say:syWaage,post:poWaage},
  {id:'rohre',e:'💧',n:'Rohre',col:'#8fd8ff',make:mkRohre,draw:drRohre,act:acRohre,hint:hiRohre,say:syRohre},
  {id:'stern',e:'✨',n:'Sternbild',col:'#a8b8ff',make:mkStern,draw:drStern,act:acStern,hint:hiStern,say:syStern}
];
const PZI=/** @type {Record<string, any>} */ ({}); for(const p of PZT) PZI[p.id]=p;
/* Kristall-Echo und Bilder-Sudoku sind gestrichen (Vereinfachungsplan Schritt 7). Die Elternansicht zeigt sie nur noch, wenn alte Protokolle sie enthalten. */
const PZOLD=[{id:'echo',e:'🎵',n:'Echo'},{id:'sudoku',e:'🔢',n:'Sudoku'},{id:'spreng',e:'💣',n:'Sprengkammer',lv:skSolved}];
/* Port für ui/puzzles.js: Rätselrahmen und das Zeichnen, Antippen, Tipps und Ansagen je Rätsel */
const PZ={
  get PSHP(){ return PSHP; },
  get PCOL(){ return PCOL; },
  get H(){ return H; },
  get W(){ return W; },
  get PZI(){ return PZI; },
  get LOG(){ return LOG; },
  get $(){ return $; },
  get MAXE(){ return MAXE; },
  get SEG(){ return SEG; },
  get ARW(){ return ARW; },
  get RSVG(){ return RSVG; },
  banner,
  confetti,
  dayAdd,
  doorOpen,
  labBadge,
  pulse,
  qEvent,
  renderBatt,
  ri,
  saveHero,
  say,
  setMode,
  setTool,
  speak
};
/* Rohr-Maschinen mit Grotte (Backlog-Idee 6) öffnen kein Fenster: Davor beginnt der Nah-Modus von selbst, im Nah-Modus gibt der Knopf einen Tipp. */
/** @param {any} m */ function pzOpen(m){ if(!m.quiz&&rwNah()){ rwHintWith(RQ); return; } if(!m.quiz&&rwHas(m)){ speak('Stell dich vor die Rohrwand.'); return; } return pzOpenWith(PZ,m); }
function pzClose(){ return pzCloseWith(PZ); }
/** @param {any} c */ function pzHintMax(c){ return pzHintMaxWith(PZ,c); }
function pzHintUi(){ return pzHintUiWith(PZ); }

function pzBind(){ return pzBindWith(PQ); }
/* Klicks im Rätselrahmen verdrahten (ui/puzzles.js) */
const PQ={
  get $(){ return $; },
  get LOG(){ return LOG; },
  get PZT(){ return PZT; },
  pzClose,
  pzHintMax,
  pzHintUi,
  get pzOpen(){ return pzOpen; },
  speak
};
pzBind();

/* ---------- 1. Muster: Welches Bild fehlt in der Reihe? ---------- */
/** @param {any} lv */ function mkMuster(lv){ return mkMusterWith(Math.random,lv); }
/** @param {any} st */ function drMuster(st){ return drMusterWith(PZ,st); }
/** @param {any} st @param {any} a @param {any} b */ function acMuster(st,a,b){ return acMusterWith(PZ,st,a,b); }
/** @param {any} st */ function hiMuster(st){ return hiMusterWith(PZ,st); }
/** @param {any} st */ function syMuster(st){ return syMusterWith(PZ,st); }

/* ---------- Sternbild: Sterne mit Zahlen der Reihe nach verbinden, bis ein Bild entsteht. Zählt bis 10 oder bis 20, je nach Schulstand, später in Zweierschritten. ---------- */
/** @param {any} lv */ function mkStern(lv){ return mkSternWith(Math.random,ST.FS,lv); }
/** @param {any} st */ function drStern(st){ return drSternWith(PZ,st); }
/** @param {any} st @param {any} a @param {any} b */ function acStern(st,a,b){ return acSternWith(PZ,st,a,b); }
/** @param {any} st */ function hiStern(st){ return hiSternWith(PZ,st); }
/** @param {any} st */ function syStern(st){ return sySternWith(PZ,st); }

/* ---------- 2. Spiegelbild: Die andere Seite so ausmalen, als stünde in der Mitte ein Spiegel. ---------- */
/** @param {any} lv */ function mkSpiegel(lv){ return mkSpiegelWith(Math.random,lv); }
/** @param {any} st */ function drSpiegel(st){ return drSpiegelWith(PZ,st); }
/** @param {any} st @param {any} a @param {any} b */ function acSpiegel(st,a,b){ return acSpiegelWith(PZ,st,a,b); }
/** @param {any} st */ function hiSpiegel(st){ return hiSpiegelWith(PZ,st); }
/** @param {any} st */ function sySpiegel(st){ return sySpiegelWith(PZ,st); }

/* ---------- 3. Roboter: eine Folge von Pfeilen planen, dann läuft der Roboter sie ab. ---------- */
const ARW=['➡️','⬇️','⬅️','⬆️'];
/** @param {any} lv */ function mkRobo(lv){ return mkRoboWith(Math.random,lv); }
/** @param {any} st */ function drRobo(st){ return drRoboWith(PZ,st); }
/** @param {any} st @param {any} a */ function acRobo(st,a){ return acRoboWith(PZ,st,a); }
/** @param {any} st */ function hiRobo(st){ return hiRoboWith(PZ,st); }
/** @param {any} st */ function syRobo(st){ return syRoboWith(PZ,st); }

/* ---------- 4. Waage: beide Seiten gleich schwer machen oder herausfinden, wie schwer das Geschenk ist. ---------- */
/** @param {any} lv */ function mkWaage(lv){ return mkWaageWith(Math.random,SCH,lv); }
/** @param {any} st */ function drWaage(st){ return drWaageWith(PZ,st); }
/** @param {any} st */ function poWaage(st){ return poWaageWith(PZ,st); }
/** @param {any} st @param {any} a @param {any} b */ function acWaage(st,a,b){ return acWaageWith(PZ,st,a,b); }
/** @param {any} st */ function hiWaage(st){ return hiWaageWith(PZ,st); }
/** @param {any} st */ function syWaage(st){ return syWaageWith(PZ,st); }

/* ---------- 5. Rohre: Rohrstücke drehen, bis das Wasser von links bis zur Pflanze fließt. ---------- */
const RSVG=['<path d="M0 12h24"','<path d="M12 0v5a7 7 0 0 0 7 7h5"','<path d="M0 12h24M12 0v12"'];
/** @param {any} lv */ function mkRohre(lv){ return mkRohreWith(Math.random,lv); }
/** @param {any} st */ function drRohre(st){ return drRohreWith(PZ,st); }
/** @param {any} st @param {any} a @param {any} b */ function acRohre(st,a,b){ return acRohreWith(PZ,st,a,b); }
/** @param {any} st */ function hiRohre(st){ return hiRohreWith(PZ,st); }
function syRohre(){ return syRohreWith(PZ); }


/* ---------- Tasten ---------- */
/* Port für ui/controls.js: Tasten, Knöpfe, Händigkeit, Vollbild, Bombenzahl im HUD */
const CT={
  get $(){ return $; },
  get ghostEl(){ return ghostEl; },
  set ghostEl(v){ ghostEl=v; },
  get QI(){ return QI; },
  get DE(){ return DE; },
  flash,
  keyTap
};
const VEH=[['walk','Laufen'],['ski','Ski fahren'],['car','Auto'],['plane','Flugzeug'],['rocket','Rakete'],['bagger','Bagger'],['loader','Radlader'],['dumper','Kipper'],['tbm','Tunnelbohrmaschine'],['sub','U-Boot'],['balloon','Heißluftballon'],['heli','Hubschrauber'],['boat','Segelboot'],['bug','Kletterkäfer'],['coaster','Achterbahn fahren'],['dragon','Auf Mama Glut fliegen']];
const TOOLS=[['tnt','Bombe legen'],['mega','Riesenbombe legen'],['ultra','Megabombe legen'],['powder','Fass hinstellen'],['fuse','Lunte legen'],['lava','Lava malen'],['fire','Feuer malen'],['water','Wasser malen'],['ice','Eis malen'],['earth','Erde malen'],['blocks','Bauklötze setzen'],['track','Schiene malen'],['erase','Radierer'],['snow','Schnee malen'],['ball','Schneeball werfen'],['man','Schneemann bauen'],['fw','Feuerwerk zünden'],['rope','Seilrutsche spannen'],['shovel','Schaufel'],['pick','Spitzhacke'],['bow','Pfeil und Bogen']];
const MODES=VEH.map(function(v){return v[0];}), TOOLN=TOOLS.map(function(t){return t[0];});
/* Zauberkasten (Vereinfachungsplan 1b): Die sechs Malstoffe stecken in einer Karte der Werkzeugkiste und öffnen sich als eigenes Fenster. */
const PAINT={lava:1,fire:1,water:1,ice:1,earth:1,snow:1};
/* Sprengkasten (Backlog-Idee 7, Schritt 5): Bomben, Fass und Lunte in einer Karte, wie der Zauberkasten. Fass und Lunte erst, wenn sie in einer Sprengkammer vorkamen (hero.spr). */
const BOOMT={tnt:1,mega:1,ultra:1,powder:1,fuse:1};
/** @param {any} inner */ function svg24(inner){ return svg24With(CT,inner); }

/* Geister-Klick: Öffnet ein Tippen schon beim Aufsetzen ein Fenster, landet der Klick nach dem Loslassen im neuen Fenster, etwa auf dem Hintergrund, der es wieder schließt. Ein Klick, der nicht dort ankommt, wo der Finger aufgesetzt hat, wird verschluckt. */
let ghostEl=/** @type {any} */ (null);
/** @param {any} el */ function armGhost(el){ return armGhostWith(CT,el); }
/** @param {any} el @param {any} fn */ function tap(el,fn){ return tapWith(CT,el,fn); }
/** @param {any} id @param {any} k */ function hold(id,k){ return holdWith(CT,id,k); }
const actEl=$('act');
try{ ST.lefty=localStorage.getItem(K_LEFTY)==='1'; }catch(_){}
function syncHand(){ return syncHandWith(CT); }
/* ---------- Spielstand umziehen: Alles aus diesem Browser (Welt, Held, Funde, Einstellungen, Protokoll) als eine Datei. Der Speicher gehört zur Adresse, darum braucht der Umzug vom Artefakt auf eine eigene Seite oder in die Homescreen-App diesen Weg. ---------- */
function bakMake(){ return bakMakeWith(TP); }
/** @param {any} ok */ function bakDone(ok){ return bakDoneWith(BK,ok); }
/* Spielstand als Datei sichern und wählen (ui/backup.js) */
const BK={
  get K_BAK_AT(){ return K_BAK_AT; },
  get BAK_MAX(){ return BAK_MAX; },
  get bakOk(){ return bakOk; },
  get $(){ return $; },
  bakMake,
  flash,
  speak
};
function bakSave(){ return bakSaveWith(BK); }
/** @param {any} file */ function bakPick(file){ return bakPickWith(BK,file); }
function bakLoad(){ return bakLoadWith(TP); }

/* ---------- Vollbild im Browser-Tab (Android, Desktop). iPhone kennt das nicht, dort hilft nur „Zum Home-Bildschirm“. Als installierte App ist das Spiel schon im Vollbild, der Knopf bleibt dann weg. ---------- */
const DE=document.documentElement;
function fsSync(){ return fsSyncWith(CT); }
function fsToggle(){ return fsToggleWith(CT); }
function uiBind(){ return uiBindWith(UB); }
/* Knöpfe und Fenster der Bedienung verdrahten (ui/bind.js) */
const UB={
  get $(){ return $; },
  get VEH(){ return VEH; },
  get HANDT(){ return HANDT; },
  get TOOLS(){ return TOOLS; },
  get PAINT(){ return PAINT; },
  get BOOMT(){ return BOOMT; },
  get ghostEl(){ return ghostEl; },
  set ghostEl(v){ ghostEl=v; },
  get actEl(){ return actEl; },
  get FINDS(){ return FINDS; },
  get mapPg(){ return mapPg; },
  set mapPg(v){ mapPg=v; },
  get QDEF(){ return QDEF; },
  get OPT(){ return OPT; },
  get K_LEFTY(){ return K_LEFTY; },
  get K_MUTE(){ return K_MUTE; },
  get DE(){ return DE; },
  bakLoad,
  bakPick,
  bakSave,
  closeQuiz,
  doAction,
  eggClick,
  fsSync,
  fsToggle,
  hold,
  mapClick,
  need,
  newQuest,
  openLab,
  openQuiz,
  pulse,
  renderAlbum,
  renderFog,
  renderMap,
  resetWorld,
  saveGame,
  setMode,
  setTool,
  showQuest,
  speak,
  svg24,
  syncHand,
  syncSound,
  tap
};
uiBind();

/* ---------- Lernen: Der Akku wird mit richtig gelösten Aufgaben geladen und läuft leer, solange ein Fahrzeug oder Werkzeug benutzt wird. ---------- */
const SEG=75, MAXE=5*SEG;
function renderBatt(){ return renderBattWith(QZ); }
/** @param {any} fn */ function need(fn){ return needWith(QZ,fn); }
/** @param {any} then */ function openQuiz(then){ return openQuizWith(QZ,then); }
function closeQuiz(){ return closeQuizWith(QZ); }
/** @param {any} dt */ function drain(dt){ return drainWith(LK,dt); }
/** @param {any} a @param {any} b */ function ri(a,b){ return riWith(Math.random,a,b); }
/** @param {any} a */ function shuffle(a){ return shuffleWith(Math.random,a); }
/** @param {any} ans @param {any} n @param {any} max */ function numOpts(ans,n,max){ return numOptsWith(LK,ans,n,max); }
/* ---------- Lernkern: Jede Aufgabe ist ein eigener Fakt (7+5, Anlaut von Maus) mit einem Fach nach Leitner.
   Fach 1 kommt in derselben Runde wieder, Fach 2 morgen, dann nach 2, 4 und 8 Tagen. Fach 5 heißt: sitzt.
   Neue Fakten kommen in Schulbuch-Reihenfolge: bis 5, bis 10, bis 20 ohne und dann mit Zehnerübergang. ---------- */
/** @param {any} t */ function dayNo(t){ return dayNoWith(LK,t); }
/* Lernkern-Rest (systems/learn.js) */
const LK={
  get HANDT(){ return HANDT; },
  get PAINT(){ return PAINT; },
  get BOOMT(){ return BOOMT; },
  get $(){ return $; },
  get K_FACTS(){ return K_FACTS; },
  get K_SKILL(){ return K_SKILL; },
  get kindHist(){ return kindHist; },
  get retry(){ return retry; },
  get MBOX(){ return MBOX; },
  get SCH(){ return SCH; },
  get K_SCHOOL(){ return K_SCHOOL; },
  dayAdd,
  fParked,
  fUnlock,
  labBadge,
  mixPrefer,
  mkQ,
  mkSeq,
  openQuiz,
  get pickFact(){ return pickFact; },
  renderBatt,
  ri,
  saveFacts,
  saveHero,
  schoolOk,
  shuffle
};
function loadFacts(){ return loadFactsWith(LK); }
function saveFacts(){ return saveFactsWith(SV); }
loadFacts();
/* Wer schon Fakten in Fach 4 oder 5 hat, bekommt die Meistersteine dafür beim ersten Start nachträglich. */
// @ts-expect-error MBOX steht weiter unten (Fund R12 in findings.md)
(function(){ if(ST.FS.mg) return; ST.FS.mg={}; let n=0; for(const k in ST.FS.f) if(ST.FS.f[k][0]>=MBOX){ ST.FS.mg[k]=1; n++; } if(n){ hero.mat.ms=(hero.mat.ms|0)+n; hero.mk.ms=1; saveHero(); } saveFacts(); })();
/* Schulstand: Eltern stellen ein, welcher Zahlenraum und welche Buchstaben in der Schule schon dran waren. Neue Fakten kommen dann nur daraus.
   Schon Geübtes wird weiter wiederholt. Ohne Eintrag gilt alles wie bisher. */
const ZRN=['bis 5','bis 10','bis 20 ohne Zehnerübergang','bis 20 mit Zehnerübergang'], ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
try{ const o=JSON.parse(localStorage.getItem(K_SCHOOL)||'null'); if(o&&typeof o==='object'){ SCH.on=!!o.on; SCH.zr=clamp(o.zr|0,0,3); SCH.l=String(o.l||'').replace(/[^A-Z]/g,''); SCH.at=+o.at||0; } }catch(_){}
function saveSchool(){ return saveSchoolWith(LK); }
/** @param {any} k @param {any} s */ function schoolOk(k,s){ return schoolOkWith(SCH,k,s); }
/** @param {any} d */ function fUnlock(d){ return fUnlockWith(ST.FS,d); }
/* Abwechslung: Aufgabenart (Plus, Minus, Zahlenhaus, Silben …). Gemischtes Üben hält wach und trainiert, die passende Strategie zu erkennen (Interleaving). Kommt dieselbe Art zweimal hintereinander, wird beim dritten Mal eine andere bevorzugt, wenn es eine gibt. */
/** @param {any} a */ function mixPrefer(a){ return mixPreferWith(Math.random,kindHist,a); }
function pickFact(){ return pickFactWith(LK); }
function pickFact0(){ return pickFact0With(LK); }
/** @param {any} k @param {any} today */ function fParked(k,today){ return fParkedWith(ST.FS,k,today); }
/** @param {any} q @param {any} how @param {any} fast */ function factDone(q,how,fast){ return factDoneWith(LK,q,how,fast); }
/* Meisterschaft: Sitzt ein Fakt in Fach 4 (also an verschiedenen Tagen richtig), gibt es einmal einen Meisterstein. Fach 5 leuchtet auf der Rechentafel golden. */
const MBOX=4;
/** @param {any} k */ function masterGive(k){ return masterGiveWith(LK,k); }
/** @param {any} k */ function mkQ(k){ return mkQWith(Math.random,IC,QI,k); }
function mkSeq(){ return mkSeqWith(Math.random,ST.FS); }
function genQ(){ return genQWith(LK); }
const PADK=['1','2','3','4','5','6','7','8','9','del','0','ok'];
/* Port für ui/learn.js: Akku, Lernaufgabe und Rechentafel auf dem Bildschirm */
const QZ={
  get SEG(){ return SEG; },
  get $(){ return $; },
  get LOG(){ return LOG; },
  get PZT(){ return PZT; },
  get HANDT(){ return HANDT; },
  get PADK(){ return PADK; },
  get QI(){ return QI; },
  get IC(){ return IC; },
  get MAXE(){ return MAXE; },
  get MBOX(){ return MBOX; },
  banner,
  dayAdd,
  doorOpen,
  factDone,
  genQ,
  labBadge,
  pulse,
  qEvent,
  setMode,
  setTool,
  speak
};
function nextQ(){ return nextQWith(QZ); }
/** @param {any} k */ function padKey(k){ return padKeyWith(QZ,k); }
function padSubmit(){ return padSubmitWith(QZ); }

/* Tastenkürzel für Tablet-Tastatur und Laptop: dieselben Knöpfe wie oben in der Leiste. Fragezeichen zeigt die Liste. */
const SHORT={f:'btn-veh',t:'btn-tool',k:'btn-map',e:'batt',m:'btn-menu'};
/** @param {any} k */ function keyShort(k){ return keyShortWith(KY,k); }
/* Tastenkürzel und Wischen in Fenstern (ui/keys.js) */
const KY={
  get SHORT(){ return SHORT; },
  get $(){ return $; },
  banner,
  setMode,
  setTool
};
/** @param {any} n */ function canScroll(n){ return canScrollWith(KY,n); }
function keysBind(){ return keysBindWith(KB); }
/* Tastatur und Wischen verdrahten (ui/keys.js) */
const KB={
  get $(){ return $; },
  canScroll,
  closeQuiz,
  doAction,
  keyShort,
  keyTap,
  padKey,
  pzClose,
  uiOpen
};
keysBind();

/* ---------- Zeichnen ---------- */
let W=0,H=0,DPR=1,S=1, maxDpr=2, perfT=0, perfN=0, S0=1, zoomV=1;
function resize(){
  DPR=Math.min(window.devicePixelRatio||1,maxDpr);
  W=window.innerWidth; H=window.innerHeight;
  cv.width=Math.max(1,Math.round(W*DPR)); cv.height=Math.max(1,Math.round(H*DPR));
  S0=Math.min(W/460,H/400); S=S0*zoomV;
}
window.addEventListener('resize',resize);

/** @param {any} x @param {any} y @param {any} w @param {any} h @param {any} r */ function rr(x,y,w,h,r){ return rrWith(SC,ctx,x,y,w,h,r); }
/** @param {any} x @param {any} y @param {any} r */ function circle(x,y,r){ return circleWith(SC,ctx,x,y,r); }
/** @param {any} a @param {any} b @param {any} t */ function mix(a,b,t){ return mixWith(SC,a,b,t); }
const SKY_T=[84,191,230], SKY_TH=[29,79,156], SKY_B=[212,244,238], SKY_BH=[127,208,232], SPACE_T=[6,8,30], SPACE_B=[28,24,74];
/** @param {any} a @param {any} b @param {any} t */ function lerpC(a,b,t){ return lerpCWith(SC,a,b,t); }
const starsBg=[]; for(let i=0;i<120;i++) starsBg.push([Math.random(),Math.random(),1+Math.random()*1.6,.6+Math.random()*2]);
const INK=K;

const RBC=['#e63946','#ff8a1f','#ffd23f','#58b548','#3aa0e8','#7b4fd6'];
/** @param {any} x0 @param {any} x1 @param {any} y0 @param {any} y1 */ function drawCells(x0,x1,y0,y1){ return drawCellsWith(CL,ctx,x0,x1,y0,y1); }
/* Zellen malen (render/cells.js) */
const CL={
  get time(){ return time; }
};

/** @param {any} x @param {any} y @param {any} r */ function head(x,y,r){ return headWith(VR,ctx,x,y,r); }
/** @param {any} x @param {any} y @param {any} face @param {any} run @param {any} up */ function drawKid(x,y,face,run,up){ return drawKidWith(VR,ctx,x,y,face,run,up); }
/** @param {any} x @param {any} y */ function drawChute(x,y){ return drawChuteWith(VR,ctx,x,y); }
/** @param {any} x @param {any} y @param {any} ang @param {any} face @param {any} occupied @param {any} turbo */ function drawCar(x,y,ang,face,occupied,turbo){ return drawCarWith(VR,ctx,x,y,ang,face,occupied,turbo); }
/** @param {any} x @param {any} y @param {any} ang @param {any} face @param {any} arm @param {any} load @param {any} occupied */ function drawBagger(x,y,ang,face,arm,load,occupied){ return drawBaggerWith(VR,ctx,x,y,ang,face,arm,load,occupied); }
/** @param {any} x @param {any} y @param {any} ang @param {any} face @param {any} lift @param {any} load @param {any} occupied */ function drawLoader(x,y,ang,face,lift,load,occupied){ return drawLoaderWith(VR,ctx,x,y,ang,face,lift,load,occupied); }
/** @param {any} x @param {any} y @param {any} ang @param {any} face @param {any} load @param {any} bed @param {any} occupied */ function drawDumper(x,y,ang,face,load,bed,occupied){ return drawDumperWith(VR,ctx,x,y,ang,face,load,bed,occupied); }
/** @param {any} x @param {any} y @param {any} ang @param {any} face @param {any} da @param {any} occupied @param {any} spin */ function drawTbm(x,y,ang,face,da,occupied,spin){ return drawTbmWith(VR,ctx,x,y,ang,face,da,occupied,spin); }
/** @param {any} x @param {any} y @param {any} ang @param {any} occupied @param {any} thrust */ function drawRocket(x,y,ang,occupied,thrust){ return drawRocketWith(VR,ctx,x,y,ang,occupied,thrust); }
/** @param {any} x @param {any} y @param {any} vx @param {any} vy @param {any} face @param {any} on @param {any} ang @param {any} occupied */ function drawPlane(x,y,vx,vy,face,on,ang,occupied){ return drawPlaneWith(VR,ctx,x,y,vx,vy,face,on,ang,occupied); }
/** @param {any} x @param {any} y @param {any} ang @param {any} dir @param {any} occupied @param {any} fast */ function drawCart(x,y,ang,dir,occupied,fast){ return drawCartWith(VR,ctx,x,y,ang,dir,occupied,fast); }
/** @param {any} tr */ function drawTree(tr){ return drawTreeWith(SC,ctx,tr); }
/** @param {any} c */ function drawCloud(c){ return drawCloudWith(SC,ctx,c); }
/** @param {any} x @param {any} y @param {any} ang @param {any} r @param {any} col */ function arrow(x,y,ang,r,col){ return arrowWith(SC,ctx,x,y,ang,r,col); }
const MOONC=[[-90,-60,38],[60,-110,26],[110,10,44],[-20,70,30],[-140,60,22],[30,-20,18],[-60,-160,20]];
/* Kulisse und Zeichenhelfer (render/scenery.js) */
const SC={
  get JAR(){ return JAR; },
  INK,
  get time(){ return time; },
  get reduced(){ return reduced; },
  get W(){ return W; },
  get S(){ return S; },
  get H(){ return H; },
  ORBS,
  MOONC,
  get dkA(){ return dkA; },
  set dkA(v){ dkA=v; },
  dkc,
  dkx,
  MATON,
  ZN,
  get DPR(){ return DPR; },
  RBC,
  trees,
  PZI,
  SCOPEX,
  darkAt,
  doorPz,
  drawFlora,
  drawMan,
  drawOrb,
  findOpen,
  ground,
  marks,
  rlm,
  skyLim,
  star4,
  surfaceY
};
function drawSpace(){ return drawSpaceWith(SC,ctx); }
/** @param {any} x @param {any} y @param {any} r */ function knob(x,y,r){ return knobWith(SC,ctx,x,y,r); }
/** @param {any} f @param {any} off @param {any} amp @param {any} col @param {any} k */ function hills(f,off,amp,col,k){ return hillsWith(SC,ctx,f,off,amp,col,k); }
/* Port für render/draw.js: Bildschirm, Zeit, Stimmung, Himmel, Zeichenfunktionen der Welt, Fahrzeuge, Figur, Winter und Tiefe, Teilchen, Zeiger und die Ebenen der Systeme (drawLayer).
   draw ist ein heißer Pfad: Konstanten stehen als Werte im Port, nur veränderliche Namen als Getter. Deshalb steht der Port hier, nach allen Konstanten. */
const DR={
  drawLayer,
  get W(){ return W; },
  get S(){ return S; },
  get H(){ return H; },
  get DPR(){ return DPR; },
  get realm(){ return realm; },
  SKY_TH:SKY_TH,
  NIGHT_T:NIGHT_T,
  SPACE_T:SPACE_T,
  SKY_BH:SKY_BH,
  NIGHT_B:NIGHT_B,
  SPACE_B:SPACE_B,
  starsBg:starsBg,
  get time(){ return time; },
  get skyRb(){ return skyRb; },
  RBC:RBC,
  get shake(){ return shake; },
  get reduced(){ return reduced; },
  clouds:clouds,
  trees:trees,
  get stroke(){ return stroke; },
  get ghost(){ return ghost; },
  PETS:PETS,
  pet:pet,
  bombs:bombs,
  MD:MD,
  parts:parts,
  INK:INK,
  FX:FX,
  boatWet,
  circle,
  colTop,
  drawBagger,
  drawBalloon,
  drawBoat,
  drawBug,
  drawCar,
  drawCart,
  drawCells,
  drawChute,
  drawCloud,
  drawDark,
  drawDeep,
  drawDragon,
  drawDumper,
  drawFinds,
  drawFront,
  drawGondola,
  drawHandTool,
  drawHeli,
  drawKid,
  drawLoader,
  drawMood,
  drawNebula,
  drawPlane,
  drawProp,
  drawRocket,
  drawRoll,
  drawScope,
  drawSkier,
  drawSnowfall,
  drawSpace,
  drawSub,
  drawTbm,
  drawTree,
  drawWinter,
  drawWorldBack,
  drawWorldFront,
  drawZips,
  guidePoint,
  hills,
  knob,
  lerpC,
  mix,
  mood,
  pointTo,
  questPoint,
  sonarTarget,
  spawn,
  trackAt
};
function draw(){ return drawWith(DR,ctx); }

function actIcon(){ return actIconWith(HU); }

/** @param {any} seed */ function resetWorld(seed){ return resetWorldWith(APP,seed); }

/* ---------- Spielprotokoll für Eltern: Was er wann spielt und wie er Aufgaben löst. Liegt nur auf diesem Gerät, in einer eigenen Datenbank, damit ein Fehler hier nie den Spielstand trifft. Das Protokoll schaut nur zu: Nichts davon ändert Belohnung oder Schwierigkeit. ---------- */
/* Was das Protokoll vom Spiel liest (log/ darf state/ nicht importieren, ADR 0001). */
const LP={
  get energy(){ return ST.energy; },
  get frozen(){ return ST.frozen; },
  get paused(){ return ST.paused; },
  get pzc(){ return ST.pzc; },
  get ready(){ return ST.ready; },
  get realm(){ return realm; },
  get tool(){ return ST.tool; },
  get MAXE(){ return MAXE; },
  get P(){ return P; },
  get SEG(){ return SEG; },
  get parts(){ return parts; },
  get fireCount(){ return fireCount; },
  get lavaCount(){ return lavaCount; },
  get waterCount(){ return waterCount; },
  errAdd, uiOpen, $
};
const LOG=logWith(LP);
/* ---------- Elternansicht: 3 Sekunden auf eine freie Stelle im Menü drücken, dann eine Malaufgabe. Die Schranke wird nicht vorgelesen, sonst wäre sie nur ein weiteres Rätsel. ---------- */
/* Port für ui/parent.js: Elternansicht mit Schranke, Protokoll-Auswertung, Übungsblatt */
const PV={
  get $(){ return $; },
  get pgA(){ return pgA; },
  set pgA(v){ pgA=v; },
  get pgB(){ return pgB; },
  set pgB(v){ pgB=v; },
  get pgIn(){ return pgIn; },
  set pgIn(v){ pgIn=v; },
  get pgMiss(){ return pgMiss; },
  set pgMiss(v){ pgMiss=v; },
  get parDel(){ return parDel; },
  set parDel(v){ parDel=v; },
  get LOG(){ return LOG; },
  get parRange(){ return parRange; },
  get SNAME(){ return SNAME; },
  get SCOL(){ return SCOL; },
  get PMIN(){ return PMIN; },
  get QNAME(){ return QNAME; },
  get PZT(){ return PZT; },
  get PZOLD(){ return PZOLD; },
  get VEH(){ return VEH; },
  get TOOLS(){ return TOOLS; },
  get SCH(){ return SCH; },
  get ZRN(){ return ZRN; },
  get ABC(){ return ABC; },
  get LIMS(){ return LIMS; },
  get OPT(){ return OPT; },
  get reducedSys(){ return reducedSys; },
  get reduced(){ return reduced; },
  get K_NEWS(){ return K_NEWS; },
  get NEWS(){ return NEWS; },
  get K_BAK_AT(){ return K_BAK_AT; },
  get K_VMISS(){ return K_VMISS; },
  get SHEETN(){ return SHEETN; },
  dayLoad,
  errLoad,
  guessed,
  parLoad,
  parRender,
  ri,
  schoolOk
};
const QNAME={count:'Zählen',fb:'Blitzblick',nb:'Nachbarzahl',zl:'Zerlegen',syl:'Silben',rhy:'Reime',add:'Plus',sub:'Minus',seq:'Zahlenfolge',anlaut:'Anlaut',case:'Groß/klein',word:'Wort zum Bild',lies:'Wort lesen'};
const SNAME={quiz:'Rechnen/Buchstaben',pz:'Rätsel',play:'Sandbox',empty:'Sandbox, Akku leer',ui:'Menüs'};
const SCOL={quiz:'#2f6fd6',pz:'#7b4fd6',play:'#58b548',empty:'#ff5a1f',ui:'#c4bca6'};
const PMIN=20;
let pgA=0, pgB=0, pgIn='', pgMiss=0, parRange=7, parDel=false, holdT=0;
function pgOpen(){ return pgOpenWith(PV); }
function pgDraw(){ return pgDrawWith(PV); }
function parOpen(){ return parOpenWith(PV); }
function parGet(){ return parGetWith(PV); }
/** @param {any} e */ function guessed(e){ return guessedWith(PV,e); }
function parLoad(){ return parLoadWith(PV); }
/** @param {any} o */ function parRender(o){ return parRenderWith(PV,o); }
/* Was ist neu: kurze Liste für Eltern. Beim ersten Öffnen nach einem Update steht sie offen oben, danach zugeklappt. */
const NEWS={v:4,t:'Fahrzeuge, Missionen, Werkzeuge',items:[
  'Neue Fahrzeuge: Heißluftballon, Hubschrauber mit Lastenhaken, Segelboot, Kletterkäfer. Dazu eine Seilrutsche zum Selberspannen.',
  'Schaufel und Spitzhacke zum Graben zu Fuß, Pfeil und Bogen mit Schießstand. Höhlenmonster aus Glibber lassen sich besiegen und tun nichts Schlimmes (hier unten abschaltbar).',
  'Missionsbrett mit Aufträgen: Küken retten, Paketdienst (Zahlen lesen), Schatzkarte (Plusaufgabe), Obstkorb (genau abzählen), Feuerwehr, Flaggen auf den Planetengipfeln.',
  'Neues zum Entdecken: Geysire, Sternschnuppen mit Sternsteinen, Schiffswrack im Inselmeer, Sternwarte zum Sternezählen, Glühwürmchen in der Nacht, Kristallharfe, Vulkanausbruch.',
  'Für Eltern: ruhige Darstellung ohne Wackeln und Blinken (hier unten), Sandbox-Zeit je Fahrzeug und Werkzeug, Tastenkürzel am Rechner (Taste ? zeigt sie).',
  'Unter der Haube: Fehler in einem Teil des Spiels halten nicht mehr das ganze Spiel an, weniger Rechenlast bei vielen Funken.']};
/* Spielstand absichern: Der Stand liegt nur in diesem Browser. Wann zuletzt gesichert wurde und ob der Browser den Speicher schützt, steht hier. */
/* Übungsblatt: Die gerade wackligen Rechenaufgaben (Fach 0 bis 2, Stolperaufgaben zuerst) als Blatt zum Ausdrucken, für Üben mit Stift am Küchentisch. Reicht das nicht für ein Blatt, kommen die nächsten neuen Aufgaben dazu. */
const SHEETN=16;
/** @param {any} stumble */ function sheetPrint(stumble){ return sheetPrintWith(PV,stumble); }
/* ---------- Rechentafel: Alle Plus- und Minusaufgaben bis 20 und die Buchstaben. Die Farbe zeigt, wie gut eine Aufgabe sitzt; 💠 heißt Meisterstein, ⭐ heißt ganz sicher. ---------- */
/** @param {any} k @param {any} t */ function tafCell(k,t){ return tafCellWith(QZ,k,t); }
function renderTafel(){ return renderTafelWith(QZ); }
function openTafel(){ return openTafelWith(QZ); }
/* Tagesbilanz und Lagerfeuer: Nach einem neuen Ort lädt ein Lagerfeuer zur Pause ein. Weiterspielen ist immer erlaubt. */
/* Tagesbilanz und Lagerfeuer (systems/day.js) */
const DY={
  get K_DAY(){ return K_DAY; },
  get $(){ return $; },
  get CAMPGAP(){ return CAMPGAP; },
  get GOLDZ(){ return GOLDZ; },
  get GEMZ(){ return GEMZ; },
  banner,
  labBadge,
  saveFinds,
  saveGame,
  saveHero,
  say,
  speak,
  uiOpen
};
function dayLoad(){ return dayLoadWith(DY); }
function daySave(){ return daySaveWith(DY); }
/** @param {any} k @param {any} v */ function dayAdd(k,v){ return dayAddWith(DY,k,v); }
/** @param {any} dt */ function dayTick(dt){ return dayTickWith(DY,dt); }
/* Elternlimit (optional): Ist die eingestellte Zeit erreicht, kommt das Lagerfeuer mit Gute-Nacht-Ansage, danach alle zehn Minuten wieder. Gesperrt wird nichts. */
const LIMS=[0,20,30,45,60,90];
// @ts-ignore getItem kann null sein; +null ist 0, das ist gewollt
try{ ST.LIM=LIMS.indexOf(+localStorage.getItem(K_LIMIT))>0?+localStorage.getItem(K_LIMIT):0; }catch(_){}
function limCheck(){ return limCheckWith(DY); }
const CAMPGAP=600;
function campSoon(){ return campSoonWith(DY); }
/** @param {any} n @param {any} a @param {any} b */ function plural(n,a,b){ return pluralWith(DY,n,a,b); }
/** @param {any} why */ function openCamp(why){ return openCampWith(DY,why); }
function campRest(){ return campRestWith(DY); }
function parBind(){ return parBindWith(PB); }
/* Elternansicht, Rechentafel und Lagerfeuer verdrahten (ui/parent.js) */
const PB={
  get $(){ return $; },
  get holdT(){ return holdT; },
  set holdT(v){ holdT=v; },
  get pgIn(){ return pgIn; },
  set pgIn(v){ pgIn=v; },
  get pgA(){ return pgA; },
  set pgA(v){ pgA=v; },
  get pgB(){ return pgB; },
  set pgB(v){ pgB=v; },
  get pgMiss(){ return pgMiss; },
  set pgMiss(v){ pgMiss=v; },
  get parRange(){ return parRange; },
  set parRange(v){ parRange=v; },
  get SCH(){ return SCH; },
  get errLoad(){ return errLoad; },
  get ERRK(){ return ERRK; },
  get K_VMISS(){ return K_VMISS; },
  get OPT(){ return OPT; },
  get reduced(){ return reduced; },
  set reduced(v){ reduced=v; },
  get reducedSys(){ return reducedSys; },
  get K_LIMIT(){ return K_LIMIT; },
  get LOG(){ return LOG; },
  get parDel(){ return parDel; },
  set parDel(v){ parDel=v; },
  bakSave,
  campRest,
  dayLoad,
  daySave,
  flash,
  openTafel,
  optSave,
  parGet,
  parLoad,
  parOpen,
  pgDraw,
  pgOpen,
  renderTafel,
  ri,
  saveSchool,
  sheetPrint,
  speak,
  voiceSave
};
parBind();

let last=0, accum=0, lastIcon='', drawN=0;
/* Port für app/app.js: Start, Bildschleife, Reisen zwischen den Welten, neue Welt und Laden. Steht vor frame, nach allen Konstanten: Konstanten als Werte, veränderliche Namen (let) als Getter, die die Abläufe schreiben, mit Setter. */
const APP={
  parts:parts,
  get ghost(){ return ghost; },
  set ghost(v){ ghost=v; },
  get stroke(){ return stroke; },
  set stroke(v){ stroke=v; },
  get strokeId(){ return strokeId; },
  set strokeId(v){ strokeId=v; },
  trees:trees,
  ZIPMAX:ZIPMAX,
  bombs:bombs,
  get guide(){ return guide; },
  set guide(v){ guide=v; },
  get realm(){ return realm; },
  RLM:RLM,
  get portalT(){ return portalT; },
  set portalT(v){ portalT=v; },
  $:$,
  get portO(){ return portO; },
  set portO(v){ portO=v; },
  get portalOff(){ return portalOff; },
  set portalOff(v){ portalOff=v; },
  get dkA(){ return dkA; },
  set dkA(v){ dkA=v; },
  get exitHint(){ return exitHint; },
  set exitHint(v){ exitHint=v; },
  FOG:FOG,
  MKS:MKS,
  get last(){ return last; },
  set last(v){ last=v; },
  LOG:LOG,
  get accum(){ return accum; },
  set accum(v){ accum=v; },
  get perfT(){ return perfT; },
  set perfT(v){ perfT=v; },
  get perfN(){ return perfN; },
  set perfN(v){ perfN=v; },
  get maxDpr(){ return maxDpr; },
  set maxDpr(v){ maxDpr=v; },
  get drawN(){ return drawN; },
  set drawN(v){ drawN=v; },
  get lastIcon(){ return lastIcon; },
  set lastIcon(v){ lastIcon=v; },
  actEl:actEl,
  AI:AI,
  get ctx(){ return ctx; },
  QDEF:QDEF,
  actIcon,
  banner,
  darkAt,
  dayTick,
  deepHome,
  deepIntro,
  deepRestore,
  demoTrack,
  disco,
  draw,
  errAdd,
  frame,
  gen,
  goldSwap,
  grow,
  hideFinds,
  hudLoot,
  idbDo,
  labBadge,
  later,
  loadCells,
  makeTrack,
  migrateSnow,
  newQuest,
  newSeed,
  nextLand,
  orbsOf,
  paintStep,
  planetGen,
  pulse,
  renderAlbum,
  renderBatt,
  resize,
  rlm,
  safe,
  saveGame,
  saveHero,
  say,
  scanMobile,
  setRealm,
  shapeWorld,
  showQuest,
  skyMark,
  snapshot,
  speak,
  stEnter,
  step,
  surfaceY,
  syncOwn,
  syncSound,
  syncUI,
  uiOpen,
  update,
  zipOk,
  zoneGifts
};
/* Port für systems/player/player.js: Spielfigur, Laufen, Werkzeuge zu Fuß, Lift, Seilrutsche und das Bild-Update. Steht direkt vor frame, nach allen Konstanten: Konstanten als Werte (heißer Pfad, update läuft jedes Bild), veränderliche Namen (let) als Getter, die update schreibt, mit Setter. */
const PL={
  get ghost(){ return ghost; },
  set ghost(v){ ghost=v; },
  DIGT:DIGT,
  FX:FX,
  get shake(){ return shake; },
  set shake(v){ shake=v; },
  get realm(){ return realm; },
  get RX0(){ return RX0; },
  get RW(){ return RW; },
  pet:pet,
  parts:parts,
  get time(){ return time; },
  set time(v){ time=v; },
  get popT(){ return popT; },
  set popT(v){ popT=v; },
  get popG(){ return popG; },
  set popG(v){ popG=v; },
  get popM(){ return popM; },
  set popM(v){ popM=v; },
  bombs:bombs,
  trees:trees,
  get volT(){ return volT; },
  set volT(v){ volT=v; },
  get eruT(){ return eruT; },
  set eruT(v){ eruT=v; },
  get eruOn(){ return eruOn; },
  set eruOn(v){ eruOn=v; },
  get W(){ return W; },
  get S(){ return S; },
  get H(){ return H; },
  get strokeId(){ return strokeId; },
  get stroke(){ return stroke; },
  pointers:pointers,
  LIFT0:LIFT0,
  LIFT:LIFT,
  ZIPMAX:ZIPMAX,
  SOFT:SOFT,
  baggerAct,
  banner,
  blast,
  boatWet,
  burns,
  confetti,
  deepAct,
  deepIcon,
  dumperAct,
  dust,
  explode,
  floorAt,
  fxSpeed,
  ground,
  grow,
  heliDrop,
  heliHook,
  loaderAct,
  monStrike,
  nearScope,
  need,
  pulse,
  qEvent,
  rlm,
  say,
  scanMobile,
  scopeOpen,
  setTool,
  shoot,
  shout,
  skiAct,
  skyLim,
  smoke,
  solidW,
  sonar,
  spawn,
  surfaceY,
  syncUI,
  take,
  toWorld,
  trackAt,
  updBagger,
  updBalloon,
  updBoat,
  updBug,
  updCar,
  updCoaster,
  updDragon,
  updDumper,
  updHeli,
  updLoader,
  updPlane,
  updRocket,
  updSki,
  updSub,
  updTbm
};
/** @param {any} t */ function frame(t){ return frameWith(APP,t); }
/* Absturzschutz für Nebensysteme: Wirft eins dreimal einen Fehler, wird es für diese Sitzung abgeschaltet und steht im Fehlerprotokoll. Der Rest läuft weiter. */
for(const s of mobsWith(MP)) register(s.name,s.tick,s.draw);
for(const s of sightsWith(SY)) register(s.name,s.tick,s.draw);
for(const s of worldWith(WT)) register(s.name,s.tick,s.draw);
for(const s of deepWith(DP)) register(s.name,s.tick,s.draw);
for(const s of winterWith(WP)) register(s.name,s.tick,s.draw);
for(const s of findsWith(DP)) register(s.name,s.tick,s.draw);
for(const s of questsWith(QP)) register(s.name,s.tick,s.draw);
register('autosave',autosave);
register('drain',drain);
for(const s of marksWith(DP)) register(s.name,s.tick,s.draw);
/* Rohrwand (Backlog-Idee 6): Einbau der Grotten neben den Rohr-Maschinen, Lösen öffnet Sperre und Tür (rwSolvedWith). */
const RWP={
  get SEED(){ return ST.SEED; }, get genF(){ return ST.genF; }, get realm(){ return realm; }, get MACH(){ return ST.MACH; }, get MATS(){ return ST.MATS; },
  get VAULTS(){ return ST.VAULTS; }, get ZDEC(){ return ST.ZDEC; }, get FGT(){ return FGT; }, get FINDS(){ return FINDS; }, fogArr, fogHas, scanMobile,
};
/** @param {any} m */ function rwBuild(m){ return rwBuildWith(RWP,m); }
for(const s of rohrWith(RWP)) register(s.name,s.tick,s.draw);
/* Rohrwand im Nah-Modus (ui/rohrwand.js): Zoom, Tippen auf Rohre, Tipp über den Aktionsknopf. */
const RQ={
  get PZI(){ return PZI; }, get LOG(){ return LOG; }, get PZ(){ return PZ; },
  mkRohre, speak, say, uiOpen, rr, circle, emo, doorAt: rwDoorAt,
  got(/** @type {any} */ m){ return !!ST.pzGot[m.id]; },
  solved(/** @type {any} */ m,/** @type {number} */ k){ return rwSolvedWith(RWP,m,k); },
  zoom(/** @type {any} */ v){ zoomR=v; zoomSet(); },
};
/* Rohrwand und Sprengkammer führen beide jeden Takt ihren Zoom nach; es gilt der größere. */
let zoomR=1, zoomK=1;
function zoomSet(){ const v=Math.max(zoomR,zoomK); if(v!==zoomV){ zoomV=v; S=S0*v; } }
/** @param {any} sx @param {any} sy */ function wallTap(sx,sy){
  if(skNah()){ const w=toWorld(sx,sy); return skTapWith(SQ,w[0],w[1]); }
  if(!rwNah()) return false; const w=toWorld(sx,sy); return rwTapWith(RQ,w[0],w[1]);
}
function rwCalm(){ return rwCalmWith(RQ)||skNah(); }
register('rohrWand',function(dt){ rwUiTickWith(RQ,dt); },function(c,layer,x0,x1){ rwDrawWith(RQ,c,layer,x0,x1); });
/* Sprengkammern (Backlog-Idee 7): Lunte brennt, Pulver explodiert (systems/spreng.js). */
const SK={
  blast,
  steam,
  get realm(){ return realm; }, get FGT(){ return FGT; }, fogArr, fogHas, scanMobile, surfaceY,
  spark(/** @type {number} */ x,/** @type {number} */ y){ for(let k=0;k<3;k++) spawn(1,x,y,(Math.random()-.5)*90,-40-Math.random()*70,.35,3); },
};
for(const s of sprengWith(SK)) register(s.name,s.tick);
/** @param {any} k */ function skBuild(/** @type {number} */ k){ return skBuildWith(SK,k); }
function skNext(){ return SKON.on&&!realm?skNextWith(SK):null; }
/* Sprengkammer im Nah-Modus (ui/spreng.js): Zoom, Teile legen, Zünden, Lohn. */
const SQ={
  get LOG(){ return LOG; }, get realm(){ return realm; },
  speak, say, uiOpen, rr, circle, emo, confetti, banner, hudLoot, pulse,
  heroDirty(){ ST.heroDirty=true; },
  vw(){ return W/S0; },
  zoom(/** @type {number} */ v){ zoomK=v; zoomSet(); },
  /* Nur Funken, Rauch, Knall und Wackeln: Die Kette selbst rechnet das Kachelmodell, die Welt bleibt heil. */
  boom(/** @type {number} */ x,/** @type {number} */ y,/** @type {boolean} */ big){
    const k=big?1.8:1;
    for(let i=0;i<(big?36:18);i++) spawn(1,x,y,(Math.random()-.5)*260*k,(Math.random()-.6)*260*k,.4+Math.random()*.4,6+Math.random()*6);
    smoke(x,y-6,big?14:6); shake=Math.max(shake,big?.6:.3); sfx('boom');
  },
};
/** @param {any} wx @param {any} wy */ function skTap(/** @type {number} */ wx,/** @type {number} */ wy){ return skTapWith(SQ,wx,wy); }
register('sprengNah',function(dt){ skUiTickWith(SQ,dt); },function(c,layer,x0,x1){ skDrawWith(SQ,c,layer,x0,x1); });
/** @param {any} s @param {any} dt */ function safe(s,dt){ safeWith(errAdd,s,dt); }

/* Gold und Edelsteine gibt es nicht mehr (Vereinfachungsplan Schritt 2). Was noch da ist, wird einmal in Zahnräder getauscht:
   je angefangene GOLDZ Gold und je angefangene GEMZ Edelsteine ein Zahnrad. Danach stehen beide auf 0, also passiert es nur einmal. */
const GOLDZ=50, GEMZ=10;
function goldSwap(){ return goldSwapWith(DY); }
function start(){ return startWith(APP); }
/*@test-hook*/
document.addEventListener('visibilitychange',function(){ if(document.hidden) saveGame(false); });
const hot=/** @type {any} */ (window).claude&&/** @type {any} */ (window).claude.hot;
if(hot&&hot.snapshot){ try{ hot.snapshot(function(){ saveGame(false); return {}; }); }catch(_){} }
if(hot&&hot.ready) hot.ready(start); else start();
}
