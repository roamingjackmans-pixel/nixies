// Fun numbers for a whole save slot, shown in Info > Stats: battles, knockouts, the biggest hit, the favourite move
// and so on. They live in G.save.stats (a plain record of numbers, so the save shape does not change), counted from
// the battle events as they play (BattleRecorder) and in a few places outside battles (stat()). Never in FlashGames
// runs, which must not touch the save.
import { MOVES } from '../data/moves';
import type { Ev } from './battle';
import { G, stat } from './state';

/** keep the larger of the stat and v */
export function statMax(k: string, v: number): void {
  if (G.flash) return;
  if (v > (G.save.stats[k] ?? 0)) G.save.stats[k] = v;
}

/** add to a stat, outside FlashGames runs */
export function count(k: string, n = 1): void {
  if (G.flash || !n) return;
  stat(k, n);
}

/**
 * Info > Stats, in two columns: [label, key in G.save.stats]. 'steps' is the save's own step count. Labels are in the
 * small font; tests/unit/records.test.ts checks every label fits its column next to a seven-digit number.
 */
export const STAT_COLUMNS: [string, string][][] = [
  [
    ['BATTLES FOUGHT', 'battles'],
    ['BATTLES WON', 'wins'],
    ['FRIEND BATTLES', 'friendBattles'],
    ['NIXIES BEFRIENDED', 'caught'],
    ['SNACKS OFFERED', 'snacks'],
    ['TIMES YOU RAN', 'ran'],
    ['TEAM WIPEOUTS', 'wipeouts'],
    ['FOES KNOCKED OUT', 'kos'],
    ['TIMES FAINTED', 'fainted'],
    ['MOVES PLAYED', 'moves'],
    ['QUICK MOVES', 'quick'],
    ['SWAPS', 'swaps'],
    ['HITS DODGED', 'dodged'],
    ['ITEMS USED', 'itemsUsed'],
    ['TRADES', 'trades'],
  ],
  [
    ['BIGGEST HIT', 'bestHit'],
    ['BIGGEST MOVE', 'bestMove'],
    ['LONGEST COMBO', 'mostHits'],
    ['BIGGEST HIT TAKEN', 'worstHit'],
    ['DAMAGE DEALT', 'dmgDealt'],
    ['DAMAGE TAKEN', 'dmgTaken'],
    ['POISON DEALT', 'poisonDealt'],
    ['THORNS DEALT', 'thornsDealt'],
    ['HP HEALED', 'healed'],
    ['LEVELS GAINED', 'levelUps'],
    ['EVOLUTIONS', 'evolved'],
    ['CARE CLUB VISITS', 'careVisits'],
    ['COINS EARNED', 'coinsEarned'],
    ['COINS SPENT', 'coinsSpent'],
    ['STEPS WALKED', 'steps'],
  ],
];

/** a stat's value for the Stats tab */
export function statValue(key: string): number {
  return key === 'steps' ? G.save.steps : (G.save.stats[key] ?? 0);
}

/** 1234567 as "1,234,567" */
export function grouped(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** per move: "m:" plus the move id counts how often you played it */
export const MOVE_KEY = 'm:';

/** the move played most often in this save, and how often (null before the first battle) */
export function favouriteMove(): { id: string; n: number } | null {
  let best: { id: string; n: number } | null = null;
  for (const [k, n] of Object.entries(G.save.stats)) {
    if (!k.startsWith(MOVE_KEY) || !MOVES[k.slice(MOVE_KEY.length)]) continue;
    if (!best || n > best.n) best = { id: k.slice(MOVE_KEY.length), n };
  }
  return best;
}

/**
 * Watches one battle's events and counts them for the side the player plays (`me`): damage both ways, the biggest
 * single hit and the biggest move (all of its hits together), knockouts, swaps, dodges, healing, Poison and Thorns
 * damage, moves played (and which), Snacks offered, items, and running away.
 */
export class BattleRecorder {
  private hits = 0;
  private dealt = 0;
  private mine = false;

  constructor(private readonly me: number) {}

  event(e: Ev): void {
    if (G.flash) return;
    const me = this.me;
    switch (e.e) {
      case 'use':
        this.flush();
        this.mine = e.s === me;
        if (!this.mine) break;
        count('moves');
        count(MOVE_KEY + e.move);
        if (MOVES[e.move]?.quick) count('quick');
        break;
      case 'hit':
        if (e.s === me) {
          count('dmgTaken', e.dmg);
          statMax('worstHit', e.dmg);
        } else {
          count('dmgDealt', e.dmg);
          statMax('bestHit', e.dmg);
          if (this.mine) {
            this.hits++;
            this.dealt += e.dmg;
          }
        }
        break;
      case 'thorn':
        // the Nixie that was hurt by Thorns is side s
        if (e.s !== me) count('thornsDealt', e.dmg);
        break;
      case 'hp':
        if (e.s !== me && e.why === 'poison' && e.d < 0) count('poisonDealt', -e.d);
        if (e.s === me && e.d > 0 && e.why !== 'cost') count('healed', e.d);
        break;
      case 'faint':
        count(e.s === me ? 'fainted' : 'kos');
        break;
      case 'swap':
        if (e.s === me && !e.forced) count('swaps');
        break;
      case 'dodge':
        if (e.s === me) count('dodged');
        break;
      case 'catch':
        count('snacks');
        break;
      case 'run':
        if (e.ok) count('ran');
        break;
      case 'item':
        if (e.s === me) count('itemsUsed');
        break;
      case 'turn':
      case 'end':
        this.flush();
        break;
    }
  }

  /** a move of yours has finished: was it the biggest yet? */
  flush(): void {
    if (this.hits) {
      statMax('bestMove', this.dealt);
      statMax('mostHits', this.hits);
    }
    this.hits = 0;
    this.dealt = 0;
    this.mine = false;
  }
}
