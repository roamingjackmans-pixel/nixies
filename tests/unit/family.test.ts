// One of each family (2026-12-09): no team holds two Nixies of one evolution line. The party you walk with, every
// saved party, a Nixie caught, hatched or traded in, a save from before the rule, and a Soullocke's shared team.
import { beforeEach, describe, expect, it } from 'vitest';
import { sid, species } from '../../src/data/species';
import { hasGlyph } from '../../src/engine/font';
import { makeNixie, nameOf } from '../../src/game/calc';
import { makeActive, seatsNeeded, setSeat, whyNotActive } from '../../src/game/parties';
import { Rng } from '../../src/game/rng';
import { newSoul, reconcile, stateOf, take, theirKin, unsettled } from '../../src/game/soul';
import { G, SAVE_VERSION, addNixie, familyOf, fillParty, kin, kinText, migrate, newSave, whyPen, type Fallen, type Save } from '../../src/game/state';
import type { Nixie } from '../../src/game/types';

const rng = new Rng(91);
const make = (name: string, lv = 20): Nixie => makeNixie(sid(name), lv, rng, { glitter: 0 });
/** the form a Nixie grows into */
const grown = (name: string, lv = 30): Nixie => makeNixie(species(sid(name)).evo!.to, lv, rng, { glitter: 0 });
const uids = (ns: Nixie[]): string[] => ns.map((x) => x.uid);
const rest = (n: Nixie): Fallen => ({ name: nameOf(n), sp: n.sp, lv: n.lv, met: 'somewhere', died: n.dead ?? 'fell', uid: n.uid });

let s: Save;
beforeEach(() => {
  s = newSave('Joe');
  G.save = s;
});

describe('one of each family', () => {
  it('every form of a line is one family, and the dead are not counted', () => {
    const a = make('Dillow');
    const b = grown('Dillow');
    expect(familyOf(a)).toBe(familyOf(b));
    expect(familyOf(a)).not.toBe(familyOf(make('Chipmunch')));
    expect(kin([a], b)).toBe(a);
    expect(kin([a], b, a)).toBeUndefined();
    a.dead = 'fell';
    expect(kin([a], b)).toBeUndefined();
  });

  it('a newcomer of a family the party has goes to the Play Pen, and says why', () => {
    const dillow = make('Dillow');
    expect(addNixie(dillow)).toBe('party');
    const dillamo = grown('Dillow');
    expect(addNixie(dillamo)).toBe('pen');
    expect(whyPen(dillamo)).toContain('one of each family');
    expect(addNixie(make('Chipmunch'))).toBe('party');
    expect(addNixie(make('Dillow'))).toBe('pen');
    expect(s.party).toHaveLength(2);
    expect(s.pen).toHaveLength(2);
    for (const t of [whyPen(dillamo), kinText(dillamo, dillow)]) for (const ch of t) expect(hasGlyph(ch), t).toBe(true);
  });

  it('a party needs four families, or every family you have if fewer', () => {
    s.party.push(make('Dillow'), make('Chipmunch'));
    s.pen.push(grown('Dillow'), make('Dillow'), grown('Chipmunch'));
    expect(seatsNeeded(s)).toBe(2);
    s.pen.push(make('Axolittle'));
    expect(seatsNeeded(s)).toBe(3);
  });

  it('a saved party takes one of each family: refused with the reason, but a family member may take its own seat', () => {
    const [a, b, c] = [make('Dillow'), make('Chipmunch'), make('Axolittle')];
    const d = grown('Dillow');
    s.party.push(a, b, c);
    s.pen.push(d);
    setSeat(s, 1, 4, a);
    setSeat(s, 1, 4, b);
    expect(setSeat(s, 1, 4, d)).toContain('one of each family');
    expect(s.parties[1]!.uids).toEqual(uids([a, b]));
    // the Dillamo in the Dillow's own seat is fine
    expect(setSeat(s, 1, 0, d)).toBe('');
    expect(s.parties[1]!.uids).toEqual(uids([d, b]));
    // a saved party with two of a family (an older save, say) cannot go out
    s.parties[2]!.uids = uids([a, d, b]);
    expect(whyNotActive(s, 2)).toContain('are one family');
    expect(whyNotActive(s, 1)).not.toContain('family');
  });

  it('the strongest of a family the party lacks fills a seat, and only of a family it lacks', () => {
    s.party.push(make('Dillow'));
    s.pen.push(grown('Dillow', 50), make('Chipmunch', 10), make('Axolittle', 30));
    const joined = fillParty(s, 1);
    expect(joined.map((n) => species(n.sp).name)).toEqual(['Axolittle']);
    fillParty(s);
    expect(s.party.map((n) => species(n.sp).name)).toEqual(['Dillow', 'Axolittle', 'Chipmunch']);
  });

  it('a save from before the rule: the second of a family leaves the party, another family takes its seat', () => {
    const [a, d, b, c] = [make('Dillow'), grown('Dillow'), make('Chipmunch'), make('Axolittle')];
    const [low, high] = [make('Melancollie', 10), make('Toadstool', 40)];
    s.party.push(a, d, b, c);
    s.pen.push(low, high, make('Dillow'));
    s.parties[0]!.uids = uids(s.party);
    s.parties[3]!.uids = uids([a, d, low]);
    const raw = JSON.parse(JSON.stringify(s)) as Save;
    raw.v = 11;
    const up = migrate(raw)!;
    expect(up.v).toBe(SAVE_VERSION);
    expect(uids(up.party)).toEqual(uids([a, b, c, high]));
    expect(up.pen.map((n) => n.uid)).toContain(d.uid);
    expect(up.parties[0]!.uids).toEqual(uids(up.party));
    expect(up.parties[3]!.uids).toEqual(uids([a, low]));
    // a party that was short on purpose is left as it was
    const t = newSave('Two');
    t.party.push(make('Dillow'), make('Chipmunch'));
    t.pen.push(make('Axolittle'));
    const r2 = JSON.parse(JSON.stringify(t)) as Save;
    r2.v = 11;
    expect(migrate(r2)!.party).toHaveLength(2);
  });

  it('making a saved party active keeps the rule (it was checked before it went in)', () => {
    const [a, b, c, e] = [make('Dillow'), make('Chipmunch'), make('Axolittle'), make('Toadstool')];
    const d = grown('Dillow');
    s.party.push(a, b, c, e);
    s.pen.push(d);
    s.parties[1]!.uids = uids([d, b, c, e]);
    expect(whyNotActive(s, 1)).toBe('');
    makeActive(s, 1);
    expect(s.party.filter((n) => familyOf(n) === familyOf(a))).toEqual([d]);
  });
});

describe('one of each family in a Soullocke', () => {
  let host: Save;
  let guest: Save;
  const nix = (name: string, area: string): Nixie => {
    const n = make(name, 12);
    n.area = area;
    return n;
  };
  beforeEach(() => {
    host = newSave('Ann', 0, { cap: false, hard: false, nuz: true });
    host.soul = { ...newSoul(true, 'run1'), partner: { id: 'u2', name: 'Bob' } };
    guest = newSave('Bob', 0, { cap: false, hard: false, nuz: true });
    guest.soul = { ...newSoul(false, 'run1'), partner: { id: 'u1', name: 'Ann' } };
  });

  it('each side tells the other the family of its Nixie from every area', () => {
    guest.pen.push(nix('Dillow', 'route1'), nix('Chipmunch', 'route2'));
    take(host, stateOf(guest));
    expect(host.soul!.lines).toEqual({ route1: familyOf(guest.pen[0]!), route2: familyOf(guest.pen[1]!) });
    // an evolution keeps its family: the line heard stays true
    expect(theirKin(host.soul!, ['route1', 'route2'], 'route1')).toBeUndefined();
  });

  it("the host's empty seats are filled only where neither side would have two of a family", () => {
    // Ann: Dillow (starter), then a Chipmunch and an Axolittle. Bob: Chipmunch (starter), a Dillow, a Chipmunch.
    host.party.push(nix('Dillow', 'starter'));
    host.pen.push(nix('Chipmunch', 'route1'), nix('Axolittle', 'route2'));
    guest.party.push(nix('Chipmunch', 'starter'));
    guest.pen.push(nix('Dillow', 'route1'), grown('Chipmunch'));
    guest.pen[1]!.area = 'route2';
    for (let i = 0; i < 4; i++) {
      take(guest, stateOf(host));
      reconcile(guest, rest);
      take(host, stateOf(guest));
      reconcile(host, rest);
    }
    // route2 would give Bob two Chipmunch: it stays in the pen on both sides
    expect(host.party.map((n) => n.area)).toEqual(['starter', 'route1']);
    expect(guest.party.map((n) => n.area)).toEqual(['starter', 'route1']);
    expect(unsettled(host)).toBe(false);
    // and a saved party of those areas cannot go out
    host.parties[1]!.uids = uids([host.party[0]!, host.pen[0]!]);
    expect(whyNotActive(host, 1)).toContain("Bob's Nixies");
  });
});
