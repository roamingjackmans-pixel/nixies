// What each family of Nixies learns (2026-12-06, the owner: "they should overlap almost 0%"). There used to be four
// kits a playstyle that whole families shared; now every family gets a learnset of its own, picked from its style's
// moves so that no two families of a style learn the same move within a few levels of each other. A family with
// strong stats gets the plainer version of a move; a weak one the stronger version. A move learned later is never
// weaker than the attack it follows. Deterministic: the same family always learns the same moves.
import type { Move, StyleId } from '../game/types';
import type { LineDef } from './linedef';
import { MOVE_LIST, MOVES } from './moves';

/** how close two families' learning of one move may come before it counts against them */
export const CLOSE = 6;

/** basic moves anybody learns: every family starts with a few of them beside one of its style's own */
const ANY_ATK: Record<'phys' | 'spec', string[]> = { phys: ['bonk', 'patpat', 'scamper', 'glint'], spec: ['glint', 'patpat', 'bonk', 'scamper'] };
const ANY_UTIL = ['brace', 'catnap', 'stinkeye', 'peptalk', 'squint', 'sandkick', 'zeroin'];

/** `n` of a list, picked by a family's own hash (always the same ones for the same family), keeping the first */
function some(list: string[], n: number, key: string): string[] {
  const rest = list.slice(1).sort((a, b) => h(`${key}${a}`) - h(`${key}${b}`));
  return [list[0]!, ...rest].slice(0, n);
}

export interface Learnset {
  start: string[];
  learn: [number, string][];
}

/** the tier a level is learned at: 1 early, 4 late */
function tierAt(lv: number): number {
  return lv < 12 ? 1 : lv < 26 ? 2 : lv < 41 ? 3 : 4;
}

/** a move's worth for its tier: the damage it does in all (times how often it lands) */
const worth = (m: Move): number => (m.pow ?? 0) * (m.hits ?? 1) * ((m.sure ? 100 : m.acc ?? 100) / 100);

/** a small fixed hash, for tie-breaks that do not depend on the order things are listed in */
function h(s: string): number {
  let x = 2166136261;
  for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
  return (x >>> 0) / 4294967296;
}

export interface BuildReport {
  /** placements where every candidate was already used close by in another family of the style */
  short: Record<string, number>;
}

/**
 * Learnsets for every family (by line index). `sigs` are the moves that belong to one family only (signature moves),
 * which are never handed out here.
 */
export function buildLearnsets(lines: LineDef[], sigs: Set<string>, report?: BuildReport): Learnset[] {
  const out: Learnset[] = lines.map(() => ({ start: [], learn: [] }));
  const styles = [...new Set(lines.map((l) => l.style))] as StyleId[];
  for (const style of styles) {
    const fams = lines.map((l, li) => ({ l, li })).filter((f) => f.l.style === style);
    const pool = MOVE_LIST.filter((m) => m.style === style && !sigs.has(m.id));
    // how strong a family is within its style (0 the weakest): the strong get the plainer moves
    const totals = fams.map((f) => f.l.stats.reduce((a, b) => a + b, 0));
    const lo = Math.min(...totals);
    const hi = Math.max(...totals);
    // each move's grade within its tier and kind (0 the weakest of them, 1 the strongest)
    const grade = new Map<string, number>();
    for (const m of pool) {
      if (m.cat === 'util') {
        grade.set(m.id, 0.5);
        continue;
      }
      const peers = pool.filter((p) => p.cat !== 'util' && p.tier === m.tier && (p.stat ?? '') === (m.stat ?? ''));
      const below = peers.filter((p) => worth(p) < worth(m)).length;
      grade.set(m.id, peers.length > 1 ? below / (peers.length - 1) : 0.5);
    }
    /** where each move is learned in this style so far: [family, level] */
    const used = new Map<string, [number, number][]>();
    /** how many moves two families share so far: repeats are spread around, not piled on one pair */
    const pair = new Map<string, number>();
    const pairKey = (a: number, b: number): string => (a < b ? `${a},${b}` : `${b},${a}`);
    /** and how many of those they learn close together: never more than two for any pair */
    const near = new Map<string, number>();
    const take = (m: string, li: number, lv: number): void => {
      for (const [lj, at] of used.get(m) ?? []) {
        pair.set(pairKey(li, lj), (pair.get(pairKey(li, lj)) ?? 0) + 1);
        if (Math.abs(at - lv) < CLOSE) near.set(pairKey(li, lj), (near.get(pairKey(li, lj)) ?? 0) + 1);
      }
      if (!used.has(m)) used.set(m, []);
      used.get(m)!.push([li, lv]);
    };
    // families take turns, so no one family gets every first pick
    fams.forEach(({ l, li }, k) => {
      const strong = hi > lo ? (totals[k]! - lo) / (hi - lo) : 0.5;
      const phys = l.stats[1]! >= l.stats[3]!;
      const set = out[li]!;
      const mine = new Set<string>();
      let lastAtk = 0;
      const pick = (cat: 'atk' | 'util', lv: number): string | null => {
        const tier = tierAt(lv);
        let best: string | null = null;
        let bestV = Infinity;
        for (const m of pool) {
          if (mine.has(m.id) || (cat === 'util') !== (m.cat === 'util')) continue;
          const dt = Math.abs(m.tier - tier);
          if (dt > 1) continue;
          let v = dt * 6;
          // another family of the style learns it close by
          const closeBy = (used.get(m.id) ?? []).filter(([, at]) => Math.abs(at - lv) < CLOSE);
          v += closeBy.length * 100;
          // a third close match for any pair is as good as never
          for (const [lj] of closeBy) if ((near.get(pairKey(li, lj)) ?? 0) >= 2) v += 1000;
          v += (used.get(m.id)?.length ?? 0) * 4;
          // and with a family it already shares a lot with, more so
          for (const [lj] of used.get(m.id) ?? []) v += (pair.get(pairKey(li, lj)) ?? 0) * 5;
          if (m.cat !== 'util') {
            // the weak get the stronger versions
            v += Math.abs(grade.get(m.id)! - (1 - strong)) * 12;
            // a Nixie stronger in Attack than Sp. Atk leans to physical moves (moves that run on another stat are fine)
            if (!m.stat) v += (m.cat === 'phys') === phys ? 0 : 8;
            // never weaker than the attack before it
            if (worth(m) < lastAtk * 0.95) v += 40;
          }
          v += h(`${l.forms[0]!.name}:${m.id}`) * 2;
          if (v < bestV) {
            bestV = v;
            best = m.id;
          }
        }
        if (best && bestV >= 100 && report) {
          const key = `${style} ${cat} t${tier}`;
          report.short[key] = (report.short[key] ?? 0) + 1;
        }
        if (best) {
          mine.add(best);
          take(best, li, lv);
          if (cat === 'atk') lastAtk = Math.max(lastAtk, worth(MOVES[best]!));
        }
        return best;
      };
      // the start: one of the style's own and basics anybody knows, three attacks and two utility moves in all
      const name = l.forms[0]!.name;
      const firstAtk = k % 2 === 0;
      const own = pick(firstAtk ? 'atk' : 'util', 1);
      const utils = [...ANY_UTIL].sort((a, b) => h(`u${name}${a}`) - h(`u${name}${b}`));
      const atks = some(ANY_ATK[phys ? 'phys' : 'spec'], firstAtk ? 2 : 3, `a${name}`);
      set.start = firstAtk ? [atks[0]!, own!, atks[1]!, utils[0]!, utils[1]!] : [atks[0]!, atks[1]!, own!, atks[2]!, utils[0]!];
      // then ten more, a few levels apart, each family on its own steps
      const steps = [4, 5, 5, 6, 6, 6, 7, 7, 8, 8];
      const rot = Math.floor(h(`s${l.forms[0]!.name}`) * steps.length);
      const order = [...steps.slice(rot), ...steps.slice(0, rot)];
      // attacks and utility moves by turns, the first being the kind the start did not give
      const roles: ('atk' | 'util')[] = firstAtk ? ['util', 'atk', 'atk', 'util', 'atk', 'util', 'atk', 'atk', 'util', 'atk'] : ['atk', 'atk', 'util', 'atk', 'util', 'atk', 'atk', 'util', 'atk', 'atk'];
      // the first of its style's moves come quickly, to stand in for the basics
      order.unshift(2 + Math.floor(h(`f${name}`) * 3));
      order.splice(1, 1, 3 + Math.floor(h(`g${name}`) * 3));
      let lv = 1;
      for (let i = 0; i < roles.length; i++) {
        lv += order[i]!;
        if (lv > 62) break;
        const m = pick(roles[i]!, lv);
        if (m) set.learn.push([lv, m]);
      }
    });
  }
  return out;
}
