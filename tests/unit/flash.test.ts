import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FLASH_MODS, flashJson } from '../../src/flash/mods';

describe('FlashGames', () => {
  it('public/flash.json matches the modifiers the game supports', () => {
    const file = JSON.parse(readFileSync('public/flash.json', 'utf8'));
    expect(file).toEqual(JSON.parse(JSON.stringify(flashJson())));
  });
  it('has at least eight modifiers, and every exclusion is mutual and real', () => {
    expect(FLASH_MODS.length).toBeGreaterThanOrEqual(8);
    const ids = new Set(FLASH_MODS.map((m) => m.id));
    expect(ids.size).toBe(FLASH_MODS.length);
    for (const m of FLASH_MODS) for (const x of m.excludes ?? []) {
      expect(ids.has(x), `${m.id} excludes ${x}`).toBe(true);
      expect(FLASH_MODS.find((o) => o.id === x)!.excludes ?? [], `${x} should exclude ${m.id}`).toContain(m.id);
    }
  });
});
