// The Daycare: egg groups, sexes, what a baby gets from its parents, what the breeder gear does, eggs over steps,
// and old saves coming up to date.
import { describe, expect, it } from 'vitest';
import { T } from '../../src/art/tiles';
import { BREED_GROUPS, FEMALE_CHANCE, GROUPS, GROUP_MEMBERS } from '../../src/data/breeding';
import { ITEMS } from '../../src/data/items';
import { MOVES } from '../../src/data/moves';
import { SPECIES, baseForm, everLearns, sid, species } from '../../src/data/species';
import { MAIN, TINY, hasGlyph, measure, wrap } from '../../src/engine/font';
import { BASKET_MAX, EGG_STEPS, SHELF_MAX, GLITTER_BED, couldLearn, genePlan, hatchSteps, heirlooms, layEgg, makeBaby, match, parents, readyEgg, stepDaycare } from '../../src/game/breed';
import { makeNixie, sexFor } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import { SAVE_VERSION, everyNixie, migrate, newDaycare, newSave } from '../../src/game/state';
import type { Daycare, Egg, Nixie, Sex } from '../../src/game/types';
import { cleanNixie } from '../../src/net/link';
import { GEAR_W, NANNY, eggMood, gearLine, pairMood } from '../../src/scenes/daycare';
import { allMapIds, gearStock, getMap } from '../../src/world/maps';

const rng = new Rng(4242);
const make = (name: string, lv: number, sex: Sex, r: Rng = rng): Nixie => makeNixie(sid(name), lv, r, { sex, glitter: 0 });

describe('egg groups', () => {
  it('there are ten, and every family is in exactly one; the Four Good Boys are Unique', () => {
    expect(BREED_GROUPS).toHaveLength(10);
    const firsts = SPECIES.filter((s) => s.stage === 1 && !s.legendary).map((s) => s.name);
    const listed = Object.values(GROUP_MEMBERS).flat();
    expect([...listed].sort()).toEqual([...firsts].sort());
    expect(new Set(listed).size).toBe(listed.length);
    for (const s of SPECIES) {
      expect(GROUPS[s.group], s.name).toBeTruthy();
      expect(s.group === 'unique', s.name).toBe(!!s.legendary);
      // every form of a family is in its family's group
      expect(s.group, s.name).toBe(baseForm(s).group);
    }
    for (const g of BREED_GROUPS) expect(GROUP_MEMBERS[g]!.length, g).toBeGreaterThanOrEqual(4);
  });

  it('group names fit where they are shown, in letters both fonts have', () => {
    for (const g of Object.values(GROUPS)) {
      for (const ch of g.name + g.blurb) expect(hasGlyph(ch), `"${ch}"`).toBe(true);
      for (const ch of g.name.toUpperCase()) expect(ch === ' ' || hasGlyph(ch, TINY), `"${ch}"`).toBe(true);
      // the Nixipedia page has 42 px for it, in the small font
      expect(measure(g.name.toUpperCase(), TINY), g.name).toBeLessThanOrEqual(42);
    }
  });
});

describe('female and male', () => {
  it('half and half, but for the families that lean one way; the Four Good Boys are neither', () => {
    for (const name of Object.keys(FEMALE_CHANCE)) expect(species(sid(name)).stage, name).toBe(1);
    const share = (name: string): number => {
      const sp = species(sid(name));
      let f = 0;
      for (let i = 0; i < 4000; i++) if (sexFor(sp, `t${i}x${name}`) === 'f') f++;
      return f / 4000;
    };
    expect(share('Chipmunch')).toBeGreaterThan(0.46);
    expect(share('Chipmunch')).toBeLessThan(0.54);
    expect(share('Chickpea')).toBeGreaterThan(0.87);
    expect(share('Hisskid')).toBeGreaterThan(0.66);
    expect(share('Hisskid')).toBeLessThan(0.74);
    expect(share('Knuckub')).toBeLessThan(0.34);
    expect(share('Cockadoodoom')).toBeLessThan(0.13);
    expect(share('Cockadoodoom')).toBeGreaterThan(0.07);
    // the same ratio for every form of a family
    expect(species(sid('Motherclucker')).female).toBe(0.9);
    for (const s of SPECIES.filter((x) => x.legendary)) {
      expect(s.female).toBeNull();
      expect(makeNixie(s.id, 60, rng).sex).toBeUndefined();
    }
    for (const s of SPECIES.filter((x) => !x.legendary).slice(0, 30)) expect(['f', 'm']).toContain(makeNixie(s.id, 5, rng).sex);
  });

  it('making a Nixie uses the same random numbers as before sexes existed', () => {
    // the sex comes from the uid, not from the stream: two streams from one seed stay in step whatever is made
    const a = new Rng(77);
    const b = new Rng(77);
    makeNixie(sid('Chipmunch'), 5, a);
    makeNixie(sid('Melancollie'), 5, b);
    expect(a.next()).toBe(b.next());
  });
});

describe('who can have eggs', () => {
  it('two of one group, a female and a male', () => {
    const mom = make('Squirrage', 40, 'f');
    expect(match(mom, make('Hamageddon', 40, 'm'))).toBe('ok');
    expect(match(mom, make('Hamageddon', 40, 'f'))).toBe('sex');
    expect(match(mom, make('Unbearable', 40, 'm'))).toBe('group');
    expect(match(mom, makeNixie(sid('Dozerman'), 60, rng))).toBe('unique');
    const dad = make('Nibblit', 5, 'm');
    expect(parents([dad, mom])).toEqual({ mom, dad });
    expect(parents([mom])).toBeNull();
    expect(parents([mom, make('Jabbit', 9, 'f')])).toBeNull();
  });
});

describe('the baby', () => {
  it('is its mother\'s kind in its first form, at level 1, and yours', () => {
    const r = new Rng(9);
    for (const [m, d] of [['Squirrage', 'Hamageddon'], ['Hamageddon', 'Squirrage'], ['Motherclucker', 'Corvillain'], ['Ottermatic', 'Catastrophe']] as const) {
      const baby = makeBaby(make(m, 50, 'f'), make(d, 50, 'm'), [], 'f', r, { ot: 'Tess', otId: '12345' });
      expect(baby.sp).toBe(baseForm(species(sid(m))).id);
      expect(baby.lv).toBe(1);
      expect(baby.xp).toBe(0);
      expect(baby.ot).toBe('Tess');
      expect(['f', 'm']).toContain(baby.sex);
      expect(baby.hp).toBeGreaterThan(0);
    }
  });

  it('gets one gene from each parent, and more with gear', () => {
    const r = new Rng(31);
    const mom = make('Squirrage', 50, 'f');
    const dad = make('Hamageddon', 50, 'm');
    // values no roll can give, so every inherited gene can be counted
    mom.iv = [100, 100, 100, 100, 100, 100];
    dad.iv = [200, 200, 200, 200, 200, 200];
    const counts = (gear: string[], fav: Sex): [number, number] => {
      const b = makeBaby(mom, dad, gear, fav, r);
      for (const v of b.iv) expect(v === 100 || v === 200 || (v >= 0 && v <= 31)).toBe(true);
      return [b.iv.filter((v) => v === 100).length, b.iv.filter((v) => v === 200).length];
    };
    for (let i = 0; i < 20; i++) {
      expect(counts([], 'f')).toEqual([1, 1]);
      expect(counts(['babybook'], 'f')).toEqual([2, 2]);
      expect(counts(['familytree'], 'm')).toEqual([3, 3]);
      expect(counts(['spittingimage'], 'f')).toEqual([3, 1]);
      expect(counts(['spittingimage'], 'm')).toEqual([1, 3]);
      expect(counts(['carboncopy'], 'f')).toEqual([5, 1]);
      expect(counts(['carboncopy'], 'm')).toEqual([1, 5]);
      // the Milkman's Note: none from either, all six rolled fresh
      expect(counts(['milkmansnote'], 'f')).toEqual([0, 0]);
      expect(counts(['milkmansnote'], 'm')).toEqual([0, 0]);
      // gear that is not about genes changes nothing here
      expect(counts(['eggcozy', 'moodlighting', 'glitterybed'], 'f')).toEqual([1, 1]);
    }
    expect(genePlan(['eggcozy'], 'f')).toEqual({ mom: 1, dad: 1 });
    // each gene comes from the same stat it sat in
    mom.iv = [1, 2, 3, 4, 5, 6].map((v) => 100 + v);
    dad.iv = [1, 2, 3, 4, 5, 6].map((v) => 200 + v);
    const b = makeBaby(mom, dad, ['familytree'], 'f', r);
    b.iv.forEach((v, i) => expect(v % 100).toBe(i + 1));
  });

  it('sometimes knows moves its parents know, but only ones its mother\'s family could learn', () => {
    const r = new Rng(5);
    const mom = make('Squirrage', 60, 'f'); // flurryA, knows late moves a baby Chipmunch would not
    const dad = make('Hamageddon', 60, 'm'); // a Berserker: none of its own style's moves can pass to a Flurry
    const momSp = species(mom.sp);
    const late = mom.moves.filter((m) => !momSp.start.includes(m));
    expect(late.length).toBeGreaterThan(0);
    for (const m of dad.moves) if (MOVES[m]!.style === 'berserker') expect(couldLearn(momSp, m), m).toBe(false);
    expect(heirlooms(mom, dad).every((m) => couldLearn(momSp, m))).toBe(true);
    let withHeirloom = 0;
    let without = 0;
    for (let i = 0; i < 200; i++) {
      const baby = makeBaby(mom, dad, [], 'f', r);
      const all = [...baby.moves, ...(baby.seenMoves ?? [])];
      expect(baby.moves).toHaveLength(5);
      expect(new Set(baby.moves).size).toBe(5);
      expect(baby.moves.filter((m) => MOVES[m]!.cat !== 'util').length).toBeGreaterThanOrEqual(2);
      const base = species(baby.sp);
      for (const m of all) {
        expect(couldLearn(momSp, m), m).toBe(true);
        // anything it did not start with came from a parent
        if (!base.start.includes(m)) expect([...mom.moves, ...dad.moves]).toContain(m);
      }
      if (all.some((m) => !base.start.includes(m))) withHeirloom++;
      else without++;
    }
    // "sometimes": most babies of a mother with four late moves get one, and now and then none do
    expect(withHeirloom).toBeGreaterThan(120);
    expect(without).toBeGreaterThan(0);
  });

  it('a father passes on a move only when the mother\'s family could know it', () => {
    const r = new Rng(6);
    // both Flurries: since every family learns its own moves (2026-12-06), take one the mother's family learns late and
    // four of the father's that it never does (and that no tape teaches)
    const mom = make('Chipmunch', 5, 'f');
    const dad = make('Gnawty', 60, 'm');
    const momSp = species(mom.sp);
    const theirs = everLearns(momSp);
    const late = theirs.filter((m) => MOVES[m]!.style === 'flurry' && !mom.moves.includes(m)).at(-1)!;
    const strange = everLearns(species(dad.sp)).filter((m) => !theirs.includes(m) && !ITEMS[`tape_${m}`] && MOVES[m]!.style === 'flurry').slice(0, 4);
    expect(strange.length).toBe(4);
    dad.moves = [late, ...strange];
    for (const m of dad.moves) expect(couldLearn(momSp, m), m).toBe(everLearns(momSp).includes(m) || (!!ITEMS[`tape_${m}`] && (MOVES[m]!.style === 'any' || MOVES[m]!.style === momSp.style)));
    let got = 0;
    for (let i = 0; i < 60; i++) {
      const baby = makeBaby(mom, dad, [], 'f', r);
      if (baby.moves.includes(late)) got++;
      for (const m of strange) expect(baby.moves, m).not.toContain(m);
    }
    expect(got).toBeGreaterThan(10);
    expect(got).toBeLessThan(50);
    // a move from another playstyle never crosses over
    const odd = make('Wolverrage', 60, 'm');
    expect(heirlooms(mom, odd).filter((m) => MOVES[m]!.style === 'berserker')).toEqual([]);
  });

  it('glitter runs in the family', () => {
    const r = new Rng(8);
    const mom = make('Squirrage', 50, 'f');
    const dad = make('Hamageddon', 50, 'm');
    const rate = (): number => {
      let g = 0;
      for (let i = 0; i < 3000; i++) if (makeBaby(mom, dad, [], 'f', r).glitter) g++;
      return g / 3000;
    };
    const plain = rate();
    mom.glitter = true;
    dad.glitter = true;
    // 8 x 8 in 800 for two glittering parents (GLITTER_ODDS), against 1 in 800
    expect(rate()).toBeGreaterThan(plain + 0.055);
  });

  it('the Glittery Bed makes a glittering baby three times as likely, and draws no extra random numbers', () => {
    expect(GLITTER_BED).toBe(3);
    const mom = make('Squirrage', 50, 'f');
    const dad = make('Hamageddon', 50, 'm');
    const strip = (n: Nixie): Partial<Nixie> => ({ ...n, uid: '' });
    for (let seed = 1; seed <= 40; seed++) {
      // the same baby as twice the luck, glitter and all; the Glitter Bomb stacks on top
      expect(strip(makeBaby(mom, dad, ['glitterybed'], 'f', new Rng(seed)))).toEqual(strip(makeBaby(mom, dad, [], 'f', new Rng(seed), { luck: 3 })));
      expect(strip(makeBaby(mom, dad, ['glitterybed'], 'f', new Rng(seed), { luck: 4 }))).toEqual(strip(makeBaby(mom, dad, [], 'f', new Rng(seed), { luck: 12 })));
    }
    const r = new Rng(9);
    const rate = (gear: string[]): number => {
      let g = 0;
      for (let i = 0; i < 4000; i++) if (makeBaby(mom, dad, gear, 'f', r, { luck: 50 }).glitter) g++;
      return g / 4000;
    };
    // 50 in 800 against 150 in 800
    const plain = rate([]);
    const bed = rate(['glitterybed']);
    expect(bed).toBeGreaterThan(plain * 2.4);
    expect(bed).toBeLessThan(plain * 3.6);
  });
});

describe('steps', () => {
  const pair = (): Daycare => ({ ...newDaycare(), pair: [make('Squirrage', 50, 'f'), make('Hamageddon', 50, 'm')] });

  it('the pair lay an egg every so many steps, twice as fast with Mood Lighting, until the shelf is full', () => {
    const r = new Rng(12);
    const d = pair();
    for (let i = 0; i < EGG_STEPS - 1; i++) stepDaycare(d, [], r);
    expect(d.shelf).toHaveLength(0);
    expect(stepDaycare(d, [], r)).toBe(true);
    expect(d.shelf).toHaveLength(1);
    expect(d.shelf[0]!.n.sp).toBe(sid('Chipmunch'));
    expect(d.shelf[0]!.left).toBe(hatchSteps(species(sid('Chipmunch'))));
    d.gear = ['moodlighting'];
    for (let i = 0; i < EGG_STEPS / 2; i++) stepDaycare(d, [], r);
    expect(d.shelf).toHaveLength(2);
    for (let i = 0; i < EGG_STEPS * 5; i++) stepDaycare(d, [], r);
    expect(d.shelf).toHaveLength(SHELF_MAX);
  });

  it('a pair that cannot have eggs never does, and neither does one Nixie alone', () => {
    const r = new Rng(13);
    for (const p of [[make('Squirrage', 50, 'f'), make('Hamageddon', 50, 'f')], [make('Squirrage', 50, 'f'), make('Unbearable', 50, 'm')], [make('Squirrage', 50, 'f')], []]) {
      const d: Daycare = { ...newDaycare(), pair: p };
      for (let i = 0; i < EGG_STEPS * 3; i++) stepDaycare(d, [], r);
      expect(d.shelf).toHaveLength(0);
      expect(layEgg(d, r)).toBeNull();
    }
  });

  it('eggs you carry hatch as you walk, twice as fast with an Egg Cozy', () => {
    const r = new Rng(14);
    const d = pair();
    const egg = (): Egg => layEgg(d, r)!;
    const a = egg();
    const basket = [a];
    const empty = newDaycare();
    for (let i = 0; i < a.total - 1; i++) expect(stepDaycare(empty, basket, r)).toBe(false);
    expect(readyEgg(basket)).toBe(-1);
    expect(stepDaycare(empty, basket, r)).toBe(true);
    expect(readyEgg(basket)).toBe(0);
    const b = egg();
    const cozy: Daycare = { ...newDaycare(), gear: ['eggcozy'] };
    const steps = Math.ceil(b.total / 2);
    for (let i = 0; i < steps; i++) stepDaycare(cozy, [b], r);
    expect(b.left).toBe(0);
    // rarer families take longer
    expect(hatchSteps(species(sid('Vaultoise')))).toBeGreaterThan(hatchSteps(species(sid('Peepsqueak'))));
    expect(BASKET_MAX).toBeGreaterThanOrEqual(2);
  });

  it('walking with nobody at the Daycare and no eggs uses no random numbers', () => {
    const a = new Rng(3);
    const b = new Rng(3);
    for (let i = 0; i < 1000; i++) stepDaycare(newDaycare(), [], a);
    expect(a.next()).toBe(b.next());
  });
});

describe('saves', () => {
  it('a save from before the Daycare gets one, an empty basket, and a sex for every Nixie but the Good Boys', () => {
    const s = newSave('Old');
    const r = new Rng(21);
    s.party = [makeNixie(sid('Chipmunch'), 12, r), makeNixie(sid('Melancollie'), 60, r)];
    s.pen = [makeNixie(sid('Dillow'), 8, r)];
    const raw = JSON.parse(JSON.stringify(s)) as Record<string, unknown> & { party: Nixie[]; pen: Nixie[] };
    raw.v = 2;
    delete raw.daycare;
    delete raw.eggs;
    for (const n of [...raw.party, ...raw.pen]) delete n.sex;
    const up = migrate(JSON.parse(JSON.stringify(raw)))!;
    expect(up.v).toBe(SAVE_VERSION);
    expect(up.daycare).toEqual(newDaycare());
    expect(up.eggs).toEqual([]);
    expect(['f', 'm']).toContain(up.party[0]!.sex);
    expect(up.party[1]!.sex).toBeUndefined();
    expect(['f', 'm']).toContain(up.pen[0]!.sex);
    // the same answer every time it is loaded
    const again = migrate(JSON.parse(JSON.stringify(raw)))!;
    expect(again.party[0]!.sex).toBe(up.party[0]!.sex);
    expect(again.pen[0]!.sex).toBe(up.pen[0]!.sex);
  });

  it('a save with a busy Daycare comes back as it was, and stays plain JSON', () => {
    const s = newSave('Breeder');
    const r = new Rng(22);
    s.daycare.pair = [make('Squirrage', 50, 'f', r), make('Hamageddon', 50, 'm', r)];
    s.daycare.gear = ['familytree', 'eggcozy'];
    s.daycare.fav = 'm';
    s.daycare.steps = 123;
    s.daycare.shelf = [layEgg(s.daycare, r)!];
    s.eggs = [layEgg(s.daycare, r)!];
    const json = JSON.stringify(s);
    const back = migrate(JSON.parse(json))!;
    expect(JSON.stringify(back)).toBe(json);
    expect(everyNixie(back)).toHaveLength(4);
    // gear that no longer exists is dropped rather than breaking the desk
    const odd = JSON.parse(json) as typeof s;
    odd.daycare.gear = ['familytree', 'nonsense'];
    expect(migrate(odd)!.daycare.gear).toEqual(['familytree']);
  });

  it('a traded Nixie keeps its sex', () => {
    const n = make('Chipmunch', 20, 'm');
    expect(cleanNixie(JSON.parse(JSON.stringify(n)))!.sex).toBe('m');
    n.sex = 'f';
    expect(cleanNixie(JSON.parse(JSON.stringify(n)))!.sex).toBe('f');
    const old = JSON.parse(JSON.stringify(n)) as Nixie;
    delete old.sex;
    expect(['f', 'm']).toContain(cleanNixie(old)!.sex);
    const boy = makeNixie(sid('Corgiggle'), 60, rng);
    expect(cleanNixie({ ...boy, sex: 'f' })!.sex).toBeUndefined();
  });
});

describe('Care Clubs', () => {
  it('the Nanny is in every one from the third (Port Brine) on, and the Friend Desk in all but the first', () => {
    const clubs = allMapIds().filter((id) => id.endsWith('_care'));
    expect(clubs.slice(0, 3)).toEqual(['pebblebrook_care', 'mulchhollow_care', 'portbrine_care']);
    expect(clubs.length).toBe(9);
    clubs.forEach((id, i) => {
      const who = getMap(id).npcs.map((n) => n.id);
      expect(who.includes('nanny'), id).toBe(i >= 2);
      expect(who.includes('link'), id).toBe(i >= 1);
      for (const always of ['dale', 'pen', 'judge']) expect(who, id).toContain(always);
      expect(getMap(id).npcs.find((n) => n.id === 'nanny')?.script, id).toBe(i >= 2 ? 'daycare' : undefined);
    });
  });

  it('a Nuzlocke has no Daycare and no Friend Desk: neither is in, the Nanny\'s corner is the plain room again, and the sign says so', () => {
    const plain = getMap('mulchhollow_care');
    for (const id of allMapIds()) {
      const m = getMap(id);
      const nanny = m.npcs.find((n) => n.id === 'nanny');
      // (nobody else leaves for a Nuzlocke, and no other map changes for one)
      expect(m.npcs.filter((n) => n.notNuz).map((n) => n.script).sort(), id).toEqual(m.npcs.filter((n) => n.script === 'daycare' || n.script === 'link').map((n) => n.script).sort());
      expect(!!m.nuz, id).toBe(!!nanny);
      // whoever talks about either has something else to say in one
      for (const n of m.npcs) if ((n.talk ?? []).some((l) => /Friend Desk|Nanny|Daycare/.test(l))) {
        expect(n.nuzTalk?.length, `${id} ${n.id}`).toBeGreaterThan(0);
        for (const ch of n.nuzTalk!.join('')) expect(hasGlyph(ch), `${id} ${n.id} "${ch}"`).toBe(true);
      }
      if (!nanny) continue;
      const tiles = m.tiles.slice();
      for (const [i, t] of m.nuz!) tiles[i] = t;
      expect([...tiles], id).toEqual([...plain.tiles]);
      // the table is back where she stood, and her basket is gone
      expect(tiles[nanny.y * m.w + nanny.x], id).toBe(T.TABLE);
      expect([...tiles], id).not.toContain(T.NEST);
      expect([...m.tiles], id).toContain(T.NEST);
    }
    const signs = allMapIds().flatMap((id) => getMap(id).signs).filter((s) => /nanny|daycare/i.test(s.text));
    expect(signs.length).toBeGreaterThan(0);
    for (const s of signs) {
      expect(s.nuz, s.text).toBeTruthy();
      expect(s.nuz, s.text).not.toMatch(/So is the Nanny|& DAYCARE/);
    }
  });
});

describe('breeder gear and the Nanny', () => {
  it('the eight pieces exist, each does a different thing, and the Nanny sells all but her bed by five stamps', () => {
    const gear = Object.values(ITEMS).filter((i) => i.gear);
    expect(gear.map((i) => i.gear).sort()).toEqual(['each2', 'each3', 'fresh', 'glitter', 'hatch', 'one3', 'one5', 'pace']);
    for (const it of gear) {
      // the Glittery Bed is a gift: no price, so no shop buys it either
      if (it.id === 'glitterybed') expect(it.price ?? it.sell ?? 0).toBe(0);
      else expect(it.price, it.id).toBeGreaterThan(0);
      expect(it.name.length, it.id).toBeLessThanOrEqual(19);
      // the shop's side panel: 68 px wide, twelve lines of small text
      expect(wrap(it.desc, 68, TINY).length, it.id).toBeLessThanOrEqual(12);
      for (const ch of it.desc.toUpperCase()) expect(ch === ' ' || hasGlyph(ch, TINY), `${it.id}: "${ch}"`).toBe(true);
    }
    for (let st = 0; st <= 8; st++) for (const id of gearStock(st)) expect(ITEMS[id]?.gear, id).toBeTruthy();
    expect(gearStock(0).length).toBe(5);
    expect([...gearStock(5)].sort()).toEqual(gear.map((i) => i.id).filter((id) => id !== 'glitterybed').sort());
    for (let st = 0; st <= 8; st++) expect(gearStock(st)).not.toContain('glitterybed');
  });

  it('everything she says is in letters the font has, and her board fits two lines', () => {
    const lines = [...Object.values(NANNY).flat()];
    expect(lines.length).toBeGreaterThan(15);
    for (const s of lines) for (const ch of s) expect(hasGlyph(ch), `"${ch}" in "${s}"`).toBe(true);
    const long = (name: string, sex: Sex): Nixie => ({ ...make(name, 50, sex), nick: 'WWWWWWWWWWWW' });
    const pairs: Nixie[][] = [
      [],
      [long('Squirrage', 'f')],
      [long('Squirrage', 'f'), long('Hamageddon', 'm')],
      [long('Squirrage', 'f'), long('Hamageddon', 'f')],
      [long('Squirrage', 'm'), long('Hamageddon', 'm')],
      [long('Tantrumpet', 'f'), long('Redtapeworm', 'm')],
    ];
    for (const p of pairs)
      for (const steps of [0, 200, 400])
        for (const shelf of [0, SHELF_MAX]) {
          const s = pairMood(p, steps, shelf);
          for (const ch of s) expect(hasGlyph(ch, MAIN), `"${ch}" in "${s}"`).toBe(true);
          expect(wrap(s, 222).length, s).toBeLessThanOrEqual(2);
        }
    // every pair of groups fits, whichever two they are
    for (const a of BREED_GROUPS) for (const b of BREED_GROUPS) expect(wrap(`Different groups: ${GROUPS[a].name} and ${GROUPS[b].name}. Just good friends.`, 222).length).toBeLessThanOrEqual(2);
    // the gear line under the board fits whatever she holds: the two speeds, any gene plan, either parent, and the bed
    const plans = gearStock(8).filter((id) => ITEMS[id]!.gear !== 'hatch' && ITEMS[id]!.gear !== 'pace');
    for (const plan of plans)
      for (const fav of ['f', 'm'] as Sex[]) {
        const s = gearLine(['eggcozy', 'moodlighting', plan, 'glitterybed'], fav);
        for (const ch of s) expect(hasGlyph(ch, TINY), `"${ch}" in "${s}"`).toBe(true);
        expect(measure(s, TINY), s).toBeLessThanOrEqual(GEAR_W);
      }
    expect(gearLine(['glitterybed'], 'f')).toBe('GEAR: GLITTERY BED');
    for (const left of [100, 60, 30, 5, 0]) {
      const s = eggMood({ n: make('Chipmunch', 1, 'f'), left, total: 100 });
      // the egg list has 190 px for it
      expect(measure(s), s).toBeLessThanOrEqual(190);
    }
  });
});
