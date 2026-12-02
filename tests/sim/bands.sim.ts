// npx vitest run --config vitest.sim.config.ts bands : the playstyle round-robin at several levels at once, as one
// compact table (docs/balance/bands.md). The balance report covers level 50 in detail; this one is for checking that
// no style runs away with the early or middle game. BANDS=8,12,20 picks the levels, GAMES the battles per pairing,
// MATRIX=28 also prints the pairings at one level.
import { mkdirSync, writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { SPECIES } from '../../src/data/species';
import { STYLES, STYLE_IDS } from '../../src/data/styles';
import { autoBattle } from '../../src/game/autoplay';
import type { BattlerInit } from '../../src/game/battle';
import { makeNixie, toBattler } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import type { StyleId } from '../../src/game/types';
import { availableAt, formAt } from '../../src/world/trainers';

const GAMES = Number(process.env.GAMES ?? 20);
const BANDS = (process.env.BANDS ?? '6,12,20,28,38,50').split(',').map(Number);
const MATRIX = Number(process.env.MATRIX ?? 0);

function team(style: StyleId, lv: number, rng: Rng): BattlerInit[] {
  const pool = SPECIES.filter((s) => s.style === style && s.stage === 1 && !s.legendary && availableAt(s, lv)).map((s) => formAt(s, lv));
  return rng.shuffle([...pool]).slice(0, 4).map((s) => toBattler(makeNixie(s.id, lv, rng, { iv: 15 })));
}

test('bands', () => {
  const cols: { lv: number; rate: Record<string, number>; turns: number; draws: number }[] = [];
  const out: string[] = [];
  for (const lv of BANDS) {
    const rng = new Rng(20261201 + lv);
    const wins: Record<string, Record<string, number>> = {};
    for (const a of STYLE_IDS) {
      wins[a] = {};
      for (const b of STYLE_IDS) wins[a]![b] = 0;
    }
    let turns = 0;
    let n = 0;
    let draws = 0;
    const stuck: Record<string, number> = {};
    for (let i = 0; i < STYLE_IDS.length; i++)
      for (let j = i + 1; j < STYLE_IDS.length; j++) {
        const a = STYLE_IDS[i]!;
        const b = STYLE_IDS[j]!;
        for (let g = 0; g < GAMES; g++) {
          const flip = g % 2 === 1;
          const ta = team(a, lv, rng);
          const tb = team(b, lv, rng);
          const r = flip ? autoBattle(tb, ta, rng.int(1e9), 'ace', 100) : autoBattle(ta, tb, rng.int(1e9), 'ace', 100);
          turns += r.turns;
          n++;
          if (r.winner < 0) {
            draws++;
            stuck[`${a}-${b}`] = (stuck[`${a}-${b}`] ?? 0) + 1;
            wins[a]![b]! += 0.5;
            wins[b]![a]! += 0.5;
          } else if (r.winner === (flip ? 1 : 0)) wins[a]![b]!++;
          else wins[b]![a]!++;
        }
      }
    const rate: Record<string, number> = {};
    for (const s of STYLE_IDS) rate[s] = STYLE_IDS.reduce((acc, o) => acc + (o === s ? 0 : wins[s]![o]!), 0) / (GAMES * (STYLE_IDS.length - 1));
    cols.push({ lv, rate, turns: turns / n, draws });
    if (lv === MATRIX) {
      out.push('', `Pairings at level ${lv} (row beats column, %)`, `${''.padEnd(10)} ${STYLE_IDS.map((s) => STYLES[s].name.slice(0, 5).padStart(5)).join(' ')}`);
      out.push(`unfinished: ${Object.entries(stuck).map(([k, v]) => `${k} ${v}`).join(', ')}`);
      for (const a of STYLE_IDS) out.push(`${STYLES[a].name.padEnd(10)} ${STYLE_IDS.map((b) => (a === b ? '    -' : String(Math.round((wins[a]![b]! / GAMES) * 100)).padStart(5))).join(' ')}`);
    }
  }
  const lines: string[] = ['# Playstyles by level', '', `Win rate of each style against the other nine, ${GAMES} battles per pairing, with the forms and moves a tamer would have at that level. 50% is average; the target is 35% to 65%.`, ''];
  lines.push(`| Style | ${cols.map((c) => `L${c.lv}`).join(' | ')} |`, `| :- | ${cols.map(() => '-:').join(' | ')} |`);
  for (const s of STYLE_IDS) lines.push(`| ${STYLES[s].name} | ${cols.map((c) => `${Math.round(c.rate[s]! * 100)}%`).join(' | ')} |`);
  lines.push(`| Turns per battle | ${cols.map((c) => c.turns.toFixed(1)).join(' | ')} |`, `| Unfinished | ${cols.map((c) => c.draws).join(' | ')} |`);
  mkdirSync('docs/balance', { recursive: true });
  writeFileSync('docs/balance/bands.md', `${lines.join('\n')}\n`);
  if (MATRIX) writeFileSync('docs/balance/bands-matrix.txt', out.join('\n'));
});
