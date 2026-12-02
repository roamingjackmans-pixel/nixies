// node scripts/apply-tune.mjs : writes what the auto-tuner suggests (docs/balance/autotune.json, from
// `npx vitest run --config vitest.sim.config.ts autotune`) into the source: attack powers in src/data/moves.ts, and
// the STYLE_TUNE and GROWTH_TUNE tables in src/data/styles.ts.
import { readFileSync, writeFileSync } from 'node:fs';

const tune = JSON.parse(readFileSync('docs/balance/autotune.json', 'utf8'));

let moves = readFileSync('src/data/moves.ts', 'utf8');
let n = 0;
for (const [id, pow] of Object.entries(tune.pow ?? {})) {
  // P('id', 'Name', 'style', tier, POWER, ...
  const re = new RegExp(`^([PS]\\('${id}', (?:'[^']*'|"[^"]*"), '[a-z]+', \\d, )(\\d+)`, 'm');
  if (!re.test(moves)) throw new Error(`move ${id} not found`);
  moves = moves.replace(re, (_all, head) => `${head}${pow}`);
  n++;
}
writeFileSync('src/data/moves.ts', moves);
console.log(`${n} powers updated`);

let styles = readFileSync('src/data/styles.ts', 'utf8');
for (const [key, rows] of [['style', tune.style], ['growth', tune.growth]]) {
  if (!rows) continue;
  const a = styles.indexOf(`// tune:${key}-begin`);
  const b = styles.indexOf(`// tune:${key}-end`);
  if (a < 0 || b < 0) throw new Error(`no tune:${key} markers in styles.ts`);
  let block = styles.slice(a, b);
  for (const [style, values] of Object.entries(rows)) {
    const re = new RegExp(`^(  ${style}: )\\[[^\\]]*\\]`, 'm');
    if (!re.test(block)) throw new Error(`no ${style} row in the ${key} table`);
    block = block.replace(re, (_all, head) => `${head}[${values.join(', ')}]`);
  }
  styles = styles.slice(0, a) + block + styles.slice(b);
  console.log(`${key} table updated`);
}
writeFileSync('src/data/styles.ts', styles);
