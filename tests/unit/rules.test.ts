// The challenge rules chosen at New game: Level cap, Hardcore and Nuzlocke (src/world/rules.ts, trainers.ts).
import { beforeEach, describe, expect, it } from 'vitest';
import { TINY, hasGlyph, measure, wrap } from '../../src/engine/font';
import { gainXp, heal, makeNixie, maxHp, xpFor } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import { G, migrate, newSave, NO_RULES } from '../../src/game/state';
import { RULE_TEXT, areaOf, layToRest, levelCap, markDead, recordArea, wildAreas, wildChance } from '../../src/world/rules';
import { baseTrainer, trainer } from '../../src/world/trainers';

const rng = new Rng(5);
const top = (id: string): number => Math.max(...trainer(id).team.map((t) => t.lv));

beforeEach(() => {
  G.save = newSave('Tester');
});

describe('saves', () => {
  it('a save from before the rules has none of them on, and an empty Nuzlocke log', () => {
    const old = JSON.parse(JSON.stringify(newSave('Old'))) as Record<string, unknown>;
    delete old.rules;
    delete old.areas;
    delete old.fallen;
    old.v = 1;
    const s = migrate(old)!;
    expect(s.rules).toEqual(NO_RULES);
    expect(s.areas).toEqual({});
    expect(s.fallen).toEqual([]);
  });

  it('a new game keeps the rules it was started with', () => {
    const s = newSave('New', 0, { cap: true, hard: false, nuz: true });
    expect(s.rules).toEqual({ cap: true, hard: false, nuz: true });
  });
});

describe('level cap', () => {
  it('is the next Master Tamer\'s strongest Nixie, the Champion\'s after eight stamps, and gone after that', () => {
    expect(levelCap()).toBeNull();
    G.save.rules.cap = true;
    expect(levelCap()).toBe(top('tamer1'));
    for (let n = 1; n <= 3; n++) G.save.flags[`stamp${n}`] = 1;
    expect(levelCap()).toBe(top('tamer4'));
    for (let n = 4; n <= 8; n++) G.save.flags[`stamp${n}`] = 1;
    expect(levelCap()).toBe(top('champion'));
    G.save.flags.champion = 1;
    expect(levelCap()).toBeNull();
  });

  it('stops experience at the cap: no level past it, and the rest is lost', () => {
    const n = makeNixie(1, 8, rng);
    const ups = gainXp(n, 100000, 10);
    expect(n.lv).toBe(10);
    expect(n.xp).toBe(xpFor(10));
    expect(ups.map((u) => u.lv)).toEqual([9, 10]);
    expect(gainXp(n, 5000, 10)).toEqual([]);
    expect(n.lv).toBe(10);
  });
});

describe('hardcore', () => {
  it('makes every tamer stronger and sharper, and leaves them alone when it is off', () => {
    const base = baseTrainer('tamer3');
    expect(trainer('tamer3')).toBe(base);
    G.save.rules.hard = true;
    const hard = trainer('tamer3');
    expect(hard.ai).toBe('ace');
    expect(hard.iv).toBeGreaterThanOrEqual(base.iv);
    expect(hard.ev).toBeGreaterThan(base.ev);
    hard.team.forEach((s, i) => expect(s.lv).toBeGreaterThan(base.team[i]!.lv));
    // and the level cap follows the harder team
    G.save.rules.cap = true;
    G.save.flags.stamp1 = 1;
    G.save.flags.stamp2 = 1;
    expect(levelCap()).toBe(Math.max(...hard.team.map((s) => s.lv)));
  });
});

describe('nuzlocke', () => {
  beforeEach(() => {
    G.save.rules.nuz = true;
  });

  it('a cave is one area, and the areas with wild Nixies fit the Nuzlocke tab', () => {
    expect(areaOf('seacave2')).toBe('seacave1');
    expect(areaOf('victoryroad2')).toBe('victoryroad1');
    const areas = wildAreas();
    expect(areas).toContain('route1');
    expect(areas).toContain('seacave1');
    expect(areas).not.toContain('seacave2');
    // rows of 8 px from y 28 inside a box ending at 148
    expect(28 + areas.length * 8).toBeLessThanOrEqual(148);
  });

  it('only the first Nixie met in an area counts, a kind you have does not, and legendaries are free', () => {
    expect(wildChance('route1', 10)).toBe('first');
    G.save.caught.push(10);
    expect(wildChance('route1', 10)).toBe('dupe');
    expect(wildChance('route1', 13)).toBe('first');
    recordArea('route1', 13, 'got away');
    expect(wildChance('route1', 16)).toBe('done');
    expect(wildChance('route1', 16, true)).toBe('free');
    // the other floor of a cave is the same area
    recordArea('seacave1', 20, 'befriended', 'abc123');
    expect(G.save.areas.seacave1).toEqual({ sp: 20, how: 'befriended', uid: 'abc123' });
    expect(wildChance('seacave2', 21)).toBe('done');
    G.save.rules.nuz = false;
    expect(wildChance('route1', 16)).toBe('free');
  });

  it('a Nixie that faints is dead: nothing heals it, and it is laid to rest with where it came from', () => {
    const a = makeNixie(1, 10, rng, { map: 'Route 2' });
    const b = makeNixie(4, 10, rng);
    G.save.party = [a, b];
    a.hp = 0;
    const died = markDead('fell to a wild Nibblit in Route 1');
    expect(died).toEqual([a]);
    expect(a.dead).toBe('fell to a wild Nibblit in Route 1');
    expect(b.dead).toBeUndefined();
    heal(a);
    expect(a.hp).toBe(0);
    heal(b);
    expect(b.hp).toBe(maxHp(b));
    const f = layToRest(a);
    expect(f).toMatchObject({ sp: 1, lv: 10, met: 'Route 2', died: 'fell to a wild Nibblit in Route 1', uid: a.uid });
    expect(G.save.fallen).toEqual([f]);
  });

  it('without Nuzlocke, fainting is just fainting', () => {
    G.save.rules.nuz = false;
    const a = makeNixie(1, 10, rng);
    G.save.party = [a];
    a.hp = 0;
    expect(markDead('x')).toEqual([]);
    heal(a);
    expect(a.hp).toBe(maxHp(a));
  });
});

describe('the words', () => {
  it('every rule is described in letters the fonts have, and fits the New game panel', () => {
    for (const r of Object.values(RULE_TEXT)) {
      for (const ch of r.name + r.text) expect(hasGlyph(ch), `"${ch}"`).toBe(true);
      for (const ch of r.short + r.text.toUpperCase()) expect(ch === ' ' || hasGlyph(ch, TINY), `"${ch}"`).toBe(true);
      // the panel under the rules: 212 px wide, five lines of 7 px
      expect(wrap(r.text, 212, TINY).length, r.name).toBeLessThanOrEqual(5);
    }
  });

  it('the six Info tabs of a Nuzlocke game fit', async () => {
    const { NUZ_TABS } = await import('../../src/scenes/menus');
    for (const t of NUZ_TABS) expect(measure(t, TINY), t).toBeLessThanOrEqual(240 / NUZ_TABS.length - 4);
  });
});
