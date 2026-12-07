// npx vitest run --config vitest.sim.config.ts overlap
// How alike the learnsets of one playstyle's families are (the owner, 2026-12-06: almost no overlap). For every two
// families of a style: the moves both learn, and of those the ones they learn within five levels of each other.
// Writes docs/balance/overlap.md.
import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { MOVES } from '../../src/data/moves';
import { SPECIES } from '../../src/data/species';
import { STYLES, STYLE_IDS } from '../../src/data/styles';
import type { Species } from '../../src/game/types';

/** a family's moves and the level each is learned at (starting moves at 1) */
export function learnset(s: Species): Map<string, number> {
  const out = new Map<string, number>();
  for (const m of s.start) out.set(m, 1);
  for (const [lv, m] of s.learn) if (!out.has(m)) out.set(m, lv);
  return out;
}

test('overlap', () => {
  const lines = ['# How alike each playstyle\'s families are', '', 'For every two families of a style: shared moves (any level) and close ones (learned within five levels of each other), as a share of the smaller learnset. "Any"-style basics are left out.', '', '| Style | Families | Shared moves (mean / worst) | Close (mean / worst) |', '| :- | -: | -: | -: |'];
  let worstClose = 0;
  for (const st of STYLE_IDS) {
    const fams = SPECIES.filter((s) => s.style === st && s.stage === 1);
    const sets = fams.map((s) => new Map([...learnset(s)].filter(([m]) => MOVES[m]!.style !== 'any')));
    let n = 0, shared = 0, close = 0, wShared = 0, wClose = 0;
    for (let i = 0; i < sets.length; i++)
      for (let j = i + 1; j < sets.length; j++) {
        const a = sets[i]!, b = sets[j]!;
        let sh = 0, cl = 0;
        for (const [m, lv] of a) if (b.has(m)) {
          sh++;
          if (Math.abs(b.get(m)! - lv) <= 5) cl++;
        }
        const size = Math.min(a.size, b.size);
        n++;
        shared += sh / size;
        close += cl / size;
        wShared = Math.max(wShared, sh / size);
        wClose = Math.max(wClose, cl / size);
      }
    worstClose = Math.max(worstClose, wClose);
    const pct = (v: number): string => `${Math.round(v * 100)}%`;
    lines.push(`| ${STYLES[st].name} | ${fams.length} | ${pct(shared / n)} / ${pct(wShared)} | ${pct(close / n)} / ${pct(wClose)} |`);
  }
  writeFileSync('docs/balance/overlap.md', `${lines.join('\n')}\n`);
  console.log(lines.join('\n'));
});

test('shortfall', async () => {
  const { buildLearnsets } = await import('../../src/data/learnsets');
  const { LINES, SIG_MOVES } = await import('../../src/data/species');
  const report = { short: {} as Record<string, number> };
  buildLearnsets(LINES, SIG_MOVES, report);
  const rows = Object.entries(report.short).sort();
  writeFileSync('docs/balance/shortfall.txt', rows.map(([k, v]) => `${k}: ${v}`).join('\n') + `\ntotal ${rows.reduce((a, [, v]) => a + v, 0)}\n`);
});
