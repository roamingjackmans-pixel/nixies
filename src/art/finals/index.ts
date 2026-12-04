// The one-off bodies, by plan name (ArtRecipe.plan): the fully grown forms of the first 153 Nixies (a.ts to f.ts),
// and every form of the hundred that came with version 1.1.0 (n_*.ts, one file to a playstyle).
import { FINALS_A } from './a';
import { FINALS_B } from './b';
import { FINALS_C } from './c';
import { FINALS_D } from './d';
import { FINALS_E } from './e';
import { FINALS_F } from './f';
import type { Plan } from './kit';
import { N_BERSERKER } from './n_berserker';
import { N_BULWARK } from './n_bulwark';
import { N_FLURRY } from './n_flurry';
import { N_MYSTIC } from './n_mystic';
import { N_NURTURER } from './n_nurturer';
import { N_SABOTEUR } from './n_saboteur';
import { N_SLUGGER } from './n_slugger';
import { N_SPIKER } from './n_spiker';
import { N_TRICKSTER } from './n_trickster';
import { N_VENOM } from './n_venom';

export const FINALS: Record<string, Plan> = {
  ...FINALS_A, ...FINALS_B, ...FINALS_C, ...FINALS_D, ...FINALS_E, ...FINALS_F,
  ...N_FLURRY, ...N_SLUGGER, ...N_BULWARK, ...N_MYSTIC, ...N_VENOM, ...N_SPIKER, ...N_NURTURER, ...N_BERSERKER, ...N_TRICKSTER, ...N_SABOTEUR,
};
