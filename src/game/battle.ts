// The battle rules. Pure and deterministic: a BattleState is plain JSON, every random roll comes from its seed, and
// each turn returns a list of events for the screen to play back. The engine never looks at a move's id.
//
// The rules that make Nixies different:
//  - Your team's moves form one deck. Each turn you draw a hand, play one move (the Nixie that is out performs it),
//    and the rest go to the discard pile; the deck reshuffles when it runs out.
//  - Defense is a flat reduction: a hit loses the target's Defense (or Sp. Def), but always does at least 20%.
//  - Constitution is how many hits per attack get full defense. Later hits face only 40% of it.
//  - Luck (1.1.0): a move can miss (one roll for the whole move), every hit rolls 90% to 105% of its damage before
//    defense, and one hit in twenty is a critical hit: half as much again, after defense. All of it comes from the
//    state's seed, so a battle replays the same on both ends. The computer never rolls when it thinks ahead
//    (`calm`): it sees what a move does on average.
import { MOVES } from '../data/moves';
import { RES } from '../data/styles';
import { rngStep } from './rng';
import type { Counter, Fx, Move, StageStat, StyleId } from './types';

export interface BattlerInit {
  uid: string;
  sp: number;
  name: string;
  lv: number;
  style: StyleId;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
  con: number;
  moves: string[];
  /** catch rate (wild battles) */
  rate?: number;
  glitter?: boolean;
  /** shown next to its name; nothing in a battle depends on it */
  sex?: 'f' | 'm';
}

export interface Timed {
  stat: StageStat | 'con' | 'thorns' | 'acc';
  n: number;
  turns: number;
}

export interface Battler extends BattlerInit {
  stage: Record<StageStat, number>;
  conMod: number;
  /** accuracy stage, -6..6: its own moves land less or more often (there is no stage for being hard to hit) */
  acc: number;
  timed: Timed[];
  c: Partial<Record<Counter, number>>;
  /** damage taken this turn */
  took: number;
  /** has been out at some point (earns full experience) */
  seen: boolean;
}

export interface Card {
  /** move id */
  m: string;
  /** team index of the Nixie that brought it */
  o: number;
}

/** how well a computer side plays, worst first ('easy': a Cakewalk game's wild Nixies) */
export type AiLevel = 'easy' | 'wild' | 'basic' | 'smart' | 'ace';

export interface Side {
  name: string;
  team: Battler[];
  active: number;
  deck: Card[];
  discard: Card[];
  hand: Card[];
  gone: Card[];
  handSize: number;
  drawBonus: number;
  /** resonance: styles with 2+ (value 2) or all 4 (value 4) on the team */
  res: Partial<Record<StyleId, number>>;
  played: Record<string, number>;
  choice: Action | null;
  mustSwap: boolean;
  ai?: AiLevel;
  runTries: number;
  /** house rules: counters every Nixie on this side gets when it comes out (FlashGames modifiers) */
  enter?: Partial<Record<Counter, number>>;
}

export type Action =
  | { t: 'cards'; idx: number[]; swapTo?: number }
  | { t: 'swap'; to: number }
  | { t: 'item'; item: string; target: number; heal?: number; revive?: number; cure?: boolean }
  | { t: 'catch'; item: string; mult: number; sure?: boolean }
  | { t: 'run' }
  | { t: 'pass' };

export type BattleKind = 'wild' | 'trainer' | 'pvp';
export type Result = 'win' | 'lose' | 'caught' | 'ran' | null;

export interface BattleState {
  kind: BattleKind;
  rng: number;
  turn: number;
  sides: [Side, Side];
  /** from side 0's point of view */
  result: Result;
  phase: 'choose' | 'replace' | 'over';
  /** every Nixie knocked out so far, and who on the other side was still standing then (they earn experience from it) */
  kos?: Ko[];
  /** a copy the computer is thinking on: nothing is rolled, misses, rolls and crits count at their average */
  calm?: boolean;
}

/** side `s` lost its `idx`-th Nixie; `by`: the other side's Nixies standing at that moment, and whether each had been out */
export interface Ko {
  s: number;
  idx: number;
  by: { i: number; out: boolean }[];
}

export interface Snap {
  idx: number;
  hp: number;
  maxHp: number;
  stage: Record<StageStat, number>;
  con: number;
  c: Partial<Record<Counter, number>>;
  thorns: number;
  acc: number;
}

export type Ev = (
  | { e: 'turn'; n: number }
  | { e: 'use'; s: number; move: string; owner: number }
  | { e: 'hit'; s: number; dmg: number; block: number; i: number; n: number; soft: boolean; floor: boolean; spec: boolean; crit?: boolean }
  /** side s's move missed */
  | { e: 'miss'; s: number }
  /** side s's accuracy changed by n stages */
  | { e: 'acc'; s: number; n: number }
  | { e: 'dodge'; s: number }
  | { e: 'thorn'; s: number; dmg: number }
  | { e: 'hp'; s: number; idx: number; d: number; why: 'heal' | 'poison' | 'regen' | 'cost' | 'recoil' | 'drain' | 'item' | 'revive' }
  | { e: 'stage'; s: number; stat: StageStat; n: number }
  | { e: 'con'; s: number; n: number; turns?: number }
  | { e: 'ctr'; s: number; c: Counter; d: number }
  | { e: 'faint'; s: number; idx: number }
  | { e: 'swap'; s: number; to: number; from: number; forced: boolean }
  | { e: 'msg'; text: string }
  | { e: 'draw'; s: number }
  | { e: 'catch'; shakes: number; ok: boolean; item: string }
  | { e: 'run'; ok: boolean }
  | { e: 'stunned'; s: number }
  | { e: 'fail'; s: number }
  | { e: 'item'; s: number; item: string; idx: number }
  | { e: 'end'; result: Result }
) & { v?: [Snap, Snap] };

// ------------------------------------------------------------------ small helpers

/** damage multiplier against an Exposed Nixie */
export const EXPOSE_MULT = 1.4;
/** extra damage per Momentum stack */
export const MOMENTUM_BONUS = 0.03;
/** share of max HP healed by a turn of Regen */
export const REGEN_PCT = 8;
/** share of max HP each Poison stack takes at the end of a turn */
export const POISON_PER_STACK = 0.02;
/** % chance of a critical hit when the move does not say */
export const CRIT_BASE = 5;
/** what a critical hit does to a hit's damage, after defense */
export const CRIT_MULT = 1.5;
/** % of critical-hit chance per Focus stack */
export const FOCUS_CRIT = 10;
/** every hit rolls this % of its damage, before defense */
export const ROLL_LO = 90;
export const ROLL_HI = 105;
/** the average roll, for the computer's thinking */
const ROLL_MEAN = (ROLL_LO + ROLL_HI) / 2;

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

function roll(st: BattleState): number {
  const [v, n] = rngStep(st.rng);
  st.rng = n;
  return v;
}

function shuffle<T>(st: BattleState, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(roll(st) * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

export const act = (side: Side): Battler => side.team[side.active]!;
export const alive = (b: Battler): boolean => b.hp > 0;
export const aliveCount = (side: Side): number => side.team.filter(alive).length;
export const ctr = (b: Battler, c: Counter): number => b.c[c] ?? 0;

export function stageMult(n: number): number {
  // with flat defenses a little Attack goes a long way, so a stage is a modest step
  return n >= 0 ? 1 + 0.2 * n : 1 / (1 + 0.25 * -n);
}

/** stage including timed changes, clamped to -6..6 */
export function stageOf(b: Battler, stat: StageStat): number {
  let n = b.stage[stat];
  for (const t of b.timed) if (t.stat === stat) n += t.n;
  return clamp(n, -6, 6);
}

/** how much an accuracy stage changes the chance to land a move: -1 is 6 in 7, -6 is half; +1 is 7 in 6 */
export function accMult(n: number): number {
  return n >= 0 ? (6 + n) / 6 : 6 / (6 - n);
}

/** accuracy stage including timed changes, clamped to -6..6 */
export function accOf(b: Battler): number {
  let n = b.acc ?? 0;
  for (const t of b.timed) if (t.stat === 'acc') n += t.n;
  return clamp(n, -6, 6);
}

/** true when an effect is done to the foe (so it fails when the move misses) */
/**
 * Thinking ahead (`calm`), an effect on the foe from a move that may miss counts for as often as it lands: a counter
 * (Poison, Exposed, ...) for that share of itself, anything else only if the move lands at least half the time.
 * Without this the AI took Hay Fever (Poison 8, half the time) for better than Cough (Poison 5, always).
 */
function calmFx(f: Fx, chance: number): Fx | null {
  if (chance >= 100 || !fxAtFoe(f)) return f;
  if (f.k === 'add') {
    const n = Math.round((f.n * chance) / 100);
    return n ? { ...f, n } : null;
  }
  return chance >= 50 ? f : null;
}

function fxAtFoe(f: Fx): boolean {
  switch (f.k) {
    case 'stage': case 'con': case 'add': case 'acc': return f.who === 'foe';
    case 'strip': case 'steal': case 'fester': case 'burst': case 'pop': return true;
    default: return false;
  }
}

/** true when a move can miss at all: every attack, and a utility move that does something to the foe */
export function aimed(m: Move): boolean {
  return m.cat !== 'util' || (m.fx ?? []).some(fxAtFoe);
}

/** the % chance that side s's move lands right now */
export function hitChance(st: BattleState, s: number, m: Move): number {
  if (m.sure || !aimed(m)) return 100;
  return clamp(Math.round((m.acc ?? 100) * accMult(accOf(act(st.sides[s]!)))), 1, 100);
}

/** the % chance that each hit of side s's attack is a critical hit right now */
export function critChance(st: BattleState, s: number, m: Move): number {
  if (m.cat === 'util' || m.crit === 0) return 0;
  if (ctr(act(st.sides[1 - s]!), 'braced') > 0) return 0;
  return clamp((m.crit ?? CRIT_BASE) + ctr(act(st.sides[s]!), 'focus') * FOCUS_CRIT, 0, 100);
}

/** the stat as it stands right now */
export function statNow(side: Side, b: Battler, stat: StageStat): number {
  let v = b[stat] * stageMult(stageOf(b, stat));
  if ((stat === 'def' || stat === 'spd') && (side.res.bulwark ?? 0) >= 2) v *= 1 + RES.bulwark2guard;
  if ((stat === 'def' || stat === 'spd') && (side.res.bulwark ?? 0) >= 4) v *= 1 + RES.bulwark4;
  if (stat === 'spe' && (side.res.trickster ?? 0) >= 2) v *= 1 + RES.trickster2;
  if (stat === 'spe' && (side.res.trickster ?? 0) >= 4) v *= 1 + RES.trickster4spe;
  return Math.max(1, Math.floor(v));
}

/** Constitution right now: how many hits per attack get full defense */
export function conNow(side: Side, b: Battler): number {
  let n = b.con + b.conMod + ((side.res.bulwark ?? 0) >= 2 ? RES.bulwark2 : 0);
  for (const t of b.timed) if (t.stat === 'con') n += t.n;
  return Math.max(0, n);
}

export function thornsNow(b: Battler): number {
  let n = ctr(b, 'thorns');
  for (const t of b.timed) if (t.stat === 'thorns') n += t.n;
  return n;
}

/** how many stat drops and other troubles the Nixie has (for moves that scale on them) */
export function debuffCount(b: Battler): number {
  let n = 0;
  for (const s of ['atk', 'def', 'spa', 'spd', 'spe'] as StageStat[]) {
    const v = stageOf(b, s);
    if (v < 0) n += -v;
  }
  for (const t of b.timed) if (t.stat === 'con' && t.n < 0) n += -t.n;
  if (ctr(b, 'expose') > 0) n += 1;
  if (accOf(b) < 0) n += -accOf(b);
  return n;
}

export function buffCount(b: Battler): number {
  let n = 0;
  for (const s of ['atk', 'def', 'spa', 'spd', 'spe'] as StageStat[]) {
    const v = stageOf(b, s);
    if (v > 0) n += v;
  }
  if (accOf(b) > 0) n += accOf(b);
  return n;
}

function snap(side: Side): Snap {
  const b = act(side);
  return { idx: side.active, hp: b.hp, maxHp: b.maxHp, stage: { atk: stageOf(b, 'atk'), def: stageOf(b, 'def'), spa: stageOf(b, 'spa'), spd: stageOf(b, 'spd'), spe: stageOf(b, 'spe') }, con: conNow(side, b), c: { ...b.c }, thorns: thornsNow(b), acc: accOf(b) };
}

export function snaps(st: BattleState): [Snap, Snap] {
  return [snap(st.sides[0]), snap(st.sides[1])];
}

// ------------------------------------------------------------------ setup

function resonance(team: BattlerInit[]): Partial<Record<StyleId, number>> {
  const n: Partial<Record<StyleId, number>> = {};
  for (const b of team) n[b.style] = (n[b.style] ?? 0) + 1;
  const out: Partial<Record<StyleId, number>> = {};
  for (const [k, v] of Object.entries(n) as [StyleId, number][]) if (v >= 2) out[k] = v >= 4 ? 4 : 2;
  return out;
}

export interface SideInit {
  name: string;
  team: BattlerInit[];
  handSize?: number;
  ai?: AiLevel;
  enter?: Partial<Record<Counter, number>>;
}

function makeSide(init: SideInit): Side {
  const team: Battler[] = init.team.map((b) => ({ ...b, moves: [...b.moves], stage: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, conMod: 0, acc: 0, timed: [], c: {}, took: 0, seen: false }));
  const deck: Card[] = [];
  team.forEach((b, o) => b.moves.forEach((m) => deck.push({ m, o })));
  let active = team.findIndex(alive);
  if (active < 0) active = 0;
  return { name: init.name, team, active, deck, discard: [], hand: [], gone: [], handSize: init.handSize ?? 4, drawBonus: 0, res: resonance(init.team), played: {}, choice: null, mustSwap: false, ai: init.ai, runTries: 0, ...(init.enter ? { enter: init.enter } : {}) };
}

export function createBattle(kind: BattleKind, seed: number, a: SideInit, b: SideInit): { state: BattleState; events: Ev[] } {
  const st: BattleState = { kind, rng: seed | 0, turn: 1, sides: [makeSide(a), makeSide(b)], result: null, phase: 'choose' };
  const ev: Ev[] = [];
  for (const s of st.sides) shuffle(st, s.deck);
  for (let s = 0; s < 2; s++) onEnter(st, s, ev);
  for (let s = 0; s < 2; s++) draw(st, s, ev);
  return { state: st, events: ev };
}

/** things that happen when a Nixie comes out */
function onEnter(st: BattleState, s: number, ev: Ev[]): void {
  const side = st.sides[s]!;
  const foe = st.sides[1 - s]!;
  const b = act(side);
  b.seen = true;
  if ((side.res.spiker ?? 0) >= 2) addCtr(st, s, 'thorns', Math.max(1, Math.round(b.def * RES.spiker2)), ev);
  if ((side.res.mystic ?? 0) >= 4 && RES.mystic4start > 0) addCtr(st, s, 'mana', RES.mystic4start, ev);
  if ((foe.res.saboteur ?? 0) >= 4) addCtr(st, s, 'expose', RES.saboteur4, ev);
  for (const [c, n] of Object.entries(side.enter ?? {}) as [Counter, number][]) addCtr(st, s, c, n, ev);
}

function draw(st: BattleState, s: number, ev: Ev[]): void {
  const side = st.sides[s]!;
  const b = act(side);
  let n = side.handSize + side.drawBonus + ((side.res.trickster ?? 0) >= 4 ? RES.trickster4 : 0) - ctr(b, 'jam');
  side.drawBonus = 0;
  delete b.c.jam;
  n = clamp(n, 1, 6);
  side.hand = [];
  for (let i = 0; i < n; i++) {
    if (!side.deck.length) {
      if (!side.discard.length) break;
      side.deck = shuffle(st, side.discard);
      side.discard = [];
    }
    side.hand.push(side.deck.pop()!);
  }
  ev.push({ e: 'draw', s });
}

// ------------------------------------------------------------------ damage

export interface HitPlan {
  /** damage of each hit before Guard and Dodge, at an even roll (100%) and without a critical hit */
  dmg: number[];
  raw: number[];
  /** hits whose defense was cut by Constitution running out */
  soft: boolean[];
  floor: boolean[];
  total: number;
  /** the total at the lowest and the highest roll (no critical hits) */
  lo: number;
  hi: number;
  /** each hit at the highest roll: what a card shows */
  hiDmg: number[];
}

export function hitCount(side: Side, user: Battler, m: Move): number {
  let n = m.hits ?? 1;
  if (m.growHits) n += side.played[m.id] ?? 0;
  if (n > 1) {
    n += ctr(user, 'extra');
    if ((side.res.flurry ?? 0) >= 4) n += RES.flurry4;
  }
  return Math.min(n, 15);
}

/** the raw damage of one hit of a move that hits n times, with the user at `mom` Momentum */
function rawHit(st: BattleState, s: number, m: Move, first: boolean, n: number, mom: number): number {
  const side = st.sides[s]!;
  const u = act(side);
  const t = act(st.sides[1 - s]!);
  let base: number;
  if (m.stat === 'def') base = statNow(side, u, 'def');
  else if (m.stat === 'spe') base = statNow(side, u, 'spe');
  else if (m.stat === 'hp') base = u.maxHp;
  else if (m.stat === 'thorns') base = thornsNow(u);
  else base = statNow(side, u, m.cat === 'phys' ? 'atk' : 'spa');
  let pct = m.pow ?? 0;
  let flat = 0;
  if (m.scale) {
    const sc = m.scale;
    let units = 0;
    switch (sc.per) {
      case 'mom': units = mom; break;
      case 'mana': units = ctr(u, 'mana'); break;
      case 'thorns': units = thornsNow(u); break;
      case 'foePoison': units = ctr(t, 'poison'); break;
      case 'missingHp': units = Math.floor((1 - u.hp / u.maxHp) * 100); break;
      case 'foeDebuffs': units = debuffCount(t); break;
      case 'selfBuffs': units = buffCount(u); break;
      case 'played': units = side.played[m.id] ?? 0; break;
      case 'took': flat = Math.floor(u.took * (sc.pct / 100)); break;
      case 'foeLowHp': units = t.hp < t.maxHp * 0.3 ? 1 : 0; break;
      case 'first': units = first ? 1 : 0; break;
      case 'last': units = first ? 0 : 1; break;
    }
    if (sc.per !== 'took') pct *= 1 + Math.min(sc.max ?? 9999, units * sc.pct) / 100;
  }
  let mult = 1 + ctr(u, 'charge') / 100;
  if (n > 1 && (side.res.flurry ?? 0) >= 4) mult *= 1 + RES.flurry4dmg;
  if (n === 1 && (side.res.slugger ?? 0) >= 2) mult *= 1 + RES.slugger2;
  if (n === 1 && (side.res.slugger ?? 0) >= 4) mult *= 1 + RES.slugger4dmg;
  if (m.cat === 'spec' && (side.res.mystic ?? 0) >= 2) mult *= 1 + RES.mystic2;
  if (m.cat === 'spec' && (side.res.mystic ?? 0) >= 4) mult *= 1 + RES.mystic4;
  if ((side.res.berserker ?? 0) >= 2 && u.hp < u.maxHp / 2) mult *= 1 + RES.berserker2;
  if ((side.res.berserker ?? 0) >= 4 && u.hp < u.maxHp / 2) mult *= 1 + RES.berserker4dmg;
  if (ctr(t, 'expose') > 0) mult *= EXPOSE_MULT;
  mult *= 1 + MOMENTUM_BONUS * Math.min(25, mom);
  return Math.max(1, Math.floor(((base * pct) / 100) * mult) + flat);
}

/** hit number i (from 0) of a move that hits n times, as things stand right now; `rollPct` is the hit's damage roll */
function hitAt(st: BattleState, s: number, m: Move, first: boolean, n: number, i: number, mom: number, rollPct = 100): { dmg: number; raw: number; soft: boolean; floor: boolean } {
  const side = st.sides[s]!;
  const foeSide = st.sides[1 - s]!;
  const t = act(foeSide);
  // the roll is on the attack's own damage, before the target's defense comes off it
  const raw = Math.max(1, Math.floor((rawHit(st, s, m, first, n, mom) * rollPct) / 100));
  let pierce = m.pierce ?? 0;
  if (n === 1 && (side.res.slugger ?? 0) >= 4) pierce += RES.slugger4;
  pierce = clamp(pierce, 0, 1);
  const defFull = statNow(foeSide, t, m.cat === 'phys' ? 'def' : 'spd') * (1 - pierce);
  const soft = i >= conNow(foeSide, t);
  const d = Math.floor(soft ? defFull * 0.4 : defFull);
  const least = Math.ceil(raw * 0.2);
  return { dmg: Math.max(1, raw - d, least), raw, soft, floor: raw - d < least };
}

/**
 * What an attack would do right now, hit by hit (before Guard and Dodge). `first` says whether the user moves
 * before the foe this turn, for moves that care. Momentum gained per hit is counted for the later hits.
 */
export function planAttack(st: BattleState, s: number, m: Move, first = true): HitPlan {
  const side = st.sides[s]!;
  const u = act(side);
  const n = hitCount(side, u, m);
  const momPerHit = (m.onHit ?? []).reduce((a, f) => a + (f.k === 'add' && f.c === 'mom' && f.who === 'self' ? f.n : 0), 0);
  const out: HitPlan = { dmg: [], raw: [], soft: [], floor: [], total: 0, lo: 0, hi: 0, hiDmg: [] };
  for (let i = 0; i < n; i++) {
    const mom = ctr(u, 'mom') + momPerHit * i;
    const h = hitAt(st, s, m, first, n, i, mom);
    out.lo += hitAt(st, s, m, first, n, i, mom, ROLL_LO).dmg;
    const top = hitAt(st, s, m, first, n, i, mom, ROLL_HI).dmg;
    out.hi += top;
    out.hiDmg.push(top);
    out.raw.push(h.raw);
    out.soft.push(h.soft);
    out.floor.push(h.floor);
    out.dmg.push(h.dmg);
    out.total += h.dmg;
  }
  return out;
}

// ------------------------------------------------------------------ effects

function addCtr(st: BattleState, s: number, c: Counter, n: number, ev: Ev[]): void {
  if (!n) return;
  const b = act(st.sides[s]!);
  if (!alive(b)) return;
  const cap: Partial<Record<Counter, number>> = { poison: 12, mom: 25, mana: 10, dodge: 3, extra: 6, expose: 5, charge: 300, regen: 6, jam: 2, focus: 5, braced: 5 };
  const before = ctr(b, c);
  const after = clamp(before + n, 0, cap[c] ?? 99999);
  if (after === before) return;
  if (after) b.c[c] = after;
  else delete b.c[c];
  ev.push({ e: 'ctr', s, c, d: after - before, v: snaps(st) });
}

function changeHp(st: BattleState, s: number, idx: number, d: number, why: Extract<Ev, { e: 'hp' }>['why'], ev: Ev[]): number {
  const side = st.sides[s]!;
  const b = side.team[idx]!;
  if (b.hp <= 0 && why !== 'revive') return 0;
  const before = b.hp;
  // Endure (Not Today and the like, owner 2026-12-11): nothing knocks it out for the rest of the turn, not recoil, not
  // poison, not an HP cost
  if (d < 0 && why !== 'revive' && ctr(b, 'endure') > 0 && b.hp > 0) d = Math.max(d, 1 - b.hp);
  b.hp = clamp(b.hp + d, 0, b.maxHp);
  const real = b.hp - before;
  if (real !== 0) ev.push({ e: 'hp', s, idx, d: real, why, v: snaps(st) });
  return real;
}

function healPct(st: BattleState, s: number, idx: number, pct: number, why: 'heal' | 'regen' | 'drain', ev: Ev[]): void {
  const side = st.sides[s]!;
  const b = side.team[idx]!;
  let amt = (b.maxHp * pct) / 100;
  if ((side.res.nurturer ?? 0) >= 2) amt *= 1 + RES.nurturer2;
  if ((side.res.nurturer ?? 0) >= 4) amt *= 1 + RES.nurturer4heal;
  changeHp(st, s, idx, Math.max(1, Math.round(amt)), why, ev);
}

function applyStage(st: BattleState, bySide: number, s: number, stat: StageStat, n: number, turns: number | undefined, ev: Ev[]): void {
  const b = act(st.sides[s]!);
  if (!alive(b) || !n) return;
  if (n < 0 && bySide !== s && (st.sides[bySide]!.res.saboteur ?? 0) >= 2) n -= RES.saboteur2;
  if (n < 0 && bySide !== s && (st.sides[bySide]!.res.saboteur ?? 0) >= 4) n -= RES.saboteur4drop;
  const before = stageOf(b, stat);
  if (turns) b.timed.push({ stat, n, turns });
  else b.stage[stat] = clamp(b.stage[stat] + n, -6, 6);
  const real = stageOf(b, stat) - before;
  if (real !== 0) ev.push({ e: 'stage', s, stat, n: real, v: snaps(st) });
  else ev.push({ e: 'fail', s });
}

function applyFx(st: BattleState, s: number, f: Fx, ev: Ev[], perHit = false): void {
  const side = st.sides[s]!;
  const u = act(side);
  const fs = 1 - s;
  const foe = act(st.sides[fs]!);
  switch (f.k) {
    case 'stage':
      applyStage(st, s, f.who === 'self' ? s : fs, f.stat, f.n, f.turns, ev);
      break;
    case 'con': {
      const ts = f.who === 'self' ? s : fs;
      const b = act(st.sides[ts]!);
      if (!alive(b)) break;
      if (f.turns) b.timed.push({ stat: 'con', n: f.n, turns: f.turns });
      else b.conMod = clamp(b.conMod + f.n, -5, 8);
      ev.push({ e: 'con', s: ts, n: f.n, turns: f.turns, v: snaps(st) });
      break;
    }
    case 'acc': {
      const ts = f.who === 'self' ? s : fs;
      const b = act(st.sides[ts]!);
      if (!alive(b) || !f.n) break;
      const before = accOf(b);
      if (f.turns) b.timed.push({ stat: 'acc', n: f.n, turns: f.turns });
      else b.acc = clamp((b.acc ?? 0) + f.n, -6, 6);
      const real = accOf(b) - before;
      if (real !== 0) ev.push({ e: 'acc', s: ts, n: real, v: snaps(st) });
      else ev.push({ e: 'fail', s });
      break;
    }
    case 'add': {
      let n = f.n;
      if (f.c === 'poison' && f.who === 'foe' && !perHit && (side.res.venom ?? 0) >= 2) n += RES.venom2;
      if (f.c === 'poison' && f.who === 'foe' && !perHit && (side.res.venom ?? 0) >= 4) n += RES.venom4;
      addCtr(st, f.who === 'self' ? s : fs, f.c, n, ev);
      break;
    }
    case 'thorns': {
      // Thorns top out at two and a half times Defense
      const room = Math.max(0, Math.round(statNow(side, u, 'def') * 2.5) - thornsNow(u));
      const n = Math.min(room, Math.max(1, Math.round((statNow(side, u, 'def') * f.pct) / 100)));
      if (n <= 0) break;
      if (f.turns) {
        u.timed.push({ stat: 'thorns', n, turns: f.turns });
        ev.push({ e: 'ctr', s, c: 'thorns', d: n, v: snaps(st) });
      } else addCtr(st, s, 'thorns', n, ev);
      break;
    }
    case 'guard': {
      const base = f.of === 'hp' ? u.maxHp : statNow(side, u, f.of);
      addCtr(st, s, 'guard', Math.max(1, Math.round((base * f.pct) / 100)), ev);
      break;
    }
    case 'heal':
      healPct(st, s, side.active, f.pct, 'heal', ev);
      break;
    case 'healBench':
      side.team.forEach((b, i) => {
        if (i !== side.active && alive(b)) healPct(st, s, i, f.pct, 'heal', ev);
      });
      break;
    case 'cleanse': {
      delete u.c.poison;
      delete u.c.expose;
      delete u.c.jam;
      for (const k of Object.keys(u.stage) as StageStat[]) if (u.stage[k] < 0) u.stage[k] = 0;
      if (u.conMod < 0) u.conMod = 0;
      if ((u.acc ?? 0) < 0) u.acc = 0;
      u.timed = u.timed.filter((t) => t.n > 0);
      ev.push({ e: 'msg', text: `${u.name} shook everything off!`, v: snaps(st) });
      break;
    }
    case 'strip': {
      if (!alive(foe)) break;
      for (const k of Object.keys(foe.stage) as StageStat[]) if (foe.stage[k] > 0) foe.stage[k] = 0;
      if (foe.conMod > 0) foe.conMod = 0;
      if ((foe.acc ?? 0) > 0) foe.acc = 0;
      foe.timed = foe.timed.filter((t) => t.n < 0);
      delete foe.c.guard;
      delete foe.c.thorns;
      delete foe.c.charge;
      delete foe.c.focus;
      delete foe.c.braced;
      ev.push({ e: 'msg', text: `${foe.name}'s boosts were taken away!`, v: snaps(st) });
      break;
    }
    case 'steal': {
      if (!alive(foe)) break;
      let any = false;
      for (const k of Object.keys(foe.stage) as StageStat[]) {
        if (foe.stage[k] > 0) {
          u.stage[k] = clamp(u.stage[k] + foe.stage[k], -6, 6);
          foe.stage[k] = 0;
          any = true;
        }
      }
      if ((foe.acc ?? 0) > 0) {
        u.acc = clamp((u.acc ?? 0) + foe.acc, -6, 6);
        foe.acc = 0;
        any = true;
      }
      if (any) ev.push({ e: 'msg', text: `${u.name} yoinked ${foe.name}'s boosts!`, v: snaps(st) });
      break;
    }
    case 'draw':
      side.drawBonus = Math.min(3, side.drawBonus + f.n);
      break;
    case 'swapOut':
      break; // handled by the caller, which knows who was chosen
    case 'selfDmg':
      changeHp(st, s, side.active, -Math.max(1, Math.round((u.maxHp * f.pct) / 100)), 'cost', ev);
      break;
    case 'fester': {
      const p = ctr(foe, 'poison');
      if (p > 0) addCtr(st, fs, 'poison', Math.min(f.max, p * (f.mult - 1)), ev);
      else ev.push({ e: 'fail', s });
      break;
    }
    case 'burst': {
      const p = ctr(foe, 'poison');
      if (p > 0 && alive(foe)) changeHp(st, fs, st.sides[fs]!.active, -poisonTick(foe) * f.n, 'poison', ev);
      else ev.push({ e: 'fail', s });
      break;
    }
    case 'pop':
      if (ctr(foe, 'guard') || ctr(foe, 'dodge')) {
        delete foe.c.guard;
        delete foe.c.dodge;
        ev.push({ e: 'msg', text: `${foe.name}'s cover was popped!`, v: snaps(st) });
      }
      break;
  }
}

function poisonTick(b: Battler): number {
  return Math.max(1, Math.floor(b.maxHp * POISON_PER_STACK * ctr(b, 'poison')));
}

function checkFaint(st: BattleState, s: number, ev: Ev[]): boolean {
  const side = st.sides[s]!;
  const b = act(side);
  if (b.hp > 0 || side.mustSwap) return b.hp <= 0;
  side.mustSwap = true;
  clearBattler(b);
  const by = st.sides[1 - s]!.team.flatMap((x, i) => (x.hp > 0 ? [{ i, out: x.seen }] : []));
  (st.kos ??= []).push({ s, idx: side.active, by });
  ev.push({ e: 'faint', s, idx: side.active, v: snaps(st) });
  return true;
}

function clearBattler(b: Battler): void {
  b.stage = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
  b.conMod = 0;
  b.acc = 0;
  b.timed = [];
  b.c = {};
  b.took = 0;
}

// ------------------------------------------------------------------ playing a move

/** play one card; true if it missed */
function playCard(st: BattleState, s: number, card: Card, first: boolean, swapTo: number | undefined, ev: Ev[]): boolean {
  const side = st.sides[s]!;
  const fs = 1 - s;
  const foeSide = st.sides[fs]!;
  const u = act(side);
  const m = MOVES[card.m]!;
  ev.push({ e: 'use', s, move: m.id, owner: card.o });
  if (m.cost) {
    let pct = m.cost;
    if ((side.res.berserker ?? 0) >= 4) pct *= 1 - RES.berserker4;
    const pay = Math.min(u.hp - 1, Math.max(1, Math.round((u.maxHp * pct) / 100)));
    if (pay > 0) changeHp(st, s, side.active, -pay, 'cost', ev);
  }
  // one roll says whether the whole move lands. A move aimed at nobody cannot miss.
  const chance = alive(act(foeSide)) ? hitChance(st, s, m) : 100;
  const missed = chance < 100 && !st.calm && roll(st) * 100 >= chance;
  // thinking ahead, a move that lands 80% of the time does 80% of its damage
  const calmK = st.calm ? chance / 100 : 1;
  if (m.cat !== 'util') {
    const t = act(foeSide);
    if (!alive(t)) {
      ev.push({ e: 'fail', s });
    } else if (missed) {
      // nothing happens: what was saved up for it (Charge, extra hits, Mana) is kept for the next try
      ev.push({ e: 'miss', s, v: snaps(st) });
    } else {
      const n = hitCount(side, u, m);
      let dealt = 0;
      let landed = 0;
      for (let i = 0; i < n; i++) {
        if (!alive(t) || !alive(u)) break;
        // worked out hit by hit: Momentum, stats and Constitution can change mid-combo
        if (ctr(t, 'dodge') > 0) {
          addCtrQuiet(t, 'dodge', -1);
          ev.push({ e: 'dodge', s: fs, v: snaps(st) });
          continue;
        }
        const rawPlan = hitAt(st, s, m, first, n, i, ctr(u, 'mom'), st.calm ? ROLL_MEAN : ROLL_LO + Math.floor(roll(st) * (ROLL_HI - ROLL_LO + 1)));
        let dmg = rawPlan.dmg;
        const cc = critChance(st, s, m);
        let crit = false;
        if (st.calm) dmg = Math.max(1, Math.round(dmg * (1 + ((CRIT_MULT - 1) * cc) / 100) * calmK));
        else if (cc > 0 && roll(st) * 100 < cc) {
          crit = true;
          dmg = Math.floor(dmg * CRIT_MULT);
        }
        const block = Math.min(ctr(t, 'guard'), dmg);
        if (block) addCtrQuiet(t, 'guard', -block);
        dmg -= block;
        if (dmg >= t.hp && ctr(t, 'endure') > 0) dmg = t.hp - 1;
        dmg = Math.max(0, Math.min(dmg, t.hp));
        t.hp -= dmg;
        t.took += dmg;
        dealt += dmg;
        landed++;
        ev.push({ e: 'hit', s: fs, dmg, block, i, n, soft: rawPlan.soft, floor: rawPlan.floor, spec: m.cat === 'spec', ...(crit ? { crit } : {}), v: snaps(st) });
        const th = thornsNow(t);
        if (th > 0) {
          // the first hit of an attack takes the Thorns in full, the rest of a flurry half
          const td = Math.min(ctr(u, 'endure') > 0 ? u.hp - 1 : u.hp, Math.max(1, Math.round(th * (i === 0 ? 1 : 0.5) * ((foeSide.res.spiker ?? 0) >= 4 ? 1 + RES.spiker4 : 1))));
          if (td > 0) {
            u.hp -= td;
            ev.push({ e: 'thorn', s, dmg: td, v: snaps(st) });
          }
        }
        for (const f0 of m.onHit ?? []) {
          const f = st.calm ? calmFx(f0, chance) : f0;
          if (f) applyFx(st, s, f, ev, true);
        }
      }
      if (landed && n > 1 && (side.res.flurry ?? 0) >= 2) addCtr(st, s, 'mom', RES.flurry2, ev);
      if (dealt > 0 && alive(u)) {
        if (m.drain) {
          let amt = (dealt * m.drain) / 100;
          if ((side.res.nurturer ?? 0) >= 2) amt *= 1 + RES.nurturer2;
          if ((side.res.nurturer ?? 0) >= 4) amt *= 1 + RES.nurturer4heal;
          changeHp(st, s, side.active, Math.max(1, Math.round(amt)), 'drain', ev);
        }
        if (m.recoil) {
          let pct = m.recoil;
          if ((side.res.berserker ?? 0) >= 4) pct *= 1 - RES.berserker4;
          changeHp(st, s, side.active, -Math.max(1, Math.round((dealt * pct) / 100)), 'recoil', ev);
        }
      }
      delete u.c.charge;
      if (n > 1) delete u.c.extra;
      if (m.spend) delete u.c[m.spend];
    }
  }
  // a miss does not count: Snowball grows and Deep Time builds only on moves that landed
  if (!missed) side.played[m.id] = (side.played[m.id] ?? 0) + 1;
  if (missed && m.cat === 'util') ev.push({ e: 'miss', s, v: snaps(st) });
  // a missed attack does none of the rest; a missed utility move still does what it does to its user
  if (alive(u)) for (const f0 of m.fx ?? []) {
    if (missed && (m.cat !== 'util' || fxAtFoe(f0))) continue;
    const f = st.calm ? calmFx(f0, chance) : f0;
    if (f) applyFx(st, s, f, ev);
  }
  checkFaint(st, fs, ev);
  const fainted = checkFaint(st, s, ev);
  if (!fainted && !(missed && m.cat !== 'util') && m.fx?.some((f) => f.k === 'swapOut') && swapTo !== undefined) doSwap(st, s, swapTo, false, ev);
  return missed;
}

function addCtrQuiet(b: Battler, c: Counter, n: number): void {
  const v = ctr(b, c) + n;
  if (v > 0) b.c[c] = v;
  else delete b.c[c];
}

function doSwap(st: BattleState, s: number, to: number, forced: boolean, ev: Ev[]): boolean {
  const side = st.sides[s]!;
  const next = side.team[to];
  if (!next || !alive(next) || to === side.active) return false;
  const from = side.active;
  clearBattler(side.team[from]!);
  side.active = to;
  side.mustSwap = false;
  ev.push({ e: 'swap', s, to, from, forced, v: snaps(st) });
  onEnter(st, s, ev);
  return true;
}

// ------------------------------------------------------------------ what you may do

export function canSwap(side: Side): number[] {
  const out: number[] = [];
  side.team.forEach((b, i) => {
    if (i !== side.active && alive(b)) out.push(i);
  });
  return out;
}

/** true when the action is allowed for that side right now */
export function legal(st: BattleState, s: number, a: Action): boolean {
  const side = st.sides[s]!;
  if (st.phase === 'over') return false;
  if (side.mustSwap) return a.t === 'swap' && canSwap(side).includes(a.to);
  if (st.phase === 'replace') return false;
  switch (a.t) {
    case 'cards': {
      // one Quick move, then one more
      if (!a.idx.length || a.idx.length > 2) return false;
      const seen = new Set<number>();
      for (let i = 0; i < a.idx.length; i++) {
        const c = side.hand[a.idx[i]!];
        if (!c || seen.has(a.idx[i]!)) return false;
        seen.add(a.idx[i]!);
        if (i < a.idx.length - 1 && !MOVES[c.m]!.quick) return false;
      }
      if (a.swapTo !== undefined && !canSwap(side).includes(a.swapTo)) return false;
      return true;
    }
    case 'swap':
      return canSwap(side).includes(a.to);
    case 'item': {
      const b = side.team[a.target];
      if (!b) return false;
      if (a.revive) return b.hp <= 0;
      if (b.hp <= 0) return false;
      return (!!a.heal && b.hp < b.maxHp) || (!!a.cure && a.target === side.active && ctr(b, 'poison') > 0);
    }
    case 'catch':
      return st.kind === 'wild' && s === 0;
    case 'run':
      return st.kind === 'wild' || st.kind === 'pvp';
    case 'pass':
      return true;
  }
}

function prioOf(st: BattleState, s: number, a: Action): number {
  if (a.t !== 'cards') return a.t === 'pass' ? -9 : 6;
  const c = st.sides[s]!.hand[a.idx[0]!];
  return c ? MOVES[c.m]!.prio ?? 0 : 0;
}

// ------------------------------------------------------------------ a turn

/** Both sides have chosen (side.choice): play the turn out. Returns the events, in order. */
export function resolveTurn(st: BattleState): Ev[] {
  const ev: Ev[] = [];
  if (st.phase !== 'choose') return ev;
  const acts = st.sides.map((s) => s.choice ?? ({ t: 'pass' } as Action));
  const order = [0, 1].sort((a, b) => {
    const p = prioOf(st, b, acts[b]!) - prioOf(st, a, acts[a]!);
    if (p) return p;
    const sp = statNow(st.sides[b]!, act(st.sides[b]!), 'spe') - statNow(st.sides[a]!, act(st.sides[a]!), 'spe');
    return sp || (roll(st) < 0.5 ? -1 : 1);
  });
  for (const s of st.sides) act(s).took = 0;
  for (let k = 0; k < 2; k++) {
    const s = order[k]!;
    if (st.result) break;
    const side = st.sides[s]!;
    const a = acts[s]!;
    if (side.mustSwap || !alive(act(side))) continue;
    perform(st, s, a, k === 0, ev);
    endCheck(st, ev);
  }
  if (!st.result) endOfTurn(st, order, ev);
  for (const s of st.sides) {
    s.choice = null;
    // the hand goes to the discard pile; once-per-battle moves that were played are gone
    s.discard.push(...s.hand);
    s.hand = [];
  }
  if (st.result) {
    st.phase = 'over';
    return ev;
  }
  st.turn++;
  if (st.sides.some((s) => s.mustSwap)) st.phase = 'replace';
  else startTurn(st, ev);
  return ev;
}

function startTurn(st: BattleState, ev: Ev[]): void {
  st.phase = 'choose';
  ev.push({ e: 'turn', n: st.turn });
  for (let s = 0; s < 2; s++) draw(st, s, ev);
}

function perform(st: BattleState, s: number, a: Action, first: boolean, ev: Ev[]): void {
  const side = st.sides[s]!;
  const u = act(side);
  switch (a.t) {
    case 'pass':
      break;
    case 'cards': {
      if (ctr(u, 'stun') > 0) {
        delete u.c.stun;
        ev.push({ e: 'stunned', s, v: snaps(st) });
        break;
      }
      // take the cards out of the hand first so indexes stay valid
      const cards = a.idx.map((i) => side.hand[i]).filter((c): c is Card => !!c);
      for (const c of cards) {
        if (st.result || side.mustSwap || !alive(act(side))) break;
        const before = side.active;
        const missed = playCard(st, s, c, first, a.swapTo, ev);
        const pos = side.hand.indexOf(c);
        if (pos >= 0) side.hand.splice(pos, 1);
        // a once-per-battle move that missed was not used up: it goes round again
        if (MOVES[c.m]!.exhaust && !missed) side.gone.push(c);
        else side.discard.push(c);
        if (side.active !== before) break;
        if (!alive(act(st.sides[1 - s]!))) break;
      }
      break;
    }
    case 'swap':
      doSwap(st, s, a.to, false, ev);
      break;
    case 'item': {
      ev.push({ e: 'item', s, item: a.item, idx: a.target });
      const b = side.team[a.target]!;
      if (a.revive && b.hp <= 0) changeHp(st, s, a.target, Math.max(1, Math.round((b.maxHp * a.revive) / 100)), 'revive', ev);
      else {
        if (a.heal) changeHp(st, s, a.target, a.heal, 'item', ev);
        if (a.cure && a.target === side.active) {
          delete b.c.poison;
          ev.push({ e: 'ctr', s, c: 'poison', d: 0, v: snaps(st) });
        }
      }
      break;
    }
    case 'catch': {
      const t = act(st.sides[1]!);
      const rate = t.rate ?? 100;
      let x = ((3 * t.maxHp - 2 * t.hp) * rate * a.mult) / (3 * t.maxHp);
      if (ctr(t, 'poison') > 0) x *= 1.25;
      if (ctr(t, 'expose') > 0 || debuffCount(t) > 0) x *= 1.15;
      const p = a.sure ? 1 : clamp(x / 255, 0.01, 1);
      // three wobbles, each passing with the cube root of the chance, so the animation tells the truth
      const each = Math.cbrt(p);
      let shakes = 0;
      while (shakes < 3 && roll(st) < each) shakes++;
      const ok = shakes === 3;
      ev.push({ e: 'catch', shakes, ok, item: a.item });
      if (ok) st.result = 'caught';
      break;
    }
    case 'run': {
      if (st.kind === 'pvp') {
        st.result = s === 0 ? 'lose' : 'win';
        ev.push({ e: 'run', ok: true });
        break;
      }
      side.runTries++;
      const mine = statNow(side, u, 'spe');
      const theirs = statNow(st.sides[1 - s]!, act(st.sides[1 - s]!), 'spe');
      const p = clamp(0.45 + (0.5 * (mine - theirs)) / Math.max(1, theirs) + 0.2 * side.runTries, 0.1, 1);
      const ok = roll(st) < p;
      ev.push({ e: 'run', ok });
      if (ok) st.result = 'ran';
      break;
    }
  }
}

function endCheck(st: BattleState, ev: Ev[]): void {
  if (st.result) {
    if (!ev.some((e) => e.e === 'end')) ev.push({ e: 'end', result: st.result });
    return;
  }
  const dead0 = aliveCount(st.sides[0]) === 0;
  const dead1 = aliveCount(st.sides[1]) === 0;
  if (dead0) st.result = 'lose';
  else if (dead1) st.result = 'win';
  if (st.result) ev.push({ e: 'end', result: st.result });
}

function endOfTurn(st: BattleState, order: number[], ev: Ev[]): void {
  for (const s of order) {
    const side = st.sides[s]!;
    const foe = st.sides[1 - s]!;
    const b = act(side);
    if (!alive(b)) continue;
    if (ctr(b, 'poison') > 0) {
      changeHp(st, s, side.active, -Math.round(poisonTick(b) * ((foe.res.venom ?? 0) >= 4 ? 1 + RES.venom4tick : 1)), 'poison', ev);
      if ((foe.res.venom ?? 0) < 4) addCtrQuiet(b, 'poison', -1);
    }
    if (alive(b) && ctr(b, 'regen') > 0) {
      healPct(st, s, side.active, REGEN_PCT, 'regen', ev);
      addCtrQuiet(b, 'regen', -1);
    }
    if (alive(b) && (side.res.nurturer ?? 0) >= 4 && b.hp < b.maxHp) healPct(st, s, side.active, RES.nurturer4, 'regen', ev);
    if (alive(b) && (side.res.mystic ?? 0) >= 4 && RES.mystic4turn > 0) addCtr(st, s, 'mana', RES.mystic4turn, ev);
    if (ctr(b, 'expose') > 0) addCtrQuiet(b, 'expose', -1);
    if (ctr(b, 'braced') > 0) addCtrQuiet(b, 'braced', -1);
    delete b.c.guard;
    delete b.c.endure;
    delete b.c.stun;
    b.timed = b.timed.filter((t) => --t.turns > 0);
    checkFaint(st, s, ev);
  }
  endCheck(st, ev);
}

/** a side whose Nixie fainted sends the next one out */
export function replace(st: BattleState, s: number, to: number): Ev[] {
  const ev: Ev[] = [];
  const side = st.sides[s]!;
  if (st.phase !== 'replace' || !side.mustSwap) return ev;
  if (!doSwap(st, s, to, true, ev)) return ev;
  if (!st.sides.some((x) => x.mustSwap)) startTurn(st, ev);
  return ev;
}

/** deep copy (the state is plain JSON) */
export function cloneState(st: BattleState): BattleState {
  return JSON.parse(JSON.stringify(st)) as BattleState;
}

/** play one action on a copy with the other side passing; used by the AI and by previews */
export function simulate(st: BattleState, s: number, a: Action): BattleState {
  const c = cloneState(st);
  c.calm = true;
  const ev: Ev[] = [];
  perform(c, s, a, true, ev);
  endCheck(c, ev);
  return c;
}
