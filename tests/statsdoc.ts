// docs/stats.md: the base stats of every Nixie, written from the game's own data (src/data/species.ts), so it is
// whatever the game really uses after the per-form and per-playstyle scaling. `npm run stats` writes it, and
// tests/unit/statsdoc.test.ts fails when it no longer matches the data.
import { SPECIES } from '../src/data/species';
import { STYLES } from '../src/data/styles';
import type { Species } from '../src/game/types';

const HEAD = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'];
const LONG = ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed'];
const total = (s: Species): number => s.base.reduce((a, b) => a + b, 0);
const style = (s: Species): string => STYLES[s.style].name;
const form = (s: Species): string => (s.stages === 1 ? 'single' : `${s.stage} of ${s.stages}`);

export const STATS_DOC = 'docs/stats.md';

export function statsDoc(): string {
  const out: string[] = [];
  out.push('# Nixie base stats');
  out.push('');
  out.push(
    'Every Nixie\'s base stats as the game uses them. Written by `npm run stats` from the game\'s data; do not edit by hand ' +
      '(the unit tests fail when this file is out of date). Con is Constitution: how many hits of one attack get full defense.',
  );
  out.push('');
  out.push('## All Nixies');
  out.push('');
  out.push(`| # | Nixie | Playstyle | Form | ${HEAD.join(' | ')} | Total | Con |`);
  out.push(`| -: | :- | :- | :- | ${HEAD.map(() => '-:').join(' | ')} | -: | -: |`);
  for (const s of SPECIES) {
    const name = s.legendary ? `${s.name} (legendary)` : s.name;
    out.push(`| ${s.id} | ${name} | ${style(s)} | ${form(s)} | ${s.base.join(' | ')} | **${total(s)}** | ${s.con} |`);
  }

  out.push('');
  out.push('## Highest in each stat');
  out.push('');
  out.push('Ties share a place, so a list can run past ten.');
  const top = (pick: (s: Species) => number, label: string): void => {
    const sorted = [...SPECIES].sort((a, b) => pick(b) - pick(a) || a.id - b.id);
    const cut = pick(sorted[9]!);
    out.push('');
    out.push(`### ${label}`);
    out.push('');
    out.push(`| Place | Nixie | ${label} | Playstyle | Form |`);
    out.push('| -: | :- | -: | :- | :- |');
    let place = 0;
    sorted.forEach((s, i) => {
      if (pick(s) < cut) return;
      if (i === 0 || pick(s) !== pick(sorted[i - 1]!)) place = i + 1;
      out.push(`| ${place} | #${s.id} ${s.name} | ${pick(s)} | ${style(s)} | ${form(s)} |`);
    });
  };
  top(total, 'Total');
  LONG.forEach((l, k) => top((s) => s.base[k]!, l));

  out.push('');
  out.push('## Playstyle averages (fully grown forms, legendaries included)');
  out.push('');
  out.push(`| Playstyle | Nixies | ${HEAD.join(' | ')} | Total |`);
  out.push(`| :- | -: | ${HEAD.map(() => '-:').join(' | ')} | -: |`);
  for (const id of Object.keys(STYLES) as (keyof typeof STYLES)[]) {
    const grown = SPECIES.filter((s) => s.style === id && s.stage === s.stages);
    const avg = (f: (s: Species) => number): number => Math.round(grown.reduce((a, s) => a + f(s), 0) / grown.length);
    out.push(`| ${STYLES[id].name} | ${grown.length} | ${HEAD.map((_, k) => avg((s) => s.base[k]!)).join(' | ')} | ${avg(total)} |`);
  }
  out.push('');
  return out.join('\n');
}
