// The challenge rules a save can be started with (New game, never changed afterwards; G.save.rules):
//
// - Level cap: Nixies stop gaining experience at the top level of the next Master Tamer's team (after the eighth,
//   the Champion's), and there is no cap once you are Champion.
// - Hardcore: stronger tamer teams who play better (src/world/trainers.ts).
// - Nuzlocke: only the first wild Nixie you meet in each area can be befriended (a kind you already have does not
//   count: keep looking), a cave is one area however many floors it has, and a Nixie that faints is dead. Nothing
//   heals it; its moves stay in the deck until another Nixie takes its place at a Play Pen, where it is laid to rest.
//   If the whole party falls, the run is over and the save becomes a memorial.
import { species } from '../data/species';
import { nameOf } from '../game/calc';
import { G, flag, type AreaOutcome, type Fallen } from '../game/state';
import type { Nixie } from '../game/types';
import { allMapIds, getMap, hasMap } from './maps';
import { trainer } from './trainers';

/** what each rule is, for the New game screen and the Tamer Card */
export const RULE_TEXT = {
  cap: { name: 'Level cap', short: 'LEVEL CAP', text: 'Your Nixies stop gaining experience at the level of the strongest Nixie the next Master Tamer has. No cap once you are Champion.' },
  hard: { name: 'Hardcore', short: 'HARDCORE', text: 'Tamers have stronger teams and play much better. It takes a well-built team to beat each Master Tamer and the League.' },
  nuz: { name: 'Nuzlocke', short: 'NUZLOCKE', text: 'Only the first Nixie you meet in each area can be befriended. A Nixie that faints is dead. Lose your whole party and the run is over.' },
};

// ------------------------------------------------------------------ level cap

const topLevel = (id: string): number => Math.max(...trainer(id).team.map((t) => t.lv));

/** the level Nixies cannot grow past right now, or null when there is no cap */
export function levelCap(): number | null {
  if (!G.save.rules?.cap || flag('champion')) return null;
  for (let n = 1; n <= 8; n++) if (!flag(`stamp${n}`)) return topLevel(`tamer${n}`);
  return topLevel('champion');
}

/** who sets the cap right now, for messages */
export function capSetter(): string {
  for (let n = 1; n <= 8; n++) if (!flag(`stamp${n}`)) return trainer(`tamer${n}`).name;
  return 'the Champion';
}

// ------------------------------------------------------------------ Nuzlocke areas

/** a cave is one area, however many floors it has: later floors count as the first */
const FLOORS: Record<string, string> = { seacave2: 'seacave1', mtregret2: 'mtregret1', victoryroad2: 'victoryroad1' };

export function areaOf(mapId: string): string {
  return FLOORS[mapId] ?? mapId;
}

export function areaName(area: string): string {
  return getMap(area).name;
}

let areaList: string[] | null = null;
/** every area with wild Nixies, in the order you travel */
export function wildAreas(): string[] {
  if (areaList) return areaList;
  const out: string[] = [];
  for (const id of allMapIds()) {
    const m = getMap(id);
    if (!m.wild?.length && !m.waterWild?.length) continue;
    const a = areaOf(id);
    if (!out.includes(a)) out.push(a);
  }
  return (areaList = out);
}

export const nuzlocke = (): boolean => !!G.save.rules?.nuz;

/**
 * Nuzlocke, as a wild Nixie appears: 'free' no Nuzlocke (or a legendary), 'first' this area's one chance, 'dupe' a
 * kind you already have (it does not count: keep looking), 'done' this area's chance is used.
 */
export function wildChance(mapId: string, sp: number, legend = false): 'free' | 'first' | 'dupe' | 'done' {
  if (!nuzlocke() || legend) return 'free';
  if (G.save.areas[areaOf(mapId)]) return 'done';
  if (G.save.caught.includes(sp)) return 'dupe';
  return 'first';
}

/** Nuzlocke: what became of an area's first Nixie */
export function recordArea(mapId: string, sp: number, how: AreaOutcome, uid?: string): void {
  G.save.areas[areaOf(mapId)] = { sp, how, ...(uid ? { uid } : {}) };
}

/** what to say as the wild Nixie appears */
export function chanceText(chance: 'first' | 'dupe' | 'done', mapId: string, sp: number): string {
  const name = species(sp).name;
  const area = areaName(areaOf(mapId));
  if (chance === 'first') return `A wild ${name}! Your one chance in ${area}.`;
  if (chance === 'dupe') return `A wild ${name}. You have one already, so it does not count. Keep looking.`;
  return `A wild ${name}. You have met your Nixie for ${area}. No befriending here.`;
}

// ------------------------------------------------------------------ Nuzlocke deaths

/** after a battle: every Nixie of yours that fainted is dead (Nuzlocke only); returns the ones that just died */
export function markDead(how: string): Nixie[] {
  if (!nuzlocke()) return [];
  const died: Nixie[] = [];
  for (const n of G.save.party) {
    if (n.hp > 0 || n.dead) continue;
    n.dead = how;
    died.push(n);
  }
  return died;
}

/** a map id or a place name, as a place name */
function placeName(where: string): string {
  return hasMap(where) ? getMap(where).name : where;
}

/** Nuzlocke: a dead Nixie leaves for good; returns its entry in the save's list of the fallen */
export function layToRest(n: Nixie): Fallen {
  const f: Fallen = { name: nameOf(n), sp: n.sp, lv: n.lv, met: placeName(n.metMap), died: n.dead ?? 'fell', uid: n.uid };
  G.save.fallen.push(f);
  return f;
}
