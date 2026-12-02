// npm run sheets: draws contact sheets of every Nixie into sheets/ so the art can be looked at.
import { test } from 'vitest';
import { Raster, hex } from '../../src/art/raster';
import { renderNixie } from '../../src/art/nixieart';
import { rasterText, TINY, measure } from '../../src/engine/font';
import { SPECIES } from '../../src/data/species';
import { writePng } from './png';

function label(r: Raster, text: string, x: number, y: number, col = '#303040'): void {
  rasterText(text, TINY, (px, py) => r.set(x + px, y + py, hex(col)));
}

const only = process.env.SHEET_BACK ? 'back' : 'front';

test('sheets', () => {
  const cell = 68;
  const cols = 9;
  const rows = 6;
  const per = cols * rows;
  for (let part = 0; part * per < SPECIES.length; part++) {
    const list = SPECIES.slice(part * per, (part + 1) * per);
    const sheet = new Raster(cols * cell, rows * (cell + 8));
    list.forEach((s, i) => {
      const x = (i % cols) * cell;
      const y = Math.floor(i / cols) * (cell + 8);
      const name = `${s.id} ${s.name}`;
      label(sheet, name, x + Math.max(1, Math.floor((cell - measure(name, TINY)) / 2)), y + 1, s.stage === 1 ? '#303040' : s.stage === 2 ? '#205080' : '#802040');
      sheet.blit(renderNixie(s.art, s.stage, { back: only === 'back' }), x + 2, y + 8);
    });
    writePng(`sheets/dex${part + 1}${only === 'back' ? 'b' : ''}.png`, sheet, 2);
  }
});
