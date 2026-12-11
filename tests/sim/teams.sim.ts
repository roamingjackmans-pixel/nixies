// npx vitest run --config vitest.sim.config.ts teams  -> docs/balance/teams.md
// The best teams each playstyle, and each two playstyles together, can field: level 50, best AI on both sides
// (owner, 2026-12-11). A team is picked for what it is, not from the style's best on their own (a Nurturer that is
// best as a physical attacker may be the wrong one beside two Mystics):
// - Four of a style: the style's best six on their own (each tried in random teams of its style) make up every team of
//   four they can, each team plays the same gauntlet of random opponents, and the one that wins most is the style's.
// - Two and two: every Nixie of the two styles is tried inside that combination (with one more of its own style and two
//   of the other, at random), the best four of each style make up every two-and-two they can, and the team that does
//   best against one shared gauntlet is the combination's.
// Then the ten four-of-a-style teams play each other (GAMES, 40, a pairing), and the 45 two-and-two teams play each
// other (DUO_GAMES, 20, a pairing). RANK (16) battles rank a Nixie, PICK (24) a candidate team.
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
const RANK = Number(process.env.RANK ?? 16);
const PICK = Number(process.env.PICK ?? 24);

const finals = SPECIES.filter((s) => s.stage === s.stages && !s.legendary);
const ofStyle = (st: StyleId): Species[] => finals.filter((s) => s.style === st);
const battler = (s: Species, rng: Rng): BattlerInit => toBattler(makeNixie(s.id, LV, rng, { iv: 15 }));
const pct = (x: number): string => `${(x * 100).toFixed(1)}%`;
const rel = (x: number): string => {
  const r = Math.round((x / 0.5) * 100 - 100);
  return `${r >= 0 ? '+' : ''}${r}%`;
};
const kinds = (s: Species): string => {
  const [, atk, , spa] = s.base;
  return atk! >= spa! * 1.2 ? 'phys' : spa! >= atk! * 1.2 ? 'spec' : 'mixed';
};

interface Team {
  name: string;
  styles: StyleId[];
  members: Species[];
}

/** 1 for a win by `a`, 0 for a loss, half for a battle nobody finished; sides swapped by `flip` */
function play(a: Species[], b: Species[], rng: Rng, flip: boolean): number {
  const ta = a.map((s) => battler(s, rng));
  const tb = b.map((s) => battler(s, rng));
  const r = flip ? autoBattle(tb, ta, rng.int(1e9), 'ace', 100) : autoBattle(ta, tb, rng.int(1e9), 'ace', 100);
  return r.winner < 0 ? 0.5 : r.winner === (flip ? 1 : 0) ? 1 : 0;
}

/** a random opponent: four of one style or two of two, at random */
function randomFoe(rng: Rng): Species[] {
  if (rng.chance(0.5)) return rng.shuffle(ofStyle(rng.pick([...STYLE_IDS]))).slice(0, 4);
  const [x, y] = rng.shuffle([...STYLE_IDS]);
  return [...rng.shuffle(ofStyle(x!)).slice(0, 2), ...rng.shuffle(ofStyle(y!)).slice(0, 2)];
}

/** every way to choose k of a list */
function choose<T>(list: T[], k: number): T[][] {
  if (k === 0) return [[]];
  const out: T[][] = [];
  list.forEach((x, i) => {
    for (const rest of choose(list.slice(i + 1), k - 1)) out.push([x, ...rest]);
  });
  return out;
}

/** the candidate team that does best against one gauntlet of PICK random opponents (the same for every candidate) */
function bestOf(cands: Species[][], rng: Rng): { team: Species[]; rate: number } {
  const gauntlet = Array.from({ length: PICK }, () => randomFoe(rng));
  const seed = rng.int(1e9);
  let top = { team: cands[0]!, rate: -1 };
  for (const c of cands) {
    const r = new Rng(seed);
    const rate = gauntlet.reduce((acc, foe, g) => acc + play(c, foe, r, g % 2 === 1), 0) / PICK;
    if (rate > top.rate) top = { team: c, rate };
  }
  return top;
}

/** a round robin of fixed teams: each team's wins against each other team, sides swapped every other battle */
function league(teams: Team[], games: number, rng: Rng): { wins: number[][]; draws: number } {
  const wins = teams.map(() => teams.map(() => 0));
  let draws = 0;
  for (let i = 0; i < teams.length; i++)
    for (let j = i + 1; j < teams.length; j++)
      for (let g = 0; g < games; g++) {
        const w = play(teams[i]!.members, teams[j]!.members, rng, g % 2 === 1);
        if (w === 0.5) draws++;
        wins[i]![j]! += w;
        wins[j]![i]! += 1 - w;
      }
  return { wins, draws };
}

test('teams', () => {
  const rng = new Rng(20261211);
  const out: string[] = ['# The best teams of each playstyle', ''];
  out.push(`Level ${LV}, best AI on both sides. Every team is picked for what it is: the candidates (see the top of tests/sim/teams.sim.ts) each play the same ${PICK} random opponents, and the one that wins most is the team. Phys / spec / mixed after a name: its Attack or its Sp. Atk is 20% or more above the other, or neither.`, '');
  const tag = (s: Species): string => `${s.name} (${kinds(s)})`;

  // four of a style: the style's best six on their own, every four of them
  const monos: Team[] = [];
  for (const st of STYLE_IDS) {
    const mine = ofStyle(st);
    const others = STYLE_IDS.filter((x) => x !== st);
    const score = new Map<number, number>();
    for (const s of mine) {
      let w = 0;
      for (let g = 0; g < RANK; g++) w += play([s, ...rng.shuffle(mine.filter((x) => x !== s)).slice(0, 3)], rng.shuffle(ofStyle(rng.pick(others))).slice(0, 4), rng, g % 2 === 1);
      score.set(s.id, w);
    }
    const six = [...mine].sort((a, b) => score.get(b.id)! - score.get(a.id)!).slice(0, 6);
    const top = bestOf(choose(six, 4), rng);
    monos.push({ name: STYLES[st].name, styles: [st], members: top.team });
  }

  // two and two: every Nixie of the two tried inside the combination, the best four of each, every two-and-two of them
  const duos: Team[] = [];
  for (let i = 0; i < STYLE_IDS.length; i++)
    for (let j = i + 1; j < STYLE_IDS.length; j++) {
      const a = STYLE_IDS[i]!;
      const b = STYLE_IDS[j]!;
      const short = (st: StyleId, other: StyleId): Species[] => {
        const mine = ofStyle(st);
        const score = new Map<number, number>();
        for (const s of mine) {
          let w = 0;
          for (let g = 0; g < RANK; g++) {
            const team = [s, rng.pick(mine.filter((x) => x !== s)), ...rng.shuffle(ofStyle(other)).slice(0, 2)];
            w += play(team, randomFoe(rng), rng, g % 2 === 1);
          }
          score.set(s.id, w);
        }
        return [...mine].sort((x, y) => score.get(y.id)! - score.get(x.id)!).slice(0, 4);
      };
      const sa = short(a, b);
      const sb = short(b, a);
      const cands = choose(sa, 2).flatMap((x) => choose(sb, 2).map((y) => [...x, ...y]));
      const top = bestOf(cands, rng);
      duos.push({ name: `${STYLES[a].name} + ${STYLES[b].name}`, styles: [a, b], members: top.team });
    }

  // four of a style, against each other
  const m = league(monos, GAMES, rng);
  const monoRate = monos.map((_, i) => m.wins[i]!.reduce((x, y) => x + y, 0) / (GAMES * (monos.length - 1)));
  out.push('## Four of a style', '', `${GAMES} battles per pairing; unfinished (100 turns): ${m.draws}.`, '');
  out.push('| Style | Team | Win rate | Relative to average |', '| :- | :- | -: | -: |');
  for (const i of monos.map((_, k) => k).sort((x, y) => monoRate[y]! - monoRate[x]!)) out.push(`| ${monos[i]!.name} | ${monos[i]!.members.map(tag).join(', ')} | ${pct(monoRate[i]!)} | ${rel(monoRate[i]!)} |`);
  out.push('', `| | ${monos.map((t) => t.name.slice(0, 5)).join(' | ')} |`, `| :- | ${monos.map(() => '-:').join(' | ')} |`);
  monos.forEach((t, i) => out.push(`| ${t.name} | ${monos.map((_, j) => (i === j ? '-' : `${Math.round((m.wins[i]![j]! / GAMES) * 100)}`)).join(' | ')} |`));
  out.push('');

  // two and two, against each other
  const d = league(duos, DUO_GAMES, rng);
  const duoRate = duos.map((_, i) => d.wins[i]!.reduce((x, y) => x + y, 0) / (DUO_GAMES * (duos.length - 1)));
  out.push('## Two and two', '', `Every pair of styles, its own best two of each, against every other pair: ${DUO_GAMES} battles per pairing (${DUO_GAMES * (duos.length - 1)} battles a team); unfinished: ${d.draws}.`, '');
  out.push('### Each style, over the nine teams it is half of', '', '| Style | Average win rate | Relative to average | Best partner | Worst partner |', '| :- | -: | -: | :- | :- |');
  const byStyle = STYLE_IDS.map((st) => {
    const idx = duos.map((t, i) => (t.styles.includes(st) ? i : -1)).filter((i) => i >= 0);
    const rate = idx.reduce((x, i) => x + duoRate[i]!, 0) / idx.length;
    const partner = (i: number): string => `${STYLES[duos[i]!.styles.find((x) => x !== st)!].name} ${pct(duoRate[i]!)}`;
    const sorted = [...idx].sort((x, y) => duoRate[y]! - duoRate[x]!);
    return { st, rate, top: partner(sorted[0]!), low: partner(sorted[sorted.length - 1]!) };
  });
  for (const r of [...byStyle].sort((x, y) => y.rate - x.rate)) out.push(`| ${STYLES[r.st].name} | ${pct(r.rate)} | ${rel(r.rate)} | ${r.top} | ${r.low} |`);
  out.push('', '### All 45 teams', '', '| # | Team | Nixies | Win rate |', '| -: | :- | :- | -: |');
  duos.map((_, i) => i).sort((x, y) => duoRate[y]! - duoRate[x]!).forEach((i, k) => out.push(`| ${k + 1} | ${duos[i]!.name} | ${duos[i]!.members.map(tag).join(', ')} | ${pct(duoRate[i]!)} |`));
  mkdirSync('docs/balance', { recursive: true });
  writeFileSync('docs/balance/teams.md', `${out.join('\n')}\n`);
}, 3_600_000);
