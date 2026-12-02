// A=venom B=slugger LV=12 npx vitest run --config vitest.sim.config.ts trace : one battle, turn by turn (tuning aid)
import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { MOVES } from '../../src/data/moves';
import { SPECIES } from '../../src/data/species';
import { chooseAction, chooseReplacement } from '../../src/game/ai';
import { act, createBattle, replace, resolveTurn, type BattlerInit } from '../../src/game/battle';
import { makeNixie, toBattler } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import type { StyleId } from '../../src/game/types';
import { availableAt, formAt } from '../../src/world/trainers';

const LV = Number(process.env.LV ?? 12);
function team(style: StyleId, rng: Rng): BattlerInit[] {
  const pool = SPECIES.filter((s) => s.style === style && s.stage === 1 && !s.legendary && availableAt(s, LV)).map((s) => formAt(s, LV));
  return rng.shuffle([...pool]).slice(0, 4).map((s) => toBattler(makeNixie(s.id, LV, rng, { iv: 15 })));
}
test('trace', () => {
  const rng = new Rng(Number(process.env.SEED ?? 7));
  const a = team((process.env.A ?? 'venom') as StyleId, rng);
  const b = team((process.env.B ?? 'slugger') as StyleId, rng);
  const out: string[] = [];
  for (const [n, t] of [['A', a], ['B', b]] as const) for (const x of t) out.push(`${n} ${x.name} hp${x.maxHp} atk${x.atk} def${x.def} spa${x.spa} spd${x.spd} spe${x.spe} con${x.con} :: ${x.moves.join(',')}`);
  const { state } = createBattle('trainer', rng.int(1e9), { name: 'A', team: a, ai: 'ace' }, { name: 'B', team: b, ai: 'ace' });
  let guard = 0;
  while (state.phase !== 'over' && state.turn <= 60 && guard++ < 400) {
    if (state.phase === 'replace') {
      for (let s = 0; s < 2; s++) if (state.sides[s]!.mustSwap) replace(state, s, chooseReplacement(state, s));
      continue;
    }
    const desc: string[] = [];
    for (let s = 0; s < 2; s++) {
      const side = state.sides[s]!;
      const c = chooseAction(state, s);
      side.choice = c;
      const me = act(side);
      desc.push(`${me.name} ${me.hp}/${me.maxHp} ${JSON.stringify(me.c)} st${JSON.stringify(me.stage)} [${side.hand.map((h) => h.m).join(' ')}] -> ${c.t === 'cards' ? c.idx.map((i) => side.hand[i]!.m).join('+') : c.t}`);
    }
    out.push(`T${state.turn}  ${desc.join('   ||   ')}`);
    resolveTurn(state);
  }
  out.push(`result ${state.result} turns ${state.turn}`);
  void MOVES;
  writeFileSync('docs/balance/trace.txt', out.join('\n'));
});
