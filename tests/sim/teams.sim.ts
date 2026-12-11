// npx vitest run --config vitest.sim.config.ts teams  -> docs/balance/teams.md
// The best teams each playstyle can field, level 50, best AI on both sides (owner, 2026-12-11).
// 1. Every fully grown Nixie (legendaries left out) is ranked by how often it wins in a team of its own style (three
//    others of the style picked at random) against a random team of another style.
// 2. Each style's best four (all four Resonate) play every other style's best four.
// 3. Every two styles, the best two of each (both Resonate at two), play every other such team.
// GAMES (40) battles per pairing of four-of-a-style teams, DUO_GAMES (20) per pairing of two-and-two teams,
// RANK_GAMES (40) battles to rank each Nixie.
import { mkdirSync, writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { SPECIES } from '../../src/data/species';
import { STYLES, STYLE_IDS } from '../../src/data/styles';
import { autoBattle } from '../../src/game/autoplay';
import type { BattlerInit } from '../../src/game/battle';
import { makeNixie, toBattler } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import type { Species, StyleId } from '../../src/game/types';

const LV = 50;
const GAMES = Number(process.env.GAMES ?? 40);
const DUO_GAMES = Number(process.env.DUO_GAMES ?? 20);
const RANK_GAMES = Number(process.env.RANK_GAMES ?? 40);

const finals = SPECIES.filter((s) => s.stage === s.stages && !s.legendary);
const ofStyle = (st: StyleId): Species[] => finals.filter((s) => s.style === st);
const battler = (s: Species, rng: Rng): BattlerInit => toBattler(makeNixie(s.id, LV, rng, { iv: 15 }));
const pct = (x: number): string => `${(x * 100).toFixed(1)}%`;
const rel = (x: number): string => {
  const r = Math.round((x / 0.5) * 100 - 100);
  return `${r >= 0 ? '+' : ''}${r}%`;
};

interface Team {
  name: string;
  styles: StyleId[];
  members: Species[];
}

/** a round robin of fixed teams: each team's wins against each other team, sides swapped every other battle */
function league(teams: Team[], games: number, rng: Rng): { wins: number[][]; draws: number; turns: number } {
  const wins = teams.map(() => teams.map(() => 0));
  let draws = 0;
  let turns = 0;
  let n = 0;
  for (let i = 0; i < teams.length; i++)
    for (let j = i + 1; j < teams.length; j++)
      for (let g = 0; g < games; g++) {
        const ta = teams[i]!.members.map((s) => battler(s, rng));
        const tb = teams[j]!.members.map((s) => battler(s, rng));
        const flip = g % 2 === 1;
        const r = flip ? autoBattle(tb, ta, rng.int(1e9), 'ace', 100) : autoBattle(ta, tb, rng.int(1e9), 'ace', 100);
        turns += r.turns;
        n++;
        if (r.winner < 0) {
          draws++;
          wins[i]![j]! += 0.5;
          wins[j]![i]! += 0.5;
        } else if (r.winner === (flip ? 1 : 0)) wins[i]![j]!++;
        else wins[j]![i]!++;
      }
  return { wins, draws, turns: turns / Math.max(1, n) };
}

test('teams', () => {
  const rng = new Rng(20261211);
  const out: string[] = ['# The best teams of each playstyle', ''];
  out.push(`Level ${LV}, best AI on both sides. Each Nixie was ranked by ${RANK_GAMES} battles in a team of its own style (three others of the style at random) against random teams of the other styles. The best four of each style make its four-of-a-style team; the best two of two styles make a two-and-two team.`, '');

  // 1. rank every fully grown Nixie within its style
  const score = new Map<number, number>();
  for (const st of STYLE_IDS) {
    const mine = ofStyle(st);
    const others = STYLE_IDS.filter((x) => x !== st);
    for (const s of mine) {
      let w = 0;
      for (let g = 0; g < RANK_GAMES; g++) {
        const mates = rng.shuffle(mine.filter((x) => x !== s)).slice(0, 3);
        const foes = rng.shuffle(ofStyle(rng.pick(others))).slice(0, 4);
        const ta = [s, ...mates].map((x) => battler(x, rng));
        const tb = foes.map((x) => battler(x, rng));
        const flip = g % 2 === 1;
        const r = flip ? autoBattle(tb, ta, rng.int(1e9), 'ace', 100) : autoBattle(ta, tb, rng.int(1e9), 'ace', 100);
        w += r.winner < 0 ? 0.5 : r.winner === (flip ? 1 : 0) ? 1 : 0;
      }
      score.set(s.id, w / RANK_GAMES);
    }
  }
  const best = (st: StyleId, n: number): Species[] => ofStyle(st).sort((a, b) => score.get(b.id)! - score.get(a.id)!).slice(0, n);
  out.push('## Each style\'s best', '', '| Style | Best four (win rate in the ranking) |', '| :- | :- |');
  for (const st of STYLE_IDS) out.push(`| ${STYLES[st].name} | ${best(st, 4).map((s) => `${s.name} ${pct(score.get(s.id)!)}`).join(', ')} |`);
  out.push('');

  // 2. four of a style
  const monos: Team[] = STYLE_IDS.map((st) => ({ name: STYLES[st].name, styles: [st], members: best(st, 4) }));
  const m = league(monos, GAMES, rng);
  const monoRate = monos.map((_, i) => m.wins[i]!.reduce((a, b) => a + b, 0) / (GAMES * (monos.length - 1)));
  out.push('## Four of a style', '', `${GAMES} battles per pairing. Average battle ${m.turns.toFixed(1)} turns; unfinished (100 turns): ${m.draws}.`, '');
  out.push('| Style | Win rate | Relative to average |', '| :- | -: | -: |');
  for (const i of monos.map((_, k) => k).sort((a, b) => monoRate[b]! - monoRate[a]!)) out.push(`| ${monos[i]!.name} | ${pct(monoRate[i]!)} | ${rel(monoRate[i]!)} |`);
  out.push('', `| | ${monos.map((t) => t.name.slice(0, 5)).join(' | ')} |`, `| :- | ${monos.map(() => '-:').join(' | ')} |`);
  monos.forEach((t, i) => out.push(`| ${t.name} | ${monos.map((_, j) => (i === j ? '-' : `${Math.round((m.wins[i]![j]! / GAMES) * 100)}`)).join(' | ')} |`));
  out.push('');

  // 3. two and two
  const duos: Team[] = [];
  for (let i = 0; i < STYLE_IDS.length; i++)
    for (let j = i + 1; j < STYLE_IDS.length; j++) {
      const a = STYLE_IDS[i]!;
      const b = STYLE_IDS[j]!;
      duos.push({ name: `${STYLES[a].name} + ${STYLES[b].name}`, styles: [a, b], members: [...best(a, 2), ...best(b, 2)] });
    }
  const d = league(duos, DUO_GAMES, rng);
  const duoRate = duos.map((_, i) => d.wins[i]!.reduce((a, b) => a + b, 0) / (DUO_GAMES * (duos.length - 1)));
  out.push('## Two and two', '', `Every pair of styles, the best two of each, against every other pair: ${DUO_GAMES} battles per pairing (${duos.length - 1} opponents, ${DUO_GAMES * (duos.length - 1)} battles a team). Average battle ${d.turns.toFixed(1)} turns; unfinished: ${d.draws}.`, '');
  out.push('### Each style, over the nine teams it is half of', '', '| Style | Average win rate | Relative to average | Best partner | Worst partner |', '| :- | -: | -: | :- | :- |');
  const byStyle = STYLE_IDS.map((st) => {
    const idx = duos.map((t, i) => (t.styles.includes(st) ? i : -1)).filter((i) => i >= 0);
    const rate = idx.reduce((a, i) => a + duoRate[i]!, 0) / idx.length;
    const partner = (i: number): string => STYLES[duos[i]!.styles.find((x) => x !== st)!].name;
    const sorted = [...idx].sort((a, b) => duoRate[b]! - duoRate[a]!);
    return { st, rate, top: `${partner(sorted[0]!)} ${pct(duoRate[sorted[0]!]!)}`, low: `${partner(sorted[sorted.length - 1]!)} ${pct(duoRate[sorted[sorted.length - 1]!]!)}` };
  });
  for (const r of [...byStyle].sort((a, b) => b.rate - a.rate)) out.push(`| ${STYLES[r.st].name} | ${pct(r.rate)} | ${rel(r.rate)} | ${r.top} | ${r.low} |`);
  out.push('', '### All 45 teams', '', '| # | Team | Nixies | Win rate |', '| -: | :- | :- | -: |');
  duos.map((_, i) => i).sort((a, b) => duoRate[b]! - duoRate[a]!).forEach((i, k) => out.push(`| ${k + 1} | ${duos[i]!.name} | ${duos[i]!.members.map((s) => s.name).join(', ')} | ${pct(duoRate[i]!)} |`));
  mkdirSync('docs/balance', { recursive: true });
  writeFileSync('docs/balance/teams.md', `${out.join('\n')}\n`);
});
