// Which line a TV, bookshelf, plant (and so on) says when you look at it. Every one in the world has its own line from
// src/data/flavor.ts, and says the same one every time: the lines of each kind are handed out in a fixed order (maps
// in allMapIds order, each read top to bottom, left to right), so no two of a kind share one while the list is long
// enough (tests/unit/flavor.test.ts checks it is). A thing two tiles wide is one thing: both tiles say the same.
// Worked out once, the first time anything is looked at (building every map takes a few tens of milliseconds).
import { T } from '../art/tiles';
import { FLAVOR, type FlavorKind } from '../data/flavor';
import { allMapIds, getMap } from './maps';

export const FLAVOR_TILE: Record<FlavorKind, number> = {
  tv: T.TV,
  shelf: T.SHELF,
  bed: T.BED,
  healer: T.HEALER,
  pen: T.PEN,
  machine: T.MACHINE,
  statue: T.STATUE,
  desk: T.DESK,
  plant: T.PLANT,
  grave: T.GRAVE,
  podium: T.PODIUM,
};
const KIND = new Map<number, FlavorKind>(Object.entries(FLAVOR_TILE).map(([k, t]) => [t, k as FlavorKind]));

export interface FlavorThing {
  kind: FlavorKind;
  map: string;
  /** every tile of the thing */
  tiles: [number, number][];
  line: string;
}

let things: FlavorThing[] | null = null;
let byTile: Map<string, FlavorThing> | null = null;
const key = (map: string, x: number, y: number): string => `${map}:${x}:${y}`;

/** every lookable thing in the world, with its line */
export function flavorThings(): FlavorThing[] {
  if (things) return things;
  const out: FlavorThing[] = [];
  const next: Partial<Record<FlavorKind, number>> = {};
  for (const id of allMapIds()) {
    const m = getMap(id);
    const seen = new Set<number>();
    for (let y = 0; y < m.h; y++)
      for (let x = 0; x < m.w; x++) {
        const t = m.tiles[y * m.w + x]!;
        const kind = KIND.get(t);
        if (!kind || seen.has(y * m.w + x)) continue;
        // the tiles of this kind joined to this one are one thing
        const tiles: [number, number][] = [];
        const stack: [number, number][] = [[x, y]];
        while (stack.length) {
          const [a, b] = stack.pop()!;
          if (a < 0 || b < 0 || a >= m.w || b >= m.h || seen.has(b * m.w + a) || m.tiles[b * m.w + a] !== t) continue;
          seen.add(b * m.w + a);
          tiles.push([a, b]);
          stack.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
        }
        const n = next[kind] ?? 0;
        next[kind] = n + 1;
        const pool = FLAVOR[kind];
        out.push({ kind, map: id, tiles, line: pool[n % pool.length]! });
      }
  }
  things = out;
  return out;
}

/** what the thing at (x, y) on this map says, or null if there is nothing there to look at */
export function flavorAt(map: string, x: number, y: number, tile: number): string | null {
  const kind = KIND.get(tile);
  if (!kind) return null;
  if (!byTile) {
    byTile = new Map();
    for (const th of flavorThings()) for (const [a, b] of th.tiles) byTile.set(key(th.map, a, b), th);
  }
  // a thing that is not in the map as built (none so far) gets the first line of its kind
  return byTile.get(key(map, x, y))?.line ?? FLAVOR[kind][0]!;
}
