import { describe, expect, it } from 'vitest';
import { BUILDINGS, INFO, T } from '../../src/art/tiles';
import { LOOKS } from '../../src/art/chars';
import { ITEMS } from '../../src/data/items';
import { SPECIES } from '../../src/data/species';
import { hasGlyph } from '../../src/engine/font';
import { reach, walkable } from '../../src/world/gen';
import { allMapIds, getMap, hasMap, shopStock, tapeStock } from '../../src/world/maps';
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
      for (const s of m.signs) for (const ch of s.text) expect(hasGlyph(ch), `${id} sign "${ch}"`).toBe(true);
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
