// The Quick Retreat and the Teleporter (scenes/travel.ts): which Care Clubs can be gone to, the League, and older saves.
import { describe, expect, it } from 'vitest';
import { ITEMS, QUICK_USE } from '../../src/data/items';
import { G, SAVE_VERSION, migrate, newSave } from '../../src/game/state';
import { getMap } from '../../src/world/maps';
import { REGION } from '../../src/world/habitat';
import { CARE_TOWNS, careFlag, doorOf, inLeague, teleportable } from '../../src/scenes/travel';

describe('getting about', () => {
  it('the Teleporter goes only to towns whose Care Club you have been to, and every Care Club is on the map', () => {
    G.save = newSave('Ann');
    for (const t of CARE_TOWNS) {
      expect(getMap(`${t}_care`).id).toBe(`${t}_care`);
      expect(REGION[t]?.kind).toBe('town');
      expect(teleportable(t)).toBe(false);
    }
    G.save.flags[careFlag('portbrine')] = 1;
    expect(teleportable('portbrine')).toBe(true);
    // Dozewater has no Care Club, but Mom's house is always there to go to; a route is not a town
    expect(teleportable('dozewater')).toBe(true);
    expect(doorOf('dozewater')).toBe('home1f');
    expect(getMap('dozewater').buildings.some((b) => b.to === 'home1f')).toBe(true);
    expect(doorOf('portbrine')).toBe('portbrine_care');
    expect(teleportable('route1')).toBe(false);
  });

  it('neither works inside the League, and both work everywhere else, the Plateau included', () => {
    for (const id of ['league1', 'league4', 'champion', 'halloffame']) expect(inLeague(id), id).toBe(true);
    for (const id of ['plateau', 'plateau_care', 'victoryroad2', 'route9', 'hq3']) expect(inLeague(id), id).toBe(false);
  });

  it('both are key items the font can write', () => {
    expect(ITEMS.retreat?.pocket).toBe('key');
    expect(ITEMS.teleporter?.pocket).toBe('key');
  });

  it('an older save gets the items it has earned, and the Care Clubs it must have been to', () => {
    const s = newSave('Bob');
    s.v = 9;
    Object.assign(s.flags, { stamp1: 1, stamp2: 1, stamp3: 1, stamp4: 1 });
    s.home = { map: 'fogbottom_care', x: 5, y: 3 };
    const m = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.bag.retreat).toBe(1);
    expect(m.bag.teleporter).toBeUndefined();
    for (const t of ['pebblebrook', 'mulchhollow', 'portbrine', 'grumblegulch', 'fogbottom']) expect(m.flags[careFlag(t)], t).toBe(1);
    expect(m.flags[careFlag('saltlick')]).toBeUndefined();
    // a save that is already up to date is left alone
    const again = migrate(JSON.parse(JSON.stringify({ ...m, bag: {} })))!;
    expect(again.bag.retreat).toBeUndefined();
  });
});

describe('a registered key item (2026-12-10)', () => {
  it('only the Quick Retreat, the Teleporter and the Treadmill can be registered, and a save keeps only one of them', () => {
    expect(QUICK_USE).toEqual(['retreat', 'teleporter', 'treadmill']);
    for (const id of QUICK_USE) expect(ITEMS[id]?.pocket, id).toBe('key');
    const s = newSave('Cy');
    const keep = migrate(JSON.parse(JSON.stringify({ ...s, v: 12, reg: 'treadmill' })))!;
    expect(keep.reg).toBe('treadmill');
    const drop = migrate(JSON.parse(JSON.stringify({ ...s, v: 12, reg: 'nixipedia' })))!;
    expect(drop.reg).toBeUndefined();
    expect('reg' in migrate(JSON.parse(JSON.stringify({ ...s, v: 12 })))!).toBe(false);
  });
});
