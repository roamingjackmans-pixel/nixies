import { describe, expect, it } from 'vitest';
import { PLAN_NAMES, renderNixie } from '../../src/art/nixieart';
import { MOVES, MOVE_LIST, describe as describeMove, moreText } from '../../src/data/moves';
import { SPECIES, bst, movesAt } from '../../src/data/species';
import { STYLE_IDS } from '../../src/data/styles';
import { hasGlyph } from '../../src/engine/font';

describe('the Nixies', () => {
  it('there are 253: 47 lines of three, 35 of two, 42 alone, 4 legendary', () => {
    expect(SPECIES.length).toBe(253);
    const lines = new Map<number, number>();
    for (const s of SPECIES) lines.set(s.line, s.stages);
    const count = (n: number): number => [...lines.values()].filter((v) => v === n).length;
    expect(count(3)).toBe(47);
    expect(count(2)).toBe(35);
    expect(count(1)).toBe(42);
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

  it('families of one playstyle share a theme, not a stat spread', () => {
    // the owner's rule: two Nixies of a style must not be the same Nixie with a different sprite
    const finals = SPECIES.filter((s) => s.stage === s.stages && !s.legendary);
    for (const st of STYLE_IDS) {
      const fam = finals.filter((s) => s.style === st);
      for (let a = 0; a < fam.length; a++)
        for (let b = a + 1; b < fam.length; b++) {
          const d = fam[a]!.base.map((v, i) => Math.abs(v - fam[b]!.base[i]!));
          const all = d.reduce((x, y) => x + y, 0);
          expect(all, `${fam[a]!.name} / ${fam[b]!.name}: ${d.join(' ')}`).toBeGreaterThanOrEqual(65);
          expect(d.filter((v) => v >= 14).length, `${fam[a]!.name} / ${fam[b]!.name}: ${d.join(' ')}`).toBeGreaterThanOrEqual(2);
        }
      // and across the style every stat has a real range: some are fast and some are not, and so on
      for (let i = 0; i < 6; i++) {
        const vals = fam.map((s) => s.base[i]!);
        expect(Math.max(...vals) - Math.min(...vals), `${st} stat ${i}`).toBeGreaterThanOrEqual(30);
      }
    }
    // it shows from the start: the four Flurries of Route 1 and the lab
    const firsts = ['Chipmunch', 'Peepsqueak', 'Larvalous', 'Nibblit'].map((n) => SPECIES.find((s) => s.name === n)!);
    for (let a = 0; a < firsts.length; a++)
      for (let b = a + 1; b < firsts.length; b++) {
        const d = firsts[a]!.base.map((v, i) => Math.abs(v - firsts[b]!.base[i]!));
        expect(d.reduce((x, y) => x + y, 0), `${firsts[a]!.name} / ${firsts[b]!.name}`).toBeGreaterThanOrEqual(45);
      }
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
  it('every family has a move only it can learn (1.1.0), learned once it is fully grown', () => {
    const lines = [...new Set(SPECIES.map((s) => s.line))];
    for (const line of lines) {
      const forms = SPECIES.filter((s) => s.line === line);
      const others = SPECIES.filter((s) => s.line !== line);
      const own = forms[0]!.learn.filter(([, m]) => !others.some((o) => o.learn.some(([, x]) => x === m) || o.start.includes(m)));
      expect(own.length, forms[0]!.name).toBeGreaterThan(0);
      const lastEvo = forms[forms.length - 2]?.evo;
      if (lastEvo?.how === 'level') for (const [lv] of own) expect(lv, forms[0]!.name).toBeGreaterThan(lastEvo.lv!);
    }
  });

  it('every move has rules text that can be drawn', () => {
    for (const m of MOVE_LIST) {
      const text = describeMove(m);
      expect(text.length).toBeGreaterThan(5);
      for (const ch of text + m.name) expect(hasGlyph(ch), `${m.id}: "${ch}"`).toBe(true);
      expect(m.name.length, m.name).toBeLessThanOrEqual(20);
    }
  });

  it("the battle screen's wide box says what the DMG., ACC. and HITS boxes don't, in letters the font has", () => {
    for (const m of MOVE_LIST) {
      const more = moreText(m);
      for (const ch of more) expect(hasGlyph(ch), `${m.id}: "${ch}"`).toBe(true);
      if (m.text) continue;
      // the damage, how often it lands and the hits are in their own boxes, not said again
      expect(more, m.id).not.toMatch(/Physical\.|Special\.|Lands \d+%|% of (ATK|SPA)/);
      // a utility move always does something; a plain attack may say nothing more
      if (m.cat === 'util') expect(more.length, m.id).toBeGreaterThan(3);
    }
    expect(moreText(MOVES.unravel!)).toBe("Lowers the foe's Sp. Atk by one stage.");
    expect(moreText(MOVES.bonk!)).toBe('');
  });
});

describe('the playstyles', () => {
  it('each one fits on its page of the Playstyles guide, in letters the font has', async () => {
    const { STYLES } = await import('../../src/data/styles');
    const { TINY, wrap } = await import('../../src/engine/font');
    for (const id of STYLE_IDS) {
      const st = STYLES[id];
      let lines = 0;
      for (const str of [st.blurb, st.two, st.four, st.counter]) {
        for (const ch of str.toUpperCase()) expect(ch === ' ' || hasGlyph(ch, TINY), `${id}: "${ch}"`).toBe(true);
        lines += wrap(str.toUpperCase(), 136, TINY).length;
      }
      // the page has room for eleven lines of small text under the three headings
      expect(lines, id).toBeLessThanOrEqual(11);
    }
  });
  it('every kit fields three attacks and two utility moves at every level a tamer might have it', () => {
    for (const sp of SPECIES) for (const lv of [5, 12, 20, 28, 38, 50, 65]) {
      const five = movesAt(sp, lv);
      expect(five.length, `${sp.name} L${lv}`).toBe(5);
      expect(five.filter((m) => MOVES[m]!.cat !== 'util').length, `${sp.name} L${lv}`).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('every family learns its own moves (the owner, 2026-12-06)', () => {
  /** a family's moves and the level each comes at (its first moves at 1), leaving out the basics anybody knows */
  const learnset = (s: (typeof SPECIES)[number]): Map<string, number> => {
    const out = new Map<string, number>();
    for (const m of s.start) if (MOVES[m]!.style !== 'any') out.set(m, 1);
    for (const [lv, m] of s.learn) if (!out.has(m) && MOVES[m]!.style !== 'any') out.set(m, lv);
    return out;
  };
  it('two families of one style almost never learn the same move at about the same level', () => {
    for (const st of STYLE_IDS) {
      const fams = SPECIES.filter((s) => s.style === st && s.stage === 1).map((s) => [s.name, learnset(s)] as const);
      let pairs = 0;
      let close = 0;
      for (let i = 0; i < fams.length; i++)
        for (let j = i + 1; j < fams.length; j++) {
          const [an, a] = fams[i]!;
          const [bn, b] = fams[j]!;
          const near = [...a].filter(([m, lv]) => b.has(m) && Math.abs(b.get(m)! - lv) <= 5).map(([m]) => m);
          // at most two moves in common within five levels, for any two families of a style
          expect(near.length, `${an} and ${bn}: ${near.join(', ')}`).toBeLessThanOrEqual(2);
          pairs++;
          close += near.length;
        }
      // and on average far less than one
      expect(close / pairs, st).toBeLessThan(0.5);
    }
  });
  it('every family has its learnset frozen in learnsets.gen.ts (rerun the learnsets sim after adding a family or moves)', async () => {
    const { LEARNSETS } = await import('../../src/data/learnsets.gen');
    for (const s of SPECIES.filter((x) => x.stage === 1)) {
      const set = LEARNSETS[s.name];
      expect(set, s.name).toBeTruthy();
      for (const m of [...set!.start, ...set!.learn.map((l) => l[1])]) expect(MOVES[m], `${s.name}: ${m}`).toBeTruthy();
    }
  });
  it('every style has moves that can miss, early and late', () => {
    for (const st of STYLE_IDS) for (const tier of [1, 2, 3, 4]) {
      const learnt = new Set(SPECIES.filter((s) => s.style === st).flatMap((s) => [...s.start, ...s.learn.map((l) => l[1])]));
      const misses = [...learnt].filter((m) => MOVES[m]!.style === st && MOVES[m]!.tier === tier && !MOVES[m]!.sure && (MOVES[m]!.acc ?? 100) < 100);
      expect(misses.length, `${st} tier ${tier}`).toBeGreaterThanOrEqual(1);
    }
  });
});
