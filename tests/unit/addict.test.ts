// The Fighting Addicts (world/trainers.ts addict): one per Master Tamer's hall, at your strongest Nixie's level minus
// two (never under 1) in every difficulty, the hall's playstyle, and half a hall tamer's pay.
import { describe, expect, it } from 'vitest';
import { hasGlyph } from '../../src/engine/font';
import { LOOKS } from '../../src/art/chars';
import { species } from '../../src/data/species';
import { makeNixie } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import { G, newSave } from '../../src/game/state';
import { getMap } from '../../src/world/maps';
import { ADDICTS, CAPS, LEAGUE_ADDICT, ZONES, addict, baseTrainer, leagueFreeStyle, trainer } from '../../src/world/trainers';

const rng = new Rng(3);
const party = (...lvs: number[]): void => {
  G.save.party = lvs.map((lv) => makeNixie(10, lv, rng));
};
const HALLS = ['pebblebrook', 'mulchhollow', 'portbrine', 'grumblegulch', 'fogbottom', 'saltlick', 'cinderhaven', 'chillington'];

describe('the Fighting Addicts', () => {
  it('match your strongest Nixie minus two, follow it up and down, and never go under 1', () => {
    G.save = newSave('Ann');
    party(25, 12, 8, 15);
    expect(addict(3).team.map((t) => t.lv)).toEqual([23, 23, 23, 23]);
    party(26, 12, 8, 15);
    expect(addict(3).team[0]!.lv).toBe(24);
    party(8, 5);
    expect(addict(3).team[0]!.lv).toBe(6);
    party(2);
    expect(addict(3).team[0]!.lv).toBe(1);
    party(1);
    expect(addict(3).team[0]!.lv).toBe(1);
    // the dead of a Nuzlocke do not count
    party(40, 10);
    G.save.party[0]!.dead = 'fell';
    expect(addict(3).team[0]!.lv).toBe(8);
  });

  it("never above two under his hall's Master Tamer's strongest (four in Hardcore), in each difficulty (the League's Gordo: the Champion's)", () => {
    for (const [rules, k] of [[{ cap: false, hard: false, easy: true, nuz: false }, 1], [{ cap: false, hard: false, nuz: false }, 2], [{ cap: false, hard: true, nuz: false }, 3]] as const) {
      G.save = newSave('Di', 0, rules);
      party(90);
      for (let n = 1; n <= 8; n++) {
        const boss = Math.max(...trainer(`tamer${n}`).team.map((t) => t.lv));
        expect(boss).toBe(CAPS[n - 1]![k]);
        expect(trainer(`addict${n}`).team.every((t) => t.lv === boss - (k === 3 ? 4 : 2))).toBe(true);
      }
      // under the ceiling he is still your level minus two
      party(9);
      expect(trainer('addict2').team[0]!.lv).toBe(7);
      party(90);
      expect(trainer(`addict${LEAGUE_ADDICT}`).team.every((t) => t.lv === CAPS[8]![k] - (k === 3 ? 4 : 2))).toBe(true);
    }
  });

  it('the same in every difficulty, and never kept: trainer() makes him fresh', () => {
    for (const rules of [{ cap: false, hard: true, nuz: false }, { cap: false, hard: false, easy: true, nuz: false }]) {
      G.save = newSave('Bob', 0, rules);
      party(30);
      expect(trainer('addict5').team.every((t) => t.lv === 28)).toBe(true);
      party(31);
      expect(trainer('addict5').team.every((t) => t.lv === 29)).toBe(true);
      expect(baseTrainer('addict5').team[0]!.lv).toBe(29);
    }
  });

  it('each fields four of his hall’s playstyle, the same families as he grows, for half a hall tamer’s pay'.replaceAll('’', "'"), () => {
    G.save = newSave('Cy');
    for (let n = 1; n <= 8; n++) {
      party(10);
      const low = addict(n);
      party(60);
      const high = addict(n);
      expect(low.team).toHaveLength(4);
      expect(low.team.every((t) => species(t.sp).style === ZONES[n]!.style)).toBe(true);
      expect(high.team.map((t) => species(t.sp).line)).toEqual(low.team.map((t) => species(t.sp).line));
      const hall = (baseTrainer(`g${n}_1`).money + baseTrainer(`g${n}_2`).money) / 2;
      expect(low.money).toBe(high.money);
      expect(Math.abs(low.money - hall / 2)).toBeLessThanOrEqual(1);
      expect(low.cls).toBe('Fighting Addict');
      expect(LOOKS[low.look]).toBeTruthy();
    }
  });

  it('stands just right of every hall\'s door, out of its tamers\' sight, each with a name of his own and lines the font can write', () => {
    expect(new Set(ADDICTS.map((a) => a.name)).size).toBe(9);
    // the eight in the halls wallow once their Master Tamer is beaten; the League's never does
    for (const a of ADDICTS.slice(0, 8)) expect(a.wallow.length).toBeGreaterThan(0);
    HALLS.forEach((town, i) => {
      const npc = getMap(`${town}_hall`).npcs.find((p) => p.id === `addict${i + 1}`);
      expect(npc, town).toBeTruthy();
      expect([npc!.x, npc!.y]).toEqual([8, 11]);
      // the hall's first fight: nobody sees you on the way from the door to him
      const m = getMap(`${town}_hall`);
      const door = m.warps.find((w) => w.to === town)!;
      const seen = new Set<string>();
      for (const t of m.npcs.filter((p) => p.trainer && (p.sight ?? 0) > 0)) {
        const [dx, dy] = [[0, 1], [0, -1], [-1, 0], [1, 0]][t.dir]!;
        for (let k = 1; k <= t.sight!; k++) seen.add(`${t.x + dx * k},${t.y + dy * k}`);
      }
      for (let x = door.x; x < npc!.x; x++) expect(seen.has(`${x},${door.y}`), `${town} ${x}`).toBe(false);
      expect(npc!.script).toBe(`addict:${i + 1}`);
    });
    for (const a of ADDICTS) for (const s of [a.name, a.intro, a.outro, ...a.wallow]) for (const ch of s) expect(hasGlyph(ch), `"${ch}" in "${s}"`).toBe(true);
  });

  it('the League has one too, in its first room: your level minus two, a style nobody in the League fields', () => {
    G.save = newSave('Di');
    party(66, 60);
    const t = addict(LEAGUE_ADDICT);
    expect(t.name).toBe('Gordo');
    expect(t.team.every((x) => x.lv === 64)).toBe(true);
    const league = new Set(['elite1', 'elite2', 'elite3', 'elite4', 'champion'].flatMap((id) => baseTrainer(id).team.map((x) => species(x.sp).style)));
    expect(league.has(leagueFreeStyle())).toBe(false);
    expect(t.team.every((x) => species(x.sp).style === leagueFreeStyle())).toBe(true);
    expect(t.money).toBeGreaterThan(0);
    const npc = getMap('league1').npcs.find((n) => n.id === 'addict9');
    expect(npc?.script).toBe('addict:9');
    // and an attendant in every room of the League, the Champion's too
    for (const id of ['league1', 'league2', 'league3', 'league4', 'champion']) expect(getMap(id).npcs.some((n) => n.script === 'leagueSwitch'), id).toBe(true);
  });
});
