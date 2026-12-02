// npx vitest run --config vitest.sim.config.ts counters : how a team of four of each style does against every
// Master Tamer at the level you reach them (docs/balance/counters.md). Checks that the "what beats it" advice in
// the Playstyles guide holds against the real bosses, and that every boss has a few good answers.
import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { SPECIES } from '../../src/data/species';
import { STYLES, STYLE_IDS } from '../../src/data/styles';
import { autoBattle } from '../../src/game/autoplay';
import type { BattlerInit } from '../../src/game/battle';
import { makeNixie, toBattler } from '../../src/game/calc';
import { Rng } from '../../src/game/rng';
import type { StyleId } from '../../src/game/types';
import { G } from '../../src/game/state';
import { availableAt, formAt, slotMoves, trainer } from '../../src/world/trainers';

const GAMES = Number(process.env.GAMES ?? 20);
/** SHIFT=-3 ONLY=elite tries a boss a few levels lower without editing it */
const SHIFT = Number(process.env.SHIFT ?? 0);
const ONLY = process.env.ONLY ?? '';
/** the level a thorough player arrives at (docs/balance/pacing.md) */
const BOSSES: [string, number][] = [['tamer1', 9], ['tamer2', 19], ['tamer3', 27], ['tamer4', 31], ['tamer5', 37], ['tamer6', 44], ['tamer7', 53], ['tamer8', 56], ['elite1', 64], ['elite2', 64], ['elite3', 65], ['elite4', 65], ['champion', 66]];

function team(style: StyleId, lv: number, rng: Rng): BattlerInit[] {
  const pool = SPECIES.filter((s) => s.style === style && s.stage === 1 && !s.legendary && availableAt(s, lv)).map((s) => formAt(s, lv));
  return rng.shuffle([...pool]).slice(0, 4).map((s) => toBattler(makeNixie(s.id, lv, rng, { iv: 15, ev: Math.min(80, lv * 2) })));
}

/** two Nixies each of two styles picked at random: the "mix two playstyles" team */
function pairTeam(lv: number, rng: Rng): BattlerInit[] {
  const [a, b] = rng.shuffle([...STYLE_IDS]);
  return [...team(a!, lv, rng).slice(0, 2), ...team(b!, lv, rng).slice(0, 2)];
}
/** four Nixies of four different styles: no Resonance at all */
function looseTeam(lv: number, rng: Rng): BattlerInit[] {
  return rng.shuffle([...STYLE_IDS]).slice(0, 4).map((s) => team(s, lv, rng)[0]!);
}

test('counters', () => {
  // HARD=1: the same fights with the Hardcore rule on (src/world/trainers.ts harden), into their own report
  if (process.env.HARD) G.save.rules = { ...G.save.rules, hard: true };
  const rng = new Rng(99);
  const lines = ['# Each style against each Master Tamer', '', `Win rate of four Nixies of one style, at the level you arrive, ${GAMES} battles each.`, '', `| Boss | ${STYLE_IDS.map((s) => STYLES[s].name.slice(0, 5)).join(' | ')} | Two pairs | Four different |`, `| :- | ${STYLE_IDS.map(() => '-:').join(' | ')} | -: | -: |`];
  for (const [id, lv] of BOSSES) {
    if (ONLY && !ONLY.split(',').some((p) => id.startsWith(p))) continue;
    const boss = trainer(id);
    const row: string[] = [];
    for (const s of STYLE_IDS) {
      let w = 0;
      for (let g = 0; g < GAMES; g++) {
        const foe = boss.team.map((x) => toBattler(makeNixie(x.sp, x.lv + SHIFT, rng, { iv: boss.iv, ev: Math.min(126, Math.round(boss.ev / 2)), moves: slotMoves(x) })));
        if (autoBattle(team(s, lv, rng), foe, rng.int(1e9), 'ace', 120, boss.ai).winner === 0) w++;
      }
      row.push(String(Math.round((w / GAMES) * 100)));
    }
    for (const make of [pairTeam, looseTeam]) {
      let w = 0;
      for (let g = 0; g < GAMES * 3; g++) {
        const foe = boss.team.map((x) => toBattler(makeNixie(x.sp, x.lv + SHIFT, rng, { iv: boss.iv, ev: Math.min(126, Math.round(boss.ev / 2)), moves: slotMoves(x) })));
        if (autoBattle(make(lv, rng), foe, rng.int(1e9), 'ace', 120, boss.ai).winner === 0) w++;
      }
      row.push(String(Math.round((w / (GAMES * 3)) * 100)));
    }
    lines.push(`| ${boss.name} (${id}, L${lv}) | ${row.join(' | ')} |`);
  }
  writeFileSync(process.env.HARD ? 'docs/balance/counters-hardcore.md' : 'docs/balance/counters.md', `${lines.join('\n')}\n`);
});
