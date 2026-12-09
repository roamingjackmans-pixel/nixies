// The Nixipedia's Where page: the region map matches the world, and every Nixie's places are the ones it really
// lives in.
import { describe, expect, it } from 'vitest';
import { SPECIES, sid } from '../../src/data/species';
import { TINY, hasGlyph, measure, wrap } from '../../src/engine/font';
import { WHERE_TEXT } from '../../src/scenes/menus';
import { REGION_H, REGION_W, placeAt } from '../../src/scenes/regionmap';
import { REGION, areaKinds, areaWilds, growsFrom, habitats, placeOf, roads } from '../../src/world/habitat';
import { stepFrom } from '../../src/scenes/worldmap';
import { BANDS } from '../../src/game/clock';
import { EXTRA_RARE, allMapIds, getMap, hasMap } from '../../src/world/maps';
import { areaOf, wildAreas } from '../../src/world/rules';

describe('the region map', () => {
  it('has every town and every place with wild Nixies, each a real map in its own spot', () => {
    for (const id of Object.keys(REGION)) expect(hasMap(id), id).toBe(true);
    for (const a of wildAreas()) expect(REGION[a], a).toBeTruthy();
    for (const id of allMapIds()) if (id.endsWith('_care')) expect(REGION[id.slice(0, -5)]?.kind, id).toBe('town');
    expect(REGION.dozewater?.kind).toBe('town');
    const cells = Object.values(REGION).map((p) => `${p.x},${p.y}`);
    expect(new Set(cells).size).toBe(cells.length);
    // and all of it fits in the map's box
    for (const id of Object.keys(REGION)) {
      const [x, y] = placeAt(id);
      expect(x).toBeGreaterThanOrEqual(12);
      expect(x).toBeLessThanOrEqual(REGION_W - 12);
      expect(y).toBeGreaterThanOrEqual(7);
      expect(y).toBeLessThanOrEqual(REGION_H - 7);
    }
  });

  it('places joined by a road are next to each other, in the direction you walk', () => {
    const r = roads();
    // one road fewer than places: the region is a single trail with two caves off it
    expect(r.length).toBe(Object.keys(REGION).length - 1);
    for (const [a, b] of r) {
      const pa = REGION[a]!;
      const pb = REGION[b]!;
      expect(Math.abs(pa.x - pb.x) + Math.abs(pa.y - pb.y), `${a} - ${b}`).toBe(1);
    }
    for (const id of Object.keys(REGION)) {
      const m = getMap(id);
      const p = REGION[id]!;
      for (const [d, to] of Object.entries(m.edges)) {
        const q = REGION[areaOf(to!)];
        if (!q || areaOf(to!) === id) continue;
        const want = d === 'n' ? [0, 1] : d === 's' ? [0, -1] : d === 'e' ? [1, 0] : [-1, 0];
        // a cave reached through a door leaves "south" back to wherever its door is
        if (REGION[id]!.kind === 'cave' && d === 's' && m.gates.s !== undefined && getMap(to!).edges.n !== id) continue;
        expect([q.x - p.x, q.y - p.y], `${id} ${d} -> ${to}`).toEqual(want);
      }
    }
  });

  it('knows which place any map is in', () => {
    expect(placeOf('route3')).toBe('route3');
    expect(placeOf('pebblebrook_care')).toBe('pebblebrook');
    expect(placeOf('seacave2')).toBe('seacave1');
    expect(placeOf('hq3')).toBe('saltlick');
    expect(placeOf('home2f')).toBe('dozewater');
    expect(placeOf('champion')).toBe('plateau');
    expect(placeOf('nowhere')).toBeNull();
    for (const id of allMapIds()) expect(placeOf(id), id).not.toBeNull();
  });
});

describe('where Nixies live', () => {
  it('every kind lives somewhere, or grows from one that does', () => {
    for (const s of SPECIES) {
      const h = habitats(s.id);
      if (!h.length) {
        expect(growsFrom(s.id), s.name).not.toBeNull();
        continue;
      }
      for (const p of h) {
        expect(REGION[p.area], `${s.name} in ${p.area}`).toBeTruthy();
        expect(p.lo).toBeLessThanOrEqual(p.hi);
      }
      expect(new Set(h.map((p) => p.area)).size, s.name).toBe(h.length);
    }
    // every family's first form can be met
    for (const s of SPECIES.filter((x) => x.stage === 1)) expect(habitats(s.id).length, s.name).toBeGreaterThan(0);
  });

  it('matches the wild tables: grass, water, gifts and the Good Boys', () => {
    const at = (name: string): Record<string, string> => Object.fromEntries(habitats(sid(name)).map((h) => [h.area, h.how]));
    expect(at('Peepsqueak')).toEqual({ route1: 'wild' });
    // out on the water of Route 5, its extra rare, and nowhere else (2026-12-09; Toadstool only from 25: none wild)
    expect(at('Polliwart')).toEqual({ route5: 'water' });
    expect(at('Toadstool')).toEqual({});
    expect(at('Piranhappy')).toEqual({ route3: 'water', route5: 'water' });
    expect(at('Chipmunch')).toEqual({ dozewater: 'gift' });
    expect(at('Dozerman')).toEqual({ seacave1: 'legend' });
    expect(at('Corgiggle')).toEqual({ victoryroad1: 'legend' });
    // both floors of a cave are one place, with the levels of both
    const shy = habitats(sid('Shyell')).find((h) => h.area === 'seacave1')!;
    expect([shy.lo, shy.hi]).toEqual([15, 20]);
    // in the order you travel
    expect(habitats(sid('Dingbat')).map((h) => h.area)).toEqual(['seacave1']);
    // and when: the light it comes out in, all of them for a gift
    expect(habitats(sid('Shadekit')).map((h) => [h.area, h.when])).toEqual([['route1', ['night']]]);
    expect(shy.when).toEqual(['day']);
    expect(habitats(sid('Chipmunch'))[0]!.when).toEqual(['day', 'low', 'night']);
    // a form that only comes from evolving has no place of its own
    expect(habitats(sid('Squirrage'))).toEqual([]);
    expect(growsFrom(sid('Squirrage'))).toBe(sid('Squirmish'));
  });

  it('every line of the list fits its panel, in letters the small font has', () => {
    for (const s of SPECIES)
      for (const h of habitats(s.id)) {
        const lv = h.lo === h.hi ? `L${h.lo}` : `L${h.lo}-${h.hi}`;
        // 86 px between the cursor and the edge of the panel
        expect(measure(h.name.toUpperCase(), TINY) + 4 + measure(lv, TINY), `${s.name}: ${h.name}`).toBeLessThanOrEqual(86);
        for (const ch of h.name.toUpperCase()) expect(ch === ' ' || hasGlyph(ch, TINY), `"${ch}"`).toBe(true);
      }
    for (const [k, str] of Object.entries(WHERE_TEXT)) {
      for (const ch of str.toUpperCase()) expect(ch === ' ' || hasGlyph(ch, TINY), `${k}: "${ch}"`).toBe(true);
      expect(wrap(str, 88, TINY).length, k).toBeLessThanOrEqual(k === 'unknown' ? 8 : 2);
    }
    // the longest "grows from" line still fits above the bottom of the panel
    expect(wrap(`${WHERE_TEXT.nowhere} It grows from Motherclucker.`, 88, TINY).length).toBeLessThanOrEqual(8);
  });
});

describe('the pause menu Map', () => {
  it('the arrows lead from Dozewater to every place on the map, and back', () => {
    const all = Object.keys(REGION);
    for (const start of ['dozewater', 'plateau']) {
      const seen = new Set<string>([start]);
      const todo = [start];
      while (todo.length) {
        const at = todo.pop()!;
        for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) {
          const to = stepFrom(at, dx, dy);
          if (to && !seen.has(to)) {
            seen.add(to);
            todo.push(to);
          }
        }
      }
      expect(all.filter((a) => !seen.has(a)), start).toEqual([]);
    }
  });

  it('shows every place with wild Nixies: at least four kinds a light, at most eight to a page, and its rare one', () => {
    for (const a of wildAreas()) {
      const w = areaWilds(a);
      for (const b of BANDS) {
        // (the water counted in, as world/maps.ts counts it)
        expect(w[b].length, `${a} ${b}`).toBeLessThanOrEqual(8);
        expect(w[b].length, `${a} ${b}`).toBeGreaterThanOrEqual(4);
        expect(w[b].filter((x) => x.rare).length, `${a} ${b}`).toBeGreaterThanOrEqual(1);
      }
      expect(areaKinds(a).length, a).toBeGreaterThan(0);
    }
    // towns have none (outside a Soullocke)
    expect(areaKinds('pebblebrook')).toEqual([]);
  });
});

describe('the extra rares (2026-12-09)', () => {
  /** the areas with wild Nixies, in the order you travel, in threes */
  const groups = (): string[][] => {
    const all = wildAreas();
    return Array.from({ length: Math.ceil(all.length / 3) }, (_, i) => all.slice(i * 3, i * 3 + 3));
  };
  /** every extra rare: its area and kind */
  const extras = (): { area: string; sp: number }[] =>
    wildAreas().flatMap((area) => BANDS.flatMap((b) => areaWilds(area)[b].filter((w) => w.extra).map((w) => ({ area, sp: w.sp }))));

  it('one in every three places, five in all, each a three-form family met as itself and nowhere else', () => {
    const xs = extras();
    expect(xs).toHaveLength(5);
    for (const g of groups()) expect(xs.filter((x) => g.includes(x.area)), g.join(' ')).toHaveLength(1);
    for (const { area, sp } of xs) {
      const s = SPECIES[sp - 1]!;
      expect(s.stage, s.name).toBe(1);
      expect(s.stages, s.name).toBe(3);
      let f = s;
      while (f.evo) f = SPECIES[f.evo.to - 1]!;
      expect(f.base.reduce((a, b) => a + b, 0), f.name).toBeGreaterThanOrEqual(535);
      // nowhere else, in any form: no other wild table (a Soullocke's town grass too), no gift, no Good Boy
      const family = new Set([s.id, SPECIES[s.evo!.to - 1]!.id, f.id]);
      const elsewhere = wildAreas(true).filter((a) => a !== area && areaKinds(a).some((k) => family.has(k)));
      expect(elsewhere, s.name).toEqual([]);
      for (const m of allMapIds().map((id) => getMap(id))) {
        for (const w of [...(m.wild ?? []), ...(m.waterWild ?? []), ...(m.soul?.wild ?? [])]) if (family.has(w.sp)) expect(areaOf(m.id), `${s.name} on ${m.id}`).toBe(area);
      }
      for (const k of family) expect(habitats(k).filter((h) => h.area !== area), SPECIES[k - 1]!.name).toEqual([]);
      expect(BANDS.filter((b) => areaWilds(area)[b].some((w) => family.has(w.sp))), s.name).toHaveLength(1);
    }
  });

  it('a rare turns up 75% more often than it did (7 to a common 30, not 4), an extra rare 30% as often as a rare did', () => {
    const w = getMap('route1').wild!;
    const day = w.filter((s) => s.when?.includes('day')).map((s) => s.w);
    expect(day).toContain(30);
    expect(day).toContain(7);
    expect(day).toContain(1.2);
    expect(EXTRA_RARE).toBeCloseTo(4 * 0.3);
  });
});
