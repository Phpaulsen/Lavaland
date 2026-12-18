// Übergangsfassade ST (ADR 0001 Punkt 9): ein Objekt mit get/set je neu zugewiesenem Namen, der aus legacy.js umgezogen ist (Welt: world.js, Spielzustand: game.js, Lernkern: learn.js, Rätsel: puzzles.js).
// app/wire.js schreibt x als ST.x (Codemod, tools/arch/codemod.mjs). Lesen gibt den aktuellen Wert des Moduls, Schreiben ruft den Setter.
// Name ST statt G: G ist die Schwerkraft (core/world/const.js). Die Fassade bleibt, bis der Zustand aus app/wire.js nach state/ gezogen ist (Aufräumen B, migration-plan.md).
import { BIO, STR, CRE, PICKS, PADS, DECO, EGGS, LOOT, DROPS, stI, NT0, NC0, seen, eggGot, lootGot, orbGot,
  setBIO, setSTR, setCRE, setPICKS, setPADS, setDECO, setEGGS, setLOOT, setDROPS, setStI, setNT0, setNC0, setSeen, setEggGot, setLootGot, setOrbGot } from './world.js';
import { gold, gems, lootDirty, heroDirty, setGold, setGems, setLootDirty, setHeroDirty, ready, saving, frozen, diskLock, traveling, paused, tool, task, talkLock, setReady, setSaving, setFrozen, setDiskLock, setTraveling, setPaused, setToolV, setTask, setTalkLock, energy, found, hidden, props, tracks, zips, matGot, pzGot, setEnergy, setFound, setHidden, setProps, setTracks, setZips, setMatGot, setPzGot } from './game.js';
import { qcur, pending, battShown, battLow, warnS, FS, lastF, lastDom, setQcur, setPending, setBattShown, setBattLow, setWarnS, setFS, setLastF, setLastDom } from './learn.js';
import { pzc, pzTm, doorQ, SCQ, setPzc, setPzTm, setDoorQ, setSCQ } from './puzzles.js';

/** @type {{ BIO: any[], STR: any[], CRE: any[], PICKS: any[], PADS: any[], DECO: any[], EGGS: any[], LOOT: any[], DROPS: any[], stI: number, NT0: number, NC0: number, seen: Record<string, any>, eggGot: Record<string, any>, lootGot: Record<string, any>, orbGot: Record<string, any>, gold: number, gems: number, lootDirty: boolean, heroDirty: boolean, ready: boolean, saving: boolean, frozen: boolean, diskLock: boolean, traveling: boolean, paused: boolean, tool: any, task: any, talkLock: number, energy: number, found: any, hidden: any[], props: any[], tracks: any[], zips: any[], matGot: any, pzGot: any, qcur: any, pending: any, battShown: number, battLow: boolean, warnS: number, FS: any, lastF: string, lastDom: string, pzc: any, pzTm: any[], doorQ: any, SCQ: any }} */
export const ST={
  get BIO(){ return BIO; }, set BIO(v){ setBIO(v); },
  get STR(){ return STR; }, set STR(v){ setSTR(v); },
  get CRE(){ return CRE; }, set CRE(v){ setCRE(v); },
  get PICKS(){ return PICKS; }, set PICKS(v){ setPICKS(v); },
  get PADS(){ return PADS; }, set PADS(v){ setPADS(v); },
  get DECO(){ return DECO; }, set DECO(v){ setDECO(v); },
  get EGGS(){ return EGGS; }, set EGGS(v){ setEGGS(v); },
  get LOOT(){ return LOOT; }, set LOOT(v){ setLOOT(v); },
  get DROPS(){ return DROPS; }, set DROPS(v){ setDROPS(v); },
  get stI(){ return stI; }, set stI(v){ setStI(v); },
  get NT0(){ return NT0; }, set NT0(v){ setNT0(v); },
  get NC0(){ return NC0; }, set NC0(v){ setNC0(v); },
  get seen(){ return seen; }, set seen(v){ setSeen(v); },
  get eggGot(){ return eggGot; }, set eggGot(v){ setEggGot(v); },
  get lootGot(){ return lootGot; }, set lootGot(v){ setLootGot(v); },
  get orbGot(){ return orbGot; }, set orbGot(v){ setOrbGot(v); },
  get gold(){ return gold; }, set gold(v){ setGold(v); },
  get gems(){ return gems; }, set gems(v){ setGems(v); },
  get lootDirty(){ return lootDirty; }, set lootDirty(v){ setLootDirty(v); },
  get heroDirty(){ return heroDirty; }, set heroDirty(v){ setHeroDirty(v); },
  get ready(){ return ready; }, set ready(v){ setReady(v); },
  get saving(){ return saving; }, set saving(v){ setSaving(v); },
  get frozen(){ return frozen; }, set frozen(v){ setFrozen(v); },
  get diskLock(){ return diskLock; }, set diskLock(v){ setDiskLock(v); },
  get traveling(){ return traveling; }, set traveling(v){ setTraveling(v); },
  get paused(){ return paused; }, set paused(v){ setPaused(v); },
  get tool(){ return tool; }, set tool(v){ setToolV(v); },
  get task(){ return task; }, set task(v){ setTask(v); },
  get talkLock(){ return talkLock; }, set talkLock(v){ setTalkLock(v); },
  get energy(){ return energy; }, set energy(v){ setEnergy(v); },
  get found(){ return found; }, set found(v){ setFound(v); },
  get hidden(){ return hidden; }, set hidden(v){ setHidden(v); },
  get props(){ return props; }, set props(v){ setProps(v); },
  get tracks(){ return tracks; }, set tracks(v){ setTracks(v); },
  get zips(){ return zips; }, set zips(v){ setZips(v); },
  get matGot(){ return matGot; }, set matGot(v){ setMatGot(v); },
  get pzGot(){ return pzGot; }, set pzGot(v){ setPzGot(v); },
  get qcur(){ return qcur; }, set qcur(v){ setQcur(v); },
  get pending(){ return pending; }, set pending(v){ setPending(v); },
  get battShown(){ return battShown; }, set battShown(v){ setBattShown(v); },
  get battLow(){ return battLow; }, set battLow(v){ setBattLow(v); },
  get warnS(){ return warnS; }, set warnS(v){ setWarnS(v); },
  get FS(){ return FS; }, set FS(v){ setFS(v); },
  get lastF(){ return lastF; }, set lastF(v){ setLastF(v); },
  get lastDom(){ return lastDom; }, set lastDom(v){ setLastDom(v); },
  get pzc(){ return pzc; }, set pzc(v){ setPzc(v); },
  get pzTm(){ return pzTm; }, set pzTm(v){ setPzTm(v); },
  get doorQ(){ return doorQ; }, set doorQ(v){ setDoorQ(v); },
  get SCQ(){ return SCQ; }, set SCQ(v){ setSCQ(v); }
};
