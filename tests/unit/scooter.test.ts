// Mom's scooter: hold B to scoot, or always on with B held to walk (src/engine/scooter.ts), kept on the device.
import { afterEach, describe, expect, it } from 'vitest';

const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Pick<Storage, 'getItem' | 'setItem'> }).localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => void store.set(k, v),
};

describe('the scooter setting', () => {
  afterEach(() => store.clear());

  it('holds B to scoot until set otherwise, and always on swaps B to walking', async () => {
    const { scooterMode, scooting, setScooterMode } = await import('../../src/engine/scooter');
    expect(scooterMode()).toBe('hold');
    expect(scooting(true)).toBe(true);
    expect(scooting(false)).toBe(false);
    setScooterMode('always');
    expect(store.get('nixies.scooter.v1')).toBe('always');
    expect(scooting(true)).toBe(false);
    expect(scooting(false)).toBe(true);
    setScooterMode('hold');
    expect(scooting(false)).toBe(false);
  });

  it('the Settings row and the scooter text fit the font', async () => {
    const { hasGlyph } = await import('../../src/engine/font');
    const { SCOOTER_TEXT, SETTINGS_TEXT } = await import('../../src/scenes/title');
    const { ITEMS } = await import('../../src/data/items');
    for (const ch of Object.values(SCOOTER_TEXT).join('') + SETTINGS_TEXT.note + ITEMS.scooter!.desc) expect(hasGlyph(ch), ch).toBe(true);
  });
});
