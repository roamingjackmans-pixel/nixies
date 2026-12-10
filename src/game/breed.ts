// Breeding: the rules of the Daycare. Pure and seeded, like the battle rules: nothing here looks at the screen or the
// save, and every roll comes from the Rng it is handed.
//
// - Two Nixies make eggs when they share a breeding group and one is female and the other male. The Four Good Boys
//   (group Unique) never do.
// - The baby is always the first form of its mother's family, at level 1.
// - Genes: each parent passes on one of its six, picked at random (never the same stat twice); the rest are rolled
//   fresh. Breeder gear raises that: two or three from each parent, or three or five from the one you pick; or the
//   Milkman's Note lowers it to none, all six rolled fresh.
// - Glittering: 1 in GLITTER_ODDS, eight times likelier for each glittering parent, four times with the Glitter Bomb,
//   and three times more while the Nanny has the Glittery Bed (hers to give once you have beaten the League).
// - Moves: each move a parent knows right now that the mother's family could learn has an even chance of being
//   passed on. The baby fields five (src/data/species.ts fieldFive); any others it remembers, for the Move Tutor.
import { ITEMS, tapeFits } from '../data/items';
import { MOVES } from '../data/moves';
import { baseForm, everLearns, fieldFive, species } from '../data/species';
import { GLITTER_ODDS, makeNixie, maxHp } from './calc';
import type { Rng } from './rng';
import type { Daycare, Egg, GearKind, Nixie, Sex, Species } from './types';

/** steps the pair must be walked for to make an egg */
export const EGG_STEPS = 500;
/** eggs the Nanny will keep on her shelf; the pair stop making more until you collect */
export const SHELF_MAX = 4;
/** eggs you can carry at once */
export const BASKET_MAX = 4;
/** the chance each move a parent knows is passed on */
export const MOVE_PASS = 0.5;
/** one glittering parent makes a glittering baby this many times likelier (1 in GLITTER_ODDS otherwise) */
export const GLITTER_HEIR = 8;
/** the Glittery Bed makes a glittering baby this many times likelier */
export const GLITTER_BED = 3;

/** steps an egg of this species takes to hatch: the harder the family is to befriend, the longer */
export function hatchSteps(sp: Species): number {
  return 350 + Math.round((255 - baseForm(sp).rate) * 2.2);
}

export type Match = 'ok' | 'unique' | 'group' | 'sex';

/** can these two have eggs, and if not, why not */
export function match(a: Nixie, b: Nixie): Match {
  const sa = species(a.sp);
  const sb = species(b.sp);
  if (sa.group === 'unique' || sb.group === 'unique' || !a.sex || !b.sex) return 'unique';
  if (sa.group !== sb.group) return 'group';
  if (a.sex === b.sex) return 'sex';
  return 'ok';
}

/** the mother and father of a pair that can breed, or null */
export function parents(pair: Nixie[]): { mom: Nixie; dad: Nixie } | null {
  const [a, b] = pair;
  if (!a || !b || match(a, b) !== 'ok') return null;
  return a.sex === 'f' ? { mom: a, dad: b } : { mom: b, dad: a };
}

/** what each piece of gear the Nanny holds does: at most one gene plan counts (the strongest) */
export function gearKinds(gear: string[]): GearKind[] {
  return gear.map((id) => ITEMS[id]?.gear).filter((g): g is GearKind => !!g);
}

/** how many genes the mother and the father pass on with this gear */
export function genePlan(gear: string[], fav: Sex): { mom: number; dad: number } {
  const k = gearKinds(gear);
  if (k.includes('fresh')) return { mom: 0, dad: 0 };
  if (k.includes('each3')) return { mom: 3, dad: 3 };
  if (k.includes('one5')) return fav === 'f' ? { mom: 5, dad: 1 } : { mom: 1, dad: 5 };
  if (k.includes('each2')) return { mom: 2, dad: 2 };
  if (k.includes('one3')) return fav === 'f' ? { mom: 3, dad: 1 } : { mom: 1, dad: 3 };
  return { mom: 1, dad: 1 };
}

/** which gene-plan gear is in a list (the Nanny holds one at a time) */
export const isGenePlan = (g: GearKind | undefined): boolean => g === 'each2' || g === 'each3' || g === 'one3' || g === 'one5' || g === 'fresh';

/** could a Nixie of this family ever know the move: by growing up, or from a mixtape that suits its playstyle */
export function couldLearn(sp: Species, moveId: string): boolean {
  if (!MOVES[moveId]) return false;
  if (everLearns(sp).includes(moveId)) return true;
  return !!ITEMS[`tape_${moveId}`] && tapeFits(moveId, sp.style);
}

/** the moves a baby might inherit: what its parents know right now that its mother's family could learn */
export function heirlooms(mom: Nixie, dad: Nixie): string[] {
  const sp = species(mom.sp);
  const out: string[] = [];
  for (const m of [...mom.moves, ...dad.moves]) if (!out.includes(m) && couldLearn(sp, m)) out.push(m);
  return out;
}

export interface BabyOpts {
  ot?: string;
  otId?: string;
  /** how many times likelier a glittering baby is (the Glitter Bomb: GLITTER_BOMB) */
  luck?: number;
}

/** the Nixie in an egg laid by these two; `gear` is what the Nanny holds and `fav` the parent it favours */
export function makeBaby(mom: Nixie, dad: Nixie, gear: string[], fav: Sex, rng: Rng, o: BabyOpts = {}): Nixie {
  const sp = baseForm(species(mom.sp));
  const bed = gearKinds(gear).includes('glitter') ? GLITTER_BED : 1;
  const heir = (mom.glitter ? GLITTER_HEIR : 1) * (dad.glitter ? GLITTER_HEIR : 1) * bed;
  const sex: Sex = rng.next() < (sp.female ?? 0.5) ? 'f' : 'm';
  const n = makeNixie(sp.id, 1, rng, { ot: o.ot, otId: o.otId, glitter: Math.min(1, (heir * (o.luck ?? 1)) / GLITTER_ODDS), sex });
  // genes: a shuffled list of the six stats; the mother's picks come off the front, then the father's
  const plan = genePlan(gear, fav);
  const order = rng.shuffle([0, 1, 2, 3, 4, 5]);
  order.slice(0, plan.mom).forEach((i) => (n.iv[i] = mom.iv[i] ?? 0));
  order.slice(plan.mom, plan.mom + plan.dad).forEach((i) => (n.iv[i] = dad.iv[i] ?? 0));
  // moves: the newest known are fielded, so the inherited ones take the place of what it would have started with
  const passed = heirlooms(mom, dad).filter((m) => !sp.start.includes(m) && rng.chance(MOVE_PASS));
  if (passed.length) {
    n.moves = fieldFive([...sp.start, ...passed]);
    const spare = passed.filter((m) => !n.moves.includes(m));
    if (spare.length) n.seenMoves = spare;
  }
  // a hatched Nixie has known you all its life
  n.bond = 120;
  n.hp = maxHp(n);
  return n;
}

/** an egg laid by the pair staying at the Daycare */
export function layEgg(d: Daycare, rng: Rng, o: BabyOpts = {}): Egg | null {
  const p = parents(d.pair);
  if (!p) return null;
  const n = makeBaby(p.mom, p.dad, d.gear, d.fav, rng, o);
  const total = hatchSteps(species(n.sp));
  return { n, left: total, total };
}

/**
 * One step walked. The pair get closer to an egg (twice as fast with Mood Lighting) and lay one when they get
 * there, unless the shelf is full; the eggs you carry get closer to hatching (twice as fast with an Egg Cozy).
 * Returns true if anything a player would want saved happened (an egg was laid, or one is ready to hatch).
 */
export function stepDaycare(d: Daycare, basket: Egg[], rng: Rng, o: BabyOpts = {}): boolean {
  const kinds = gearKinds(d.gear);
  let news = false;
  if (parents(d.pair) && d.shelf.length < SHELF_MAX) {
    d.steps += kinds.includes('pace') ? 2 : 1;
    if (d.steps >= EGG_STEPS) {
      d.steps = 0;
      const egg = layEgg(d, rng, o);
      if (egg) {
        d.shelf.push(egg);
        news = true;
      }
    }
  }
  const pace = kinds.includes('hatch') ? 2 : 1;
  for (const e of basket) {
    if (e.left <= 0) continue;
    e.left = Math.max(0, e.left - pace);
    if (e.left === 0) news = true;
  }
  return news;
}

/** the first egg in the basket that is ready to hatch, or -1 */
export const readyEgg = (basket: Egg[]): number => basket.findIndex((e) => e.left <= 0);
