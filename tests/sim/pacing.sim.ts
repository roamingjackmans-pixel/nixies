// npx vitest run --config vitest.sim.config.ts pacing : writes docs/balance/pacing.md
// A party that fights every tamer on the way, plus a set number of wild Nixies per area: what level is it when it
// reaches each Master Tamer, and how many battles has it fought? (How hard each of them then is: counters.sim.ts.)
import { mkdirSync, writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { species } from '../../src/data/species';
import { xpFor, xpGain } from '../../src/game/calc';
import { getMap } from '../../src/world/maps';
import { trainer } from '../../src/world/trainers';

/** wild Nixies beaten or befriended per area, on top of the tamers */
const WILD_PER_AREA = 9;

const JOURNEY: { maps: string[]; boss: string }[] = [
  { maps: ['route1', 'pebblebrook_hall'], boss: 'tamer1' },
  { maps: ['route2', 'mulchwood', 'mulchhollow_hall'], boss: 'tamer2' },
  { maps: ['route3', 'seacave1', 'seacave2', 'portbrine_hall'], boss: 'tamer3' },
  { maps: ['route4', 'grumblegulch_hall'], boss: 'tamer4' },
  { maps: ['route5', 'fogbottom_hall'], boss: 'tamer5' },
  { maps: ['route6', 'hq1', 'hq2', 'hq3', 'saltlick_hall'], boss: 'tamer6' },
  { maps: ['gloomtunnel', 'route7', 'mtregret1', 'cinderhaven_hall'], boss: 'tamer7' },
  { maps: ['route8', 'chillington_hall'], boss: 'tamer8' },
  { maps: ['route9', 'victoryroad1', 'victoryroad2'], boss: 'elite1' },
];

test('pacing', () => {
  let xp = xpFor(5);
  let lv = 5;
  let battles = 0;
  const lines: string[] = ['# Pacing', '', `A party of four that fights every tamer on the way and ${WILD_PER_AREA} wild Nixies per area.`, ''];
  lines.push('| Master Tamer | Their levels | Your level on arrival | Battles so far |', '| :- | -: | -: | -: |');
  const level = (): number => {
    while (lv < 100 && xp >= xpFor(lv + 1)) lv++;
    return lv;
  };
  for (const leg of JOURNEY) {
    for (const id of leg.maps) {
      const m = getMap(id);
      const tamers = m.npcs.filter((n) => n.trainer && !/^(tamer|elite|champion|rival)/.test(n.trainer)).map((n) => trainer(n.trainer!));
      const seen = new Set<string>();
      for (const t of tamers) {
        if (seen.has(t.id)) continue;
        seen.add(t.id);
        battles++;
        // a party member is out for about a third of a fight and on the bench (60%) for the rest
        for (const s of t.team) xp += xpGain(species(s.sp), s.lv, level(), true, true) * 0.73;
      }
      const wild = [...(m.wild ?? []), ...(m.waterWild ?? [])];
      if (wild.length) for (let i = 0; i < WILD_PER_AREA; i++) {
        const w = wild[i % wild.length]!;
        battles++;
        xp += xpGain(species(w.sp), Math.round((w.lo + w.hi) / 2), level(), false, true) * 0.73;
      }
    }
    const boss = trainer(leg.boss);
    lines.push(`| ${boss.name} (${leg.boss}) | ${boss.team.map((t) => t.lv).join(', ')} | ${level()} | ${battles} |`);
    battles++;
    for (const s of boss.team) xp += xpGain(species(s.sp), s.lv, level(), true, true) * 0.73;
  }
  lines.push('', `Level after the last leg: ${level()}. Battles fought: ${battles}.`, '', 'The arrival levels here are the ones `counters.sim.ts` uses to measure how hard each Master Tamer is (counters.md).');
  mkdirSync('docs/balance', { recursive: true });
  writeFileSync('docs/balance/pacing.md', `${lines.join('\n')}\n`);
});
