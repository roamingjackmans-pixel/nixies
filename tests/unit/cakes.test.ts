// The Level cap with endless cake (Rules.cakes): a Birthday Cake that never runs out, only with the Level cap, and
// one no shop buys (src/game/state.ts endless; the shops leave it out: scenes/town.ts).
import { describe, expect, it } from 'vitest';
import { G, endless, give, have, migrate, newSave, take } from '../../src/game/state';

describe('the endless Birthday Cake', () => {
  it('never runs out, and nothing else does that', () => {
    G.save = newSave('Ann', 0, { cap: true, hard: false, nuz: false, cakes: true });
    expect(endless('birthdaycake')).toBe(true);
    expect(have('birthdaycake')).toBe(999);
    for (let i = 0; i < 5; i++) expect(take('birthdaycake')).toBe(true);
    give('birthdaycake', 3);
    expect(have('birthdaycake')).toBe(999);
    expect(G.save.bag.birthdaycake).toBeUndefined();
    expect(endless('brunch')).toBe(false);
    expect(have('brunch')).toBe(0);
  });

  it('is only there with the Level cap, and a plain game counts its cakes', () => {
    G.save = newSave('Bob', 0, { cap: false, hard: false, nuz: false, cakes: true });
    expect(endless('birthdaycake')).toBe(false);
    G.save = newSave('Cy', 0, { cap: true, hard: false, nuz: false });
    give('birthdaycake', 2);
    expect(have('birthdaycake')).toBe(2);
    expect(take('birthdaycake')).toBe(true);
    expect(have('birthdaycake')).toBe(1);
  });

  it('a save keeps it, and loses it without the Level cap', () => {
    const on = migrate(JSON.parse(JSON.stringify(newSave('Di', 0, { cap: true, hard: false, nuz: false, cakes: true }))));
    expect(on!.rules.cakes).toBe(true);
    const off = migrate(JSON.parse(JSON.stringify(newSave('Ed', 0, { cap: false, hard: false, nuz: false, cakes: true }))));
    expect(off!.rules.cakes).toBeUndefined();
  });
});
