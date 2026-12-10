// Shared data shapes. Everything saved or sent over the network is plain JSON.

export type StatId = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';
export const STATS: readonly StatId[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
export const STAT_NAMES: Record<StatId | 'con', string> = { hp: 'HP', atk: 'Attack', def: 'Defense', spa: 'Sp. Atk', spd: 'Sp. Def', spe: 'Speed', con: 'Constitution' };
export const STAT_SHORT: Record<StatId | 'con', string> = { hp: 'HP', atk: 'ATK', def: 'DEF', spa: 'SPA', spd: 'SPD', spe: 'SPE', con: 'CON' };
/** stats that have battle stages */
export type StageStat = 'atk' | 'def' | 'spa' | 'spd' | 'spe';
export const STAGE_STATS: readonly StageStat[] = ['atk', 'def', 'spa', 'spd', 'spe'];

export type StyleId = 'flurry' | 'slugger' | 'bulwark' | 'mystic' | 'venom' | 'spiker' | 'nurturer' | 'berserker' | 'trickster' | 'saboteur';

/** stacking battle counters on the Nixie that is out (all are lost when it leaves) */
export type Counter =
  | 'poison' // end of turn: 2% max HP per stack, then one stack wears off
  | 'mom' // Momentum: +4% damage dealt per stack
  | 'mana' // spent by big spells
  | 'thorns' // damage dealt back to an attacker, per hit
  | 'regen' // turns of healing 6% max HP
  | 'charge' // +% power on the next attack, then gone
  | 'guard' // absorbs damage until the end of the turn
  | 'dodge' // hits avoided outright
  | 'extra' // extra hits on the next multi-hit attack
  | 'expose' // turns of taking +30% damage
  | 'stun' // loses its move this turn
  | 'endure' // cannot drop below 1 HP this turn
  | 'jam' // draws this many fewer moves next turn
  | 'focus' // +10% chance of a critical hit per stack
  | 'braced'; // turns of being safe from critical hits

/** who a Nixie can have eggs with (src/data/breeding.ts); 'unique' is the Four Good Boys, who cannot be bred */
export type BreedGroup = 'fuzz' | 'prowl' | 'herd' | 'big' | 'flap' | 'crawl' | 'scale' | 'splash' | 'slow' | 'odd' | 'unique';
export type Sex = 'f' | 'm';

export type Who = 'self' | 'foe';

export type Fx =
  | { k: 'stage'; who: Who; stat: StageStat; n: number; turns?: number }
  | { k: 'con'; who: Who; n: number; turns?: number }
  /** accuracy stages: only ever your own (up or down) or the foe's (down). Nothing makes a Nixie harder to hit. */
  | { k: 'acc'; who: Who; n: number; turns?: number }
  | { k: 'add'; who: Who; c: Counter; n: number }
  /** thorns worth pct% of the user's Defense */
  | { k: 'thorns'; pct: number; turns?: number }
  /** guard worth pct% of one of the user's stats */
  | { k: 'guard'; pct: number; of: 'def' | 'spd' | 'hp' }
  | { k: 'heal'; pct: number }
  /** heal every other Nixie on the team */
  | { k: 'healBench'; pct: number }
  | { k: 'cleanse' }
  | { k: 'strip' }
  | { k: 'steal' }
  | { k: 'draw'; n: number }
  | { k: 'swapOut' }
  | { k: 'selfDmg'; pct: number }
  /** multiply the foe's poison (up to `max` extra stacks) */
  | { k: 'fester'; mult: number; max: number }
  /** the foe's poison goes off n times right now */
  | { k: 'burst'; n: number }
  /** the foe loses its guard and dodge */
  | { k: 'pop' };

export type ScalePer =
  | 'mom' | 'mana' | 'thorns' | 'foePoison' | 'missingHp' | 'foeDebuffs' | 'selfBuffs' | 'played' | 'took' | 'foeLowHp' | 'first' | 'last';

export interface Move {
  id: string;
  name: string;
  style: StyleId | 'any';
  cat: 'phys' | 'spec' | 'util';
  /** % of the attacking stat, per hit */
  pow?: number;
  hits?: number;
  /** % chance that it lands (100 when missing). One roll for the whole move, however many hits it has. */
  acc?: number;
  /** never misses, whatever has happened to the user's accuracy */
  sure?: boolean;
  /** % chance of each hit being a critical hit (5 when missing; 0 = never) */
  crit?: number;
  /** higher goes first; ties go to Speed */
  prio?: number;
  /** attack with this stat instead of Attack / Sp. Atk ('thorns' = the Thorns counter, 'hp' = max HP) */
  stat?: 'def' | 'spe' | 'hp' | 'thorns';
  /** fraction of the target's defense ignored */
  pierce?: number;
  /** +pct% power per unit of something */
  scale?: { per: ScalePer; pct: number; max?: number };
  /** this counter is used up after the attack (with scale.per) */
  spend?: Counter;
  /** +1 hit each time this move has been played this battle */
  growHits?: boolean;
  /** heal this % of damage dealt */
  drain?: number;
  /** take this % of damage dealt */
  recoil?: number;
  /** pay this % of max HP to use it */
  cost?: number;
  /** after this move you pick another from the same hand */
  quick?: boolean;
  /** gone from the deck for the rest of the battle once used */
  exhaust?: boolean;
  /** applied for each hit that connects */
  onHit?: Fx[];
  /** applied once (for attacks: after the hits, if the user is still standing) */
  fx?: Fx[];
  /** 1 = early game ... 4 = late game; used to build learnsets and shops */
  tier: 1 | 2 | 3 | 4;
  /** written rules text (built from the fields when missing) */
  text?: string;
}

export interface EvoRule {
  to: number;
  how: 'level' | 'item' | 'bond' | 'trade' | 'tradeItem' | 'night' | 'day' | 'move';
  lv?: number;
  item?: string;
  move?: string;
}

/** the drawing recipe for a Nixie (see art/nixieart.ts) */
export interface ArtRecipe {
  plan: string;
  /** main, secondary, accent colours */
  pal: [string, string, string];
  ears?: string;
  eyes?: string;
  mouth?: string;
  tail?: string;
  marks?: string;
  top?: string;
  back?: string;
  extra?: string;
  /** 0.6 (tiny) .. 1.3 (huge) */
  size?: number;
  /** eye colour */
  eye?: string;
  seed?: number;
  /** muzzle: none, button, long, beak, hook, bill, croc, trunk, horn */
  snout?: string;
  /** fist, claw, pincer, blade, none */
  arms?: string;
  /** 1 baby, 2 adolescent, 3 grown; defaults to the stage */
  age?: number;
  /** what it is doing: the shared young bodies each know a few (PUP, ARMS, BIRD, QUAD in art/nixieart.ts) */
  pose?: string;
}

export interface Species {
  id: number;
  name: string;
  style: StyleId;
  /** "the Nap Nixie" */
  kind: string;
  /** base HP, Attack, Defense, Sp. Atk, Sp. Def, Speed */
  base: [number, number, number, number, number, number];
  con: number;
  line: number;
  stage: 1 | 2 | 3;
  stages: 1 | 2 | 3;
  evo?: EvoRule;
  /** shown in the Nixipedia: how it evolves, or that it likely won't */
  hint: string;
  dex: string;
  /** the five moves it knows at the level it is first met */
  start: string[];
  learn: [number, string][];
  /** catch rate 3 (legendary) .. 255 (very easy) */
  rate: number;
  /** effort points given when beaten: [stat index, points] */
  yield: [number, number][];
  legendary?: boolean;
  /** breeding group: two Nixies of one group, a female and a male, can have eggs */
  group: BreedGroup;
  /** the chance one is female (0..1); null for the Four Good Boys, who are neither */
  female: number | null;
  art: ArtRecipe;
}

/** a Nixie you own */
export interface Nixie {
  uid: string;
  sp: number;
  nick?: string;
  lv: number;
  xp: number;
  /** individual values 0..31 for HP, Atk, Def, SpA, SpD, Spe */
  iv: number[];
  /** effort values 0..252 each, 510 in all */
  ev: number[];
  /** temperament index */
  temp: number;
  moves: string[];
  hp: number;
  /** 0..255; some Nixies evolve when it is high */
  bond: number;
  /** original tamer's name and id */
  ot: string;
  otId: string;
  metMap: string;
  metLv: number;
  /** female or male; the Four Good Boys are neither */
  sex?: Sex;
  /** rare sparkly colouring */
  glitter?: boolean;
  /** which treat befriended it */
  treat?: string;
  /** moves it has forgotten or could know (for the relearner) */
  seenMoves?: string[];
  /** Nuzlocke: it fainted, so it is dead (how, for its gravestone). Nothing heals it; it stays in the party (and its
   * moves in the deck) until another takes its place at a Play Pen, and then it is laid to rest */
  dead?: string;
  /** Soullocke: the area it came from (src/game/soul.ts); the partner's Nixie from the same area is its soul partner */
  area?: string;
}

export interface ItemDef {
  id: string;
  name: string;
  pocket: 'items' | 'treats' | 'tapes' | 'key';
  desc: string;
  price?: number;
  /** heal this many HP (99999 = all) */
  heal?: number;
  revive?: number;
  cure?: boolean;
  /** catch multiplier */
  treat?: number;
  treatRule?: 'night' | 'low' | 'quick' | 'repeat' | 'sure';
  /** mixtape: teaches this move */
  move?: string;
  /** +10 effort in this stat */
  ev?: number;
  levelUp?: boolean;
  evoItem?: boolean;
  bond?: number;
  sell?: number;
  /** breeder gear, handed to the Nanny at the Daycare: what it does while she has it (src/game/breed.ts) */
  gear?: GearKind;
}

/**
 * What a piece of breeder gear does: eggs hatch twice as fast, the pair make eggs twice as fast, each parent passes
 * on two or three genes, or the one parent you pick passes on three or five, or neither passes on any (`fresh`); and
 * `glitter`, the Glittery Bed, makes a glittering egg twice as likely.
 */
export type GearKind = 'hatch' | 'pace' | 'each2' | 'each3' | 'one3' | 'one5' | 'fresh' | 'glitter';

/** an egg: the Nixie inside it, made the moment the egg was laid, and how far it has to go */
export interface Egg {
  n: Nixie;
  /** steps still to walk before it hatches */
  left: number;
  /** steps it needed when it was laid */
  total: number;
}

/** the Daycare (one nursery, with a desk at every Care Club from the third, Port Brine, on) */
export interface Daycare {
  /** the Nixies staying there: two at most */
  pair: Nixie[];
  /** steps walked towards the pair's next egg */
  steps: number;
  /** eggs waiting on the Nanny's shelf to be collected */
  shelf: Egg[];
  /** breeder gear the Nanny is holding (item ids) */
  gear: string[];
  /** which parent a "one parent" piece of gear favours */
  fav: Sex;
}
