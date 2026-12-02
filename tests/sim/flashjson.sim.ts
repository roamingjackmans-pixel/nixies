// npx vitest run --config vitest.sim.config.ts flashjson : rewrites public/flash.json from src/flash/mods.ts
import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { flashJson } from '../../src/flash/mods';

test('flashjson', () => {
  writeFileSync('public/flash.json', `${JSON.stringify(flashJson(), null, 2)}\n`);
});
