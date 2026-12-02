import { describe, expect, it } from 'vitest';
import { PLAN_NAMES, renderNixie } from '../../src/art/nixieart';
import { KITS } from '../../src/data/kits';
import { MOVES, MOVE_LIST, describe as describeMove } from '../../src/data/moves';
import { SPECIES, bst, movesAt } from '../../src/data/species';
import { STYLE_IDS } from '../../src/data/styles';
import { hasGlyph } from '../../src/engine/font';

describe('the Nixies', () => {
  it('there are 153: 27 lines of three, 25 of two, 22 alone, 4 legendary', () => {
    expect(SPECIES.length).toBe(153);
    const lines = new Map<number, number>();
    for (const s of SPECIES) lines.set(s.line, s.stages);
    const count = (n: number): number => [...lines.values()].filter((v) => v === n).length;
    expect(count(3)).toBe(27);
    expect(count(2)).toBe(25);
    expect(count(1)).toBe(22);
    expect(SPECIES.filter((s) => s.legendary).length).toBe(4);
  });

  it('names are unique, short enough, and drawable', () => {
    const names = new Set<string>();
    for (const s of SPECIES) {
      expect(names.has(s.name), s.name).toBe(false);
      names.add(s.name);
      expect(s.name.length, s.name).toBeLessThanOrEqual(13);
      for (const ch of s.name + s.dex + s.kind + s.hint) expect(hasGlyph(ch), `${s.name}: "${ch}"`).toBe(true);
      expect(s.dex.length, s.name).toBeLessThanOrEqual(150);
    }
  });

  it('every evolution points at the next form, and every hint is filled in', () => {
    for (const s of SPECIES) {
      if (s.evo) {
        expect(s.evo.to).toBe(s.id + 1);
        expect(SPECIES[s.evo.to - 1]!.line).toBe(s.line);
      } else expect(s.stage).toBe(s.stages);
      expect(s.hint.length).toBeGreaterThan(10);
    }
  });

  it('every style has families, and every family knows real moves', () => {
    for (const st of STYLE_IDS) expect(SPECIES.filter((s) => s.style === st).length).toBeGreaterThanOrEqual(13);
    for (const s of SPECIES) {
      expect(s.start.length).toBe(5);
      for (const m of [...s.start, ...s.learn.map((l) => l[1])]) expect(MOVES[m], `${s.name}: ${m}`).toBeTruthy();
      for (const lv of [3, 20, 45, 70]) {
        const five = movesAt(s, lv);
        expect(five.length).toBe(5);
        expect(new Set(five).size).toBe(5);
        expect(five.filter((m) => MOVES[m]!.cat !== 'util').length, `${s.name} at ${lv}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('fully grown Nixies are deliberately uneven', () => {
    const finals = SPECIES.filter((s) => s.stage === s.stages && !s.legendary).map(bst);
    expect(Math.max(...finals) - Math.min(...finals)).toBeGreaterThanOrEqual(100);
    for (const s of SPECIES.filter((x) => x.legendary)) expect(bst(s)).toBeGreaterThanOrEqual(640);
  });

  it('every Nixie can be drawn, front and back', () => {
    for (const s of SPECIES) {
      expect(PLAN_NAMES, s.name).toContain(s.art.plan);
      for (const back of [false, true]) {
        const r = renderNixie(s.art, s.stage, { back });
        const b = r.bounds();
        expect(b.w, s.name).toBeGreaterThan(14);
        expect(b.h, s.name).toBeGreaterThan(14);
      }
    }
  });
});

describe('the moves', () => {
  it('every kit move exists and every move has rules text that can be drawn', () => {
    for (const [name, kit] of Object.entries(KITS)) for (const m of [...kit.start, ...kit.learn.map((l) => l[1])]) expect(MOVES[m], `${name}: ${m}`).toBeTruthy();
    for (const m of MOVE_LIST) {
      const text = describeMove(m);
      expect(text.length).toBeGreaterThan(5);
      for (const ch of text + m.name) expect(hasGlyph(ch), `${m.id}: "${ch}"`).toBe(true);
      expect(m.name.length, m.name).toBeLessThanOrEqual(20);
    }
  });
});
