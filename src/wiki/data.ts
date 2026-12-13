// The wiki's facts (wiki/index.html, src/wiki/main.ts). Everything here is read from the game's own data and maps
// (src/data, src/world), never written out by hand, so the wiki cannot drift from the game. Pure: no page, no save.
// The one thing it borrows is the in-memory placeholder save (G.save, never stored) to ask what a tamer's team is
// in Cakewalk and Hardcore, the same way the game asks.
import { GROUPS } from '../data/breeding';
import { ITEMS, ITEM_LIST, TEMPERAMENTS, tapeFits } from '../data/items';
import { MOVES, MOVE_LIST, describe, moreText, shortLine } from '../data/moves';
import { DEX_ORDER, DEX_SECTIONS, SPECIES, STARTER_IDS, bst, dexNo, dexNoText, species } from '../data/species';
import { STYLES, STYLE_IDS } from '../data/styles';
import { hatchSteps } from '../game/breed';
import { statOf } from '../game/calc';
import { BANDS, BAND_HOURS, BAND_NAME, type Band } from '../game/clock';
import { G } from '../game/state';
import type { BreedGroup, EvoRule, ItemDef, Move, Nixie, Species, StyleId } from '../game/types';
import { REGION, habitats, placeOf, roads, type Habitat, type PlaceKind } from '../world/habitat';
import { EXTRA_RARE, allMapIds, gearStock, getMap, shopStock, tapeStock } from '../world/maps';
import { areaOf, wildTable } from '../world/rules';
import { ADDICTS, CAPS, addict, allBossIds, baseTrainer, slotMoves, trainer, type TrainerDef } from '../world/trainers';
import type { MapDef, WildSlot } from '../world/types';

export { BANDS, BAND_HOURS, BAND_NAME, DEX_SECTIONS, GROUPS, ITEMS, MOVES, SPECIES, STYLES, STYLE_IDS, dexNo, dexNoText, species };
export type { Band, BreedGroup, ItemDef, Move, Species, StyleId, TrainerDef };

export const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
export type StatKey = (typeof STAT_KEYS)[number];
export const STAT_LABEL: Record<StatKey | 'total' | 'con', string> = { hp: 'HP', atk: 'ATK', def: 'DEF', spa: 'SPA', spd: 'SPD', spe: 'SPE', total: 'Total', con: 'CON' };
export const STAT_FULL: Record<StatKey | 'con', string> = { hp: 'HP', atk: 'Attack', def: 'Defense', spa: 'Sp. Atk', spd: 'Sp. Def', spe: 'Speed', con: 'Constitution' };

// ------------------------------------------------------------------ names in links

/** the part of a link after #/nixie/: the name, in lower case */
export const nixieSlug = (s: Species): string => s.name.toLowerCase();
const bySlug = new Map(SPECIES.map((s) => [nixieSlug(s), s]));
export const nixieBySlug = (slug: string): Species | undefined => bySlug.get(decodeURIComponent(slug).toLowerCase());

// ------------------------------------------------------------------ sorting (the tables)

export type SortDir = 'asc' | 'desc';
export interface Sort {
  key: string;
  dir: SortDir;
}

/** a header clicked: ascending, then descending, then off (null: back to the table's own order) */
export function nextSort(cur: Sort | null, key: string): Sort | null {
  if (!cur || cur.key !== key) return { key, dir: 'asc' };
  return cur.dir === 'asc' ? { key, dir: 'desc' } : null;
}

/** rows in the order a sort asks for; ties keep the rows' own order */
export function sortRows<T>(rows: readonly T[], sort: Sort | null, get: (row: T, key: string) => number | string): T[] {
  if (!sort) return [...rows];
  const k = sort.dir === 'asc' ? 1 : -1;
  return rows
    .map((row, i) => ({ row, i, v: get(row, sort.key) }))
    .sort((a, b) => {
      const c = typeof a.v === 'number' && typeof b.v === 'number' ? a.v - b.v : String(a.v).localeCompare(String(b.v));
      return c * k || a.i - b.i;
    })
    .map((x) => x.row);
}

// ------------------------------------------------------------------ the Nixie list

export interface DexRow {
  id: number;
  no: number;
  name: string;
  style: StyleId;
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
  total: number;
  con: number;
}

/** every Nixie, in the Nixipedia's order (its numbers are the ones the game shows) */
let dexList: DexRow[] | null = null;
export function dexRows(): DexRow[] {
  return (dexList ??= DEX_ORDER.map((id) => {
    const s = species(id);
    const [hp, atk, def, spa, spd, spe] = s.base;
    return { id, no: dexNo(id), name: s.name, style: s.style, hp, atk, def, spa, spd, spe, total: bst(s), con: s.con };
  }));
}

// ------------------------------------------------------------------ evolving

const itemName = (id: string | undefined): string => (id && ITEMS[id] ? ITEMS[id]!.name : 'a certain item');

/** how one form becomes the next, in a few words */
export function evoText(e: EvoRule): string {
  switch (e.how) {
    case 'level': return `Level ${e.lv}`;
    case 'night': return `Level ${e.lv}, at night or underground`;
    case 'day': return `Level ${e.lv}, outdoors by day`;
    case 'item': return `Use a ${itemName(e.item)}`;
    case 'bond': return 'Bond of 200 or more';
    case 'trade': return 'Trade it';
    case 'tradeItem': return `Trade it with a ${itemName(e.item)}`;
    case 'move': return `Knowing ${MOVES[e.move ?? '']?.name ?? 'a certain move'}`;
  }
}

/** the longer story of an evolution, for the Nixie's page */
export function evoLong(e: EvoRule): string {
  switch (e.how) {
    case 'level': return `It grows up at level ${e.lv}.`;
    case 'night': return `It grows up from level ${e.lv}, but only after dark (9 PM to 5 AM on the game's clock) or underground.`;
    case 'day': return `It grows up from level ${e.lv}, but only out in the open in the middle of the day (9 AM to 5 PM).`;
    case 'item': return `Use a ${itemName(e.item)} on it from the Bag.`;
    case 'bond': return 'It grows up once its bond with you reaches 200 (of 255): treats, Chew Toys, battles together and Care Club visits. Then give it a level, or visit a Care Club.';
    case 'trade': return 'It grows up when it is traded to another tamer at a Friend Desk.';
    case 'tradeItem': return `It grows up when it is traded while a ${itemName(e.item)} is used on it.`;
    case 'move': return `It grows up once it knows ${MOVES[e.move ?? '']?.name ?? 'a certain move'}.`;
  }
}

/** every form of a Nixie's family, first to last */
export function family(s: Species): Species[] {
  const first = s.id - s.stage + 1;
  return Array.from({ length: s.stages }, (_, i) => species(first + i));
}

// ------------------------------------------------------------------ places

export interface Place {
  id: string;
  name: string;
  kind: PlaceKind;
  x: number;
  y: number;
}

let placeList: Place[] | null = null;
/** every place on the region map, in the order you travel */
export function places(): Place[] {
  return (placeList ??= Object.entries(REGION).map(([id, r]) => ({ id, name: getMap(id).name, kind: r.kind, x: r.x, y: r.y })));
}
export const placeById = (id: string): Place | undefined => places().find((p) => p.id === id);

/** the maps of a place: its own, its cave's other floors, and every room, hall and tower inside it */
let mapsOfPlace: Map<string, string[]> | null = null;
export function placeMaps(place: string): string[] {
  if (!mapsOfPlace) {
    mapsOfPlace = new Map();
    for (const id of allMapIds()) {
      const p = placeOf(id);
      if (!p) continue;
      let list = mapsOfPlace.get(p);
      if (!list) mapsOfPlace.set(p, (list = []));
      list.push(id);
    }
  }
  return mapsOfPlace.get(place) ?? [];
}

/** the places a road or cave mouth joins this one to */
export function neighbours(place: string): string[] {
  return roads().flatMap(([a, b]) => (a === place ? [b] : b === place ? [a] : []));
}

/** one kind of wild Nixie at a place in one light */
export interface WildEntry {
  sp: number;
  /** its share of the encounters there in that light (grass and water each count on their own), 0 to 1 */
  share: number;
  lo: number;
  hi: number;
  water: boolean;
  /** the rare one of the light */
  rare: boolean;
  /** an extra rare: met only here */
  extra: boolean;
}

/**
 * The wild Nixies of a place by the light. Grass (or a cave floor) and water are separate rolls, so each share is of
 * its own table: on land the land ones add up to 100%, on the water the water ones do. `soul`: the tall grass laid
 * over a town only in a Soullocke.
 */
const wildCache = new Map<string, Record<Band, WildEntry[]>>();
export function placeWilds(place: string, soul = false): Record<Band, WildEntry[]> {
  const key = `${place}|${soul ? 1 : 0}`;
  let w = wildCache.get(key);
  if (!w) wildCache.set(key, (w = wildsNow(place, soul)));
  return w;
}
function wildsNow(place: string, soul: boolean): Record<Band, WildEntry[]> {
  const out = { day: [], low: [], night: [] } as Record<Band, WildEntry[]>;
  const maps = allMapIds().filter((id) => areaOf(id) === place).map((id) => getMap(id));
  for (const band of BANDS) {
    for (const water of [false, true]) {
      const slots: WildSlot[] = [];
      for (const m of maps) {
        const t = soul ? (water ? undefined : m.soul?.wild.filter((s) => !s.when || s.when.includes(band))) : wildTable(m, water, band);
        slots.push(...(t ?? []));
      }
      const by = new Map<number, { w: number; lo: number; hi: number; extra: boolean }>();
      let total = 0;
      for (const s of slots) {
        const had = by.get(s.sp);
        by.set(s.sp, { w: (had?.w ?? 0) + s.w, lo: Math.min(had?.lo ?? 999, s.lo), hi: Math.max(had?.hi ?? 0, s.hi), extra: (had?.extra ?? false) || s.w === EXTRA_RARE });
        total += s.w;
      }
      const top = Math.max(0, ...[...by.values()].map((v) => v.w));
      const rows = [...by.entries()].map(([sp, v]) => ({ sp, share: total ? v.w / total : 0, lo: v.lo, hi: v.hi, water, rare: v.w * 3 < top, extra: v.extra }));
      out[band].push(...rows.sort((a, b) => b.share - a.share));
    }
  }
  return out;
}

/** a place whose wild table in one light is the same in every light gets one table, not three */
export function sameEveryLight(w: Record<Band, WildEntry[]>): boolean {
  const key = (b: Band): string => JSON.stringify(w[b]);
  return key('day') === key('low') && key('low') === key('night');
}

/** the level range of a place's wild Nixies, or null */
export function placeLevels(place: string): [number, number] | null {
  const w = placeWilds(place);
  const all = BANDS.flatMap((b) => w[b]);
  if (!all.length) return null;
  return [Math.min(...all.map((e) => e.lo)), Math.max(...all.map((e) => e.hi))];
}

// ------------------------------------------------------------------ where a Nixie is met

export interface Meeting {
  place: string;
  name: string;
  how: Habitat['how'] | 'soul';
  lo: number;
  hi: number;
  when: Band[];
  /** its share in each light it is out in (wild and water only) */
  share: Partial<Record<Band, number>>;
  rare: boolean;
  extra: boolean;
}

/** every way to meet a Nixie out in the world: grass, water, a gift, a Good Boy, and Soullocke town grass */
export function meetings(sp: number): Meeting[] {
  const out: Meeting[] = [];
  for (const h of habitats(sp)) {
    if (h.how !== 'wild' && h.how !== 'water') {
      out.push({ place: h.area, name: h.name, how: h.how, lo: h.lo, hi: h.hi, when: h.when, share: {}, rare: false, extra: false });
      continue;
    }
    // the grass and the water are separate tables: a Nixie in both gets a row for each
    const w = placeWilds(h.area);
    for (const water of [false, true]) {
      const e = BANDS.flatMap((b) => w[b].filter((x) => x.sp === sp && x.water === water).map((x) => ({ b, x })));
      if (!e.length) continue;
      const share: Partial<Record<Band, number>> = {};
      for (const { b, x } of e) share[b] = x.share;
      out.push({
        place: h.area, name: h.name, how: water ? 'water' : 'wild', lo: Math.min(...e.map((y) => y.x.lo)), hi: Math.max(...e.map((y) => y.x.hi)),
        when: BANDS.filter((b) => share[b] !== undefined), share, rare: e.some((y) => y.x.rare), extra: e.some((y) => y.x.extra),
      });
    }
  }
  for (const p of places()) {
    const w = placeWilds(p.id, true);
    const when = BANDS.filter((b) => w[b].some((x) => x.sp === sp));
    if (!when.length) continue;
    const e = BANDS.flatMap((b) => w[b].filter((x) => x.sp === sp));
    const share: Partial<Record<Band, number>> = {};
    for (const b of when) share[b] = w[b].find((x) => x.sp === sp)!.share;
    out.push({ place: p.id, name: p.name, how: 'soul', lo: Math.min(...e.map((x) => x.lo)), hi: Math.max(...e.map((x) => x.hi)), when, share, rare: e.some((x) => x.rare), extra: false });
  }
  return out;
}

/** a first form hatches from eggs: whose, and how many steps */
export function eggInfo(s: Species): { steps: number } | null {
  if (s.stage !== 1 || s.group === 'unique') return null;
  return { steps: hatchSteps(s) };
}

export const isStarter = (s: Species): boolean => STARTER_IDS.includes(s.id - s.stage + 1);

// ------------------------------------------------------------------ a Nixie's numbers

/** a stat at a level, from the worst (no genes, no effort, a temperament against it) to the best */
export function statRange(s: Species, i: number, lv: number): [number, number] {
  const make = (iv: number, ev: number, temp: number): Nixie => ({
    uid: '', sp: s.id, lv, xp: 0, iv: Array(6).fill(iv), ev: Array(6).fill(ev), temp, moves: [], hp: 0, bond: 0, ot: '', otId: '', metMap: '', metLv: lv,
  });
  // HP has no temperament (20 is a neutral one); every other stat has one that lowers it and one that raises it
  const worse = i === 0 ? 20 : lowerTemp(i);
  const better = i === 0 ? 20 : raiseTemp(i);
  return [statOf(make(0, 0, worse), i, s), statOf(make(31, 252, better), i, s)];
}
const lowerTemp = (i: number): number => TEMPERAMENTS.findIndex((t) => t.down === i && t.up !== i);
const raiseTemp = (i: number): number => TEMPERAMENTS.findIndex((t) => t.up === i && t.down !== i);

/** the biggest base stat any Nixie has (the stat bars' full width) */
export const TOP_STAT = Math.max(...SPECIES.flatMap((x) => x.base));

/** the five moves a wild or tamer's one of this kind knows at a level (the game's own pick) */
export { movesAt } from '../data/species';

/** the effort a Nixie gives when beaten, in words: "+2 Attack" */
export function effortText(s: Species): string {
  return s.yield.map(([i, n]) => `+${n} ${STAT_FULL[STAT_KEYS[i]!]}`).join(', ');
}

/** "1 in 2 female" and the like */
export function sexText(s: Species): string {
  if (s.female === null) return 'Neither: one of a kind';
  if (s.female === 0) return 'Always male';
  if (s.female === 1) return 'Always female';
  return `${Math.round(s.female * 100)}% female, ${Math.round((1 - s.female) * 100)}% male`;
}

/** how easily it is befriended, as the game counts it (3 hardest, 255 easiest) */
export function rateText(rate: number): string {
  const word = rate >= 200 ? 'very easy' : rate >= 120 ? 'easy' : rate >= 60 ? 'fair' : rate >= 30 ? 'hard' : 'very hard';
  return `${rate} of 255 (${word})`;
}

// ------------------------------------------------------------------ moves

export type Kind = 'PHY' | 'SPC' | 'UTL';
/** the tags the battle screen puts on a card */
export const KIND: Record<Move['cat'], Kind> = { phys: 'PHY', spec: 'SPC', util: 'UTL' };
export const KIND_NAME: Record<Kind, string> = { PHY: 'Physical', SPC: 'Special', UTL: 'Utility' };

export interface MoveRow {
  id: string;
  name: string;
  style: StyleId | 'any';
  kind: Kind;
  /** % of the attacking stat each hit does (0 for a utility) */
  pow: number;
  hits: number;
  /** power times hits */
  total: number;
  /** % chance it lands (101: never misses) */
  acc: number;
  crit: number;
  prio: number;
  /** what the card says and what else it does */
  short: string;
  more: string;
  text: string;
  tier: number;
  learners: number;
  tape: string | null;
}

let learnMap: Map<string, { sp: number; lv: number }[]> | null = null;
/** every Nixie that learns a move by growing up, and at what level (0: it knows it when met) */
export function learnersOf(moveId: string): { sp: number; lv: number }[] {
  if (!learnMap) {
    learnMap = new Map();
    const add = (m: string, sp: number, lv: number): void => {
      let l = learnMap!.get(m);
      if (!l) learnMap!.set(m, (l = []));
      if (!l.some((x) => x.sp === sp)) l.push({ sp, lv });
    };
    for (const id of DEX_ORDER) {
      const s = species(id);
      for (const m of s.start) add(m, id, 0);
      for (const [lv, m] of s.learn) add(m, id, lv);
    }
  }
  return learnMap.get(moveId) ?? [];
}

/** a Nixie's moves: the ones it knows when met, then by level (each move once, at the first level it comes) */
export function learnList(s: Species): { lv: number; move: string }[] {
  const out: { lv: number; move: string }[] = s.start.map((move) => ({ lv: 0, move }));
  for (const [lv, move] of s.learn) if (!out.some((x) => x.move === move)) out.push({ lv, move });
  return out;
}

/** the mixtape that teaches a move, if there is one */
export function tapeFor(moveId: string): ItemDef | null {
  return ITEM_LIST.find((it) => it.move === moveId) ?? null;
}

/** the mixtapes a Nixie can learn: its own style's and the ones anyone can */
export function tapesFor(s: Species): ItemDef[] {
  return ITEM_LIST.filter((it) => it.move && tapeFits(it.move, s.style));
}

/** the moves only one family learns (its own move) */
export function familyOnly(moveId: string): boolean {
  const lines = new Set(learnersOf(moveId).map((x) => species(x.sp).line));
  return lines.size === 1;
}

export function moveRow(m: Move): MoveRow {
  const hits = m.hits ?? 1;
  const pow = m.cat === 'util' ? 0 : m.pow ?? 0;
  return {
    id: m.id, name: m.name, style: m.style, kind: KIND[m.cat], pow, hits: m.cat === 'util' ? 0 : hits, total: pow * (m.cat === 'util' ? 0 : hits),
    acc: m.sure ? 101 : m.acc ?? 100, crit: m.cat === 'util' ? 0 : m.crit ?? 5, prio: m.prio ?? 0,
    short: shortLine(m), more: moreText(m), text: describe(m), tier: m.tier, learners: learnersOf(m.id).length, tape: tapeFor(m.id)?.id ?? null,
  };
}

/** every move in the game, in the order the game lists them */
export function moveRows(): MoveRow[] {
  return MOVE_LIST.map(moveRow);
}

// ------------------------------------------------------------------ items

export interface ItemSource {
  /** where it is sold: the town shop, the Nanny's gear, the Tape Guy; and from how many stamps */
  shop: { who: string; stamps: number } | null;
  /** the gift bags it lies in */
  found: { place: string; map: string; mapName: string; n: number; hidden: boolean }[];
}

let shopFirst: Map<string, { who: string; stamps: number }> | null = null;
let foundAt: Map<string, ItemSource['found']> | null = null;

export function itemSource(id: string): ItemSource {
  if (!shopFirst) {
    shopFirst = new Map();
    for (let st = 0; st <= 8; st++) {
      for (const [who, list] of [['Shop', shopStock(st)], ['The Nanny', gearStock(st)], ['Tape Guy', tapeStock(st)]] as const)
        for (const it of list) if (!shopFirst.has(it)) shopFirst.set(it, { who, stamps: st });
    }
  }
  if (!foundAt) {
    foundAt = new Map();
    for (const mapId of allMapIds()) {
      const m = getMap(mapId);
      for (const p of m.pickups) {
        let l = foundAt.get(p.item);
        if (!l) foundAt.set(p.item, (l = []));
        l.push({ place: placeOf(mapId) ?? mapId, map: mapId, mapName: m.name, n: p.n ?? 1, hidden: !!p.hidden });
      }
    }
  }
  return { shop: shopFirst.get(id) ?? null, found: foundAt.get(id) ?? [] };
}

/** the Nixies an item makes grow up */
export function evolvesWith(id: string): Species[] {
  return SPECIES.filter((s) => s.evo && (s.evo.how === 'item' || s.evo.how === 'tradeItem') && s.evo.item === id);
}

export const POCKETS: Record<ItemDef['pocket'], string> = { items: 'Items', treats: 'Snacks', tapes: 'Mixtapes', key: 'Key items' };

// ------------------------------------------------------------------ tamers

export type TamerKind = 'master' | 'league' | 'rival' | 'synergy' | 'addict' | 'route';
export const TAMER_KINDS: Record<TamerKind, string> = {
  master: 'Master Tamers', league: 'World Tamer League', rival: 'Trent, your rival', synergy: 'Synergy Solutions', addict: 'Fighting Addicts', route: 'Route tamers',
};

export interface Tamer {
  id: string;
  kind: TamerKind;
  /** the place on the region map, and the map they stand on */
  place: string | null;
  map: string | null;
  mapName: string;
  /** as written (Normy) */
  t: TrainerDef;
}

let tamerList: Tamer[] | null = null;

/** every tamer, the bosses first, then route tamers in the order you meet them */
export function tamers(): Tamer[] {
  if (tamerList) return tamerList;
  const where = new Map<string, string>();
  for (const id of allMapIds()) {
    for (const n of getMap(id).npcs) {
      const t = n.trainer ?? (n.script?.startsWith('addict:') ? `addict${n.script.slice(7)}` : undefined);
      if (t && !where.has(t)) where.set(t, id);
    }
  }
  // Trent's first battle is in Dr. Fennimore's lab (a story script, not a person on a map)
  if (!where.has('rival1')) where.set('rival1', 'lab');
  const kindOf = (id: string): TamerKind =>
    /^tamer\d$/.test(id) ? 'master' : /^(elite\d|champion)$/.test(id) ? 'league' : id.startsWith('rival') ? 'rival' : id.startsWith('syn_') ? 'synergy' : id.startsWith('addict') ? 'addict' : 'route';
  const order = places().map((p) => p.id);
  const ids = [...allBossIds(), ...[...where.keys()].filter((id) => !allBossIds().includes(id))];
  const list = ids.map((id): Tamer => {
    const map = where.get(id) ?? null;
    const place = map ? placeOf(map) : null;
    return { id, kind: kindOf(id), place, map, mapName: map ? getMap(map).name : '', t: id.startsWith('addict') ? addict(Number(id.slice(6))) : baseTrainer(id) };
  });
  const kinds = Object.keys(TAMER_KINDS) as TamerKind[];
  const at = (t: Tamer): number => (t.place ? order.indexOf(t.place) : 99);
  return (tamerList = list.sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || (a.kind === 'route' ? at(a) - at(b) : 0)));
}

export const tamerById = (id: string): Tamer | undefined => tamers().find((t) => t.id === id);

/** a tamer as met in Cakewalk (0) or Hardcore (2): the game's own rules, asked of the placeholder save, then put back */
export function tamerIn(id: string, d: 0 | 2): TrainerDef {
  const was = G.save.rules;
  G.save.rules = { ...was, ...(d === 2 ? { hard: true } : { easy: true }) } as typeof was;
  try {
    return trainer(id);
  } finally {
    G.save.rules = was;
  }
}

/** a boss's Level cap in each difficulty, or null */
export function capOf(id: string): readonly [number, number, number] | null {
  const c = CAPS.find((x) => x[0] === id);
  return c ? [c[1], c[2], c[3]] : null;
}

/** what a Fighting Addict is about (his team follows yours) */
export function addictNote(id: string): { style: StyleId; wallow: string[] } | null {
  if (!id.startsWith('addict')) return null;
  const n = Number(id.slice(6));
  const t = tamerById(id)?.t;
  return t ? { style: species(t.team[0]!.sp).style, wallow: ADDICTS[n - 1]?.wallow ?? [] } : null;
}

/** the tamers who field a kind of Nixie (as written) */
export function fieldedBy(sp: number): Tamer[] {
  return tamers().filter((t) => t.kind !== 'addict' && t.t.team.some((x) => x.sp === sp));
}

export { slotMoves };

// ------------------------------------------------------------------ playstyles

/** the styles a style beats (the ones whose `beatenBy` names it) */
export function beats(st: StyleId): StyleId[] {
  return STYLE_IDS.filter((o) => STYLES[o].beatenBy.includes(st));
}

/** the place a map belongs to, and its name (for tamers and gift bags inside rooms) */
export function mapPlace(mapId: string): { place: string | null; name: string } {
  return { place: placeOf(mapId), name: getMap(mapId).name };
}

export type { MapDef };
