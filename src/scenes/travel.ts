// Getting about without walking (2026-12-09): the Quick Retreat (Dusty's gift, the fourth stamp) takes you back to the
// last Care Club you rested at and heals the party there; the Teleporter (Rex's, the seventh) to the front door of any
// Care Club you have been to, picked on the Map, or to the front door of Mom's house in Dozewater (2026-12-09). Neither
// works inside the World Tamer League: nobody leaves it early.
//
// A trip is asked for from a menu (the Bag or the Map) and taken by the overworld once every menu is closed
// (Overworld.pause): `travel.pending`.
import { sfx } from '../engine/audio';
import { say } from '../engine/ui';
import { G, flag } from '../game/state';

/** the towns with a Care Club, in the order you reach them (`<town>_care` is the Care Club) */
export const CARE_TOWNS = ['pebblebrook', 'mulchhollow', 'portbrine', 'grumblegulch', 'fogbottom', 'saltlick', 'cinderhaven', 'chillington', 'plateau'] as const;

/** the home town: the Teleporter can always take you to the front door of Mom's house there (`HOME_DOOR`) */
export const HOME_TOWN = 'dozewater';
export const HOME_DOOR = 'home1f';

/** the building whose front door the Teleporter leaves you at in a town: its Care Club, or Mom's house at home */
export const doorOf = (town: string): string => (town === HOME_TOWN ? HOME_DOOR : `${town}_care`);

/** where to go: a map and a spot on it (the Quick Retreat), or the front door of a town's Care Club (the Teleporter) */
export type Trip = { map: string; x: number; y: number } | { care: string };

/** the trip asked for, which the overworld takes as soon as the menus are closed */
export const travel: { pending: Trip | null } = { pending: null };

/** the flag that says you have been inside a town's Care Club (set by Overworld.load) */
export const careFlag = (town: string): string => `cc_${town}`;

/** inside the World Tamer League (its four rooms, the Champion's and the Hall of Fame) */
export const inLeague = (mapId: string): boolean => /^(league\d|champion|halloffame)$/.test(mapId);

/** a town whose Care Club you have been to, or home: the Teleporter can take you to its front door */
export function teleportable(town: string): boolean {
  if (town === HOME_TOWN) return true;
  return (CARE_TOWNS as readonly string[]).includes(town) && flag(careFlag(town)) > 0;
}

/** what is said when the League will not let you go */
const LEAGUE_NO = 'Not in the League. Nobody leaves the League early. They checked the rules. Twice.';

/** the Quick Retreat, from the Bag: true if a trip was asked for */
export async function quickRetreat(): Promise<boolean> {
  if (inLeague(G.save.map)) {
    sfx('nope');
    await say(LEAGUE_NO);
    return false;
  }
  const h = G.save.home;
  if (h.map === G.save.map) {
    await say('You are already where you last rested. Retreating any further would just be lying down.');
    return false;
  }
  sfx('select');
  await say('You press the Quick Retreat. Everything goes wobbly, like a Monday.');
  travel.pending = { map: h.map, x: h.x, y: h.y };
  return true;
}

/** the Teleporter, from the Bag: false (and why) when it cannot be used here */
export async function teleporterHere(): Promise<boolean> {
  if (!inLeague(G.save.map)) return true;
  sfx('nope');
  await say(LEAGUE_NO);
  return false;
}
