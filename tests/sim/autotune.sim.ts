// npx vitest run --config vitest.sim.config.ts autotune
// Nudges the power of each style's own attacks until every style wins about half its battles at every level band,
// and writes the suggested numbers to docs/balance/autotune.json (apply them with scripts/apply-tune.mjs).
// It only ever moves a power 30% down or 40% up from where it started, so the shape of each move survives.
import { mkdirSync, writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { KITS } from '../../src/data/kits';
import { MOVES } from '../../src/data/moves';
import { SPECIES, fieldFive } from '../../src/data/species';
import { STYLES, STYLE_IDS } from '../../src/data/styles';
import { autoBattle } from '../../src/game/autoplay';
import type { BattlerInit } from '../../src/game/battle';
import { makeNixie, toBattler } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import type { StyleId } from '../../src/game/types';
import { availableAt, formAt } from '../../src/world/trainers';

const GAMES = Number(process.env.GAMES ?? 14);
const ITER = Number(process.env.ITER ?? 8);
const RATE = Number(process.env.RATE ?? 0.7);
const BANDS = (process.env.BANDS ?? '6,12,20,28,38,50').split(',').map(Number);
const WEIGHT: Record<number, number> = { 6: 0.5, 50: 1.4 };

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

function deck(kit: string, lv: number): string[] {
  const k = KITS[kit]!;
  const known = [...k.start];
  for (const [l, m] of k.learn) if (l <= lv && !known.includes(m)) known.push(m);
  return fieldFive(known);
}

test('autotune', () => {
  const orig: Record<string, number> = {};
  const factor: Record<string, number> = {};
  for (const m of Object.values(MOVES)) if (m.cat !== 'util' && m.style !== 'any') {
    orig[m.id] = m.pow ?? 0;
    factor[m.id] = 1;
  }
  mkdirSync('docs/balance', { recursive: true });
  const log: string[] = [];
  for (let it = 0; it <= ITER; it++) {
    const table: Record<number, Record<string, number>> = {};
    for (const lv of BANDS) table[lv] = rates(lv, 977 * (it + 1) + lv);
    log.push(`iteration ${it}`, `${'style'.padEnd(10)} ${BANDS.map((b) => `L${b}`.padStart(5)).join(' ')}`);
    for (const s of STYLE_IDS) log.push(`${STYLES[s].name.padEnd(10)} ${BANDS.map((b) => String(Math.round(table[b]![s]! * 100)).padStart(5)).join(' ')}`);
    const worst = Math.max(...BANDS.flatMap((b) => STYLE_IDS.map((s) => Math.abs(table[b]![s]! - 0.5))));
    log.push(`worst miss ${(worst * 100).toFixed(0)}`, '');
    writeFileSync('docs/balance/autotune.log', log.join('\n'));
    if (it === ITER) break;
    const err: Record<string, { sum: number; w: number }> = {};
    for (const [kit] of Object.entries(KITS)) {
      const style = kit.replace(/[AB]$/, '') as StyleId;
      for (const lv of BANDS) {
        const e = table[lv]![style]! - 0.5;
        const w = WEIGHT[lv] ?? 1;
        for (const m of deck(kit, lv)) if (m in factor) {
          err[m] ??= { sum: 0, w: 0 };
          err[m]!.sum += e * w;
          err[m]!.w += w;
        }
      }
    }
    for (const [m, e] of Object.entries(err)) {
      factor[m] = Math.min(1.4, Math.max(0.7, factor[m]! * Math.exp((-RATE * e.sum) / e.w)));
      MOVES[m]!.pow = Math.max(1, Math.round(orig[m]! * factor[m]!));
    }
    // saved after every round, so a run that is cut short still leaves its numbers
    const out: Record<string, number> = {};
    for (const m of Object.keys(factor)) if (MOVES[m]!.pow !== orig[m]) out[m] = MOVES[m]!.pow!;
    writeFileSync('docs/balance/autotune.json', JSON.stringify(out, null, 1));
  }
});
