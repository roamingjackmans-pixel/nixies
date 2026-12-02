// Looking at things: every TV, bookshelf, plant (and so on) in the world has its own line, says the same one every
// time, and the lines are in letters the pixel font has and fit in at most two message boxes.
import { describe, expect, it } from 'vitest';
import { FLAVOR, type FlavorKind } from '../../src/data/flavor';
import { hasGlyph, wrap } from '../../src/engine/font';
import { FLAVOR_TILE, flavorAt, flavorThings } from '../../src/world/flavor';

describe('things to look at', () => {
  const things = flavorThings();
  const kinds = Object.keys(FLAVOR) as FlavorKind[];

  it('every kind has at least as many lines as there are of it in the world', () => {
    for (const k of kinds) {
      const n = things.filter((t) => t.kind === k).length;
      expect(FLAVOR[k].length, `${k}: ${n} in the world, ${FLAVOR[k].length} lines`).toBeGreaterThanOrEqual(n);
    }
    // the world does have them (a renamed tile would quietly leave every one silent)
    expect(things.filter((t) => t.kind === 'tv').length).toBeGreaterThan(5);
    expect(things.filter((t) => t.kind === 'shelf').length).toBeGreaterThan(20);
  });

  it('no two things of a kind say the same, and no line is in a list twice', () => {
    for (const k of kinds) {
      const said = things.filter((t) => t.kind === k).map((t) => t.line);
      expect(new Set(said).size, k).toBe(said.length);
      expect(new Set(FLAVOR[k]).size, `${k} has a line twice`).toBe(FLAVOR[k].length);
    }
  });

  it('each thing says the same line every time, from any of its tiles', () => {
    for (const th of things) {
      const lines = th.tiles.map(([x, y]) => flavorAt(th.map, x, y, FLAVOR_TILE[th.kind]));
      for (const l of lines) expect(l).toBe(th.line);
      expect(flavorAt(th.map, th.tiles[0]![0], th.tiles[0]![1], FLAVOR_TILE[th.kind])).toBe(th.line);
    }
    // a two-tile bookshelf is one bookshelf
    expect(things.some((t) => t.kind === 'shelf' && t.tiles.length === 2)).toBe(true);
  });

  it('uses only letters the pixel font has, and fits in at most two message boxes', () => {
    for (const k of kinds)
      for (const line of FLAVOR[k]) {
        for (const ch of line) expect(hasGlyph(ch), `${k}: "${ch}" in "${line}"`).toBe(true);
        // the message box: 216 px wide, two lines a box
        expect(wrap(line, 216).length, `${k}: "${line}"`).toBeLessThanOrEqual(4);
      }
  });
});
