// Turns the code-drawn art into canvases, once each, when first needed.
import { species } from '../data/species';
import { CH_H, CH_TOP, CH_W, LOOKS, drawAlert, drawChar } from './chars';
import { renderNixie } from './nixieart';
import { Raster, hex, ramp, toCanvas } from './raster';
import { TILE_COUNT, buildTiles, drawBuilding, drawGiftBag } from './tiles';

type Canvas = HTMLCanvasElement;
const cache = new Map<string, Canvas>();

function cached(key: string, make: () => Raster): Canvas {
  let c = cache.get(key);
  if (!c) {
    c = toCanvas(make());
    cache.set(key, c);
  }
  return c;
}

export interface SpriteOpts {
  back?: boolean;
  glitter?: boolean;
  frame?: number;
}

/** a Nixie's 64 x 64 battle sprite */
export function nixieSprite(sp: number, o: SpriteOpts = {}): Canvas {
  const s = species(sp);
  return cached(`n${sp}${o.back ? 'b' : 'f'}${o.glitter ? 'g' : ''}${o.frame ? 1 : 0}`, () => renderNixie(s.art, s.stage, { back: o.back, glitter: o.glitter, frame: o.frame }));
}

/** a Nixie's 32 x 32 menu icon */
export function nixieIcon(sp: number, glitter = false, frame = 0): Canvas {
  const s = species(sp);
  return cached(`i${sp}${glitter ? 'g' : ''}${frame}`, () => renderNixie(s.art, s.stage, { scale: 0.5, glitter, frame }));
}

/** the sprite with every pixel one flat colour (for hit flashes and unseen entries) */
export function flatSprite(src: Canvas, color: string, key: string): Canvas {
  let c = cache.get(`flat${key}${color}`);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const g = c.getContext('2d')!;
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  cache.set(`flat${key}${color}`, c);
  return c;
}

const tilesets = new Map<string, Canvas[][]>();
/** tiles[id][frame] for a biome */
export function tileset(biome: string): Canvas[][] {
  let t = tilesets.get(biome);
  if (!t) {
    t = buildTiles(biome).map((frames) => frames.map(toCanvas));
    if (t.length !== TILE_COUNT) throw new Error('tileset size');
    tilesets.set(biome, t);
  }
  return t;
}

export function buildingSprite(kind: string): Canvas {
  return cached(`b${kind}`, () => drawBuilding(kind));
}

export function charSprite(look: string, dir: number, frame: number): Canvas {
  const l = LOOKS[look] ?? LOOKS.kid!;
  return cached(`c${look}${dir}${frame}`, () => drawChar(l, dir, frame));
}

export function giftSprite(): Canvas {
  return cached('gift', drawGiftBag);
}
export function alertSprite(): Canvas {
  return cached('alert', drawAlert);
}

/** the inflatable flamingo you ride on water */
export function flamingoSprite(): Canvas {
  return cached('flamingo', () => {
    const r = new Raster(20, 12);
    const pink = 0xffb478f8;
    const dark = 0xff7038c0;
    r.oval(10, 7, 9.5, 4.5, pink);
    r.oval(10, 6, 5, 2, dark);
    r.oval(3, 3, 2.4, 2.4, pink);
    r.set(1, 4, 0xff30a0f8);
    r.set(3, 2, 0xff181820);
    r.outline(0xff402060);
    return r;
  });
}

/**
 * An egg, 16 x 18: a cream shell with spots in the colour of the playstyle inside. `crack` 0 whole, 1 a first crack,
 * 2 about to burst.
 */
export function eggSprite(color: string, crack = 0): Canvas {
  return cached(`egg${color}${crack}`, () => {
    const r = new Raster(16, 18);
    const shell = ramp('#f4ecd8');
    const spot = hex(color);
    r.oval(8, 8, 4.6, 7, shell.m);
    r.oval(8, 11, 6, 6, shell.m);
    r.oval(10.5, 12.5, 3, 3.6, shell.d);
    r.oval(9.5, 11.5, 3, 3.6, shell.m);
    r.oval(5.5, 6, 1.6, 2.4, shell.l);
    r.oval(5, 12, 1.6, 1.4, spot);
    r.oval(10, 7, 1.4, 1.2, spot);
    r.oval(8.5, 14.5, 1.2, 1, spot);
    r.set(11, 11, spot);
    if (crack >= 1) {
      const d = hex('#584838');
      r.line(3, 9, 5, 8, d);
      r.line(5, 8, 7, 10, d);
      r.line(7, 10, 9, 8, d);
    }
    if (crack >= 2) {
      const d = hex('#584838');
      r.line(9, 8, 11, 10, d);
      r.line(11, 10, 13, 9, d);
      r.line(7, 10, 7, 12, d);
    }
    r.outline(shell.o);
    return r;
  });
}

export { CH_H, CH_TOP, CH_W };
