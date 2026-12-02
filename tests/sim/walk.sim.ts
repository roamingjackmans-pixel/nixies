// npx vitest run --config vitest.sim.config.ts walk: a contact sheet of the people's walk cycle into sheets/walk.png.
// One row per look; in each direction (down, up, left, right) the four beats of the cycle: stand, one foot, stand,
// the other foot. WALK_LOOKS=mom,rival picks the looks (default: a spread of hats, aprons, coats and scarves; "all"
// for every look).
import { test } from 'vitest';
import { Raster, hex } from '../../src/art/raster';
import { CH_H, CH_W, LOOKS, drawChar } from '../../src/art/chars';
import { rasterText, TINY } from '../../src/engine/font';
import { writePng } from './png';

const pick = process.env.WALK_LOOKS;
const names = pick === 'all' ? Object.keys(LOOKS) : (pick ?? 'player0,player1,mom,professor,rival,goth,chef,trader,retiree,wrestler').split(',');

test('walk', () => {
  const cellW = CH_W + 2;
  const cellH = CH_H + 10;
  const groupW = cellW * 4 + 6;
  const sheet = new Raster(groupW * 4 + 2, names.length * cellH + 2);
  names.forEach((name, row) => {
    const look = LOOKS[name]!;
    rasterText(name, TINY, (px, py) => sheet.set(2 + px, row * cellH + 1 + py, hex('#303040')));
    for (let dir = 0; dir < 4; dir++) [0, 1, 0, 2].forEach((frame, i) => sheet.blit(drawChar(look, dir, frame), 2 + dir * groupW + i * cellW, row * cellH + 8));
  });
  writePng('sheets/walk.png', sheet, Number(process.env.WALK_SCALE ?? 6));
});
