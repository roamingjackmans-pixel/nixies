// The one-off bodies of the fully grown Nixies, by plan name (ArtRecipe.plan).
import { FINALS_A } from './a';
import { FINALS_B } from './b';
import { FINALS_C } from './c';
import { FINALS_D } from './d';
import { FINALS_E } from './e';
import { FINALS_F } from './f';
import type { Plan } from './kit';

export const FINALS: Record<string, Plan> = { ...FINALS_A, ...FINALS_B, ...FINALS_C, ...FINALS_D, ...FINALS_E, ...FINALS_F };
