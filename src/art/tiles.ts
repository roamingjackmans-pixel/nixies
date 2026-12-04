// The overworld's tiles and buildings, drawn in code. A tileset is made per biome (meadow, forest, beach, cave...)
// by recolouring the same drawings. Tiles are 16 x 16; trees and a few other things are taller and overlap the
// tile above them.
import { Raster, hex, lighten, mix, ramp, shift, type Col } from './raster';

export const TS = 16;

export const T = {
  GRASS: 0, TALL: 1, PATH: 2, WATER: 3, TREE: 4, ROCK: 5, BAMBOO: 6, BOULDER: 7, FLOWER: 8, SAND: 9, LEDGE: 10, FENCE: 11, SIGN: 12,
  WALL: 13, CAVE: 14, FLOOR: 15, TILE: 16, IWALL: 17, COUNTER: 18, TABLE: 19, RUG: 20, MAT: 21, BED: 22, PLANT: 23, SHELF: 24, TV: 25,
  PEN: 26, HEALER: 27, SNOW: 28, ICE: 29, LAVA: 30, BRIDGE: 31, PAVE: 32, MUD: 33, STAIRS: 34, CRATE: 35, CHAIR: 36, WINDOW: 37, DESK: 38,
  MACHINE: 39, STATUE: 40, BLOCK: 41, VOID: 42, CARPET: 43, STOOL: 44, LAMP: 45, PODIUM: 46, GRAVE: 47, CACTUS: 48, STUMP: 49, HOLE: 50, NEST: 51,
  CLOCK: 52,
} as const;
export const TILE_COUNT = 53;

export interface TileInfo {
  solid?: boolean;
  water?: boolean;
  /** wild Nixies live here */
  wild?: boolean;
  /** can only be crossed going down */
  ledge?: boolean;
  /** drawn 8 px taller, overlapping the tile above */
  tall?: boolean;
  /** animated (two frames) */
  anim?: boolean;
  /** drawn on top of this ground tile */
  on?: number;
  ice?: boolean;
  hot?: boolean;
}

export const INFO: TileInfo[] = [];
const set = (id: number, i: TileInfo): void => void (INFO[id] = i);
for (let i = 0; i < TILE_COUNT; i++) INFO[i] = {};
set(T.TALL, { wild: true });
set(T.WATER, { water: true, anim: true });
set(T.TREE, { solid: true, tall: true, on: T.GRASS });
set(T.ROCK, { solid: true, on: -1 });
set(T.BAMBOO, { solid: true, tall: true, on: -1 });
set(T.BOULDER, { solid: true, on: -1 });
set(T.FLOWER, { anim: true });
set(T.LEDGE, { ledge: true });
set(T.FENCE, { solid: true, on: -1 });
set(T.SIGN, { solid: true, on: -1 });
set(T.WALL, { solid: true });
set(T.CAVE, { wild: false });
set(T.IWALL, { solid: true });
set(T.COUNTER, { solid: true });
set(T.TABLE, { solid: true, on: -2 });
set(T.BED, { solid: true, on: -2 });
set(T.PLANT, { solid: true, tall: true, on: -2 });
set(T.SHELF, { solid: true, tall: true, on: -2 });
set(T.TV, { solid: true, on: -2 });
set(T.PEN, { solid: true, tall: true, on: -2 });
set(T.HEALER, { solid: true, tall: true, on: -2 });
set(T.ICE, { ice: true });
set(T.LAVA, { solid: true, anim: true, hot: true });
set(T.CRATE, { solid: true, on: -1 });
set(T.CHAIR, { on: -2 });
set(T.WINDOW, { solid: true });
set(T.DESK, { solid: true, on: -2 });
set(T.MACHINE, { solid: true, tall: true, on: -2 });
set(T.STATUE, { solid: true, tall: true, on: -1 });
set(T.BLOCK, { solid: true });
set(T.VOID, { solid: true });
set(T.STOOL, { on: -2 });
set(T.LAMP, { solid: true, tall: true, on: -2 });
set(T.PODIUM, { solid: true, on: -2 });
set(T.GRAVE, { solid: true, on: -1 });
set(T.CACTUS, { solid: true, tall: true, on: -1 });
set(T.HOLE, { solid: true });
set(T.NEST, { solid: true, on: -2 });
set(T.CLOCK, { solid: true, tall: true, on: -2 });

export interface Biome {
  id: string;
  grass: string;
  grass2: string;
  tall: string;
  tree: string;
  trunk: string;
  path: string;
  water: string;
  rock: string;
  /** ground that non-grass things stand on (rocks in a cave stand on cave floor) */
  ground: number;
  wall: string;
  floor: string;
  flower: string;
}

export const BIOMES: Record<string, Biome> = {
  meadow: { id: 'meadow', grass: '#78c850', grass2: '#58a838', tall: '#38882c', tree: '#2c7838', trunk: '#785030', path: '#e0c890', water: '#4898e8', rock: '#a8a098', ground: T.GRASS, wall: '#807060', floor: '#b09878', flower: '#f85878' },
  forest: { id: 'forest', grass: '#58a850', grass2: '#408838', tall: '#286828', tree: '#1c5830', trunk: '#604028', path: '#c0a870', water: '#3880c8', rock: '#889088', ground: T.GRASS, wall: '#605848', floor: '#907858', flower: '#f8e050' },
  beach: { id: 'beach', grass: '#98d068', grass2: '#70b048', tall: '#489838', tree: '#38984c', trunk: '#a07848', path: '#f0e0a8', water: '#38b0e8', rock: '#c0b098', ground: T.GRASS, wall: '#a09070', floor: '#d8c898', flower: '#f8a030' },
  desert: { id: 'desert', grass: '#e8d090', grass2: '#d0b470', tall: '#b89848', tree: '#789848', trunk: '#886038', path: '#f0e0b0', water: '#48a8d8', rock: '#c09868', ground: T.GRASS, wall: '#a87848', floor: '#d0a870', flower: '#f86858' },
  swamp: { id: 'swamp', grass: '#689868', grass2: '#507850', tall: '#385838', tree: '#305040', trunk: '#483828', path: '#988860', water: '#507890', rock: '#687068', ground: T.GRASS, wall: '#504838', floor: '#786848', flower: '#c878d8' },
  snow: { id: 'snow', grass: '#f0f4f8', grass2: '#d0dce8', tall: '#a8c0d8', tree: '#487868', trunk: '#584838', path: '#c8d0d8', water: '#78b8e8', rock: '#98a8b8', ground: T.GRASS, wall: '#7888a0', floor: '#a8b8c8', flower: '#88c8f8' },
  volcano: { id: 'volcano', grass: '#908078', grass2: '#786860', tall: '#584840', tree: '#584038', trunk: '#382820', path: '#b0a090', water: '#c05838', rock: '#685850', ground: T.GRASS, wall: '#483838', floor: '#786058', flower: '#f87820' },
  city: { id: 'city', grass: '#80c058', grass2: '#60a040', tall: '#408030', tree: '#307840', trunk: '#705030', path: '#c8c8d0', water: '#4890d8', rock: '#a0a0a8', ground: T.GRASS, wall: '#707080', floor: '#b0b0b8', flower: '#f85898' },
  cave: { id: 'cave', grass: '#807868', grass2: '#686050', tall: '#504838', tree: '#504838', trunk: '#383028', path: '#989080', water: '#3870a8', rock: '#706858', ground: T.CAVE, wall: '#484038', floor: '#807868', flower: '#58d0f0' },
  icecave: { id: 'icecave', grass: '#a0b8d0', grass2: '#88a0c0', tall: '#6888b0', tree: '#6888b0', trunk: '#405878', path: '#b8c8d8', water: '#4888c8', rock: '#7890b0', ground: T.CAVE, wall: '#405878', floor: '#a0b8d0', flower: '#f8f8ff' },
  indoor: { id: 'indoor', grass: '#78c850', grass2: '#58a838', tall: '#38882c', tree: '#2c7838', trunk: '#785030', path: '#e0c890', water: '#4898e8', rock: '#a8a098', ground: T.FLOOR, wall: '#e8d8b8', floor: '#c89860', flower: '#f85878' },
  office: { id: 'office', grass: '#78c850', grass2: '#58a838', tall: '#38882c', tree: '#2c7838', trunk: '#785030', path: '#e0c890', water: '#4898e8', rock: '#a8a098', ground: T.TILE, wall: '#c8d0d8', floor: '#d8dce0', flower: '#f85878' },
  league: { id: 'league', grass: '#78c850', grass2: '#58a838', tall: '#38882c', tree: '#2c7838', trunk: '#785030', path: '#e0c890', water: '#4898e8', rock: '#a8a098', ground: T.CARPET, wall: '#584878', floor: '#383050', flower: '#f8d030' },
};

function rnd(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (Math.imul(s, 1103515245) + 12345) | 0;
    return ((s >>> 8) & 0xffff) / 0x10000;
  };
}

function fill(r: Raster, c: Col): void {
  r.rect(0, 0, r.w, r.h, c);
}

function speckle(r: Raster, c: Col, n: number, seed: number, y0 = 0): void {
  const q = rnd(seed);
  for (let i = 0; i < n; i++) r.set(Math.floor(q() * r.w), y0 + Math.floor(q() * (r.h - y0)), c);
}

function grassTile(b: Biome, seed: number): Raster {
  const r = new Raster(16, 16);
  fill(r, hex(b.grass));
  const d = hex(b.grass2);
  const q = rnd(seed);
  for (let i = 0; i < 5; i++) {
    const x = 1 + Math.floor(q() * 13);
    const y = 2 + Math.floor(q() * 12);
    r.set(x, y, d);
    r.set(x + 1, y - 1, d);
    r.set(x + 2, y, d);
  }
  speckle(r, lighten(hex(b.grass), 0.25), 4, seed + 9);
  return r;
}

function draw(b: Biome, id: number, frame: number): Raster {
  const g = hex(b.grass);
  const g2 = hex(b.grass2);
  const tall = INFO[id]!.tall;
  const r = new Raster(16, tall ? 24 : 16);
  const oy = tall ? 8 : 0;
  const out = (c: string): Col => ramp(c).o;
  switch (id) {
    case T.GRASS:
      return grassTile(b, 11);
    case T.TALL: {
      r.blit(grassTile(b, 23), 0, 0);
      const c = hex(b.tall);
      const l = lighten(c, 0.25);
      for (let i = 0; i < 4; i++) {
        const x = 1 + i * 4;
        const h = i % 2 ? 9 : 11;
        const sway = frame && i % 2 ? 1 : 0;
        r.line(x, 15, x + sway, 15 - h, c);
        r.line(x + 1, 15, x + 2 + sway, 15 - h + 2, c);
        r.line(x + 2, 15, x + 3, 15 - h + 4, l);
        r.set(x + 1, 14, mix(c, 0xff000000, 0.3));
      }
      return r;
    }
    case T.PATH: {
      fill(r, hex(b.path));
      speckle(r, mix(hex(b.path), 0xff000000, 0.12), 7, 5);
      speckle(r, lighten(hex(b.path), 0.3), 5, 17);
      return r;
    }
    case T.SAND: {
      const c = hex(b.id === 'desert' ? '#f0dca0' : '#f0e4b0');
      fill(r, c);
      speckle(r, mix(c, 0xff406080, 0.14), 8, 31);
      speckle(r, lighten(c, 0.4), 6, 41);
      return r;
    }
    case T.WATER: {
      const c = hex(b.water);
      fill(r, c);
      const l = lighten(c, 0.35);
      const dd = mix(c, 0xff402010, 0.18);
      const o = frame ? 4 : 0;
      for (let row = 0; row < 2; row++) {
        const y = 3 + row * 8;
        const x = (row * 7 + o) % 16;
        for (let i = 0; i < 5; i++) r.set((x + i) % 16, y + (i === 0 || i === 4 ? 1 : 0), l);
        for (let i = 0; i < 4; i++) r.set((x + 8 + i) % 16, y + 4, dd);
      }
      return r;
    }
    case T.TREE: {
      const tr = ramp(b.trunk);
      const lf = ramp(b.tree);
      r.rect(6, 17, 4, 6, tr.m);
      r.rect(6, 17, 1, 6, tr.d);
      r.rect(9, 17, 1, 6, tr.l);
      r.set(5, 23, tr.o);
      r.set(10, 23, tr.o);
      const top = new Raster(16, 24);
      top.ball(8, 11, 7.6, 8.2, lf);
      top.ball(4.5, 14, 4.2, 4.4, lf);
      top.ball(11.5, 14, 4.2, 4.4, lf);
      top.ball(8, 6, 5.4, 5, lf);
      for (const [x, y] of [[5, 8], [10, 10], [7, 14], [11, 5], [4, 13]] as [number, number][]) {
        top.over(x, y, lf.d);
        top.over(x + 1, y + 1, lf.d);
      }
      top.outline(lf.o);
      r.blit(top, 0, 0);
      return r;
    }
    case T.ROCK: {
      const rk = ramp(b.rock);
      const t = new Raster(16, 16);
      t.ball(8, 9.5, 6.6, 5.6, rk);
      t.ball(5, 11, 3.6, 3.4, rk);
      t.over(9, 8, rk.d);
      t.over(10, 9, rk.d);
      t.over(6, 6, rk.l);
      t.outline(rk.o);
      r.blit(t, 0, 0);
      return r;
    }
    case T.BOULDER: {
      const rk = ramp(mix(hex(b.rock), hex('#806040'), 0.4));
      const t = new Raster(16, 16);
      t.ball(8, 8.5, 7, 6.6, rk);
      t.line(4, 5, 8, 9, rk.o);
      t.line(8, 9, 7, 13, rk.o);
      t.line(8, 9, 12, 7, rk.o);
      t.line(10, 11, 13, 12, rk.o);
      t.outline(rk.o);
      r.blit(t, 0, 0);
      return r;
    }
    case T.BAMBOO: {
      const st = ramp('#78b048');
      for (const [x, h] of [[2, 20], [6, 23], [10, 21], [13, 18]] as [number, number][]) {
        r.rect(x, 24 - h, 2, h, st.m);
        r.rect(x, 24 - h, 1, h, st.l);
        for (let y = 24 - h + 4; y < 24; y += 5) r.rect(x, y, 2, 1, st.o);
        r.line(x + 2, 24 - h + 2, x + 5, 24 - h, st.d);
        r.line(x - 1, 24 - h + 5, x - 3, 24 - h + 3, st.d);
      }
      r.outline(st.o);
      return r;
    }
    case T.FLOWER: {
      r.blit(grassTile(b, 37), 0, 0);
      const c = hex(b.flower);
      const pts: [number, number][] = frame ? [[4, 5], [11, 10], [5, 12]] : [[4, 4], [11, 9], [5, 12]];
      for (const [x, y] of pts) {
        r.set(x, y + 2, g2);
        r.set(x - 1, y, c);
        r.set(x + 1, y, c);
        r.set(x, y - 1, c);
        r.set(x, y + 1, c);
        r.set(x, y, hex('#f8f0a0'));
      }
      return r;
    }
    case T.LEDGE: {
      r.blit(grassTile(b, 53), 0, 0);
      const e = mix(hex(b.grass2), hex('#604020'), 0.45);
      r.rect(0, 9, 16, 2, lighten(g, 0.2));
      r.rect(0, 11, 16, 4, e);
      r.rect(0, 15, 16, 1, mix(e, 0xff000000, 0.35));
      for (let x = 2; x < 16; x += 5) r.set(x, 13, lighten(e, 0.3));
      return r;
    }
    case T.FENCE: {
      const w = ramp('#e8e0c8');
      for (const x of [2, 12]) {
        r.rect(x, 4, 3, 11, w.m);
        r.rect(x, 4, 1, 11, w.l);
        r.rect(x, 3, 3, 1, w.l);
      }
      r.rect(0, 6, 16, 2, w.m);
      r.rect(0, 11, 16, 2, w.m);
      r.rect(0, 8, 16, 1, w.d);
      r.rect(0, 13, 16, 1, w.d);
      r.outline(w.o);
      return r;
    }
    case T.SIGN: {
      const w = ramp('#c89858');
      r.rect(7, 9, 2, 6, w.d);
      r.rect(2, 2, 12, 8, w.m);
      r.rect(2, 2, 12, 1, w.l);
      r.rect(4, 4, 8, 1, w.o);
      r.rect(4, 6, 6, 1, w.o);
      r.outline(w.o);
      return r;
    }
    case T.WALL: {
      const w = ramp(b.wall);
      fill(r, w.m);
      r.rect(0, 0, 16, 2, w.l);
      r.rect(0, 13, 16, 3, w.d);
      for (const [x, y] of [[3, 5], [10, 4], [6, 9], [12, 10], [1, 11]] as [number, number][]) {
        r.set(x, y, w.d);
        r.set(x + 1, y, w.d);
        r.set(x, y + 1, w.o);
      }
      r.rect(0, 15, 16, 1, w.o);
      return r;
    }
    case T.CAVE: {
      const c = hex(b.floor);
      fill(r, c);
      speckle(r, mix(c, 0xff000000, 0.16), 8, 61);
      speckle(r, lighten(c, 0.22), 5, 71);
      return r;
    }
    case T.FLOOR: {
      const c = hex(b.id === 'indoor' ? b.floor : '#c89860');
      fill(r, c);
      const dd = mix(c, 0xff000000, 0.14);
      for (let y = 3; y < 16; y += 4) r.rect(0, y, 16, 1, dd);
      r.set(5, 1, dd);
      r.set(12, 5, dd);
      r.set(3, 9, dd);
      r.set(10, 13, dd);
      return r;
    }
    case T.TILE: {
      const c = hex('#e0e4ea');
      fill(r, c);
      r.rect(0, 0, 8, 8, hex('#d0d6de'));
      r.rect(8, 8, 8, 8, hex('#d0d6de'));
      r.rect(0, 15, 16, 1, hex('#b8c0c8'));
      r.rect(15, 0, 1, 16, hex('#b8c0c8'));
      return r;
    }
    case T.CARPET: {
      const c = hex('#903050');
      fill(r, c);
      r.rect(0, 0, 16, 1, hex('#b84868'));
      for (let i = 0; i < 16; i += 4) r.set(i + 1, 8, hex('#c05878'));
      return r;
    }
    case T.IWALL: {
      const c = hex(b.wall);
      fill(r, c);
      r.rect(0, 0, 16, 2, lighten(c, 0.3));
      r.rect(0, 12, 16, 4, mix(c, hex('#604830'), 0.5));
      r.rect(0, 12, 16, 1, mix(c, 0xff000000, 0.3));
      r.rect(0, 15, 16, 1, mix(c, 0xff000000, 0.5));
      return r;
    }
    case T.WINDOW: {
      const c = hex(b.wall);
      fill(r, c);
      r.rect(0, 0, 16, 2, lighten(c, 0.3));
      r.rect(0, 12, 16, 4, mix(c, hex('#604830'), 0.5));
      r.rect(3, 2, 10, 8, hex('#484858'));
      r.rect(4, 3, 8, 6, hex('#a8d8f8'));
      r.rect(4, 3, 3, 2, hex('#e0f4ff'));
      r.rect(7, 3, 1, 6, hex('#484858'));
      return r;
    }
    case T.COUNTER: {
      const w = ramp('#b87840');
      fill(r, w.m);
      r.rect(0, 0, 16, 5, w.l);
      r.rect(0, 5, 16, 1, w.o);
      r.rect(0, 15, 16, 1, w.o);
      for (let x = 3; x < 16; x += 6) r.rect(x, 7, 1, 8, w.d);
      return r;
    }
    case T.TABLE: {
      const w = ramp('#c89050');
      r.rect(1, 3, 14, 8, w.m);
      r.rect(1, 3, 14, 2, w.l);
      r.rect(2, 11, 2, 4, w.d);
      r.rect(12, 11, 2, 4, w.d);
      r.outline(w.o);
      return r;
    }
    case T.DESK: {
      const w = ramp('#a8b0c0');
      r.rect(0, 4, 16, 8, w.m);
      r.rect(0, 4, 16, 2, w.l);
      r.rect(4, 0, 8, 5, hex('#383848'));
      r.rect(5, 1, 6, 3, hex('#78d8f8'));
      r.rect(1, 12, 2, 3, w.d);
      r.rect(13, 12, 2, 3, w.d);
      r.outline(w.o);
      return r;
    }
    case T.RUG: {
      const c = hex('#d05868');
      fill(r, c);
      r.rect(0, 0, 16, 1, hex('#f0a0a8'));
      r.rect(0, 15, 16, 1, hex('#f0a0a8'));
      for (let i = 2; i < 16; i += 4) {
        r.set(i, 7, hex('#f8d870'));
        r.set(i + 1, 8, hex('#f8d870'));
      }
      return r;
    }
    case T.MAT: {
      fill(r, hex('#c89860'));
      r.rect(1, 6, 14, 9, hex('#58a868'));
      r.rect(2, 7, 12, 7, hex('#78c888'));
      r.rect(4, 10, 8, 1, hex('#408850'));
      return r;
    }
    case T.BED: {
      const w = ramp('#6890d8');
      r.rect(1, 1, 14, 14, w.m);
      r.rect(1, 1, 14, 5, hex('#f8f8f8'));
      r.rect(3, 2, 10, 3, hex('#e0e8f8'));
      r.rect(1, 6, 14, 1, w.l);
      r.outline(w.o);
      return r;
    }
    case T.PLANT: {
      const p = ramp('#c06838');
      const l = ramp('#48a850');
      r.rect(5, 18, 6, 5, p.m);
      r.rect(4, 17, 8, 2, p.l);
      const t = new Raster(16, 24);
      t.ball(8, 10, 5.5, 7, l);
      t.ball(4.5, 13, 3, 3.4, l);
      t.ball(11.5, 13, 3, 3.4, l);
      r.blit(t, 0, 0);
      r.outline(l.o);
      return r;
    }
    case T.SHELF: {
      const w = ramp('#a06838');
      r.rect(1, 3, 14, 20, w.m);
      r.rect(1, 3, 14, 1, w.l);
      for (let y = 5; y < 22; y += 6) {
        r.rect(2, y, 12, 4, w.d);
        const cols = ['#e84848', '#4888e8', '#f8d040', '#58b868', '#b868d8'];
        for (let x = 0; x < 6; x++) r.rect(2 + x * 2, y, 2, 4, hex(cols[(x + y) % cols.length]!));
      }
      r.outline(w.o);
      return r;
    }
    case T.TV: {
      r.rect(2, 2, 12, 9, hex('#383848'));
      r.rect(3, 3, 10, 7, frame ? hex('#88d8f8') : hex('#a8e8b8'));
      r.rect(4, 4, 3, 2, hex('#f8f8f8'));
      r.rect(6, 11, 4, 2, hex('#585868'));
      r.rect(3, 13, 10, 2, hex('#a06838'));
      r.outline(hex('#181820'));
      return r;
    }
    case T.PEN: {
      // the gate of the Play Pen: a little picket arch with a paw sign
      const w = ramp('#f0c8d8');
      for (const x of [1, 5, 9, 13]) {
        r.rect(x, 10, 2, 13, w.m);
        r.set(x, 9, w.l);
        r.set(x + 1, 9, w.l);
      }
      r.rect(0, 14, 16, 2, w.d);
      r.rect(3, 1, 10, 7, hex('#f8f8f8'));
      r.oval(8, 5.5, 2, 1.6, hex('#e06088'));
      for (const x of [5.5, 8, 10.5]) r.oval(x, 3, 1, 1, hex('#e06088'));
      r.outline(w.o);
      return r;
    }
    case T.HEALER: {
      // the treat machine at the Care Club
      const w = ramp('#f08098');
      r.rect(1, 6, 14, 17, w.m);
      r.rect(1, 6, 14, 2, w.l);
      r.rect(3, 9, 10, 7, hex('#f8f8f8'));
      r.oval(8, 12.5, 2.4, 2, frame ? hex('#f8d040') : hex('#f0a030'));
      r.rect(5, 18, 6, 3, hex('#383848'));
      r.rect(6, 2, 4, 4, hex('#f8f8f8'));
      r.rect(7, 1, 2, 6, hex('#e84868'));
      r.rect(5, 3, 6, 2, hex('#e84868'));
      r.outline(w.o);
      return r;
    }
    case T.SNOW: {
      fill(r, hex('#f4f8fc'));
      speckle(r, hex('#d0dcec'), 8, 81);
      return r;
    }
    case T.ICE: {
      fill(r, hex('#b8e0f8'));
      r.line(2, 12, 7, 7, hex('#e8f8ff'));
      r.line(9, 13, 13, 9, hex('#e8f8ff'));
      r.line(3, 4, 5, 2, hex('#90c8f0'));
      return r;
    }
    case T.LAVA: {
      fill(r, hex('#e85820'));
      const o = frame ? 5 : 0;
      for (let row = 0; row < 3; row++) {
        const x = (row * 6 + o) % 16;
        r.rect(x, 2 + row * 5, 4, 2, hex('#f8c030'));
        r.rect((x + 9) % 16, 4 + row * 5, 3, 1, hex('#a83010'));
      }
      return r;
    }
    case T.BRIDGE: {
      const w = ramp('#b08050');
      fill(r, w.m);
      for (let x = 0; x < 16; x += 4) r.rect(x, 0, 1, 16, w.d);
      r.rect(0, 0, 16, 2, w.o);
      r.rect(0, 14, 16, 2, w.o);
      r.rect(0, 2, 16, 1, w.l);
      return r;
    }
    case T.PAVE: {
      const c = hex(b.path);
      fill(r, c);
      r.rect(0, 0, 16, 1, lighten(c, 0.3));
      r.rect(0, 15, 16, 1, mix(c, 0xff000000, 0.2));
      r.rect(15, 0, 1, 16, mix(c, 0xff000000, 0.2));
      r.rect(7, 0, 1, 16, mix(c, 0xff000000, 0.08));
      return r;
    }
    case T.MUD: {
      const c = hex('#786040');
      fill(r, c);
      speckle(r, hex('#584428'), 9, 91);
      r.rect(3, 6, 4, 1, hex('#98805a'));
      r.rect(9, 11, 5, 1, hex('#98805a'));
      return r;
    }
    case T.STAIRS: {
      const c = hex('#a89880');
      fill(r, c);
      for (let y = 0; y < 16; y += 4) {
        r.rect(0, y, 16, 1, lighten(c, 0.35));
        r.rect(0, y + 3, 16, 1, mix(c, 0xff000000, 0.3));
      }
      return r;
    }
    case T.CRATE: {
      const w = ramp('#c09050');
      r.rect(1, 2, 14, 13, w.m);
      r.rect(1, 2, 14, 2, w.l);
      r.line(2, 4, 13, 13, w.d);
      r.line(13, 4, 2, 13, w.d);
      r.outline(w.o);
      return r;
    }
    case T.CHAIR: {
      const w = ramp('#b87840');
      r.rect(4, 3, 8, 5, w.m);
      r.rect(4, 8, 8, 4, w.l);
      r.rect(4, 12, 2, 3, w.d);
      r.rect(10, 12, 2, 3, w.d);
      r.outline(w.o);
      return r;
    }
    case T.NEST: {
      // the Daycare's basket: a knitted blanket and two eggs
      const w = ramp('#b88848');
      const shell = ramp('#f4ecd8');
      r.oval(8, 11, 7, 4, w.m);
      r.rect(1, 9, 14, 2, w.l);
      for (let x = 2; x < 14; x += 3) r.rect(x, 11, 1, 3, w.d);
      r.rect(2, 8, 12, 2, hex('#f090a8'));
      r.oval(5.5, 5.5, 2.6, 3.4, shell.m);
      r.oval(10.5, 6, 2.4, 3, shell.m);
      r.set(4, 4, shell.l);
      r.set(9, 5, shell.l);
      r.set(6, 6, hex('#58a8d8'));
      r.set(5, 7, hex('#58a8d8'));
      r.set(11, 6, hex('#e06088'));
      r.set(10, 8, hex('#e06088'));
      r.outline(w.o);
      return r;
    }
    case T.STOOL: {
      const w = ramp('#e06078');
      r.oval(8, 8, 4.5, 3, w.m);
      r.rect(7, 10, 2, 4, hex('#888898'));
      r.outline(w.o);
      return r;
    }
    case T.MACHINE: {
      const w = ramp('#8890a8');
      r.rect(1, 4, 14, 19, w.m);
      r.rect(1, 4, 14, 2, w.l);
      r.rect(3, 7, 10, 6, hex('#283848'));
      r.rect(4, 8, 8, 4, frame ? hex('#58f098') : hex('#38c878'));
      for (let i = 0; i < 3; i++) r.rect(4 + i * 3, 16, 2, 2, hex(['#e84848', '#f8d040', '#48a8f8'][i]!));
      r.outline(w.o);
      return r;
    }
    case T.STATUE: {
      const w = ramp('#b8b8c8');
      r.rect(3, 18, 10, 5, w.d);
      r.rect(2, 17, 12, 2, w.m);
      const t = new Raster(16, 24);
      t.ball(8, 12, 4.5, 5, w);
      t.ball(8, 6, 4, 3.6, w);
      t.poly([[4, 4], [5, 0], [7, 4]], w.m);
      t.poly([[9, 4], [11, 0], [12, 4]], w.m);
      r.blit(t, 0, 0);
      r.outline(w.o);
      return r;
    }
    case T.BLOCK: {
      const w = ramp(b.wall);
      fill(r, w.m);
      r.rect(0, 0, 16, 2, w.l);
      r.rect(0, 14, 16, 2, w.o);
      r.rect(0, 0, 1, 16, w.l);
      r.rect(15, 0, 1, 16, w.d);
      r.rect(0, 7, 16, 1, w.d);
      r.rect(8, 0, 1, 7, w.d);
      r.rect(4, 8, 1, 6, w.d);
      r.rect(12, 8, 1, 6, w.d);
      return r;
    }
    case T.VOID:
      fill(r, hex('#181820'));
      return r;
    case T.HOLE: {
      fill(r, hex(b.floor));
      r.oval(8, 9, 6.5, 5, hex('#181820'));
      r.oval(8, 8, 6.5, 4.5, hex('#302838'));
      return r;
    }
    case T.CLOCK: {
      // Jerry Timemaster's grandfather clock: the pendulum swings from one frame to the other
      const w = ramp('#8a5a34');
      r.rect(3, 1, 10, 21, w.m);
      r.rect(3, 1, 10, 2, w.l);
      r.rect(12, 3, 1, 19, w.d);
      r.rect(2, 21, 12, 2, w.d);
      r.oval(8, 7, 3.8, 3.8, hex('#f4ecd8'));
      r.set(8, 4, hex('#282830'));
      r.line(8, 7, 8, 5, hex('#282830'));
      r.line(8, 7, 10, 8, hex('#282830'));
      r.rect(5, 12, 6, 8, hex('#40281c'));
      const px = frame ? 9 : 7;
      r.line(8, 12, px, 17, hex('#d8b040'));
      r.oval(px, 18, 1.4, 1.4, hex('#f8d040'));
      r.outline(w.o);
      return r;
    }
    case T.LAMP: {
      r.rect(7, 8, 2, 14, hex('#585868'));
      r.rect(5, 21, 6, 2, hex('#383848'));
      r.oval(8, 5, 4, 4, frame ? hex('#fff0a0') : hex('#f8e070'));
      r.outline(hex('#282830'));
      return r;
    }
    case T.PODIUM: {
      const w = ramp('#d8b040');
      r.rect(2, 4, 12, 11, w.m);
      r.rect(2, 4, 12, 2, w.l);
      r.rect(5, 8, 6, 4, hex('#f8f8f8'));
      r.outline(w.o);
      return r;
    }
    case T.GRAVE: {
      const w = ramp('#a0a8b0');
      r.rect(3, 4, 10, 11, w.m);
      r.oval(8, 5, 5, 3.5, w.m);
      r.rect(5, 7, 6, 1, w.d);
      r.rect(6, 9, 4, 1, w.d);
      r.outline(w.o);
      return r;
    }
    case T.CACTUS: {
      const w = ramp('#58a858');
      r.rect(6, 6, 4, 17, w.m);
      r.rect(6, 6, 1, 17, w.l);
      r.rect(2, 11, 4, 3, w.m);
      r.rect(2, 8, 3, 4, w.m);
      r.rect(10, 13, 4, 3, w.m);
      r.rect(12, 10, 2, 4, w.m);
      r.set(7, 5, hex('#f078a0'));
      r.set(8, 5, hex('#f078a0'));
      r.outline(w.o);
      return r;
    }
    case T.STUMP: {
      const w = ramp(b.trunk);
      r.blit(grassTile(b, 67), 0, 0);
      r.oval(8, 10, 4.5, 3.2, w.m);
      r.oval(8, 9.4, 3.4, 2.2, w.l);
      return r;
    }
    default:
      void oy;
      void out;
      void g;
      void shift;
      fill(r, hex('#f000f0'));
      return r;
  }
}

/** a tileset: for each tile, its one or two frames (tall tiles are 16 x 24, anchored at the bottom) */
export function buildTiles(biomeId: string): Raster[][] {
  const b = BIOMES[biomeId] ?? BIOMES.meadow!;
  const out: Raster[][] = [];
  for (let id = 0; id < TILE_COUNT; id++) {
    const frames = [draw(b, id, 0)];
    if (INFO[id]!.anim || id === T.TALL || id === T.TV || id === T.HEALER || id === T.MACHINE || id === T.LAMP || id === T.CLOCK) frames.push(draw(b, id, 1));
    out.push(frames);
  }
  return out;
}

/** what a tile with `on` stands on: -1 the biome's ground, -2 indoor floor */
export function groundUnder(id: number, biomeId: string): number {
  const on = INFO[id]!.on;
  if (on === undefined) return -1;
  const b = BIOMES[biomeId] ?? BIOMES.meadow!;
  if (on === -1) return b.ground;
  if (on === -2) return b.ground === T.GRASS ? T.FLOOR : b.ground;
  return on;
}

// ------------------------------------------------------------------ buildings

export interface BuildingKind {
  /** size in tiles */
  w: number;
  h: number;
  wall: string;
  roof: string;
  sign?: 'paw' | 'bag' | 'star' | 'flask' | 'tie' | 'crown' | 'mail' | 'none';
  /** door column from the left (tiles) */
  door: number;
  tall?: boolean;
}

export const BUILDINGS: Record<string, BuildingKind> = {
  house: { w: 4, h: 3, wall: '#f0e0c0', roof: '#c85840', door: 1 },
  house2: { w: 4, h: 3, wall: '#e0e8f0', roof: '#4878b8', door: 2 },
  house3: { w: 5, h: 3, wall: '#f0d8d0', roof: '#688848', door: 2 },
  care: { w: 5, h: 4, wall: '#fff0f4', roof: '#f06890', sign: 'paw', door: 2 },
  shop: { w: 4, h: 3, wall: '#e8f0f8', roof: '#3888d8', sign: 'bag', door: 1 },
  hall: { w: 6, h: 4, wall: '#e8e0d0', roof: '#806898', sign: 'star', door: 2 },
  lab: { w: 6, h: 4, wall: '#f0f0f0', roof: '#58a8a0', sign: 'flask', door: 2 },
  office: { w: 7, h: 6, wall: '#c8d0e0', roof: '#485878', sign: 'tie', door: 3, tall: true },
  gate: { w: 6, h: 4, wall: '#e8d8a8', roof: '#c89020', sign: 'crown', door: 2 },
  hut: { w: 3, h: 3, wall: '#d8b888', roof: '#a87840', door: 1 },
  post: { w: 4, h: 3, wall: '#f0e8d8', roof: '#b84848', sign: 'mail', door: 1 },
  cavedoor: { w: 3, h: 2, wall: '#807060', roof: '#807060', door: 1 },
};

function signIcon(r: Raster, kind: string, cx: number, cy: number): void {
  const w = hex('#f8f8f8');
  r.rect(cx - 7, cy - 6, 14, 12, hex('#383848'));
  r.rect(cx - 6, cy - 5, 12, 10, w);
  switch (kind) {
    case 'paw': {
      const c = hex('#e84878');
      r.oval(cx, cy + 1.5, 2.6, 2.2, c);
      for (const dx of [-3, 0, 3]) r.oval(cx + dx, cy - 2.4, 1.1, 1.2, c);
      break;
    }
    case 'bag': {
      const c = hex('#3878c8');
      r.rect(cx - 3, cy - 1, 7, 5, c);
      r.rect(cx - 2, cy - 3, 1, 2, c);
      r.rect(cx + 2, cy - 3, 1, 2, c);
      r.rect(cx - 2, cy - 4, 5, 1, c);
      break;
    }
    case 'star': {
      const pts: [number, number][] = [];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const rr = i % 2 ? 1.8 : 4.4;
        pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
      }
      r.poly(pts, hex('#e8a818'));
      break;
    }
    case 'flask': {
      const c = hex('#38a898');
      r.rect(cx - 1, cy - 4, 2, 3, c);
      r.poly([[cx - 1, cy - 1], [cx + 1, cy - 1], [cx + 4, cy + 4], [cx - 4, cy + 4]], c);
      break;
    }
    case 'tie': {
      const c = hex('#c03040');
      r.poly([[cx - 1.5, cy - 4], [cx + 1.5, cy - 4], [cx + 1, cy - 2], [cx - 1, cy - 2]], c);
      r.poly([[cx - 1, cy - 2], [cx + 1, cy - 2], [cx + 2.2, cy + 3], [cx, cy + 4.5], [cx - 2.2, cy + 3]], c);
      break;
    }
    case 'crown': {
      const c = hex('#e8a818');
      r.poly([[cx - 4, cy + 3], [cx - 4, cy - 3], [cx - 2, cy], [cx, cy - 4], [cx + 2, cy], [cx + 4, cy - 3], [cx + 4, cy + 3]], c);
      break;
    }
    case 'mail': {
      const c = hex('#c84848');
      r.rect(cx - 4, cy - 2, 9, 6, c);
      r.line(cx - 4, cy - 2, cx, cy + 1, w);
      r.line(cx + 4, cy - 2, cx, cy + 1, w);
      break;
    }
    default:
      break;
  }
}

/** a whole building as one picture; its bottom row lines up with its bottom row of tiles */
export function drawBuilding(kind: string): Raster {
  if (kind === 'cavedoor') return drawCaveDoor();
  const k = BUILDINGS[kind] ?? BUILDINGS.house!;
  const W = k.w * 16;
  const Hh = k.h * 16;
  const r = new Raster(W, Hh);
  const wall = ramp(k.wall);
  const roof = ramp(k.roof);
  const roofH = k.tall ? 12 : Math.round(Hh * 0.46);
  // walls
  r.rect(1, roofH - 2, W - 2, Hh - roofH + 2, wall.m);
  r.rect(1, roofH - 2, 2, Hh - roofH + 2, wall.l);
  r.rect(W - 3, roofH - 2, 2, Hh - roofH + 2, wall.d);
  for (let y = roofH + 6; y < Hh - 2; y += 6) r.rect(3, y, W - 6, 1, mix(wall.m, wall.d, 0.5));
  r.rect(1, Hh - 3, W - 2, 3, mix(wall.d, hex('#605040'), 0.5));
  if (k.tall) {
    // an office block: rows of windows
    for (let y = 16; y < Hh - 22; y += 14)
      for (let x = 6; x < W - 12; x += 13) {
        r.rect(x, y, 9, 9, hex('#384868'));
        r.rect(x + 1, y + 1, 7, 7, hex('#98d0f0'));
        r.rect(x + 1, y + 1, 3, 3, hex('#d8f0ff'));
      }
    r.rect(0, 0, W, roofH, roof.m);
    r.rect(0, 0, W, 3, roof.l);
    r.rect(0, roofH - 2, W, 2, roof.o);
  } else {
    // pitched roof with shingle rows
    r.poly([[0, roofH], [6, 2], [W - 6, 2], [W, roofH]], roof.m);
    for (let y = 6; y < roofH; y += 5) {
      const inset = Math.max(0, 6 - (y - 2) * (6 / (roofH - 2)));
      r.rect(Math.ceil(inset), y, W - Math.ceil(inset) * 2, 1, roof.d);
      for (let x = Math.ceil(inset) + ((y / 5) % 2 ? 3 : 7); x < W - inset - 2; x += 8) r.set(x, y + 2, roof.d);
    }
    r.poly([[6, 2], [W - 6, 2], [W - 7, 4], [7, 4]], roof.l);
    r.rect(0, roofH - 1, W, 2, roof.o);
    // windows
    const wy = roofH + 6;
    for (let t = 0; t < k.w; t++) {
      if (t === k.door) continue;
      const x = t * 16 + 4;
      r.rect(x, wy, 9, 8, hex('#584838'));
      r.rect(x + 1, wy + 1, 7, 6, hex('#a8d8f8'));
      r.rect(x + 1, wy + 1, 3, 2, hex('#e0f4ff'));
      r.rect(x + 4, wy + 1, 1, 6, hex('#584838'));
    }
  }
  // door
  const dx = k.door * 16 + 2;
  r.rect(dx, Hh - 16, 12, 16, hex('#483828'));
  r.rect(dx + 1, Hh - 15, 10, 15, kind === 'care' ? hex('#f8a0b8') : kind === 'shop' ? hex('#78b8f0') : hex('#a06838'));
  r.rect(dx + 1, Hh - 15, 10, 2, hex('#f8f8f8'));
  r.set(dx + 9, Hh - 7, hex('#f8d040'));
  r.rect(dx - 1, Hh - 1, 14, 1, hex('#787068'));
  if (k.sign && k.sign !== 'none') signIcon(r, k.sign, k.door * 16 + 8 + (k.w > 4 ? 22 : 0), roofH + (k.tall ? 5 : -7));
  r.outline(hex('#302830'));
  return r;
}

/** small things on the ground: a gift bag (items) and a hole where one was */
export function drawGiftBag(): Raster {
  const r = new Raster(16, 16);
  const c = ramp('#e85868');
  r.rect(4, 6, 8, 8, c.m);
  r.rect(4, 6, 2, 8, c.l);
  r.rect(7, 6, 2, 8, hex('#f8e070'));
  r.rect(4, 9, 8, 1, hex('#f8e070'));
  r.poly([[8, 6], [5, 3], [6, 6]], hex('#f8e070'));
  r.poly([[8, 6], [11, 3], [10, 6]], hex('#f8e070'));
  r.outline(c.o);
  return r;
}

export function drawCaveDoor(): Raster {
  const r = new Raster(48, 32);
  const rk = ramp('#807060');
  r.ball(24, 20, 23, 17, rk);
  r.ball(10, 24, 9, 9, rk);
  r.ball(38, 24, 9, 9, rk);
  r.ball(24, 24, 8.5, 12, { o: hex('#181018'), d: hex('#181018'), m: hex('#282030'), l: hex('#282030') });
  r.rect(0, 31, 48, 1, 0);
  r.outline(rk.o);
  return r;
}
