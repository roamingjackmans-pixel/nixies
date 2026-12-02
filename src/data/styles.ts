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
    blurb: 'Lots of little hits. Each one builds Momentum, and defenses crumble after the first hit unless the target has Constitution.',
    counter: 'High Constitution, Thorns, and Dodge do nothing to stop it. Bring CON and prickles.',
    two: 'Multi-hit moves build +1 Momentum per play.',
    four: 'Multi-hit moves hit one extra time.',
  },
  slugger: {
    id: 'slugger', name: 'Slugger', color: ['#d84840', '#882020', '#ffa8a0'],
    blurb: 'One enormous hit. Winds up, then flattens whatever is in front of it. Constitution means nothing to a single punch.',
    counter: 'Very high Defense, Guard at the right moment, and Dodge.',
    two: 'Single-hit moves deal +15% damage.',
    four: 'Single-hit moves ignore 30% of the target\'s defense.',
  },
  bulwark: {
    id: 'bulwark', name: 'Bulwark', color: ['#8890a0', '#484e60', '#d0d8e8'],
    blurb: 'A wall with a face. Stacks Defense, Guard and Constitution, then hits you with its Defense stat.',
    counter: 'Special attackers, Poison, and anything that lowers Defense or Constitution.',
    two: 'Your Nixies have +1 Constitution.',
    four: '+25% Defense and Sp. Def.',
  },
  mystic: {
    id: 'mystic', name: 'Mystic', color: ['#8868e0', '#483090', '#d0c0ff'],
    blurb: 'Special attackers. They hum to build Mana, then spend it all on one very large idea.',
    counter: 'High Sp. Def, speed, and hitting them while they hum.',
    two: 'Special moves deal +15% damage.',
    four: 'Start every battle with 2 Mana, and gain 1 Mana each turn.',
  },
  venom: {
    id: 'venom', name: 'Venom', color: ['#a050c0', '#582870', '#e0a8f0'],
    blurb: 'Poison ignores every defense and stacks. Venom Nixies hit like wet paper and win anyway.',
    counter: 'Knock them out fast, cleanse, or out-heal it. Poison fades when its target leaves.',
    two: 'Poison you apply has +1 stack.',
    four: 'Poison on your foes never wears off.',
  },
  spiker: {
    id: 'spiker', name: 'Spiker', color: ['#58a048', '#285820', '#b8e8a0'],
    blurb: 'Covered in Thorns: every hit against it hurts the attacker. Multi-hitters shred themselves.',
    counter: 'One big hit instead of many small ones, or special attacks from a healthy Nixie.',
    two: 'Start every battle with Thorns.',
    four: 'Thorns deal double damage.',
  },
  nurturer: {
    id: 'nurturer', name: 'Nurturer', color: ['#f078a8', '#a03868', '#ffc8dc'],
    blurb: 'Heals, drains, and tucks itself in. It will not hurt you much. It will simply never leave.',
    counter: 'Burst damage, Poison, and boosts that outgrow the healing.',
    two: 'All healing is 30% stronger.',
    four: 'The Nixie that is out heals 5% of its HP every turn.',
  },
  berserker: {
    id: 'berserker', name: 'Berserker', color: ['#c03060', '#701030', '#f898b8'],
    blurb: 'Pays HP to hit harder, and hits harder still the more it is hurt. A tantrum with a health bar.',
    counter: 'Guard and Dodge its big turns, outspeed it, or let it finish itself.',
    two: '+20% damage while below half HP.',
    four: 'HP costs and recoil are halved.',
  },
  trickster: {
    id: 'trickster', name: 'Trickster', color: ['#30b0c0', '#106070', '#a8ecf4'],
    blurb: 'Fast and annoying. Quick moves let it play two in a turn; it draws extra, dodges, and tags out.',
    counter: 'Multi-hits beat Dodge. Bulk beats chip damage. Slowing it ruins its day.',
    two: '+15% Speed.',
    four: 'Draw one more move every turn.',
  },
  saboteur: {
    id: 'saboteur', name: 'Saboteur', color: ['#b89030', '#685010', '#f0dc98'],
    blurb: 'Makes everything worse for you: lowers stats, trips Constitution, exposes weak spots. Sets up for friends.',
    counter: 'Swap out to shed debuffs, cleanse, or win before the paperwork is done.',
    two: 'Stat drops you inflict are 1 stage bigger.',
    four: 'Foes enter the fight Exposed for 2 turns.',
  },
};

export const STYLE_IDS = Object.keys(STYLES) as StyleId[];

/**
 * Base-stat multipliers by style (HP, Atk, Def, SpA, SpD, Spe), applied when the Nixies are built. This is where a
 * whole style is nudged up or down after a balance report (npm run balance) without touching 153 stat lines.
 */
export const STYLE_TUNE: Record<StyleId, number[]> = {
  flurry: [1, 1, 1, 1, 1, 1],
  slugger: [1, 0.94, 1, 1, 1, 1],
  bulwark: [1, 1, 1, 1, 1, 1],
  mystic: [1, 1, 1, 0.97, 1, 1],
  venom: [1.04, 1.06, 1, 1.06, 1, 1],
  spiker: [1.1, 1.18, 1, 1.1, 1.12, 1],
  nurturer: [1.06, 1.2, 1.1, 1.2, 1.08, 1],
  berserker: [1, 0.95, 1, 1, 1, 1],
  trickster: [1, 1, 1, 1, 1, 1],
  saboteur: [1.05, 1.12, 1.05, 1.12, 1.05, 1],
};
