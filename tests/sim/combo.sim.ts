// npx vitest run --config vitest.sim.config.ts combo  -> docs/balance/combos.md
// The most damage by the end of turn 2. For each playstyle a team of four of its fully grown Nixies (all four
// Resonate), LV 50 (LV=..), against a punching bag that only passes: every move the style's families can learn on
// turn 1 (or a Quick move and another), then every attack on turn 2 (or a Quick move and an attack). The battle runs
// `calm`: misses, rolls and crits count at their average, so a 90% move is worth 90% of its hit.
import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { MOVES } from '../../src/data/moves';
import { SPECIES, everLearns } from '../../src/data/species';
import { STYLES, STYLE_IDS } from '../../src/data/styles';
import { createBattle, resolveTurn, type BattleState, type BattlerInit } from '../../src/game/battle';
import { makeNixie, toBattler } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import type { Species, StyleId } from '../../src/game/types';

const LV = Number(process.env.LV ?? 50);
const BAG_HP = 1_000_000;

type Play = string[];
interface Row {
  style: StyleId;
  who: string;
  t1: Play;
  t2: Play;
  dmg: number;
}

const battler = (s: Species): BattlerInit => toBattler(makeNixie(s.id, LV, new Rng(s.id), { iv: 15, glitter: 0 }));
const name = (p: Play): string => p.map((m) => MOVES[m]!.name).join(' + ');

test('combo', () => {
  const finals = SPECIES.filter((s) => !s.evo && !s.legendary);
  // the punching bag: the fully grown Nixie with the middle Defense + Sp. Def, given all the HP in the world
  const byGuard = finals.map((s) => [s, battler(s)] as const).sort((a, b) => a[1].def + a[1].spd - (b[1].def + b[1].spd));
  const [bagSp, bag] = byGuard[Math.floor(byGuard.length / 2)]!;
  const rows: Row[] = [];
  /** turn 1 alone: one card, or a Quick move and another */
  const firsts: Row[] = [];
  const out: string[] = ['# The most damage by the end of turn 2', ''];
  out.push(`LV ${LV}. A team of four of one playstyle (all four Resonate) against ${bagSp.name} (DEF ${bag.def}, SP.DEF ${bag.spd}), with its own Defense and Sp. Def and Constitution 2, which only passes. It never faints, so a hit counts all it would have done, not just the HP that was left (an ordinary Nixie has about ${bag.maxHp} HP at this level; poison is counted on that, and the bonuses for a foe under 30% HP never come into it). Damage is what it has lost by the end of turn 2, misses, rolls and crits at their average. "A + B" is a Quick move and another in one turn.`, '');

  for (const style of STYLE_IDS) {
    const members = finals.filter((s) => s.style === style).map((s) => [s, battler(s)] as const);
    const total = (b: BattlerInit): number => b.maxHp + b.atk + b.def + b.spa + b.spd + b.spe;
    members.sort((a, b) => total(b[1]) - total(a[1]));
    // every move a family of this style learns
    const moves = [...new Set(members.flatMap(([s]) => everLearns(s)))].filter((m) => MOVES[m]);
    const attacks = moves.filter((m) => MOVES[m]!.cat !== 'util');
    const quick = moves.filter((m) => MOVES[m]!.quick);
    // who is out: the one with the most Attack, the most Sp. Atk and the most Defense (Thorns grow with Defense)
    const best = (k: 'atk' | 'spa' | 'def'): (typeof members)[number] => members.reduce((a, b) => (b[1][k] > a[1][k] ? b : a));
    const performers = [...new Set([best('atk'), best('spa'), best('def')])];
    const styleRows: Row[] = [];
    for (const [sp, me] of performers) {
      const team = [me, ...members.filter(([s]) => s !== sp).slice(0, 3).map(([, b]) => b)];
      const { state: base } = createBattle('trainer', 1, { name: 'A', team, ai: 'ace' }, { name: 'B', team: [{ ...bag }], ai: 'ace' });
      base.calm = true;
      // HP enough that it never faints; poison, a share of max HP, is counted as on its own max HP (below)
      base.sides[1].team[0]!.maxHp = BAG_HP;
      base.sides[1].team[0]!.hp = BAG_HP;
      // Constitution 2: two hits of each attack get its full defense, later ones 40% of it
      base.sides[1].team[0]!.con = 2;
      // the damage done to the bag: its hits, and its HP lost to anything else (poison scaled to its real max HP)
      const run = (plays: Play[]): number => {
        const st = structuredClone(base) as BattleState;
        let dmg = 0;
        for (const play of plays) {
          if (st.phase !== 'choose') break;
          const side = st.sides[0];
          side.hand = play.map((m) => ({ m, o: 0 }));
          side.choice = { t: 'cards', idx: play.map((_, i) => i) };
          st.sides[1].choice = { t: 'pass' };
          for (const e of resolveTurn(st)) {
            if (e.e === 'hit' && e.s === 1) dmg += e.dmg;
            else if (e.e === 'hp' && e.s === 1 && e.d < 0) dmg -= e.why === 'poison' ? Math.max(1, Math.round((e.d * bag.maxHp) / BAG_HP)) : e.d;
          }
        }
        return dmg;
      };
      const add = (t1: Play, t2: Play): void => {
        if (new Set([...t1, ...t2]).size < t1.length + t2.length) return;
        styleRows.push({ style, who: sp.name, t1, t2, dmg: run([t1, t2]) });
      };
      // turn 1 alone: every card, and every Quick move with every other card
      for (const a of attacks) firsts.push({ style, who: sp.name, t1: [a], t2: [], dmg: run([[a]]) });
      for (const q of quick) for (const a of moves) if (a !== q) firsts.push({ style, who: sp.name, t1: [q, a], t2: [], dmg: run([[q, a]]) });
      // one card each turn
      for (const a of moves) for (const b of attacks) add([a], [b]);
      // Quick moves: a second card on turn 1 (with the best setups found) or on turn 2 (with the best attacks)
      const mine = styleRows.filter((r) => r.who === sp.name).sort((x, y) => y.dmg - x.dmg);
      const topSetups = [...new Set(mine.map((r) => r.t1[0]!))].slice(0, 20);
      const topAttacks = [...new Set(mine.map((r) => r.t2[0]!))].slice(0, 12);
      for (const q of quick) {
        for (const a of topSetups) for (const b of topAttacks) {
          add([q, a], [b]);
          add([a], [q, b]);
        }
        for (const b of topAttacks) add([q], [b]);
      }
    }
    styleRows.sort((x, y) => y.dmg - x.dmg);
    rows.push(...styleRows);
    // two plain attacks: the best a turn-1 attack and a turn-2 attack do, to see what the setup is worth
    const plain = styleRows.filter((r) => r.t1.length === 1 && r.t2.length === 1 && MOVES[r.t1[0]!]!.cat !== 'util')[0];
    out.push(`## ${STYLES[style].name}`, '');
    out.push(`Out: ${performers.map(([s, b]) => `${s.name} (ATK ${b.atk}, SP.ATK ${b.spa}, DEF ${b.def})`).join(', ')}. Best two plain attacks: ${plain ? `${name(plain.t1)}, then ${name(plain.t2)}: ${plain.dmg} (${plain.who})` : '-'}.`, '');
    out.push('| # | Out | Turn 1 | Turn 2 | Damage |', '|---|---|---|---|---|');
    const seen = new Set<string>();
    let k = 0;
    for (const r of styleRows) {
      const key = `${name(r.t1)}|${name(r.t2)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(`| ${++k} | ${r.who} | ${name(r.t1)} | ${name(r.t2)} | ${r.dmg} |`);
      if (k >= 10) break;
    }
    out.push('');
  }

  // what the owner asked about by name
  const asked = (style: StyleId, t2: string, label: string, also: string[] = []): void => {
    const list = rows.filter((r) => r.style === style && r.t2.length === 1 && r.t2[0] === t2 && r.t1.length === 1);
    const byWho = new Map<string, Row>();
    for (const r of list) if (!byWho.has(r.t1[0]!) || byWho.get(r.t1[0]!)!.dmg < r.dmg) byWho.set(r.t1[0]!, r);
    const all = [...byWho.values()].sort((x, y) => y.dmg - x.dmg);
    out.push(`## ${label}`, '', `Every one of the ${all.length} turn-1 moves was tried.`, '', '| Rank | Turn 1 | Turn 2 | Out | Damage |', '|---|---|---|---|---|');
    all.forEach((r, i) => {
      if (i < 8 || also.includes(r.t1[0]!)) out.push(`| ${i + 1} | ${name(r.t1)} | ${name(r.t2)} | ${r.who} | ${r.dmg} |`);
    });
    out.push('');
  };
  if (MOVES.barbedhug) asked('spiker', 'barbedhug', 'Four Spikers: the best turn 1 before Barbed Hug');
  if (MOVES.pileon) asked('saboteur', 'pileon', 'Four Saboteurs: the best turn 1 before Pile On', ['heckle']);

  const overall = rows.slice().sort((x, y) => y.dmg - x.dmg);
  out.push('## Every playstyle together', '', '| # | Style | Out | Turn 1 | Turn 2 | Damage |', '|---|---|---|---|---|---|');
  const seen = new Set<string>();
  let k = 0;
  for (const r of overall) {
    const key = `${r.style}|${name(r.t1)}|${name(r.t2)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(`| ${++k} | ${STYLES[r.style].name} | ${r.who} | ${name(r.t1)} | ${name(r.t2)} | ${r.dmg} |`);
    if (k >= 20) break;
  }
  out.push('', '## Turn 1 alone', '', 'The same target and teams: the most damage on the first turn, from one card or a Quick move and another. Mystic and Spiker teams also start with their Resonance (2 Mana; Thorns worth 30% of Defense) when the Nixie comes out.', '', '| # | Style | Out | Turn 1 | Damage |', '|---|---|---|---|---|');
  const seen1 = new Set<string>();
  let k1 = 0;
  for (const r of firsts.sort((x, y) => y.dmg - x.dmg)) {
    const key = `${r.style}|${name(r.t1)}`;
    if (seen1.has(key)) continue;
    seen1.add(key);
    out.push(`| ${++k1} | ${STYLES[r.style].name} | ${r.who} | ${name(r.t1)} | ${r.dmg} |`);
    if (k1 >= 10) break;
  }
  out.push('', '### The best first turn of each playstyle', '', '| Style | Out | Turn 1 | Damage |', '|---|---|---|---|');
  for (const s of STYLE_IDS) {
    const r = firsts.filter((x) => x.style === s).sort((x, y) => y.dmg - x.dmg)[0];
    if (r) out.push(`| ${STYLES[s].name} | ${r.who} | ${name(r.t1)} | ${r.dmg} |`);
  }
  writeFileSync('docs/balance/combos.md', `${out.join('\n')}\n`);
});
