// The Play Pen holds 500 (2026-12-06); when it and the party are full, no wild Nixie can be befriended.
import { beforeEach, describe, expect, it } from 'vitest';
import { hasGlyph } from '../../src/engine/font';
import { makeNixie } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import { G, PARTY_MAX, PEN_MAX, newSave, penFull } from '../../src/game/state';
import { getMap } from '../../src/world/maps';
import { PEN_FULL_TEXT } from '../../src/world/rules';

describe('the Play Pen', () => {
  const rng = new Rng(3);
  const fill = (party: number, pen: number): void => {
    G.save.party = Array.from({ length: party }, () => makeNixie(1, 10, rng));
    G.save.pen = Array.from({ length: pen }, () => makeNixie(4, 10, rng));
  };
  beforeEach(() => {
    G.save = newSave('Pen');
  });

  it('holds 500', () => {
    expect(PEN_MAX).toBe(500);
  });

  it('is full only when the party is full and 500 wait in the pen', () => {
    fill(PARTY_MAX, PEN_MAX - 1);
    expect(penFull()).toBe(false);
    fill(PARTY_MAX - 1, PEN_MAX);
    expect(penFull()).toBe(false);
    fill(PARTY_MAX, PEN_MAX);
    expect(penFull()).toBe(true);
  });

  it('in a Soullocke newcomers wait in the pen, so a full pen is full however many are in the party', () => {
    G.save.soul = { partner: { name: 'Bo', id: '1' } } as unknown as typeof G.save.soul;
    fill(1, PEN_MAX);
    expect(penFull()).toBe(true);
  });

  it('says why in letters the pixel font has', () => {
    for (const ch of PEN_FULL_TEXT) expect(hasGlyph(ch), ch).toBe(true);
  });

  it('has a Pen Pal in Dr. Fennimore\'s lab too, from the very start (2026-12-12): no stamps, no flags', () => {
    const pal = getMap('lab').npcs.find((p) => p.script === 'pen');
    expect(pal).toBeTruthy();
    expect(pal!.hideIf ?? '').toBe('');
    expect(pal!.showIf ?? '').toBe('');
  });
});
