// The Greater Fernwick Area: every map in the game, built on demand from the descriptions below and cached.
// Order of travel: Dozewater, Route 1, Pebblebrook, Route 2, Mulchwood, Mulch Hollow, Route 3, Port Brine (Sea Cave),
// Route 4, Grumble Gulch, Route 5, Fogbottom, Route 6 (the lake), Saltlick City (Synergy HQ), Gloom Tunnel,
// Route 7, Cinderhaven (Mount Regret), Route 8, Chillington, Route 9, Victory Road, Tamer Plateau, the League.
import { T } from '../art/tiles';
import { sid, species } from '../data/species';
import { genCave, genRoom, genRoute, genTown, type RoomSpec } from './gen';
import { ADDICTS, registerTrainers } from './trainers';
import type { MapDef, NpcDef, WildSlot } from './types';

const tr = (prefix: string, n: number, zone: number, levels?: [number, number]): string[] => registerTrainers(Array.from({ length: n }, (_, i) => `${prefix}_${i + 1}`), zone, levels);
const npc = (id: string, look: string, talk: string[], o: Partial<NpcDef> = {}): Omit<NpcDef, 'x' | 'y'> => ({ id, look, talk, dir: 0, ...o });

const builders: Record<string, () => MapDef> = {};
const cache = new Map<string, MapDef>();
const def = (id: string, fn: () => MapDef): void => void (builders[id] = fn);

export function getMap(id: string): MapDef {
  let m = cache.get(id);
  if (m) return m;
  const b = builders[id];
  if (!b) throw new Error(`no map ${id}`);
  m = b();
  cache.set(id, m);
  return m;
}
export function hasMap(id: string): boolean {
  return !!builders[id];
}
export function allMapIds(): string[] {
  return Object.keys(builders);
}

/** a wild Nixie listed well above the level it evolves at shows up as its grown form instead */
function grown(name: string, lo: number): number {
  let sp = species(sid(name));
  while (sp.evo && (sp.evo.how === 'level' || sp.evo.how === 'night' || sp.evo.how === 'day') && lo >= (sp.evo.lv ?? 99) + 3) sp = species(sp.evo.to);
  return sp.id;
}

/**
 * How often a common Nixie turns up against the one rare kind in each light (the owner's rule: much rarer; 75% more
 * common since 2026-12-09, it was 4), and against the extra rares: one in every three areas, a three-form family met
 * only there, in one light, as its first form, 30% as often as a rare was (the owner's rule, 2026-12-09).
 */
const COMMON = 30;
const RARE = 7;
export const EXTRA_RARE = 1.2;

/**
 * A kind of Nixie in a wild table: its name ("~" in front: met on the water; "!" after that: the extra rare, always
 * met as itself, never grown), and its own levels if it has them.
 */
type Row = string | [string, number, number];

/**
 * What lives in one area, by the light (src/game/clock.ts): four or five kinds of Nixie in each, counting the ones on
 * the water, and the last of each list is rare. `lv` is the level range on land, `water` on the water.
 */
interface Wilds {
  day: Row[];
  low: Row[];
  night: Row[];
}

function wilds(lv: [number, number], spec: Wilds, water: [number, number] = lv): { wild: WildSlot[]; waterWild?: WildSlot[] } {
  const land: WildSlot[] = [];
  const wet: WildSlot[] = [];
  for (const band of ['day', 'low', 'night'] as const) {
    const rows = spec[band];
    rows.forEach((row, i) => {
      const [raw, lo0, hi0] = typeof row === 'string' ? [row, undefined, undefined] : row;
      const onWater = raw.startsWith('~');
      const bare = onWater ? raw.slice(1) : raw;
      const extra = bare.startsWith('!');
      const name = extra ? bare.slice(1) : bare;
      const [lo, hi] = lo0 !== undefined ? [lo0, hi0!] : onWater ? water : lv;
      // (the rare one is the last of the list that is not the extra rare)
      const rare = !extra && rows.slice(i + 1).every((r) => (typeof r === 'string' ? r : r[0]).replace('~', '').startsWith('!'));
      const slot: WildSlot = { sp: extra ? sid(name) : grown(name, lo), lo, hi, w: extra ? EXTRA_RARE : rare ? RARE : COMMON, when: [band] };
      (onWater ? wet : land).push(slot);
    });
  }
  return wet.length ? { wild: land, waterWild: wet } : { wild: land };
}

// ------------------------------------------------------------------ the wilds: who lives where, and when
// In each light an area has four or five kinds (the water counts), and the last of them is rare. A cave of two floors
// is one area: both floors have the same kinds, the lower floor a little higher. One area in every three has an extra
// rare ("!"), in one light, and that family lives nowhere else: Gustlet (Route 1), Glowray (Route 3), Polliwart
// (Route 5), Fawnd (Route 8) and Lumicygnet (Victory Road). Each is a three-form family whose last form has a stat
// total of 535 or more, met as its first form (so a late one must evolve late, or by bond: tests/unit/habitat.test.ts).

const ROUTE1: Wilds = {
  day: ['Peepsqueak', 'Nibblit', 'Chickpea', '!Gustlet', 'Knuckub'],
  low: ['Larvalous', 'Sheepish', 'Dewcalf', 'Glimkit'],
  night: ['Bookwurm', 'Hisskid', 'Rascoon', 'Shadekit', 'Omenling'],
};
const ROUTE2: Wilds = {
  day: ['Lambam', 'Alpacuddle', 'Squabble', 'Goosebump', 'Jabbit'],
  low: ['Wheeasel', 'Hedgehug', 'Rumblecalf', 'Bristlepup', 'Lunette'],
  night: ['Meowlice', 'Zapnymph', 'Mosscub', 'Spitekit'],
};
const MULCHWOOD: Wilds = {
  day: ['Bumblebrat', 'Rosebuddy', 'Scarabble', 'Ocelattle'],
  low: ['Weevilish', 'Wolverwhine', 'Burrito', 'Sootwhelp', 'Lodebeetle'],
  night: ['Cocoonundrum', 'Mothball', 'Chillspin', 'Sporeling', 'Wispferret'],
};
const ROUTE3: Wilds = {
  day: ['Pinchkin', 'Peckpocket', 'Joeyjab', '~Piranhappy', 'Crownstar'],
  low: ['Urchild', 'Shrimpact', '~Jellybeam', '~Riptooth', 'Tortea'],
  night: ['Odorable', 'Camoleon', '~Barbfry', '~!Glowray', '~Reefwarden'],
};
const SEACAVE: Wilds = {
  day: ['Shyell', 'Pebbuddy', 'Huelet', 'Gravelback', 'Mocktopus'],
  low: ['Wickid', 'Etchling', 'Oreling', 'Floepup', 'Huffenpuff'],
  night: ['Dingbat', 'Sluggish', 'Wickid', 'Rimeburr', 'Aeonautilus'],
};
const ROUTE4: Wilds = {
  day: ['Cactuddle', 'Geckouch', 'Barblet', 'Parchick', 'Pangopine'],
  low: ['Chihuahuh', 'Hamgry', 'Duneskip', 'Hazepup', 'Sparkit'],
  night: ['Ingrat', 'Scornpion', 'Cindersnap', 'Etchling', 'Eclipsehyena'],
};
const ROUTE5: Wilds = {
  day: ['Koalaby', 'Sloothe', 'Purrloaf', '~!Polliwart', 'Raincrane'],
  low: ['Hisskid', 'Redtapeworm', 'Sluggish', '~Dewcalf', 'Mirekomodo'],
  night: ['Wickid', 'Casserowl', 'Sporeling', ['~Piranhappy', 25, 32], 'Gloamloris'],
};
const ROUTE6: Wilds = {
  day: ['Hooligoose', 'Capybuddy', '~Piranhavoc', '~Ottermatic', 'Glintfisher'],
  low: ['Crabrawl', 'Stoatally', 'Hippowham', '~Jellybeam', 'Vaultoise'],
  night: ['Huelet', 'Magpilfer', '~Riptooth', 'Reveriekoi'],
};
const GLOOMTUNNEL: Wilds = {
  day: ['Pebbuddy', 'Scarabble', 'Shyell', 'Oreling', 'Cosmole'],
  low: ['Etchling', 'Dingbat', 'Wickid', 'Gravelback', 'Tarantapper'],
  night: ['Dingbat', 'Shadekit', 'Omenling', 'Mothball', 'Abyssangler'],
};
const ROUTE7: Wilds = {
  day: ['Lambam', 'Hedgehug', 'Cindersnap', 'Chihuahuh', 'Sunflit'],
  low: ['Wolverwhine', 'Hamgry', 'Cockadoodoom', 'Sootwhelp', 'Meteorhawk'],
  night: ['Rumblecalf', 'Pebbuddy', 'Gravelback', 'Omenling', 'Tantrumpet'],
};
const MTREGRET: Wilds = {
  day: ['Geckouch', 'Scarabble', 'Cindersnap', 'Sparkit', 'Basalthorn'],
  low: ['Wolverwhine', 'Pebbuddy', 'Oreling', 'Sootwhelp', 'Ashmandrill'],
  night: ['Wickid', 'Etchling', 'Dingbat', 'Gravelback', 'Magmagator'],
};
const ROUTE8: Wilds = {
  day: ['Alpacuddle', 'Sheepish', ['Haymoose', 46, 52], 'Scapegoat', ['Briarhart', 46, 52]],
  low: ['Squabble', 'Wheeasel', '!Fawnd', ['Hearthdove', 46, 52]],
  night: ['Floepup', 'Rimeburr', 'Chillspin', 'Glimkit', ['Owlchemist', 46, 52]],
};
const ROUTE9: Wilds = {
  day: ['Nibblit', 'Joeyjab', 'Geckouch', 'Weevilish', 'Thunderyak'],
  low: ['Rascoon', 'Ingrat', ['Shyell', 52, 58], 'Lodebeetle', 'Galemantis'],
  night: ['Dingbat', 'Chihuahuh', 'Spitekit', 'Omenling', 'Glaciersaber'],
};
const VICTORYROAD: Wilds = {
  day: ['Scarabble', '!Lumicygnet', 'Sluggish', 'Pebbuddy', 'Escargoliath'],
  low: ['Wickid', 'Cosmole', 'Floepup', 'Gravelback', 'Chillspin'],
  night: ['Dingbat', 'Joeyjab', 'Geckouch', 'Etchling', 'Shadekit'],
};

/** Route 1's Nixies, for the tall grass of the first two towns in a Soullocke: all but its extra rare, which is Route
 * 1's alone (the owner's rule, 2026-12-09: an extra rare is met in one place and nowhere else) */
const ROUTE1_WILD = wilds([2, 5], ROUTE1).wild;
const TOWN_GRASS = ROUTE1_WILD.filter((s) => s.w !== EXTRA_RARE);

// ------------------------------------------------------------------ rooms that every town has

const CARE = ['############', '#P..H...P..#', '#.CCCCC.CC.#', '#..........#', '#.T......GG#', '#Qc..rr....#', '#....rr..o.#', '#....MM....#', '############'];
/** a Care Club with a Daycare desk: the Nanny stands where the table was, with her basket beside her */
const CARE_NURSERY = CARE.map((row, y) => (y === 4 ? '#N.......GG#' : row));
const SHOP = ['##########', '#SS.SS.SS#', '#........#', '#.CCC....#', '#........#', '#.K....K.#', '#...MM...#', '##########'];
const HOUSE_A = ['#########', '#S.V..B.#', '#.......#', '#.TT....#', '#.....P.#', '#..MM...#', '#########'];
const HOUSE_B = ['#########', '#WW.SS.P#', '#.......#', '#..rr.T.#', '#..rr.c.#', '#...MM..#', '#########'];
const HALL = ['#############', '#U....p....U#', '#...........#', '#..kkkkkkk..#', '#..k.....k..#', '#..k.....k..#', '#.L.......L.#', '#...........#', '#..kkkkkkk..#', '#...........#', '#.U.......U.#', '#.....M.....#', '#############'];

/**
 * A town's Care Club. Every one has Dale, the Play Pen and the Old Timer. The Friend Desk is in all but the first
 * (Pebblebrook), and the Daycare desk (the Nanny and her basket: one nursery shared by them all) from the third
 * (Port Brine) on. In a Nuzlocke neither of those two is in, and the Nanny's corner is the plain room's again.
 * Jerry Timemaster stands in front of his clock in the bottom left of every one (1.1.0): he moves the game's clock on.
 */
function care(town: string, townName: string, o: { friendDesk?: boolean; nanny?: boolean } = {}): void {
  const friendDesk = o.friendDesk ?? true;
  const nanny = o.nanny ?? true;
  def(`${town}_care`, () => genRoom({
    id: `${town}_care`, name: `${townName} Care Club`, rows: nanny ? CARE_NURSERY : CARE, ...(nanny ? { nuzRows: CARE } : {}), exit: { to: town, x: -1, y: -1 }, music: 'care',
    npcs: [
      { id: 'dale', x: 5, y: 1, dir: 0, look: 'dale', name: 'Dale', script: 'heal' },
      { id: 'pen', x: 9, y: 1, dir: 0, look: 'ranger', name: 'Pen Pal', script: 'pen' },
      ...(friendDesk ? [{ id: 'link', x: 2, y: 1, dir: 0, look: 'girl', name: 'Friend Desk', script: 'link', notNuz: true }] : []),
      { id: 'judge', x: 9, y: 6, dir: 2, look: 'retiree', name: 'Old Timer', script: 'judge' },
      { id: 'jerry', x: 1, y: 6, dir: 3, look: 'jerry', name: 'Jerry Timemaster', script: 'clock' },
      ...(nanny ? [{ id: 'nanny', x: 2, y: 4, dir: 3, look: 'nanny', name: 'Nanny', script: 'daycare', notNuz: true }] : []),
    ],
  }));
}

function shop(town: string, townName: string): void {
  def(`${town}_shop`, () => genRoom({
    id: `${town}_shop`, name: `${townName} Corner Store`, rows: SHOP, exit: { to: town, x: -1, y: -1 },
    npcs: [{ id: 'clerk', x: 3, y: 2, dir: 0, look: 'clerk', name: 'Clerk', script: 'shop' }, { id: 'tapes', x: 7, y: 3, dir: 2, look: 'punk', name: 'Tape Guy', script: 'tapes' }],
  }));
}

function house(id: string, town: string, name: string, variant: 0 | 1, people: NpcDef[]): void {
  def(id, () => genRoom({ id, name, rows: variant ? HOUSE_B : HOUSE_A, exit: { to: town, x: -1, y: -1 }, npcs: people }));
}

function hall(n: number, town: string, townName: string, zone: number, levels: [number, number]): void {
  const helpers = registerTrainers([`g${n}_1`, `g${n}_2`], zone, levels);
  def(`${town}_hall`, () => genRoom({
    id: `${town}_hall`, name: `${townName} Tamer Hall`, rows: HALL, exit: { to: town, x: -1, y: -1 }, music: 'town', zone,
    npcs: [
      { id: helpers[0]!, x: 3, y: 9, dir: 3, look: 'kid', trainer: helpers[0], sight: 4 },
      { id: helpers[1]!, x: 9, y: 6, dir: 2, look: 'kid', trainer: helpers[1], sight: 4 },
      { id: `tamer${n}`, x: 6, y: 2, dir: 0, look: 'kid', trainer: `tamer${n}`, sight: 0 },
      { id: 'guide', x: 4, y: 11, dir: 3, look: 'nerd', name: 'Hall Guide', script: `guide:${n}` },
      // the Fighting Addict just right of the door (2026-12-12), in view as you walk in and out of the tamers' sight:
      // the hall's first fight, before its two tamers, and again and again until its Master Tamer is beaten
      { id: `addict${n}`, x: 8, y: 11, dir: 2, look: `addict${n}`, name: ADDICTS[n - 1]!.name, script: `addict:${n}` },
    ],
  }));
}

// ------------------------------------------------------------------ home

def('home2f', () => genRoom({
  id: 'home2f', name: 'Your Old Bedroom', rows: ['##########', '#B.V...S.#', '#........#', '#..rr....#', '#..rr..D.#', '#.......s#', '##########'],
  links: [{ x: 8, y: 5, to: 'home1f', tx: -1, ty: -1 }],
  npcs: [{ id: 'pc', x: 7, y: 4, dir: 0, look: 'baby', script: 'bedroomDesk', nixie: -1 }],
}));
def('home1f', () => genRoom({
  id: 'home1f', name: 'Mom\'s House', rows: ['############', '#S..WW...s.#', '#..........#', '#.TT...V...#', '#.TT.......#', '#......rr..#', '#......rr..#', '#....MM....#', '############'],
  exit: { to: 'dozewater', x: -1, y: -1 }, links: [{ x: 9, y: 1, to: 'home2f', tx: -1, ty: -1 }],
  npcs: [{ id: 'mom', x: 3, y: 5, dir: 3, look: 'mom', name: 'Mom', script: 'mom' }],
}));
def('lab', () => genRoom({
  id: 'lab', name: 'Fennimore Lab', rows: ['##############', '#XX.SS..SS.XX#', '#............#', '#..TTT.......#', '#..........D.#', '#.P........c.#', '#GG..........#', '#.....MM.....#', '##############'],
  exit: { to: 'dozewater', x: -1, y: -1 },
  npcs: [
    { id: 'prof', x: 7, y: 2, dir: 0, look: 'professor', name: 'Dr. Fennimore', script: 'prof' },
    { id: 'pick1', x: 3, y: 3, dir: 0, look: 'baby', nixie: 1, script: 'pick:1', hideIf: 'starter' },
    { id: 'pick4', x: 4, y: 3, dir: 0, look: 'baby', nixie: 4, script: 'pick:4', hideIf: 'starter' },
    { id: 'pick7', x: 5, y: 3, dir: 0, look: 'baby', nixie: 7, script: 'pick:7', hideIf: 'starter' },
    // a Play Pen by the door (2026-12-12): switch your team around before Route 1, the same pen as every Care Club's
    { id: 'pen', x: 3, y: 6, dir: 2, look: 'ranger', name: 'Pen Pal', script: 'pen' },
    { id: 'aide', x: 11, y: 5, dir: 2, look: 'intern', name: 'Grad Student', talk: ['I\'ve been a grad student for eleven years.', 'Dr. Fennimore says my thesis is "nearly a draft."'] },
  ],
}));
house('dz_house1', 'dozewater', 'Neighbor\'s House', 0, [{ id: 'n1', x: 5, y: 3, dir: 2, look: 'retiree', talk: ['You\'re the one who moved back in with your mother, aren\'t you?', 'No judgment. I\'m judging a little.'] }]);
house('dz_house2', 'dozewater', 'Trent\'s House', 1, [{ id: 'n2', x: 5, y: 2, dir: 0, look: 'winemom', name: 'Trent\'s Mom', talk: ['Trent was class president, you know. Twice.', 'He mentions it every day. Every single day.'] }]);


def('dozewater', () => {
  const m = genTown({
    id: 'dozewater', name: 'Dozewater', biome: 'meadow', exits: { n: true },
    buildings: [
      { kind: 'house', to: 'home1f', sign: 'MOM\'S HOUSE. You live here. Again.' },
      { kind: 'lab', to: 'lab', sign: 'FENNIMORE LAB: Nixie Research. No solicitors. No ex-husbands.' },
      { kind: 'house2', to: 'dz_house1' },
      { kind: 'house3', to: 'dz_house2', sign: 'THE HARGROVES. "Home of Trent, Class President."' },
    ],
    sign: 'DOZEWATER: "A Great Place To End Up."', pond: true,
    // a Soullocke gets a little of Route 1 in both of the first two towns: two more pairs to start with
    soulGrass: { at: [12, 3, 4, 3], wild: TOWN_GRASS },
    npcs: [
      npc('dz1', 'retiree', ['Dozewater! Population: declining.', 'The grass up north is full of Nixies. Do not walk in it without one of your own. They gang up.']),
      npc('dz2', 'girl', ['Are you a grown-up? You have grown-up eyes. Like you\'ve seen a spreadsheet.'], { wander: true }),
      npc('dz3', 'jogger', ['Hold B to run! Well, to scoot. I saw you had your mom\'s scooter.']),
    ],
  });
  // the only way out is the two road tiles through the tree line
  m.triggers.push({ x: m.gates.n ?? 16, y: 1, w: 2, h: 1, script: 'needNixie' });
  return m;
});

// ------------------------------------------------------------------ zone 1: Pebblebrook (Bulwark)

def('route1', () => genRoute({
  id: 'route1', name: 'Route 1', orient: 'v', len: 46, biome: 'meadow', grass: 0.85, water: 1, ledges: 2, zone: 1,
  trainers: tr('r1', 4, 1, [3, 6]), pickups: [['juicebox', 2], ['snack', 3], ['goodsnack', 1]],
  sign: 'ROUTE 1. Tall grass ahead. Your whole life ahead. No pressure.',
  wild: ROUTE1_WILD,
  npcs: [npc('r1a', 'hiker', ['Wear a wild Nixie down before you offer it a Snack. A full Nixie has standards.', 'Poison or a few stat drops make them hungrier, too.'])],
}));
care('pebblebrook', 'Pebblebrook', { friendDesk: false, nanny: false });
shop('pebblebrook', 'Pebblebrook');
hall(1, 'pebblebrook', 'Pebblebrook', 1, [8, 10]);
house('pb_house1', 'pebblebrook', 'A House', 0, [{ id: 'a', x: 5, y: 3, dir: 2, look: 'barista', talk: ['Brenda fined me for having a "non-conforming mailbox."', 'It was a normal mailbox. It was a little bit blue.'] }]);
house('pb_house2', 'pebblebrook', 'A House', 1, [{ id: 'a', x: 2, y: 3, dir: 3, look: 'nerd', name: 'Stat Guy', script: 'explainCon' }]);
def('pebblebrook', () => genTown({
  id: 'pebblebrook', name: 'Pebblebrook', biome: 'meadow', exits: { s: true, e: true }, zone: 1,
  buildings: [
    { kind: 'care', to: 'pebblebrook_care', sign: 'CARE CLUB. Treats, playtime, and Dale.' },
    { kind: 'hall', to: 'pebblebrook_hall', script: 'hallDoor:1', sign: 'PEBBLEBROOK TAMER HALL. Master Tamer: BRENDA. "Rules Are Love."' },
    { kind: 'shop', to: 'pebblebrook_shop', sign: 'CORNER STORE. Snacks, Juice, Regret.' },
    { kind: 'house', to: 'pb_house1' },
    { kind: 'house2', to: 'pb_house2' },
  ],
  sign: 'PEBBLEBROOK. A Deed-Restricted Community. Lawns: 2.5 inches.',
  soulGrass: { at: [18, 22, 4, 3], wild: TOWN_GRASS },
  npcs: [
    npc('pb1', 'retiree', ['The Master Tamer won\'t see anyone with fewer than four Nixies. "Incomplete paperwork," she calls it.']),
    npc('pb2', 'winemom', ['Brenda\'s Nixies are walls. Little hits bounce right off, and the big ones too, mostly.', 'My sister beat her with Nixies that hit with their MINDS. Sp. Atk, she called it. Went right around all that Defense.']),
    npc('pb3', 'kid', ['A katana cuts bamboo! Brenda has one! She uses it on hedges that are over regulation!'], { wander: true }),
  ],
  pickups: [['snack', 2]],
}));

// ------------------------------------------------------------------ zone 2: Mulch Hollow (Flurry)

def('route2', () => genRoute({
  id: 'route2', name: 'Route 2', orient: 'h', len: 50, biome: 'meadow', grass: 0.7, water: 1, zone: 2,
  barrier: { at: 0.7, tile: T.BAMBOO }, trainers: [...tr('r2', 5, 2, [8, 11]), 'rival2'], pickups: [['juicebox', 2], ['goodsnack', 2], ['antacid', 2], ['chewtoy', 1]],
  sign: 'ROUTE 2. Bamboo thicket ahead. Bring something sharp.',
  ...wilds([7, 10], ROUTE2),
  npcs: [npc('r2a', 'ranger', ['The bamboo grows back every time you leave. We\'ve stopped fighting it.'])],
}));
def('mulchwood', () => genRoute({
  id: 'mulchwood', name: 'Mulchwood', orient: 'h', len: 54, wid: 28, tight: true, biome: 'forest', grass: 1.1, trees: 2.6, water: 2, zone: 2, music: 'cave',
  trainers: [...tr('mw', 5, 2, [10, 14]), ...tr('mws', 2, 10, [11, 14]), 'syn_admin1'], pickups: [['smoothie', 1], ['goodsnack', 2], ['plantfood', 1], ['tape_slaphappy', 1], ['shinyrock', 1]],
  sign: 'MULCHWOOD. Stay on the path. The path does not stay on you.',
  ...wilds([10, 13], MULCHWOOD),
  npcs: [
    npc('mwa', 'intern', ['Hi! Have you considered a career in Nixie-based direct sales? No? Me neither. And yet.', 'They gave me a lanyard. And one for my Nixie. Hers has a little light on it. She hasn\'t chased a single moth since.']),
    { id: 'legend150', look: 'baby', dir: 0, nixie: sid('Melancollie'), script: 'legend:Melancollie', showIf: 'champion', hideIf: 'got_Melancollie' },
  ],
}));
care('mulchhollow', 'Mulch Hollow', { nanny: false });
shop('mulchhollow', 'Mulch Hollow');
hall(2, 'mulchhollow', 'Mulch Hollow', 2, [13, 15]);
house('mh_house1', 'mulchhollow', 'A House', 0, [{ id: 'a', x: 5, y: 3, dir: 2, look: 'gymbro', talk: ['Coach Kyle\'s whole team hits five, six times a move. Each hit builds Momentum.', 'You know what doesn\'t care about that? Constitution. And Thorns. Thorns love that.'] }]);
house('mh_house2', 'mulchhollow', 'A House', 1, [{ id: 'a', x: 2, y: 3, dir: 3, look: 'retiree', name: 'Move Tutor', script: 'relearn' }]);
def('mulchhollow', () => genTown({
  id: 'mulchhollow', name: 'Mulch Hollow', biome: 'forest', exits: { w: true, n: true }, zone: 2,
  buildings: [
    { kind: 'care', to: 'mulchhollow_care', sign: 'CARE CLUB. Now with a second Dale.' },
    { kind: 'hall', to: 'mulchhollow_hall', sign: 'MULCH HOLLOW TAMER HALL. Master Tamer: COACH KYLE. "REPS! REPS! REPS!"' },
    { kind: 'shop', to: 'mulchhollow_shop', sign: 'CORNER STORE.' },
    { kind: 'house3', to: 'mh_house1' },
    { kind: 'hut', to: 'mh_house2', sign: 'MOVE TUTOR. "I remember what your Nixies forgot."' },
  ],
  sign: 'MULCH HOLLOW. Home of the Hollow Hustle 5K, 10K and 100K.',
  npcs: [
    npc('mh1', 'jogger', ['Everyone here runs. I don\'t know from what.'], { wander: true }),
    npc('mh2', 'barista', ['Two of the same playstyle on your team and they Resonate. All four, and it gets silly.', 'Check Info in your menu, on the Tamer Card tab. It tells you what\'s Resonating.']),
    npc('mh3', 'hiker', ['When you swap, the Nixie that leaves loses every boost. Its moves stay in your deck, though. Even if it\'s knocked out.']),
  ],
  pickups: [['juicebox', 2]],
}));

// ------------------------------------------------------------------ zone 3: Port Brine (Venom)

def('route3', () => genRoute({
  id: 'route3', name: 'Route 3', orient: 'v', len: 52, biome: 'beach', grass: 0.7, water: 3, ledges: 2, zone: 3,
  trainers: tr('r3', 6, 3, [14, 18]), pickups: [['smoothie', 2], ['fancysnack', 1], ['antacid', 3], ['tape_fester', 1], ['giftcard', 1]],
  sign: 'ROUTE 3. Coast Road. No lifeguard. No refunds.',
  doors: [{ at: 0.55, to: 'seacave1' }],
  ...wilds([13, 17], ROUTE3, [13, 18]),
  npcs: [npc('r3a', 'angler', ['There\'s a cave in the cliff. Men in lanyards keep going in with crates. The crates come out squeaking.', 'Then they come out quiet.'])],
}));
def('seacave1', () => genCave({
  id: 'seacave1', name: 'Sea Cave', w: 34, h: 30, gates: { s: 0.5 }, links: [{ to: 'seacave2', tx: -1, ty: -1 }], zone: 3, pools: 5,
  trainers: [...tr('sc', 3, 3, [16, 19]), ...tr('scs', 3, 10, [16, 19])], pickups: [['smoothie', 1], ['smellingsalts', 1], ['shinyrock', 2], ['midnightsnack', 3]],
  ...wilds([15, 19], SEACAVE),
}));
def('seacave2', () => genCave({
  id: 'seacave2', name: 'Sea Cave Depths', w: 30, h: 26, links: [{ to: 'seacave1', tx: -1, ty: -1 }], zone: 3, pools: 4,
  trainers: [...tr('sc2s', 3, 10, [17, 20]), 'syn_admin2'], pickups: [['proteinshake', 1], ['tape_miasma', 1], ['blueprints', 1], ['giftcard', 1]],
  ...wilds([16, 20], SEACAVE),
  npcs: [{ id: 'legend151', look: 'baby', dir: 0, nixie: sid('Dozerman'), script: 'legend:Dozerman', showIf: 'champion', hideIf: 'got_Dozerman' }],
}));
care('portbrine', 'Port Brine');
shop('portbrine', 'Port Brine');
hall(3, 'portbrine', 'Port Brine', 3, [19, 20]);
house('pt_house1', 'portbrine', 'A House', 0, [{ id: 'a', x: 5, y: 3, dir: 2, look: 'angler', talk: ['Poison doesn\'t care about Defense. Two and a half percent a stack, every turn, and one stack wears off.', 'It all washes off if the poor thing leaves the fight, though. Swapping is a cure.'] }]);
house('pt_house2', 'portbrine', 'A House', 1, [{ id: 'a', x: 2, y: 3, dir: 3, look: 'chef', name: 'Snack Chef', script: 'snackChef' }]);
def('portbrine', () => genTown({
  id: 'portbrine', name: 'Port Brine', biome: 'beach', exits: { s: true, e: true }, zone: 3, pond: true,
  buildings: [
    { kind: 'care', to: 'portbrine_care', sign: 'CARE CLUB & DAYCARE. Dale is in. So is the Nanny.', signNuz: 'CARE CLUB. Dale is in. The Nanny is not: one Nixie an area, and no stork.' },
    { kind: 'hall', to: 'portbrine_hall', sign: 'PORT BRINE TAMER HALL. Master Tamer: MARGUERITE. "Pick Your Poison."' },
    { kind: 'shop', to: 'portbrine_shop', sign: 'CORNER STORE. Bait. Tackle. Chardonnay.' },
    { kind: 'house', to: 'pt_house1' },
    { kind: 'house2', to: 'pt_house2', sign: 'THE SNACK CHEF. "I can tell how much they like you."' },
  ],
  sign: 'PORT BRINE. Fishing Village. Seven Wine Bars.',
  npcs: [
    npc('pt1', 'winemom', ['Marguerite once out-waited a hurricane.', 'Bring something that cleanses, or something that ends things quickly. She does neither.']),
    npc('pt2', 'swimmer', ['The desert road east is blocked by cracked boulders. You\'d need to blow them up.', 'Synergy has crates of fireworks in the Sea Cave. For "team-building."'], { wander: true }),
    npc('pt3', 'kid', ['Some Nixies only evolve if you trade them to a friend! The Friend Desk at a Care Club does it. There\'s one right here.', 'My friend\'s Nixie got a lanyard for its birthday. Now it doesn\'t play tag. It just stands where you put it.'], { nuzTalk: ['Some Nixies only evolve if you trade them to a friend! Not in a Nuzlocke, though. Nobody is at the Friend Desk for you.', 'My uncle says a man in Saltlick City does "imports." He says it with his fingers, like that.'] }),
  ],
  pickups: [['goodsnack', 2]],
}));

// ------------------------------------------------------------------ zone 4: Grumble Gulch (Spiker)

def('route4', () => genRoute({
  id: 'route4', name: 'Route 4', orient: 'h', len: 56, biome: 'desert', grass: 0.7, zone: 4, trees: 0.7,
  barrier: { at: 0.2, tile: T.BOULDER }, trainers: [...tr('r4', 6, 4, [26, 30]), 'rival3'], pickups: [['smoothie', 2], ['fancysnack', 2], ['smellingsalts', 1], ['tape_canopener', 1], ['glowstick', 1], ['gummyatk', 1]],
  sign: 'ROUTE 4. The Dry Road. Next water: no.',
  ...wilds([23, 29], ROUTE4),
  npcs: [npc('r4a', 'biker', ['Gulch folk are prickly. So are their Nixies. Every little hit you land costs you.', 'One big swing. That\'s how you get through thorns.'])],
}));
care('grumblegulch', 'Grumble Gulch');
shop('grumblegulch', 'Grumble Gulch');
hall(4, 'grumblegulch', 'Grumble Gulch', 4, [32, 34]);
house('gg_house1', 'grumblegulch', 'A House', 0, [{ id: 'a', x: 5, y: 3, dir: 2, look: 'miner', talk: ['Thorns bite once for every hit. A nine-hit combo into a Spiker is nine bad decisions.'] }]);
house('gg_house2', 'grumblegulch', 'A House', 1, [{ id: 'a', x: 2, y: 3, dir: 3, look: 'punk', talk: ['Somebody left a scooter charger here. Is it yours? It\'s mine now.'] }]);
def('grumblegulch', () => genTown({
  id: 'grumblegulch', name: 'Grumble Gulch', biome: 'desert', exits: { w: true, n: true }, zone: 4,
  buildings: [
    { kind: 'care', to: 'grumblegulch_care', sign: 'CARE CLUB. Dale says howdy.' },
    { kind: 'hall', to: 'grumblegulch_hall', sign: 'GRUMBLE GULCH TAMER HALL. Master Tamer: DUSTY. "Don\'t Touch."' },
    { kind: 'shop', to: 'grumblegulch_shop', sign: 'GENERAL STORE.' },
    { kind: 'hut', to: 'gg_house1' },
    { kind: 'house3', to: 'gg_house2' },
  ],
  sign: 'GRUMBLE GULCH. Est. Out of Spite.',
  npcs: [
    npc('gg1', 'biker', ['Dusty\'s been sittin\' in that hall since before the road was paved. Road still ain\'t paved.']),
    npc('gg2', 'retiree', ['The swamp up north smells like a spa. That\'s because they built a spa on it.', 'Synergy Wellness. Nixies go in. Calm ones come out. Too calm, if you ask me. Nobody asks me.'], { wander: true }),
  ],
  pickups: [['smoothie', 1]],
}));

// ------------------------------------------------------------------ zone 5: Fogbottom (Nurturer)

def('route5', () => genRoute({
  id: 'route5', name: 'Route 5', orient: 'v', len: 56, biome: 'swamp', grass: 1, water: 5, trees: 1.4, zone: 5,
  trainers: tr('r5', 7, 5, [29, 34]), pickups: [['proteinshake', 1], ['fancysnack', 2], ['scentedcandle', 1], ['tape_cozyblanket', 1], ['comfortfood', 3], ['gummyhp', 1]],
  sign: 'ROUTE 5. Fogbottom Wetlands. Please Enjoy The Smell.',
  ...wilds([27, 33], ROUTE5, [25, 33]),
  npcs: [npc('r5a', 'monk', ['Fern\'s Nixies heal faster than most things can hurt them.', 'You need a big burst, or Poison, or something that just keeps getting stronger. Or all three.'])],
}));
care('fogbottom', 'Fogbottom');
shop('fogbottom', 'Fogbottom');
hall(5, 'fogbottom', 'Fogbottom', 5, [35, 37]);
house('fb_house1', 'fogbottom', 'A House', 0, [{ id: 'a', x: 5, y: 3, dir: 2, look: 'witch', talk: ['I sell candles that smell like "Ocean Regret." A certain little skunk goes wild for them.'] }]);
house('fb_house2', 'fogbottom', 'A House', 1, [{ id: 'a', x: 2, y: 3, dir: 3, look: 'monk', talk: ['Some Nixies evolve only when they adore you. Treats and playtime at the Care Club. Battles together. Not fainting helps.'] }]);
def('fogbottom', () => genTown({
  id: 'fogbottom', name: 'Fogbottom', biome: 'swamp', exits: { s: true, w: true }, zone: 5, pond: true,
  buildings: [
    { kind: 'care', to: 'fogbottom_care', sign: 'CARE CLUB & DAY SPA.' },
    { kind: 'hall', to: 'fogbottom_hall', sign: 'FOGBOTTOM WELLNESS CENTER. Master Tamer: FERN. "Outlast."' },
    { kind: 'shop', to: 'fogbottom_shop', sign: 'APOTHECARY & GIFTS.' },
    { kind: 'house2', to: 'fb_house1' },
    { kind: 'house', to: 'fb_house2' },
  ],
  sign: 'FOGBOTTOM. A Wellness Community. Cucumber Water Is Mandatory.',
  npcs: [
    npc('fb1', 'monk', ['Breathe in the fog. Hold it. It\'s mostly swamp gas. Let it go.', 'I have meditated for thirty years to quiet my mind. Those collars do it to a Nixie in a second. It is not peace. Peace is chosen.']),
    npc('fb2', 'winemom', ['Saltlick City is across the lake to the west. No bridge. You\'d need to float.', 'Fern gives her inflatable flamingo to tamers she respects.'], { wander: true }),
  ],
  pickups: [['proteinshake', 1]],
}));

// ------------------------------------------------------------------ zone 6: Saltlick City (Saboteur) and Synergy HQ

def('route6', () => genRoute({
  id: 'route6', name: 'Route 6', orient: 'h', len: 54, biome: 'beach', lake: true, zone: 6,
  trainers: tr('r6', 9, 6, [36, 40]), pickups: [['proteinshake', 2], ['fancysnack', 2], ['tape_tagyoureit', 1], ['oldsweater', 1], ['gummyspe', 1]],
  ...wilds([34, 39], ROUTE6, [33, 40]),
}));
care('saltlick', 'Saltlick City');
shop('saltlick', 'Saltlick City');
hall(6, 'saltlick', 'Saltlick City', 6, [43, 45]);
house('sl_house1', 'saltlick', 'An Apartment', 0, [{ id: 'a', x: 5, y: 3, dir: 2, look: 'nerd', talk: ['An Exposed Nixie takes forty percent more damage. Synergy calls it "radical transparency."'] }]);
house('sl_house2', 'saltlick', 'An Apartment', 1, [{ id: 'a', x: 2, y: 3, dir: 3, look: 'trader', name: 'Shady Trader', script: 'trader' }]);
const HQ1 = ['###############', '#s..D.D.D...X.#', '#.............#', '#.DD.DD.DD.DD.#', '#.............#', '#.DD.DD.DD.DD.#', '#.............#', '#.P.........P.#', '#......M......#', '###############'];
const HQ2 = ['###############', '#s..X...D.D..s#', '#.............#', '#.DD.DD.KK.DD.#', '#.............#', '#.DD.KK.DD.DD.#', '#.............#', '#.P.........P.#', '###############'];
const HQ3 = ['###############', '#...P..p..P..s#', '#.............#', '#..kkkkkkkkk..#', '#..k.......k..#', '#..kkkkkkkkk..#', '#.............#', '#.U.........U.#', '###############'];
def('hq1', () => genRoom({
  id: 'hq1', name: 'Synergy Solutions: Lobby', rows: HQ1, biome: 'office', exit: { to: 'saltlick', x: -1, y: -1 }, music: 'synergy', zone: 6,
  links: [{ x: 1, y: 1, to: 'hq2', tx: -1, ty: -1 }],
  npcs: [
    { id: 'hq1_1', x: 3, y: 2, dir: 0, look: 'intern', trainer: registerTrainers(['hq1_1'], 10, [39, 43])[0], sight: 3 },
    { id: 'hq1_2', x: 10, y: 4, dir: 2, look: 'manager', trainer: registerTrainers(['hq1_2'], 10, [40, 44])[0], sight: 4 },
    { id: 'hq1_3', x: 6, y: 6, dir: 3, look: 'manager', trainer: registerTrainers(['hq1_3'], 10, [40, 44])[0], sight: 4 },
    { id: 'desk', x: 12, y: 2, dir: 2, look: 'intern', name: 'Reception', talk: ['Welcome to Synergy Solutions! Do you have an appointment? Nobody does. Nobody ever has.', 'Wait. Your face is on our wall. "Employee of the Year," two years ago. Then somebody put a sticky note over it.'] },
  ],
}));
def('hq2', () => genRoom({
  id: 'hq2', name: 'Synergy Solutions: Open Office', rows: HQ2, biome: 'office', music: 'synergy', zone: 6,
  links: [{ x: 1, y: 1, to: 'hq1', tx: -1, ty: -1 }, { x: 13, y: 1, to: 'hq3', tx: -1, ty: -1 }],
  npcs: [
    { id: 'hq2_1', x: 4, y: 2, dir: 0, look: 'manager', trainer: registerTrainers(['hq2_1'], 10, [42, 45])[0], sight: 3 },
    { id: 'hq2_2', x: 9, y: 4, dir: 2, look: 'intern', trainer: registerTrainers(['hq2_2'], 10, [42, 45])[0], sight: 4 },
    { id: 'hq2_3', x: 4, y: 6, dir: 3, look: 'manager', trainer: registerTrainers(['hq2_3'], 10, [43, 46])[0], sight: 4 },
    { id: 'syn_admin3', x: 11, y: 2, dir: 2, look: 'manager', trainer: 'syn_admin3', sight: 3 },
  ],
  pickups: [['proteinshake', 6, 6, 2], ['tape_paperjam', 12, 6]],
}));
def('hq3', () => genRoom({
  id: 'hq3', name: 'Synergy Solutions: Executive Suite', rows: HQ3, biome: 'office', music: 'synergy', zone: 6,
  links: [{ x: 13, y: 1, to: 'hq2', tx: -1, ty: -1 }],
  npcs: [
    { id: 'syn_ceo', x: 7, y: 2, dir: 0, look: 'ceo', trainer: 'syn_ceo', sight: 0 },
    { id: 'cage', x: 2, y: 4, dir: 3, look: 'baby', nixie: sid('Capybuddy'), talk: ['A Capybuddy in a tiny lanyard. It doesn\'t look at you. It looks at the little light on its collar, and waits to be told what to feel.'], hideIf: 't_syn_ceo' },
  ],
}));
def('saltlick', () => genTown({
  id: 'saltlick', name: 'Saltlick City', biome: 'city', w: 38, h: 30, exits: { e: true, n: true }, zone: 6,
  buildings: [
    { kind: 'care', to: 'saltlick_care', sign: 'CARE CLUB. Dale works doubles here.' },
    { kind: 'office', to: 'hq1', sign: 'SYNERGY SOLUTIONS LLC. "Be Your Own Boss (Terms Apply)."' },
    { kind: 'hall', to: 'saltlick_hall', script: 'hallDoor:6', sign: 'SALTLICK TAMER HALL. Master Tamer: PHYLLIS, Internal Audit.' },
    { kind: 'shop', to: 'saltlick_shop', sign: 'MEGA MART EXPRESS.' },
    { kind: 'house2', to: 'sl_house1' },
    { kind: 'post', to: 'sl_house2', sign: 'PARCELS & "IMPORTS."' },
  ],
  sign: 'SALTLICK CITY. Business Capital of the Greater Fernwick Area.',
  npcs: [
    npc('sl1', 'manager', ['Synergy took the whole tower. They say every Nixie is a "brand ambassador." Mine hasn\'t wagged in four months.', 'Phyllis at the Tamer Hall won\'t open until they\'re gone. She audits them weekly. She found things. She won\'t say what.']),
    npc('sl2', 'influencer', ['The tunnel north is pitch black. I went in to film and came out with nine minutes of screaming.'], { wander: true }),
    npc('sl3', 'nerd', ['Debuffs go away when a Nixie is swapped out. People forget that. Synergy counts on people forgetting that.']),
  ],
  pickups: [['fancysnack', 2]],
}));

// ------------------------------------------------------------------ zone 7: Cinderhaven (Berserker)

def('gloomtunnel', () => genCave({
  id: 'gloomtunnel', name: 'Gloom Tunnel', w: 30, h: 44, gates: { s: 0.5, n: 0.5 }, zone: 7, dark: true,
  trainers: tr('gt', 5, 7, [39, 43]), pickups: [['proteinshake', 2], ['smellingsalts', 2], ['midnightsnack', 4], ['tape_nottoday', 1]],
  ...wilds([34, 42], GLOOMTUNNEL),
}));
def('route7', () => genRoute({
  id: 'route7', name: 'Route 7', orient: 'v', len: 50, biome: 'volcano', grass: 0.9, trees: 1.2, zone: 7,
  trainers: [...tr('r7', 6, 7, [41, 45]), 'rival4'], pickups: [['proteinshake', 2], ['fancysnack', 3], ['tape_allin', 1], ['gummydef', 1], ['espresso', 1]],
  sign: 'ROUTE 7. Ash Road. Mount Regret ahead. You will.',
  ...wilds([38, 44], ROUTE7),
}));
care('cinderhaven', 'Cinderhaven');
shop('cinderhaven', 'Cinderhaven');
hall(7, 'cinderhaven', 'Cinderhaven', 7, [45, 47]);
house('ch_house1', 'cinderhaven', 'A House', 0, [{ id: 'a', x: 5, y: 3, dir: 2, look: 'wrestler', talk: ['Berserkers pay HP to hit harder, and hit harder the more hurt they are.', 'So Guard the big one, then finish them while they\'re limping. Or dodge. Dodging works on anything that hits once.'] }]);
house('ch_house2', 'cinderhaven', 'A House', 1, [{ id: 'a', x: 2, y: 3, dir: 3, look: 'chef', talk: ['I run a hot-sauce stand at the foot of an active volcano. It\'s called "Mild."', 'Nobody\'s buying hot sauce this week. I\'ve been giving it to the tamers going north. They need the courage more than I need the money.'] }]);
def('mtregret1', () => genCave({
  id: 'mtregret1', name: 'Mount Regret', w: 34, h: 32, biome: 'cave', gates: { s: 0.5 }, links: [{ to: 'mtregret2', tx: -1, ty: -1 }], zone: 7, pools: 6, poolTile: T.LAVA, backdrop: 'volcano',
  trainers: tr('mr', 5, 7, [43, 47]), pickups: [['brunch', 1], ['espresso', 1], ['tape_adrenaline', 1], ['gummyatk', 1]],
  ...wilds([40, 46], MTREGRET),
}));
def('mtregret2', () => genCave({
  id: 'mtregret2', name: 'Mount Regret Summit', w: 26, h: 24, biome: 'cave', links: [{ to: 'mtregret1', tx: -1, ty: -1 }], zone: 7, pools: 5, poolTile: T.LAVA, backdrop: 'volcano',
  trainers: tr('mr2', 3, 7, [45, 48]), pickups: [['brunch', 1], ['tape_showstopper', 1], ['birthdaycake', 1]],
  ...wilds([43, 47], MTREGRET),
  npcs: [{ id: 'legend152', look: 'baby', dir: 0, nixie: sid('Hangryhound'), script: 'legend:Hangryhound', showIf: 'champion', hideIf: 'got_Hangryhound' }],
}));
def('cinderhaven', () => {
  const m = genTown({
    id: 'cinderhaven', name: 'Cinderhaven', biome: 'volcano', exits: { s: true, e: true }, zone: 7,
    buildings: [
      { kind: 'care', to: 'cinderhaven_care', sign: 'CARE CLUB. Dale is slightly singed.' },
      { kind: 'hall', to: 'cinderhaven_hall', sign: 'CINDERHAVEN TAMER HALL. Master Tamer: REX "THE WRECKING BALL" KOWALSKI.' },
      { kind: 'shop', to: 'cinderhaven_shop', sign: 'CORNER STORE. Fire Sale (Ongoing).' },
      { kind: 'cavedoor', to: 'mtregret1', sign: 'MOUNT REGRET. Trail Closed. (It\'s never closed. That\'s the problem.)' },
      { kind: 'house', to: 'ch_house1' },
      { kind: 'house3', to: 'ch_house2' },
    ],
    sign: 'CINDERHAVEN. Property Values: Explosive. Spirit: Unbroken.',
    npcs: [
      npc('ci1', 'gymbro', ['Rex retired from wrestling nine times. Lost the hall once. Punched the trophy.', 'He hasn\'t slept this week. He sits in the hall with the doors open, so the town\'s last free Nixies know where to run.']),
      npc('ci2', 'miner', ['Past the mountain it\'s nothing but snow. Don\'t ask me how. Bad zoning.', 'The snow towns still have wild Nixies. For now. The collared herds went that way two nights ago.'], { wander: true }),
    ],
    pickups: [['proteinshake', 2]],
  });
  return m;
});

// ------------------------------------------------------------------ zone 8: Chillington (Mystic)

def('route8', () => genRoute({
  id: 'route8', name: 'Route 8', orient: 'h', len: 58, biome: 'snow', grass: 0.9, trees: 1.3, water: 2, zone: 8,
  trainers: tr('r8', 7, 8, [49, 54]), pickups: [['brunch', 1], ['fancysnack', 3], ['tape_ward', 1], ['gummyspd', 1], ['gummyspa', 1], ['giftcard', 2]],
  sign: 'ROUTE 8. Black Diamond. Hot Chocolate: 2 Miles.',
  ...wilds([44, 50], ROUTE8),
}));
care('chillington', 'Chillington');
shop('chillington', 'Chillington');
hall(8, 'chillington', 'Chillington', 8, [54, 56]);
house('cl_house1', 'chillington', 'A Chalet', 0, [{ id: 'a', x: 5, y: 3, dir: 2, look: 'librarian', talk: ['Mystics hum to store Mana, then spend all of it on one spell.', 'Hit them while they hum. Or bring Sp. Def. Vesper charges late fees in pain.'] }]);
house('cl_house2', 'chillington', 'A Chalet', 1, [{ id: 'a', x: 2, y: 3, dir: 3, look: 'skier', talk: ['I came here for one ski season in 1996.', 'I\'m staying for this one too. Somebody has to keep the cocoa hot for whoever stops it.'] }]);
def('chillington', () => genTown({
  id: 'chillington', name: 'Chillington', biome: 'snow', exits: { w: true, n: true }, zone: 8,
  buildings: [
    { kind: 'care', to: 'chillington_care', sign: 'CARE CLUB. Dale has a scarf now.' },
    { kind: 'hall', to: 'chillington_hall', sign: 'CHILLINGTON PUBLIC LIBRARY & TAMER HALL. Master Tamer: VESPER. "Shh."' },
    { kind: 'shop', to: 'chillington_shop', sign: 'SKI SHOP & SUNDRIES.' },
    { kind: 'house2', to: 'cl_house1' },
    { kind: 'house', to: 'cl_house2' },
  ],
  sign: 'CHILLINGTON. Elevation: Yes.',
  npcs: [
    npc('cl1', 'skier', ['The World Tamer League is past Victory Road. You need eight stamps on your loyalty card to get in.', 'The championship goes out live on Thursday. Every screen in the region. They say every collar, too.']),
    npc('cl2', 'goth', ['Vesper once shushed an avalanche.', 'She has been reading Synergy\'s patents all week. She hasn\'t shushed anyone in days. That\'s how you know it\'s bad.'], { wander: true }),
  ],
  pickups: [['brunch', 1]],
}));

// ------------------------------------------------------------------ the road to the League

def('route9', () => genRoute({
  id: 'route9', name: 'Route 9', orient: 'v', len: 48, biome: 'snow', grass: 1, trees: 1.2, ledges: 3, zone: 9,
  trainers: [...tr('r9', 6, 9, [58, 62]), 'rival5'], pickups: [['brunch', 2], ['espresso', 1], ['tape_lightshow', 1], ['birthdaycake', 1]],
  sign: 'ROUTE 9. Last Chance For Snacks. Last Chance, Generally.',
  ...wilds([52, 59], ROUTE9),
}));
def('victoryroad1', () => genCave({
  id: 'victoryroad1', name: 'Victory Road', w: 36, h: 40, biome: 'icecave', gates: { s: 0.5 }, links: [{ to: 'victoryroad2', tx: -1, ty: -1 }], zone: 9, pools: 4,
  trainers: tr('vr', 6, 9, [60, 65]), pickups: [['brunch', 2], ['espresso', 2], ['forbiddensnack', 1], ['gummyhp', 1]],
  ...wilds([56, 62], VICTORYROAD),
}));
def('victoryroad2', () => genCave({
  id: 'victoryroad2', name: 'Victory Road Heights', w: 34, h: 36, biome: 'icecave', gates: { n: 0.5 }, links: [{ to: 'victoryroad1', tx: -1, ty: -1 }], zone: 9, pools: 3,
  trainers: tr('vr2', 6, 9, [61, 66]), pickups: [['brunch', 2], ['tape_showstopper', 1], ['birthdaycake', 1]],
  ...wilds([57, 64], VICTORYROAD),
  npcs: [{ id: 'legend153', look: 'baby', dir: 0, nixie: sid('Corgiggle'), script: 'legend:Corgiggle', showIf: 'champion', hideIf: 'got_Corgiggle' }],
}));
care('plateau', 'Tamer Plateau');
shop('plateau', 'Tamer Plateau');
def('plateau', () => genTown({
  id: 'plateau', name: 'Tamer Plateau', biome: 'snow', w: 30, h: 26, exits: { s: true }, zone: 9, music: 'league',
  buildings: [
    { kind: 'gate', to: 'league1', script: 'leagueDoor', sign: 'WORLD TAMER LEAGUE. Loyalty Card Required. No Outside Food.' },
    { kind: 'care', to: 'plateau_care', sign: 'CARE CLUB. The original Dale.' },
    { kind: 'shop', to: 'plateau_shop', sign: 'LEAGUE GIFT SHOP.' },
  ],
  sign: 'TAMER PLATEAU. Tonight: The Thursday Broadcast, Presented By Synergy Solutions.',
  npcs: [
    npc('pl1', 'retiree', ['Four rooms, then the Champion. No going back out for snacks. I\'ve asked.', 'See the clock on the tower? It\'s counting down, not up. The broadcast starts at midnight.']),
    npc('pl2', 'ranger', ['The Champion\'s held the title nineteen years. Nobody knows who it is. Only shows up Thursdays.', 'Today is Thursday.']),
  ],
}));

const LEAGUE = ['###########', '#....s....#', '#.........#', '#..kkkkk..#', '#..k...k..#', '#..k...k..#', '#..kkkkk..#', '#.L.....L.#', '#.........#', '#....M....#', '###########'];
const leagueRoom = (n: number, bossId: string, name: string): void => {
  const id = n === 5 ? 'champion' : `league${n}`;
  const next = n === 4 ? 'champion' : n === 5 ? 'halloffame' : `league${n + 1}`;
  const prev = n === 1 ? 'plateau' : `league${n - 1}`;
  def(id, () => {
    const m = genRoom({
      id, name, rows: LEAGUE, biome: 'league', music: 'league', zone: 9, backdrop: 'league',
      exit: n === 1 ? { to: prev, x: -1, y: -1 } : undefined,
      links: [{ x: 5, y: 1, to: next, tx: -1, ty: -1 }],
      npcs: [
        { id: bossId, x: 5, y: 2, dir: 0, look: 'kid', trainer: bossId, sight: 0, hideIf: `t_${bossId}` },
        { id: `${bossId}_done`, x: 3, y: 2, dir: 3, look: 'kid', trainer: bossId, sight: 0, showIf: `t_${bossId}` },
        // swaps you to another of the three teams picked at the door (scenes/town.ts leagueSwitch)
        { id: `attendant${n}`, x: 8, y: 8, dir: 2, look: 'clerk', name: 'Attendant', script: 'leagueSwitch' },
        // the League's own Fighting Addict, in the first room, to warm up on as often as you like
        ...(n === 1 ? [{ id: 'addict9', x: 1, y: 1, dir: 0, look: 'addict9', name: ADDICTS[8]!.name, script: 'addict:9' }] : []),
      ],
    });
    // rooms after the first have no way back: the mat is just a mat
    if (n > 1) m.warps = m.warps.filter((w) => w.to === next);
    return m;
  });
};
leagueRoom(1, 'elite1', 'League: The Ring');
leagueRoom(2, 'elite2', 'League: The Stage');
leagueRoom(3, 'elite3', 'League: The Van');
leagueRoom(4, 'elite4', 'League: The Lobby');
leagueRoom(5, 'champion', 'League: The Champion\'s Kitchen');
def('halloffame', () => genRoom({
  id: 'halloffame', name: 'Hall of Fame', rows: ['#########', '#U..p..U#', '#.......#', '#..kkk..#', '#..kkk..#', '#.......#', '#########'], biome: 'league', music: 'victory',
  npcs: [{ id: 'fame', x: 4, y: 2, dir: 0, look: 'champion', name: 'Mom', script: 'hallOfFame' }],
}));

// ------------------------------------------------------------------ how the outdoor maps join up

const link = (a: string, dir: 'n' | 'e', b: string): void => {
  const fa = builders[a]!;
  const fb = builders[b]!;
  builders[a] = () => {
    const m = fa();
    m.edges[dir] = b;
    return m;
  };
  builders[b] = () => {
    const m = fb();
    m.edges[dir === 'n' ? 's' : 'w'] = a;
    return m;
  };
};
link('dozewater', 'n', 'route1');
link('route1', 'n', 'pebblebrook');
link('pebblebrook', 'e', 'route2');
link('route2', 'e', 'mulchwood');
link('mulchwood', 'e', 'mulchhollow');
link('mulchhollow', 'n', 'route3');
link('route3', 'n', 'portbrine');
link('portbrine', 'e', 'route4');
link('route4', 'e', 'grumblegulch');
link('grumblegulch', 'n', 'route5');
link('route5', 'n', 'fogbottom');
link('route6', 'e', 'fogbottom');
link('saltlick', 'e', 'route6');
link('saltlick', 'n', 'gloomtunnel');
link('gloomtunnel', 'n', 'route7');
link('route7', 'n', 'cinderhaven');
link('cinderhaven', 'e', 'route8');
link('route8', 'e', 'chillington');
link('chillington', 'n', 'route9');
link('route9', 'n', 'victoryroad1');
link('victoryroad2', 'n', 'plateau');
// caves reached through a door on another map leave by their south edge back to it
for (const [cave, outside] of [['seacave1', 'route3'], ['mtregret1', 'cinderhaven']] as [string, string][]) {
  const f = builders[cave]!;
  builders[cave] = () => {
    const m = f();
    m.edges.s = outside;
    return m;
  };
}

// ------------------------------------------------------------------ the road onward is shut until the Master Tamer is beaten

interface Roadblock {
  /** which Master Tamer's stamp opens it */
  stamp: number;
  town: string;
  /** the side of town the road onward leaves by */
  dir: 'n' | 'e';
  look: string;
  name: string;
  /** what the two people standing in the road say */
  a: string[];
  b: string[];
  /** what the one who stays beside the road says once it is open */
  after: string[];
}

/**
 * No town's road onward can be taken until its Master Tamer is beaten. Two of the eight need what the Tamer hands
 * over: Brenda's katana for the bamboo across Route 2, and Fern's flamingo for the lake that is Route 6. On the other
 * six, two people stand in the gate until you have the stamp; after that one of them waits beside the road and says
 * why they moved. (The cracked boulders on Route 4 need the Sea Cave's fireworks as well.)
 *
 * A save that was already beyond one of these roads when they were closed keeps it open: Overworld.load sets
 * `past<n>` whenever you are somewhere past road n without stamp n, and the people in the road stay away for it.
 */
export const ROADBLOCKS: Roadblock[] = [
  {
    stamp: 2, town: 'mulchhollow', dir: 'n', look: 'jogger', name: 'Race Marshal',
    a: ['Road\'s closed! The Hollow Hustle 100K runs straight up the coast road, and it isn\'t over until Coach Kyle says it\'s over.', 'He won\'t say it\'s over until somebody beats him. That\'s the whole format. Nobody thought it through.'],
    b: ['No crossing the course. I\'d let you through, but then I\'d have to jog after you and write you up, and I\'m only at nine hundred steps.'],
    after: ['You beat Coach Kyle! He called the race on the spot. Everybody got a medal. He made me give mine back for walking.'],
  },
  {
    stamp: 3, town: 'portbrine', dir: 'e', look: 'winemom', name: 'Regular',
    a: ['Excuse you. This is the line for Marguerite\'s Thursday tasting. It runs right across the road, and nobody is cutting through it. We\'ve been here since Tuesday.'],
    b: ['She doesn\'t pour until she\'s done with her challengers. Go and finish her off, would you, sweetie? I\'m sober and I hate it.'],
    after: ['Marguerite started pouring the second you beat her. The line\'s gone. So is the Chardonnay. The road is all yours, darling.'],
  },
  {
    stamp: 4, town: 'grumblegulch', dir: 'n', look: 'biker', name: 'Gulch Rider',
    a: ['Road\'s shut. Dusty says nobody rides north till they\'ve shown they can take a hit.', 'Dusty says about six things a year. That was one of \'em.'],
    b: ['We ain\'t a gang. We\'re a homeowners\' association with motorcycles. Go get Dusty\'s stamp.'],
    after: ['Dusty nodded. At YOU. Forty years I\'ve known him, and I got half a nod once. Road\'s open.'],
  },
  {
    stamp: 6, town: 'saltlick', dir: 'n', look: 'manager', name: 'Auditor',
    a: ['The tunnel is sealed. An unlit public thoroughfare: code 14-B. Internal Audit signs the release, and Internal Audit is Phyllis.'],
    b: ['I can\'t let you past this tape. It isn\'t even tape. It\'s a strongly worded memo. It works better.'],
    after: ['Phyllis signed your release. In triplicate. I have never seen her use the good pen before. Mind the dark.'],
  },
  {
    stamp: 7, town: 'cinderhaven', dir: 'e', look: 'wrestler', name: 'Tag Partner',
    a: ['NOBODY GOES OVER THE PASS! Rex\'s rule! The collared herds went that way, and anybody who can\'t beat Rex comes back on a stretcher.', 'He carries the stretcher. He is very tired.'],
    b: ['I\'m his tag-team partner. I tagged in for standing here. Go and beat him. He\'d love it. He\'d cry.'],
    after: ['You beat Rex! He cried! Told you! The pass is open. Bring \'em home, champ.'],
  },
  {
    stamp: 8, town: 'chillington', dir: 'n', look: 'ranger', name: 'League Steward',
    a: ['Route 9 is League property from here up. Loyalty card, please.', 'It takes all eight stamps. Vesper has the last one, at the library. She will not be rushed.'],
    b: ['No stamp, no mountain. I don\'t make the rules. A committee does, on Thursdays, and they are a nightmare.'],
    after: ['Eight stamps. Up you go. If you see the Champion, tell them the committee wants the trophy back for polishing.'],
  },
];

/** the closed roads that lie behind a place in this zone: to be there, you have been through them */
export function roadsBehind(zone: number): number[] {
  return ROADBLOCKS.filter((r) => zone > r.stamp).map((r) => r.stamp);
}

for (const r of ROADBLOCKS) {
  const f = builders[r.town]!;
  builders[r.town] = () => {
    const m = f();
    const g = m.gates[r.dir]!;
    // the road is two tiles wide where it leaves town: one person on each, facing in
    const [ax, ay, bx, by, sx, sy] = r.dir === 'n' ? [g, 1, g + 1, 1, g - 1, 2] : [m.w - 2, g, m.w - 2, g + 1, m.w - 3, g - 1];
    const shut = `stamp${r.stamp}|past${r.stamp}`;
    const facing = r.dir === 'n' ? 0 : 2;
    m.npcs.push(
      { id: `road${r.stamp}a`, x: ax, y: ay, dir: facing, look: r.look, name: r.name, talk: r.a, hideIf: shut },
      { id: `road${r.stamp}b`, x: bx, y: by, dir: facing, look: r.look, name: r.name, talk: r.b, hideIf: shut },
      { id: `road${r.stamp}c`, x: sx, y: sy, dir: r.dir === 'n' ? 3 : 0, look: r.look, name: r.name, talk: r.after, showIf: `stamp${r.stamp}` },
    );
    return m;
  };
}

/** what each town's shop sells, by how many stamps you have */
export function shopStock(stamps: number): string[] {
  const s = ['snack', 'juicebox', 'antacid'];
  if (stamps >= 1) s.push('goodsnack', 'chewtoy', 'freesample');
  if (stamps >= 2) s.push('smoothie', 'smellingsalts', 'theusual');
  if (stamps >= 3) s.push('fancysnack', 'midnightsnack', 'comfortfood');
  if (stamps >= 4) s.push('proteinshake');
  if (stamps >= 5) s.push('gummyhp', 'gummyatk', 'gummydef', 'gummyspa', 'gummyspd', 'gummyspe');
  if (stamps >= 6) s.push('brunch', 'espresso', 'glowstick', 'plantfood', 'scentedcandle', 'oldsweater', 'blueprints');
  if (stamps >= 8) s.push('birthdaycake');
  return s;
}

/** breeder gear the Nanny sells at the Daycare, by stamps */
export function gearStock(stamps: number): string[] {
  const s = ['eggcozy', 'moodlighting', 'babybook', 'spittingimage', 'milkmansnote'];
  if (stamps >= 5) s.push('familytree', 'carboncopy');
  return s;
}

/** mixtapes the Tape Guy sells, by stamps */
export function tapeStock(stamps: number): string[] {
  const tiers: string[][] = [
    ['tape_bigbonk', 'tape_shimmerbeam', 'tape_deepbreath'],
    ['tape_shakeitoff', 'tape_flex', 'tape_thickskin', 'tape_extrahelping'],
    ['tape_nogginknock', 'tape_haymaker', 'tape_bigidea', 'tape_deepthought', 'tape_cactusstance', 'tape_wardrobe'],
    ['tape_brickwall', 'tape_rightback', 'tape_freshlinens', 'tape_adrenaline', 'tape_doubletime'],
    ['tape_rumble', 'tape_dazzle', 'tape_secondwind', 'tape_drumroll', 'tape_truegrit', 'tape_mindspike'],
    ['tape_fortify', 'tape_popit', 'tape_donttouch', 'tape_grouphug', 'tape_sleightofpaw', 'tape_confiscate'],
  ];
  const out: string[] = [];
  tiers.forEach((t, i) => {
    if (stamps >= i) out.push(...t);
  });
  return out;
}

/** the town map whose Care Club a room id belongs to, for "last healed here" */
export function townOfRoom(roomId: string): string | null {
  const m = /^(.*)_care$/.exec(roomId);
  return m ? m[1]! : null;
}
