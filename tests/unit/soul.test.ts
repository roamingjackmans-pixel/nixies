// Soullocke (src/game/soul.ts): two saves tied area by area. Soul partners, shared deaths, areas lost for both, and
// the joined player's party following the host's, all as pure code on two saves that "talk" by passing their state.
import { beforeEach, describe, expect, it } from 'vitest';
import { hasGlyph } from '../../src/engine/font';
import { makeNixie, maxHp, nameOf } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import { STARTER, cleanSoul, cleanState, linked, nameTaken, newSoul, reconcile, shareNames, shut, stateOf, take, unsettled, type Effect } from '../../src/game/soul';
import { G, PARTY_MAX, SAVE_VERSION, addNixie, migrate, newSave, type Fallen, type Save } from '../../src/game/state';
import type { Nixie } from '../../src/game/types';
import { EXTRA_RARE, getMap } from '../../src/world/maps';
import { fallenOf, markDead, recordArea, soulAreaName, whyNot, wildAreas, wildChance, wildTable } from '../../src/world/rules';

const rng = new Rng(11);
let host: Save;
let guest: Save;

/** a Nixie from an area */
const nix = (area: string, sp = 10, lv = 12): Nixie => {
  const n = makeNixie(sp, lv, rng);
  n.area = area;
  return n;
};
const rest = (n: Nixie): Fallen => ({ name: `sp${n.sp}`, sp: n.sp, lv: n.lv, met: 'somewhere', died: n.dead ?? 'fell', uid: n.uid, ...(n.area ? { area: n.area } : {}) });

/** each side hears the other and settles, until nothing changes any more; returns everything that happened */
function sync(): { host: Effect[]; guest: Effect[] } {
  const out = { host: [] as Effect[], guest: [] as Effect[] };
  for (let i = 0; i < 6; i++) {
    const names = JSON.stringify([host.soul!.called, guest.soul!.called]);
    take(guest, stateOf(host));
    renamed.push(...shareNames(guest, true));
    const g = reconcile(guest, rest);
    take(host, stateOf(guest));
    renamed.push(...shareNames(host, true));
    const h = reconcile(host, rest);
    out.guest.push(...g);
    out.host.push(...h);
    if (!g.length && !h.length && names === JSON.stringify([host.soul!.called, guest.soul!.called])) return out;
  }
  throw new Error('the two saves never settled');
}
const areasOf = (s: Save): string[] => s.party.map((n) => n.area!);
/** every Nixie that sync() renamed to its pair's name, with what it was called before */
let renamed: { n: Nixie; was: string }[] = [];
/** as the game does when a Nixie is named at the moment it is befriended (scenes/soul.ts soulName) */
const named = (s: Save, area: string, name: string, sp = 10): Nixie => {
  const n = nix(area, sp);
  n.nick = s.soul!.called[area] ??= name;
  return n;
};

beforeEach(() => {
  renamed = [];
  host = newSave('Ann', 0, { cap: false, hard: false, nuz: true });
  host.soul = { ...newSoul(true, 'run1'), partner: { id: 'u2', name: 'Bob' } };
  guest = newSave('Bob', 0, { cap: false, hard: false, nuz: true });
  guest.soul = { ...newSoul(false, 'run1'), partner: { id: 'u1', name: 'Ann' } };
});

describe('soul partners', () => {
  it('the starter is in the party at once; anything else waits in the pen for its partner', () => {
    G.save = host;
    expect(addNixie(nix(STARTER, 1))).toBe('party');
    expect(addNixie(nix('route1'))).toBe('pen');
    expect(linked(host.soul!, STARTER)).toBe(true);
    expect(linked(host.soul!, 'route1')).toBe(false);
    // nothing to do yet: the partner has no Nixie from Route 1
    sync();
    expect(areasOf(host)).toEqual([STARTER]);
    expect(host.pen).toHaveLength(1);
    expect(unsettled(host)).toBe(false);
  });

  it('once both have befriended one in an area, both join the parties: the host leads, the joined player follows', () => {
    host.party = [nix(STARTER, 1)];
    guest.party = [nix(STARTER, 4)];
    host.pen = [nix('route1', 10)];
    sync();
    expect(areasOf(host)).toEqual([STARTER]);
    guest.pen = [nix('route1', 13)];
    take(host, stateOf(guest));
    expect(unsettled(host)).toBe(true);
    const fx = sync();
    expect(fx.host.map((e) => e.t)).toEqual(['joined']);
    expect(fx.guest.map((e) => e.t)).toEqual(['joined']);
    expect(areasOf(host)).toEqual([STARTER, 'route1']);
    expect(areasOf(guest)).toEqual([STARTER, 'route1']);
    expect(host.pen).toEqual([]);
    expect(guest.pen).toEqual([]);
  });

  it('a full party stays as it is: linked Nixies wait in the pen until the host swaps them in', () => {
    const keys = [STARTER, 'route1', 'route2', 'mulchwood', 'route3'];
    host.party = keys.slice(0, 4).map((a) => nix(a));
    guest.party = keys.slice(0, 4).map((a) => nix(a));
    host.pen = [nix('route3')];
    guest.pen = [nix('route3')];
    sync();
    expect(host.party).toHaveLength(PARTY_MAX);
    expect(host.pen).toHaveLength(1);
    expect(linked(host.soul!, 'route3')).toBe(true);
  });
});

describe('shared deaths', () => {
  beforeEach(() => {
    host.party = [nix(STARTER, 1), nix('mulchwood', 10)];
    guest.party = [nix(STARTER, 4), nix('mulchwood', 13)];
    sync();
  });

  it('when a Nixie dies, the partner\'s Nixie from the same area dies too, and nobody else', () => {
    G.save = host;
    host.party[1]!.hp = 0;
    expect(markDead('fell to a wild Nibblit in Mulchwood')).toHaveLength(1);
    const fx = sync();
    expect(fx.guest).toHaveLength(1);
    expect(fx.guest[0]).toMatchObject({ t: 'died' });
    const theirs = guest.party[1]!;
    expect(theirs.hp).toBe(0);
    expect(theirs.dead).toMatch(/^died with Ann's \w+, its soul partner$/);
    expect(guest.party[0]!.dead).toBeUndefined();
    expect(host.party[0]!.dead).toBeUndefined();
    // it stays in the party (its moves stay in the deck) until the host swaps it out
    expect(areasOf(guest)).toEqual([STARTER, 'mulchwood']);
    // hearing it again changes nothing
    expect(sync()).toEqual({ host: [], guest: [] });
  });

  it('it works the other way round, and a death is not forgotten when an older state is heard later', () => {
    const before = stateOf(guest);
    G.save = guest;
    guest.party[0]!.hp = 0;
    markDead('fell to Brenda in Pebblebrook');
    sync();
    expect(host.party[0]!.dead).toContain('Bob\'s');
    take(host, before);
    expect(host.soul!.theirs[STARTER]).toBe('dead');
    expect(shut(host.soul!, STARTER)).toBe(true);
  });

  it('a partner that was waiting in the pen is laid to rest there and then', () => {
    host.pen = [nix('route2', 16)];
    guest.pen = [nix('route2', 19)];
    host.party.push(nix('a'), nix('b'));
    guest.party.push(nix('a'), nix('b'));
    sync();
    expect(areasOf(host)).not.toContain('route2');
    // (a pen Nixie cannot fall in battle; this is the host burying one that was swapped out dead)
    host.pen[0]!.dead = 'fell';
    host.fallen.push(rest(host.pen.splice(0, 1)[0]!));
    const fx = sync();
    expect(fx.guest[0]).toMatchObject({ t: 'died' });
    expect((fx.guest[0] as { fallen?: Fallen }).fallen?.area).toBe('route2');
    expect(guest.pen).toEqual([]);
    expect(guest.fallen.map((f) => f.area)).toEqual(['route2']);
  });

  it('the gravestone of a soul-bound Nixie remembers its area, so the partner hears of it after it is buried', () => {
    G.save = host;
    const n = host.party[1]!;
    n.hp = 0;
    markDead('fell');
    const f = fallenOf(n);
    expect(f.area).toBe('mulchwood');
    host.party.splice(1, 1);
    host.fallen.push(f);
    expect(stateOf(host).marks.mulchwood).toBe('dead');
    expect(stateOf(host).names.mulchwood).toBe(f.name);
  });
});

describe('an area lost for both', () => {
  it('when one player\'s one chance is lost, the other\'s Nixie from that area is let go', () => {
    host.party = [nix(STARTER, 1)];
    guest.party = [nix(STARTER, 4)];
    host.pen = [nix('route1', 10)];
    G.save = guest;
    recordArea('route1', 13, 'got away');
    expect(stateOf(guest).marks.route1).toBe('lost');
    const fx = sync();
    expect(fx.host).toEqual([{ t: 'gone', n: expect.objectContaining({ area: 'route1' }) }]);
    expect(host.pen).toEqual([]);
    expect(host.soul!.gone.route1).toBe(1);
    // and the host's side says so from now on
    expect(stateOf(host).marks.route1).toBe('lost');
  });

  it('a player who has not been there yet gets no chance there', () => {
    G.save = host;
    recordArea('route2', 16, 'fainted');
    sync();
    G.save = guest;
    expect(wildChance('route2', 19)).toBe('shut');
    expect(wildChance('route1', 19)).toBe('first');
    // (said under the Bag in the battle, not at every wild Nixie)
    for (const line of [whyNot('shut', 'route2'), whyNot('dupe', 'route2'), whyNot('done', 'route2')]) {
      expect(line).toContain('No befriending');
      for (const ch of line) expect(hasGlyph(ch), `"${ch}"`).toBe(true);
    }
    expect(whyNot('shut', 'route2')).toContain('Ann has no Nixie from here');
    expect(whyNot('done', 'route2')).toContain('Route 2');
    // the partner's dead Good Boy shuts yours too, though a legendary is otherwise free
    guest.soul!.theirs.legend150 = 'dead';
    expect(wildChance('route1', 150, true, 'legend150')).toBe('shut');
    expect(wildChance('route1', 151, true, 'legend151')).toBe('free');
  });
});

describe('soul partners share a name', () => {
  it('whoever befriends one in an area first names the pair, and the other is given the name', () => {
    host.pen.push(named(host, 'route1', 'Bub'));
    sync();
    // Bob's game knows the name before he has been there, so he is not asked: his is Bub the moment it is his
    expect(guest.soul!.called.route1).toBe('Bub');
    const his = named(guest, 'route1', 'Something Else', 13);
    expect(his.nick).toBe('Bub');
    guest.pen.push(his);
    sync();
    expect(renamed).toEqual([]);
    expect([nameOf(host.party[0] ?? host.pen[0]!), nameOf(guest.party[0] ?? guest.pen[0]!)]).toEqual(['Bub', 'Bub']);
    // the joined player being first works the same way round
    guest.pen.push(named(guest, 'route2', 'Zed'));
    sync();
    expect(named(host, 'route2', 'Other').nick).toBe('Zed');
  });

  it('both naming theirs before either hears: the host\u2019s name stands, and the other Nixie is renamed'.replace('\u2019', "'"), () => {
    host.pen.push(named(host, 'route1', 'Bub'));
    guest.pen.push(named(guest, 'route1', 'Zed', 13));
    sync();
    expect(host.soul!.called.route1).toBe('Bub');
    expect(guest.soul!.called.route1).toBe('Bub');
    expect(renamed.map((r) => [r.was, r.n.nick])).toEqual([['Zed', 'Bub']]);
    expect(guest.party.concat(guest.pen).map((n) => nameOf(n))).toEqual(['Bub']);
    // and it stays so however often they talk
    renamed = [];
    sync();
    expect(renamed).toEqual([]);
  });

  it('a name another pair has is taken, whatever its capitals', () => {
    host.soul!.called = { route1: 'Bub', route2: 'Zed' };
    expect(nameTaken(host.soul!, 'route3', 'bub')).toBe(true);
    expect(nameTaken(host.soul!, 'route3', ' ZED ')).toBe(true);
    expect(nameTaken(host.soul!, 'route3', 'Bubbles')).toBe(false);
    // (its own name is not somebody else's)
    expect(nameTaken(host.soul!, 'route1', 'Bub')).toBe(false);
  });

  it('a run from before names were shared: nicknames become the pairs\u2019 names, and the rest take the host\u2019s kind'.replaceAll('\u2019', "'"), () => {
    // route1: only Bob gave a nickname. route2: both did. route3: neither did.
    const a1 = nix('route1', 10);
    const a2 = nix('route2', 13);
    const a3 = nix('route3', 16);
    const b1 = nix('route1', 19);
    const b2 = nix('route2', 22);
    const b3 = nix('route3', 25);
    b1.nick = 'Pip';
    a2.nick = 'Hers';
    b2.nick = 'His';
    host.party.push(a1, a2, a3);
    guest.party.push(b1, b2, b3);
    for (const a of ['route1', 'route2', 'route3']) host.soul!.theirs[a] = guest.soul!.theirs[a] = 'has';
    // as each game starts, before it has heard the other
    expect(shareNames(host)).toEqual([]);
    expect(shareNames(guest)).toEqual([]);
    expect(host.soul!.called).toEqual({ route2: 'Hers' });
    expect(guest.soul!.called).toEqual({ route1: 'Pip', route2: 'His' });
    const kind = nameOf(a3);
    sync();
    expect([a1, a2, a3].map((n) => n.nick)).toEqual(['Pip', 'Hers', kind]);
    expect([b1, b2, b3].map((n) => n.nick)).toEqual(['Pip', 'Hers', kind]);
    expect(renamed.map((r) => r.n)).toEqual(expect.arrayContaining([a1, b2, b3]));
    expect(host.soul!.called).toEqual(guest.soul!.called);
    // the save file keeps them
    expect(migrate(JSON.parse(JSON.stringify(guest)))!.soul!.called).toEqual(guest.soul!.called);
    // and a Soullocke save written before this has an empty list, not a missing one
    const old = JSON.parse(JSON.stringify(host));
    delete old.soul.called;
    expect(migrate(old)!.soul!.called).toEqual({});
  });
});

describe('tall grass in the first two towns', () => {
  it('is there in a Soullocke only, and each town is an area of its own', () => {
    for (const id of ['dozewater', 'pebblebrook']) {
      G.save = host;
      // (Route 1's, but its extra rare, which is Route 1's alone)
      expect(wildTable(getMap(id), false)).toEqual(wildTable(getMap('route1'), false)!.filter((s) => s.w !== EXTRA_RARE));
      expect(wildTable(getMap(id), true)).toBeUndefined();
      expect(wildChance(id, 19)).toBe('first');
      expect(soulAreaName(id)).toBe(getMap(id).name);
      G.save = newSave('Solo');
      expect(wildTable(getMap(id), false)).toBeUndefined();
    }
    // the Tamer Card's list of areas has them in a Soullocke, in the order you travel
    expect(wildAreas(true).slice(0, 3)).toEqual(['dozewater', 'route1', 'pebblebrook']);
    expect(wildAreas()).not.toContain('dozewater');
    expect(wildAreas()).not.toContain('pebblebrook');
    expect(wildAreas(true).length).toBe(wildAreas().length + 2);
  });
});

describe('the same team of four', () => {
  beforeEach(() => {
    const keys = [STARTER, 'route1', 'route2', 'mulchwood'];
    host.party = keys.map((a) => nix(a));
    guest.party = keys.map((a) => nix(a));
    host.pen = [nix('route3'), nix('seacave1')];
    guest.pen = [nix('seacave1'), nix('route3')];
    sync();
  });

  it('a swap the host makes at the Play Pen happens to the Nixies from the same areas on the joined save', () => {
    // the host: Route 2 out, the Sea Cave in
    const [a] = host.party.splice(2, 1, host.pen[1]!);
    host.pen[1] = a!;
    const seatOf = guest.party.findIndex((n) => n.area === 'route2');
    guest.party[seatOf]!.hp = 1;
    const fx = sync();
    expect(fx.guest).toHaveLength(1);
    expect(fx.guest[0]).toMatchObject({ t: 'swapped', n: { area: 'seacave1' }, out: { area: 'route2' } });
    expect(areasOf(guest).sort()).toEqual(areasOf(host).sort());
    // it took the same seat, and the one that left is fed in the pen
    expect(guest.party[seatOf]!.area).toBe('seacave1');
    const left = guest.pen.find((n) => n.area === 'route2')!;
    expect(left.hp).toBe(maxHp(left));
    expect(guest.pen.map((n) => n.area).sort()).toEqual(['route2', 'route3']);
  });

  it('a dead Nixie that is swapped out is laid to rest on both saves', () => {
    G.save = host;
    host.party[1]!.hp = 0;
    markDead('fell to a wild Nibblit in Route 1');
    sync();
    // the host lays it to rest and brings Route 3 in
    const dead = host.party[1]!;
    host.party[1] = host.pen.splice(0, 1)[0]!;
    host.fallen.push(rest(dead));
    const fx = sync();
    expect(fx.guest[0]).toMatchObject({ t: 'swapped', n: { area: 'route3' }, out: { area: 'route1' } });
    expect((fx.guest[0] as { fallen?: Fallen }).fallen?.area).toBe('route1');
    expect(guest.fallen).toHaveLength(1);
    expect(guest.pen.map((n) => n.area)).toEqual(['seacave1']);
    expect(areasOf(guest).sort()).toEqual(areasOf(host).sort());
  });

  it('the joined player keeps their own order, and their party is left alone while the host has no Nixie yet', () => {
    guest.party.reverse();
    const order = areasOf(guest);
    sync();
    expect(areasOf(guest)).toEqual(order);
    // (a host with nobody at all: a save that has not picked its starter yet)
    host.party = [];
    host.pen = [];
    sync();
    expect(areasOf(guest)).toEqual(order);
  });
});

describe('No deaths (Rules.nodeath)', () => {
  beforeEach(() => {
    host.rules.nodeath = true;
    guest.rules.nodeath = true;
    for (const s of [host, guest]) for (const [k, area] of [STARTER, 'route1', 'route2', 'route3'].entries()) s.party.push(nix(area, k + 1));
    sync();
  });

  it('a Nixie that falls in a battle does not die, and knocks out its soul partner once', () => {
    G.save = host;
    const n = host.party[1]!;
    n.hp = 0;
    // it fell twice in that battle (revived in between), and once more in the next
    expect(markDead('fell', [n.uid, n.uid])).toEqual([]);
    expect(n.dead).toBeUndefined();
    expect(host.soul!.kos).toEqual({ route1: 2 });
    expect(stateOf(host).kos).toEqual({ route1: 2 });
    const fx = sync();
    expect(fx.guest).toEqual([{ t: 'fainted', n: guest.party[1] }]);
    expect(guest.party[1]!.hp).toBe(0);
    expect(guest.party[1]!.dead).toBeUndefined();
    // the partner's knocked-out Nixie is not counted as a faint of theirs: nothing comes back
    expect(fx.host).toEqual([]);
    expect(guest.soul!.kos).toEqual({});
    // healed, it is not knocked out again by the same faint, however often it is heard
    guest.party[1]!.hp = maxHp(guest.party[1]!);
    expect(sync().guest).toEqual([]);
    expect(unsettled(guest)).toBe(false);
    // a new faint is felt
    markDead('fell', [n.uid]);
    expect(unsettled(guest)).toBe(false);
    take(guest, stateOf(host));
    expect(unsettled(guest)).toBe(true);
    expect(reconcile(guest, rest)).toEqual([{ t: 'fainted', n: guest.party[1] }]);
  });

  it('an older copy of the count does not undo a faint, and a count that is not a whole number is not believed', () => {
    G.save = host;
    markDead('fell', [host.party[2]!.uid]);
    sync();
    take(guest, { kos: { route2: 0 } });
    expect(guest.soul!.theirKos).toEqual({ route2: 1 });
    expect(cleanState({ kos: { route1: 1.5, route2: -1, 'bad key!': 3, route3: 2 } }).kos).toEqual({ route3: 2 });
  });

  it('a whole party knocked out is not the end, and nothing is laid to rest', () => {
    G.save = guest;
    markDead('fell', guest.party.map((n) => n.uid));
    for (const n of guest.party) n.hp = 0;
    sync();
    expect(host.party.every((n) => n.hp === 0 && !n.dead)).toBe(true);
    expect(host.fallen).toEqual([]);
    expect(host.soul!.over).toBeUndefined();
  });

  it('a save keeps the rule and its counts, and the rule needs a Soullocke', () => {
    host.soul!.kos = { route1: 3 };
    host.soul!.felt = { route2: 1 };
    const back = migrate(JSON.parse(JSON.stringify(host)));
    expect(back!.rules.nodeath).toBe(true);
    expect(back!.soul!.kos).toEqual({ route1: 3 });
    expect(back!.soul!.felt).toEqual({ route2: 1 });
    const plain = newSave('Cy', 0, { cap: false, hard: false, nuz: true, nodeath: true });
    expect(migrate(JSON.parse(JSON.stringify(plain)))!.rules.nodeath).toBeUndefined();
  });
});

describe('the end, and what is saved', () => {
  it('a Nixie only leaves the joined party when another takes its place', () => {
    for (const s of [host, guest]) for (const [k, area] of [STARTER, 'route1', 'route2', 'route3'].entries()) s.party.push(nix(area, k + 1));
    sync();
    // the host's party as last heard has an area the joined player has no Nixie for: nobody is put out for it
    guest.soul!.party = [STARTER, 'route1', 'route2', 'route9'];
    expect(unsettled(guest)).toBe(false);
    expect(reconcile(guest, rest)).toEqual([]);
    expect(areasOf(guest)).toEqual([STARTER, 'route1', 'route2', 'route3']);
  });

  it('says when its party has fallen, and hears it', () => {
    host.soul!.over = 1;
    expect(stateOf(host).over).toBe(1);
    expect(cleanState({ over: 7 }).over).toBe(0);
    expect(cleanState(stateOf(host)).over).toBe(1);
  });

  it('only believes what this game could have sent', () => {
    const st = cleanState({ marks: { route1: 'has', 'bad key!': 'has', route2: 'eaten', __proto__x: 'dead' }, names: { route1: 'Chompy\u0007 the Magnificent', route2: 5 }, party: ['route1', 3, 'a', 'b', 'c', 'd'], over: 2 });
    expect(st.marks).toEqual({ route1: 'has', __proto__x: 'dead' });
    expect(st.names.route1).toBe('Chompy the M');
    expect(st.party).toEqual(['route1', 'a', 'b', 'c']);
    expect(st.over).toBe(2);
    expect(cleanState(null)).toEqual({ lines: {}, marks: {}, names: {}, called: {}, party: [], over: 0, kos: {} });
    expect(cleanState({ called: { route1: 'Bub\u0007 the Unpronounceable', 'bad key!': 'x', route2: '   ' } }).called).toEqual({ route1: 'Bub the Unpr' });
  });

  it('a Soullocke save comes back from the save file whole, and is always a Nuzlocke', () => {
    host.party = [nix(STARTER, 1)];
    host.soul!.theirs.route1 = 'has';
    host.soul!.gone.route2 = 1;
    host.rules.nuz = false;
    const back = migrate(JSON.parse(JSON.stringify(host)))!;
    expect(back.v).toBe(SAVE_VERSION);
    expect(back!.soul).toEqual(host.soul);
    expect(back!.rules.nuz).toBe(true);
    expect(back.party[0]!.area).toBe(STARTER);
    // a save from before Soullocke has no soul block, and junk is not one
    const old = JSON.parse(JSON.stringify(newSave('Old'))) as Record<string, unknown>;
    old.v = 3;
    expect(migrate(old)!.soul).toBeUndefined();
    old.soul = { host: true };
    expect(migrate(old)!.soul).toBeUndefined();
    expect(cleanSoul({ id: 'x', host: 1, partner: { id: 'u9', name: 'Zed' }, over: 2 })).toMatchObject({ id: 'x', host: true, partner: { id: 'u9', name: 'Zed' }, over: 2, theirs: {}, gone: {}, party: [] });
  });

  it('every area has a name the font can write', () => {
    for (const a of [STARTER, 'route1', 'seacave1', 'gift1', 'legend150']) for (const ch of soulAreaName(a)) expect(hasGlyph(ch), `"${ch}" in ${a}`).toBe(true);
  });
});
