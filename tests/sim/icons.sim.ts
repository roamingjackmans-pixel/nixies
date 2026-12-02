// npx vitest run --config vitest.sim.config.ts icons : writes the app icons into public/ from the game's own art.
import { test } from 'vitest';
import { Raster, hex } from '../../src/art/raster';
import { renderNixie } from '../../src/art/nixieart';
import { speciesByName } from '../../src/data/species';
import { writePng } from './png';

function icon(size: number, scale: number, pad: boolean): Raster {
  const r = new Raster(size, size);
  const top = hex('#88c8f8');
  const low = hex('#98d870');
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) r.set(x, y, y > size * 0.68 ? low : top);
  for (let x = 0; x < size; x++) {
    const h = Math.round(size * 0.06 + size * 0.03 * Math.sin(x / (size / 9)));
    for (let y = 0; y < h; y++) r.set(x, Math.round(size * 0.68) - y, hex('#78c070'));
  }
  const s = speciesByName('Ocelattle');
  const spr = renderNixie(s.art, s.stage);
  const w = 64 * scale;
  const ox = Math.round((size - w) / 2);
  const oy = Math.round((size - w) / 2 + (pad ? 0 : size * 0.04));
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const c = spr.px[y * 64 + x]!;
    if (!c || (c >>> 24) < 200) continue;
    for (let j = 0; j < scale; j++) for (let i = 0; i < scale; i++) r.set(ox + x * scale + i, oy + y * scale + j, c);
  }
  return r;
}

test('icons', () => {
  writePng('public/icon-192.png', icon(192, 2, false), 1);
  writePng('public/icon-512.png', icon(512, 7, false), 1);
  writePng('public/icon-maskable.png', icon(512, 5, true), 1);
});
