// docs/stats.md must say what the game really uses: after any change to stats or their tuning, run `npm run stats`.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { STATS_DOC, statsDoc } from '../statsdoc';

describe('docs/stats.md', () => {
  it('matches the base stats in the game data (run `npm run stats` to rewrite it)', () => {
    expect(readFileSync(STATS_DOC, 'utf8').replace(/\r\n/g, '\n')).toBe(statsDoc());
  });
});
