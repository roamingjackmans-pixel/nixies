import { test } from 'vitest';
import fs from 'node:fs';
import { G, newSave } from '../../src/game/state';
import { allMapIds, getMap } from '../../src/world/maps';
import { trainer } from '../../src/world/trainers';
test('levels', () => {
  G.save = newSave('X');
  const rows: string[] = [];
  for (const id of allMapIds()) {
    const m = getMap(id);
    const w = [...(m.wild ?? []), ...(m.waterWild ?? [])];
    const tr = m.npcs.filter((n) => n.trainer).map((n) => { const t = trainer(n.trainer!); return `${n.trainer}:${t.team.map((s) => s.lv).join('/')}`; });
    if (!w.length && !tr.length) continue;
    const lo = w.length ? Math.min(...w.map((s) => s.lo)) : '-';
    const hi = w.length ? Math.max(...w.map((s) => s.hi)) : '-';
    rows.push(`${id}\tz${m.zone}\twild ${lo}-${hi}\t${tr.join(' ')}`);
  }
  fs.writeFileSync('zz_lv.txt', rows.join('\n'));
});
