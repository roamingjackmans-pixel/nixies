// Info > Stats: the save slot's fun numbers, counted from battle events (BattleRecorder), never in FlashGames runs,
// and laid out so every label and number fits.
import { beforeEach, describe, expect, it } from 'vitest';
import { MOVE_LIST } from '../../src/data/moves';
import { TINY, hasGlyph, measure } from '../../src/engine/font';
import type { Ev } from '../../src/game/battle';
import { BattleRecorder, STAT_COLUMNS, favouriteMove, grouped, statValue } from '../../src/game/records';
import { G, newSave } from '../../src/game/state';

beforeEach(() => {
  G.save = newSave('Tester');
  G.flash = false;
});

const plain = MOVE_LIST.find((m) => m.cat !== 'util' && !m.quick)!.id;
const quick = MOVE_LIST.find((m) => m.quick)!.id;

/** one battle as events: the player is side 0 */
function battle(): Ev[] {
  return [
    { e: 'turn', n: 1 },
    { e: 'use', s: 0, move: plain, owner: 0 },
    { e: 'hit', s: 1, dmg: 30, block: 0, i: 0, n: 3, soft: false, floor: false, spec: false },
    { e: 'hit', s: 1, dmg: 45, block: 0, i: 1, n: 3, soft: true, floor: false, spec: false },
    { e: 'thorn', s: 0, dmg: 4 },
    { e: 'hit', s: 1, dmg: 45, block: 0, i: 2, n: 3, soft: true, floor: false, spec: false },
    { e: 'use', s: 1, move: plain, owner: 0 },
    { e: 'dodge', s: 0 },
    { e: 'hit', s: 0, dmg: 70, block: 0, i: 0, n: 1, soft: false, floor: false, spec: false },
    { e: 'hp', s: 1, idx: 0, d: -6, why: 'poison' },
    { e: 'turn', n: 2 },
    { e: 'use', s: 0, move: quick, owner: 1 },
    { e: 'use', s: 0, move: plain, owner: 0 },
    { e: 'hit', s: 1, dmg: 200, block: 0, i: 0, n: 1, soft: false, floor: false, spec: false },
    { e: 'thorn', s: 1, dmg: 9 },
    { e: 'hp', s: 0, idx: 0, d: 12, why: 'heal' },
    { e: 'hp', s: 0, idx: 0, d: -5, why: 'cost' },
    { e: 'faint', s: 1, idx: 0 },
    { e: 'swap', s: 0, to: 1, from: 0, forced: false },
    { e: 'swap', s: 0, to: 0, from: 1, forced: true },
    { e: 'faint', s: 0, idx: 1 },
    { e: 'item', s: 0, item: 'snack', idx: 0 },
    { e: 'catch', shakes: 1, ok: false, item: 'snack' },
    { e: 'run', ok: true },
    { e: 'end', result: 'ran' },
  ];
}

describe('the save slot stats', () => {
  it('counts a battle: damage both ways, the biggest hit and move, knockouts, swaps and the rest', () => {
    const rec = new BattleRecorder(0);
    for (const e of battle()) rec.event(e);
    rec.flush();
    const s = G.save.stats;
    expect(s.dmgDealt).toBe(30 + 45 + 45 + 200);
    expect(s.dmgTaken).toBe(70);
    expect(s.bestHit).toBe(200);
    expect(s.worstHit).toBe(70);
    // the first move: three hits, 120 together
    expect(s.bestMove).toBe(200);
    expect(s.mostHits).toBe(3);
    expect(s.moves).toBe(3);
    expect(s.quick).toBe(1);
    expect(s.kos).toBe(1);
    expect(s.fainted).toBe(1);
    expect(s.swaps).toBe(1);
    expect(s.dodged).toBe(1);
    expect(s.poisonDealt).toBe(6);
    // Thorns: side 1 was hurt by yours (9); side 0 was hurt by theirs (4, not counted as dealt)
    expect(s.thornsDealt).toBe(9);
    expect(s.healed).toBe(12);
    expect(s.itemsUsed).toBe(1);
    expect(s.snacks).toBe(1);
    expect(s.ran).toBe(1);
    expect(favouriteMove()).toEqual({ id: plain, n: 2 });
  });

  it('keeps the best across battles, and adds the rest up', () => {
    for (let k = 0; k < 2; k++) {
      const rec = new BattleRecorder(0);
      for (const e of battle()) rec.event(e);
      rec.flush();
    }
    expect(G.save.stats.bestHit).toBe(200);
    expect(G.save.stats.dmgDealt).toBe(2 * 320);
    expect(statValue('steps')).toBe(G.save.steps);
  });

  it('counts for the side you play in a friend battle, and nothing in FlashGames runs', () => {
    const rec = new BattleRecorder(1);
    rec.event({ e: 'hit', s: 0, dmg: 99, block: 0, i: 0, n: 1, soft: false, floor: false, spec: false });
    expect(G.save.stats.dmgDealt).toBe(99);
    G.flash = true;
    const before = JSON.stringify(G.save.stats);
    const flash = new BattleRecorder(0);
    for (const e of battle()) flash.event(e);
    flash.flush();
    expect(JSON.stringify(G.save.stats)).toBe(before);
  });

  it('fits: every label next to a seven-digit number, the tabs, and the favourite move line', async () => {
    for (const col of STAT_COLUMNS) {
      expect(col.length).toBeLessThanOrEqual(15);
      for (const [label] of col) {
        expect(measure(label, TINY) + 4 + measure(grouped(1234567), TINY), label).toBeLessThanOrEqual(106);
        for (const ch of label) expect(ch === ' ' || hasGlyph(ch, TINY), `"${ch}" in ${label}`).toBe(true);
      }
    }
    expect(grouped(1234567)).toBe('1,234,567');
    const { TABS } = await import('../../src/scenes/menus');
    for (const t of TABS) expect(measure(t, TINY), t).toBeLessThanOrEqual(240 / TABS.length - 4);
    const longest = Math.max(...MOVE_LIST.map((m) => measure(`FAVOURITE MOVE: ${m.name.toUpperCase()} (9,999 TIMES)`, TINY)));
    expect(longest).toBeLessThanOrEqual(220);
  });
});
