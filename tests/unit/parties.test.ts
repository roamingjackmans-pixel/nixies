// Saved parties (src/game/parties.ts): ten teams at the Play Pen, a Nixie in as many as you like, one of them the
// party you walk with; switching keeps the party rules (always four once you have four, the dead laid to rest), and
// old saves come up to date.
import { describe, expect, it } from 'vitest';
import { sid } from '../../src/data/species';
import { hasGlyph } from '../../src/engine/font';
import { makeNixie } from '../../src/game/calc';
import { clearSeat, fillFromParty, findNixie, makeActive, partyName, renameParty, seats, seatsNeeded, setSeat, tidyParties, whyNotActive } from '../../src/game/parties';
import { Rng } from '../../src/game/rng';
import { PARTIES, SAVE_VERSION, migrate, newSave, type Save } from '../../src/game/state';
import type { Nixie } from '../../src/game/types';

const rng = new Rng(77);
const make = (name: string, lv = 20): Nixie => makeNixie(sid(name), lv, rng, { glitter: 0 });

/** the owner's example: Poison in the party, Fawnd and Chickpea in the pen */
function poison(): { s: Save; n: Record<string, Nixie> } {
  const s = newSave('Joe');
  const n = Object.fromEntries(['Toadstool', 'Rattlynx', 'Hissyfit', 'Blightnewt', 'Fawnd', 'Chickpea'].map((x) => [x, make(x)]));
  s.party.push(n.Toadstool!, n.Rattlynx!, n.Hissyfit!, n.Blightnewt!);
  s.pen.push(n.Fawnd!, n.Chickpea!);
  return { s, n };
}
const uids = (ns: Nixie[]): string[] => ns.map((x) => x.uid);

describe('saved parties', () => {
  it('a new game has ten, all called Party n, and the first is the one you walk with', () => {
    const s = newSave('Joe');
    expect(s.parties).toHaveLength(PARTIES);
    expect(s.active).toBe(0);
    expect(s.parties.map((_, k) => partyName(s, k))).toEqual(['Party 1', 'Party 2', 'Party 3', 'Party 4', 'Party 5', 'Party 6', 'Party 7', 'Party 8', 'Party 9', 'Party 10']);
    // the active party is the party itself
    const { s: p, n } = poison();
    expect(seats(p, 0).map((x) => x.n)).toEqual([n.Toadstool, n.Rattlynx, n.Hissyfit, n.Blightnewt]);
  });

  it('the same Nixie can be in two parties, and making one active swaps with the pen in its order', () => {
    const { s, n } = poison();
    renameParty(s, 0, 'Poison');
    for (const x of ['Toadstool', 'Rattlynx', 'Fawnd', 'Chickpea']) setSeat(s, 1, 4, n[x]!);
    renameParty(s, 1, 'Poi Tri');
    // nothing moves until it is made active
    expect(uids(s.party)).toEqual(uids([n.Toadstool!, n.Rattlynx!, n.Hissyfit!, n.Blightnewt!]));
    expect(whyNotActive(s, 1)).toBe('');
    // the pen's Nixies are rested; the ones going in are healed
    n.Hissyfit!.hp = 1;
    expect(makeActive(s, 1)).toEqual([]);
    expect(s.active).toBe(1);
    expect(s.party).toEqual([n.Toadstool, n.Rattlynx, n.Fawnd, n.Chickpea]);
    expect(s.pen).toEqual([n.Hissyfit, n.Blightnewt]);
    expect(n.Hissyfit!.hp).toBeGreaterThan(1);
    expect(s.parties[0]).toEqual({ name: 'Poison', uids: uids([n.Toadstool!, n.Rattlynx!, n.Hissyfit!, n.Blightnewt!]) });
    // and back
    makeActive(s, 0);
    expect(s.party).toEqual([n.Toadstool, n.Rattlynx, n.Hissyfit, n.Blightnewt]);
    expect(s.pen).toEqual([n.Fawnd, n.Chickpea]);
    expect(s.parties[1]!.uids).toEqual(uids([n.Toadstool!, n.Rattlynx!, n.Fawnd!, n.Chickpea!]));
  });

  it('in the League a team swapped out keeps its wounds, so swapping back and forth heals nobody', () => {
    const { s, n } = poison();
    for (const x of ['Toadstool', 'Rattlynx', 'Fawnd', 'Chickpea']) setSeat(s, 1, 4, n[x]!);
    n.Hissyfit!.hp = 1;
    n.Toadstool!.hp = 2;
    makeActive(s, 1, false);
    makeActive(s, 0, false);
    expect(n.Hissyfit!.hp).toBe(1);
    expect(n.Toadstool!.hp).toBe(2);
  });

  it('an older save has no League teams; numbers that are not parties are dropped', () => {
    const s = newSave('Joe');
    expect(migrate(JSON.parse(JSON.stringify(s)))!.league).toBeUndefined();
    const t = { ...newSave('Ann'), league: [2, 2, 5, 11, -1, 1.5, 7] };
    expect(migrate(JSON.parse(JSON.stringify(t)))!.league).toEqual([2, 5, 7]);
  });

  it('the party and pen arrays are changed in place (a scene may hold on to them)', () => {
    const { s, n } = poison();
    const party = s.party;
    const pen = s.pen;
    for (const x of ['Fawnd', 'Chickpea', 'Hissyfit', 'Blightnewt']) setSeat(s, 2, 4, n[x]!);
    makeActive(s, 2);
    expect(s.party).toBe(party);
    expect(s.pen).toBe(pen);
    expect(party).toEqual([n.Fawnd, n.Chickpea, n.Hissyfit, n.Blightnewt]);
  });

  it('seats: fill an empty one, replace one, change places, take one out; never the same Nixie twice, never five', () => {
    const { s, n } = poison();
    setSeat(s, 1, 4, n.Fawnd!);
    setSeat(s, 1, 4, n.Fawnd!);
    expect(s.parties[1]!.uids).toEqual([n.Fawnd!.uid]);
    setSeat(s, 1, 4, n.Toadstool!);
    setSeat(s, 1, 0, n.Chickpea!);
    expect(s.parties[1]!.uids).toEqual(uids([n.Chickpea!, n.Toadstool!]));
    setSeat(s, 1, 0, n.Toadstool!);
    expect(s.parties[1]!.uids).toEqual(uids([n.Toadstool!, n.Chickpea!]));
    for (const x of ['Rattlynx', 'Hissyfit', 'Blightnewt']) setSeat(s, 1, 4, n[x]!);
    expect(s.parties[1]!.uids).toHaveLength(4);
    clearSeat(s, 1, 1);
    expect(s.parties[1]!.uids).toEqual(uids([n.Toadstool!, n.Rattlynx!, n.Hissyfit!]));
    // the active party is never changed this way (the Play Pen's swaps do that, and it never shrinks)
    setSeat(s, 0, 0, n.Fawnd!);
    clearSeat(s, 0, 0);
    tidyParties(s);
    expect(s.parties[0]!.uids).toEqual(uids(s.party));
  });

  it('a saved party can be filled from the party you walk with (not the dead), and the active one is never changed so', () => {
    const { s, n } = poison();
    n.Hissyfit!.dead = 'fell in a test';
    fillFromParty(s, 4);
    expect(s.parties[4]!.uids).toEqual(uids([n.Toadstool!, n.Rattlynx!, n.Blightnewt!]));
    fillFromParty(s, 0);
    tidyParties(s);
    expect(s.parties[0]!.uids).toEqual(uids(s.party));
  });

  it('a party that cannot field four is refused, with the reason', () => {
    const { s, n } = poison();
    expect(whyNotActive(s, 0)).toContain('already your party');
    expect(whyNotActive(s, 3)).toContain('nobody in it yet');
    setSeat(s, 3, 4, n.Fawnd!);
    setSeat(s, 3, 4, n.Chickpea!);
    expect(whyNotActive(s, 3)).toBe('Party 4 needs four Nixies. A party is always four once you have four.');
    // fewer than four Nixies in all: a party holding every one of them will do
    const t = newSave('Ann');
    const a = make('Fawnd');
    const b = make('Chickpea');
    t.party.push(a, b);
    expect(seatsNeeded(t)).toBe(2);
    setSeat(t, 1, 4, b);
    expect(whyNotActive(t, 1)).toContain('needs two');
    setSeat(t, 1, 4, a);
    expect(whyNotActive(t, 1)).toBe('');
    makeActive(t, 1);
    expect(t.party).toEqual([b, a]);
  });

  it('a Nixie at the Daycare stays in its parties, but the party cannot go out without it', () => {
    const { s, n } = poison();
    for (const x of ['Toadstool', 'Rattlynx', 'Fawnd', 'Chickpea']) setSeat(s, 1, 4, n[x]!);
    s.pen.splice(s.pen.indexOf(n.Fawnd!), 1);
    s.daycare.pair.push(n.Fawnd!);
    tidyParties(s);
    expect(seats(s, 1).map((x) => x.at)).toEqual(['party', 'party', 'daycare', 'pen']);
    expect(whyNotActive(s, 1)).toBe('Fawnd is staying at the Daycare.');
    expect(findNixie(s, n.Fawnd!.uid)?.at).toBe('daycare');
  });

  it('a Nixie that leaves the save (traded, let go, laid to rest) leaves every saved party it was in', () => {
    const { s, n } = poison();
    for (const k of [1, 2]) for (const x of ['Fawnd', 'Chickpea', 'Toadstool']) setSeat(s, k, 4, n[x]!);
    // let go from the pen
    s.pen.splice(s.pen.indexOf(n.Chickpea!), 1);
    // traded away from the party: another takes its place
    s.party[0] = make('Hissyfit');
    tidyParties(s);
    expect(s.parties[1]!.uids).toEqual([n.Fawnd!.uid]);
    expect(s.parties[2]!.uids).toEqual([n.Fawnd!.uid]);
    expect(s.parties[0]!.uids).toEqual(uids(s.party));
  });

  it('Nuzlocke: a dead Nixie cannot go out in another party, and the dead who leave are handed back to be laid to rest', () => {
    const { s, n } = poison();
    s.rules.nuz = true;
    n.Rattlynx!.dead = 'fell in a test';
    n.Rattlynx!.hp = 0;
    for (const x of ['Toadstool', 'Rattlynx', 'Fawnd', 'Chickpea']) setSeat(s, 1, 4, n[x]!);
    expect(whyNotActive(s, 1)).toContain('Rattlynx has died');
    for (const x of ['Toadstool', 'Hissyfit', 'Fawnd', 'Chickpea']) setSeat(s, 2, 4, n[x]!);
    expect(whyNotActive(s, 2)).toBe('');
    const dead = makeActive(s, 2);
    expect(dead).toEqual([n.Rattlynx]);
    // the dead one is in neither the party nor the pen, and so in no saved party
    expect(s.pen).toEqual([n.Blightnewt]);
    expect(s.parties.some((p) => p.uids.includes(n.Rattlynx!.uid))).toBe(false);
    // the dead never count towards the four a party needs
    expect(seatsNeeded(s)).toBe(4);
  });

  it('Soullocke: one waiting for its soul partner blocks a party, and is not counted in the four it needs', () => {
    const { s, n } = poison();
    const blocked = (x: Nixie): string => (x === n.Fawnd ? 'Fawnd waits.' : '');
    for (const x of ['Toadstool', 'Rattlynx', 'Fawnd', 'Chickpea']) setSeat(s, 1, 4, n[x]!);
    expect(whyNotActive(s, 1, blocked)).toBe('Fawnd waits.');
    expect(seatsNeeded(s, blocked)).toBe(4);
    const t = newSave('Ann');
    const a = make('Fawnd');
    const b = make('Chickpea');
    const c = make('Toadstool');
    t.party.push(a, b);
    t.pen.push(c);
    expect(seatsNeeded(t, (x) => (x === c ? 'waits' : ''))).toBe(2);
  });

  it('names: up to twelve letters the font has, and Party n again for its own number or nothing', () => {
    const s = newSave('Joe');
    renameParty(s, 2, '  Poi Tri  ');
    expect(partyName(s, 2)).toBe('Poi Tri');
    renameParty(s, 2, 'The Very Long Name');
    expect(partyName(s, 2)).toBe('The Very Lon');
    renameParty(s, 2, 'Party 3');
    expect(s.parties[2]!.name).toBe('');
    renameParty(s, 2, 'Zoë');
    for (const ch of partyName(s, 2)) expect(hasGlyph(ch), ch).toBe(true);
    for (let k = 0; k < PARTIES; k++) for (const ch of partyName(s, k).toUpperCase()) expect(hasGlyph(ch), ch).toBe(true);
  });

  it('an old save gets ten parties with its own party as Party 1, and a bad one is cleaned', () => {
    const { s, n } = poison();
    const old = JSON.parse(JSON.stringify(s)) as Record<string, unknown>;
    delete old.parties;
    delete old.active;
    old.v = 7;
    const m = migrate(old)!;
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.active).toBe(0);
    expect(m.parties).toHaveLength(PARTIES);
    expect(m.parties[0]!.uids).toEqual(uids([n.Toadstool!, n.Rattlynx!, n.Hissyfit!, n.Blightnewt!]));
    expect(m.parties.slice(1).every((p) => p.name === '' && !p.uids.length)).toBe(true);
    // nonsense in a save: too many, bad names, a uid twice, too many in one, the active one out of range
    const bad = JSON.parse(JSON.stringify(s)) as Record<string, unknown>;
    bad.parties = [{ name: 'Ok\u0001Name', uids: ['a', 'a', 'b', 'c', 'd', 'e', 7] }, null, 'x', ...Array(20).fill({ name: 5 })];
    bad.active = 42;
    const c = migrate(bad)!;
    expect(c.parties).toHaveLength(PARTIES);
    expect(c.parties[0]).toEqual({ name: 'OkName', uids: uids(s.party) });
    expect(c.parties[1]).toEqual({ name: '', uids: [] });
    expect(c.active).toBe(0);
    // a saved party's uids that are nowhere in the save are dropped when the parties are tidied
    c.parties[1]!.uids = ['nobody', n.Fawnd!.uid];
    tidyParties(c);
    expect(c.parties[1]!.uids).toEqual([n.Fawnd!.uid]);
  });
});
