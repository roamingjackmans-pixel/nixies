// Where each kind of Nixie lives, and where every place sits on the map of the Greater Fernwick Area: the Nixipedia's
// "Where" page (src/scenes/regionmap.ts draws it). Worked out once from the maps themselves, so a Nixie moved to
// another route shows up there without anything here changing.
import { sid, species } from '../data/species';
import { BANDS, type Band } from '../game/clock';
import { allMapIds, getMap, hasMap } from './maps';
import { areaName, areaOf, wildAreas, wildTable } from './rules';

export type PlaceKind = 'town' | 'route' | 'cave';

/**
 * The region map as a grid: each place's column (west to east) and row (south to north). A cave with several floors
 * is one place (its first floor: areaOf). Places joined by an edge sit next to each other; tests check that.
 */
export const REGION: Record<string, { x: number; y: number; kind: PlaceKind }> = {
  dozewater: { x: 0, y: 0, kind: 'town' },
  route1: { x: 0, y: 1, kind: 'route' },
  pebblebrook: { x: 0, y: 2, kind: 'town' },
  route2: { x: 1, y: 2, kind: 'route' },
  mulchwood: { x: 2, y: 2, kind: 'route' },
  mulchhollow: { x: 3, y: 2, kind: 'town' },
  route3: { x: 3, y: 3, kind: 'route' },
  seacave1: { x: 2, y: 3, kind: 'cave' },
  portbrine: { x: 3, y: 4, kind: 'town' },
  route4: { x: 4, y: 4, kind: 'route' },
  grumblegulch: { x: 5, y: 4, kind: 'town' },
  route5: { x: 5, y: 5, kind: 'route' },
  fogbottom: { x: 5, y: 6, kind: 'town' },
  route6: { x: 4, y: 6, kind: 'route' },
  saltlick: { x: 3, y: 6, kind: 'town' },
  gloomtunnel: { x: 3, y: 7, kind: 'cave' },
  route7: { x: 3, y: 8, kind: 'route' },
  cinderhaven: { x: 3, y: 9, kind: 'town' },
  mtregret1: { x: 2, y: 9, kind: 'cave' },
  route8: { x: 4, y: 9, kind: 'route' },
  chillington: { x: 5, y: 9, kind: 'town' },
  route9: { x: 5, y: 10, kind: 'route' },
  victoryroad1: { x: 5, y: 11, kind: 'cave' },
  plateau: { x: 5, y: 12, kind: 'town' },
};

/** how a Nixie is met at a place: in the grass (or a cave), only out on the water, handed to you, or a Good Boy waiting */
export type HabitatHow = 'wild' | 'water' | 'gift' | 'legend';

export interface Habitat {
  /** the place on the region map (a key of REGION) */
  area: string;
  name: string;
  /** the levels it turns up at */
  lo: number;
  hi: number;
  how: HabitatHow;
  /** the light it comes out in there (src/game/clock.ts): all three for a gift or a Good Boy */
  when: Band[];
}

const STARTERS = [1, 4, 7];
let table: Map<number, Habitat[]> | null = null;

function build(): Map<number, Habitat[]> {
  const by = new Map<number, Map<string, Habitat & { land: boolean }>>();
  const add = (sp: number, area: string, lo: number, hi: number, how: HabitatHow, when: readonly Band[] = BANDS): void => {
    let places = by.get(sp);
    if (!places) by.set(sp, (places = new Map()));
    const h = places.get(area);
    if (!h) return void places.set(area, { area, name: areaName(area), lo, hi, how, when: [...when], land: how !== 'water' });
    h.lo = Math.min(h.lo, lo);
    h.hi = Math.max(h.hi, hi);
    h.when = BANDS.filter((b) => h.when.includes(b) || when.includes(b));
    // on land anywhere in the area counts as on land
    if (how !== 'water') {
      h.land = true;
      h.how = how;
    }
  };
  for (const id of allMapIds()) {
    const m = getMap(id);
    const area = areaOf(id);
    for (const w of m.wild ?? []) add(w.sp, area, w.lo, w.hi, 'wild', w.when);
    for (const w of m.waterWild ?? []) add(w.sp, area, w.lo, w.hi, 'water', w.when);
    // the Four Good Boys wait where they stand, once you are Champion
    for (const n of m.npcs) if (n.script?.startsWith('legend:')) add(sid(n.script.slice(7)), area, 60, 60, 'legend');
  }
  // the three on Dr. Fennimore's table
  for (const s of STARTERS) add(s, 'dozewater', 5, 5, 'gift');
  const order = ['dozewater', ...wildAreas()];
  const out = new Map<number, Habitat[]>();
  for (const [sp, places] of by) {
    out.set(sp, [...places.values()].map(({ land: _land, ...h }) => h).sort((a, b) => order.indexOf(a.area) - order.indexOf(b.area)));
  }
  return out;
}

/** every place this kind of Nixie can be met, in the order you travel; empty for one that only comes from evolving */
export function habitats(sp: number): Habitat[] {
  table ??= build();
  return table.get(sp) ?? [];
}

/** the form this one grows from, or null for a first form */
export function growsFrom(sp: number): number | null {
  return species(sp).stage > 1 ? sp - 1 : null;
}

const places = new Map<string, string | null>();

/** the place on the region map a map belongs to (a room is in its town, a cave floor in its cave), or null */
export function placeOf(mapId: string): string | null {
  if (places.has(mapId)) return places.get(mapId)!;
  let found: string | null = null;
  if (/^(league\d|champion|halloffame)$/.test(mapId)) found = 'plateau';
  else if (hasMap(mapId)) {
    // out through doors, stairs and mats until somewhere on the map turns up
    const seen = new Set<string>([mapId]);
    let ring = [mapId];
    for (let depth = 0; depth < 5 && ring.length && !found; depth++) {
      const next: string[] = [];
      for (const id of ring) {
        const area = areaOf(id);
        if (REGION[area]) {
          found = area;
          break;
        }
        const m = getMap(id);
        for (const to of [...m.warps.map((w) => w.to), ...Object.values(m.edges)]) {
          if (to && hasMap(to) && !seen.has(to)) {
            seen.add(to);
            next.push(to);
          }
        }
      }
      ring = next;
    }
  }
  places.set(mapId, found);
  return found;
}

let roadList: [string, string][] | null = null;

/** every pair of places joined by a road (or a cave mouth), each once */
export function roads(): [string, string][] {
  if (roadList) return roadList;
  const out: [string, string][] = [];
  const have = new Set<string>();
  for (const id of allMapIds()) {
    const a = areaOf(id);
    if (!REGION[a]) continue;
    for (const to of Object.values(getMap(id).edges)) {
      const b = to ? areaOf(to) : '';
      if (!b || !REGION[b] || a === b) continue;
      const key = [a, b].sort().join('|');
      if (have.has(key)) continue;
      have.add(key);
      out.push([a, b]);
    }
  }
  return (roadList = out);
}

/** one kind of wild Nixie at a place in one light, for the pause menu's Map (src/scenes/worldmap.ts) */
export interface AreaWild {
  sp: number;
  /** its share of the encounters there in that light, 0 to 1 */
  share: number;
  /** only out on the water */
  water: boolean;
  /** far rarer than the rest (each light of each place has one: world/maps.ts wilds) */
  rare: boolean;
  /** rarer still: the extra rare of one place in every three (world/maps.ts EXTRA_RARE) */
  extra: boolean;
}

/**
 * Every wild Nixie of a place (all its maps: both floors of a cave) in each light, commonest first. In a Soullocke the
 * towns' patches of tall grass count (wildTable decides, as it does for a real encounter).
 */
export function areaWilds(area: string): Record<Band, AreaWild[]> {
  const out = { day: [], low: [], night: [] } as Record<Band, AreaWild[]>;
  const maps = allMapIds().filter((id) => areaOf(id) === area).map((id) => getMap(id));
  for (const band of BANDS) {
    const by = new Map<number, { w: number; water: boolean }>();
    let total = 0;
    for (const m of maps)
      for (const water of [false, true])
        for (const s of wildTable(m, water, band) ?? []) {
          const had = by.get(s.sp);
          by.set(s.sp, { w: (had?.w ?? 0) + s.w, water: had ? had.water && water : water });
          total += s.w;
        }
    const top = Math.max(0, ...[...by.values()].map((v) => v.w));
    out[band] = [...by.entries()]
      .map(([sp, v]) => ({ sp, share: total ? v.w / total : 0, water: v.water, rare: v.w * 3 < top, extra: v.w * 10 < top }))
      .sort((a, b) => Number(a.water) - Number(b.water) || b.share - a.share);
  }
  return out;
}

/** every kind at a place, in any light (each once) */
export function areaKinds(area: string): number[] {
  const w = areaWilds(area);
  return [...new Set(BANDS.flatMap((b) => w[b].map((x) => x.sp)))];
}
