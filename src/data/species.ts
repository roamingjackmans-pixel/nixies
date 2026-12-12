// All 253 Nixies, built from the family lines in lines*.ts. A line gives the final form's base stats; earlier
// forms are scaled down from them. Final forms are deliberately uneven: a line's stat total says how good it is.
import type { EvoRule, Species } from '../game/types';
import { femaleChance, groupOfLine } from './breeding';
import { SIG_OF } from './kits';
import { buildLearnsets, type Learnset } from './learnsets';
import { LEARNSETS } from './learnsets.gen';
import { MOVES } from './moves';
import { FINAL_TUNE, GROWTH_TUNE, LEGEND_TUNE, STYLES, STYLE_IDS, STYLE_TUNE } from './styles';
import { LINES_A } from './lines1';
export type { EvoSpec, FormDef, LineDef } from './linedef';
import { LINES_B } from './lines2';
import { LINES_C } from './lines3';
import type { LineDef } from './linedef';

export const ITEM_NAMES_FOR_HINT: Record<string, string> = {
  glowstick: 'Glow Stick', plantfood: 'Plant Food', scentedcandle: 'Scented Candle', oldsweater: 'Old Sweater', blueprints: 'Blueprints',
};

function hintFor(evo: EvoRule | undefined, last: boolean, single: boolean): string {
  if (!evo) return single ? 'It seems perfectly happy as it is. It likely will not evolve.' : last ? 'It looks fully grown. It likely will not evolve again.' : '';
  switch (evo.how) {
    case 'level': return `It is still growing. Something should happen around level ${evo.lv}.`;
    case 'item': return `It gets very excited around a ${ITEM_NAMES_FOR_HINT[evo.item ?? ''] ?? 'certain item'}.`;
    case 'bond': return 'It wants to be loved. A lot. Treats and playtime at a Care Club help.';
    case 'trade': return 'It gets restless around other tamers. Maybe it wants to see the world with someone new.';
    case 'tradeItem': return 'It gets restless around other tamers, and it keeps eyeing a certain item.';
    case 'night': return `A night owl. Something should happen around level ${evo.lv}, after dark or underground.`;
    case 'day': return `A sun lover. Something should happen around level ${evo.lv}, out in the open in the middle of the day.`;
    case 'move': return 'It keeps practicing one move over and over.';
  }
}

const SCALE: Record<number, number[]> = { 1: [1], 2: [0.68, 1], 3: [0.55, 0.77, 1] };

/** when a family learns its own move: a few levels after it is fully grown (singles and item, bond or trade families at 34) */
function sigLevel(line: LineDef): number {
  const lvs = line.forms.map((f) => (typeof f.evo === 'number' ? f.evo : f.evo?.lv)).filter((v): v is number => v !== undefined);
  // the last evolution is not by level (trade, an item, bond): not before 34, when most such families have grown up
  const lastBy = line.forms[line.forms.length - 2]?.evo;
  const byLevel = lastBy === undefined || typeof lastBy === 'number' || lastBy.lv !== undefined;
  const lv = lvs.length ? Math.min(52, Math.max(...lvs) + 4) : 34;
  return byLevel ? lv : Math.max(34, lv);
}

/** every family's learnset (data/learnsets.ts): its own, picked so that no two of a style learn alike */
export const LINES = [...LINES_A, ...LINES_B, ...LINES_C];
export const SIG_MOVES = new Set<string>([...Object.values(SIG_OF), ...LINES.flatMap((l) => (l.sig ?? []).map(([, m]) => m))]);
/** frozen by tests/sim/learnsets.sim.ts; a family not in it yet (just added) gets one built now */
const learnsetOf = (li: number): Learnset => LEARNSETS[LINES[li]!.forms[0]!.name] ?? (built ??= buildLearnsets(LINES, SIG_MOVES))[li]!;
let built: Learnset[] | undefined;

function build(): Species[] {
  const out: Species[] = [];
  /** the five extra rares (world/maps.ts, each met as itself in one place): fully grown, never under EXTRA_FLOOR */
  const EXTRA_FINALS = new Set(['Tempestrel', 'Borealmanta', 'Bufoon', 'Endeerment', 'Solaceswan']);
  const EXTRA_FLOOR = 535;
  // new families are only ever added at the end: a Nixie's number is its place in this list, and saves hold numbers
  const lines = LINES;
  lines.forEach((line, li) => {
    const n = line.forms.length as 1 | 2 | 3;
    const kit = learnsetOf(li);
    const own = SIG_OF[line.forms[0]!.name];
    const sig: [number, string][] = [...(line.sig ?? []), ...(own ? [[sigLevel(line), own] as [number, string]] : [])];
    const learn = [...kit.learn, ...sig].sort((a, b) => a[0] - b[0]);
    const firstId = out.length + 1;
    line.forms.forEach((form, i) => {
      const k = SCALE[n]![i]!;
      const tune = (line.legendary ? LEGEND_TUNE[line.style] : undefined) ?? STYLE_TUNE[line.style];
      const grow = i === n - 1 ? 1 : GROWTH_TUNE[line.style][n === 3 && i === 0 ? 0 : 1];
      const cut = i === n - 1 ? (FINAL_TUNE[form.name] ?? 1) : 1;
      const raw = line.stats.map((v, si) => v * tune[si]! * grow * cut * (si === 5 ? 0.35 + 0.65 * k : k));
      let base = raw.map((v) => Math.round(v)) as Species['base'];
      // an extra rare's fully grown form is worth the hunt: never under EXTRA_FLOOR in all (habitat.test)
      const sum = base.reduce((a, b) => a + b, 0);
      if (i === n - 1 && EXTRA_FINALS.has(form.name) && sum < EXTRA_FLOOR) {
        base = raw.map((v) => Math.round((v * EXTRA_FLOOR) / sum)) as Species['base'];
        base[0] += EXTRA_FLOOR - base.reduce((a, b) => a + b, 0);
      }
      const id = firstId + i;
      let evo: EvoRule | undefined;
      if (form.evo !== undefined) evo = typeof form.evo === 'number' ? { to: id + 1, how: 'level', lv: form.evo } : { to: id + 1, ...form.evo };
      // effort points: the best stat, more for later forms
      let best = 0;
      for (let s = 1; s < 6; s++) if (base[s]! > base[best]!) best = s;
      const pts = n === 1 ? 2 : i + 1;
      const rate = line.legendary ? 3 : i === 0 ? line.rate : Math.max(25, Math.round(line.rate * (i === 1 ? 0.5 : 0.25)));
      out.push({
        id,
        name: form.name,
        style: line.style,
        kind: form.kind,
        base,
        con: line.con[i] ?? line.con[line.con.length - 1]!,
        line: li,
        stage: (i + 1) as 1 | 2 | 3,
        stages: n,
        evo,
        hint: hintFor(evo, i === n - 1, n === 1),
        dex: form.dex,
        start: kit.start,
        learn,
        rate,
        yield: [[best, pts]],
        legendary: line.legendary,
        group: groupOfLine(line.forms[0]!.name, line.legendary),
        female: femaleChance(line.forms[0]!.name, line.legendary),
        // the last form of a line is drawn grown-up unless its recipe says otherwise
        art: form.art.age ? form.art : { ...form.art, age: i === n - 1 ? 3 : i === 0 ? 1 : 2 },
      });
    });
  });
  return out;
}

export const SPECIES: Species[] = build();
export const SPECIES_COUNT = SPECIES.length;

/** the three Nixies Dr. Fennimore offers, by number */
export const STARTER_IDS = [1, 4, 7];

/** a part of the Nixipedia: its name, the colour of the strip beside its rows, and its Nixies in order */
export interface DexSection {
  id: string;
  name: string;
  color: string;
  ids: number[];
}

/**
 * The Nixipedia's order (2026-12-09): the starters' three families first, then every other Nixie by playstyle (in
 * STYLE_IDS order; by number inside a style, so a family stays together), then the four legendaries. Only the order
 * the book shows them in: a Nixie's number is still its place in SPECIES.
 */
export const DEX_SECTIONS: DexSection[] = (() => {
  const starterLines = new Set(STARTER_IDS.map((id) => SPECIES[id - 1]!.line));
  const starter = (s: Species): boolean => starterLines.has(s.line);
  const rest = SPECIES.filter((s) => !starter(s) && !s.legendary);
  return [
    { id: 'starters', name: 'STARTERS', color: '#3868b0', ids: SPECIES.filter(starter).map((s) => s.id) },
    ...STYLE_IDS.map((st) => ({ id: st, name: STYLES[st].name.toUpperCase(), color: STYLES[st].color[0], ids: rest.filter((s) => s.style === st).map((s) => s.id) })),
    { id: 'legendary', name: 'LEGENDARIES', color: '#f8d040', ids: SPECIES.filter((s) => s.legendary && !starter(s)).map((s) => s.id) },
  ];
})();

/** every Nixie in the Nixipedia's order */
export const DEX_ORDER: number[] = DEX_SECTIONS.flatMap((d) => d.ids);

/**
 * A Nixie's number as the player sees it (2026-12-10): its place in the Nixipedia, 1 to 253. Only shown, never kept:
 * saves, trades and battles go by `Species.id`, its place in SPECIES, which never changes.
 */
const DEX_NO = new Map(DEX_ORDER.map((id, i) => [id, i + 1]));
export const dexNo = (id: number): number => DEX_NO.get(id) ?? id;
/** the number written the way the Nixipedia writes it: three digits */
export const dexNoText = (id: number): string => String(dexNo(id)).padStart(3, '0');

/** the Nixipedia section a Nixie is in */
export const dexSection = (id: number): DexSection => DEX_SECTIONS.find((d) => d.ids.includes(id))!;

export function species(id: number): Species {
  const s = SPECIES[id - 1];
  if (!s) throw new Error(`no species ${id}`);
  return s;
}

const byName = new Map(SPECIES.map((s) => [s.name.toLowerCase(), s]));
export function speciesByName(name: string): Species {
  const s = byName.get(name.toLowerCase());
  if (!s) throw new Error(`no species named ${name}`);
  return s;
}
export function sid(name: string): number {
  return speciesByName(name).id;
}

/** base stat total */
export function bst(s: Species): number {
  return s.base.reduce((a, b) => a + b, 0);
}

/** the five moves to field out of everything known (oldest first): the three newest attacks and two newest utilities */
export function fieldFive(known: string[]): string[] {
  const isAttack = (m: string): boolean => MOVES[m]!.cat !== 'util';
  const attacks = known.filter(isAttack).slice(-3);
  const utils = known.filter((m) => !isAttack(m)).slice(-(5 - attacks.length));
  const rest = known.filter(isAttack).slice(0, -3).reverse();
  while (attacks.length + utils.length < 5 && rest.length) attacks.unshift(rest.shift()!);
  return known.filter((m) => attacks.includes(m) || utils.includes(m));
}

/** the five moves a wild or trainer's Nixie of this species knows at a level */
export function movesAt(s: Species, lv: number): string[] {
  const known = [...s.start];
  for (const [l, m] of s.learn) {
    if (l > lv) break;
    if (known.includes(m)) continue;
    known.push(m);
  }
  return fieldFive(known);
}

/** every move the species can have learned by a level (for the move reminder) */
export function learnedBy(s: Species, lv: number): string[] {
  const known = [...s.start];
  for (const [l, m] of s.learn) if (l <= lv && !known.includes(m)) known.push(m);
  return known;
}

/** every move a family learns by growing up: what it starts with and everything in its learnset (all forms share it) */
export function everLearns(s: Species): string[] {
  const known = [...s.start];
  for (const [, m] of s.learn) if (!known.includes(m)) known.push(m);
  return known;
}

/** the first form of a species' line */
export function baseForm(s: Species): Species {
  return SPECIES[s.id - s.stage]!;
}
