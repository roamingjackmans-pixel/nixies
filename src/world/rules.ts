// The challenge rules a save can be started with (New game, never changed afterwards; G.save.rules):
//
// - Level cap: Nixies stop gaining experience at the top level of the next Master Tamer's team (after the eighth,
//   the Champion's), and there is no cap once you are Champion. With endless cake (Rules.cakes) the Bag has a Birthday
//   Cake that never runs out, to feed a Nixie up to the cap, and no shop buys or sells it.
// - Hardcore: stronger tamer teams who play better (src/world/trainers.ts).
// - Nuzlocke: only the first wild Nixie you meet in each area can be befriended (a kind you already have does not
//   count: keep looking), a cave is one area however many floors it has, and a Nixie that faints is dead. Nothing
//   heals it; its moves stay in the deck until another Nixie takes its place at a Play Pen, where it is laid to rest.
//   If the whole party falls, the run is over: it goes to the Memorial on the title screen and its slot is emptied.
// - Double XP (offered when a Soullocke is started, for both players): every source of experience gives twice as much.
// - Soullocke (its own mode, Save.soul): a Nuzlocke two friends play together, their runs tied area by area
//   (src/game/soul.ts). The Nuzlocke rules above all hold, and nuzlocke() is true for it. With No deaths
//   (Rules.nodeath) a Nixie that faints only faints, but its soul partner faints too, wherever it is; a party that
//   falls wakes at its last Care Club, as in a plain game. Everything else is still a Soullocke: deadly() is false.
import { species } from '../data/species';
import { nameOf } from '../game/calc';
import { STARTER, shut } from '../game/soul';
import { bandAt, type Band } from '../game/clock';
import { G, flag, type AreaOutcome, type Fallen, type Rules } from '../game/state';
import type { Nixie } from '../game/types';
import { allMapIds, getMap, hasMap } from './maps';
import type { MapDef, WildSlot } from './types';
import { trainer } from './trainers';

/** what each rule is, for the New game screen and the Tamer Card */
export const RULE_TEXT = {
  capOff: { name: 'Off', short: '', text: 'No Level cap. Grind to 100 before the first Master Tamer if you like. Nobody will stop you. Nobody will be impressed.' },
  cap: { name: 'Level cap', short: 'LEVEL CAP', text: 'Your Nixies stop gaining experience at the level of the strongest Nixie the next Master Tamer has. No cap once you are Champion. No more turning up to a knife fight with a tank.' },
  cakes: { name: 'Level cap with endless cake', short: 'CAP AND CAKE', text: 'The Level cap, and a Birthday Cake that never runs out: feed any Nixie up to the cap whenever you like. Skip the grind, keep the fair fight. No shop buys it. You cannot sell an endless cake. Nice try.' },
  hard: { name: 'Hardcore', short: 'HARDCORE', text: 'Tamers have stronger teams and play much better. It takes a well-built team to beat each Master Tamer and the League. They have been practising. You have been reading this.' },
  normy: { name: 'Normy', short: 'NORMY', text: 'The game as it was made. Tamers mostly know what they are doing, and so, mostly, do you.' },
  easy: { name: 'Cakewalk', short: 'CAKEWALK', text: 'Wild Nixies and tamers are a few levels lower and play sloppier, and every Nixie you beat gives experience as if it were five levels higher. For people with jobs.' },
  xp2: { name: 'Double XP', short: 'DOUBLE XP', text: 'Everything that gives experience gives twice as much, for both of you: every battle, and every Birthday Cake. Half the grinding. The same number of funerals.' },
  nodeath: { name: 'No deaths', short: 'NO DEATHS', text: 'A Nixie that faints only faints: no funerals. Its soul partner still faints with it, wherever it is, and the rest of the Soullocke holds. A party that falls wakes at its last Care Club. Still friends. Probably.' },
  nuz: { name: 'Nuzlocke', short: 'NUZLOCKE', text: 'Only the first Nixie you meet in each area can be befriended. A Nixie that faints is dead. Lose your whole party and the run is over. Bring tissues. Bring a shovel.' },
};

/** the three difficulties, easiest first: Cakewalk (Rules.easy), Normy (neither), Hardcore (Rules.hard) */
export const DIFFS = ['easy', 'normy', 'hard'] as const;
/** which of DIFFS a save's rules are */
export const diffOf = (r: Partial<Rules> | undefined): number => (r?.hard ? 2 : r?.easy ? 0 : 1);

// ------------------------------------------------------------------ double experience

/** how many times over experience is given: 2 with the Double XP rule, otherwise 1 */
export const xpTimes = (): number => (G.save.rules?.xp2 ? 2 : 1);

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

const areaList: (string[] | undefined)[] = [];
/** every area with wild Nixies, in the order you travel; `soul`: with the towns that have tall grass in a Soullocke */
export function wildAreas(soul = false): string[] {
  const k = soul ? 1 : 0;
  if (areaList[k]) return areaList[k];
  const out: string[] = [];
  for (const id of allMapIds()) {
    const m = getMap(id);
    if (!m.wild?.length && !m.waterWild?.length && !(soul && m.soul)) continue;
    const a = areaOf(id);
    if (!out.includes(a)) out.push(a);
  }
  return (areaList[k] = out);
}

export const nuzlocke = (): boolean => !!G.save.rules?.nuz;
/** a Nixie that faints dies, and losing the whole party ends the run: a Nuzlocke, but not a Soullocke with No deaths */
export const deadly = (): boolean => nuzlocke() && !G.save.rules?.nodeath;
/** Soullocke: this save is one half of a run two friends play together */
export const soullocke = (): boolean => !!G.save.soul;
/** Soullocke: the partner's tamer name, for messages */
export const soulPeer = (): string => G.save.soul?.partner?.name ?? 'your partner';

/** Soullocke: what a Nixie's area (Nixie.area) is called */
export function soulAreaName(area: string): string {
  if (area === STARTER) return 'the lab';
  if (hasMap(area)) return getMap(area).name;
  return area.startsWith('legend') ? 'the wilds' : 'a gift';
}

/** the light right now, by the game's clock */
export const bandNow = (): Band => bandAt(G.save.time ?? 0);

/** underground, or somewhere the sun never gets to */
export function underground(map: MapDef): boolean {
  return !!map.dark || map.biome === 'cave' || map.biome === 'icecave';
}

/** night by the game's clock, or underground: when night evolutions happen and Midnight Snacks work */
export function isDark(map: MapDef): boolean {
  return underground(map) || bandNow() === 'night';
}

/** out under the sun in the middle of the day: when day evolutions happen */
export function isSunny(map: MapDef): boolean {
  return !map.indoor && !underground(map) && bandNow() === 'day';
}

/** the light where the player is standing, for evolutions that care (a level-up from the Bag, a Care Club) */
export function lightHere(): { dark: boolean; sunny: boolean } {
  if (!hasMap(G.save.map)) return { dark: bandNow() === 'night', sunny: false };
  const m = getMap(G.save.map);
  return { dark: isDark(m), sunny: isSunny(m) };
}

/**
 * What lives in this map's tall grass or water right now (a town's tall grass is only there in a Soullocke:
 * MapDef.soul). Each slot says which light it comes out in; `band` picks one (the clock's, when left out).
 */
export function wildTable(map: MapDef, water: boolean, band: Band = bandNow()): WildSlot[] | undefined {
  const all = water ? map.waterWild : map.wild ?? (G.save.soul ? map.soul?.wild : undefined);
  return all?.filter((s) => !s.when || s.when.includes(band));
}

export type WildChance = 'free' | 'first' | 'dupe' | 'done' | 'shut';

/**
 * Nuzlocke, as a wild Nixie appears: 'free' no Nuzlocke (or a legendary), 'first' this area's one chance, 'dupe' a
 * kind you already have (it does not count: keep looking), 'done' this area's chance is used. Soullocke adds 'shut':
 * the partner's Nixie from this area is dead or was never theirs, so there is no chance here for you either.
 * `area` is the Nixie's area when it is not the map's (one of the Four Good Boys).
 */
export function wildChance(mapId: string, sp: number, legend = false, area = areaOf(mapId)): WildChance {
  if (G.save.soul && shut(G.save.soul, area)) return 'shut';
  if (!nuzlocke() || legend) return 'free';
  if (G.save.areas[areaOf(mapId)]) return 'done';
  if (G.save.caught.includes(sp)) return 'dupe';
  return 'first';
}

/** Nuzlocke: what became of an area's first Nixie */
export function recordArea(mapId: string, sp: number, how: AreaOutcome, uid?: string): void {
  G.save.areas[areaOf(mapId)] = { sp, how, ...(uid ? { uid } : {}) };
}

/** what to say as the wild Nixie appears (a Soullocke only says the first: fightWild) */
export function chanceText(chance: 'first' | 'dupe' | 'done', mapId: string, sp: number): string {
  const name = species(sp).name;
  const area = areaName(areaOf(mapId));
  if (chance === 'first') return `A wild ${name}! Your one chance in ${area}.`;
  if (chance === 'dupe') return `A wild ${name}. You have one already, so it does not count. Keep looking.`;
  return `A wild ${name}. You have met your Nixie for ${area}. No befriending here.`;
}

/** the Bag's line when the Play Pen has no room left */
export const PEN_FULL_TEXT = 'No befriending: the Play Pen is full. Let a few go at any Care Club to make room.';

/** why this wild Nixie cannot be befriended, for the line under the Bag in a battle */
export function whyNot(chance: 'dupe' | 'done' | 'shut', mapId: string): string {
  if (chance === 'shut') return `No befriending: ${soulPeer()} has no Nixie from here, so neither do you.`;
  if (chance === 'dupe') return 'No befriending: you have this kind already, so it does not count. Keep looking.';
  return `No befriending: you have met your Nixie for ${areaName(areaOf(mapId))}.`;
}

// ------------------------------------------------------------------ Nuzlocke deaths

/**
 * After a battle: every Nixie of yours that fainted is dead (Nuzlocke only); returns the ones that just died.
 * A Soullocke with No deaths counts the faints instead, by area, for the partner's game (Soul.kos): `fell` is the
 * uid of each of yours knocked out in the battle, once for every time (one revived in it can fall again).
 */
export function markDead(how: string, fell: readonly string[] = []): Nixie[] {
  const soul = G.save.soul;
  if (soul && G.save.rules?.nodeath) {
    for (const uid of fell) {
      const area = G.save.party.find((n) => n.uid === uid)?.area;
      if (area) soul.kos[area] = (soul.kos[area] ?? 0) + 1;
    }
    return [];
  }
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

/** the gravestone of a dead Nixie */
export function fallenOf(n: Nixie): Fallen {
  return { name: nameOf(n), sp: n.sp, lv: n.lv, met: placeName(n.metMap), died: n.dead ?? 'fell', uid: n.uid, ...(n.area ? { area: n.area } : {}) };
}

/** Nuzlocke: a dead Nixie leaves for good; returns its entry in the save's list of the fallen */
export function layToRest(n: Nixie): Fallen {
  const f = fallenOf(n);
  G.save.fallen.push(f);
  return f;
}
