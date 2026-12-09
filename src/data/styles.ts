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

export const STYLES: Record<StyleId, StyleDef> = {
  flurry: {
    id: 'flurry', name: 'Flurry', color: ['#f08838', '#a04818', '#ffd098'],
    blurb: 'Lots of little hits that build Momentum. After the first hit, only Constitution keeps a Defense up.',
    counter: 'Bulwarks and Spikers. Constitution shrugs off the little hits, and Thorns bite back on each one.',
    beatenBy: ['bulwark', 'spiker'],
    two: 'Multi-hit moves build +1 Momentum per play.',
    four: 'Multi-hit moves hit one extra time.',
  },
  slugger: {
    id: 'slugger', name: 'Slugger', color: ['#d84840', '#882020', '#ffa8a0'],
    blurb: 'One enormous hit. Winds up, then flattens whatever is in front of it. Constitution means nothing to a single punch.',
    counter: 'Saboteurs sap its Attack, Mystics hit the side it never trained, and a Flurry gets there first.',
    beatenBy: ['saboteur', 'mystic', 'flurry'],
    two: 'Single-hit moves deal +15% damage.',
    four: 'Single-hit moves ignore 30% of the target\'s defense.',
  },
  bulwark: {
    id: 'bulwark', name: 'Bulwark', color: ['#8890a0', '#484e60', '#d0d8e8'],
    blurb: 'A wall with a face. Stacks Defense, Guard and Constitution, then hits you with its Defense stat.',
    counter: 'Mystics and Venom go around the wall. A Slugger or a Berserker goes through it.',
    beatenBy: ['mystic', 'venom', 'slugger', 'berserker'],
    two: 'Your Nixies have +1 Constitution.',
    four: '+25% Defense and Sp. Def.',
  },
  mystic: {
    id: 'mystic', name: 'Mystic', color: ['#8868e0', '#483090', '#d0c0ff'],
    blurb: 'Special attackers. They hum to build Mana, then spend it all on one very large idea.',
    counter: 'Speed. Flurries and Tricksters knock it out while it is still humming.',
    beatenBy: ['flurry', 'trickster'],
    two: 'Special moves deal +15% damage.',
    four: 'Start every battle with 2 Mana, and gain 1 Mana each turn.',
  },
  venom: {
    id: 'venom', name: 'Venom', color: ['#a050c0', '#582870', '#e0a8f0'],
    blurb: 'Poison ignores every defense and stacks. Venom Nixies hit like wet paper and win anyway.',
    counter: 'Mystics and Flurries end it before the Poison adds up. Saboteurs make its bites weaker still.',
    beatenBy: ['mystic', 'flurry', 'saboteur'],
    two: 'Poison you apply has +1 stack.',
    four: 'Poison on your foes never wears off.',
  },
  spiker: {
    id: 'spiker', name: 'Spiker', color: ['#58a048', '#285820', '#b8e8a0'],
    blurb: 'Covered in Thorns: every hit against it hurts the attacker (later hits of a flurry by half).',
    counter: 'Mystics and Venom: Poison and big special hits do not care about Thorns. Or one huge punch from a Slugger.',
    beatenBy: ['mystic', 'venom', 'slugger'],
    two: 'Start every battle with Thorns.',
    four: 'Thorns deal 50% more damage.',
  },
  nurturer: {
    id: 'nurturer', name: 'Nurturer', color: ['#f078a8', '#a03868', '#ffc8dc'],
    blurb: 'Heals, drains, and tucks itself in. It will not hurt you much. It will simply never leave.',
    counter: 'Out-damage the healing: Mystics, Sluggers and Berserkers. Thorns punish every hug.',
    beatenBy: ['mystic', 'slugger', 'berserker', 'spiker'],
    two: 'All healing is 30% stronger.',
    four: 'The Nixie that is out heals 5% of its HP every turn.',
  },
  berserker: {
    id: 'berserker', name: 'Berserker', color: ['#c03060', '#701030', '#f898b8'],
    blurb: 'Pays HP to hit harder, and hits harder still the more it is hurt. A tantrum with a health bar.',
    counter: 'Flurries and Tricksters. Hit first and often while its Defense is down.',
    beatenBy: ['flurry', 'trickster'],
    two: '+20% damage while below half HP.',
    four: 'HP costs and recoil are halved.',
  },
  trickster: {
    id: 'trickster', name: 'Trickster', color: ['#30b0c0', '#106070', '#a8ecf4'],
    blurb: 'Fast and annoying. A Quick move lets it play two in a turn. It draws extra, dodges, and tags out.',
    counter: 'Nurturers out-heal the jabs, Thorns punish them, and a Bulwark simply does not care.',
    beatenBy: ['nurturer', 'spiker', 'bulwark'],
    two: '+15% Speed.',
    four: 'Draw one more move every turn.',
  },
  saboteur: {
    id: 'saboteur', name: 'Saboteur', color: ['#b89030', '#685010', '#f0dc98'],
    blurb: 'Makes everything worse for you: lowers stats, trips Constitution, exposes weak spots.',
    counter: 'Flurries need no big numbers. Nurturers heal through it. Swapping out sheds every drop.',
    beatenBy: ['flurry', 'nurturer'],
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
  flurry: [1.032, 1.032, 1.032, 1.002, 1.032, 0.971],
  slugger: [0.946, 0.917, 0.946, 0.946, 0.946, 0.946],
  bulwark: [1.073, 1.073, 1.073, 1.073, 1.073, 1.073],
  mystic: [1.045, 1.045, 1.045, 1.014, 1.045, 1.045],
  venom: [1.169, 1.129, 1.169, 1.129, 1.169, 1.034],
  spiker: [1.076, 1.126, 1.045, 1.076, 1.095, 1.005],
  nurturer: [1.026, 1.168, 1.068, 1.168, 1.046, 1.006],
  berserker: [1.035, 0.984, 1.035, 1.035, 1.035, 1.035],
  trickster: [0.963, 0.935, 0.98, 0.935, 0.98, 1.005],
  saboteur: [1.013, 1.07, 1.013, 1.07, 1.013, 0.973],
};
// tune:style-end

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
