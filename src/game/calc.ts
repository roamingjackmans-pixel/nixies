// Numbers for a Nixie you own: stats from base stats, individual values, effort and temperament; experience and
// levels; making a new one; evolving; and turning one into a battler for the battle engine.
import { TEMPERAMENTS } from '../data/items';
import { MOVES } from '../data/moves';
import { bst, movesAt, species } from '../data/species';
import type { Battler, BattleState, BattlerInit } from './battle';
import { Rng, hash } from './rng';
import type { Nixie, Sex, Species } from './types';

export const MAX_LEVEL = 100;
export const EV_MAX = 252;
export const EV_TOTAL = 510;
export const HP_BASE = 3.0;
export const HP_PER_LEVEL = 0.115;
export const DEF_SCALE = 0.7;

function tempMult(n: Nixie, i: number): number {
  const t = TEMPERAMENTS[n.temp] ?? TEMPERAMENTS[20]!;
  if (t.up === t.down) return 1;
  return i === t.up ? 1.1 : i === t.down ? 0.9 : 1;
}

/** stat index: 0 HP, 1 Atk, 2 Def, 3 SpA, 4 SpD, 5 Spe */
export function statOf(n: Nixie, i: number, sp: Species = species(n.sp)): number {
  const born = 2 * sp.base[i]! + (n.iv[i] ?? 0);
  const effort = Math.floor((n.ev[i] ?? 0) / 4);
  // everything grows in step with level, so a hit is worth the same share of a defense at level 5 and level 50
  const per = (n.lv + 4) / 100;
  // battles get longer as Nixies grow: a level 5 goes down in four or five hits, a level 50 takes real work
  if (i === 0) return Math.floor((born + effort) * per * (HP_BASE + HP_PER_LEVEL * Math.min(n.lv, 55))) + 6;
  // Defense and Sp. Def run lower than attacking stats: they are subtracted from every hit. The effort put into them
  // does not: it counts in full, as it does for every other stat (2026-12-04)
  const k = i === 2 || i === 4 ? DEF_SCALE : 1;
  return Math.max(1, Math.floor((born * k + effort) * per * tempMult(n, i)));
}

export function maxHp(n: Nixie): number {
  return statOf(n, 0);
}

export function allStats(n: Nixie): number[] {
  const sp = species(n.sp);
  return [0, 1, 2, 3, 4, 5].map((i) => statOf(n, i, sp));
}

export function nameOf(n: Nixie): string {
  return n.nick || species(n.sp).name;
}

/** total experience needed to be a level */
export function xpFor(lv: number): number {
  return lv <= 1 ? 0 : lv * lv * lv;
}

/**
 * Who on side `me` earns experience from a battle, and from which foes: everyone who was standing when a foe was
 * knocked out earns from that foe, however the battle ends (beat a tamer's first Nixie and lose to the second, and
 * the first still counts). A caught Nixie counts for everyone standing at the end. `out`: it had been out by then
 * (full experience; the rest get 60%). Keyed by team index, in team order.
 */
export function xpShares(st: BattleState, me: number): Map<number, { foe: Battler; out: boolean }[]> {
  const foe = st.sides[1 - me]!;
  const kos = (st.kos ?? []).filter((k) => k.s === 1 - me);
  if (st.result === 'caught' && me === 0) kos.push({ s: 1 - me, idx: foe.active, by: st.sides[me]!.team.flatMap((x, i) => (x.hp > 0 ? [{ i, out: x.seen }] : [])) });
  const out = new Map<number, { foe: Battler; out: boolean }[]>();
  for (const k of kos) for (const b of k.by) {
    if (!out.has(b.i)) out.set(b.i, []);
    out.get(b.i)!.push({ foe: foe.team[k.idx]!, out: b.out });
  }
  return new Map([...out].sort((a, b) => a[0] - b[0]));
}

/**
 * The foes beaten in a battle, for effort: every one of side `1 - me` that was knocked out, and a caught one. Effort is
 * not shared out like experience: every Nixie of the party that is not dead earns the full effort of each, whether it
 * was out, whether it was knocked out itself, and at the level cap too (scenes/progress.ts awardBattle).
 */
export function beatenFoes(st: BattleState, me: number): Battler[] {
  const foe = st.sides[1 - me]!;
  const idx = (st.kos ?? []).filter((k) => k.s === 1 - me).map((k) => k.idx);
  if (st.result === 'caught' && me === 0) idx.push(foe.active);
  return idx.map((i) => foe.team[i]!).filter(Boolean);
}

/** every Nixie of the party but the dead earns the full effort of every foe beaten (see beatenFoes) */
export function shareEffort(party: Nixie[], st: BattleState, me: number): void {
  const beaten = beatenFoes(st, me);
  for (const n of party) if (!n.dead) for (const f of beaten) addEffort(n, species(f.sp).yield);
}

/** set a foe's level as if it had been made at that level: its moves and health too (Cakewalk's lower foes) */
export function relevel(n: Nixie, lv: number): void {
  if (lv === n.lv) return;
  n.lv = n.metLv = lv;
  n.xp = xpFor(lv);
  n.moves = movesAt(species(n.sp), lv);
  n.hp = maxHp(n);
}

/** experience one Nixie earns for beating another */
export function xpGain(beaten: Species, beatenLv: number, myLv: number, trainer: boolean, wasOut: boolean): number {
  const base = Math.max(30, Math.round(bst(beaten) * 0.35 - 40)) * (beaten.legendary ? 1.5 : 1);
  const scale = Math.pow((2 * beatenLv + 10) / (beatenLv + myLv + 10), 2.5);
  return Math.floor(((base * beatenLv) / 7) * (trainer ? 1.4 : 1) * scale * (wasOut ? 1 : 0.6)) + 1;
}

let uidCounter = 0;
export function newUid(rng: Rng): string {
  uidCounter++;
  return `${Date.now().toString(36)}${uidCounter.toString(36)}${Math.floor(rng.next() * 46656).toString(36).padStart(3, '0')}`;
}

export interface MakeOpts {
  ot?: string;
  otId?: string;
  map?: string;
  /** chance of the rare sparkly colouring (default 1 in GLITTER_ODDS) */
  glitter?: number;
  /** fixed individual values (trainers) */
  iv?: number;
  ev?: number;
  temp?: number;
  moves?: string[];
  nick?: string;
  /** fixed sex (eggs roll their own); ignored for the Four Good Boys */
  sex?: Sex;
}

/**
 * The sex of a Nixie of this species with this uid: female as often as its family's ratio says. Worked out from the
 * uid rather than rolled, so making a Nixie uses the same random numbers it always did (battles and FlashGames days
 * stay as they were) and a Nixie from before sexes existed always gets the same answer.
 */
export function sexFor(sp: Species, uid: string): Sex | undefined {
  if (sp.female === null) return undefined;
  return new Rng(hash(`sex:${uid}`)).next() < sp.female ? 'f' : 'm';
}

/** one wild Nixie (or egg) in this many glitters: 800 since 2026-12-07 (it was 400) */
export const GLITTER_ODDS = 800;
/** the Glittery Bed (the Nanny's gift to a Champion, a key item) makes a glittering egg this many times likelier */
export const GLITTER_BED = 3;
/** the Glitter Bomb (Dr. Fennimore's, for all 253 befriended, 2026-12-09) makes glittering this many times likelier */
export const GLITTER_BOMB = 4;

export function makeNixie(spId: number, lv: number, rng: Rng, o: MakeOpts = {}): Nixie {
  const sp = species(spId);
  const iv = [0, 1, 2, 3, 4, 5].map(() => o.iv ?? rng.int(32));
  const ev = [0, 1, 2, 3, 4, 5].map(() => o.ev ?? 0);
  const n: Nixie = {
    uid: newUid(rng),
    sp: spId,
    lv,
    xp: xpFor(lv),
    iv,
    ev,
    temp: o.temp ?? rng.int(TEMPERAMENTS.length),
    moves: o.moves ? [...o.moves] : movesAt(sp, lv),
    hp: 0,
    bond: sp.legendary ? 0 : 70,
    ot: o.ot ?? '',
    otId: o.otId ?? '',
    metMap: o.map ?? '',
    metLv: lv,
  };
  if (o.nick) n.nick = o.nick;
  const sex = sp.female === null ? undefined : (o.sex ?? sexFor(sp, n.uid));
  if (sex) n.sex = sex;
  if (rng.next() < (o.glitter ?? 1 / GLITTER_ODDS)) n.glitter = true;
  n.hp = maxHp(n);
  return n;
}

export function toBattler(n: Nixie): BattlerInit {
  const sp = species(n.sp);
  const st = allStats(n);
  return {
    uid: n.uid, sp: n.sp, name: nameOf(n), lv: n.lv, style: sp.style,
    maxHp: st[0]!, hp: Math.min(n.hp, st[0]!), atk: st[1]!, def: st[2]!, spa: st[3]!, spd: st[4]!, spe: st[5]!,
    con: sp.con, moves: [...n.moves], rate: sp.rate, glitter: n.glitter, ...(n.sex ? { sex: n.sex } : {}),
  };
}

export interface LevelUp {
  lv: number;
  /** moves it could learn at this level (not already known) */
  moves: string[];
  /** stat gains at this level: HP, Atk, Def, SpA, SpD, Spe */
  gains: number[];
}

/** add experience; returns each level gained, in order. `cap`: no growing past it (the Level cap rule), and experience beyond it is lost */
export function gainXp(n: Nixie, amount: number, cap = MAX_LEVEL): LevelUp[] {
  const out: LevelUp[] = [];
  const top = Math.min(MAX_LEVEL, cap);
  if (n.lv >= top) return out;
  n.xp = Math.min(n.xp + Math.max(0, Math.floor(amount)), xpFor(top));
  const sp = species(n.sp);
  while (n.lv < top && n.xp >= xpFor(n.lv + 1)) {
    const before = allStats(n);
    const hpBefore = before[0]!;
    n.lv++;
    const after = allStats(n);
    // growing keeps the same amount of damage taken
    if (n.hp > 0) n.hp = Math.min(after[0]!, n.hp + (after[0]! - hpBefore));
    const moves = sp.learn.filter(([l, m]) => l === n.lv && !n.moves.includes(m)).map(([, m]) => m);
    out.push({ lv: n.lv, moves, gains: after.map((v, i) => v - before[i]!) });
  }
  if (n.lv >= MAX_LEVEL) n.xp = xpFor(MAX_LEVEL);
  return out;
}

/** add effort points from a beaten Nixie, respecting the caps */
export function addEffort(n: Nixie, yields: [number, number][]): void {
  for (const [stat, pts] of yields) {
    const total = n.ev.reduce((a, b) => a + b, 0);
    const room = Math.min(EV_MAX - (n.ev[stat] ?? 0), EV_TOTAL - total);
    if (room <= 0) continue;
    const hpBefore = maxHp(n);
    n.ev[stat] = (n.ev[stat] ?? 0) + Math.min(room, pts);
    if (stat === 0 && n.hp > 0) n.hp += maxHp(n) - hpBefore;
  }
}

export interface EvoContext {
  /** it is night, or the Nixie is underground */
  dark?: boolean;
  /** the sun is up and the Nixie is under it (9 am to 5 pm on the game's clock, not in a cave) */
  sunny?: boolean;
  /** it has just been traded */
  traded?: boolean;
  /** an item is being used on it */
  item?: string;
}

/** the species it should become right now, or null */
export function evolvesInto(n: Nixie, ctx: EvoContext = {}): number | null {
  const e = species(n.sp).evo;
  if (!e) return null;
  switch (e.how) {
    case 'level': return n.lv >= (e.lv ?? 999) && !ctx.item && !ctx.traded ? e.to : n.lv >= (e.lv ?? 999) ? e.to : null;
    case 'night': return n.lv >= (e.lv ?? 999) && !!ctx.dark ? e.to : null;
    case 'day': return n.lv >= (e.lv ?? 999) && !!ctx.sunny ? e.to : null;
    case 'bond': return n.bond >= 200 ? e.to : null;
    case 'item': return ctx.item === e.item ? e.to : null;
    case 'trade': return ctx.traded ? e.to : null;
    case 'tradeItem': return ctx.traded && ctx.item === e.item ? e.to : null;
    case 'move': return e.move && n.moves.includes(e.move) ? e.to : null;
  }
}

/** turn it into its next form; returns moves the new form could learn right away */
export function evolve(n: Nixie, to: number): string[] {
  const hpBefore = maxHp(n);
  n.sp = to;
  const after = maxHp(n);
  if (n.hp > 0) n.hp = Math.min(after, n.hp + (after - hpBefore));
  const sp = species(to);
  return sp.learn.filter(([l, m]) => l === n.lv && !n.moves.includes(m)).map(([, m]) => m);
}

export function addBond(n: Nixie, amount: number): void {
  n.bond = Math.max(0, Math.min(255, n.bond + amount));
}

export function heal(n: Nixie): void {
  // Nuzlocke: the dead stay dead (src/world/rules.ts)
  if (n.dead) return;
  n.hp = maxHp(n);
}

/** replace the move in a slot (0..4) with a new one */
export function teach(n: Nixie, slot: number, moveId: string): void {
  if (!MOVES[moveId] || n.moves.includes(moveId)) return;
  const old = n.moves[slot];
  n.moves[slot] = moveId;
  if (old) {
    n.seenMoves ??= [];
    if (!n.seenMoves.includes(old)) n.seenMoves.push(old);
  }
}

/** a rough 0..100 rating of how good its individual values are, for the judge at the Care Club */
export function ivRating(n: Nixie): number {
  return Math.round((n.iv.reduce((a, b) => a + b, 0) / (31 * 6)) * 100);
}
