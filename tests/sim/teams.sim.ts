// npx vitest run --config vitest.sim.config.ts teams  -> docs/balance/teams.md
// The best teams each playstyle, and each two playstyles together, can field: level 50, best AI on both sides
// (owner, 2026-12-11). A team is picked for what it is, not from the style's best on their own (a Nurturer that is
// best as a physical attacker may be the wrong one beside two Mystics):
// - Four of a style: the style's best six on their own (each tried in random teams of its style) make up every team of
//   four they can, each team plays the same gauntlet of random opponents, and the one that wins most is the style's.
// - Two and two: every Nixie of the two styles is tried inside that combination (with one more of its own style and two
//   of the other, at random), the best four of each style make up every two-and-two they can, and the team that does
//   best against one shared gauntlet is the combination's.
// Then the ten four-of-a-style teams play each other (GAMES, 100, a pairing), and the 45 two-and-two teams play each
// other (DUO_GAMES, 40, a pairing). RANK (32) battles rank a Nixie, PICK (48) a candidate team. A team pick swings a
// style by ten points or more, so all of it is done SEEDS (3) times, each with its own picks, and the rates averaged.
// The work is shared out over the machine's cores (one vitest process each, JOBS to set how many): about 8 minutes.
// The teams picked are kept in docs/balance/teams.json; FIXED=1 plays those again without picking. ONLY=mono or
// ONLY=duo does one half (the other half's teams as kept, the first run's) and writes docs/balance/teams-quick.md.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'vitest';
import { SPECIES, speciesByName } from '../../src/data/species';
import { STYLES, STYLE_IDS } from '../../src/data/styles';
import { autoBattle } from '../../src/game/autoplay';
import type { BattlerInit } from '../../src/game/battle';
import { makeNixie, toBattler } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import type { Species, StyleId } from '../../src/game/types';

const LV = 50;
const GAMES = Number(process.env.GAMES ?? 100);
const DUO_GAMES = Number(process.env.DUO_GAMES ?? 40);
const RANK = Number(process.env.RANK ?? 32);
const PICK = Number(process.env.PICK ?? 48);
const SEEDS = Number(process.env.SEEDS ?? 3);
const SEED = Number(process.env.SEED ?? 20261211);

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
function bestOf(cands: Species[][], rng: Rng): Species[] {
  const gauntlet = Array.from({ length: PICK }, () => randomFoe(rng));
  const seed = rng.int(1e9);
  let top = { team: cands[0]!, rate: -1 };
  for (const c of cands) {
    const r = new Rng(seed);
    const rate = gauntlet.reduce((acc, foe, g) => acc + play(c, foe, r, g % 2 === 1), 0) / PICK;
    if (rate > top.rate) top = { team: c, rate };
  }
  return top.team;
}

/** the four-of-a-style team of a style: its best six on their own, every four of them */
function pickMono(st: StyleId, rng: Rng): Species[] {
  const mine = ofStyle(st);
  const others = STYLE_IDS.filter((x) => x !== st);
  const score = new Map<number, number>();
  for (const s of mine) {
    let w = 0;
    for (let g = 0; g < RANK; g++) w += play([s, ...rng.shuffle(mine.filter((x) => x !== s)).slice(0, 3)], rng.shuffle(ofStyle(rng.pick(others))).slice(0, 4), rng, g % 2 === 1);
    score.set(s.id, w);
  }
  const six = [...mine].sort((a, b) => score.get(b.id)! - score.get(a.id)!).slice(0, 6);
  return bestOf(choose(six, 4), rng);
}

/** the two-and-two team of two styles: every Nixie tried inside the combination, the best four of each */
function pickDuo(a: StyleId, b: StyleId, rng: Rng): Species[] {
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
  return bestOf(choose(sa, 2).flatMap((x) => choose(sb, 2).map((y) => [...x, ...y])), rng);
}

// One job for the helpers: picks (a style, or a pair of styles) or a pairing to play, for one of the SEEDS runs. Each
// job has a seed of its own, so the answer does not depend on how many helpers share the work.
type Job = { s: number } & ({ k: 'mono'; st: StyleId } | { k: 'duo'; a: StyleId; b: StyleId } | { k: 'vs'; x: string[]; y: string[]; games: number });
type Done = string[] | number;

function runJob(job: Job, n: number): Done {
  const rng = new Rng(job.s + n * 7919);
  if (job.k === 'mono') return pickMono(job.st, rng).map((s) => s.name);
  if (job.k === 'duo') return pickDuo(job.a, job.b, rng).map((s) => s.name);
  const x = job.x.map(speciesByName);
  const y = job.y.map(speciesByName);
  let w = 0;
  for (let g = 0; g < job.games; g++) w += play(x, y, rng, g % 2 === 1);
  return w;
}

/** runs the jobs on every core: each helper is this file again, told by SHARD which jobs are its own */
async function share(jobs: Job[]): Promise<Done[]> {
  if (!jobs.length) return [];
  const n = Math.min(Number(process.env.JOBS ?? cpus().length - 2), jobs.length);
  const dir = mkdtempSync(join(tmpdir(), 'nx-teams-'));
  writeFileSync(join(dir, 'jobs.json'), JSON.stringify(jobs));
  await Promise.all(Array.from({ length: n }, (_, k) => new Promise<void>((done, fail) => {
    const p = spawn('npx vitest run --config vitest.sim.config.ts teams', { shell: true, stdio: 'ignore', env: { ...process.env, SHARD: `${k}/${n}`, SHARD_DIR: dir } });
    p.on('exit', (code) => (code === 0 ? done() : fail(new Error(`helper ${k} failed (${code})`))));
  })));
  const out: Done[] = [];
  for (let k = 0; k < n; k++) {
    const part = JSON.parse(readFileSync(join(dir, `out${k}.json`), 'utf8')) as Record<number, Done>;
    for (const [i, v] of Object.entries(part)) out[Number(i)] = v;
  }
  rmSync(dir, { recursive: true, force: true });
  return out;
}

/** the jobs of a round robin of fixed teams */
const leagueJobs = (teams: Team[], games: number, s: number): Job[] => {
  const jobs: Job[] = [];
  for (let i = 0; i < teams.length; i++) for (let j = i + 1; j < teams.length; j++) jobs.push({ s, k: 'vs', x: teams[i]!.members.map((x) => x.name), y: teams[j]!.members.map((x) => x.name), games });
  return jobs;
};
/** each team's share of its battles won, from the round robin's results */
const leagueRates = (n: number, games: number, done: Done[]): { rate: number[]; wins: number[][] } => {
  const wins = Array.from({ length: n }, () => Array.from({ length: n }, () => 0));
  let q = 0;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const w = done[q++] as number;
      wins[i]![j] = w;
      wins[j]![i] = games - w;
    }
  return { rate: wins.map((r) => r.reduce((x, y) => x + y, 0) / (games * (n - 1))), wins };
};

const SHARD = process.env.SHARD;

test('teams', async () => {
  if (SHARD) {
    // a helper: its share of the jobs, every n-th one
    const [k, n] = SHARD.split('/').map(Number) as [number, number];
    const dir = process.env.SHARD_DIR!;
    const jobs = JSON.parse(readFileSync(join(dir, 'jobs.json'), 'utf8')) as Job[];
    const out: Record<number, Done> = {};
    jobs.forEach((job, i) => {
      if (i % n === k) out[i] = runJob(job, i);
    });
    writeFileSync(join(dir, `out${k}.json`), JSON.stringify(out));
    return;
  }
  const tag = (s: Species): string => `${s.name} (${kinds(s)})`;
  const KEEP = 'docs/balance/teams.json';
  type Kept = { monos: string[][]; duos: string[][] }[];
  const kept = existsSync(KEEP) ? (JSON.parse(readFileSync(KEEP, 'utf8')) as Kept) : null;
  const ONLY = process.env.ONLY;
  const saved = process.env.FIXED ? kept : null;
  const quick = !!ONLY || !!saved;
  const runs = saved ? saved.length : SEEDS;
  const seedOf = (r: number): number => SEED + r * 100_003;

  const pairs: [StyleId, StyleId][] = [];
  for (let i = 0; i < STYLE_IDS.length; i++) for (let j = i + 1; j < STYLE_IDS.length; j++) pairs.push([STYLE_IDS[i]!, STYLE_IDS[j]!]);
  // which teams are picked afresh and which are taken as kept (the kept ones of the first run, for ONLY=...)
  const freshMono = !saved && ONLY !== 'duo';
  const freshDuo = !saved && ONLY !== 'mono';
  const pickJobs: Job[] = [];
  for (let r = 0; r < runs; r++) {
    const s = seedOf(r);
    if (freshMono) for (const st of STYLE_IDS) pickJobs.push({ s, k: 'mono', st });
    if (freshDuo) for (const [a, b] of pairs) pickJobs.push({ s, k: 'duo', a, b });
  }
  const picked = (await share(pickJobs)) as string[][];
  const per = (freshMono ? 10 : 0) + (freshDuo ? 45 : 0);
  const monoNames = (r: number): string[][] => (freshMono ? picked.slice(r * per, r * per + 10) : (saved ?? kept)![saved ? r : 0]!.monos);
  const duoNames = (r: number): string[][] => (freshDuo ? picked.slice(r * per + (freshMono ? 10 : 0), r * per + per) : ONLY === 'mono' ? [] : (saved ?? kept)![saved ? r : 0]!.duos);
  const monos: Team[][] = [];
  const duos: Team[][] = [];
  for (let r = 0; r < runs; r++) {
    monos.push(STYLE_IDS.map((st, i) => ({ name: STYLES[st].name, styles: [st], members: monoNames(r)[i]!.map(speciesByName) })));
    duos.push(duoNames(r).map((names, i) => ({ name: `${STYLES[pairs[i]![0]].name} + ${STYLES[pairs[i]![1]].name}`, styles: pairs[i]!, members: names.map(speciesByName) })));
  }

  // every run's round robins, all at once: its four-of-a-style teams against each other, and its pairs
  const playJobs: Job[] = [];
  for (let r = 0; r < runs; r++) playJobs.push(...leagueJobs(monos[r]!, GAMES, seedOf(r) + 1), ...leagueJobs(duos[r]!, DUO_GAMES, seedOf(r) + 2));
  const played = await share(playJobs);
  const monoRuns: { rate: number[]; wins: number[][] }[] = [];
  const duoRuns: { rate: number[]; wins: number[][] }[] = [];
  let at = 0;
  for (let r = 0; r < runs; r++) {
    const m = (10 * 9) / 2;
    const d = (duos[r]!.length * (duos[r]!.length - 1)) / 2;
    monoRuns.push(leagueRates(10, GAMES, played.slice(at, at + m)));
    duoRuns.push(leagueRates(duos[r]!.length, DUO_GAMES, played.slice(at + m, at + m + d)));
    at += m + d;
  }
  const mean = (xs: number[]): number => xs.reduce((x, y) => x + y, 0) / xs.length;
  const monoRate = STYLE_IDS.map((_, i) => mean(monoRuns.map((x) => x.rate[i]!)));
  const each = (xs: number[]): string => (xs.length > 1 ? ` (${xs.map((x) => Math.round(x * 100)).join(', ')})` : '');
  const teamsOf = (ts: Team[]): string => ts.map((t) => t.members.map(tag).join(', ')).join('<br>');

  const out: string[] = ['# The best teams of each playstyle', ''];
  out.push(`Level ${LV}, best AI on both sides. Every team is picked for what it is: the candidates (see the top of tests/sim/teams.sim.ts) each play the same ${PICK} random opponents, and the one that wins most is the team. All of it is done ${runs === 1 ? 'once' : `${runs} times over, each time with its own random picks and battles, and the win rates are the average of the ${runs} (each run's own in brackets; the teams are listed one line a run)`}. Phys / spec / mixed after a name: its Attack or its Sp. Atk is 20% or more above the other, or neither. The target (owner, 2026-12-11): each style's team of four and its best pair between -15% and +25% of the average, that is 42.5% to 62.5%.`, '');
  out.push('## Four of a style', '', `${GAMES} battles per pairing.`, '');
  out.push('| Style | Win rate | Relative to average | Teams |', '| :- | -: | -: | :- |');
  for (const i of STYLE_IDS.map((_, k) => k).sort((x, y) => monoRate[y]! - monoRate[x]!)) out.push(`| ${STYLES[STYLE_IDS[i]!].name} | ${pct(monoRate[i]!)}${each(monoRuns.map((x) => x.rate[i]!))} | ${rel(monoRate[i]!)} | ${teamsOf(monos.map((ts) => ts[i]!))} |`);
  out.push('', 'Each style against each other (the row\'s wins, %):', '', `| | ${STYLE_IDS.map((st) => STYLES[st].name.slice(0, 5)).join(' | ')} |`, `| :- | ${STYLE_IDS.map(() => '-:').join(' | ')} |`);
  STYLE_IDS.forEach((st, i) => out.push(`| ${STYLES[st].name} | ${STYLE_IDS.map((_, j) => (i === j ? '-' : `${Math.round(mean(monoRuns.map((x) => x.wins[i]![j]!)) / GAMES * 100)}`)).join(' | ')} |`));
  out.push('');

  if (ONLY !== 'mono') {
    const duoRate = pairs.map((_, i) => mean(duoRuns.map((x) => x.rate[i]!)));
    const duoEach = (i: number): string => each(duoRuns.map((x) => x.rate[i]!));
    out.push('## Two and two', '', `Every pair of styles, its own best two of each, against every other pair: ${DUO_GAMES} battles per pairing (${DUO_GAMES * 44} battles a team a run).`, '');
    out.push('### Each style, over the nine teams it is half of', '', '| Style | Average win rate | Relative to average | Best partner | Worst partner |', '| :- | -: | -: | :- | :- |');
    const byStyle = STYLE_IDS.map((st) => {
      const idx = pairs.map((p, i) => (p.includes(st) ? i : -1)).filter((i) => i >= 0);
      const rate = mean(idx.map((i) => duoRate[i]!));
      const partner = (i: number): string => `${STYLES[pairs[i]!.find((x) => x !== st)!].name} ${pct(duoRate[i]!)}`;
      const sorted = [...idx].sort((x, y) => duoRate[y]! - duoRate[x]!);
      return { st, rate, top: partner(sorted[0]!), low: partner(sorted[sorted.length - 1]!) };
    });
    for (const r of [...byStyle].sort((x, y) => y.rate - x.rate)) out.push(`| ${STYLES[r.st].name} | ${pct(r.rate)} | ${rel(r.rate)} | ${r.top} | ${r.low} |`);
    out.push('', '### All 45 teams, strongest first', '', '| # | Team | Win rate | Relative to average | Nixies |', '| -: | :- | -: | -: | :- |');
    pairs.map((_, i) => i).sort((x, y) => duoRate[y]! - duoRate[x]!).forEach((i, k) => out.push(`| ${k + 1} | ${duos[0]![i]!.name} | ${pct(duoRate[i]!)}${duoEach(i)} | ${rel(duoRate[i]!)} | ${teamsOf(duos.map((ts) => ts[i]!))} |`));
    // every style on its own: as four, then its nine pairs, best first
    out.push('', '## Every playstyle on its own', '');
    STYLE_IDS.forEach((st, k) => {
      out.push(`### ${STYLES[st].name}`, '', `As four: ${pct(monoRate[k]!)} (${rel(monoRate[k]!)}).`, '', '| Partner | Win rate | Relative to average | Nixies |', '| :- | -: | -: | :- |');
      pairs.map((p, i) => ({ p, i })).filter(({ p }) => p.includes(st)).sort((x, y) => duoRate[y.i]! - duoRate[x.i]!)
        .forEach(({ p, i }) => out.push(`| ${STYLES[p.find((x) => x !== st)!].name} | ${pct(duoRate[i]!)}${duoEach(i)} | ${rel(duoRate[i]!)} | ${teamsOf(duos.map((ts) => ts[i]!))} |`));
      out.push('');
    });
  }
  mkdirSync('docs/balance', { recursive: true });
  writeFileSync(quick ? 'docs/balance/teams-quick.md' : 'docs/balance/teams.md', `${out.join('\n')}\n`);
  if (!quick) writeFileSync(KEEP, `${JSON.stringify(monos.map((ms, r) => ({ monos: ms.map((t) => t.members.map((x) => x.name)), duos: duos[r]!.map((t) => t.members.map((x) => x.name)) })), null, 1)}\n`);
}, 3_600_000);
