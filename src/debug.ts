// Development helpers on window.__nx (only loaded by the dev server): jump around, hand out Nixies, start battles.
import { sid, species } from './data/species';
import { G, addNixie, give, healParty, mint, setFlag } from './game/state';
import { fightTrainer, fightWild } from './scenes/encounter';
import type { Overworld } from './scenes/overworld';
import { fadeIn } from './engine/ui';

export function installDebug(ow: Overworld): void {
  const nx = {
    ow,
    G,
    /** add a Nixie by name or number */
    give: (who: string | number, lv = 10) => addNixie(mint(typeof who === 'number' ? who : sid(who), lv)),
    item: (id: string, n = 1) => give(id, n),
    flag: (k: string, v = 1) => setFlag(k, v),
    heal: () => healParty(),
    warp: (map: string) => ow.run(() => ow.go(map)),
    wild: (who: string | number, lv = 5) => ow.run(async () => {
      await fightWild(mint(typeof who === 'number' ? who : sid(who), lv), ow.map);
      await fadeIn(200);
    }),
    trainer: (id: string) => ow.run(async () => {
      await fightTrainer(id, ow.map);
      await fadeIn(200);
    }),
    species,
  };
  (window as unknown as { __nx: typeof nx }).__nx = nx;
}
