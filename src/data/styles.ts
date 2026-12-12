// The ten playstyles. They replace elemental types: a Nixie's style says how it fights, and a team gets a
// Resonance bonus for two of a style and a bigger one for four.
import type { StyleId } from '../game/types';

export interface StyleDef {
  id: StyleId;
  name: string;
  /** main, dark, light */
  color: [string, string, string];
  blurb: string;
  /** what beats it, in plain words (shown in the guide) */
  counter: string;
  /** the same, as styles, in the order `counter` names them (Trent builds his teams from these: world/trainers.ts) */
  beatenBy: StyleId[];
  two: string;
  four: string;
}

/**
 * The Resonance numbers (two of a style, and four), read by the battle rules and the texts above alike: tune them here.
 * Fractions are a share (0.15 is 15%); nurturer4 is a percentage of HP; the rest are counts.
 */
export const RES = {
  flurry2: 1, flurry4: 1, flurry4dmg: 0.25,
  slugger2: 0.05, slugger4: 0.3, slugger4dmg: 0.55,
  bulwark2: 1, bulwark2guard: 0, bulwark4: 0.32,
  mystic2: 0.18, mystic4: 0.28, mystic4start: 0, mystic4turn: 0,
  venom2: 1, venom4: 6, venom4tick: 0.35,
  spiker2: 0.05, spiker4: 2.2,
  nurturer2: 0, nurturer4: 25, nurturer4heal: 0.75,
  berserker2: 0.05, berserker4: 0.5, berserker4dmg: 0.55,
  trickster2: 0.05, trickster4: 2, trickster4spe: 0.2,
  saboteur2: 1, saboteur4: 5, saboteur4drop: 1,
};

export const STYLES: Record<StyleId, StyleDef> = {
  flurry: {
    id: 'flurry', name: 'Flurry', color: ['#f08838', '#a04818', '#ffd098'],
    blurb: 'Lots of little hits that build Momentum. After the first hit, only Constitution keeps a Defense up.',
    counter: 'Bulwarks and Spikers. Constitution shrugs off the little hits, and Thorns bite back on each one.',
    beatenBy: ['bulwark', 'spiker'],
    two: `Multi-hit moves build +${RES.flurry2} Momentum per play.`,
    four: `Multi-hit moves hit ${RES.flurry4 === 1 ? 'one extra time' : `${RES.flurry4} extra times`} and deal ${Math.round(RES.flurry4dmg * 100)}% more.`,
  },
  slugger: {
    id: 'slugger', name: 'Slugger', color: ['#d84840', '#882020', '#ffa8a0'],
    blurb: 'One enormous hit. Winds up, then flattens whatever is in front of it. Constitution means nothing to a single punch.',
    counter: 'Saboteurs sap its Attack, Mystics hit the side it never trained, and a Flurry gets there first.',
    beatenBy: ['saboteur', 'mystic', 'flurry'],
    two: `Single-hit moves deal +${Math.round(RES.slugger2 * 100)}% damage.`,
    four: `Single-hit moves ignore ${Math.round(RES.slugger4 * 100)}% of the target's defense and deal ${Math.round(RES.slugger4dmg * 100)}% more.`,
  },
  bulwark: {
    id: 'bulwark', name: 'Bulwark', color: ['#8890a0', '#484e60', '#d0d8e8'],
    blurb: 'A wall with a face. Stacks Defense, Guard and Constitution, then hits you with its Defense stat.',
    counter: 'Mystics and Venom go around the wall. A Slugger or a Berserker goes through it.',
    beatenBy: ['mystic', 'venom', 'slugger', 'berserker'],
    two: `Your Nixies have +${RES.bulwark2} Constitution and +${Math.round(RES.bulwark2guard * 100)}% Defense and Sp. Def.`,
    four: `+${Math.round(RES.bulwark4 * 100)}% Defense and Sp. Def.`,
  },
  mystic: {
    id: 'mystic', name: 'Mystic', color: ['#8868e0', '#483090', '#d0c0ff'],
    blurb: 'Special attackers. They hum to build Mana, then spend it all on one very large idea.',
    counter: 'Speed. Flurries and Tricksters knock it out while it is still humming.',
    beatenBy: ['flurry', 'trickster'],
    two: `Special moves deal +${Math.round(RES.mystic2 * 100)}% damage.`,
    four: [`Special moves deal another ${Math.round(RES.mystic4 * 100)}% more.`, RES.mystic4start ? `Each Nixie comes out with ${RES.mystic4start} Mana.` : '', RES.mystic4turn ? `It gains ${RES.mystic4turn} Mana each turn.` : ''].filter(Boolean).join(' '),
  },
  venom: {
    id: 'venom', name: 'Venom', color: ['#a050c0', '#582870', '#e0a8f0'],
    blurb: 'Poison ignores every defense and stacks. Venom Nixies hit like wet paper and win anyway.',
    counter: 'Mystics and Flurries end it before the Poison adds up. Saboteurs make its bites weaker still.',
    beatenBy: ['mystic', 'flurry', 'saboteur'],
    two: `Poison you apply has +${RES.venom2} stack${RES.venom2 === 1 ? '' : 's'}.`,
    four: `Poison on your foes never wears off and hurts ${Math.round(RES.venom4tick * 100)}% more, and what you apply has ${RES.venom4} more stack${RES.venom4 === 1 ? '' : 's'}.`,
  },
  spiker: {
    id: 'spiker', name: 'Spiker', color: ['#58a048', '#285820', '#b8e8a0'],
    blurb: 'Covered in Thorns: every hit against it hurts the attacker (later hits of a flurry by half).',
    counter: 'Mystics and Venom: Poison and big special hits do not care about Thorns. Or one huge punch from a Slugger.',
    beatenBy: ['mystic', 'venom', 'slugger'],
    two: `Each Nixie comes out with Thorns worth ${Math.round(RES.spiker2 * 100)}% of its Defense.`,
    four: `Thorns deal ${Math.round(RES.spiker4 * 100)}% more damage.`,
  },
  nurturer: {
    id: 'nurturer', name: 'Nurturer', color: ['#f078a8', '#a03868', '#ffc8dc'],
    blurb: 'Heals, drains, and tucks itself in. It will not hurt you much. It will simply never leave.',
    counter: 'Out-damage the healing: Mystics, Sluggers and Berserkers. Thorns punish every hug.',
    beatenBy: ['mystic', 'slugger', 'berserker', 'spiker'],
    two: `All healing is ${Math.round(RES.nurturer2 * 100)}% stronger.`,
    four: `The Nixie that is out heals ${RES.nurturer4}% of its HP every turn, and all healing is another ${Math.round(RES.nurturer4heal * 100)}% stronger.`,
  },
  berserker: {
    id: 'berserker', name: 'Berserker', color: ['#c03060', '#701030', '#f898b8'],
    blurb: 'Pays HP to hit harder, and hits harder still the more it is hurt. A tantrum with a health bar.',
    counter: 'Flurries and Tricksters. Hit first and often while its Defense is down.',
    beatenBy: ['flurry', 'trickster'],
    two: `+${Math.round(RES.berserker2 * 100)}% damage while below half HP.`,
    four: `HP costs and recoil are ${Math.round(RES.berserker4 * 100)}% smaller, and another ${Math.round(RES.berserker4dmg * 100)}% damage below half HP.`,
  },
  trickster: {
    id: 'trickster', name: 'Trickster', color: ['#30b0c0', '#106070', '#a8ecf4'],
    blurb: 'Fast and annoying. A Quick move lets it play two in a turn. It draws extra, dodges, and tags out.',
    counter: 'Nurturers out-heal the jabs, Thorns punish them, and a Bulwark simply does not care.',
    beatenBy: ['nurturer', 'spiker', 'bulwark'],
    two: `+${Math.round(RES.trickster2 * 100)}% Speed.`,
    four: `Draw ${RES.trickster4 === 1 ? 'one more move' : `${RES.trickster4} more moves`} every turn, and +${Math.round(RES.trickster4spe * 100)}% more Speed.`,
  },
  saboteur: {
    id: 'saboteur', name: 'Saboteur', color: ['#b89030', '#685010', '#f0dc98'],
    blurb: 'Makes everything worse for you: lowers stats, trips Constitution, exposes weak spots.',
    counter: 'Flurries need no big numbers. Nurturers heal through it. Swapping out sheds every drop.',
    beatenBy: ['flurry', 'nurturer'],
    two: `Stat drops you inflict are ${RES.saboteur2} stage${RES.saboteur2 === 1 ? '' : 's'} bigger.`,
    four: `Foes enter the fight Exposed for ${RES.saboteur4} turns, and your stat drops are ${RES.saboteur4drop} stage${RES.saboteur4drop === 1 ? '' : 's'} bigger again.`,
  },
};

export const STYLE_IDS = Object.keys(STYLES) as StyleId[];

/**
 * Base-stat multipliers by style (HP, Atk, Def, SpA, SpD, Spe), applied when the Nixies are built. This is where a
 * whole style is nudged up or down after a balance report (npm run balance) without touching 153 stat lines.
 */
// tune:style-begin (scripts/apply-tune.mjs rewrites the lines between these markers)
export const STYLE_TUNE: Record<StyleId, number[]> = {
  flurry: [0.941, 0.941, 0.941, 0.914, 0.941, 0.885],
  slugger: [0.863, 0.836, 0.863, 0.863, 0.863, 0.863],
  bulwark: [1.073, 1.073, 1.073, 1.073, 1.073, 1.073],
  mystic: [0.943, 0.943, 0.943, 0.915, 0.943, 0.943],
  venom: [0.992, 0.959, 0.992, 0.959, 0.992, 0.877],
  spiker: [0.971, 1.016, 0.943, 0.971, 0.988, 0.907],
  nurturer: [0.945, 1.076, 0.984, 1.076, 0.964, 0.927],
  berserker: [0.983, 0.935, 0.983, 0.983, 0.983, 0.983],
  trickster: [0.887, 0.862, 0.903, 0.862, 0.903, 0.926],
  saboteur: [1.01, 1.067, 1.01, 1.067, 1.01, 0.97],
};
// tune:style-end

/**
 * Fully grown forms with all their stats cut, for balance (owner, 2026-12-11: the best teams' Nixies may be lowered
 * until each style's best team of four, and its best pair, sits in range). Only the last form: the young ones keep
 * the family's stats.
 */
export const FINAL_TUNE: Record<string, number> = {
  Ashmandrill: 0.92,
  Axolunar: 0.95,
  Basalthorn: 0.96,
  Boulderdash: 0.9,
  Briarhart: 0.96,
  Cactastrophe: 0.9,
  Capybarista: 0.95,
  Casserowl: 0.96,
  Catastrophe: 0.92,
  Cobraguar: 0.92,
  Corvillain: 0.95,
  Crownstar: 0.95,
  Dirgeraven: 0.91,
  Eclipsehyena: 0.96,
  Glaciersaber: 0.96,
  Gnawty: 0.92,
  Grovebear: 0.92,
  Hearthdove: 0.95,
  Kleptocoon: 0.95,
  Maelshark: 0.92,
  Medusage: 0.96,
  Meteorhawk: 0.96,
  Motheaten: 0.92,
  Motherclucker: 0.95,
  Nebulafox: 0.96,
  Ottermatic: 0.95,
  Pangopine: 0.96,
  Piranhavoc: 0.93,
  Sandspinner: 0.88,
  Seismobison: 0.94,
  Squirrage: 0.93,
  Sunthorn: 0.96,
  Tantrumpet: 0.93,
  Umbralynx: 0.9,
  Wellmanatee: 0.93,
  Winterwidow: 0.93,
  Wolverrage: 0.9,
};

/**
 * The four legendaries keep the multipliers their styles had before the 2026-12-11 rebalance: they stand outside the
 * playstyle balance (the sims leave them out) and are meant to be stronger than any family.
 */
export const LEGEND_TUNE: Partial<Record<StyleId, number[]>> = {
  mystic: [1.045, 1.045, 1.045, 1.014, 1.045, 1.045],
  nurturer: [1.026, 1.168, 1.068, 1.168, 1.046, 1.006],
  berserker: [1.035, 0.984, 1.035, 1.035, 1.035, 1.035],
  trickster: [0.963, 0.935, 0.98, 0.935, 0.98, 1.005],
};

/**
 * The same idea for Nixies that are not fully grown: every base stat of a first form of three, and of a middle form
 * (or the first form of two), is multiplied by these. A style whose early moves are weak gets sturdier youngsters
 * instead of an early move that out-hits its later ones.
 */
// tune:growth-begin
export const GROWTH_TUNE: Record<StyleId, [number, number]> = {
  flurry: [1.17, 1.011],
  slugger: [1.078, 1.03],
  bulwark: [0.955, 0.962],
  mystic: [0.994, 1.071],
  venom: [1.029, 1.019],
  spiker: [0.891, 1.027],
  nurturer: [0.985, 0.991],
  berserker: [1.038, 1.058],
  trickster: [1.102, 0.985],
  saboteur: [1.003, 1.002],
};
// tune:growth-end
