// npx vitest run --config vitest.sim.config.ts pairs
// Lists every pair of fully grown Nixies of one playstyle whose stats are too alike (the rule tests/unit/data.test.ts
// holds them to), with the stats as the game uses them, to sheets/pairs.txt. Use it while writing new families.
import { mkdirSync, writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { SPECIES, bst } from '../../src/data/species';
import { STYLE_IDS } from '../../src/data/styles';

test('pairs', () => {
  const out: string[] = [];
  const finals = SPECIES.filter((s) => s.stage === s.stages && !s.legendary);
  for (const st of STYLE_IDS) {
    const fam = finals.filter((s) => s.style === st);
    out.push(`== ${st}`);
    for (const s of fam) out.push(`  ${s.name.padEnd(14)} ${s.base.map((v) => String(v).padStart(4)).join('')}  = ${bst(s)}`);
    for (let a = 0; a < fam.length; a++)
      for (let b = a + 1; b < fam.length; b++) {
        const d = fam[a]!.base.map((v, i) => Math.abs(v - fam[b]!.base[i]!));
        const all = d.reduce((x, y) => x + y, 0);
        const big = d.filter((v) => v >= 14).length;
        if (all < 65 || big < 2) out.push(`  TOO ALIKE ${fam[a]!.name} / ${fam[b]!.name}: ${d.join(' ')} (sum ${all}, ${big} big)`);
      }
  }
  mkdirSync('sheets', { recursive: true });
  writeFileSync('sheets/pairs.txt', `${out.join('\n')}\n`);
});
