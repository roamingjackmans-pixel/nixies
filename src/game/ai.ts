// How computer opponents pick a move. They try each thing they could do on a copy of the battle and score how
// much better off it leaves them. Wild Nixies are careless about it; Master Tamers are not.
import { MOVES } from '../data/moves';
import { accMult, accOf, act, alive, canSwap, ctr, legal, simulate, stageMult, stageOf, statNow, thornsNow, type Action, type AiLevel, type BattleState, type Side } from './battle';
import { rngStep } from './rng';

/** how good the battle looks for one side: its own health and boosts, minus its troubles */
function standing(st: BattleState, s: number): number {
  const side = st.sides[s]!;
  let v = 0;
  for (const b of side.team) if (alive(b)) v += 60 + (40 * b.hp) / b.maxHp;
  const b = act(side);
  if (!alive(b)) return v - 30;
  v += (20 * b.hp) / b.maxHp;
  // a boost or a drop is worth what the side's own moves make of it: Attack means nothing to a deck of Shield Bashes
  const use = statUse(side);
  const worth = (stat: 'atk' | 'def' | 'spa' | 'spd' | 'spe', w: number): number => (stageMult(stageOf(b, stat)) - 1) * w;
  v += worth('atk', 2 + 32 * use.atk) + worth('spa', 2 + 32 * use.spa);
  v += worth('def', 22 + 32 * use.def) + worth('spd', 22 + 32 * use.spd) + worth('spe', 16 + 32 * use.spe);
  v += b.conMod * 7;
  // its moves landing less often costs it about that share of what they do
  v += (accMult(accOf(b)) - 1) * 70;
  for (const t of b.timed) if (t.stat === 'con') v += t.n * 3;
  v += Math.min(25, (ctr(b, 'guard') / b.maxHp) * 60);
  v += Math.min(24, (thornsNow(b) / b.maxHp) * 260);
  v += ctr(b, 'mom') * 1.6 + ctr(b, 'mana') * 5 + ctr(b, 'regen') * 5 + ctr(b, 'charge') * 0.13 + ctr(b, 'dodge') * 13 + ctr(b, 'extra') * 5 + ctr(b, 'endure') * 6 + ctr(b, 'focus') * 4.5 + ctr(b, 'braced') * 2;
  v -= ctr(b, 'poison') * 5.5 + ctr(b, 'expose') * 6 + ctr(b, 'jam') * 6 + ctr(b, 'stun') * 22;
  v += side.drawBonus * 5;
  return v;
}

/** the share of a side's attacks that run on each stat */
function statUse(side: Side): Record<'atk' | 'def' | 'spa' | 'spd' | 'spe', number> {
  const out = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
  let n = 0;
  for (const pile of [side.deck, side.hand, side.discard])
    for (const c of pile) {
      const m = MOVES[c.m]!;
      if (m.cat === 'util') continue;
      n++;
      if (m.stat === 'def') out.def++;
      else if (m.stat === 'spe') out.spe++;
      else if (!m.stat) out[m.cat === 'phys' ? 'atk' : 'spa']++;
    }
  if (n) for (const k of Object.keys(out) as (keyof typeof out)[]) out[k] /= n;
  return out;
}

function score(st: BattleState, s: number, a: Action): number {
  const before = standing(st, s) - standing(st, 1 - s);
  const after = simulate(st, s, a);
  let v = standing(after, s) - standing(after, 1 - s) - before;
  if (after.result === (s === 0 ? 'win' : 'lose')) v += 500;
  const foeBefore = act(st.sides[1 - s]!);
  const foeAfter = after.sides[1 - s]!.team[st.sides[1 - s]!.active]!;
  if (alive(foeBefore) && !alive(foeAfter)) v += 45;
  return v;
}

const NOISE: Record<AiLevel, number> = { easy: 90, wild: 45, basic: 18, smart: 7, ace: 1.5 };

/** one notch sloppier (Cakewalk) */
export const EASIER: Record<AiLevel, AiLevel> = { ace: 'smart', smart: 'basic', basic: 'wild', wild: 'easy', easy: 'easy' };

/** every sensible way to play the hand: single moves, and Quick moves chained into a finisher */
function cardPlays(side: Side): number[][] {
  const out: number[][] = [];
  const quick = side.hand.map((c, i) => (MOVES[c.m]!.quick ? i : -1)).filter((i) => i >= 0);
  side.hand.forEach((_c, i) => out.push([i]));
  for (const q of quick) {
    side.hand.forEach((_c, i) => {
      if (i !== q) out.push([q, i]);
    });
  }
  return out;
}

/** pick this turn's action for a computer side */
export function chooseAction(st: BattleState, s: number, level: AiLevel = st.sides[s]!.ai ?? 'basic'): Action {
  const side = st.sides[s]!;
  let seed = (st.rng ^ (st.turn * 7919) ^ (s * 104729)) | 0;
  const rnd = (): number => {
    const [v, n] = rngStep(seed);
    seed = n;
    return v;
  };
  const options: Action[] = [];
  const swaps = canSwap(side);
  for (const idx of cardPlays(side)) {
    const last = MOVES[side.hand[idx[idx.length - 1]!]!.m]!;
    const a: Action = { t: 'cards', idx };
    if (last.fx?.some((f) => f.k === 'swapOut') && swaps.length) a.swapTo = swaps[0];
    options.push(a);
  }
  // smarter opponents will swap out of a truly bad spot
  if ((level === 'smart' || level === 'ace') && swaps.length) {
    const me = act(side);
    const bad = ctr(me, 'poison') >= 6 || me.stage.atk + me.stage.def + me.stage.spa + me.stage.spd + Math.min(0, accOf(me)) <= -4;
    if (bad && me.hp > me.maxHp * 0.25) for (const to of swaps.slice(0, 2)) options.push({ t: 'swap', to });
  }
  let best: Action = { t: 'pass' };
  let bestV = -Infinity;
  for (const a of options) {
    if (!legal(st, s, a)) continue;
    const v = score(st, s, a) + (rnd() - 0.5) * 2 * NOISE[level] + (a.t === 'swap' ? -12 : 0);
    if (v > bestV) {
      bestV = v;
      best = a;
    }
  }
  return best;
}

/** who a computer side sends out after a knockout: the healthiest that out-speeds or out-bulks the foe */
export function chooseReplacement(st: BattleState, s: number): number {
  const side = st.sides[s]!;
  const foe = st.sides[1 - s]!;
  const options = canSwap(side);
  if (side.ai === 'easy' || side.ai === 'wild' || side.ai === 'basic' || !alive(act(foe))) return options[0] ?? side.active;
  const foeSpe = statNow(foe, act(foe), 'spe');
  let best = options[0] ?? side.active;
  let bestV = -Infinity;
  for (const i of options) {
    const b = side.team[i]!;
    const v = b.hp / b.maxHp + (b.spe > foeSpe ? 0.2 : 0) + b.lv * 0.01;
    if (v > bestV) {
      bestV = v;
      best = i;
    }
  }
  return best;
}
