// Turns the code-drawn art into canvases, once each, when first needed.
import { species } from '../data/species';
import { CH_H, CH_W, LOOKS, drawAlert, drawChar } from './chars';
import { renderNixie } from './nixieart';
import { Raster, toCanvas } from './raster';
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

export { CH_H, CH_W };
