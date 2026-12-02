// npm run balance: pits the ten playstyles against each other and writes docs/balance/report.md.
// Each style fields teams of four fully grown Nixies of that style (legendaries left out), level 50, played by the
// best AI on both sides. The owner's target: every style's overall win rate within 30% of the average.
import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { SPECIES, bst } from '../../src/data/species';
import { STYLES, STYLE_IDS } from '../../src/data/styles';
import { autoBattle } from '../../src/game/autoplay';
import type { BattlerInit } from '../../src/game/battle';
import { makeNixie, toBattler } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import type { StyleId } from '../../src/game/types';
import { availableAt, formAt } from '../../src/world/trainers';

const GAMES = Number(process.env.GAMES ?? 40);
const LV = Number(process.env.LV ?? 50);

function team(style: StyleId, rng: Rng): BattlerInit[] {
  // the forms a tamer would have at this level: fully grown at 50, younger below
  const pool = SPECIES.filter((s) => s.style === style && s.stage === 1 && !s.legendary && availableAt(s, LV)).map((s) => formAt(s, LV));
  const picks = rng.shuffle([...pool]).slice(0, 4);
  return picks.map((s) => toBattler(makeNixie(s.id, LV, rng, { iv: 15 })));
}

test('balance', () => {
  const rng = new Rng(20261201);
  const wins: Record<string, Record<string, number>> = {};
  const turns: number[] = [];
  let draws = 0;
  for (const a of STYLE_IDS) {
    wins[a] = {};
    for (const b of STYLE_IDS) wins[a]![b] = 0;
  }
  for (let i = 0; i < STYLE_IDS.length; i++)
    for (let j = i + 1; j < STYLE_IDS.length; j++) {
      const a = STYLE_IDS[i]!;
      const b = STYLE_IDS[j]!;
      for (let g = 0; g < GAMES; g++) {
        // swap sides half the time so going "first" in the state never favours a style
        const flip = g % 2 === 1;
        const ta = team(a, rng);
        const tb = team(b, rng);
        const r = flip ? autoBattle(tb, ta, rng.int(1e9), 'ace', 100) : autoBattle(ta, tb, rng.int(1e9), 'ace', 100);
        turns.push(r.turns);
        const aWon = r.winner === (flip ? 1 : 0);
        if (r.winner < 0) {
          draws++;
          wins[a]![b]! += 0.5;
          wins[b]![a]! += 0.5;
        } else if (aWon) wins[a]![b]!++;
        else wins[b]![a]!++;
      }
    }
  const overall = STYLE_IDS.map((s) => {
    const total = STYLE_IDS.reduce((acc, o) => acc + (o === s ? 0 : wins[s]![o]!), 0);
    return { s, rate: total / (GAMES * (STYLE_IDS.length - 1)) };
  });
  const lines: string[] = [];
  lines.push('# Playstyle balance', '', `Teams of four fully grown Nixies of one style, level ${LV}, best AI on both sides, ${GAMES} battles per pairing.`, '');
  lines.push(`Average battle: ${(turns.reduce((a, b) => a + b, 0) / turns.length).toFixed(1)} turns. Unfinished battles (100 turns): ${draws}.`, '');
  lines.push('## Overall win rate (target: 35% to 65%)', '', '| Style | Win rate | Relative to average |', '| :- | -: | -: |');
  for (const o of [...overall].sort((x, y) => y.rate - x.rate)) lines.push(`| ${STYLES[o.s].name} | ${(o.rate * 100).toFixed(1)}% | ${((o.rate / 0.5) * 100 - 100 >= 0 ? '+' : '')}${((o.rate / 0.5) * 100 - 100).toFixed(0)}% |`);
  lines.push('', '## Pairings (row beats column, % of battles)', '', `| | ${STYLE_IDS.map((s) => STYLES[s].name.slice(0, 5)).join(' | ')} |`, `| :- | ${STYLE_IDS.map(() => '-:').join(' | ')} |`);
  for (const a of STYLE_IDS) lines.push(`| ${STYLES[a].name} | ${STYLE_IDS.map((b) => (a === b ? '-' : `${Math.round((wins[a]![b]! / GAMES) * 100)}`)).join(' | ')} |`);
  lines.push('', '## Stat totals of fully grown Nixies by style', '', '| Style | Lowest | Highest |', '| :- | -: | -: |');
  for (const s of STYLE_IDS) {
    const t = SPECIES.filter((x) => x.style === s && x.stage === x.stages && !x.legendary).map(bst);
    lines.push(`| ${STYLES[s].name} | ${Math.min(...t)} | ${Math.max(...t)} |`);
  }
  mkdirSync('docs/balance', { recursive: true });
  writeFileSync(LV === 50 ? 'docs/balance/report.md' : `docs/balance/report-lv${LV}.md`,`${lines.join('\n')}\n`);
  console.log(lines.slice(0, 20 + STYLE_IDS.length * 2).join('\n'));
  // the owner's rule: every style within 30% of the average (level 50 only; the other levels are in bands.md)
  if (LV === 50 && !process.env.NO_ASSERT) for (const o of overall) {
    expect(o.rate, o.s).toBeGreaterThan(0.35);
    expect(o.rate, o.s).toBeLessThan(0.65);
  }
});
