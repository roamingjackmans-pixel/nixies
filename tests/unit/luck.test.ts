// Luck in battle (1.1.0): a move can miss, every hit rolls its damage, and one hit in twenty is a critical hit.
import { describe, expect, it } from 'vitest';
import { MOVES, MOVE_LIST, describe as describeMove } from '../../src/data/moves';
import { chooseAction } from '../../src/game/ai';
import { CRIT_BASE, accMult, act, aimed, createBattle, critChance, hitChance, planAttack, resolveTurn, simulate, type BattleState, type BattlerInit, type Ev } from '../../src/game/battle';
import type { Fx, Move } from '../../src/game/types';

// moves for these tests only
const T = (id: string, x: Partial<Move>): string => {
  MOVES[id] = { id, name: id, style: 'any', cat: 'phys', pow: 100, tier: 1, ...x };
  return id;
};
T('lk_plain', { crit: 0 });
T('lk_luck', {});
T('lk_sure', { crit: 100 });
T('lk_70', { acc: 70, crit: 0, fx: [{ k: 'stage', who: 'self', stat: 'atk', n: 1 }, { k: 'stage', who: 'foe', stat: 'def', n: -1 }] });
T('lk_never', { sure: true, acc: 50, crit: 0 });
T('lk_five', { pow: 100, hits: 5, crit: 0, acc: 60 });
T('lk_sand', { cat: 'util', pow: undefined, fx: [{ k: 'acc', who: 'foe', n: -1 }, { k: 'stage', who: 'self', stat: 'spe', n: 1 }] });
T('lk_self', { cat: 'util', pow: undefined, fx: [{ k: 'heal', pct: 10 }, { k: 'acc', who: 'self', n: 1 }] });
T('lk_charge', { cat: 'util', pow: undefined, fx: [{ k: 'add', who: 'self', c: 'charge', n: 100 }] });

function dummy(over: Partial<BattlerInit> = {}): BattlerInit {
  return { uid: 'u' + Math.random().toString(36), sp: 1, name: 'Test', lv: 50, style: 'slugger', maxHp: 100000, hp: 100000, atk: 100, def: 50, spa: 100, spd: 50, spe: 50, con: 9, moves: ['bonk', 'bonk', 'bonk', 'bonk', 'bonk'], ...over };
}
/** A (side 0) knows only `move`; B (side 1) just stands there */
function duel(move: string, seed: number, a: Partial<BattlerInit> = {}, b: Partial<BattlerInit> = {}): BattleState {
  return createBattle('trainer', seed, { name: 'A', team: [dummy({ moves: [move, move, move, move, move], ...a })] }, { name: 'B', team: [dummy({ style: 'nurturer', ...b })] }).state;
}
function turn(st: BattleState): Ev[] {
  st.sides[0].choice = { t: 'cards', idx: [0] };
  st.sides[1].choice = { t: 'pass' };
  return resolveTurn(st);
}
const hits = (ev: Ev[]): Extract<Ev, { e: 'hit' }>[] => ev.filter((e): e is Extract<Ev, { e: 'hit' }> => e.e === 'hit');

describe('damage rolls', () => {
  it('the owner\'s example: 100 damage into 50 defense does 40 to 55, every value in between, nothing outside', () => {
    const seen = new Set<number>();
    for (let seed = 1; seed <= 400; seed++) for (const h of hits(turn(duel('lk_plain', seed)))) seen.add(h.dmg);
    expect([...seen].sort((x, y) => x - y)).toEqual(Array.from({ length: 16 }, (_v, i) => 40 + i));
  });
  it('each hit of a flurry rolls for itself', () => {
    let differ = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const st = duel('lk_five', seed);
      st.sides[0].team[0]!.acc = 6;
      const h = hits(turn(st)).map((e) => e.dmg);
      if (h.length === 5 && new Set(h).size > 1) differ++;
    }
    expect(differ).toBeGreaterThan(30);
  });
  it('what the card shows is the even roll, with the lowest and the highest beside it', () => {
    const p = planAttack(duel('lk_plain', 1), 0, MOVES.lk_plain!);
    expect([p.total, p.lo, p.hi]).toEqual([50, 40, 55]);
  });
  it('a hit still does at least 20% of itself', () => {
    for (let seed = 1; seed <= 60; seed++) for (const h of hits(turn(duel('lk_plain', seed, {}, { def: 5000 })))) {
      expect(h.dmg).toBeGreaterThanOrEqual(18);
      expect(h.dmg).toBeLessThanOrEqual(21);
      expect(h.floor).toBe(true);
    }
  });
});

describe('critical hits', () => {
  it('one hit in twenty, for half as much again after defense', () => {
    let n = 0;
    let crits = 0;
    for (let seed = 1; seed <= 3000; seed++) for (const h of hits(turn(duel('lk_luck', seed)))) {
      n++;
      if (h.crit) {
        crits++;
        // 40..55 after defense, then x1.5
        expect(h.dmg).toBeGreaterThanOrEqual(60);
        expect(h.dmg).toBeLessThanOrEqual(82);
      } else expect(h.dmg).toBeLessThanOrEqual(55);
    }
    expect(n).toBe(3000);
    expect(crits / n).toBeGreaterThan(0.035);
    expect(crits / n).toBeLessThan(0.065);
  });
  it('moves can change the chance: always, never, and Focus adds to it', () => {
    for (let seed = 1; seed <= 30; seed++) {
      expect(hits(turn(duel('lk_sure', seed))).every((h) => h.crit)).toBe(true);
      expect(hits(turn(duel('lk_plain', seed))).some((h) => h.crit)).toBe(false);
    }
    const st = duel('lk_luck', 1);
    expect(critChance(st, 0, MOVES.lk_luck!)).toBe(CRIT_BASE);
    act(st.sides[0]).c.focus = 3;
    expect(critChance(st, 0, MOVES.lk_luck!)).toBe(35);
    act(st.sides[0]).c.focus = 99;
    expect(critChance(st, 0, MOVES.lk_luck!)).toBe(100);
  });
  it('a Braced Nixie takes none, for as many turns as it says', () => {
    const st = duel('lk_sure', 4);
    act(st.sides[1]).c.braced = 2;
    expect(critChance(st, 0, MOVES.lk_sure!)).toBe(0);
    expect(hits(turn(st)).some((h) => h.crit)).toBe(false);
    expect(hits(turn(st)).some((h) => h.crit)).toBe(false);
    expect(hits(turn(st)).every((h) => h.crit)).toBe(true);
  });
});

describe('accuracy', () => {
  it('a 70% move lands about seven times in ten, and one roll decides the whole move', () => {
    let landed = 0;
    const N = 2000;
    for (let seed = 1; seed <= N; seed++) {
      const ev = turn(duel('lk_70', seed));
      const miss = ev.some((e) => e.e === 'miss');
      expect(miss).toBe(hits(ev).length === 0);
      if (!miss) landed++;
    }
    expect(landed / N).toBeGreaterThan(0.66);
    expect(landed / N).toBeLessThan(0.74);
    // five hits at 60%: all five or none
    for (let seed = 1; seed <= 200; seed++) expect([0, 5]).toContain(hits(turn(duel('lk_five', seed))).length);
  });
  it('a miss does nothing at all, and keeps what was saved up for it', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const st = duel('lk_70', seed);
      act(st.sides[0]).c.charge = 100;
      const ev = turn(st);
      if (!ev.some((e) => e.e === 'miss')) {
        expect(act(st.sides[0]).c.charge).toBeUndefined();
        expect(act(st.sides[0]).stage.atk).toBe(1);
        expect(act(st.sides[1]).stage.def).toBe(-1);
        continue;
      }
      expect(act(st.sides[1]).hp).toBe(100000);
      expect(act(st.sides[0]).c.charge).toBe(100);
      expect(act(st.sides[0]).stage.atk).toBe(0);
      expect(act(st.sides[1]).stage.def).toBe(0);
    }
  });
  it('accuracy is the attacker\'s own: stages change how often its moves land, and nothing makes a Nixie hard to hit', () => {
    const st = duel('lk_plain', 1);
    expect(hitChance(st, 0, MOVES.lk_plain!)).toBe(100);
    act(st.sides[0]).acc = -1;
    expect(hitChance(st, 0, MOVES.lk_plain!)).toBe(86);
    act(st.sides[0]).acc = -6;
    expect(hitChance(st, 0, MOVES.lk_plain!)).toBe(50);
    act(st.sides[0]).acc = 2;
    expect(hitChance(st, 0, MOVES.lk_70!)).toBe(93);
    expect(accMult(0)).toBe(1);
    // the target has no say in it: whatever its own accuracy, the chance is the same
    act(st.sides[1]).acc = 6;
    expect(hitChance(st, 0, MOVES.lk_70!)).toBe(93);
    // and no move in the game raises a foe's accuracy or hands out anything like evasion
    for (const m of MOVE_LIST) for (const f of [...(m.fx ?? []), ...(m.onHit ?? [])] as Fx[]) if (f.k === 'acc' && f.who === 'foe') expect(f.n, m.id).toBeLessThan(0);
  });
  it('a move that never misses lands with its user\'s accuracy on the floor', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const st = duel('lk_never', seed);
      act(st.sides[0]).acc = -6;
      expect(hits(turn(st)).length).toBe(1);
    }
  });
  it('a utility move aimed at the foe can miss: the foe is spared, its user still gets its own part', () => {
    let missed = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const st = duel('lk_sand', seed);
      act(st.sides[0]).acc = -6;
      const ev = turn(st);
      expect(act(st.sides[0]).stage.spe).toBe(1);
      if (ev.some((e) => e.e === 'miss')) {
        missed++;
        expect(act(st.sides[1]).acc).toBe(0);
      } else expect(act(st.sides[1]).acc).toBe(-1);
    }
    expect(missed).toBeGreaterThan(110);
    expect(missed).toBeLessThan(190);
  });
  it('a move with nobody to aim at cannot miss', () => {
    expect(aimed(MOVES.lk_self!)).toBe(false);
    expect(aimed(MOVES.lk_sand!)).toBe(true);
    for (let seed = 1; seed <= 100; seed++) {
      const st = duel('lk_self', seed);
      act(st.sides[0]).acc = -6;
      expect(turn(st).some((e) => e.e === 'miss')).toBe(false);
      expect(act(st.sides[0]).acc).toBe(-5);
    }
  });
  it('lowered accuracy is a trouble like any other: it leaves with the Nixie, and Shake It Off clears it', () => {
    const { state } = createBattle('trainer', 3, { name: 'A', team: [dummy({ moves: ['shakeitoff', 'shakeitoff', 'shakeitoff', 'shakeitoff', 'shakeitoff'] }), dummy({ moves: ['shakeitoff', 'shakeitoff', 'shakeitoff', 'shakeitoff', 'shakeitoff'] })] }, { name: 'B', team: [dummy()] });
    act(state.sides[0]).acc = -3;
    turn(state);
    expect(act(state.sides[0]).acc).toBe(0);
    act(state.sides[0]).acc = -3;
    state.sides[0].choice = { t: 'swap', to: 1 };
    state.sides[1].choice = { t: 'pass' };
    resolveTurn(state);
    expect(state.sides[0].team[0]!.acc).toBe(0);
  });
});

describe('luck and the rest of the game', () => {
  it('comes from the battle\'s seed: the same seed plays the same turn, another seed another', () => {
    const play = (seed: number): string => JSON.stringify([turn(duel('lk_70', seed)), turn(duel('lk_luck', seed))].map((ev) => ev.map((e) => ({ ...e, v: undefined }))));
    expect(play(11)).toBe(play(11));
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map(play)).size).toBeGreaterThan(1);
  });
  it('the computer thinks without rolling: the dice it will get are not spent, or peeked at', () => {
    const st = duel('lk_70', 9);
    const before = st.rng;
    const after = simulate(st, 0, { t: 'cards', idx: [0] });
    expect(st.rng).toBe(before);
    expect(after.rng).toBe(before);
    // it sees the average: 50 x 0.975 (the roll) x 0.7 (the chance), no crit on this move
    expect(100000 - act(after.sides[1]).hp).toBe(Math.round(Math.floor(97.5 - 50) * 0.7));
    chooseAction(st, 0, 'ace');
    expect(st.rng).toBe(before);
  });
  it('the rules text says how often a move lands and crits when that is not the usual', () => {
    expect(describeMove(MOVES.lk_70!)).toContain('Lands 70% of the time');
    expect(describeMove(MOVES.lk_never!)).toContain('Never misses');
    expect(describeMove(MOVES.lk_sure!)).toContain('Critical hit 100% of the time');
    expect(describeMove(MOVES.lk_plain!)).toContain('Never a critical hit');
    expect(describeMove(MOVES.lk_luck!)).not.toMatch(/Lands|Critical/);
    expect(describeMove(MOVES.lk_sand!)).toContain("Lowers the foe's Accuracy by one stage");
    expect(describeMove(MOVES.lk_self!)).toContain('Raises Accuracy by one stage');
  });
});

describe('thinking ahead about moves that can miss (2026-12-06)', () => {
  it('Hay Fever (Poison 8, lands half the time) counts as about Poison 4 to the AI, under Cough (Poison 5, always)', () => {
    const poisonAfter = (move: string): number => {
      const st = duel(move, 3);
      const after = simulate(st, 0, { t: 'cards', idx: [0] });
      return act(after.sides[1]).c.poison ?? 0;
    };
    expect(MOVES.hayfever!.acc).toBe(50);
    expect(poisonAfter('hayfever')).toBe(4);
    expect(poisonAfter('cough')).toBe(5);
  });
  it('Sneeze lands nine times in ten', () => {
    expect(MOVES.sneeze!.acc).toBe(90);
    expect(describeMove(MOVES.sneeze!)).toContain('90%');
  });
});
