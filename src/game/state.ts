// The save file and the things the rest of the game does to it (party, Play Pen, bag, flags, the Nixipedia).
import { ITEMS, QUICK_USE } from '../data/items';
import { species } from '../data/species';
import { GLITTER_BED, GLITTER_BOMB, GLITTER_ODDS, heal, makeNixie, maxHp, nameOf, sexFor, type MakeOpts } from './calc';
import type { BabyOpts } from './breed';
import { START_TIME } from './clock';
import { Rng, hash } from './rng';
import { STARTER, cleanSoul, type Soul } from './soul';
import type { Daycare, Egg, Nixie } from './types';

export const SAVE_VERSION = 13;
export const PARTY_MAX = 4;
/** how many the Play Pen holds (500 since 2026-12-06: a full pen is about 140 KB of save, 36 KB in the cloud) */
export const PEN_MAX = 500;
/** how many saved parties the Play Pen keeps (2026-12-07; the rules are in src/game/parties.ts) */
export const PARTIES = 10;
/** how long a saved party's name may be (as long as a nickname) */
export const PARTY_NAME_MAX = 12;

/** a saved party: its name ('' for "Party n") and its Nixies (Nixie.uid), at most four */
export interface SavedParty {
  name: string;
  uids: string[];
}

/** ten empty saved parties, the first holding `party` (a new game, or a save from before saved parties) */
export function newParties(party: Nixie[] = []): SavedParty[] {
  return Array.from({ length: PARTIES }, (_, k) => ({ name: '', uids: k === 0 ? party.map((n) => n.uid) : [] }));
}

/** saved parties read from a save: always ten, names that fit, no uid twice in one */
export function cleanParties(raw: unknown, party: Nixie[]): SavedParty[] {
  if (!Array.isArray(raw)) return newParties(party);
  return Array.from({ length: PARTIES }, (_, k) => {
    const p = raw[k] as Partial<SavedParty> | undefined;
    const name = typeof p?.name === 'string' ? p.name.replace(/[^\x20-\x7e]/g, '').trim().slice(0, PARTY_NAME_MAX) : '';
    const uids = Array.isArray(p?.uids) ? [...new Set(p.uids.filter((u): u is string => typeof u === 'string' && !!u))].slice(0, PARTY_MAX) : [];
    return { name, uids };
  });
}

/**
 * Challenge rules, chosen at New game and never changed afterwards. cap: Nixies stop gaining experience at the top
 * level of the next Master Tamer's team (src/game/rules.ts). hard: Hardcore, stronger tamers who play better
 * (src/world/trainers.ts). easy: Cakewalk, the other end: lower foes who play sloppier and are worth more experience
 * (world/trainers.ts CAKE); never with hard. Neither is Normy, the game as it was made. nuz: Nuzlocke, one Nixie per area and death on fainting (src/game/rules.ts). xp2: Double
 * XP, every source of experience gives twice as much (offered when a Soullocke is started, for both players).
 * cakes: with cap, a Birthday Cake that never runs out and that no shop buys (version 9). nodeath: a Soullocke where
 * a Nixie that faints only faints, and takes its soul partner down with it (version 9; src/game/soul.ts).
 */
export interface Rules {
  cap: boolean;
  hard: boolean;
  easy?: boolean;
  nuz: boolean;
  xp2?: boolean;
  cakes?: boolean;
  nodeath?: boolean;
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
  /** Soullocke: the area it came from (Nixie.area), so its soul partner is known to be dead too */
  area?: string;
}

/**
 * A run that ended: a Nuzlocke or Soullocke whose whole party fell. Its save slot is emptied, and this is what is
 * kept of it, for the Memorial on the title screen (src/net/cloud.ts keeps the list).
 */
export interface Memorial {
  /** the save it was (its tamer id and when it was started) */
  id: string;
  name: string;
  look: number;
  kind: 'nuz' | 'soul';
  /** Soullocke: who the run was shared with */
  partner?: string;
  cap: boolean;
  hard: boolean;
  easy?: boolean;
  fallen: Fallen[];
  stamps: number;
  caught: number;
  playMs: number;
  started: number;
  ended: number;
  /** the name of the place where it ended */
  where: string;
}

/** what is kept of a run that ended (`where`: the name of the place, `ended`: when) */
export function memorialOf(s: Save, where: string, ended: number): Memorial {
  return {
    id: `${s.id}-${s.started}`, name: s.name, look: s.look, kind: s.soul ? 'soul' : 'nuz',
    ...(s.soul?.partner ? { partner: s.soul.partner.name } : {}),
    cap: !!s.rules?.cap, hard: !!s.rules?.hard, ...(s.rules?.easy && !s.rules.hard ? { easy: true } : {}),
    fallen: s.fallen.slice(), stamps: Object.keys(s.flags).filter((k) => /^stamp\d$/.test(k)).length, caught: s.caught.length,
    playMs: s.playMs, started: s.started, ended, where,
  };
}

/** a memorial read from storage or the cloud: null unless it is one */
export function cleanMemorial(raw: unknown): Memorial | null {
  const r = raw as Partial<Memorial> | null;
  if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !r.id || typeof r.name !== 'string' || !Array.isArray(r.fallen)) return null;
  const num = (v: unknown): number => Math.max(0, Math.floor(Number(v) || 0));
  const str = (v: unknown, n: number): string => String(v ?? '').replace(/[^\x20-\x7e]/g, '').slice(0, n);
  const fallen: Fallen[] = [];
  for (const f of r.fallen.slice(0, 300)) {
    if (!f || typeof f !== 'object' || !Number.isInteger(f.sp) || f.sp < 1) continue;
    fallen.push({ name: str(f.name, 12), sp: f.sp, lv: Math.max(1, Math.min(100, num(f.lv))), met: str(f.met, 24), died: str(f.died, 90) });
  }
  return {
    id: r.id.slice(0, 40), name: str(r.name, 12) || 'Tamer', look: r.look === 1 ? 1 : 0, kind: r.kind === 'soul' ? 'soul' : 'nuz',
    ...(r.partner ? { partner: str(r.partner, 12) } : {}), cap: !!r.cap, hard: !!r.hard, ...(r.easy && !r.hard ? { easy: true } : {}), fallen,
    stamps: Math.min(8, num(r.stamps)), caught: num(r.caught), playMs: num(r.playMs), started: num(r.started), ended: num(r.ended), where: str(r.where, 24),
  };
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
  /** Nuzlocke: the whole party fell and the run is over. Its slot is emptied and it goes to the Memorial (the title
   * screen does that for a save that was closed in the middle of its ending) */
  over?: number;
  /** the Daycare: the pair staying there, their eggs on the shelf, and the gear the Nanny holds (version 3) */
  daycare: Daycare;
  /** eggs you are carrying; they hatch as you walk (version 3) */
  eggs: Egg[];
  /** Soullocke: this save is one half of a run two friends play together (version 4; src/game/soul.ts) */
  soul?: Soul;
  /** the game's own clock: minutes past midnight, 0 to 1440 (version 7; src/game/clock.ts) */
  time: number;
  /** the saved parties (version 8; src/game/parties.ts). The active one's Nixies are `party` itself; its own uids
   * are brought up to date when you switch away from it */
  parties: SavedParty[];
  /** which saved party you walk with (0 to 9) */
  active: number;
  /** the three saved parties chosen at the League's door, the only ones its attendants will swap between (version 11) */
  league?: number[];
  /** the key item registered in the Bag: holding MENU uses it (version 13; `QUICK_USE` in data/items.ts) */
  reg?: string;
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
    time: START_TIME,
    parties: newParties(), active: 0,
  };
}

/** bring an older save up to date; returns null if it cannot be read */
export function migrate(raw: unknown): Save | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Save;
  if (typeof s.v !== 'number' || !Array.isArray(s.party) || typeof s.map !== 'string') return null;
  const was = s.v;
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
  if (!s.rules.xp2) delete s.rules.xp2;
  // version 6: the Cakewalk difficulty (a save without it has no such key, and Hardcore wins over it)
  if (!s.rules.easy || s.rules.hard) delete s.rules.easy;
  s.areas ??= {};
  s.fallen ??= [];
  // version 3: the Daycare, the eggs you carry, and every Nixie female or male (but for the Four Good Boys)
  const d = (s.daycare ?? {}) as Partial<Daycare>;
  // the Glittery Bed was gear the Nanny held for a day (2026-12-10); it is a key item now, back in the Bag
  if (Array.isArray(d.gear) && d.gear.includes('glitterybed')) s.bag.glitterybed = 1;
  s.daycare = {
    pair: Array.isArray(d.pair) ? d.pair.slice(0, 2) : [],
    steps: Math.max(0, Math.floor(Number(d.steps) || 0)),
    shelf: Array.isArray(d.shelf) ? d.shelf.filter((e) => e && e.n) : [],
    gear: Array.isArray(d.gear) ? d.gear.filter((id) => !!ITEMS[id]?.gear) : [],
    fav: d.fav === 'm' ? 'm' : 'f',
  };
  s.eggs = Array.isArray(s.eggs) ? s.eggs.filter((e) => e && e.n) : [];
  // version 4: Soullocke (a save is one half of a run, or it has no soul block at all)
  // version 5: soul partners share a name (Soul.called; cleanSoul gives an older save an empty list, and the names
  // its Nixies already have are put in it when the game starts: shareNames)
  const soul = cleanSoul(s.soul);
  if (soul) {
    s.soul = soul;
    s.rules.nuz = true;
  } else delete s.soul;
  // version 9: the Level cap with endless cake, and the Soullocke without deaths (no such key: off)
  if (!s.rules.cakes || !s.rules.cap) delete s.rules.cakes;
  if (!s.rules.nodeath || !s.soul) delete s.rules.nodeath;
  // version 10: the Quick Retreat (Dusty's) and the Teleporter (Rex's) for a save already past them, and the Care
  // Clubs it has been to (scenes/travel.ts), which nobody wrote down before: where it last rested, and the Care Club
  // of every town whose Master Tamer it has beaten (and the Plateau's for a Champion)
  if (was < 10) {
    if (s.flags.stamp4) s.bag.retreat = 1;
    if (s.flags.stamp7) s.bag.teleporter = 1;
    const towns = ['pebblebrook', 'mulchhollow', 'portbrine', 'grumblegulch', 'fogbottom', 'saltlick', 'cinderhaven', 'chillington'];
    towns.forEach((t, i) => {
      if (s.flags[`stamp${i + 1}`]) s.flags[`cc_${t}`] = 1;
    });
    if (s.flags.champion) s.flags.cc_plateau = 1;
    if (s.home.map.endsWith('_care')) s.flags[`cc_${s.home.map.slice(0, -5)}`] = 1;
  }
  // version 7: the game's own clock. A save from before it opens at two in the afternoon, like a new game
  s.time = Number.isFinite(s.time) ? Math.max(0, Math.min(1439.99, s.time)) : START_TIME;
  // version 8: saved parties. A save from before them has its party as Party 1, and nine empty ones
  s.parties = cleanParties(s.parties, s.party);
  s.active = Number.isInteger(s.active) && s.active >= 0 && s.active < PARTIES ? s.active : 0;
  // version 11: the League's three teams (none before it; only party numbers that exist)
  if (Array.isArray(s.league)) s.league = [...new Set(s.league.filter((k) => Number.isInteger(k) && k >= 0 && k < PARTIES))].slice(0, 3);
  else delete s.league;
  s.parties[s.active]!.uids = s.party.map((n) => n.uid);
  // version 13: a registered key item (none before it; only one that can be)
  if (!QUICK_USE.includes(s.reg as string)) delete s.reg;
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
  // version 12: one of each family in a team (not a Soullocke: the host's swaps keep it from now on)
  if (was < 12 && !s.soul) {
    oneOfEach(s);
    s.parties[s.active]!.uids = s.party.map((n) => n.uid);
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

/** the Birthday Cake that never runs out: the Level cap with endless cake (Rules.cakes); no shop buys it */
export const endless = (id: string): boolean => id === 'birthdaycake' && !!G.save.rules?.cap && !!G.save.rules.cakes;
export const have = (id: string): number => (endless(id) ? 999 : G.save.bag[id] ?? 0);
export function give(id: string, n = 1): void {
  if (!ITEMS[id]) throw new Error(`no item ${id}`);
  if (endless(id)) return;
  G.save.bag[id] = Math.min(999, have(id) + n);
}
export function take(id: string, n = 1): boolean {
  if (endless(id)) return true;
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
  return makeNixie(sp, lv, G.rng, { ot: G.save.name, otId: G.save.id, map: G.save.map, glitter: glitterChance(), ...o });
}

/** the chance a new Nixie of yours, or a wild one, glitters: four times the usual with the Glitter Bomb */
export function glitterChance(): number {
  return (have('glitterbomb') > 0 ? GLITTER_BOMB : 1) / GLITTER_ODDS;
}

/** what an egg laid for this save is made with: its tamer, and the luck of the Glitter Bomb and the Glittery Bed */
export function eggOpts(): BabyOpts {
  const luck = (have('glitterbomb') > 0 ? GLITTER_BOMB : 1) * (have('glitterybed') > 0 ? GLITTER_BED : 1);
  return { ot: G.save.name, otId: G.save.id, luck };
}

/** no room for one more: the party is full (or it is a Soullocke, where newcomers wait in the pen) and so is the pen */
export function penFull(): boolean {
  return G.save.pen.length >= PEN_MAX && (!!G.save.soul || G.save.party.length >= PARTY_MAX);
}

// One of each family (2026-12-09): no team has two Nixies of one evolution line (a Dillow and a Dillamo, or two
// Dillows), the party you walk with and every saved party alike. The dead of a Nuzlocke are not counted: they are
// only waiting to be laid to rest.

/** a Nixie's family: the evolution line it belongs to */
export const familyOf = (n: Nixie): number => species(n.sp).line;

/** the living Nixie of `team` (not n itself, nor `except`, the one n would replace) of n's family, if there is one */
export function kin(team: readonly Nixie[], n: Nixie, except?: Nixie): Nixie | undefined {
  const f = familyOf(n);
  return team.find((m) => m !== n && m !== except && !m.dead && familyOf(m) === f);
}

/** what is said when n cannot come into a team because `k` of its family is in it already */
export const kinText = (n: Nixie, k: Nixie, team = 'your party'): string =>
  `${nameOf(k)} is already in ${team}, and ${nameOf(n)} is of its family. A team takes one of each family.`;

/**
 * fills up to `most` of the party's empty seats from the Play Pen with living Nixies of families it does not have,
 * the strongest first
 */
export function fillParty(s: Save, most = PARTY_MAX): Nixie[] {
  const joined: Nixie[] = [];
  while (s.party.length < PARTY_MAX && joined.length < most) {
    let best = -1;
    s.pen.forEach((n, i) => {
      if (!n.dead && !kin(s.party, n) && (best < 0 || n.lv > s.pen[best]!.lv)) best = i;
    });
    if (best < 0) break;
    const n = s.pen.splice(best, 1)[0]!;
    s.party.push(n);
    joined.push(n);
  }
  return joined;
}

/**
 * A save from before the rule: the second of a family in the party goes to the Play Pen and another family takes the
 * seat, and a saved party keeps only the first of each family. Not for a Soullocke (its team is the two players').
 */
export function oneOfEach(s: Save): void {
  let out = 0;
  for (const n of [...s.party]) {
    const i = s.party.indexOf(n);
    if (n.dead || !kin(s.party.slice(0, i), n)) continue;
    s.party.splice(i, 1);
    heal(n);
    s.pen.push(n);
    out++;
  }
  // (only the seats it emptied: a party left short on purpose stays as it was)
  if (out) fillParty(s, out);
  const all = new Map([...s.party, ...s.pen, ...s.daycare.pair].map((n) => [n.uid, n]));
  for (const p of s.parties) {
    const kept: Nixie[] = [];
    p.uids = p.uids.filter((u) => {
      const n = all.get(u);
      if (!n) return true;
      if (kin(kept, n)) return false;
      kept.push(n);
      return true;
    });
  }
}

/** why n went to the Play Pen rather than the party (when addNixie said 'pen') */
export function whyPen(n: Nixie): string {
  const k = kin(G.save.party, n);
  return k ? `${nameOf(k)} is in your party, and a party takes one of each family, so ${nameOf(n)} went to the Play Pen.` : `Your party is full (${PARTY_MAX}), so ${nameOf(n)} went to the Play Pen.`;
}

/** add a Nixie: to the party if there is room and none of its family is there, otherwise to the Play Pen. Returns where it went. */
export function addNixie(n: Nixie): 'party' | 'pen' {
  registerCaught(n.sp);
  // Soullocke: only the starter joins at once; the rest wait in the pen for their soul partners (src/game/soul.ts)
  if ((!G.save.soul || n.area === STARTER) && G.save.party.length < PARTY_MAX && !kin(G.save.party, n)) {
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
