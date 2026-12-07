// npx vitest run --config vitest.sim.config.ts accuracy  -> docs/balance/accuracy.md
// Every move that can miss, played 20 times in a real battle (the game's own dice), and for each accuracy 10,000
// runs of 20 plays: how close 20 plays come to the chance the move says. TRIES=.. for more or fewer runs.
import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { MOVE_LIST } from '../../src/data/moves';
import { SPECIES } from '../../src/data/species';
import { STYLES } from '../../src/data/styles';
import { createBattle, resolveTurn, type BattleState } from '../../src/game/battle';
import { makeNixie, toBattler } from '../../src/game/calc';
import { Rng, hash, rngStep } from '../../src/game/rng';

const USES = 20;
const TRIES = Number(process.env.TRIES ?? 10_000);
const BIG = 1_000_000;

test('accuracy', () => {
  const moves = MOVE_LIST.filter((m) => !m.sure && (m.acc ?? 100) < 100).sort((a, b) => (a.acc ?? 100) - (b.acc ?? 100) || a.name.localeCompare(b.name));
  const sp = SPECIES.find((s) => !s.evo && !s.legendary)!;
  const out: string[] = ['# Twenty plays of every move that can miss', ''];

  // ---- how far 20 plays stray, for each accuracy (the game's own random numbers)
  const levels = [...new Set(moves.map((m) => m.acc!))].sort((a, b) => a - b);
  out.push(`## How close 20 plays come, by accuracy (${TRIES.toLocaleString('en')} runs of 20 plays each)`, '');
  out.push('Landing exactly on the stated chance in 20 plays is rare: one hit more or less is 5 points. "Within 10 points" is two hits either way.', '');
  out.push('| Accuracy | Expected hits | Average | 8 runs in 10 land between | Exactly right | Within 5 points | Within 10 points | 15+ points off | Worst run |', '|---|---|---|---|---|---|---|---|---|');
  let seed = hash('accuracy') | 0;
  for (const acc of levels) {
    const counts: number[] = [];
    for (let t = 0; t < TRIES; t++) {
      let hits = 0;
      for (let u = 0; u < USES; u++) {
        const [v, n] = rngStep(seed);
        seed = n;
        if (v * 100 < acc) hits++;
      }
      counts.push(hits);
    }
    counts.sort((a, b) => a - b);
    const want = (acc * USES) / 100;
    const off = (h: number): number => Math.abs((h / USES) * 100 - acc);
    const share = (f: (h: number) => boolean): string => `${Math.round((counts.filter(f).length / TRIES) * 100)}%`;
    const avg = counts.reduce((a, b) => a + b, 0) / TRIES;
    const lo = counts[Math.floor(TRIES * 0.1)]!;
    const hi = counts[Math.floor(TRIES * 0.9)]!;
    const worst = Math.abs(counts[0]! - want) > Math.abs(counts[TRIES - 1]! - want) ? counts[0]! : counts[TRIES - 1]!;
    out.push(`| ${acc}% | ${want} | ${((avg / USES) * 100).toFixed(1)}% | ${lo} to ${hi} hits (${Math.round((lo / USES) * 100)}% to ${Math.round((hi / USES) * 100)}%) | ${share((h) => off(h) < 0.01)} | ${share((h) => off(h) <= 5.01)} | ${share((h) => off(h) <= 10.01)} | ${share((h) => off(h) >= 14.99)} | ${worst} hits (${(worst / USES) * 100}%) |`);
  }
  out.push('');

  // ---- each move, 20 plays in a battle
  out.push('## Each move, 20 plays in a battle', '');
  out.push('One battle per move (its own seed), the move played 20 times against a Nixie that only passes. A move that lowers its own accuracy as it goes is marked: its later plays face a lower chance than it says.', '');
  out.push('| Move | Style | Says | Landed | Hit rate | Off by |', '|---|---|---|---|---|---|');
  let within10 = 0;
  for (const m of moves) {
    const me = toBattler(makeNixie(sp.id, 50, new Rng(7), { iv: 15, glitter: 0 }));
    const foe = toBattler(makeNixie(sp.id, 50, new Rng(7), { iv: 15, glitter: 0 }));
    me.maxHp = me.hp = BIG;
    foe.maxHp = foe.hp = BIG;
    const { state } = createBattle('trainer', hash(m.id), { name: 'A', team: [me], ai: 'ace' }, { name: 'B', team: [foe], ai: 'ace' });
    const st: BattleState = state;
    let missed = 0;
    let selfAcc = false;
    for (let u = 0; u < USES; u++) {
      if (st.phase !== 'choose') break;
      // the move's chance as it stands (only its own accuracy stage can change it)
      st.sides[0].hand = [{ m: m.id, o: 0 }];
      st.sides[0].choice = { t: 'cards', idx: [0] };
      st.sides[1].choice = { t: 'pass' };
      for (const e of resolveTurn(st)) {
        if (e.e === 'miss' && e.s === 0) missed++;
        if (e.e === 'acc' && e.s === 0) selfAcc = true;
      }
    }
    const landed = USES - missed;
    const rate = Math.round((landed / USES) * 100);
    const off = rate - m.acc!;
    if (Math.abs(off) <= 10) within10++;
    out.push(`| ${m.name}${selfAcc ? ' (lowers its own accuracy)' : ''} | ${m.style === 'any' ? 'Any' : STYLES[m.style].name} | ${m.acc}% | ${landed}/20 | ${rate}% | ${off > 0 ? '+' : ''}${off} |`);
  }
  out.splice(2, 0, `${moves.length} moves can miss. In their 20 plays each, ${within10} (${Math.round((within10 / moves.length) * 100)}%) landed within 10 points of what they say.`, '');
  writeFileSync('docs/balance/accuracy.md', `${out.join('\n')}\n`);
});
