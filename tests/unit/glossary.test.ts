// Info > Glossary, and the words moves use: every entry is in letters the small font has and fits its panel, the
// words players asked about are there, and stat changes are written out in words.
import { describe, expect, it } from 'vitest';
import { GLOSSARY } from '../../src/data/glossary';
import { MOVE_LIST, MOVES, describe as describeMove } from '../../src/data/moves';
import { MAIN, TINY, hasGlyph, measure, wrap } from '../../src/engine/font';

describe('the glossary', () => {
  it('has the words players look up, each once, in alphabetical order', () => {
    const words = GLOSSARY.map((e) => e.word);
    for (const w of ['HP', 'Momentum', 'Constitution', 'Poison', 'Thorns', 'Mana', 'Speed', 'Defense', 'Exposed', 'Resonance', 'Bond', 'Genes', 'Effort', 'Temperament']) expect(words).toContain(w);
    expect(new Set(words).size).toBe(words.length);
    expect(words).toEqual([...words].sort((a, b) => a.localeCompare(b)));
  });

  it('every entry fits: the word in the list, the text in the panel (small font)', () => {
    for (const e of GLOSSARY) {
      // the list column leaves 68 px for a word, in the normal font
      expect(measure(e.word, MAIN), e.word).toBeLessThanOrEqual(68);
      for (const ch of e.word) expect(hasGlyph(ch, MAIN), `${e.word}: "${ch}"`).toBe(true);
      // the panel: 136 px wide, 7 px a line from y 36 to the bottom of the box at 146
      expect(wrap(e.text, 136, TINY).length, e.word).toBeLessThanOrEqual(15);
      for (const ch of e.text.toUpperCase()) expect(ch === ' ' || hasGlyph(ch, TINY), `${e.word}: "${ch}"`).toBe(true);
    }
  });
});

describe('move text', () => {
  it('says stat changes in words: "Raises Speed by one stage"', () => {
    const stage = MOVE_LIST.filter((m) => (m.fx ?? []).some((f) => f.k === 'stage'));
    expect(stage.length).toBeGreaterThan(10);
    for (const m of stage) {
      const t = describeMove(m);
      expect(t, m.id).toMatch(/(Raises|Lowers) (the foe's )?[A-Z][\w. ,]* by (one|two|three|four|five|six) stages?/);
      expect(t, m.id).not.toMatch(/[+-]\d (ATK|DEF|SPA|SPD|SPE)\b/);
    }
    // two changes that go together are said once
    const both = MOVE_LIST.find((m) => (m.fx ?? []).filter((f) => f.k === 'stage' && f.who === 'self' && f.n === 1).length === 2);
    if (both) expect(describeMove(both)).toMatch(/ and .* by one stage/);
    expect(MOVES).toBeTruthy();
  });

  it('fits the battle screen: two lines a page, at most two pages, even with "(Chandelich\'s move)" after it', () => {
    for (const m of MOVE_LIST) expect(wrap(`${describeMove(m)} (Chandelich's move)`, 178, TINY).length, m.id).toBeLessThanOrEqual(4);
  });
});
