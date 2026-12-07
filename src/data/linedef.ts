// The shape of a family line of Nixies and the shorthand used to write them (lines1.ts, lines2.ts).
import type { ArtRecipe, EvoRule, StyleId } from '../game/types';

export type EvoSpec = number | { how: EvoRule['how']; lv?: number; item?: string };

export interface FormDef {
  name: string;
  kind: string;
  dex: string;
  art: ArtRecipe;
  /** how this form becomes the next one */
  evo?: EvoSpec;
}

export interface LineDef {
  style: StyleId;
  /** what was once its shared kit of moves; a label only since every family got its own learnset (2026-12-06) */
  kit: string;
  /** final form's base HP, Atk, Def, SpA, SpD, Spe */
  stats: [number, number, number, number, number, number];
  /** Constitution of each form */
  con: number[];
  /** catch rate of the first form */
  rate: number;
  forms: FormDef[];
  sig?: [number, string][];
  legendary?: boolean;
}

export function A(plan: string, pal: [string, string, string], o: Partial<ArtRecipe> = {}): ArtRecipe {
  return { plan, pal, ...o };
}
export function f(name: string, kind: string, dex: string, art: ArtRecipe, evo?: EvoSpec): FormDef {
  return { name, kind, dex, art, evo };
}
export function L(style: StyleId, kit: string, stats: LineDef['stats'], con: number[], rate: number, forms: FormDef[], extra: Partial<LineDef> = {}): LineDef {
  return { style, kit, stats, con, rate, forms, ...extra };
}
