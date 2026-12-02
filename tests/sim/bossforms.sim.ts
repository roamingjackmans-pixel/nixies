// lists every boss team with each member's form and the level its line would normally have that form (tuning aid)
import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { SPECIES, species } from '../../src/data/species';
import { bossTeams, slotMoves } from '../../src/world/trainers';

test('bossforms', () => {
  const out: string[] = [];
  for (const t of bossTeams()) {
    out.push(`${t.id} ${t.name} ai=${t.ai} iv=${t.iv} ev=${t.ev}`);
    for (const s of t.team) {
      const sp = species(s.sp);
      const prev = SPECIES.find((x) => x.evo?.to === sp.id);
      out.push(`   L${s.lv} ${sp.name.padEnd(14)} ${sp.style.padEnd(9)} form ${sp.stage}/${sp.stages}${prev ? ` (grows from ${prev.name} at ${prev.evo!.how === 'level' ? prev.evo!.lv : prev.evo!.how})` : ''}${sp.evo ? ` -> next at ${sp.evo.how === 'level' ? sp.evo.lv : sp.evo.how}` : ''}  ${slotMoves(s).join(',')}`);
    }
  }
  writeFileSync('docs/balance/bossforms.txt', out.join('\n'));
});
