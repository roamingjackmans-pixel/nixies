// npx vitest run --config vitest.sim.config.ts learnsets
// Writes src/data/learnsets.gen.ts: every family's own learnset (data/learnsets.ts builds them), frozen, so tuning a
// move's power later does not shuffle who learns what. Rerun after adding moves or families, then rerun `overlap`.
import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { buildLearnsets } from '../../src/data/learnsets';
import { LINES, SIG_MOVES } from '../../src/data/species';

test('learnsets', () => {
  const sets = buildLearnsets(LINES, SIG_MOVES);
  const rows = LINES.map((l, i) => `  ${JSON.stringify(l.forms[0]!.name)}: { start: ${JSON.stringify(sets[i]!.start)}, learn: ${JSON.stringify(sets[i]!.learn)} },`);
  writeFileSync('src/data/learnsets.gen.ts', `// Written by tests/sim/learnsets.sim.ts (data/learnsets.ts picks them): every family's own moves, by its first form.\n// Do not edit by hand; rerun the sim.\nexport const LEARNSETS: Record<string, { start: string[]; learn: [number, string][] }> = {\n${rows.join('\n')}\n};\n`);
});
