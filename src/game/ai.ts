// How computer opponents pick a move. They try each thing they could do on a copy of the battle and score how
// much better off it leaves them. Wild Nixies are careless about it; Master Tamers are not.
import { MOVES } from '../data/moves';
import { act, alive, canSwap, ctr, legal, simulate, stageOf, statNow, thornsNow, type Action, type AiLevel, type BattleState, type Side } from './battle';
import { rngStep } from './rng';

/** how good the battle looks for one side: its own health and boosts, minus its troubles */
function standing(st: BattleState, s: number): number {
  const side = st.sides[s]!;
  let v = 0;
  for (const b of side.team) if (alive(b)) v += 60 + (40 * b.hp) / b.maxHp;
  const b = act(side);
  if (!alive(b)) return v - 30;
  v += (20 * b.hp) / b.maxHp;
  const hasPhys = side.deck.concat(side.hand, side.discard).some((c) => MOVES[c.m]!.cat === 'phys');
  const hasSpec = side.deck.concat(side.hand, side.discard).some((c) => MOVES[c.m]!.cat === 'spec');
  v += stageOf(b, 'atk') * (hasPhys ? 7 : 1);
  v += stageOf(b, 'spa') * (hasSpec ? 7 : 1);
  v += stageOf(b, 'def') * 5 + stageOf(b, 'spd') * 5 + stageOf(b, 'spe') * 4;
  v += b.conMod * 7;
  for (const t of b.timed) if (t.stat === 'con') v += t.n * 3;
  v += Math.min(25, (ctr(b, 'guard') / b.maxHp) * 60);
  v += Math.min(24, (thornsNow(b) / b.maxHp) * 260);
  v += ctr(b, 'mom') * 1.6 + ctr(b, 'mana') * 5 + ctr(b, 'regen') * 5 + ctr(b, 'charge') * 0.13 + ctr(b, 'dodge') * 13 + ctr(b, 'extra') * 5 + ctr(b, 'endure') * 6;
  v -= ctr(b, 'poison') * 5.5 + ctr(b, 'expose') * 6 + ctr(b, 'jam') * 6 + ctr(b, 'stun') * 22;
  v += side.drawBonus * 5;
  return v;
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

const NOISE: Record<AiLevel, number> = { wild: 45, basic: 18, smart: 7, ace: 1.5 };

/** every sensible way to play the hand: single moves, and Quick moves chained into a finisher */
function cardPlays(side: Side): number[][] {
  const out: number[][] = [];
  const quick = side.hand.map((c, i) => (MOVES[c.m]!.quick ? i : -1)).filter((i) => i >= 0);
  side.hand.forEach((_c, i) => out.push([i]));
  for (const q of quick) {
    side.hand.forEach((_c, i) => {
      if (i !== q) out.push([q, i]);
    });
    for (const q2 of quick) {
      if (q2 === q) continue;
      side.hand.forEach((_c, i) => {
        if (i !== q && i !== q2) out.push([q, q2, i]);
      });
    }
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
    const bad = ctr(me, 'poison') >= 6 || me.stage.atk + me.stage.def + me.stage.spa + me.stage.spd <= -4;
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
  if (side.ai === 'wild' || side.ai === 'basic' || !alive(act(foe))) return options[0] ?? side.active;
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
