// The wiki's facts (src/wiki/data.ts): built from the game's own data, so these check that what it builds matches
// the game, and that every link it can make leads somewhere.
import { describe, expect, it } from 'vitest';
import { DEX_ORDER, SPECIES, dexNo, sid, species } from '../../src/data/species';
import { MOVE_LIST, MOVES, describe as moveText } from '../../src/data/moves';
import { ITEM_LIST } from '../../src/data/items';
import { REGION, habitats } from '../../src/world/habitat';
import { BANDS } from '../../src/game/clock';
import { G } from '../../src/game/state';
import {
  dexRows, evoText, family, itemSource, learnList, learnersOf, meetings, moveRow, moveRows, nextSort, nixieBySlug, nixieSlug, placeWilds, places,
  sortRows, statRange, tamerById, tamerIn, tamers, capOf, sexText, eggInfo, evolvesWith, fieldedBy, neighbours,
} from '../../src/wiki/data';

describe('wiki: the Nixie list', () => {
  it('lists all 253 in the Nixipedia order, numbered as the game numbers them', () => {
    const rows = dexRows();
    expect(rows).toHaveLength(253);
    expect(rows.map((r) => r.id)).toEqual(DEX_ORDER);
    expect(rows.map((r) => r.no)).toEqual(rows.map((_, i) => i + 1));
    // the starters first, the legendaries last
    expect(rows.slice(0, 9).map((r) => r.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(rows.slice(-4).every((r) => species(r.id).legendary)).toBe(true);
    for (const r of rows) {
      const s = species(r.id);
      expect([r.hp, r.atk, r.def, r.spa, r.spd, r.spe]).toEqual(s.base);
      expect(r.total).toBe(s.base.reduce((a, b) => a + b, 0));
    }
  });

  it('sorts a column ascending, then descending, then not at all', () => {
    let s = nextSort(null, 'atk');
    expect(s).toEqual({ key: 'atk', dir: 'asc' });
    s = nextSort(s, 'atk');
    expect(s).toEqual({ key: 'atk', dir: 'desc' });
    expect(nextSort(s, 'atk')).toBeNull();
    // another column starts over
    expect(nextSort({ key: 'atk', dir: 'desc' }, 'hp')).toEqual({ key: 'hp', dir: 'asc' });
    const rows = dexRows();
    const get = (r: (typeof rows)[number], k: string): number => r[k as 'atk'];
    const up = sortRows(rows, { key: 'atk', dir: 'asc' }, get).map((r) => r.atk);
    expect(up).toEqual([...up].sort((a, b) => a - b));
    const down = sortRows(rows, { key: 'atk', dir: 'desc' }, get).map((r) => r.atk);
    expect(down).toEqual([...up].reverse());
    expect(sortRows(rows, null, get)).toEqual(rows);
  });

  it('finds every Nixie by its link name', () => {
    for (const s of SPECIES) expect(nixieBySlug(nixieSlug(s))).toBe(s);
    expect(nixieBySlug('Ocelattle')?.name).toBe('Ocelattle');
    expect(nixieBySlug('nobody')).toBeUndefined();
  });
});

describe('wiki: a Nixie', () => {
  it('knows its family and how each form grows up', () => {
    for (const s of SPECIES) {
      const fam = family(s);
      expect(fam).toHaveLength(s.stages);
      expect(fam[s.stage - 1]).toBe(s);
      if (s.evo) expect(evoText(s.evo)).not.toMatch(/undefined|certain/);
    }
  });

  it('lists every move it learns, each once, and every one is a real move', () => {
    for (const s of SPECIES) {
      const l = learnList(s);
      expect(new Set(l.map((x) => x.move)).size).toBe(l.length);
      for (const x of l) expect(MOVES[x.move]).toBeTruthy();
    }
  });

  it('says where it is met, with the same places and shares as the game', () => {
    let wild = 0;
    for (const s of SPECIES) {
      const m = meetings(s.id).filter((x) => x.how !== 'soul');
      expect([...new Set(m.map((x) => x.place))]).toEqual(habitats(s.id).map((h) => h.area));
      for (const x of m) {
        if (x.how !== 'wild' && x.how !== 'water') continue;
        wild++;
        expect(Object.keys(x.share).length).toBeGreaterThan(0);
        for (const v of Object.values(x.share)) expect(v).toBeGreaterThan(0);
        // each share is of one table (grass or water), so never more than all of it
        for (const v of Object.values(x.share)) expect(v).toBeLessThanOrEqual(1);
      }
    }
    expect(wild).toBeGreaterThan(100);
    // every family's first form can be met (the world test's rule), and the wiki says where
    for (const s of SPECIES.filter((x) => x.stage === 1 && !x.legendary)) expect(meetings(s.id).length).toBeGreaterThan(0);
  });

  it('writes sex, eggs and stat ranges from the game rules', () => {
    for (const s of SPECIES) {
      expect(sexText(s)).toBeTruthy();
      const egg = eggInfo(s);
      if (s.stage === 1 && !s.legendary) expect(egg!.steps).toBeGreaterThan(300);
      else expect(egg).toBeNull();
      for (let i = 0; i < 6; i++) {
        const [lo, hi] = statRange(s, i, 50);
        expect(lo).toBeGreaterThan(0);
        expect(hi).toBeGreaterThan(lo);
      }
    }
  });
});

describe('wiki: places', () => {
  it('has a page for every place on the region map', () => {
    expect(places().map((p) => p.id)).toEqual(Object.keys(REGION));
    for (const p of places()) for (const n of neighbours(p.id)) expect(REGION[n]).toBeTruthy();
  });

  it('gives each light its own table, and each table adds up to 100%', () => {
    for (const p of places()) {
      const w = placeWilds(p.id);
      for (const b of BANDS) {
        for (const water of [false, true]) {
          const rows = w[b].filter((e) => e.water === water);
          if (!rows.length) continue;
          expect(rows.reduce((a, e) => a + e.share, 0)).toBeCloseTo(1, 6);
          for (const e of rows) expect(e.lo).toBeLessThanOrEqual(e.hi);
        }
      }
    }
    // Route 1: four or five kinds in each light, and its extra rare
    const r1 = placeWilds('route1');
    for (const b of BANDS) expect(r1[b].length).toBeGreaterThanOrEqual(4);
    expect(BANDS.some((b) => r1[b].some((e) => e.extra && e.sp === sid('Gustlet')))).toBe(true);
  });

  it('has the Soullocke town grass separately', () => {
    const towns = places().filter((p) => BANDS.some((b) => placeWilds(p.id, true)[b].length));
    expect(towns.length).toBeGreaterThan(0);
    for (const t of towns) expect(t.kind).toBe('town');
  });
});

describe('wiki: moves', () => {
  it('has a row for every move, with total = damage per hit x hits, and the game\'s own rules text', () => {
    const rows = moveRows();
    expect(rows).toHaveLength(MOVE_LIST.length);
    for (const r of rows) {
      const m = MOVES[r.id]!;
      expect(r.text).toBe(moveText(m));
      expect(r.total).toBe(r.pow * r.hits);
      expect(['PHY', 'SPC', 'UTL']).toContain(r.kind);
      if (m.cat !== 'util') expect(r.pow).toBe(m.pow);
    }
  });

  it('knows who learns each move and at what level', () => {
    for (const s of SPECIES) {
      for (const { lv, move } of learnList(s)) expect(learnersOf(move)).toContainEqual({ sp: s.id, lv });
    }
    const unlearned = MOVE_LIST.filter((m) => !learnersOf(m.id).length && !moveRow(m).tape);
    // a move nobody learns and no mixtape teaches would be a dead page; there may be a few (rewards), but list them
    expect(unlearned.length).toBeLessThan(MOVE_LIST.length / 4);
  });
});

describe('wiki: items and tamers', () => {
  it('knows where items come from', () => {
    let sold = 0;
    let found = 0;
    for (const it of ITEM_LIST) {
      const src = itemSource(it.id);
      if (src.shop) sold++;
      if (src.found.length) found++;
    }
    expect(sold).toBeGreaterThan(20);
    expect(found).toBeGreaterThan(20);
    expect(evolvesWith('glowstick').length).toBeGreaterThan(0);
  });

  it('lists every tamer once, the bosses with their caps, all standing somewhere', () => {
    const all = tamers();
    expect(new Set(all.map((t) => t.id)).size).toBe(all.length);
    expect(all.filter((t) => t.kind === 'master')).toHaveLength(8);
    expect(all.filter((t) => t.kind === 'league')).toHaveLength(5);
    for (const t of all) {
      expect(t.place, t.id).toBeTruthy();
      expect(t.t.team.length).toBeGreaterThan(0);
    }
    expect(capOf('tamer1')).toEqual([9, 10, 11]);
    expect(Math.max(...tamerById('tamer1')!.t.team.map((x) => x.lv))).toBe(10);
    expect(Math.max(...tamerIn('tamer1', 2).team.map((x) => x.lv))).toBe(11);
    expect(Math.max(...tamerIn('tamer1', 0).team.map((x) => x.lv))).toBe(9);
    // asking about the difficulties leaves the placeholder save as it was
    expect(G.save.rules?.hard).toBeFalsy();
    expect(G.save.rules?.easy).toBeFalsy();
    expect(fieldedBy(sid('Sheepish')).some((t) => t.id === 'tamer1')).toBe(true);
    void dexNo;
  });
});
