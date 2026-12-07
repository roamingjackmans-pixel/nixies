// npx vitest run --config vitest.sim.config.ts autotune
// Evens the ten playstyles out at every level band with two levers:
//   1. the power of each style's own attacks, kept inside BOUNDS so a move learned later never ends up weaker than
//      the one it replaces (and never more than 30% down or 40% up from where the round started);
//   2. the base stats of each style's first, middle and final forms (GROWTH_TUNE and STYLE_TUNE in data/styles.ts).
// It writes the suggested numbers to docs/balance/autotune.json; `node scripts/apply-tune.mjs` puts them in the source.
import { mkdirSync, writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { MOVES } from '../../src/data/moves';
import { SPECIES, movesAt } from '../../src/data/species';
import { GROWTH_TUNE, STYLES, STYLE_IDS, STYLE_TUNE } from '../../src/data/styles';
import { autoBattle } from '../../src/game/autoplay';
import type { BattlerInit } from '../../src/game/battle';
import { makeNixie, toBattler } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import type { Species, StyleId } from '../../src/game/types';
import { availableAt, formAt } from '../../src/world/trainers';

const GAMES = Number(process.env.GAMES ?? 12);
const ITER = Number(process.env.ITER ?? 6);
const RATE = Number(process.env.RATE ?? 0.5);
const STAT_RATE = Number(process.env.STAT_RATE ?? 0.2);
const BANDS = (process.env.BANDS ?? '6,12,20,28,38,50').split(',').map(Number);
const WEIGHT: Record<number, number> = { 6: 0.5, 50: 1.4 };

/**
 * The lowest and highest power a move may be given, where a style's ladder of moves needs holding in order
 * (total power = power x hits). Without these the tuner happily makes a level-25 move weaker than a level-8 one.
 */
const BOUNDS: Record<string, [number, number]> = {
  // Flurry: the four-hit moves must out-total Pitter Patter
  slaphappy: [60, 99], scratchfest: [54, 99],
  // Slugger
  cheapshot: [112, 150], suplex: [215, 300], closingtime: [165, 260], truegrit: [200, 280],
  // Bulwark: Door Slam is a top-tier move
  doorslam: [400, 560],
  // Mystic
  manabolt: [112, 160], bigidea: [125, 190], mindspike: [185, 260], nova: [175, 250], moonbeam: [215, 290],
  // Nurturer: the early drains stay under the later ones
  smooch: [140, 172], clingyhug: [170, 205], bloom: [225, 300], toughlove: [225, 300],
  // Berserker: paying HP has to buy something
  faceplant: [170, 200], allin: [205, 300], thrashabout: [80, 120], lastgasp: [115, 170],
  // Trickster: the two Quick jabs are twins; the later moves lead
  quickjab: [56, 70], zipzap: [56, 70], blur: [125, 200], yoink: [150, 205], tagyoureit: [150, 200], ambush: [170, 240], lapthem: [75, 110],
  // Saboteur
  trip: [165, 210], demolition: [275, 340], audit: [275, 340],
};

type Cls = 'baby' | 'mid' | 'final';
const CLS: Cls[] = ['baby', 'mid', 'final'];
const classOf = (s: Species): Cls => (s.stage === s.stages ? 'final' : s.stages === 3 && s.stage === 1 ? 'baby' : 'mid');
/** which level bands mostly field which forms */
const BANDS_OF: Record<Cls, number[]> = { baby: [6, 12], mid: [20, 28], final: [38, 50] };

function team(style: StyleId, lv: number, rng: Rng): BattlerInit[] {
  const pool = SPECIES.filter((s) => s.style === style && s.stage === 1 && !s.legendary && availableAt(s, lv)).map((s) => formAt(s, lv));
  return rng.shuffle([...pool]).slice(0, 4).map((s) => toBattler(makeNixie(s.id, lv, rng, { iv: 15 })));
}

function rates(lv: number, seed: number): Record<string, number> {
  const rng = new Rng(seed);
  const wins: Record<string, number> = {};
  for (const a of STYLE_IDS) wins[a] = 0;
  for (let i = 0; i < STYLE_IDS.length; i++)
    for (let j = i + 1; j < STYLE_IDS.length; j++) {
      const a = STYLE_IDS[i]!;
      const b = STYLE_IDS[j]!;
      for (let g = 0; g < GAMES; g++) {
        const flip = g % 2 === 1;
        const ta = team(a, lv, rng);
        const tb = team(b, lv, rng);
        const r = flip ? autoBattle(tb, ta, rng.int(1e9), 'ace', 70) : autoBattle(ta, tb, rng.int(1e9), 'ace', 70);
        if (r.winner < 0) {
          wins[a]! += 0.5;
          wins[b]! += 0.5;
        } else if (r.winner === (flip ? 1 : 0)) wins[a]!++;
        else wins[b]!++;
      }
    }
  for (const a of STYLE_IDS) wins[a]! /= GAMES * (STYLE_IDS.length - 1);
  return wins;
}

/** what a family fields at a level (every family has its own learnset since 2026-12-06) */
function deck(first: Species, lv: number): string[] {
  return movesAt(formAt(first, lv), lv);
}
const FIRSTS = SPECIES.filter((s) => s.stage === 1 && !s.legendary);

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

test('autotune', () => {
  mkdirSync('docs/balance', { recursive: true });
  // lever 1: attack powers
  const orig: Record<string, number> = {};
  const factor: Record<string, number> = {};
  const setPow = (m: string): void => {
    let p = Math.round(orig[m]! * factor[m]!);
    const b = BOUNDS[m];
    if (b) p = clamp(p, b[0], b[1]);
    MOVES[m]!.pow = Math.max(1, p);
  };
  for (const m of Object.values(MOVES)) if (m.cat !== 'util' && m.style !== 'any') {
    orig[m.id] = m.pow ?? 0;
    factor[m.id] = 1;
    setPow(m.id);
  }
  // lever 2: base stats by style and growth stage
  const base0 = SPECIES.map((s) => [...s.base]);
  const stat: Record<string, Record<Cls, number>> = {};
  for (const s of STYLE_IDS) stat[s] = { baby: 1, mid: 1, final: 1 };
  const setStats = (): void => SPECIES.forEach((s, i) => {
    const f = stat[s.style]![classOf(s)];
    s.base = base0[i]!.map((v) => Math.max(1, Math.round(v * f))) as Species['base'];
  });

  const log: string[] = [];
  for (let it = 0; it <= ITER; it++) {
    const table: Record<number, Record<string, number>> = {};
    for (const lv of BANDS) table[lv] = rates(lv, 977 * (it + 1) + lv);
    log.push(`round ${it}`, `${'style'.padEnd(10)} ${BANDS.map((b) => `L${b}`.padStart(5)).join(' ')}   stats: baby mid final`);
    for (const s of STYLE_IDS) log.push(`${STYLES[s].name.padEnd(10)} ${BANDS.map((b) => String(Math.round(table[b]![s]! * 100)).padStart(5)).join(' ')}   ${CLS.map((c) => stat[s]![c].toFixed(3)).join(' ')}`);
    const worst = Math.max(...BANDS.flatMap((b) => STYLE_IDS.map((s) => Math.abs(table[b]![s]! - 0.5))));
    log.push(`worst miss ${(worst * 100).toFixed(0)}`, '');
    writeFileSync('docs/balance/autotune.log', log.join('\n'));
    if (it === ITER) break;

    const err: Record<string, { sum: number; w: number }> = {};
    for (const first of FIRSTS) {
      const style = first.style as StyleId;
      for (const lv of BANDS) {
        if (!availableAt(first, lv)) continue;
        const e = table[lv]![style]! - 0.5;
        const w = WEIGHT[lv] ?? 1;
        for (const m of deck(first, lv)) if (m in factor) {
          err[m] ??= { sum: 0, w: 0 };
          err[m]!.sum += e * w;
          err[m]!.w += w;
        }
      }
    }
    for (const [m, e] of Object.entries(err)) {
      factor[m] = clamp(factor[m]! * Math.exp((-RATE * e.sum) / e.w), 0.7, 1.4);
      setPow(m);
    }
    for (const s of STYLE_IDS) for (const c of CLS) {
      let sum = 0;
      let w = 0;
      for (const lv of BANDS_OF[c]) if (table[lv]) {
        sum += (table[lv]![s]! - 0.5) * (WEIGHT[lv] ?? 1);
        w += WEIGHT[lv] ?? 1;
      }
      if (w) stat[s]![c] = clamp(stat[s]![c] * Math.exp((-STAT_RATE * sum) / w), 0.85, 1.2);
    }
    setStats();

    // saved after every round, so a run that is cut short still leaves its numbers
    const pow: Record<string, number> = {};
    for (const m of Object.keys(factor)) if (MOVES[m]!.pow !== orig[m]) pow[m] = MOVES[m]!.pow!;
    const round3 = (v: number): number => Math.round(v * 1000) / 1000;
    const style: Record<string, number[]> = {};
    const growth: Record<string, number[]> = {};
    for (const s of STYLE_IDS) {
      style[s] = STYLE_TUNE[s].map((v) => round3(v * stat[s]!.final));
      growth[s] = [round3(GROWTH_TUNE[s][0] * stat[s]!.baby), round3(GROWTH_TUNE[s][1] * stat[s]!.mid)];
    }
    writeFileSync('docs/balance/autotune.json', JSON.stringify({ pow, style, growth }, null, 1));
  }
});
