// BOSS=champion A=mystic LV=66 npx vitest run --config vitest.sim.config.ts bosstrace : one battle against a boss, turn by turn
import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { SPECIES } from '../../src/data/species';
import { chooseAction, chooseReplacement } from '../../src/game/ai';
import { act, createBattle, replace, resolveTurn, type BattlerInit } from '../../src/game/battle';
import { makeNixie, toBattler } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import type { StyleId } from '../../src/game/types';
import { availableAt, formAt, slotMoves, trainer } from '../../src/world/trainers';

const LV = Number(process.env.LV ?? 66);
const SHIFT = Number(process.env.SHIFT ?? 0);
function team(style: StyleId, rng: Rng): BattlerInit[] {
  const pool = SPECIES.filter((s) => s.style === style && s.stage === 1 && !s.legendary && availableAt(s, LV)).map((s) => formAt(s, LV));
  return rng.shuffle([...pool]).slice(0, 4).map((s) => toBattler(makeNixie(s.id, LV, rng, { iv: 15, ev: 80 })));
}
test('bosstrace', () => {
  const rng = new Rng(Number(process.env.SEED ?? 7));
  const boss = trainer(process.env.BOSS ?? 'champion');
  const a = team((process.env.A ?? 'mystic') as StyleId, rng);
  const b = boss.team.map((x) => toBattler(makeNixie(x.sp, x.lv + SHIFT, rng, { iv: boss.iv, ev: Math.min(126, Math.round(boss.ev / 2)), moves: slotMoves(x) })));
  const out: string[] = [];
  for (const [n, t] of [['A', a], ['B', b]] as const) for (const x of t) out.push(`${n} ${x.name} L${x.lv} hp${x.maxHp} atk${x.atk} def${x.def} spa${x.spa} spd${x.spd} spe${x.spe} con${x.con} :: ${x.moves.join(',')}`);
  const { state } = createBattle('trainer', rng.int(1e9), { name: 'A', team: a, ai: 'ace' }, { name: 'B', team: b, ai: boss.ai });
  let guard = 0;
  while (state.phase !== 'over' && state.turn <= 80 && guard++ < 400) {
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
      desc.push(`${me.name} ${me.hp}/${me.maxHp} ${JSON.stringify(me.c)} ${JSON.stringify(me.stage).replace(/"/g, '')} -> ${c.t === 'cards' ? c.idx.map((i) => side.hand[i]!.m).join('+') : c.t}`);
    }
    out.push(`T${state.turn}  ${desc.join('   ||   ')}`);
    resolveTurn(state);
  }
  out.push(`result ${state.result} turns ${state.turn}`);
  writeFileSync('docs/balance/trace.txt', out.join('\n'));
});
