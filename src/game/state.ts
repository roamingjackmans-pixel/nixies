// The save file and the things the rest of the game does to it (party, Play Pen, bag, flags, the Nixipedia).
import { ITEMS } from '../data/items';
import { species } from '../data/species';
import { heal, makeNixie, maxHp, sexFor, type MakeOpts } from './calc';
import { Rng, hash } from './rng';
import type { Daycare, Egg, Nixie } from './types';

export const SAVE_VERSION = 3;
export const PARTY_MAX = 4;
export const PEN_MAX = 240;

/**
 * Challenge rules, chosen at New game and never changed afterwards. cap: Nixies stop gaining experience at the top
 * level of the next Master Tamer's team (src/game/rules.ts). hard: Hardcore, stronger tamers who play better
 * (src/world/trainers.ts). nuz: Nuzlocke, one Nixie per area and death on fainting (src/game/rules.ts).
 */
export interface Rules {
  cap: boolean;
  hard: boolean;
  nuz: boolean;
}
export const NO_RULES: Rules = { cap: false, hard: false, nuz: false };

/** Nuzlocke: what became of the first Nixie met in an area */
export type AreaOutcome = 'befriended' | 'fainted' | 'got away';

/** Nuzlocke: a Nixie laid to rest at a Play Pen */
export interface Fallen {
  name: string;
  sp: number;
  lv: number;
  /** where it was befriended */
  met: string;
  /** how it died */
  died: string;
  /** the Nixie it was (Nixie.uid), so the Nuzlocke log can tell whose area it was */
  uid?: string;
}

export interface Options {
  /** 0 slow, 1 normal, 2 fast, 3 instant */
  text: number;
  /** battle animation speed multiplier */
  battle: number;
  sound: number;
  music: number;
  /** show the on-screen pad even without touch */
  pad: boolean;
}

export interface Save {
  v: number;
  name: string;
  /** tamer id shown on the card, also the original-tamer id of your Nixies */
  id: string;
  /** player look: 0 or 1 */
  look: number;
  party: Nixie[];
  pen: Nixie[];
  bag: Record<string, number>;
  money: number;
  flags: Record<string, number>;
  map: string;
  x: number;
  y: number;
  dir: number;
  /** where you wake up after a wipe-out */
  home: { map: string; x: number; y: number };
  seen: number[];
  caught: number[];
  playMs: number;
  steps: number;
  seed: number;
  stats: Record<string, number>;
  opts: Options;
  updated: number;
  started: number;
  /** challenge rules (version 2) */
  rules: Rules;
  /** Nuzlocke: the first Nixie met in each area (src/game/rules.ts areaOf) and what became of it */
  areas: Record<string, { sp: number; how: AreaOutcome; uid?: string }>;
  /** Nuzlocke: the Nixies laid to rest */
  fallen: Fallen[];
  /** Nuzlocke: the whole party fell, the run is over, and the save is a memorial */
  over?: number;
  /** the Daycare: the pair staying there, their eggs on the shelf, and the gear the Nanny holds (version 3) */
  daycare: Daycare;
  /** eggs you are carrying; they hatch as you walk (version 3) */
  eggs: Egg[];
}

/** an empty Daycare (the rules are in src/game/breed.ts) */
export const newDaycare = (): Daycare => ({ pair: [], steps: 0, shelf: [], gear: [], fav: 'f' });

export function newSave(name: string, look = 0, rules: Rules = NO_RULES): Save {
  const seed = (Date.now() ^ hash(name + Math.random())) | 0;
  return {
    v: SAVE_VERSION, name, id: String(10000 + (Math.abs(seed) % 89999)), look,
    party: [], pen: [], bag: {}, money: 1500, flags: {},
    map: 'home2f', x: 4, y: 4, dir: 0, home: { map: 'home1f', x: 5, y: 5 },
    seen: [], caught: [], playMs: 0, steps: 0, seed, stats: {},
    opts: { text: 1, battle: 1, sound: 0.7, music: 0.5, pad: false },
    updated: Date.now(), started: Date.now(),
    rules: { ...rules }, areas: {}, fallen: [],
    daycare: newDaycare(), eggs: [],
  };
}

/** bring an older save up to date; returns null if it cannot be read */
export function migrate(raw: unknown): Save | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Save;
  if (typeof s.v !== 'number' || !Array.isArray(s.party) || typeof s.map !== 'string') return null;
  const fresh = newSave(s.name || 'Tamer');
  s.opts = { ...fresh.opts, ...(s.opts ?? {}) };
  s.flags ??= {};
  s.bag ??= {};
  s.pen ??= [];
  s.seen ??= [];
  s.caught ??= [];
  s.stats ??= {};
  s.home ??= fresh.home;
  s.look ??= 0;
  // version 2: challenge rules (off for every save from before them) and the Nuzlocke log
  s.rules = { ...NO_RULES, ...(s.rules ?? {}) };
  s.areas ??= {};
  s.fallen ??= [];
  // version 3: the Daycare, the eggs you carry, and every Nixie female or male (but for the Four Good Boys)
  const d = (s.daycare ?? {}) as Partial<Daycare>;
  s.daycare = {
    pair: Array.isArray(d.pair) ? d.pair.slice(0, 2) : [],
    steps: Math.max(0, Math.floor(Number(d.steps) || 0)),
    shelf: Array.isArray(d.shelf) ? d.shelf.filter((e) => e && e.n) : [],
    gear: Array.isArray(d.gear) ? d.gear.filter((id) => !!ITEMS[id]?.gear) : [],
    fav: d.fav === 'm' ? 'm' : 'f',
  };
  s.eggs = Array.isArray(s.eggs) ? s.eggs.filter((e) => e && e.n) : [];
  s.v = SAVE_VERSION;
  for (const n of everyNixie(s)) {
    n.ev ??= [0, 0, 0, 0, 0, 0];
    n.iv ??= [15, 15, 15, 15, 15, 15];
    n.bond ??= 70;
    n.hp = Math.max(0, Math.min(n.hp ?? 0, maxHp(n)));
    const sex = n.sex === 'f' || n.sex === 'm' ? n.sex : sexFor(species(n.sp), n.uid);
    if (sex && species(n.sp).female !== null) n.sex = sex;
    else delete n.sex;
  }
  return s;
}

/** every Nixie a save holds: the party, the Play Pen, the pair at the Daycare, and the ones still in eggs */
export function everyNixie(s: Save): Nixie[] {
  return [...s.party, ...s.pen, ...(s.daycare?.pair ?? []), ...(s.daycare?.shelf ?? []).map((e) => e.n), ...(s.eggs ?? []).map((e) => e.n)];
}

// ------------------------------------------------------------------ the game in play

export const G = {
  save: newSave('Tamer'),
  /** random numbers for the world: encounters, new Nixies */
  rng: new Rng(1),
  /** true while a FlashGames run is on: nothing is saved */
  flash: false,
  /** called after anything worth saving happens */
  onChange: (): void => {},
};

export function loadSave(s: Save): void {
  G.save = s;
  G.rng = new Rng((s.seed ^ (s.steps * 2654435761)) | 0);
}

export const flag = (k: string): number => G.save.flags[k] ?? 0;
export function setFlag(k: string, v = 1): void {
  if (v) G.save.flags[k] = v;
  else delete G.save.flags[k];
}
export function stat(k: string, add = 1): void {
  G.save.stats[k] = (G.save.stats[k] ?? 0) + add;
}

export const have = (id: string): number => G.save.bag[id] ?? 0;
export function give(id: string, n = 1): void {
  if (!ITEMS[id]) throw new Error(`no item ${id}`);
  G.save.bag[id] = Math.min(999, have(id) + n);
}
export function take(id: string, n = 1): boolean {
  const cur = have(id);
  if (cur < n) return false;
  if (cur === n) delete G.save.bag[id];
  else G.save.bag[id] = cur - n;
  return true;
}

export function see(sp: number): void {
  if (!G.save.seen.includes(sp)) G.save.seen.push(sp);
}
export function registerCaught(sp: number): boolean {
  see(sp);
  if (G.save.caught.includes(sp)) return false;
  G.save.caught.push(sp);
  return true;
}

/** stamps (badges) earned from Master Tamers */
export function stamps(): number {
  let n = 0;
  for (let i = 1; i <= 8; i++) if (flag(`stamp${i}`)) n++;
  return n;
}

/** make a Nixie that belongs to the player */
export function mint(sp: number, lv: number, o: MakeOpts = {}): Nixie {
  return makeNixie(sp, lv, G.rng, { ot: G.save.name, otId: G.save.id, map: G.save.map, ...o });
}

/** add a Nixie: to the party if there is room, otherwise to the Play Pen. Returns where it went. */
export function addNixie(n: Nixie): 'party' | 'pen' {
  registerCaught(n.sp);
  if (G.save.party.length < PARTY_MAX) {
    G.save.party.push(n);
    return 'party';
  }
  heal(n);
  G.save.pen.push(n);
  return 'pen';
}

export function healParty(): void {
  for (const n of G.save.party) heal(n);
}

export function partyAlive(): boolean {
  return G.save.party.some((n) => n.hp > 0);
}

/** there is a party, and every Nixie in it is knocked out */
export function wipedOut(): boolean {
  return G.save.party.length > 0 && !partyAlive();
}

/** how far through the Nixipedia the player is */
export function dexCounts(): { seen: number; caught: number } {
  return { seen: G.save.seen.length, caught: G.save.caught.length };
}

export function speciesName(sp: number): string {
  return species(sp).name;
}
