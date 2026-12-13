// The Memorial (runs that ended), deleting a save slot, and the Double XP rule.
// A Nuzlocke or Soullocke that ends goes to the Memorial and its slot is emptied, on this device and in the cloud.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CloudProfile, CloudSave, CloudSlots } from '../../src/net/api';

const save = vi.fn();
vi.mock('../../src/net/api', () => {
  class ApiError extends Error {
    status: number;
    body: Record<string, unknown>;
    constructor(status: number, body: Record<string, unknown>) {
      super(String(body.error ?? status));
      this.status = status;
      this.body = body;
    }
  }
  return { ApiError, Api: { save: (...a: unknown[]) => save(...a) }, getToken: () => 'token', setToken: () => undefined };
});

const { ApiError } = await import('../../src/net/api');
const { MEMORIALS_MAX, addMemorials, adopt, cloud, deleteSlot, forgetMemorials, readAllLocal, readMemorials, retireRun, retireSlot, saveIsLive, saveSoon, useAccount } = await import('../../src/net/cloud');
const { G, cleanMemorial, memorialOf, migrate, newSave } = await import('../../src/game/state');
const { newSoul } = await import('../../src/game/soul');
const { hasGlyph, TINY } = await import('../../src/engine/font');

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  save.mockReset();
  forgetMemorials();
  cloud.user = null;
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('addEventListener', () => undefined);
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
  });
});

const cs = (name: string, updated: number): CloudSave => ({ v: 1, json: JSON.stringify({ ...newSave(name), updated }), updated, playMs: 0, stamps: 0, caught: 0, name });
const names = (p: CloudProfile): (string | null)[] => (p as CloudSlots).slots.map((s) => s?.name ?? null);
const user = { id: 'u1', name: 'Joe', code: 'JOE1' } as never;

/** a Nuzlocke that ended at `ended`, with one fallen Nixie */
function run(name: string, ended: number, soul = false): ReturnType<typeof memorialOf> {
  const s = newSave(name, 1, { cap: true, hard: false, nuz: true });
  s.started = ended - 1000;
  s.fallen.push({ name: 'Chipmunch', sp: 10, lv: 7, met: 'Route 1', died: 'fell to a wild Nibblit in Route 1', uid: 'x1' });
  if (soul) {
    s.soul = newSoul(true, 'run1');
    s.soul.partner = { id: 'u2', name: 'Bob' };
  }
  return memorialOf(s, 'Route 1', ended);
}

describe('the Memorial', () => {
  it('keeps what a run was: who, which kind, the challenges, the fallen, and where it ended', () => {
    const m = run('Brave', 5000);
    expect(m).toMatchObject({ name: 'Brave', look: 1, kind: 'nuz', cap: true, hard: false, where: 'Route 1', ended: 5000 });
    expect(m.fallen).toHaveLength(1);
    expect(m.partner).toBeUndefined();
    expect(run('Ann', 5000, true)).toMatchObject({ kind: 'soul', partner: 'Bob' });
    // what comes back from storage or the cloud is checked: anything else is not a memorial
    const back = cleanMemorial(JSON.parse(JSON.stringify(m)))!;
    expect({ ...back, fallen: [] }).toEqual({ ...m, fallen: [] });
    // (a gravestone keeps what is read on it, not the Nixie's id)
    expect(back.fallen).toEqual([{ name: 'Chipmunch', sp: 10, lv: 7, met: 'Route 1', died: 'fell to a wild Nibblit in Route 1' }]);
    expect(cleanMemorial(null)).toBeNull();
    expect(cleanMemorial({ name: 'x' })).toBeNull();
    expect(cleanMemorial('nope')).toBeNull();
  });

  it('lists the newest first, never the same run twice, and no more than it has room for', () => {
    expect(readMemorials()).toEqual([]);
    expect(addMemorials([run('A', 1000), run('B', 3000)])).toBe(true);
    const c = run('C', 2000);
    expect(addMemorials([c])).toBe(true);
    expect(readMemorials().map((m) => m.name)).toEqual(['B', 'C', 'A']);
    // the same run again (from the cloud, say) changes nothing
    expect(addMemorials([JSON.parse(JSON.stringify(c))])).toBe(false);
    expect(addMemorials('junk')).toBe(false);
    expect(readMemorials()).toHaveLength(3);
    // it is on the device, and read again from there
    forgetMemorials();
    expect(readMemorials().map((m) => m.name)).toEqual(['B', 'C', 'A']);
    addMemorials(Array.from({ length: MEMORIALS_MAX + 5 }, (_, k) => run(`R${k}`, 10_000 + k)));
    expect(readMemorials()).toHaveLength(MEMORIALS_MAX);
    expect(readMemorials()[0]!.name).toBe(`R${MEMORIALS_MAX + 4}`);
  });

  it('becomes one list with the account\'s when signing in, and is sent with the slots', async () => {
    addMemorials([run('Here', 1000)]);
    await useAccount({ user, rev: 1, profile: { v: 2, slots: [cs('A', 1), null, null, null, null], current: 0, memorials: [run('There', 2000), { junk: true }] } });
    expect(readMemorials().map((m) => m.name)).toEqual(['There', 'Here']);
    save.mockResolvedValue({ rev: 2 });
    adopt(newSave('Mine'), 1);
    saveSoon(true);
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const [sent] = save.mock.calls[0]! as [CloudSlots, number];
    expect((sent.memorials as { name: string }[]).map((m) => m.name)).toEqual(['There', 'Here']);
    await retireRun(run('Mine', 3000));
  });
});

describe('a run that ends', () => {
  it('goes to the Memorial and empties its slot, here and in the cloud, and nothing is saved after', async () => {
    await useAccount({ user, rev: 1, profile: { v: 2, slots: [cs('Keep', 1), null, null, null, null], current: 0 } });
    save.mockResolvedValue({ rev: 2 });
    const s = newSave('Doomed', 0, { cap: false, hard: false, nuz: true });
    adopt(s, 2);
    saveSoon(true);
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(readAllLocal()[2]?.name).toBe('Doomed');
    await retireRun(memorialOf(s, 'Route 2', 4000));
    expect(saveIsLive()).toBe(false);
    expect(readAllLocal()[2]).toBeNull();
    expect(readMemorials().map((m) => m.name)).toEqual(['Doomed']);
    const [sent] = save.mock.calls[save.mock.calls.length - 1]! as [CloudSlots, number];
    expect(names(sent)).toEqual(['Keep', null, null, null, null]);
    expect((sent.memorials as { name: string }[]).map((m) => m.name)).toEqual(['Doomed']);
    // the page being hidden after this writes nothing back into the slot
    const calls = save.mock.calls.length;
    saveSoon(true);
    await new Promise((r) => setTimeout(r, 30));
    expect(save.mock.calls.length).toBe(calls);
    expect(readAllLocal()[2]).toBeNull();
  });

  it('found on the title screen as a save marked over, is retired the same way', async () => {
    const s = newSave('Old', 0, { cap: false, hard: false, nuz: true });
    s.over = 1;
    store.set('nixies.save.v1', JSON.stringify(s));
    expect(readAllLocal()[0]?.over).toBe(1);
    await retireSlot(0, memorialOf(s, 'Home', 100));
    expect(readAllLocal()[0]).toBeNull();
    expect(readMemorials()).toHaveLength(1);
    // not signed in: nothing was sent anywhere
    expect(save).not.toHaveBeenCalled();
  });
});

describe('deleting a save slot', () => {
  it('empties it on this device and in the cloud, and leaves the others alone', async () => {
    store.set('nixies.save.v1.slot3', JSON.stringify({ ...newSave('Local3'), updated: 5 }));
    save.mockResolvedValueOnce({ rev: 5 }).mockResolvedValue({ rev: 6 });
    // (signing in moves this device's game to a slot free on both, beside the account's Three, and sends it)
    await useAccount({ user, rev: 4, profile: { v: 2, slots: [cs('One', 1), cs('Two', 2), cs('Three', 3), null, null], current: 0 } });
    expect(save).toHaveBeenCalledTimes(1);
    await deleteSlot(1);
    expect(save).toHaveBeenCalledTimes(2);
    const [sent, rev] = save.mock.calls[1]! as [CloudSlots, number];
    expect(rev).toBe(5);
    expect(names(sent)).toEqual(['One', null, 'Three', 'Local3', null]);
    expect(readAllLocal()[1]).toBeNull();
    expect(readAllLocal()[3]?.name).toBe('Local3');
    expect(cloud.rev).toBe(6);
  });

  it('when another device saved in between, keeps its slots and still deletes this one', async () => {
    await useAccount({ user, rev: 1, profile: { v: 2, slots: [cs('One', 1), cs('Two', 2), null, null, null], current: 0 } });
    save.mockRejectedValueOnce(new ApiError(409, { rev: 2, profile: { v: 2, slots: [cs('One', 1), cs('Two', 9), null, cs('Four', 8), null], current: 3 } })).mockResolvedValue({ rev: 3 });
    await deleteSlot(1);
    expect(save).toHaveBeenCalledTimes(2);
    const [again, rev] = save.mock.calls[1]! as [CloudSlots, number];
    expect(rev).toBe(2);
    expect(names(again)).toEqual(['One', null, null, 'Four', null]);
  });

  it('is refused while a game is being played', async () => {
    const s = newSave('Playing');
    adopt(s, 0);
    saveSoon(true);
    expect(readAllLocal()[0]?.name).toBe('Playing');
    await deleteSlot(0);
    expect(readAllLocal()[0]?.name).toBe('Playing');
    await retireRun(memorialOf(s, 'Home', 1));
  });
});

describe('the Double XP rule', () => {
  it('doubles experience only in a save started with it, and survives the save being read again', async () => {
    const { xpTimes, RULE_TEXT } = await import('../../src/world/rules');
    G.save = newSave('Plain');
    expect(xpTimes()).toBe(1);
    G.save = newSave('Twice', 0, { cap: false, hard: false, nuz: true, xp2: true });
    expect(xpTimes()).toBe(2);
    const again = migrate(JSON.parse(JSON.stringify(G.save)))!;
    expect(again.rules).toEqual({ cap: false, hard: false, nuz: true, xp2: true });
    // a save without it has no such key at all (older saves read back exactly as they were)
    expect(migrate(JSON.parse(JSON.stringify(newSave('Plain'))))!.rules).toEqual({ cap: false, hard: false, nuz: false });
    for (const ch of RULE_TEXT.xp2.name + RULE_TEXT.xp2.text) expect(hasGlyph(ch), `"${ch}"`).toBe(true);
    for (const ch of RULE_TEXT.xp2.short) expect(ch === ' ' || hasGlyph(ch, TINY), `"${ch}"`).toBe(true);
  });
});

describe('what the new screens say', () => {
  it('uses only letters the fonts have', async () => {
    const { OVER_TEXT } = await import('../../src/scenes/funeral');
    const { SOUL_TEXT } = await import('../../src/scenes/soul');
    const { SLOT_TEXT } = await import('../../src/scenes/title');
    const hello = { t: 'soul', v: 1, id: 'x', fresh: true, name: 'Josephine', cap: true, hard: false, xp2: true, cakes: true, nodeath: true, fc: '1234' };
    const lines: string[] = [];
    for (const group of [OVER_TEXT, SOUL_TEXT, SLOT_TEXT]) {
      for (const v of Object.values(group)) lines.push(typeof v === 'string' ? v : (v as (a: never, b: never) => string)((group === SOUL_TEXT && v === SOUL_TEXT.offer ? hello : group === SLOT_TEXT ? 3 : 'Josephine') as never, 'Joe, 2 stamps' as never));
    }
    for (const s of lines) for (const ch of s) expect(hasGlyph(ch), `"${ch}" in "${s}"`).toBe(true);
    // the ones drawn in the tiny font
    for (const s of [SOUL_TEXT.slotHint, SOUL_TEXT.code, SOUL_TEXT.gateQuit, SOUL_TEXT.gateSure, SOUL_TEXT.tellNew, SOUL_TEXT.reminder(false), SOUL_TEXT.reminder(true), SOUL_TEXT.noFriends, SOUL_TEXT.tellBack('Josephine'), SOUL_TEXT.findBack('Josephine'), SLOT_TEXT.loadHint])
      for (const ch of s.toUpperCase()) expect(ch === ' ' || hasGlyph(ch, TINY), `"${ch}" in "${s}"`).toBe(true);
  });
});
