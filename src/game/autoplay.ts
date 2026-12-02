// Plays a whole battle with the computer on both sides. Used by the tests and the balance report.
import { chooseAction, chooseReplacement } from './ai';
import { createBattle, replace, resolveTurn, type AiLevel, type BattleState, type BattlerInit } from './battle';

export interface AutoResult {
  /** 0 or 1, or -1 when nobody won in time */
  winner: number;
  turns: number;
  state: BattleState;
}

export function autoBattle(a: BattlerInit[], b: BattlerInit[], seed: number, level: AiLevel = 'ace', maxTurns = 120, levelB: AiLevel = level): AutoResult {
  const { state } = createBattle('trainer', seed, { name: 'A', team: a, ai: level }, { name: 'B', team: b, ai: levelB });
  let guard = 0;
  while (state.phase !== 'over' && state.turn <= maxTurns && guard++ < maxTurns * 4) {
    if (state.phase === 'replace') {
      for (let s = 0; s < 2; s++) if (state.sides[s]!.mustSwap) replace(state, s, chooseReplacement(state, s));
      continue;
    }
    state.sides[0].choice = chooseAction(state, 0);
    state.sides[1].choice = chooseAction(state, 1);
    resolveTurn(state);
  }
  const winner = state.result === 'win' ? 0 : state.result === 'lose' ? 1 : -1;
  return { winner, turns: state.turn, state };
}
