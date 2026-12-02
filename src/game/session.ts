// A battle as the screen sees it: "here is my action, give me what happened". Solo battles answer with the AI's
// move at once; friend battles (net/pvp.ts) answer when the other player has chosen.
import { chooseAction, chooseReplacement } from './ai';
import { createBattle, legal, replace, resolveTurn, type Action, type BattleKind, type BattleState, type Ev, type SideInit } from './battle';

export interface Session {
  /** which side this screen plays */
  me: number;
  state: BattleState;
  /** events from setting the battle up (first draw, entry effects) */
  opening: Ev[];
  /** what the other side has announced it will do this turn, if it tells (only in FlashGames runs; see soloSession) */
  intent(): Action | null;
  /** play my action; resolves with the turn's events once the other side has chosen too */
  submit(a: Action): Promise<Ev[]>;
  /** send out a replacement after a knockout; resolves once every side that had to has done so */
  replace(to: number | null): Promise<Ev[]>;
  /** friend battles: the other player left */
  onGone?: (fn: () => void) => void;
  close?(): void;
}

/**
 * A battle against the computer. It picks its move before you pick yours (it never sees your choice), and keeps it to
 * itself: `tell` shows it on the screen ("NEXT ▶"), which only FlashGames runs do (their No Peeking modifier turns it
 * off again). The owner's call for the game itself: nobody shows their next move.
 */
export function soloSession(kind: BattleKind, seed: number, mine: SideInit, foe: SideInit, tell = false): Session {
  const { state, events } = createBattle(kind, seed, mine, foe);
  let planned: Action | null = null;
  const plan = (): void => {
    planned = state.phase === 'choose' ? chooseAction(state, 1) : null;
  };
  plan();
  return {
    me: 0,
    state,
    opening: events,
    intent: () => (tell ? planned : null),
    submit(a) {
      if (!legal(state, 0, a)) return Promise.resolve([]);
      state.sides[0].choice = a;
      state.sides[1].choice = planned ?? chooseAction(state, 1);
      const ev = resolveTurn(state);
      plan();
      return Promise.resolve(ev);
    },
    replace(to) {
      const ev: Ev[] = [];
      // the computer sends its next one out first, so you can see what you are answering
      if (state.sides[1].mustSwap) ev.push(...replace(state, 1, chooseReplacement(state, 1)));
      if (to !== null && state.sides[0].mustSwap) ev.push(...replace(state, 0, to));
      plan();
      return Promise.resolve(ev);
    },
  };
}
