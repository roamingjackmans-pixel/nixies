// node scripts/apply-tune.mjs : writes the powers suggested by the auto-tuner (docs/balance/autotune.json, from
// `npx vitest run --config vitest.sim.config.ts autotune`) into src/data/moves.ts.
import { readFileSync, writeFileSync } from 'node:fs';

const tune = JSON.parse(readFileSync('docs/balance/autotune.json', 'utf8'));
let src = readFileSync('src/data/moves.ts', 'utf8');
let n = 0;
for (const [id, pow] of Object.entries(tune)) {
  // P('id', 'Name', 'style', tier, POWER, ...
  const re = new RegExp(`^([PS]\\('${id}', (?:'[^']*'|"[^"]*"), '[a-z]+', \\d, )(\\d+)`, 'm');
  if (!re.test(src)) throw new Error(`move ${id} not found`);
  src = src.replace(re, (_all, head) => `${head}${pow}`);
  n++;
}
writeFileSync('src/data/moves.ts', src);
console.log(`${n} powers updated`);
