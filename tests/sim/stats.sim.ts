// npm run stats: writes docs/stats.md, the base stats of every Nixie (see tests/statsdoc.ts)
import { test } from 'vitest';
import { writeFileSync } from 'node:fs';
import { STATS_DOC, statsDoc } from '../statsdoc';

test('stats', () => {
  writeFileSync(STATS_DOC, statsDoc());
});
