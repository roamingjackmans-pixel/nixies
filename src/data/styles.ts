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
  two: string;
  four: string;
}

export const STYLES: Record<StyleId, StyleDef> = {
  flurry: {
    id: 'flurry', name: 'Flurry', color: ['#f08838', '#a04818', '#ffd098'],
    blurb: 'Lots of little hits that build Momentum. After the first hit, only Constitution keeps a Defense up.',
    counter: 'Bulwarks and Spikers. Constitution shrugs off the little hits, and Thorns bite back on each one.',
    two: 'Multi-hit moves build +1 Momentum per play.',
    four: 'Multi-hit moves hit one extra time.',
  },
  slugger: {
    id: 'slugger', name: 'Slugger', color: ['#d84840', '#882020', '#ffa8a0'],
    blurb: 'One enormous hit. Winds up, then flattens whatever is in front of it. Constitution means nothing to a single punch.',
    counter: 'Saboteurs sap its Attack, Mystics hit the side it never trained, and a Flurry gets there first.',
    two: 'Single-hit moves deal +15% damage.',
    four: 'Single-hit moves ignore 30% of the target\'s defense.',
  },
  bulwark: {
    id: 'bulwark', name: 'Bulwark', color: ['#8890a0', '#484e60', '#d0d8e8'],
    blurb: 'A wall with a face. Stacks Defense, Guard and Constitution, then hits you with its Defense stat.',
    counter: 'Mystics and Venom go around the wall. A Slugger or a Berserker goes through it.',
    two: 'Your Nixies have +1 Constitution.',
    four: '+25% Defense and Sp. Def.',
  },
  mystic: {
    id: 'mystic', name: 'Mystic', color: ['#8868e0', '#483090', '#d0c0ff'],
    blurb: 'Special attackers. They hum to build Mana, then spend it all on one very large idea.',
    counter: 'Speed. Flurries and Tricksters knock it out while it is still humming.',
    two: 'Special moves deal +15% damage.',
    four: 'Start every battle with 2 Mana, and gain 1 Mana each turn.',
  },
  venom: {
    id: 'venom', name: 'Venom', color: ['#a050c0', '#582870', '#e0a8f0'],
    blurb: 'Poison ignores every defense and stacks. Venom Nixies hit like wet paper and win anyway.',
    counter: 'Mystics and Flurries end it before the Poison adds up. Saboteurs make its bites weaker still.',
    two: 'Poison you apply has +1 stack.',
    four: 'Poison on your foes never wears off.',
  },
  spiker: {
    id: 'spiker', name: 'Spiker', color: ['#58a048', '#285820', '#b8e8a0'],
    blurb: 'Covered in Thorns: every hit against it hurts the attacker (later hits of a flurry by half).',
    counter: 'Mystics and Venom: Poison and big special hits do not care about Thorns. Or one huge punch from a Slugger.',
    two: 'Start every battle with Thorns.',
    four: 'Thorns deal 50% more damage.',
  },
  nurturer: {
    id: 'nurturer', name: 'Nurturer', color: ['#f078a8', '#a03868', '#ffc8dc'],
    blurb: 'Heals, drains, and tucks itself in. It will not hurt you much. It will simply never leave.',
    counter: 'Out-damage the healing: Mystics, Sluggers and Berserkers. Thorns punish every hug.',
    two: 'All healing is 30% stronger.',
    four: 'The Nixie that is out heals 5% of its HP every turn.',
  },
  berserker: {
    id: 'berserker', name: 'Berserker', color: ['#c03060', '#701030', '#f898b8'],
    blurb: 'Pays HP to hit harder, and hits harder still the more it is hurt. A tantrum with a health bar.',
    counter: 'Flurries and Tricksters. Hit first and often while its Defense is down.',
    two: '+20% damage while below half HP.',
    four: 'HP costs and recoil are halved.',
  },
  trickster: {
    id: 'trickster', name: 'Trickster', color: ['#30b0c0', '#106070', '#a8ecf4'],
    blurb: 'Fast and annoying. A Quick move lets it play two in a turn. It draws extra, dodges, and tags out.',
    counter: 'Nurturers out-heal the jabs, Thorns punish them, and a Bulwark simply does not care.',
    two: '+15% Speed.',
    four: 'Draw one more move every turn.',
  },
  saboteur: {
    id: 'saboteur', name: 'Saboteur', color: ['#b89030', '#685010', '#f0dc98'],
    blurb: 'Makes everything worse for you: lowers stats, trips Constitution, exposes weak spots.',
    counter: 'Flurries need no big numbers. Nurturers heal through it. Swapping out sheds every drop.',
    two: 'Stat drops you inflict are 1 stage bigger.',
    four: 'Foes enter the fight Exposed for 2 turns.',
  },
};

export const STYLE_IDS = Object.keys(STYLES) as StyleId[];

/**
 * Base-stat multipliers by style (HP, Atk, Def, SpA, SpD, Spe), applied when the Nixies are built. This is where a
 * whole style is nudged up or down after a balance report (npm run balance) without touching 153 stat lines.
 */
// tune:style-begin (scripts/apply-tune.mjs rewrites the lines between these markers)
export const STYLE_TUNE: Record<StyleId, number[]> = {
  flurry: [1.037, 1.037, 1.037, 1.007, 1.037, 0.976],
  slugger: [0.958, 0.929, 0.958, 0.958, 0.958, 0.958],
  bulwark: [1.039, 1.039, 1.039, 1.039, 1.039, 1.039],
  mystic: [1.054, 1.054, 1.054, 1.023, 1.054, 1.054],
  venom: [1.166, 1.126, 1.166, 1.126, 1.166, 1.032],
  spiker: [1.064, 1.113, 1.033, 1.064, 1.083, 0.994],
  nurturer: [1.019, 1.16, 1.06, 1.16, 1.039, 0.999],
  berserker: [1.021, 0.97, 1.021, 1.021, 1.021, 1.021],
  trickster: [0.971, 0.943, 0.988, 0.943, 0.988, 1.014],
  saboteur: [1.046, 1.105, 1.046, 1.105, 1.046, 1.005],
};
// tune:style-end

/**
 * The same idea for Nixies that are not fully grown: every base stat of a first form of three, and of a middle form
 * (or the first form of two), is multiplied by these. A style whose early moves are weak gets sturdier youngsters
 * instead of an early move that out-hits its later ones.
 */
// tune:growth-begin
export const GROWTH_TUNE: Record<StyleId, [number, number]> = {
  flurry: [1.139, 1.012],
  slugger: [1.076, 1.041],
  bulwark: [1.011, 0.964],
  mystic: [1.005, 1.061],
  venom: [1.061, 1.035],
  spiker: [0.855, 0.986],
  nurturer: [0.986, 1.049],
  berserker: [1.071, 1.066],
  trickster: [1.076, 0.959],
  saboteur: [0.967, 0.986],
};
// tune:growth-end
