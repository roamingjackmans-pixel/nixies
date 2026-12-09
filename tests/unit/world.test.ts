import { describe, expect, it } from 'vitest';
import { BUILDINGS, INFO, T } from '../../src/art/tiles';
import { LOOKS } from '../../src/art/chars';
import { ITEMS } from '../../src/data/items';
import { SPECIES } from '../../src/data/species';
import { hasGlyph } from '../../src/engine/font';
import { reach, walkable } from '../../src/world/gen';
import { EXTRA_RARE, ROADBLOCKS, allMapIds, getMap, hasMap, roadsBehind, shopStock, tapeStock } from '../../src/world/maps';
import { allBossIds, trainer } from '../../src/world/trainers';
import { tileAt, type MapDef } from '../../src/world/types';

const THROUGH = [T.BAMBOO, T.BOULDER, T.WATER];

function doorOf(m: MapDef, to: string): [number, number] | null {
  const b = m.buildings.find((x) => x.to === to);
  if (!b) return null;
  const k = BUILDINGS[b.kind]!;
  return [b.x + k.door, b.y + k.h];
}

/** a tile from which the whole map should be reachable */
function entry(m: MapDef): [number, number] {
  if (m.gates.s !== undefined) return [m.gates.s, m.h - 1];
  if (m.gates.w !== undefined) return [0, m.gates.w];
  if (m.gates.n !== undefined) return [m.gates.n, 0];
  if (m.gates.e !== undefined) return [m.w - 1, m.gates.e];
  const w = m.warps[0];
  if (w) {
    for (const [dx, dy] of [[0, -1], [0, 1], [1, 0], [-1, 0]] as [number, number][]) if (walkable(tileAt(m, w.x + dx, w.y + dy))) return [w.x + dx, w.y + dy];
  }
  for (let y = m.h - 1; y >= 0; y--) for (let x = 0; x < m.w; x++) if (walkable(tileAt(m, x, y))) return [x, y];
  throw new Error(`${m.id} has no way in`);
}

describe('the world', () => {
  const ids = allMapIds();
  it('a Soullocke has a small patch of tall grass, with the Nixies of Route 1, in Dozewater and Pebblebrook', () => {
    const with_ = ids.filter((id) => getMap(id).soul);
    expect(with_).toEqual(['dozewater', 'pebblebrook']);
    for (const id of with_) {
      const m = getMap(id);
      const open = reach(m, ...entry(m), THROUGH);
      // (Route 1's, but its extra rare, which is Route 1's alone)
      expect(m.soul!.wild).toEqual(getMap('route1').wild!.filter((s) => s.w !== EXTRA_RARE));
      // small, all of it open lawn you can walk to, and nothing standing in it
      expect(m.soul!.grass.length, id).toBe(12);
      for (const i of m.soul!.grass) {
        const [x, y] = [i % m.w, Math.floor(i / m.w)];
        expect([T.GRASS, T.FLOWER], `${id} ${x},${y}`).toContain(m.tiles[i]);
        expect(open[i], `${id} ${x},${y} can be reached`).toBe(1);
        for (const p of [...m.npcs, ...m.pickups, ...m.signs, ...m.warps]) expect(p.x === x && p.y === y, `${id} ${x},${y} is free`).toBe(false);
        for (const t of m.triggers) expect(x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h, `${id} ${x},${y} is no trigger`).toBe(false);
        // (clear of every building and the tile in front of its door)
        for (const b of m.buildings) {
          const k = BUILDINGS[b.kind]!;
          expect(x >= b.x - 1 && x <= b.x + k.w && y >= b.y - 1 && y <= b.y + k.h + 1, `${id} ${x},${y} is clear of buildings`).toBe(false);
        }
      }
      // the town itself has none: the patch is laid over it only in a Soullocke (Overworld.load)
      expect(m.wild).toBeUndefined();
      expect([...m.tiles]).not.toContain(T.TALL);
    }
  });
  it('has every map it refers to', () => {
    expect(ids.length).toBeGreaterThan(60);
    for (const id of ids) {
      const m = getMap(id);
      for (const e of Object.values(m.edges)) expect(hasMap(e!), `${id} edge ${e}`).toBe(true);
      for (const w of m.warps) expect(hasMap(w.to), `${id} warp ${w.to}`).toBe(true);
      for (const b of m.buildings) if (b.to) expect(hasMap(b.to), `${id} door ${b.to}`).toBe(true);
    }
  });

  it('edges are mutual and their gates exist', () => {
    const back = { n: 's', s: 'n', e: 'w', w: 'e' } as const;
    for (const id of ids) {
      const m = getMap(id);
      for (const [d, to] of Object.entries(m.edges) as ['n' | 's' | 'e' | 'w', string][]) {
        const o = getMap(to);
        // a cave that leaves through a door on the other map only needs its own gate
        if (o.edges[back[d]] !== id) {
          expect(doorOf(o, id), `${id} -> ${to}`).not.toBeNull();
          continue;
        }
        expect(m.gates[d], `${id} gate ${d}`).not.toBeUndefined();
        expect(o.gates[back[d]], `${to} gate ${back[d]}`).not.toBeUndefined();
      }
    }
  });

  it('every map can be walked: all exits, doors, people, tamers and gift bags can be reached', () => {
    for (const id of ids) {
      const m = getMap(id);
      const [sx, sy] = entry(m);
      const open = reach(m, sx, sy, THROUGH);
      const ok = (x: number, y: number): boolean => !!open[y * m.w + x];
      const near = (x: number, y: number): boolean => ok(x, y) || ok(x + 1, y) || ok(x - 1, y) || ok(x, y + 1) || ok(x, y - 1) || ok(x, y + 2);
      expect(ok(sx, sy), `${id} entry`).toBe(true);
      if (m.gates.n !== undefined) expect(ok(m.gates.n, 0), `${id} north gate`).toBe(true);
      if (m.gates.s !== undefined) expect(ok(m.gates.s, m.h - 1), `${id} south gate`).toBe(true);
      if (m.gates.w !== undefined) expect(ok(0, m.gates.w), `${id} west gate`).toBe(true);
      if (m.gates.e !== undefined) expect(ok(m.w - 1, m.gates.e), `${id} east gate`).toBe(true);
      for (const b of m.buildings) {
        const k = BUILDINGS[b.kind]!;
        expect(ok(b.x + k.door, b.y + k.h), `${id} door of ${b.kind} ${b.to ?? ''}`).toBe(true);
      }
      for (const w of m.warps) expect(near(w.x, w.y), `${id} warp to ${w.to}`).toBe(true);
      for (const n of m.npcs) expect(near(n.x, n.y), `${id} npc ${n.id}`).toBe(true);
      for (const p of m.pickups) {
        expect(ok(p.x, p.y), `${id} pickup ${p.id}`).toBe(true);
        expect(ITEMS[p.item], `${id} item ${p.item}`).toBeTruthy();
      }
      for (const n of m.npcs) expect(LOOKS[n.look], `${id} look ${n.look}`).toBeTruthy();
      for (const s of m.signs) for (const ch of s.text + (s.nuz ?? '')) expect(hasGlyph(ch), `${id} sign "${ch}"`).toBe(true);
      for (const n of m.npcs) for (const line of n.talk ?? []) for (const ch of line) expect(hasGlyph(ch), `${id} ${n.id} "${ch}"`).toBe(true);
    }
  });

  it('nobody stands on a wall, in water, or on top of someone else', () => {
    for (const id of ids) {
      const m = getMap(id);
      const seen = new Set<string>();
      for (const n of m.npcs) {
        const key = `${n.x},${n.y},${n.showIf ?? ''},${n.hideIf ?? ''}`;
        expect(seen.has(key), `${id} ${n.id}`).toBe(false);
        seen.add(key);
        if (m.indoor) continue;
        const t = tileAt(m, n.x, n.y);
        expect(INFO[t]!.solid || INFO[t]!.water, `${id} ${n.id} on tile ${t}`).toBeFalsy();
      }
    }
  });

  it('every Nixie family can be found somewhere (wild, a gift, or by evolving)', () => {
    const found = new Set<number>([1, 4, 7]);
    for (const id of ids) {
      const m = getMap(id);
      for (const w of [...(m.wild ?? []), ...(m.waterWild ?? [])]) found.add(SPECIES[w.sp - 1]!.line);
      for (const n of m.npcs) if (n.script?.startsWith('legend:')) found.add(SPECIES.find((s) => s.name === n.script!.slice(7))!.line);
    }
    // the starters' lines
    for (const s of [1, 4, 7]) found.add(SPECIES[s - 1]!.line);
    const missing = [...new Set(SPECIES.map((s) => s.line))].filter((l) => !found.has(l)).map((l) => SPECIES.find((s) => s.line === l)!.name);
    expect(missing).toEqual([]);
  });

  it('wild Nixies appear at levels that make sense for their form', () => {
    for (const id of ids) {
      const m = getMap(id);
      for (const w of [...(m.wild ?? []), ...(m.waterWild ?? [])]) {
        const s = SPECIES[w.sp - 1]!;
        expect(w.lo).toBeLessThanOrEqual(w.hi);
        if (s.evo?.how === 'level') expect(w.hi, `${id} ${s.name}`).toBeLessThanOrEqual((s.evo.lv ?? 99) + 8);
      }
    }
  });
});

describe('the road onward is shut until the Master Tamer is beaten', () => {
  /** the town each Master Tamer is in, and the way on from it */
  const ONWARD: [number, string, 'n' | 'e' | 'w'][] = [
    [1, 'pebblebrook', 'e'], [2, 'mulchhollow', 'n'], [3, 'portbrine', 'e'], [4, 'grumblegulch', 'n'],
    [5, 'fogbottom', 'w'], [6, 'saltlick', 'n'], [7, 'cinderhaven', 'e'], [8, 'chillington', 'n'],
  ];
  /** the edge tiles of a gate (the road is two tiles wide) */
  const gateTiles = (m: MapDef, d: 'n' | 's' | 'e' | 'w'): [number, number][] => {
    const g = m.gates[d]!;
    return d === 'n' ? [[g, 0], [g + 1, 0]] : d === 's' ? [[g, m.h - 1], [g + 1, m.h - 1]] : d === 'w' ? [[0, g], [0, g + 1]] : [[m.w - 1, g], [m.w - 1, g + 1]];
  };

  it('every Master Tamer has a hall in a town with a road onward, and something closes each of the eight', () => {
    const byPeople = ROADBLOCKS.map((r) => r.stamp);
    // the other two need what the Tamer hands over: the katana (bamboo) and the flamingo (water)
    expect([...byPeople, 1, 5].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    for (const [n, town, d] of ONWARD) {
      const m = getMap(town);
      expect(hasMap(`${town}_hall`), town).toBe(true);
      expect(m.edges[d], `${town} ${d}`).toBeTruthy();
      const r = ROADBLOCKS.find((x) => x.stamp === n);
      if (r) expect([r.town, r.dir], `road ${n}`).toEqual([town, d]);
    }
  });

  it('bamboo crosses the whole of Route 2 and water the whole of Route 6', () => {
    for (const [id, tile] of [['route2', T.BAMBOO], ['route6', T.WATER]] as [string, number][]) {
      const m = getMap(id);
      const from = gateTiles(m, 'w');
      const to = gateTiles(m, 'e');
      // Route 6 is entered from Fogbottom, in the east
      const [a, b] = id === 'route6' ? [to, from] : [from, to];
      const open = reach(m, a[0]![0], a[0]![1], THROUGH.filter((t) => t !== tile));
      for (const [x, y] of b) expect(open[y * m.w + x], `${id} can be crossed without it`).toBeFalsy();
      const all = reach(m, a[0]![0], a[0]![1], THROUGH);
      expect(b.some(([x, y]) => all[y * m.w + x]), `${id} can be crossed with it`).toBe(true);
    }
  });

  it('two people stand in the road until the stamp, and one beside it afterwards', () => {
    for (const r of ROADBLOCKS) {
      const m = getMap(r.town);
      const inRoad = m.npcs.filter((n) => n.id === `road${r.stamp}a` || n.id === `road${r.stamp}b`);
      const beside = m.npcs.find((n) => n.id === `road${r.stamp}c`)!;
      expect(inRoad.length, r.town).toBe(2);
      for (const n of inRoad) {
        expect(n.hideIf, n.id).toBe(`stamp${r.stamp}|past${r.stamp}`);
        expect(n.talk?.length, n.id).toBeGreaterThan(0);
      }
      expect(beside.showIf).toBe(`stamp${r.stamp}`);
      expect(LOOKS[r.look], r.look).toBeTruthy();
      for (const ch of r.name) expect(hasGlyph(ch), `${r.town} "${ch}"`).toBe(true);
      // with the two of them there, the way out cannot be reached from anywhere in town...
      const [sx, sy] = doorOf(m, `${r.town}_care`)!;
      const shut: MapDef = { ...m, tiles: m.tiles.slice() };
      for (const n of inRoad) shut.tiles[n.y * m.w + n.x] = T.TREE;
      const closed = reach(shut, sx, sy, THROUGH);
      for (const [x, y] of gateTiles(m, r.dir)) expect(closed[y * m.w + x], `${r.town} gate while shut`).toBeFalsy();
      // ...and the rest of town still can be: the hall, the shop, the way you came in
      for (const b of m.buildings) expect(closed[(b.y + BUILDINGS[b.kind]!.h) * m.w + b.x + BUILDINGS[b.kind]!.door], `${r.town} ${b.kind}`).toBeTruthy();
      for (const d of ['n', 's', 'e', 'w'] as const) {
        if (d === r.dir || m.gates[d] === undefined) continue;
        for (const [x, y] of gateTiles(m, d)) expect(closed[y * m.w + x], `${r.town} ${d} gate`).toBeTruthy();
      }
      // once they have gone it is open, and the one who stays is out of the road
      const open = reach(m, sx, sy, THROUGH);
      for (const [x, y] of gateTiles(m, r.dir)) expect(open[y * m.w + x], `${r.town} gate once open`).toBeTruthy();
      expect(walkable(tileAt(m, beside.x, beside.y)), `${r.town} bystander`).toBe(true);
      const road = tileAt(m, inRoad[0]!.x, inRoad[0]!.y);
      expect(tileAt(m, beside.x, beside.y), `${r.town} bystander is off the road`).not.toBe(road);
      // the place it leads to is further on than the stamp
      expect(getMap(m.edges[r.dir]!).zone, `${r.town} leads on`).toBeGreaterThan(r.stamp);
    }
  });

  it('a place counts as past a road only when it lies beyond it', () => {
    expect(roadsBehind(0)).toEqual([]);
    expect(roadsBehind(getMap('mulchhollow').zone)).toEqual([]);
    expect(roadsBehind(getMap('route3').zone)).toEqual([2]);
    expect(roadsBehind(getMap('portbrine_hall').zone)).toEqual([2]);
    expect(roadsBehind(getMap('gloomtunnel').zone)).toEqual([2, 3, 4, 6]);
    expect(roadsBehind(getMap('plateau').zone)).toEqual([2, 3, 4, 6, 7, 8]);
    // rooms with no zone of their own (Care Clubs, houses) say nothing either way
    expect(roadsBehind(getMap('plateau_care').zone)).toEqual([]);
  });
});

describe('tamers', () => {
  it('every tamer on a map exists, has a legal team and lines that can be drawn', () => {
    const ids = new Set<string>(allBossIds());
    for (const id of allMapIds()) for (const n of getMap(id).npcs) if (n.trainer) ids.add(n.trainer);
    expect(ids.size).toBeGreaterThan(120);
    for (const id of ids) {
      const t = trainer(id);
      expect(t.team.length, id).toBeGreaterThanOrEqual(1);
      expect(t.team.length, id).toBeLessThanOrEqual(4);
      expect(LOOKS[t.look], `${id} look`).toBeTruthy();
      for (const s of t.team) expect(SPECIES[s.sp - 1], id).toBeTruthy();
      for (const ch of t.intro + t.outro + t.after + t.name + t.cls) expect(hasGlyph(ch), `${id} "${ch}"`).toBe(true);
    }
  });
});

describe('shops', () => {
  it('sell things that exist', () => {
    for (let s = 0; s <= 8; s++) for (const id of [...shopStock(s), ...tapeStock(s)]) expect(ITEMS[id], id).toBeTruthy();
  });
});

describe('the roads between towns are labyrinths (the owner, 2026-12-04)', () => {
  const ROUTES = ['route1', 'route2', 'mulchwood', 'route3', 'route4', 'route5', 'route7', 'route8', 'route9'];
  /** can you get from one end of the route to the other, with some tiles walled off? */
  const through = (m: MapDef, wall: (x: number, y: number) => boolean): boolean => {
    const tiles = m.tiles.slice();
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (wall(x, y)) tiles[y * m.w + x] = T.TREE;
    const copy = { ...m, tiles } as MapDef;
    const v = m.gates.s !== undefined;
    const [sx, sy] = v ? [m.gates.s!, m.h - 1] : [0, m.gates.w!];
    const [ex, ey] = v ? [m.gates.n!, 0] : [m.w - 1, m.gates.e!];
    return !!reach(copy, sx, sy, THROUGH)[ey * m.w + ex];
  };
  const DX = [0, 0, -1, 1];
  const DY = [1, -1, 0, 0];

  for (const id of ROUTES)
    it(`${id}: most of its tamers cannot be walked past unseen, and its grass cannot all be walked round`, () => {
      const m = getMap(id);
      expect(through(m, () => false), 'the way through').toBe(true);
      const tamers = m.npcs.filter((n) => n.trainer);
      // a tamer is in the way when the tiles it can see (and its own) close the road
      const inTheWay = tamers.filter((n) => {
        const seen = new Set<number>([n.y * m.w + n.x]);
        for (let d = 1; d <= (n.sight ?? 0); d++) seen.add((n.y + DY[n.dir]! * d) * m.w + n.x + DX[n.dir]! * d);
        return !through(m, (x, y) => seen.has(y * m.w + x));
      });
      expect(inTheWay.length, `${inTheWay.length} of ${tamers.length}`).toBeGreaterThanOrEqual(Math.ceil(tamers.length / 2));
      // at least two patches of tall grass that the road has to cross
      const patch = new Int32Array(m.w * m.h).fill(-1);
      let n = 0;
      for (let i = 0; i < patch.length; i++) {
        if (patch[i] !== -1 || m.tiles[i] !== T.TALL) continue;
        const q = [i];
        patch[i] = n;
        while (q.length) {
          const p = q.pop()!;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]) {
            const x = (p % m.w) + dx;
            const y = Math.floor(p / m.w) + dy;
            const k = y * m.w + x;
            if (x < 0 || y < 0 || x >= m.w || y >= m.h || patch[k] !== -1 || m.tiles[k] !== T.TALL) continue;
            patch[k] = n;
            q.push(k);
          }
        }
        n++;
      }
      let must = 0;
      for (let k = 0; k < n; k++) if (!through(m, (x, y) => patch[y * m.w + x] === k)) must++;
      expect(must, 'patches of grass on the way').toBeGreaterThanOrEqual(2);
    });
});

describe('the routes (the owner, 2026-12-06)', () => {
  const ROUTES = ['route1', 'route2', 'mulchwood', 'route3', 'route4', 'route5', 'route6', 'route7', 'route8', 'route9'];
  for (const id of ROUTES)
    it(`${id}: every person can be talked to and every gift picked up, with everybody else standing where they stand`, () => {
      const m = getMap(id);
      // people and the gift bags you can see stand in the way; hidden finds lie on the ground and do not
      const tiles = m.tiles.slice();
      for (const p of [...m.npcs, ...m.pickups.filter((k) => !k.hidden)]) tiles[p.y * m.w + p.x] = T.TREE;
      const copy = { ...m, tiles } as MapDef;
      const [sx, sy] = entry(m);
      const open = reach(copy, sx, sy, THROUGH);
      const beside = (x: number, y: number): boolean => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !!open[(y + dy!) * m.w + x + dx!]);
      for (const n of m.npcs) expect(beside(n.x, n.y), `${id} ${n.id} at ${n.x},${n.y}`).toBe(true);
      for (const p of m.pickups) expect(p.hidden ? !!open[p.y * m.w + p.x] : beside(p.x, p.y), `${id} ${p.id} at ${p.x},${p.y}`).toBe(true);
    });

  it('the numbered routes have corridors three wide; Mulchwood keeps its tight two-wide maze', () => {
    // a corridor's width: the run of open ground across the route, in the middle of the map, most often seen
    const widths = (id: string): number => {
      const m = getMap(id);
      const v = m.gates.s !== undefined;
      const runs = new Map<number, number>();
      const along = v ? m.h : m.w;
      for (let a = 2; a < along - 2; a++) {
        let run = 0;
        const across = v ? m.w : m.h;
        for (let c = 0; c <= across; c++) {
          const t = c < across ? (v ? tileAt(m, c, a) : tileAt(m, a, c)) : T.TREE;
          if (c < across && walkable(t)) run++;
          else {
            if (run) runs.set(run, (runs.get(run) ?? 0) + 1);
            run = 0;
          }
        }
      }
      return [...runs.entries()].sort((p, q) => q[1] - p[1])[0]![0];
    };
    for (const id of ['route1', 'route2', 'route3', 'route4', 'route5', 'route7', 'route8', 'route9']) expect(widths(id), id).toBe(3);
    expect(widths('mulchwood')).toBe(2);
  });

  it('dead ends hide things, on the ground where you can stand', () => {
    let hidden = 0;
    for (const id of ROUTES) {
      const m = getMap(id);
      for (const p of m.pickups.filter((k) => k.hidden)) {
        hidden++;
        expect(walkable(tileAt(m, p.x, p.y)), `${id} ${p.id}`).toBe(true);
        expect(ITEMS[p.item], p.item).toBeTruthy();
      }
    }
    expect(hidden).toBeGreaterThanOrEqual(8);
  });
});
