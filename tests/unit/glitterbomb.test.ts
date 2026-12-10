// 2026-12-09: the Nixipedia's order (starters, each playstyle, legendaries), and the Glitter Bomb, Dr. Fennimore's
// key item for befriending every kind, which makes glittering four times as likely for wild Nixies, gifts and eggs.
import { describe, expect, it } from 'vitest';
import { ITEMS } from '../../src/data/items';
import { DEX_ORDER, DEX_SECTIONS, SPECIES, STARTER_IDS, dexNo, dexNoText, dexSection, sid, species } from '../../src/data/species';
import { STYLE_IDS } from '../../src/data/styles';
import { EGG_STEPS, makeBaby, stepDaycare } from '../../src/game/breed';
import { GLITTER_BED, GLITTER_BOMB, GLITTER_ODDS, makeNixie } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import { G, eggOpts, give, glitterChance, migrate, mint, newSave } from '../../src/game/state';

describe('the Nixipedia order', () => {
  it('has every Nixie once: the starters\' families, then each playstyle, then the four legendaries', () => {
    expect(DEX_ORDER).toHaveLength(SPECIES.length);
    expect(new Set(DEX_ORDER).size).toBe(SPECIES.length);
    expect(DEX_SECTIONS.map((d) => d.id)).toEqual(['starters', ...STYLE_IDS, 'legendary']);
    const starterLines = new Set(STARTER_IDS.map((id) => species(id).line));
    const first = DEX_SECTIONS[0]!.ids.map(species);
    expect(first.length).toBeGreaterThanOrEqual(STARTER_IDS.length);
    for (const s of first) expect(starterLines.has(s.line), s.name).toBe(true);
    const last = DEX_SECTIONS.at(-1)!.ids.map(species);
    expect(last.map((s) => s.name).sort()).toEqual(['Corgiggle', 'Dozerman', 'Hangryhound', 'Melancollie']);
    for (const st of STYLE_IDS) {
      const ids = DEX_SECTIONS.find((d) => d.id === st)!.ids;
      expect(ids.length, st).toBeGreaterThan(0);
      for (const id of ids) {
        const s = species(id);
        expect(s.style, s.name).toBe(st);
        expect(s.legendary, s.name).toBeFalsy();
        expect(starterLines.has(s.line), s.name).toBe(false);
      }
      // by number inside a style, so a family stays together
      expect([...ids].sort((a, b) => a - b)).toEqual(ids);
    }
    expect(dexSection(sid('Melancollie')).id).toBe('legendary');
    expect(dexSection(STARTER_IDS[0]!).id).toBe('starters');
  });

  it('numbers every Nixie by its place in it: 001 to 253, starters first, the legendaries last', () => {
    DEX_ORDER.forEach((id, i) => expect(dexNo(id)).toBe(i + 1));
    expect(dexNoText(STARTER_IDS[0]!)).toBe('001');
    expect(dexNoText(sid('Axolunar'))).toBe('009');
    expect(['Melancollie', 'Dozerman', 'Hangryhound', 'Corgiggle'].map((n) => dexNo(sid(n)))).toEqual([250, 251, 252, 253]);
    // only the number shown moves: a Nixie's id (its place in SPECIES, what saves keep) does not
    SPECIES.forEach((s, i) => expect(s.id).toBe(i + 1));
  });
});

describe('the Glitter Bomb', () => {
  it('is a key item the font can write', () => {
    expect(ITEMS.glitterbomb?.pocket).toBe('key');
  });

  it('makes glittering four times as likely, wild, given and in eggs', () => {
    G.save = newSave('Ann');
    expect(glitterChance()).toBe(1 / GLITTER_ODDS);
    expect(eggOpts().luck).toBe(1);
    give('glitterbomb');
    expect(GLITTER_BOMB).toBe(4);
    expect(glitterChance()).toBe(4 / GLITTER_ODDS);
    expect(eggOpts()).toEqual({ ot: G.save.name, otId: G.save.id, luck: 4 });
    // gifts (mint) roll with it too: about 20 in 4000, against 5
    let g = 0;
    for (let i = 0; i < 4000; i++) if (mint(1, 5).glitter) g++;
    expect(g).toBeGreaterThan(5);
    expect(g).toBeLessThan(45);
  });

  it('an egg with the luck glitters about four times as often, and the roll uses the same random numbers', () => {
    const mk = (n: string, sex: 'f' | 'm'): ReturnType<typeof makeNixie> => makeNixie(sid(n), 50, new Rng(1), { sex, glitter: 0 });
    const mom = mk('Squirrage', 'f');
    const dad = mk('Hamageddon', 'm');
    const rate = (luck: number): number => {
      const r = new Rng(77);
      let g = 0;
      for (let i = 0; i < 8000; i++) if (makeBaby(mom, dad, [], 'f', r, { luck }).glitter) g++;
      return g;
    };
    const plain = rate(1);
    const lucky = rate(GLITTER_BOMB);
    expect(lucky).toBeGreaterThan(plain * 2.5);
    expect(lucky).toBeLessThan(plain * 6 + 10);
    // the same baby either way, but for the glitter: the luck draws no extra random numbers
    const a = makeBaby(mom, dad, [], 'f', new Rng(5), { luck: 1 });
    const b = makeBaby(mom, dad, [], 'f', new Rng(5), { luck: GLITTER_BOMB });
    expect({ ...b, glitter: undefined, uid: '' }).toEqual({ ...a, glitter: undefined, uid: '' });
  });
});

describe('the Glittery Bed', () => {
  it('is a key item, never sold or bought', () => {
    const it = ITEMS.glitterybed!;
    expect(it.pocket).toBe('key');
    expect(it.gear).toBeUndefined();
    expect(it.price ?? it.sell ?? 0).toBe(0);
  });

  it('makes a glittering egg three times as likely from the Bag, and stacks with the Bomb: 96% from two glittering parents', () => {
    G.save = newSave('Ann');
    expect(GLITTER_BED).toBe(3);
    give('glitterybed');
    expect(eggOpts().luck).toBe(3);
    // eggs only: a wild Nixie or a gift is no likelier
    expect(glitterChance()).toBe(1 / GLITTER_ODDS);
    give('glitterbomb');
    expect(eggOpts().luck).toBe(12);
    // the whole way, as you walk: a glittering pair at the Daycare
    const r = new Rng(77);
    const d = G.save.daycare;
    d.pair = [makeNixie(sid('Squirrage'), 50, r, { sex: 'f', glitter: 1 }), makeNixie(sid('Hamageddon'), 50, r, { sex: 'm', glitter: 1 })];
    let eggs = 0;
    let glit = 0;
    for (let i = 0; i < 400 * EGG_STEPS; i++) {
      stepDaycare(d, [], r, eggOpts());
      for (const e of d.shelf.splice(0)) {
        eggs++;
        if (e.n.glitter) glit++;
      }
    }
    expect(eggs).toBe(400);
    // 8 x 8 x 4 x 3 in 800
    expect(glit / eggs).toBeGreaterThan(0.92);
  });

  it('an old save whose Nanny held it gets it back in the Bag', () => {
    const old = newSave('Ann') as unknown as Record<string, unknown>;
    old.daycare = { pair: [], steps: 0, shelf: [], gear: ['eggcozy', 'glitterybed'], fav: 'f' };
    old.bag = {};
    const s = migrate(old)!;
    expect(s.daycare.gear).toEqual(['eggcozy']);
    expect(s.bag.glitterybed).toBe(1);
  });
});
