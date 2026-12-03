// Five save slots: the save from before them is slot 1, each slot writes only itself, Continue remembers the slot
// played last, nothing is written once you quit to the title, and the cloud keeps all five in one bundle.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { hasGlyph, TINY } from '../../src/engine/font';
import { G, newSave } from '../../src/game/state';
import type { CloudSave } from '../../src/net/api';
import { SLOTS, adopt, lastSlot, leaveGame, newer, readAllLocal, readLocal, saveSoon, slotsOf } from '../../src/net/cloud';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
  });
});

const cs = (name: string, updated: number): CloudSave => ({ v: 1, json: JSON.stringify({ ...newSave(name), updated }), updated, playMs: 0, stamps: 0, caught: 0, name });

describe('save slots on this device', () => {
  it('the save from before there were slots is slot 1, and Continue starts there', () => {
    store.set('nixies.save.v1', JSON.stringify(newSave('Old')));
    expect(readLocal(0)?.name).toBe('Old');
    const all = readAllLocal();
    expect(all).toHaveLength(SLOTS);
    expect(all.slice(1)).toEqual([null, null, null, null]);
    expect(lastSlot()).toBe(0);
  });

  it('playing slot 3 writes slot 3 only and remembers it; after quitting nothing more is written', async () => {
    store.set('nixies.save.v1', JSON.stringify(newSave('Old')));
    const one = store.get('nixies.save.v1');
    adopt(newSave('Three'), 2);
    saveSoon();
    expect(readLocal(2)?.name).toBe('Three');
    expect(store.get('nixies.save.v1')).toBe(one);
    expect(lastSlot()).toBe(2);
    await leaveGame();
    const kept = store.get('nixies.save.v1.slot3');
    G.save.name = 'Changed';
    saveSoon();
    expect(store.get('nixies.save.v1.slot3')).toBe(kept);
  });
});

describe('the cloud bundle', () => {
  it('reads a save from before the slots as slot 1, and a bundle slot by slot', () => {
    const a = cs('A', 1);
    expect(slotsOf(a)).toEqual([a, null, null, null, null]);
    const b = cs('B', 2);
    expect(slotsOf({ v: 2, slots: [null, b, null, a, null], current: 1 })).toEqual([null, b, null, a, null]);
    expect(slotsOf(null)).toEqual([null, null, null, null, null]);
    // junk in a slot is no save
    expect(slotsOf({ v: 2, slots: [{ nope: 1 } as unknown as CloudSave, b], current: 0 })).toEqual([null, b, null, null, null]);
  });

  it('keeps the later copy of a slot', () => {
    const a = cs('A', 1);
    const b = cs('B', 2);
    expect(newer(a, b)).toBe(b);
    expect(newer(b, a)).toBe(b);
    expect(newer(null, a)).toBe(a);
    expect(newer(a, undefined)).toBe(a);
  });
});

describe('the slot screens', () => {
  it('use only letters the fonts have', async () => {
    const { SLOT_TEXT } = await import('../../src/scenes/title');
    const lines = Object.values(SLOT_TEXT).map((v) => (typeof v === 'string' ? v : (v as (a: never, b: never) => string)(3 as never, 'Joe, 2 stamps' as never)));
    for (const s of lines) for (const ch of s) expect(hasGlyph(ch), `"${ch}" in "${s}"`).toBe(true);
    // the hints and each slot's stats line are in the tiny font
    for (const s of [SLOT_TEXT.loadHint, SLOT_TEXT.newHint, '1 STAMP   0 NIXIES   0H 00M', '8 STAMPS   153 NIXIES   12H 34M'])
      for (const ch of s) expect(ch === ' ' || hasGlyph(ch, TINY), `"${ch}" in "${s}"`).toBe(true);
  });
});
