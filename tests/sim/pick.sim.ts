// A close look at a few Nixies while drawing them:
//   $env:PICK = 'Koalmdown,Slothario'; npx vitest run --config vitest.sim.config.ts pick   -> sheets/pick.png
// PICK=finals is every fully grown form. BACK=1 adds the back view and the menu icon under each. TAG names the file
// (sheets/pick-<TAG>.png), COLS sets how many to a row, ZOOM the scale (3).
import { test } from 'vitest';
import { Raster, hex } from '../../src/art/raster';
import { renderNixie } from '../../src/art/nixieart';
import { rasterText, TINY, measure } from '../../src/engine/font';
import { SPECIES } from '../../src/data/species';
import { writePng } from './png';

test('pick', () => {
  const want = (process.env.PICK ?? 'finals').split(',').map((s) => s.trim().toLowerCase());
  const list = SPECIES.filter((s) => (want[0] === 'finals' ? s.stage === s.stages : want[0] === 'all' || want.includes(s.name.toLowerCase())));
  const back = !!process.env.BACK;
  const cell = back ? 100 : 66;
  const cols = Number(process.env.COLS ?? (back ? 4 : 6));
  const rowH = back ? 66 * 2 + 8 : 66 + 8;
  const sheet = new Raster(Math.min(cols, list.length) * cell, Math.ceil(list.length / cols) * rowH);
  list.forEach((s, i) => {
    const x = (i % cols) * cell;
    const y = Math.floor(i / cols) * rowH;
    const name = `${s.id} ${s.name}`;
    rasterText(name, TINY, (px, py) => sheet.set(x + Math.max(1, Math.floor((cell - measure(name, TINY)) / 2)) + px, y + 1 + py, hex('#303040')));
    sheet.blit(renderNixie(s.art, s.stage), x + 1, y + 8);
    if (back) {
      sheet.blit(renderNixie(s.art, s.stage, { back: true }), x + 1, y + 8 + 66);
      sheet.blit(renderNixie(s.art, s.stage, { scale: 0.5 }), x + 67, y + 8 + 30);
    }
  });
  writePng(`sheets/pick${process.env.TAG ? '-' + process.env.TAG : ''}.png`, sheet, Number(process.env.ZOOM ?? 3));
});
