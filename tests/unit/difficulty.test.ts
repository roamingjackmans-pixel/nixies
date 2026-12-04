// The three difficulties (Cakewalk, Normy, Hardcore) and effort growth: who earns it, and what it is worth.
import { describe, expect, it } from 'vitest';
import { species } from '../../src/data/species';
import { TEMPERAMENTS } from '../../src/data/items';
import { hasGlyph } from '../../src/engine/font';
import { EASIER } from '../../src/game/ai';
import type { BattleState } from '../../src/game/battle';
import { beatenFoes, makeNixie, maxHp, relevel, shareEffort, statOf, xpFor } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import { G, cleanMemorial, memorialOf, migrate, newSave } from '../../src/game/state';
import type { Nixie } from '../../src/game/types';
import { movesAt } from '../../src/data/species';
import { DIFFS, RULE_TEXT, diffOf, levelCap } from '../../src/world/rules';
import { CAKE, cakewalk, lowerLevel, trainer } from '../../src/world/trainers';

const rng = new Rng(7);
const neutral = TEMPERAMENTS.findIndex((t) => t.up === t.down);

describe('difficulty', () => {
  it('is one of three, easiest first, each said in letters the font has', () => {
    expect(DIFFS.map((d) => RULE_TEXT[d].name)).toEqual(['Cakewalk', 'Normy', 'Hardcore']);
    for (const d of DIFFS) for (const ch of RULE_TEXT[d].name + RULE_TEXT[d].short + RULE_TEXT[d].text) expect(hasGlyph(ch), `"${ch}"`).toBe(true);
    expect(diffOf({ cap: false, hard: false, nuz: false })).toBe(1);
    expect(diffOf({ cap: false, hard: false, easy: true, nuz: false })).toBe(0);
    expect(diffOf({ cap: false, hard: true, nuz: false })).toBe(2);
  });

  it('Cakewalk: tamers a fifth lower and a notch sloppier, and the level cap follows them', () => {
    expect([1, 2, 3, 5, 10, 30, 50, 60].map(lowerLevel)).toEqual([1, 2, 2, 4, 8, 24, 40, 48]);
    G.save = newSave('Normy', 0, { cap: true, hard: false, nuz: false });
    const plain = trainer('tamer3');
    const normalCap = levelCap();
    G.save = newSave('Cake', 0, { cap: true, hard: false, easy: true, nuz: false });
    expect(cakewalk()).toBe(true);
    const soft = trainer('tamer3');
    expect(soft.team.map((s) => s.lv)).toEqual(plain.team.map((s) => lowerLevel(s.lv)));
    expect(soft.ai).toBe(EASIER[plain.ai]);
    // (a new save's cap is set by the first Master Tamer)
    expect(levelCap()).toBe(Math.max(...trainer('tamer1').team.map((s) => s.lv)));
    expect(levelCap()).toBeLessThan(normalCap!);
    // every level of computer player has a sloppier one, down to the wild Nixies' own
    expect(EASIER).toEqual({ ace: 'smart', smart: 'basic', basic: 'wild', wild: 'easy', easy: 'easy' });
    expect(CAKE.xp).toBe(5);
    // Hardcore wins over Cakewalk, should a save ever have both
    G.save = newSave('Both', 0, { cap: false, hard: true, easy: true, nuz: false });
    expect(cakewalk()).toBe(false);
    expect(trainer('tamer3').team[0]!.lv).toBeGreaterThan(plain.team[0]!.lv);
  });

  it('a wild Nixie met lower is as if it had been found at that level', () => {
    const n = makeNixie(species(10).id, 30, rng);
    relevel(n, lowerLevel(30));
    expect(n.lv).toBe(24);
    expect(n.xp).toBe(xpFor(24));
    expect(n.moves).toEqual(movesAt(species(10), 24));
    expect(n.hp).toBe(maxHp(n));
  });

  it('is kept in the save and in the Memorial; Normy and older saves have no such key', () => {
    const cake = newSave('Cake', 0, { cap: false, hard: false, easy: true, nuz: true });
    expect(migrate(JSON.parse(JSON.stringify(cake)))!.rules).toEqual({ cap: false, hard: false, easy: true, nuz: true });
    const both = JSON.parse(JSON.stringify(newSave('Both', 0, { cap: false, hard: true, easy: true, nuz: false })));
    expect(migrate(both)!.rules).toEqual({ cap: false, hard: true, nuz: false });
    expect(migrate(JSON.parse(JSON.stringify(newSave('Plain'))))!.rules).toEqual({ cap: false, hard: false, nuz: false });
    const m = memorialOf(cake, 'Route 1', 5);
    expect(m.easy).toBe(true);
    expect(cleanMemorial(JSON.parse(JSON.stringify(m)))!.easy).toBe(true);
    expect('easy' in memorialOf(newSave('Plain'), 'Home', 5)).toBe(false);
  });
});

describe('effort growth', () => {
  it('Defense and Sp. Def get the full worth of their effort, as every other stat does', () => {
    const n = makeNixie(species(10).id, 50, rng, { iv: 15, temp: neutral });
    const before = [1, 2, 3, 4].map((i) => statOf(n, i));
    n.ev = [0, 252, 252, 252, 252, 0];
    const gain = [1, 2, 3, 4].map((i, k) => statOf(n, i) - before[k]!);
    // 63 points of effort at level 50 are worth about 34 in every stat
    for (const g of gain) expect(Math.abs(g - (63 * 54) / 100)).toBeLessThanOrEqual(1);
  });

  it('every Nixie in the party but the dead earns the full effort of every foe beaten', () => {
    const foeKind = species(13);
    const [stat, pts] = foeKind.yield[0]!;
    const foe = (sp: number) => ({ sp, hp: 0 });
    const st = {
      result: 'win',
      sides: [
        { team: [], active: 0 },
        { team: [foe(13), foe(13), foe(16)], active: 2 },
      ],
      // the foe's first and second Nixie were knocked out; one of mine was knocked out too (that earns nobody effort)
      kos: [
        { s: 1, idx: 0, by: [{ i: 0, out: true }] },
        { s: 0, idx: 1, by: [] },
        { s: 1, idx: 1, by: [{ i: 0, out: true }] },
      ],
    } as unknown as BattleState;
    expect(beatenFoes(st, 0).map((b) => b.sp)).toEqual([13, 13]);
    const mk = (): Nixie => makeNixie(species(10).id, 20, rng);
    const out = mk();
    const benched = mk();
    const knocked = mk();
    knocked.hp = 0;
    const dead = mk();
    dead.hp = 0;
    dead.dead = 'fell in a test';
    const capped = mk();
    capped.lv = 100;
    shareEffort([out, benched, knocked, dead, capped], st, 0);
    for (const n of [out, benched, knocked, capped]) expect(n.ev[stat]).toBe(2 * pts);
    expect(dead.ev[stat]).toBe(0);
    // a knocked-out Nixie's effort into HP does not stand it back up
    expect(knocked.hp).toBe(0);
    // a caught foe counts too
    const caught = { ...st, result: 'caught', kos: [] } as unknown as BattleState;
    expect(beatenFoes(caught, 0).map((b) => b.sp)).toEqual([16]);
  });
});
