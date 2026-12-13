// The cloud copy with five slots: a save from before the slots comes back as slot 1, what goes out is one bundle of
// all five (the slot being played, plus the newest copy of every other), and when another device saved in between,
// its other slots are kept and this one is sent again.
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
const { adopt, claimSlot, cloud, leaveGame, saveSoon, useAccount } = await import('../../src/net/cloud');
const { newSave } = await import('../../src/game/state');

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  save.mockReset();
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
  });
});

const cs = (name: string, updated: number): CloudSave => ({ v: 1, json: JSON.stringify({ ...newSave(name), updated }), updated, playMs: 0, stamps: 0, caught: 0, name });
const names = (p: CloudProfile): (string | null)[] => (p as CloudSlots).slots.map((s) => s?.name ?? null);
const user = { id: 'u1', name: 'Joe', code: 'JOE1' } as never;

describe('the cloud bundle', () => {
  it('reads a save from before the slots as slot 1, and sends all five slots together', async () => {
    const got = await useAccount({ user, rev: 3, profile: cs('Cloudy', 5) });
    expect(got.map((s) => s?.name ?? null)).toEqual(['Cloudy', null, null, null, null]);
    // this device has slot 4; the game played is a new one in slot 2
    store.set('nixies.save.v1.slot4', JSON.stringify({ ...newSave('Local4'), updated: 7 }));
    save.mockResolvedValue({ rev: 4 });
    adopt(newSave('Play'), 1);
    saveSoon(true);
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const [sent, rev] = save.mock.calls[0]! as [CloudProfile, number];
    expect(rev).toBe(3);
    expect((sent as CloudSlots).v).toBe(2);
    expect((sent as CloudSlots).current).toBe(1);
    expect(names(sent)).toEqual(['Cloudy', 'Play', null, 'Local4', null]);
    // a bundle has no top-level save, so a copy of the game from before the slots sees none instead of a wrong one
    expect('json' in sent).toBe(false);
    await vi.waitFor(() => expect(cloud.rev).toBe(4));
    await leaveGame();
  });

  it('when another device saved in between, keeps its other slots and sends again', async () => {
    await useAccount({ user, rev: 1, profile: { v: 2, slots: [cs('A', 1), null, null, null, null], current: 0 } });
    save.mockRejectedValueOnce(new ApiError(409, { rev: 2, profile: { v: 2, slots: [cs('A', 1), null, cs('Other3', 9), null, null], current: 2 } })).mockResolvedValue({ rev: 3 });
    adopt(newSave('Mine'), 4);
    saveSoon(true);
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    const [again, rev] = save.mock.calls[1]! as [CloudProfile, number];
    expect(rev).toBe(2);
    expect(names(again)).toEqual(['A', null, 'Other3', null, 'Mine']);
    await leaveGame();
  });

  it('does not overwrite a newer copy of the slot being played that another device sent', async () => {
    await useAccount({ user, rev: 1, profile: null });
    const later = cs('Theirs', Date.now() + 60_000);
    save.mockRejectedValueOnce(new ApiError(409, { rev: 2, profile: { v: 2, slots: [later, null, null, null, null], current: 0 } }));
    adopt(newSave('Mine'), 0);
    saveSoon(true);
    await vi.waitFor(() => expect(cloud.status).toBe('error'));
    await new Promise((r) => setTimeout(r, 50));
    expect(save).toHaveBeenCalledTimes(1);
    cloud.user = null;
    await leaveGame();
  });
});

describe('signing in after playing without an account', () => {
  const local = (k: number, name: string, updated: number): ReturnType<typeof newSave> => {
    const s = { ...newSave(name), updated };
    store.set(k === 0 ? 'nixies.save.v1' : `nixies.save.v1.slot${k + 1}`, JSON.stringify(s));
    return s;
  };

  it("puts this device's saves into the account right away, beside the account's own", async () => {
    local(0, 'Guest', 50);
    local(2, 'Guest3', 60);
    save.mockResolvedValue({ rev: 8 });
    const got = await useAccount({ user, rev: 7, profile: { v: 2, slots: [null, cs('Acct2', 9), null, null, null], current: 1 } });
    expect(save).toHaveBeenCalledTimes(1);
    const [sent, rev] = save.mock.calls[0]! as [CloudProfile, number];
    expect(rev).toBe(7);
    expect(names(sent)).toEqual(['Guest', 'Acct2', 'Guest3', null, null]);
    expect(got.map((s) => s?.name ?? null)).toEqual(['Guest', 'Acct2', 'Guest3', null, null]);
    expect(cloud.rev).toBe(8);
  });

  it('a different game in the same slot moves to a free one; neither is lost', async () => {
    local(0, 'Guest', 50);
    store.set('nixies.save.last', '0');
    save.mockResolvedValue({ rev: 2 });
    const got = await useAccount({ user, rev: 1, profile: { v: 2, slots: [cs('Acct1', 99), null, null, null, null], current: 0 } });
    expect(got.map((s) => s?.name ?? null)).toEqual(['Acct1', 'Guest', null, null, null]);
    expect(JSON.parse(store.get('nixies.save.v1.slot2')!).name).toBe('Guest');
    expect(store.has('nixies.save.v1')).toBe(false);
    expect(store.get('nixies.save.last')).toBe('1');
  });

  it('the same game keeps the newer copy, and sends nothing when the account is up to date', async () => {
    const mine = local(0, 'Same', 50);
    const theirs: CloudSave = { v: 1, json: JSON.stringify({ ...mine, updated: 80 }), updated: 80, playMs: 0, stamps: 0, caught: 0, name: 'Same' };
    await useAccount({ user, rev: 1, profile: { v: 2, slots: [theirs, null, null, null, null], current: 0 } });
    expect(save).not.toHaveBeenCalled();
    store.clear();
    local(0, 'Same', 90);
    save.mockResolvedValue({ rev: 2 });
    await useAccount({ user, rev: 1, profile: { v: 2, slots: [{ ...theirs, json: JSON.stringify({ ...mine, updated: 80 }) }, null, null, null, null], current: 0 } });
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('with all five slots taken on both, a different game goes to slot 5 (only one of them)', async () => {
    local(0, 'Dev1', 50);
    save.mockResolvedValue({ rev: 2 });
    const full = [cs('A1', 9), cs('A2', 9), cs('A3', 9), cs('A4', 9), cs('A5', 9)];
    const got = await useAccount({ user, rev: 1, profile: { v: 2, slots: full, current: 0 } });
    expect(got.map((x) => x?.name ?? null)).toEqual(['A1', 'A2', 'A3', 'A4', 'Dev1']);
    expect(store.has('nixies.save.v1')).toBe(false);
    expect(JSON.parse(store.get('nixies.save.v1.slot5')!).name).toBe('Dev1');
  });

  it('playing a save while signed in: a free slot, the same game, or else slot 5', async () => {
    save.mockResolvedValue({ rev: 2 });
    const acct1 = cs('A1', 9);
    await useAccount({ user, rev: 1, profile: { v: 2, slots: [acct1, null, cs('A3', 9), null, null], current: 0 } });
    // the account has nothing in slot 2: it stays there
    const two = newSave('Two');
    expect(await claimSlot(two, 1)).toBe(1);
    // a different game in the account's slot 1: it moves to the first slot free on both (slot 2 is this device's)
    const mine = local(0, 'Mine', 50);
    local(1, 'Dev2', 50);
    expect(await claimSlot(mine, 0)).toBe(3);
    expect(JSON.parse(store.get('nixies.save.v1.slot4')!).name).toBe('Mine');
    expect(store.has('nixies.save.v1')).toBe(false);
    // the account's own game stays where it is
    const a1 = JSON.parse((acct1 as { json: string }).json);
    expect(await claimSlot(a1, 0)).toBe(0);
    // nothing free on either: slot 5
    local(4, 'Dev5', 50);
    local(3, 'Dev4', 50);
    local(2, 'Dev3', 50);
    expect(await claimSlot(newSave('Late'), 0)).toBe(4);
    expect(JSON.parse(store.get('nixies.save.v1.slot5')!).name).toBe('Late');
    // not signed in: wherever it was
    cloud.user = null;
    expect(await claimSlot(newSave('Guest'), 0)).toBe(0);
  });

  it("signing in mid-game (the Friend Desk) keeps the account's other slots in the bundle", async () => {
    await useAccount({ user: null as never, rev: 0, profile: null });
    cloud.user = null;
    adopt(newSave('Playing'), 0);
    save.mockResolvedValue({ rev: 4 });
    await useAccount({ user, rev: 3, profile: { v: 2, slots: [null, null, cs('Acct3', 9), null, null], current: 2 } });
    await vi.waitFor(() => expect(save).toHaveBeenCalled());
    const [sent] = save.mock.calls.at(-1)! as [CloudProfile, number];
    expect(names(sent)).toEqual(['Playing', null, 'Acct3', null, null]);
    await leaveGame();
  });
});

describe('the size of the cloud bundle', () => {
  it('five full slots (500 Nixies in the pen, 4 in the party, the whole Nixipedia) go out gzipped, well under 400 KB', async () => {
    const { makeNixie } = await import('../../src/game/calc');
    const { Rng } = await import('../../src/game/rng');
    const { SPECIES } = await import('../../src/data/species');
    const { PEN_MAX } = await import('../../src/game/state');
    const rng = new Rng(7);
    const full = (name: string, updated: number): ReturnType<typeof newSave> => {
      const s = newSave(name);
      const mk = (k: number): ReturnType<typeof makeNixie> => {
        const n = makeNixie(SPECIES[k % SPECIES.length]!.id, 30 + (k % 40), rng);
        n.nick = `Nick${k}`;
        return n;
      };
      s.party = [0, 1, 2, 3].map(mk);
      s.pen = Array.from({ length: PEN_MAX }, (_, k) => mk(k + 4));
      s.seen = SPECIES.map((x) => x.id);
      s.caught = SPECIES.map((x) => x.id);
      for (let i = 0; i < 400; i++) s.flags[`story_flag_${i}`] = 1;
      s.updated = updated;
      return s;
    };
    for (let i = 1; i < 5; i++) store.set(i === 0 ? 'nixies.save.v1' : `nixies.save.v1.slot${i + 1}`, JSON.stringify(full(`Slot${i + 1}`, i)));
    save.mockResolvedValue({ rev: 2 });
    // (signing in sends this device's four at once)
    await useAccount({ user, rev: 1, profile: null });
    expect(save).toHaveBeenCalledTimes(1);
    const playing = full('Slot1', 10);
    adopt(playing, 0);
    saveSoon(true);
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    const [sent, rev] = save.mock.calls[1]! as [CloudSlots, number];
    const plain = JSON.stringify(playing).length;
    const body = JSON.stringify({ profile: sent, rev }).length;
    // each full save is tens of KB as text; all five together, gzipped, stay far below the server's 400 KB
    expect(plain).toBeGreaterThan(50_000);
    // (about 147 KB with 500 in every pen: under half the server's limit)
    expect(body).toBeLessThan(200_000);
    for (const s of sent.slots) {
      expect(typeof s?.z).toBe('string');
      expect(s && 'json' in s).toBe(false);
    }
    // and they come back whole
    const back = await useAccount({ user, rev: 2, profile: sent });
    expect(back.map((s) => s?.name)).toEqual(['Slot1', 'Slot2', 'Slot3', 'Slot4', 'Slot5']);
    expect(back.every((s) => s!.pen.length === PEN_MAX && s!.party.length === 4)).toBe(true);
    expect(back[0]!.pen[7]!.nick).toBe('Nick11');
    await leaveGame();
  });
});
