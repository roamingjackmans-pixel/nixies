// The map of the Greater Fernwick Area, drawn small for the Nixipedia's "Where" page: land along the road you travel,
// towns, routes and caves, with the places a Nixie lives flashing.
import { BIOMES } from '../art/tiles';
import { rect, text, tiny, type Ctx } from '../engine/gfx';
import { REGION, roads } from '../world/habitat';
import { getMap } from '../world/maps';

/** the size of the map, in pixels */
export const REGION_W = 130;
export const REGION_H = 128;

const CELL_W = 20;
const CELL_H = 9.5;

/** the middle of a place on the map, from the map's top-left corner */
export function placeAt(area: string): [number, number] {
  const p = REGION[area]!;
  return [15 + p.x * CELL_W, Math.round(121 - p.y * CELL_H)];
}

const groundOf = new Map<string, string>();
/** the colour of the ground at a place: its map's own grass, sand, snow or ash */
export function ground(area: string): string {
  let c = groundOf.get(area);
  if (c) return c;
  const m = getMap(area);
  const b = BIOMES[m.biome] ?? BIOMES.meadow!;
  c = m.biome === 'desert' || m.biome === 'beach' ? b.path : m.biome === 'cave' || m.biome === 'icecave' ? b.rock : m.biome === 'city' ? '#a8b0a8' : b.grass;
  groundOf.set(area, c);
  return c;
}

export interface RegionOpts {
  /** places that flash: where the Nixie lives */
  flash: string[];
  /** the place picked in the list: it gets the arrow */
  pick?: string;
  /** where the player is */
  here?: string | null;
  t: number;
  /** the key's FOUND line (the Nixipedia's Where page; the pause menu's Map has nothing flashing) */
  found?: boolean;
}

export function drawRegion(c: Ctx, ox: number, oy: number, o: RegionOpts): void {
  // the sea
  rect(c, ox, oy, REGION_W, REGION_H, '#4888d0');
  for (let y = 3; y < REGION_H; y += 9) for (let x = (y % 2 ? 4 : 14) + (Math.floor(o.t / 600) % 2); x < REGION_W - 4; x += 22) rect(c, ox + x, oy + y, 4, 1, '#68a8e8');
  const ids = Object.keys(REGION);
  // the shore, then the land, coloured by what is there
  for (const id of ids) {
    const [x, y] = placeAt(id);
    rect(c, ox + x - 12, oy + y - 7, 25, 15, '#f0e4b0');
  }
  for (const id of ids) {
    const [x, y] = placeAt(id);
    rect(c, ox + x - 11, oy + y - 6, 23, 13, ground(id));
  }
  // the road
  for (const [a, b] of roads()) {
    const [ax, ay] = placeAt(a);
    const [bx, by] = placeAt(b);
    rect(c, ox + Math.min(ax, bx) - 1, oy + Math.min(ay, by) - 1, Math.abs(ax - bx) + 2, Math.abs(ay - by) + 2, '#f8ecc0');
  }
  const on = Math.floor(o.t / 320) % 2 === 0;
  for (const id of ids) {
    const [px, py] = placeAt(id);
    const x = ox + px;
    const y = oy + py;
    const lives = o.flash.includes(id);
    if (lives) {
      // a ring that pulses, so the place stands out whatever is under it
      rect(c, x - 6, y - 6, 13, 13, on ? '#f8d040' : '#ffffff');
      rect(c, x - 5, y - 5, 11, 11, on ? '#e04848' : '#f8d040');
    }
    drawPlace(c, id, ox, oy, lives && on);
  }
  if (o.pick && REGION[o.pick]) {
    const [px, py] = placeAt(o.pick);
    text(c, '▼', ox + px - 2, oy + py - 13 + (on ? 0 : 1), { color: '#ffffff', shadow: '#282030' });
  }
  if (o.here && REGION[o.here]) {
    const [px, py] = placeAt(o.here);
    rect(c, ox + px + 4, oy + py - 8, 5, 5, '#ffffff');
    rect(c, ox + px + 5, oy + py - 7, 3, 3, '#e04890');
  }
  // the key, out at sea in the west
  if (o.found !== false) {
    rect(c, ox + 4, oy + 30, 7, 7, '#f8d040');
    rect(c, ox + 5, oy + 31, 5, 5, '#e04848');
    tiny(c, 'FOUND', ox + 14, oy + 31, '#ffffff');
  }
  rect(c, ox + 5, oy + 41, 5, 5, '#ffffff');
  rect(c, ox + 6, oy + 42, 3, 3, '#e04890');
  tiny(c, 'YOU', ox + 14, oy + 41, '#ffffff');
  // north is up
  text(c, '▲', ox + 5, oy + 3, { color: '#ffffff' });
  tiny(c, 'N', ox + 6, oy + 11, '#ffffff');
}

/** one place's mark on the map: a house, a cave mouth, or a patch of grass (`lit`: the patch flashes white) */
export function drawPlace(c: Ctx, id: string, ox: number, oy: number, lit = false): void {
  const [px, py] = placeAt(id);
  const x = ox + px;
  const y = oy + py;
  const kind = REGION[id]!.kind;
  if (kind === 'town') {
    rect(c, x - 4, y - 4, 9, 9, '#403028');
    rect(c, x - 3, y - 3, 7, 3, '#d84838');
    rect(c, x - 3, y, 7, 4, '#f8f0e0');
    rect(c, x - 1, y + 1, 2, 3, '#806040');
  } else if (kind === 'cave') {
    rect(c, x - 4, y - 3, 9, 7, '#383040');
    rect(c, x - 3, y - 2, 7, 5, '#807088');
    rect(c, x - 1, y, 3, 3, '#181018');
  } else {
    rect(c, x - 3, y - 3, 7, 7, '#806838');
    rect(c, x - 2, y - 2, 5, 5, lit ? '#ffffff' : '#58a040');
    rect(c, x - 1, y - 1, 1, 2, '#307028');
    rect(c, x + 1, y, 1, 2, '#307028');
  }
}
