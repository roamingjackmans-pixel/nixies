import { describe, expect, it } from 'vitest';
import { MOVES } from '../../src/data/moves';
import { SPECIES, sid } from '../../src/data/species';
import { autoBattle } from '../../src/game/autoplay';
import { act, createBattle, legal, planAttack, replace, resolveTurn, type BattlerInit } from '../../src/game/battle';
import { makeNixie, toBattler, xpShares } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import type { Move } from '../../src/game/types';

function dummy(over: Partial<BattlerInit> = {}): BattlerInit {
  return { uid: Math.random().toString(36), sp: 1, name: 'Test', lv: 50, style: 'slugger', maxHp: 500, hp: 500, atk: 100, def: 50, spa: 100, spd: 50, spe: 50, con: 1, moves: ['bonk', 'bonk', 'bonk', 'bonk', 'bonk'], ...over };
}
function fight(a: Partial<BattlerInit>, b: Partial<BattlerInit>) {
  // different styles so no resonance bonus gets in the way of the arithmetic
  return createBattle('trainer', 1, { name: 'A', team: [dummy(a)] }, { name: 'B', team: [dummy({ style: 'nurturer', ...b })] }).state;
}
const hit = (pow: number, hits = 1): Move => ({ id: 'x', name: 'X', style: 'any', cat: 'phys', pow, hits, tier: 1 });

describe('defense is a flat reduction, never more than 80%', () => {
  it('80 Defense: a hit of 40 does 8, a hit of 120 does 40', () => {
    expect(planAttack(fight({ atk: 40 }, { def: 80 }), 0, hit(100)).dmg).toEqual([8]);
    expect(planAttack(fight({ atk: 120 }, { def: 80 }), 0, hit(100)).dmg).toEqual([40]);
  });
});

describe('Constitution: how many hits per attack get full defense', () => {
  it('60 Defense, 3 Constitution: three hits of 50 do 10 each (30)', () => {
    const p = planAttack(fight({ atk: 50 }, { def: 60, con: 3 }), 0, hit(100, 3));
    expect(p.dmg).toEqual([10, 10, 10]);
    expect(p.total).toBe(30);
  });
  it('60 Defense, 1 Constitution: 10, then defense drops to 24 and the next two do 26 each (62)', () => {
    const p = planAttack(fight({ atk: 50 }, { def: 60, con: 1 }), 0, hit(100, 3));
    expect(p.dmg).toEqual([10, 26, 26]);
    expect(p.total).toBe(62);
    expect(p.soft).toEqual([false, true, true]);
  });
  it('Sp. Def works the same way against special moves', () => {
    const p = planAttack(fight({ spa: 50 }, { spd: 60, con: 1 }), 0, { ...hit(100, 3), cat: 'spec' });
    expect(p.dmg).toEqual([10, 26, 26]);
  });
});

describe('the deck', () => {
  const team = (): BattlerInit[] => [1, 4, 7, 10].map((sp) => toBattler(makeNixie(sp, 20, new Rng(sp))));
  it('four Nixies make a 20-move deck and you draw 4 a turn; every move is seen once per pass', () => {
    const { state } = createBattle('trainer', 5, { name: 'A', team: team() }, { name: 'B', team: team() });
    const side = state.sides[0];
    expect(side.hand.length).toBe(4);
    expect(side.deck.length).toBe(16);
    const seen: string[] = [];
    for (let t = 0; t < 5; t++) {
      for (const c of side.hand) seen.push(`${c.m}:${c.o}`);
      state.sides[0].choice = { t: 'pass' };
      state.sides[1].choice = { t: 'pass' };
      resolveTurn(state);
    }
    expect(new Set(seen).size).toBe(20);
    // the sixth hand comes from a reshuffle
    expect(side.hand.length).toBe(4);
    expect(side.deck.length + side.hand.length + side.discard.length).toBe(20);
  });
  it('a knocked-out Nixie\'s moves stay in the deck', () => {
    const a = team();
    a[0]!.hp = 1;
    const { state } = createBattle('trainer', 9, { name: 'A', team: a }, { name: 'B', team: [dummy({ atk: 999, spe: 999 })] });
    state.sides[0].choice = { t: 'pass' };
    state.sides[1].choice = { t: 'cards', idx: [0] };
    resolveTurn(state);
    expect(state.phase).toBe('replace');
    expect(legal(state, 0, { t: 'swap', to: 1 })).toBe(true);
    replace(state, 0, 1);
    const side = state.sides[0];
    expect(side.deck.length + side.hand.length + side.discard.length).toBe(20);
    expect(act(side).name).not.toBe(a[0]!.name);
  });
  it('boosts belong to the Nixie that is out and are gone when it leaves', () => {
    const { state } = createBattle('trainer', 3, { name: 'A', team: [dummy({ moves: ['flex', 'flex', 'flex', 'flex', 'flex'] }), dummy({ moves: ['flex', 'flex', 'flex', 'flex', 'flex'] })] }, { name: 'B', team: [dummy()] });
    state.sides[0].choice = { t: 'cards', idx: [0] };
    state.sides[1].choice = { t: 'pass' };
    resolveTurn(state);
    expect(act(state.sides[0]).stage.atk).toBe(2);
    state.sides[0].choice = { t: 'swap', to: 1 };
    state.sides[1].choice = { t: 'pass' };
    resolveTurn(state);
    expect(act(state.sides[0]).stage.atk).toBe(0);
    expect(state.sides[0].team[0]!.stage.atk).toBe(0);
  });
});

describe('special rules', () => {
  it('Thorns hurt the attacker on every hit: the first in full, the rest of the attack by half', () => {
    const { state } = createBattle('trainer', 2, { name: 'A', team: [dummy({ moves: ['pitterpat', 'pitterpat', 'pitterpat', 'pitterpat', 'pitterpat'], spe: 99 })] }, { name: 'B', team: [dummy({ style: 'nurturer', moves: ['bristle', 'bristle', 'bristle', 'bristle', 'bristle'], def: 50 })] });
    state.sides[0].choice = { t: 'pass' };
    state.sides[1].choice = { t: 'cards', idx: [0] };
    resolveTurn(state);
    const thorns = act(state.sides[1]).c.thorns!;
    expect(thorns).toBe(30);
    const before = act(state.sides[0]).hp;
    state.sides[0].choice = { t: 'cards', idx: [0] };
    state.sides[1].choice = { t: 'pass' };
    resolveTurn(state);
    expect(before - act(state.sides[0]).hp).toBe(thorns + 2 * Math.round(thorns / 2));
  });
  it('Poison ignores defense and wears off one stack a turn', () => {
    const { state } = createBattle('trainer', 2, { name: 'A', team: [dummy({ moves: ['sneeze', 'sneeze', 'sneeze', 'sneeze', 'sneeze'] })] }, { name: 'B', team: [dummy({ style: 'nurturer', def: 9999, spd: 9999 })] });
    state.sides[0].choice = { t: 'cards', idx: [0] };
    state.sides[1].choice = { t: 'pass' };
    resolveTurn(state);
    const foe = act(state.sides[1]);
    // Sneeze: 6 Poison, 2.5% of max HP each
    expect(foe.hp).toBe(500 - 75);
    expect(foe.c.poison).toBe(5);
  });
  it('Quick moves let you play another from the same hand', () => {
    const { state } = createBattle('trainer', 2, { name: 'A', team: [dummy({ moves: ['quickjab', 'quickjab', 'quickjab', 'bonk', 'bonk'] })] }, { name: 'B', team: [dummy({ style: 'nurturer' })] });
    const hand = state.sides[0].hand;
    const q = hand.findIndex((c) => MOVES[c.m]!.quick);
    const other = hand.findIndex((_c, i) => i !== q);
    expect(q).toBeGreaterThanOrEqual(0);
    expect(legal(state, 0, { t: 'cards', idx: [q, other] })).toBe(true);
    const notQuick = hand.findIndex((c) => !MOVES[c.m]!.quick);
    if (notQuick >= 0) expect(legal(state, 0, { t: 'cards', idx: [notQuick, q] })).toBe(false);
  });
});

describe('whole battles', () => {
  it('every Nixie can fight a full battle at several levels without the engine tripping', () => {
    const rng = new Rng(77);
    for (let i = 0; i < 60; i++) {
      const lv = [5, 18, 40, 70][i % 4]!;
      const mk = (): BattlerInit[] => [0, 1, 2, 3].map(() => toBattler(makeNixie(rng.int(SPECIES.length) + 1, lv, rng)));
      const r = autoBattle(mk(), mk(), i + 1, i % 2 ? 'ace' : 'basic', 150);
      expect(r.state.phase === 'over' || r.turns > 150, `battle ${i}`).toBe(true);
      for (const side of r.state.sides) for (const b of side.team) {
        expect(b.hp).toBeGreaterThanOrEqual(0);
        expect(b.hp).toBeLessThanOrEqual(b.maxHp);
        expect(Number.isFinite(b.hp)).toBe(true);
      }
    }
  });
  it('is deterministic: the same seed plays the same battle', () => {
    const mk = (): BattlerInit[] => [sid('Chipmunch'), sid('Dillow'), sid('Axolittle'), sid('Ocelattle')].map((sp, i) => ({ ...toBattler(makeNixie(sp, 30, new Rng(sp))), uid: `u${i}` }));
    const a = autoBattle(mk(), mk(), 42);
    const b = autoBattle(mk(), mk(), 42);
    expect(a.turns).toBe(b.turns);
    expect(JSON.stringify(a.state.sides.map((s) => s.team.map((t) => t.hp)))).toBe(JSON.stringify(b.state.sides.map((s) => s.team.map((t) => t.hp))));
  });
});

describe('the computer keeps its next move to itself', () => {
  it('a battle in the game shows no next move; a FlashGames-style one does; the computer plays the same either way', async () => {
    const { soloSession } = await import('../../src/game/session');
    const team = (): BattlerInit[] => [1, 4, 7, 10].map((sp) => toBattler(makeNixie(sp, 20, new Rng(sp))));
    const hidden = soloSession('trainer', 21, { name: 'A', team: team() }, { name: 'B', team: team(), ai: 'smart' });
    const told = soloSession('trainer', 21, { name: 'A', team: team() }, { name: 'B', team: team(), ai: 'smart' }, true);
    expect(hidden.intent()).toBeNull();
    const planned = told.intent();
    expect(planned).not.toBeNull();
    // the same opening move from both sides: hiding it changes nothing about what the computer does
    const mine = { t: 'cards' as const, idx: [0] };
    await hidden.submit(mine);
    await told.submit(mine);
    const hp = (s: typeof hidden): number[][] => s.state.sides.map((side) => side.team.map((b) => b.hp));
    expect(hp(hidden)).toEqual(hp(told));
    expect(hp(hidden).flat().some((h, i) => h !== hp(soloSession('trainer', 21, { name: 'A', team: team() }, { name: 'B', team: team(), ai: 'smart' })).flat()[i])).toBe(true);
    expect(hidden.intent()).toBeNull();
  });
});

describe('experience comes from every knockout, however the battle ends', () => {
  // my team: a fast hard hitter made of glass, and a second who has not been out yet. Theirs: one that falls to a
  // single hit, then one that flattens anything
  const mine = (): BattlerInit[] => [dummy({ uid: 'glass', atk: 400, spe: 300, maxHp: 60, hp: 60, def: 0, spd: 0 }), dummy({ uid: 'bench', atk: 10, spe: 10, maxHp: 60, hp: 60, def: 0, spd: 0 })];
  const theirs = (): BattlerInit[] => [dummy({ uid: 'weak', style: 'nurturer', maxHp: 1, hp: 1, spe: 1 }), dummy({ uid: 'brute', style: 'nurturer', atk: 900, spa: 900, maxHp: 5000, hp: 5000, spe: 1 })];

  it('a tamer\'s first Nixie knocked out, then the battle lost: both of mine earn from the first, the one out in full', () => {
    const r = autoBattle(mine(), theirs(), 7, 'basic');
    expect(r.state.result).toBe('lose');
    expect(r.state.kos?.filter((k) => k.s === 1)).toEqual([{ s: 1, idx: 0, by: [{ i: 0, out: true }, { i: 1, out: false }] }]);
    const shares = xpShares(r.state, 0);
    expect([...shares.keys()]).toEqual([0, 1]);
    expect(shares.get(0)!.map((f) => [f.foe.uid, f.out])).toEqual([['weak', true]]);
    expect(shares.get(1)!.map((f) => [f.foe.uid, f.out])).toEqual([['weak', false]]);
    // and nobody earns anything from the Nixie that was never knocked out
    expect([...shares.values()].flat().some((f) => f.foe.uid === 'brute')).toBe(false);
  });

  it('a Nixie that was already down when a foe fell earns nothing from that one', () => {
    const r = autoBattle([dummy({ uid: 'gone', atk: 1, spe: 1, maxHp: 1, hp: 1, def: 0, spd: 0 }), dummy({ uid: 'hero', atk: 900, spe: 900 })], [dummy({ uid: 'a', style: 'nurturer', spe: 300 }), dummy({ uid: 'b', style: 'nurturer', maxHp: 1, hp: 1 })], 3, 'basic');
    expect(r.state.result).toBe('win');
    const shares = xpShares(r.state, 0);
    expect([...shares.keys()]).toEqual([1]);
    expect(shares.get(1)!.map((f) => f.foe.uid).sort()).toEqual(['a', 'b']);
  });

  it('a state from before this was kept (no kos) earns nothing rather than breaking', () => {
    const r = autoBattle(mine(), theirs(), 7, 'basic');
    delete r.state.kos;
    expect(xpShares(r.state, 0).size).toBe(0);
  });
});

describe('Endure: nothing knocks it out for the rest of the turn (owner, 2026-12-11)', () => {
  /** our Nixie at 1 HP plays these cards; the foe plays its own, or passes */
  const turn = (mine: string[], foe: string[] = [], over: Partial<BattlerInit> = {}, foeOver: Partial<BattlerInit> = {}) => {
    const state = fight({ hp: 1, ...over }, foeOver);
    state.calm = true;
    state.sides[0].hand = mine.map((m) => ({ m, o: 0 }));
    state.sides[0].choice = { t: 'cards', idx: mine.map((_, i) => i) };
    state.sides[1].hand = foe.map((m) => ({ m, o: 0 }));
    state.sides[1].choice = foe.length ? { t: 'cards', idx: foe.map((_, i) => i) } : { t: 'pass' };
    resolveTurn(state);
    return state;
  };
  it('Not Today, then Rampage at 1 HP: the recoil leaves it on 1', () => {
    const st = turn(['nottoday', 'rampage']);
    expect(act(st.sides[0]).hp).toBe(1);
    expect(act(st.sides[1]).hp).toBeLessThan(500);
  });
  it('Thorns leave it on 1', () => {
    const state = fight({ hp: 1 }, {});
    state.calm = true;
    act(state.sides[1]).c.thorns = 80;
    state.sides[0].hand = [{ m: 'nottoday', o: 0 }, { m: 'bonk', o: 0 }];
    state.sides[0].choice = { t: 'cards', idx: [0, 1] };
    state.sides[1].choice = { t: 'pass' };
    resolveTurn(state);
    expect(act(state.sides[0]).hp).toBe(1);
  });
  it('poison leaves it on 1 that turn, and takes it the next', () => {
    const state = fight({ hp: 1 }, {});
    act(state.sides[0]).c.poison = 3;
    state.sides[0].hand = [{ m: 'nottoday', o: 0 }];
    state.sides[0].choice = { t: 'cards', idx: [0] };
    state.sides[1].choice = { t: 'pass' };
    resolveTurn(state);
    expect(act(state.sides[0]).hp).toBe(1);
    state.sides[0].choice = { t: 'pass' };
    state.sides[1].choice = { t: 'pass' };
    resolveTurn(state);
    expect(state.sides[0].team[0]!.hp).toBe(0);
  });
  it('a quicker foe that hits before Not Today is played still knocks it out', () => {
    const st = turn(['nottoday'], ['anklebiter'], { spe: 1 }, { spe: 999, atk: 300 });
    expect(st.sides[0].team[0]!.hp).toBe(0);
  });
});
