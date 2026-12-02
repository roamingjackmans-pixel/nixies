// The little female and male signs next to a Nixie's name, wherever a name is drawn.
import { measure } from '../engine/font';
import { text, type Ctx } from '../engine/gfx';
import type { Sex } from '../game/types';

export const SEX_SIGN: Record<Sex, string> = { f: '♀', m: '♂' };
export const SEX_COLOR: Record<Sex, string> = { f: '#e04878', m: '#3070c8' };
export const SEX_WORD: Record<Sex, string> = { f: 'Female', m: 'Male' };

/** draw the sign at (x, y) in the normal font (nothing for the Four Good Boys, who are neither); returns the x after it */
export function drawSex(c: Ctx, sex: Sex | undefined, x: number, y: number): number {
  if (!sex) return x;
  return text(c, SEX_SIGN[sex], x, y, { color: SEX_COLOR[sex], shadow: '#f0e8f0' });
}

/** a name with its sign after it, drawn dark on a light window; returns the x after it */
export function drawNameSex(c: Ctx, name: string, sex: Sex | undefined, x: number, y: number, draw: (c: Ctx, s: string, x: number, y: number) => number): number {
  const end = draw(c, name, x, y);
  return drawSex(c, sex, end + 3, y);
}

/** the width a name and its sign take up */
export const nameSexWidth = (name: string, sex: Sex | undefined): number => measure(name) + (sex ? 3 + measure(SEX_SIGN[sex]) : 0);
