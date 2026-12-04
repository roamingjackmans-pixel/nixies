// npx vitest run --config vitest.sim.config.ts routes  -> sheets/routes.png
// Every route as a plan, a few pixels a tile, to check the labyrinths: walls dark, open ground light, tall grass
// green, water blue, ledges brown, the barrier orange; tamers red with what they can see in pink, gift bags yellow,
// doors grey, other people purple. ROUTES=route1,route2 for a few; SCALE sets the pixels a tile (4).
import { test } from 'vitest';
import { BUILDINGS, INFO, T } from '../../src/art/tiles';
import { Raster, hex } from '../../src/art/raster';
import { rasterText, TINY } from '../../src/engine/font';
import { allMapIds, getMap } from '../../src/world/maps';
import { tileAt } from '../../src/world/types';
import { writePng } from './png';

test('routes', () => {
  const want = process.env.ROUTES?.split(',');
  const ids = allMapIds().filter((id) => (want ? want.includes(id) : /^route\d$|^mulchwood$/.test(id)));
  const S = Number(process.env.SCALE ?? 4);
  const maps = ids.map(getMap);
  const gap = 12;
  const W = maps.reduce((a, m) => a + m.w * S + gap, gap);
  const H = Math.max(...maps.map((m) => m.h * S)) + 22;
  const r = new Raster(W, H);
  r.rect(0, 0, W, H, hex('#e8e8e0'));
  const DX = [0, 0, -1, 1];
  const DY = [1, -1, 0, 0];
  let ox = gap;
  for (const m of maps) {
    rasterText(m.id.toUpperCase(), TINY, (px, py) => r.set(ox + px, 4 + py, hex('#303040')));
    const oy = 16;
    const cellRect = (x: number, y: number, c: number, inset = 0): void => r.rect(ox + x * S + inset, oy + y * S + inset, S - inset * 2, S - inset * 2, c);
    for (let y = 0; y < m.h; y++)
      for (let x = 0; x < m.w; x++) {
        const t = tileAt(m, x, y);
        const i = INFO[t]!;
        const col = t === T.TALL ? '#58b048' : t === T.LEDGE ? '#a07040' : t === T.BAMBOO || t === T.BOULDER ? '#f08030' : i.water ? '#4890e0' : t === T.SIGN ? '#c0a060' : i.solid ? '#28482c' : '#d8e0b8';
        cellRect(x, y, hex(col));
      }
    for (const b of m.buildings) {
      const k = BUILDINGS[b.kind]!;
      r.rect(ox + b.x * S, oy + b.y * S, k.w * S, k.h * S, hex('#808088'));
    }
    for (const p of m.pickups) cellRect(p.x, p.y, hex('#f8d030'), 1);
    for (const n of m.npcs) {
      if (n.trainer) {
        for (let d = 1; d <= (n.sight ?? 0); d++) cellRect(n.x + DX[n.dir]! * d, n.y + DY[n.dir]! * d, hex('#f0a0b0'), 1);
        cellRect(n.x, n.y, hex('#e02828'));
      } else cellRect(n.x, n.y, hex('#8848c8'), 1);
    }
    ox += m.w * S + gap;
  }
  writePng('sheets/routes.png', r, 1);
});
