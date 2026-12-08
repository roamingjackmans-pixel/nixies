// The pieces a Nixie is built from: a pen that draws in a 64 x 64 space with the feet at y = 59, and the shared
// heads, faces, ears, head-tops, tails, things on the back, coat patterns and little extras. The body plans that
// put them together are in nixieart.ts.
import type { ArtRecipe } from '../game/types';
import { BLACK, Raster, WHITEC, hex, lighten, mix, rgb, type Col, type Ramp } from './raster';

export const GY = 59;
export const PINK = hex('#f890a8');
const SHADOW = rgb(20, 20, 40, 70);
const GOLD = hex('#f8d030');
const FLAME_O = hex('#c03010');
const FLAME_M = hex('#f87820');
const FLAME_L = hex('#f8e060');
const CLAW = hex('#f4f0e0');

export class Pen {
  out: Raster;
  l: Raster;
  sx: number;
  sy: number;
  flip: boolean;
  cx: number;
  /** how far everything drawn is raised off the ground (a hop, a leap); the shadow is drawn before it is set */
  lift = 0;
  /** the layers under the one being drawn on (a part is drawn on a layer of its own) */
  private under: Raster[] = [];
  constructor(size: number, sx: number, sy: number, flip: boolean) {
    this.out = new Raster(size, size);
    this.l = this.out;
    this.sx = sx;
    this.sy = sy;
    this.flip = flip;
    this.cx = size / 2;
  }
  get gy(): number {
    return this.out.h - Math.round(5 * (this.out.h / 64));
  }
  X(x: number): number {
    return this.cx + (x - 32) * this.sx * (this.flip ? -1 : 1);
  }
  Y(y: number): number {
    return this.gy + (y - GY - this.lift) * this.sy;
  }
  ball(x: number, y: number, rx: number, ry: number, r: Ramp, k = 1): void {
    this.l.ball(this.X(x), this.Y(y), Math.max(0.8, rx * this.sx), Math.max(0.8, ry * this.sy), r, k);
  }
  /** something is drawn here already: on this part, or on anything under it */
  private has(x: number, y: number): boolean {
    if (this.l.get(x, y)) return true;
    for (const r of this.under) if (r.get(x, y)) return true;
    return false;
  }
  /** over: only where something is drawn already (a marking on the coat) */
  oval(x: number, y: number, rx: number, ry: number, c: Col, over = false): void {
    const X = this.X(x);
    const Y = this.Y(y);
    const RX = Math.max(0.6, rx * this.sx);
    const RY = Math.max(0.6, ry * this.sy);
    if (!over) {
      this.l.oval(X, Y, RX, RY, c);
      return;
    }
    for (let yy = Math.floor(Y - RY); yy <= Math.ceil(Y + RY); yy++)
      for (let xx = Math.floor(X - RX); xx <= Math.ceil(X + RX); xx++) {
        const dx = (xx + 0.5 - X) / RX;
        const dy = (yy + 0.5 - Y) / RY;
        if (dx * dx + dy * dy <= 1 && this.has(xx, yy)) this.l.set(xx, yy, c);
      }
  }
  limb(x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, c: Col): void {
    this.l.limb(this.X(x0), this.Y(y0), this.X(x1), this.Y(y1), Math.max(0.6, r0 * this.sx), Math.max(0.6, r1 * this.sx), c);
  }
  curve(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, r0: number, r1: number, c: Col): void {
    this.l.curve(this.X(x0), this.Y(y0), this.X(cx), this.Y(cy), this.X(x1), this.Y(y1), Math.max(0.6, r0 * this.sx), Math.max(0.5, r1 * this.sx), c);
  }
  poly(pts: [number, number][], c: Col): void {
    this.l.poly(pts.map(([x, y]) => [this.X(x), this.Y(y)] as [number, number]), c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: Col): void {
    this.l.line(Math.round(this.X(x0)), Math.round(this.Y(y0)), Math.round(this.X(x1)), Math.round(this.Y(y1)), c);
  }
  dot(x: number, y: number, c: Col): void {
    this.l.set(Math.round(this.X(x)), Math.round(this.Y(y)), c);
  }
  over(x: number, y: number, c: Col): void {
    const X = Math.round(this.X(x));
    const Y = Math.round(this.Y(y));
    if (this.has(X, Y)) this.l.set(X, Y, c);
  }
  bevel(r: Ramp, depth = 1): void {
    this.l.bevel(r, depth);
  }
  /** draw a separately outlined part */
  part(r: Ramp | Col | null, fn: () => void, mode: 'full' | 'outer' = 'full'): void {
    const prev = this.l;
    const o = r === null ? null : typeof r === 'number' ? r : r.o;
    const lite = r !== null && typeof r !== 'number' ? mix(r.o, r.d, 0.45) : undefined;
    this.under.push(prev);
    prev.part(o, (layer) => {
      this.l = layer;
      fn();
    }, mode, lite);
    this.under.pop();
    this.l = prev;
  }
  /** whatever fn draws only lands on pixels the current part already has */
  masked(fn: () => void): void {
    const prev = this.l;
    const tmp = new Raster(prev.w, prev.h);
    this.under.push(prev);
    this.l = tmp;
    fn();
    this.under.pop();
    this.l = prev;
    for (let i = 0; i < tmp.px.length; i++) if (tmp.px[i] && prev.px[i]) prev.px[i] = tmp.px[i]!;
  }
}

export interface K {
  p: Pen;
  a: ArtRecipe;
  /** 1 baby, 2 adolescent, 3 grown */
  age: number;
  /** main, secondary, accent */
  c1: Ramp;
  c2: Ramp;
  c3: Ramp;
  eyeCol: Col;
  back: boolean;
  small: boolean;
  /** marks, split into a set */
  m: Set<string>;
  rnd: () => number;
}

export function shadow(k: K, w: number): void {
  k.p.part(null, () => k.p.oval(32, GY + 0.5, w, 2.2, SHADOW));
}

// ------------------------------------------------------------------ coat patterns

/** paint the coat pattern over the shape just drawn (call inside the same part) */
export function pattern(k: K, cx: number, cy: number, rx: number, ry: number, head = false): void {
  const p = k.p;
  if (k.small) return;
  const m = k.m;
  p.masked(() => {
    if (m.has('stripes')) {
      const n = head ? 1 : 2;
      for (let i = -n; i <= n; i++) {
        const y = cy + (i * ry * 0.72) / (n + 0.4) - (head ? ry * 0.45 : 0);
        for (const s of [-1, 1]) {
          if (head && i === 0 && s === 1) continue;
          p.poly([[cx + s * (rx + 1), y - 1.5], [cx + s * (rx + 1), y + 1.5], [cx + s * rx * (head ? 0.5 : 0.3), y + 0.4]], k.c2.d);
        }
      }
      if (head) p.poly([[cx - 1.4, cy - ry - 1], [cx + 1.4, cy - ry - 1], [cx, cy - ry * 0.45]], k.c2.d);
    }
    if (m.has('rosettes') || m.has('spots')) {
      const n = head ? 3 : Math.round(4 + rx * ry * 0.035);
      for (let i = 0; i < n; i++) {
        const a = k.rnd() * Math.PI * 2;
        const d = 0.35 + k.rnd() * 0.5;
        const x = cx + Math.cos(a) * rx * d;
        const y = head ? cy - ry * (0.35 + k.rnd() * 0.5) : cy + Math.sin(a) * ry * d;
        // the forehead diamond stays clean: a spot beside it looked like a smudge leaking out of it
        if (head && (m.has('diamonds') || (m.has('diamond') && Math.abs(x - cx) < 6.5))) continue;
        if (m.has('rosettes')) {
          p.oval(x, y, 2.1, 1.8, k.c2.d);
          p.oval(x + 0.2, y + 0.2, 1, 0.8, k.c2.m);
        } else p.oval(x, y, 1.4 + k.rnd(), 1.2 + k.rnd() * 0.8, k.c2.m);
      }
    }
    if (m.has('diamonds')) {
      // small diamonds of the accent colour, a rattlesnake's pattern, in place of the head's spots: on the face they
      // sit clear of the eyes and the forehead, on the back of the head and on the body they are scattered about
      // (only a face seen straight on has room for two beside the forehead diamond; a smaller head gets fewer)
      const at: [number, number][] = head
        ? k.back
          ? ([[-0.5, -0.55], [0.4, 0.22], [0.15, -0.68], [-0.38, 0.45], [0.62, -0.3], [-0.68, 0.05], [-0.1, -0.12]] as [number, number][]).slice(0, Math.max(3, Math.min(7, Math.round((rx * ry) / 22))))
          : k.a.plan === 'pup' ? [[-0.56, -0.6], [0.56, -0.6]] : []
        : ([[-0.55, -0.35], [0.5, -0.45], [0, 0.05], [-0.6, 0.45], [0.55, 0.4], [-0.05, -0.62], [-0.1, 0.62], [0.85, 0]] as [number, number][]).slice(0, Math.max(5, Math.min(8, Math.round((rx * ry) / 18))));
      for (const [ax, ay] of at) {
        const x = cx + ax * rx + (k.rnd() - 0.5);
        const y = cy + ay * ry + (k.rnd() - 0.5);
        p.poly([[x, y - 2.3], [x + 1.7, y], [x, y + 2.3], [x - 1.7, y]], k.c3.d);
      }
    }
    if (m.has('speckle')) {
      for (let i = 0; i < (head ? 5 : 10); i++) {
        const a = k.rnd() * Math.PI * 2;
        const d = k.rnd() * 0.85;
        p.dot(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d - (head ? ry * 0.2 : 0), k.c1.h ?? k.c1.l);
      }
    }
    if (m.has('scales') && !head) {
      for (let y = cy - ry; y < cy + ry; y += 3)
        for (let x = cx - rx + ((Math.round(y) % 2) ? 2 : 0); x < cx + rx; x += 4) {
          p.dot(x, y, k.c1.d);
          p.dot(x + 1, y + 1, k.c1.d);
          p.dot(x + 2, y, k.c1.d);
        }
    }
    if (m.has('patches')) {
      p.oval(cx - rx * 0.55, cy - ry * 0.5, rx * 0.5, ry * 0.5, k.c2.m);
      if (!head) p.oval(cx + rx * 0.6, cy + ry * 0.35, rx * 0.45, ry * 0.5, k.c2.m);
    }
    if (m.has('bands') && !head) for (let i = -1; i <= 1; i += 2) p.oval(cx, cy + i * ry * 0.4, rx * 1.2, 1.7, k.c3.m);
    if (m.has('saddle') && !head) p.oval(cx, cy - ry * 0.75, rx * 0.8, ry * 0.55, k.c2.m);
  });
}

/** a lit ball with the coat pattern on it, as one outlined part */
export function coat(k: K, x: number, y: number, rx: number, ry: number, r: Ramp = k.c1, mode: 'full' | 'outer' = 'full', pat = true): void {
  k.p.part(r, () => {
    k.p.ball(x, y, rx, ry, r);
    if (pat && r === k.c1) pattern(k, x, y, rx, ry);
  }, mode);
}

/** the pale belly, with plate lines for scaly things */
export function belly(k: K, x: number, y: number, rx: number, ry: number): void {
  if (k.back) return;
  const p = k.p;
  if (!(k.m.has('belly') || k.m.has('plates') || k.m.has('bib'))) return;
  if (k.m.has('bib')) {
    p.part(null, () => p.oval(x, y - ry * 0.55, rx * 0.8, ry * 0.5, k.c2.l, true), 'outer');
    return;
  }
  p.part(null, () => {
    p.oval(x, y, rx, ry, k.c2.l, true);
    p.oval(x + rx * 0.35, y + ry * 0.3, rx * 0.6, ry * 0.6, k.c2.m, true);
    p.oval(x - rx * 0.1, y - ry * 0.05, rx * 0.85, ry * 0.85, k.c2.l, true);
    if (k.m.has('plates') && !k.small) for (let yy = y - ry + 3; yy < y + ry - 1; yy += 3.4) p.masked(() => p.line(x - rx, yy, x + rx, yy + 0.4, k.c2.d));
  }, 'outer');
}

/** a tuft of fur: a little spike pointing along (dx, dy) */
export function tuft(k: K, x: number, y: number, dx: number, dy: number, r: Ramp, w = 2.4): void {
  const p = k.p;
  const nx = -dy;
  const ny = dx;
  const len = Math.hypot(dx, dy) || 1;
  p.part(r, () => p.poly([[x + (nx / len) * w, y + (ny / len) * w], [x - (nx / len) * w, y - (ny / len) * w], [x + dx, y + dy]], r.m), 'outer');
}

/** a foot or hand: a ball with toe lines, and claws when asked */
export function paw(k: K, x: number, y: number, rx: number, ry: number, r: Ramp, claws = false, dir = 1): void {
  const p = k.p;
  p.part(r, () => {
    p.ball(x, y, rx, ry, r);
    if (!k.small && rx >= 3.4) {
      p.over(x - rx * 0.33, y + ry * 0.55, r.o);
      p.over(x + rx * 0.33, y + ry * 0.55, r.o);
    }
  });
  if (claws && !k.small) {
    p.part(hex('#807868'), () => {
      for (const t of [-0.6, 0, 0.6]) p.poly([[x + t * rx - 0.9, y + ry * 0.5 * dir], [x + t * rx + 0.9, y + ry * 0.5 * dir], [x + t * rx * 1.25, y + (ry + 2.3) * dir]], CLAW);
    }, 'outer');
  }
}

// ------------------------------------------------------------------ faces

export function eye(k: K, x: number, y: number, kind: string, sz: number, left: boolean): void {
  const p = k.p;
  if (k.small) {
    p.oval(x, y, 1.5 * sz, 1.9 * sz, BLACK);
    return;
  }
  const inner = left ? 1 : -1;
  switch (kind) {
    case 'dot':
      p.oval(x, y, 1.3 * sz, 1.5 * sz, BLACK);
      break;
    case 'bead':
      p.oval(x, y, 1.8 * sz, 2.2 * sz, BLACK);
      p.dot(x - 0.6, y - 1, WHITEC);
      break;
    case 'sparkle':
      p.oval(x, y, 3.4 * sz, 4 * sz, BLACK);
      p.oval(x, y + 0.5 * sz, 2.6 * sz, 3.1 * sz, k.eyeCol);
      p.oval(x, y + 1.9 * sz, 1.8 * sz, 1.2 * sz, lighten(k.eyeCol, 0.45));
      p.oval(x, y + 0.2 * sz, 1.3 * sz, 1.8 * sz, BLACK);
      p.oval(x - 1.1 * sz, y - 1.7 * sz, 1.3, 1.3, WHITEC);
      p.dot(x + 1.4 * sz, y + 1.8 * sz, WHITEC);
      break;
    case 'sleepy':
      p.line(x - 2.2 * sz, y, x + 2.2 * sz, y, BLACK);
      p.dot(x - 2.6 * sz, y - 0.7, BLACK);
      p.dot(x + 2.6 * sz, y - 0.7, BLACK);
      p.dot(x - 1, y + 1, BLACK);
      p.dot(x + 1, y + 1, BLACK);
      break;
    case 'happy':
      p.line(x - 2.2 * sz, y + 0.8, x, y - 1.4, BLACK);
      p.line(x, y - 1.4, x + 2.2 * sz, y + 0.8, BLACK);
      break;
    case 'tired':
      p.oval(x, y, 2.6 * sz, 3 * sz, BLACK);
      p.oval(x, y + 0.8 * sz, 1.7 * sz, 1.8 * sz, k.eyeCol);
      p.oval(x, y + 0.6 * sz, 0.9, 1.1, BLACK);
      p.poly([[x - 3.6 * sz, y - 3.8 * sz], [x + 3.6 * sz, y - 3.8 * sz], [x + 3.6 * sz, y - 0.7 * sz], [x - 3.6 * sz, y - 0.7 * sz]], k.c1.d);
      p.line(x - 3 * sz, y - 0.6 * sz, x + 3 * sz, y - 0.6 * sz, BLACK);
      p.line(x - 2 * sz, y + 3.8 * sz, x + 1.5 * sz, y + 3.8 * sz, k.c1.d);
      break;
    case 'angry':
      p.oval(x, y, 2.7 * sz, 3.1 * sz, BLACK);
      p.oval(x, y + 0.8 * sz, 1.9 * sz, 2 * sz, k.eyeCol);
      p.oval(x, y + 0.6 * sz, 1, 1.3, BLACK);
      p.dot(x - 0.9, y - 0.4, WHITEC);
      p.poly([[x - 3.9 * sz * inner, y - 4.6 * sz], [x + 3.9 * sz * inner, y - 4.6 * sz], [x + 3.9 * sz * inner, y - 0.5 * sz], [x - 3.9 * sz * inner, y - 3.3 * sz]], k.c1.m);
      p.line(x - 3.4 * sz * inner, y - 3.3 * sz, x + 3.4 * sz * inner, y - 0.6 * sz, BLACK);
      p.line(x - 3.4 * sz * inner, y - 4.3 * sz, x + 3.4 * sz * inner, y - 1.6 * sz, BLACK);
      break;
    case 'fierce': {
      // an almond eye under a heavy slanted brow
      p.poly([[x - 3.4 * sz * inner, y - 2.6 * sz], [x + 3.2 * sz * inner, y + 0.2 * sz], [x + 2.4 * sz * inner, y + 2.2 * sz], [x - 2.6 * sz * inner, y + 1.8 * sz]], BLACK);
      p.poly([[x - 2.4 * sz * inner, y - 1.1 * sz], [x + 2 * sz * inner, y + 0.7 * sz], [x + 1.6 * sz * inner, y + 1.4 * sz], [x - 1.9 * sz * inner, y + 1 * sz]], WHITEC);
      p.oval(x + 0.2 * inner, y + 0.4 * sz, 1.1 * sz, 1.2 * sz, k.eyeCol);
      p.dot(x + 0.2 * inner, y + 0.5 * sz, BLACK);
      p.line(x - 3.8 * sz * inner, y - 3.4 * sz, x + 3.4 * sz * inner, y - 0.6 * sz, BLACK);
      break;
    }
    case 'slit':
      p.oval(x, y, 2.7 * sz, 3.1 * sz, BLACK);
      p.oval(x, y, 2 * sz, 2.4 * sz, k.eyeCol);
      p.line(x, y - 2.1 * sz, x, y + 2.1 * sz, BLACK);
      p.dot(x - 1, y - 1.2, WHITEC);
      break;
    case 'wide':
      p.oval(x, y, 3.2 * sz, 3.4 * sz, BLACK);
      p.oval(x, y, 2.4 * sz, 2.6 * sz, WHITEC);
      p.oval(x + (left ? 0.6 : -0.6), y + 0.2, 1, 1, BLACK);
      break;
    case 'bug':
      p.oval(x, y, 3.2 * sz, 3.8 * sz, BLACK);
      p.oval(x, y, 2.4 * sz, 3 * sz, k.eyeCol);
      p.oval(x - 0.8, y - 1.2, 1, 1.3, lighten(k.eyeCol, 0.6));
      p.dot(x + 0.8, y + 1.4, mix(k.eyeCol, BLACK, 0.4));
      break;
    default: // 'big'
      p.oval(x, y, 2.9 * sz, 3.5 * sz, BLACK);
      p.oval(x, y + 0.6 * sz, 2.1 * sz, 2.6 * sz, k.eyeCol);
      p.oval(x, y + 0.3 * sz, 1.1 * sz, 1.6 * sz, BLACK);
      p.oval(x - 0.9 * sz, y - 1.5 * sz, 1.1, 1.1, WHITEC);
      p.dot(x + 1.1 * sz, y + 1.7 * sz, WHITEC);
  }
}

function eyeKind(k: K): string {
  return k.a.eyes ?? (k.age >= 3 ? 'fierce' : 'big');
}

export function mouth(k: K, fx: number, my: number): void {
  const p = k.p;
  switch (k.a.mouth ?? 'smile') {
    case 'smile':
      p.dot(fx - 1.5, my, BLACK);
      p.dot(fx - 0.5, my + 0.8, BLACK);
      p.dot(fx + 0.5, my + 0.8, BLACK);
      p.dot(fx + 1.5, my, BLACK);
      break;
    case 'cat':
      p.dot(fx, my - 0.6, BLACK);
      p.dot(fx - 1, my + 0.5, BLACK);
      p.dot(fx - 2, my - 0.2, BLACK);
      p.dot(fx + 1, my + 0.5, BLACK);
      p.dot(fx + 2, my - 0.2, BLACK);
      break;
    case 'open':
      p.oval(fx, my + 0.6, 2.2, 2, BLACK);
      p.oval(fx, my + 1.5, 1.3, 0.9, PINK);
      break;
    case 'kitty':
      p.dot(fx - 1.5, my - 0.4, BLACK);
      p.dot(fx + 1.5, my - 0.4, BLACK);
      p.dot(fx - 2.5, my - 1.1, BLACK);
      p.dot(fx + 2.5, my - 1.1, BLACK);
      p.oval(fx, my + 0.9, 1.6, 1.5, BLACK);
      p.oval(fx, my + 1.4, 1, 0.8, PINK);
      break;
    case 'fang':
      p.line(fx - 2.4, my, fx + 2.4, my, BLACK);
      p.dot(fx - 1.6, my + 1, WHITEC);
      p.dot(fx + 1.6, my + 1, WHITEC);
      p.dot(fx - 1.6, my + 2, WHITEC);
      p.dot(fx + 1.6, my + 2, WHITEC);
      break;
    case 'teeth':
      p.poly([[fx - 4, my - 0.8], [fx + 4, my - 0.8], [fx + 3, my + 2.4], [fx - 3, my + 2.4]], BLACK);
      p.line(fx - 2.8, my, fx + 2.8, my, WHITEC);
      p.dot(fx - 1.8, my + 1, WHITEC);
      p.dot(fx, my + 1, WHITEC);
      p.dot(fx + 1.8, my + 1, WHITEC);
      break;
    case 'frown':
      p.dot(fx - 1.5, my + 0.8, BLACK);
      p.dot(fx - 0.5, my, BLACK);
      p.dot(fx + 0.5, my, BLACK);
      p.dot(fx + 1.5, my + 0.8, BLACK);
      break;
    case 'o':
      p.oval(fx, my + 0.4, 1.2, 1.3, BLACK);
      break;
    case 'tongue':
      p.line(fx - 1.6, my, fx + 1.6, my, BLACK);
      p.oval(fx + 0.4, my + 1.5, 1.1, 1.3, PINK);
      break;
    case 'smirk':
      p.line(fx - 1.5, my + 0.5, fx + 1.5, my + 0.5, BLACK);
      p.dot(fx + 2.4, my - 0.4, BLACK);
      break;
    case 'tusk':
      p.line(fx - 2.6, my, fx + 2.6, my, BLACK);
      p.limb(fx - 3, my + 0.4, fx - 3.8, my - 3, 0.9, 0.5, WHITEC);
      p.limb(fx + 3, my + 0.4, fx + 3.8, my - 3, 0.9, 0.5, WHITEC);
      break;
    default:
      break;
  }
}

/** eyes, cheeks, whiskers and mouth around (fx, fy); spread is half the distance between the eyes */
export function face(k: K, fx: number, fy: number, spread: number, sz = 1, mouthY?: number): void {
  if (k.back) return;
  const p = k.p;
  const kind = eyeKind(k);
  const cute = k.age === 1 || kind === 'sparkle' || kind === 'happy';
  p.part(null, () => {
    if (kind === 'cyclops') {
      p.oval(fx, fy - 1, 4.6 * sz, 4.8 * sz, BLACK);
      p.oval(fx, fy - 1, 3.7 * sz, 3.9 * sz, WHITEC);
      p.oval(fx, fy - 0.6, 2.2 * sz, 2.4 * sz, k.eyeCol);
      p.oval(fx, fy - 0.6, 1.1 * sz, 1.3 * sz, BLACK);
      p.dot(fx - 1.4, fy - 2.2, WHITEC);
    } else if (kind !== 'none') {
      eye(k, fx - spread, fy, kind, sz, true);
      eye(k, fx + spread, fy, kind, sz, false);
    }
    if (k.small) return;
    if (cute && kind !== 'angry' && kind !== 'wide' && kind !== 'fierce') {
      p.oval(fx - spread - 2.8 * sz, fy + 3.6 * sz, 1.8, 1, PINK, true);
      p.oval(fx + spread + 2.8 * sz, fy + 3.6 * sz, 1.8, 1, PINK, true);
    }
    if (k.m.has('whiskers')) {
      for (const s of [-1, 1]) {
        p.line(fx + s * (spread + 4), fy + 3, fx + s * (spread + 9.5), fy + 1.5, BLACK);
        p.line(fx + s * (spread + 4), fy + 4.6, fx + s * (spread + 9.5), fy + 5.6, BLACK);
      }
    }
    mouth(k, fx, mouthY ?? fy + 4.4 * sz);
  });
}

// ------------------------------------------------------------------ heads

/** markings on the head */
function marksHead(k: K, hx: number, hy: number, rx: number, ry: number, ey: number, sp: number): void {
  const p = k.p;
  if (k.back) return;
  if (k.m.has('mask')) p.part(null, () => p.oval(hx, ey, rx * 0.9, ry * 0.3, k.c2.d, true), 'outer');
  if (k.m.has('eyepatch')) {
    p.part(null, () => {
      for (const s of [-1, 1]) p.poly([[hx + s * (sp - 3.8), ey - 4.8], [hx + s * (sp + 8), ey - 7], [hx + s * (sp + 5.8), ey + 3.2], [hx + s * (sp - 1), ey + 4.8]], k.c2.m);
    }, 'outer');
  }
  if (k.m.has('blaze')) p.part(null, () => p.oval(hx, hy - ry * 0.5, rx * 0.22, ry * 0.55, k.c2.l, true), 'outer');
  if (k.m.has('cheeks')) {
    p.part(null, () => {
      p.oval(hx - rx * 0.74, hy + ry * 0.38, 2.8, 2.4, k.c3.m, true);
      p.oval(hx + rx * 0.74, hy + ry * 0.38, 2.8, 2.4, k.c3.m, true);
    }, 'outer');
  }
  if (k.m.has('diamond')) {
    p.part(k.c3, () => {
      const dy = hy - ry * 0.52;
      p.poly([[hx, dy - 3.8], [hx + 2.8, dy], [hx, dy + 3.8], [hx - 2.8, dy]], k.c3.m);
      p.dot(hx - 0.6, dy - 1, k.c3.h ?? k.c3.l);
    });
  }
  if (k.m.has('thirdeye')) {
    p.part(null, () => {
      const dy = hy - ry * 0.5;
      p.oval(hx, dy, 2, 2.6, BLACK);
      p.oval(hx, dy, 1.2, 1.8, k.c3.l);
      p.dot(hx, dy, BLACK);
    });
  }
  if (k.m.has('scar')) p.part(null, () => {
    p.line(hx + sp - 2, ey - 6, hx + sp + 2, ey + 5, k.c1.o);
    p.line(hx + sp - 3, ey - 1, hx + sp + 3, ey - 2, k.c1.o);
  });
}

export interface HeadOpts {
  /** eye height relative to the centre, in radii (default by age) */
  eyeDy?: number;
  sz?: number;
}

/** a front-facing head: ears, skull, cheek fur, muzzle, markings, face, and whatever sits on top */
export function head(k: K, hx: number, hy: number, rx: number, ry: number, o: HeadOpts = {}): void {
  const p = k.p;
  const c = k.c1;
  const snout = k.a.snout ?? 'none';
  ears(k, hx, hy, rx, ry);
  if (k.m.has('tufts')) {
    for (const s of [-1, 1]) {
      tuft(k, hx + s * rx * 0.86, hy + ry * 0.25, s * 5.5, 1.5, c, 2.6);
      tuft(k, hx + s * rx * 0.8, hy + ry * 0.52, s * 4.5, 3.2, c, 2.2);
    }
  }
  if (k.m.has('mane')) {
    p.part(k.c2, () => {
      const n = 11;
      for (let i = 0; i < n; i++) {
        const a2 = (i / (n - 1)) * Math.PI * 2;
        p.ball(hx + Math.cos(a2) * (rx + 1.5), hy + Math.sin(a2) * (ry + 1.5), 4.6, 4.6, k.c2);
      }
    });
  }
  p.part(c, () => {
    p.ball(hx, hy, rx, ry, c);
    pattern(k, hx, hy, rx, ry, true);
  });
  const sz = o.sz ?? (k.age === 1 ? 1 : k.age === 2 ? 0.94 : 0.9);
  const sp = (k.age === 1 ? 0.44 : 0.42) * rx;
  let ey = hy + (o.eyeDy ?? (k.age === 1 ? 0.2 : 0.08)) * ry;
  let my: number | undefined;
  if (!k.back) {
    if (snout === 'button' || snout === 'long' || snout === 'horn') {
      const big = snout !== 'button';
      const mw = rx * (big ? 0.5 : 0.44);
      const mh = ry * (big ? 0.44 : 0.34);
      const mcy = hy + ry * (big ? 0.56 : 0.5);
      p.part(big ? c : null, () => {
        p.ball(hx, mcy, mw, mh, { ...k.c2, m: k.c2.l, l: k.c2.h ?? k.c2.l, d: k.c2.m, dd: k.c2.m });
      }, 'outer');
      p.part(null, () => {
        p.oval(hx, mcy - mh * 0.55, 1.6, 1.1, k.m.has('pinknose') ? PINK : BLACK);
        if (big) p.dot(hx - 0.6, mcy - mh * 0.55 - 0.5, WHITEC);
      });
      if (snout === 'horn') p.part(k.c2, () => {
        p.poly([[hx - 2.4, mcy - mh * 0.2], [hx + 2.4, mcy - mh * 0.2], [hx + 0.6, mcy - mh - 7]], k.c2.l);
        p.bevel({ ...k.c2, m: k.c2.l });
      });
      my = mcy + mh * 0.25;
      if (big) ey -= ry * 0.1;
    } else if (snout === 'beak' || snout === 'hook') {
      const by = hy + ry * 0.42;
      const w = snout === 'hook' ? 3.4 : 2.8;
      p.part(k.c3, () => {
        p.poly([[hx - w, by - 2.4], [hx + w, by - 2.4], [hx, by + (snout === 'hook' ? 5 : 3)]], k.c3.m);
        p.masked(() => {
          p.poly([[hx, by - 2.4], [hx + w, by - 2.4], [hx, by + 5]], k.c3.d);
          p.line(hx - w, by - 0.2, hx + w, by - 0.2, k.c3.o);
        });
        if (snout === 'hook') p.over(hx, by + 4, BLACK);
      });
      my = -99;
    } else if (snout === 'bill') {
      const by = hy + ry * 0.5;
      p.part(k.c3, () => {
        p.ball(hx, by, 5, 2.6, k.c3);
        p.masked(() => p.line(hx - 4, by + 0.6, hx + 4, by + 0.6, k.c3.o));
        p.over(hx - 1.5, by - 1.2, k.c3.o);
        p.over(hx + 1.5, by - 1.2, k.c3.o);
      });
      my = -99;
    } else if (snout === 'croc') {
      const by = hy + ry * 0.5;
      p.part(c, () => {
        p.ball(hx, by, rx * 0.72, ry * 0.42, c);
        p.over(hx - 2.5, by - ry * 0.25, c.o);
        p.over(hx + 2.5, by - ry * 0.25, c.o);
      });
      p.part(null, () => {
        const w = rx * 0.62;
        p.line(hx - w, by + 1.4, hx + w, by + 1.4, BLACK);
        for (let x = -w + 1; x < w; x += 2.4) p.dot(hx + x, by + 2.4, WHITEC);
      });
      my = -99;
      ey -= ry * 0.14;
    } else if (snout === 'trunk') {
      p.part(c, () => {
        p.curve(hx, hy + ry * 0.3, hx - 1, hy + ry + 5, hx + 5, hy + ry + 7, 3, 2, c.m);
        p.bevel(c);
        p.masked(() => {
          for (let i = 0; i < 4; i++) p.line(hx - 3, hy + ry * 0.55 + i * 2.6, hx + 3, hy + ry * 0.55 + i * 2.6, c.d);
        });
      });
      my = -99;
    }
  }
  marksHead(k, hx, hy, rx, ry, ey, sp);
  face(k, hx, ey, sp, sz, my);
  top(k, hx, hy - ry);
}

/** a head seen from the side, facing left: for four-legged and long-necked plans */
export function headSide(k: K, hx: number, hy: number, r: number, o: HeadOpts = {}): void {
  const p = k.p;
  const c = k.c1;
  const snout = k.a.snout ?? 'button';
  const ry = r * 0.92;
  // far ear, then near ear
  earsSide(k, hx, hy, r, ry);
  if (k.m.has('mane')) p.part(k.c2, () => {
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * 0.62 + (i / 6) * Math.PI * 1.25;
      p.ball(hx + r * 0.35 + Math.cos(a) * r * 0.95, hy + 1 + Math.sin(a) * r * 1.02, 4.4, 4.4, k.c2);
    }
  });
  if (k.m.has('tufts')) {
    tuft(k, hx + r * 0.5, hy + ry * 0.55, 3.5, 4.5, c, 2.4);
    tuft(k, hx + r * 0.1, hy + ry * 0.75, 1.5, 4.5, c, 2.2);
  }
  p.part(c, () => {
    p.ball(hx, hy, r, ry, c);
    pattern(k, hx + r * 0.2, hy, r * 0.8, ry, true);
  });
  const sz = o.sz ?? (k.age === 1 ? 0.95 : 0.9);
  const ey = hy + (o.eyeDy ?? -0.08) * ry;
  if (!k.back) {
    let noseX = hx - r * 0.95;
    let noseY = hy + ry * 0.22;
    if (snout === 'long' || snout === 'croc' || snout === 'horn') {
      const len = snout === 'croc' ? 1.5 : 1.15;
      noseX = hx - r * len;
      noseY = hy + ry * 0.34;
      p.part(c, () => {
        p.limb(hx - r * 0.3, hy + ry * 0.22, noseX + 2, noseY, ry * 0.5, ry * 0.34, c.m);
        p.bevel(c);
        p.masked(() => p.limb(hx - r * 0.3, hy + ry * 0.5, noseX + 2, noseY + ry * 0.22, ry * 0.2, ry * 0.14, k.c2.l));
      }, 'outer');
      p.part(null, () => {
        p.line(noseX + 1, noseY + ry * 0.2, hx - r * 0.25, hy + ry * 0.48, BLACK);
        if (k.a.mouth === 'fang' || k.a.mouth === 'teeth' || snout === 'croc') {
          for (let x = noseX + 2; x < hx - r * 0.35; x += snout === 'croc' ? 2 : 3.5) p.dot(x, noseY + ry * 0.3 + 1, WHITEC);
        }
        p.oval(noseX + 0.8, noseY - ry * 0.12, 1.4, 1.1, BLACK);
      });
      if (snout === 'horn') p.part(k.c2, () => {
        p.poly([[noseX + 1, noseY - 2], [noseX + 5.5, noseY - 3], [noseX + 1.5, noseY - 10]], k.c2.l);
        p.bevel({ ...k.c2, m: k.c2.l });
      });
    } else if (snout === 'beak' || snout === 'hook') {
      p.part(k.c3, () => {
        const w = snout === 'hook' ? 7.5 : 5.5;
        p.poly([[hx - r * 0.75, hy - 1.5], [hx - r - w, hy + 2], [hx - r - w + 1.5, hy + (snout === 'hook' ? 6 : 3.5)], [hx - r * 0.75, hy + ry * 0.55]], k.c3.m);
        p.bevel(k.c3);
        p.masked(() => p.line(hx - r - w + 2, hy + 2.6, hx - r * 0.7, hy + 2.8, k.c3.o));
      });
    } else if (snout === 'bill') {
      p.part(k.c3, () => {
        p.ball(hx - r - 2.5, hy + ry * 0.3, 5.5, 2.6, k.c3);
        p.masked(() => p.line(hx - r - 7, hy + ry * 0.3 + 0.6, hx - r + 2, hy + ry * 0.3 + 0.6, k.c3.o));
      });
    } else if (snout === 'trunk') {
      p.part(c, () => {
        p.curve(hx - r * 0.8, hy + ry * 0.1, hx - r - 7, hy + ry * 0.5, hx - r - 4, hy + ry + 8, 3.4, 2, c.m);
        p.bevel(c);
      });
    } else {
      // short muzzle
      p.part(null, () => {
        p.ball(hx - r * 0.62, hy + ry * 0.36, r * 0.48, ry * 0.4, { ...k.c2, m: k.c2.l, l: k.c2.h ?? k.c2.l, d: k.c2.m, dd: k.c2.m });
      }, 'outer');
      p.part(null, () => {
        p.oval(hx - r * 0.92, hy + ry * 0.2, 1.5, 1.2, BLACK);
        p.line(hx - r * 0.9, hy + ry * 0.55, hx - r * 0.45, hy + ry * 0.62, BLACK);
        if (k.a.mouth === 'fang' || k.a.mouth === 'teeth') p.dot(hx - r * 0.7, hy + ry * 0.62 + 1, WHITEC);
        if (k.a.mouth === 'tongue' || k.a.mouth === 'open') p.oval(hx - r * 0.6, hy + ry * 0.75, 1.2, 1.2, PINK);
      });
    }
    marksHead(k, hx + r * 0.1, hy, r * 0.8, ry, ey, r * 0.3);
    p.part(null, () => {
      const kind = eyeKind(k);
      eye(k, hx + r * 0.12, ey, kind, sz, false);
      if (snout !== 'long' && snout !== 'croc' && kind !== 'fierce') eye(k, hx - r * 0.6, ey + 0.4, kind === 'sparkle' ? 'big' : kind, sz * 0.72, true);
      if (k.age === 1 && !k.small) p.oval(hx + r * 0.35, ey + 4, 1.8, 1, PINK, true);
    });
  }
  top(k, hx + r * 0.15, hy - ry);
}

// ------------------------------------------------------------------ ears

function earShape(k: K, kind: string, ex: number, ey: number, s: number, g: number, c: Ramp, inner: Col, hx: number, hy: number, rx: number, ry: number): void {
  const p = k.p;
  switch (kind) {
    case 'round':
      p.part(c, () => {
        p.ball(ex, ey, 4.6 * g, 4.6 * g, c);
        if (!k.back) p.oval(ex, ey + 0.6, 2.4 * g, 2.4 * g, inner);
      });
      break;
    case 'big':
      p.part(c, () => {
        p.ball(hx + s * rx * 0.98, ey + 1, 7.4 * g, 7.4 * g, c);
        if (!k.back) p.oval(hx + s * rx * 0.98, ey + 1.6, 4.6 * g, 4.6 * g, inner);
      });
      break;
    case 'point':
      p.part(c, () => {
        p.poly([[ex - 5 * g, ey + 4], [ex + 5 * g, ey + 4], [ex + s * 3.2, ey - 9.5 * g]], c.m);
        p.bevel(c);
        if (!k.back) p.poly([[ex - 2.4 * g, ey + 3.5], [ex + 2.6 * g, ey + 3.5], [ex + s * 2.2, ey - 5.5 * g]], inner);
      });
      break;
    case 'lynx':
      p.part(c, () => {
        p.poly([[ex - 5 * g, ey + 4], [ex + 5 * g, ey + 4], [ex + s * 3.5, ey - 10 * g]], c.m);
        p.bevel(c);
        if (!k.back) p.poly([[ex - 2.4 * g, ey + 3.5], [ex + 2.6 * g, ey + 3.5], [ex + s * 2.4, ey - 5.5 * g]], inner);
        p.line(ex + s * 3.5, ey - 10 * g, ex + s * 5.5, ey - 15 * g, BLACK);
        p.line(ex + s * 3.5, ey - 10 * g, ex + s * 3, ey - 14.5 * g, BLACK);
      });
      break;
    case 'bat':
      p.part(c, () => {
        p.poly([[ex - 4.5, ey + 4], [ex + 4.5, ey + 4], [ex + s * 9 * g, ey - 10 * g], [ex + s * 1, ey - 3]], c.m);
        p.bevel(c);
        if (!k.back) p.poly([[ex - 1, ey + 3], [ex + 2 * s, ey + 2], [ex + s * 6.2 * g, ey - 6 * g]], inner);
      });
      break;
    case 'long':
      p.part(c, () => {
        p.limb(ex, ey + 2, ex + s * 3, ey - 16 * g, 3.6, 2.8, c.m);
        p.bevel(c);
        if (!k.back) p.limb(ex + s * 0.5, ey, ex + s * 2.6, ey - 12.5 * g, 1.4, 1.1, inner);
      });
      break;
    case 'lop':
      p.part(c, () => {
        p.curve(ex, ey + 1, ex + s * 9, ey - 7 * g, ex + s * 10, ey + 9 * g, 3.4, 3, c.m);
        p.bevel(c);
      });
      break;
    case 'flop':
      p.part(c, () => {
        p.limb(hx + s * rx * 0.86, hy - ry * 0.45, hx + s * (rx + 3.8), hy + ry * 0.6 * g, 3.6, 4, c.m);
        p.bevel(c);
      });
      break;
    case 'tuft':
      p.part(c, () => {
        p.poly([[ex - 3, ey + 3], [ex + 3, ey + 3], [ex + s * 3, ey - 6 * g]], c.m);
        p.poly([[ex - 1, ey + 3], [ex + s * 5, ey + 3], [ex + s * 7, ey - 2]], c.m);
        p.bevel(c);
      });
      break;
    case 'fin':
      p.part(k.c3, () => {
        for (let i = 0; i < 3; i++) {
          p.limb(hx + s * rx * 0.9, hy - ry * 0.3 + i * 2.6, hx + s * (rx + 7.5 * g), hy - ry * 0.75 + i * 5.2 * g, 1.7, 1.1, k.c3.m);
        }
        p.bevel(k.c3);
      });
      break;
    case 'frill':
      p.part(k.c3, () => {
        p.poly([[hx + s * rx * 0.7, hy - ry * 0.6], [hx + s * (rx + 8 * g), hy - ry * 0.9], [hx + s * (rx + 6 * g), hy - 1], [hx + s * (rx + 9 * g), hy + ry * 0.4], [hx + s * (rx + 4 * g), hy + ry * 0.5], [hx + s * rx * 0.7, hy + ry * 0.6]], k.c3.m);
        p.bevel(k.c3);
        p.masked(() => {
          p.line(hx + s * rx, hy - ry * 0.4, hx + s * (rx + 7 * g), hy - ry * 0.8, k.c3.d);
          p.line(hx + s * rx, hy + ry * 0.2, hx + s * (rx + 8 * g), hy + ry * 0.35, k.c3.d);
        });
      });
      break;
    case 'horn':
      p.part(k.c2, () => {
        p.curve(ex, ey + 2, ex + s * 5.5 * g, ey - 2, ex + s * 4 * g, ey - 10 * g, 2.6, 0.7, k.c2.m);
        p.bevel(k.c2);
      });
      break;
    case 'leaf':
      p.part(k.c3, () => {
        p.poly([[ex, ey + 3], [ex + s * 7.5 * g, ey - 2], [ex + s * 8.5 * g, ey - 10 * g], [ex + s * 1, ey - 4]], k.c3.m);
        p.bevel(k.c3);
        p.masked(() => p.line(ex + s, ey, ex + s * 7.5 * g, ey - 8 * g, k.c3.d));
      });
      break;
    case 'antenna':
      p.part(c, () => {
        p.curve(hx + s * rx * 0.35, hy - ry * 0.9, hx + s * rx * 0.5, hy - ry - 6 * g, hx + s * rx * 0.98, hy - ry - 7.5 * g, 0.7, 0.7, c.o);
        p.oval(hx + s * rx * 0.98, hy - ry - 7.5 * g, 1.9, 1.9, k.c3.m);
      });
      break;
    case 'feeler':
      p.part(c, () => {
        p.curve(hx + s * rx * 0.3, hy - ry * 0.9, hx + s * rx * 1.4, hy - ry - 12 * g, hx + s * (rx + 9 * g), hy - ry - 2 * g, 0.7, 0.6, c.o);
      });
      break;
    case 'bulge':
      p.part(c, () => p.ball(hx + s * rx * 0.55, hy - ry * 0.8, 4.8 * g, 4.8 * g, c));
      break;
    default:
      break;
  }
}

export function ears(k: K, hx: number, hy: number, rx: number, ry: number): void {
  const kind = k.a.ears ?? 'none';
  if (kind === 'none') return;
  const g = k.age === 3 ? 1.12 : k.age === 1 ? 1.05 : 1;
  for (const s of [-1, 1]) earShape(k, kind, hx + s * rx * 0.66, hy - ry * 0.7, s, g, k.c1, k.c3.m, hx, hy, rx, ry);
}

function earsSide(k: K, hx: number, hy: number, r: number, ry: number): void {
  const kind = k.a.ears ?? 'none';
  if (kind === 'none' || kind === 'bulge') return;
  const g = k.age === 3 ? 1.05 : 1;
  const far: Ramp = { ...k.c1, m: k.c1.d, l: k.c1.d };
  earShape(k, kind, hx - r * 0.22, hy - ry * 0.74, -1, g * 0.85, far, k.c3.d, hx, hy, r * 0.5, ry);
  earShape(k, kind, hx + r * 0.52, hy - ry * 0.68, 1, g, k.c1, k.c3.m, hx, hy, r * 0.8, ry);
}

// ------------------------------------------------------------------ on the head

export function top(k: K, hx: number, ty: number): void {
  const p = k.p;
  const g = 0.85 + k.age * 0.12;
  switch (k.a.top ?? 'none') {
    case 'horn':
      p.part(k.c2, () => {
        p.poly([[hx - 2.8 * g, ty + 2.5], [hx + 2.8 * g, ty + 2.5], [hx + 0.6, ty - 9 * g]], k.c2.l);
        p.bevel({ ...k.c2, m: k.c2.l });
        p.masked(() => {
          p.line(hx - 2, ty - 1 * g, hx + 2, ty - 2 * g, k.c2.m);
          p.line(hx - 1.4, ty - 4 * g, hx + 1.6, ty - 5 * g, k.c2.m);
        });
      });
      break;
    case 'horns':
      for (const s of [-1, 1])
        p.part(k.c2, () => {
          p.curve(hx + s * 5, ty + 3.5, hx + s * 11 * g, ty - 1, hx + s * 9 * g, ty - 10 * g, 2.6, 0.7, k.c2.l);
          p.bevel({ ...k.c2, m: k.c2.l });
        });
      break;
    case 'ramhorns':
      for (const s of [-1, 1])
        p.part(k.c2, () => {
          p.curve(hx + s * 4, ty + 3, hx + s * 12 * g, ty - 5 * g, hx + s * 13 * g, ty + 5 * g, 3, 2.4, k.c2.l);
          p.curve(hx + s * 13 * g, ty + 5 * g, hx + s * 12 * g, ty + 11 * g, hx + s * 8.5 * g, ty + 8 * g, 2.4, 1.2, k.c2.l);
          p.bevel({ ...k.c2, m: k.c2.l });
        });
      break;
    case 'antlers':
      for (const s of [-1, 1])
        p.part(k.c2, () => {
          p.limb(hx + s * 4, ty + 3, hx + s * 8.5 * g, ty - 10 * g, 1.6, 1.1, k.c2.m);
          p.limb(hx + s * 6.5 * g, ty - 3 * g, hx + s * 13 * g, ty - 6.5 * g, 1.2, 0.8, k.c2.m);
          p.limb(hx + s * 7.8 * g, ty - 7 * g, hx + s * 4 * g, ty - 13 * g, 1.1, 0.8, k.c2.m);
          if (k.age >= 3) {
            p.limb(hx + s * 9.5 * g, ty - 5 * g, hx + s * 14 * g, ty - 12 * g, 1, 0.7, k.c2.m);
            p.limb(hx + s * 8.5 * g, ty - 10 * g, hx + s * 11 * g, ty - 15 * g, 1, 0.7, k.c2.m);
          }
          p.bevel(k.c2);
        });
      break;
    case 'crest':
      // three soft feathers, fanned
      p.part(k.c3, () => {
        for (const i of [-1, 1, 0]) {
          const tx = hx + i * 5.5 * g;
          const ty2 = ty - (i === 0 ? 8.5 : 5.5) * g;
          p.limb(hx + i * 1.5, ty + 3, tx, ty2, 1.6, 2.5 * g, k.c3.m);
        }
        p.bevel(k.c3);
        if (!k.small) p.masked(() => {
          for (const i of [-1, 0, 1]) p.line(hx + i * 1.5, ty + 2, hx + i * 5 * g, ty - (i === 0 ? 8 : 5) * g, k.c3.d);
        });
      });
      break;
    case 'shroom':
      // a toadstool that has taken root: a stalk and a spotted cap
      p.part(k.c2, () => {
        p.limb(hx, ty + 3, hx + 0.5, ty - 3 * g, 1.8, 1.6, k.c2.l);
      });
      p.part(k.c3, () => {
        p.ball(hx + 0.5, ty - 4 * g, 6.5 * g, 4.6 * g, k.c3);
        p.poly([[hx - 9 * g, ty - 3 * g], [hx + 10 * g, ty - 3 * g], [hx + 10 * g, ty + 4], [hx - 9 * g, ty + 4]], 0);
        if (!k.small) p.masked(() => {
          p.oval(hx - 2.5 * g, ty - 6 * g, 1.5, 1.2, WHITEC);
          p.oval(hx + 3 * g, ty - 5 * g, 1.2, 1, WHITEC);
          p.dot(hx + 0.5, ty - 8 * g, WHITEC);
        });
      });
      break;
    case 'plume':
      p.part(k.c3, () => {
        p.curve(hx, ty + 2, hx + 2, ty - 10 * g, hx + 10 * g, ty - 9 * g, 2.6, 1.4, k.c3.m);
        p.curve(hx, ty + 2, hx - 3, ty - 8 * g, hx + 4 * g, ty - 13 * g, 2.2, 1.2, k.c3.m);
        p.bevel(k.c3);
      });
      break;
    case 'mohawk':
      p.part(k.c3, () => {
        for (let i = 0; i < 5; i++) p.poly([[hx - 5 + i * 2, ty + 4 + i * 0.6], [hx - 1 + i * 2, ty + 4 + i * 0.6], [hx - 2 + i * 3, ty - (8 - i * 1.3) * g]], k.c3.m);
        p.bevel(k.c3);
      });
      break;
    case 'flower':
      p.part(k.c3, () => {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
          p.ball(hx + Math.cos(a) * 3.8 * g, ty - 2 + Math.sin(a) * 3.8 * g, 2.8 * g, 2.8 * g, k.c3);
        }
        p.oval(hx, ty - 2, 1.9 * g, 1.9 * g, hex('#f8d848'));
      });
      break;
    case 'bigflower':
      p.part(k.c3, () => {
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
          p.ball(hx + Math.cos(a) * 7 * g, ty - 3 + Math.sin(a) * 5.5 * g, 4.6 * g, 4 * g, k.c3);
        }
        p.ball(hx, ty - 3, 4 * g, 3.4 * g, { o: hex('#a87008'), d: hex('#d8a020'), m: hex('#f8d848'), l: hex('#fff0a0') });
        p.masked(() => {
          p.dot(hx - 1.5, ty - 3, hex('#a87008'));
          p.dot(hx + 1.5, ty - 2, hex('#a87008'));
          p.dot(hx, ty - 5, hex('#a87008'));
        });
      });
      break;
    case 'sprout':
      p.part(k.c3, () => {
        p.line(hx, ty + 2, hx, ty - 3 * g, k.c3.o);
        p.poly([[hx, ty - 3 * g], [hx - 6.5 * g, ty - 8 * g], [hx - 2, ty - 1 * g]], k.c3.m);
        p.poly([[hx, ty - 3 * g], [hx + 6.5 * g, ty - 9 * g], [hx + 2, ty - 1.5 * g]], k.c3.m);
        p.bevel(k.c3);
      });
      break;
    case 'bush':
      p.part(k.c3, () => {
        for (const [dx, dy, r] of [[-7, 1, 5], [7, 1, 5], [-3, -4, 6], [4, -5, 6], [0, -1, 6]] as [number, number, number][]) p.ball(hx + dx * g, ty + dy * g, r * g, r * g, k.c3);
        p.masked(() => {
          p.dot(hx - 5, ty - 3, hex('#e84060'));
          p.dot(hx + 6, ty - 1, hex('#e84060'));
          p.dot(hx + 1, ty - 7, hex('#e84060'));
        });
      });
      break;
    case 'flame':
      p.part(FLAME_O, () => {
        p.poly([[hx - 3.8 * g, ty + 2], [hx + 3.8 * g, ty + 2], [hx + 3 * g, ty - 3 * g], [hx + 0.5, ty - 10 * g], [hx - 1, ty - 4.5 * g], [hx - 3.4 * g, ty - 6 * g]], FLAME_M);
        p.poly([[hx - 1.8 * g, ty + 2], [hx + 1.8 * g, ty + 2], [hx + 0.4, ty - 5 * g]], FLAME_L);
      });
      break;
    case 'halo':
      p.part(hex('#b08010'), () => {
        p.oval(hx, ty - 4 * g, 7, 2.2, hex('#f8e060'));
        p.oval(hx, ty - 4 * g, 4.4, 0.8, 0);
      });
      break;
    case 'bow':
      p.part(k.c3, () => {
        p.poly([[hx + 4, ty + 3], [hx - 1.5, ty - 0.5], [hx - 1.5, ty + 6.5]], k.c3.m);
        p.poly([[hx + 4, ty + 3], [hx + 9.5, ty - 0.5], [hx + 9.5, ty + 6.5]], k.c3.m);
        p.bevel(k.c3);
        p.oval(hx + 4, ty + 3, 1.5, 1.5, k.c3.d);
      });
      break;
    case 'gem':
      p.part(k.c3, () => {
        p.poly([[hx, ty - 1.5], [hx + 3.6 * g, ty + 3], [hx, ty + 7.5], [hx - 3.6 * g, ty + 3]], k.c3.m);
        p.bevel(k.c3);
        p.dot(hx - 0.8, ty + 2, WHITEC);
      });
      break;
    case 'star':
      p.part(hex('#b08010'), () => {
        const cy = ty - 3 * g;
        const pts: [number, number][] = [];
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
          const r = i % 2 ? 2.1 * g : 5 * g;
          pts.push([hx + Math.cos(a) * r, cy + Math.sin(a) * r]);
        }
        p.poly(pts, hex('#f8e060'));
        p.dot(hx - 1, cy - 1, WHITEC);
      });
      break;
    case 'spikes':
      p.part(k.c2, () => {
        for (let i = -2; i <= 2; i++) p.poly([[hx + i * 3.4 - 2, ty + 3 + Math.abs(i)], [hx + i * 3.4 + 2, ty + 3 + Math.abs(i)], [hx + i * 4.6, ty - (7 - Math.abs(i) * 1.5) * g]], k.c2.m);
        p.bevel(k.c2);
      });
      break;
    case 'wick':
      p.part(BLACK, () => p.line(hx, ty + 2, hx, ty - 2, BLACK));
      break;
    case 'moon':
      p.part(hex('#a08820'), () => {
        p.oval(hx, ty - 5 * g, 5 * g, 5 * g, hex('#f8e890'));
        p.oval(hx + 2.4 * g, ty - 6 * g, 4.2 * g, 4.2 * g, 0);
      });
      break;
    default:
      break;
  }
}

// ------------------------------------------------------------------ tails

/** drawn from where the tail leaves the body, heading right and up */
export function tail(k: K, x: number, y: number, big = 1): void {
  const p = k.p;
  const c = k.c1;
  const g = (0.8 + k.age * 0.2) * big;
  switch (k.a.tail ?? 'none') {
    case 'stub':
      p.part(c, () => p.ball(x + 2, y, 3.4 * g, 3.4 * g, k.c2));
      break;
    case 'long':
      p.part(c, () => {
        p.curve(x - 2, y + 2, x + 13 * g, y + 4, x + 11 * g, y - 13 * g, 2.8, 1.4, c.m);
        p.bevel(c);
        if (k.m.has('tailtip')) p.masked(() => p.oval(x + 11 * g, y - 12 * g, 3.2, 3.6, k.c2.l));
      });
      break;
    case 'rat':
      p.part(k.c3, () => p.curve(x - 2, y + 3, x + 14 * g, y + 6, x + 13 * g, y - 9 * g, 1.3, 0.7, k.c3.m));
      break;
    case 'ring':
      p.part(c, () => {
        p.curve(x - 2, y + 2, x + 14 * g, y + 3, x + 10 * g, y - 14 * g, 3.6, 2.8, c.m);
        p.bevel(c);
        p.masked(() => {
          for (let i = 0; i < 5; i++) {
            const t = 0.25 + i * 0.17;
            const bx = (1 - t) * (1 - t) * (x - 2) + 2 * (1 - t) * t * (x + 14 * g) + t * t * (x + 10 * g);
            const by = (1 - t) * (1 - t) * (y + 2) + 2 * (1 - t) * t * (y + 3) + t * t * (y - 14 * g);
            p.oval(bx, by, 3.8, 1.5, k.c2.d);
          }
        });
      });
      break;
    case 'fluff':
      p.part(c, () => {
        p.ball(x + 5 * g, y - 2, 5.8 * g, 6.2 * g, k.c2);
        p.ball(x + 8.5 * g, y - 9.5 * g, 6.4 * g, 6.8 * g, k.c2);
        p.ball(x + 5.5 * g, y - 17 * g, 5.2 * g, 5.2 * g, k.c2);
        p.masked(() => {
          p.curve(x + 6 * g, y, x + 12 * g, y - 9 * g, x + 6 * g, y - 16 * g, 1.2, 1, k.c2.d);
        });
      });
      break;
    case 'brush':
      p.part(c, () => {
        p.curve(x - 2, y + 1, x + 9 * g, y + 3, x + 12 * g, y - 5 * g, 3.4, 4.6, c.m);
        p.bevel(c);
        p.masked(() => p.oval(x + 12.5 * g, y - 7 * g, 5, 5, k.c2.l));
      });
      tuft(k, x + 13 * g, y - 9 * g, 2.5, -5, { ...k.c2, m: k.c2.l }, 2.6);
      break;
    case 'curl':
      p.part(c, () => {
        p.curve(x - 2, y + 2, x + 10 * g, y + 4, x + 10 * g, y - 4 * g, 2.4, 2.2, c.m);
        p.curve(x + 10 * g, y - 4 * g, x + 10 * g, y - 11 * g, x + 4 * g, y - 9 * g, 2.2, 1.6, c.m);
        p.curve(x + 4 * g, y - 9 * g, x + 2 * g, y - 4 * g, x + 6.5 * g, y - 4.5 * g, 1.6, 1, c.m);
        p.bevel(c);
      });
      break;
    case 'bolt':
      p.part(k.c3, () => {
        p.poly([[x - 1, y + 3], [x + 6 * g, y - 1], [x + 4 * g, y - 4 * g], [x + 11 * g, y - 8 * g], [x + 8 * g, y - 11 * g], [x + 14 * g, y - 17 * g], [x + 5 * g, y - 9 * g], [x + 7 * g, y - 6 * g], [x, y - 1]], k.c3.m);
        p.bevel(k.c3);
      });
      break;
    case 'leaf':
      p.part(k.c3, () => {
        p.curve(x - 2, y + 2, x + 5 * g, y + 2, x + 7 * g, y - 4 * g, 1.3, 1, k.c3.d);
        p.poly([[x + 6 * g, y - 3 * g], [x + 14 * g, y - 7 * g], [x + 12 * g, y - 16 * g], [x + 5 * g, y - 10 * g]], k.c3.m);
        p.bevel(k.c3);
        p.masked(() => p.line(x + 6.5 * g, y - 4 * g, x + 12 * g, y - 14 * g, k.c3.d));
      });
      break;
    case 'fin':
      p.part(k.c2, () => {
        p.curve(x - 3, y + 2, x + 8 * g, y + 4, x + 12 * g, y - 3 * g, 3.6, 1.8, c.m);
        p.poly([[x + 10 * g, y - 2 * g], [x + 17 * g, y - 10 * g], [x + 18 * g, y + 4 * g]], k.c2.m);
        p.bevel(c);
        p.bevel(k.c2);
      });
      break;
    case 'flame':
      p.part(c, () => {
        p.curve(x - 2, y + 2, x + 12 * g, y + 4, x + 11 * g, y - 8 * g, 2.4, 1.4, c.m);
        p.bevel(c);
      });
      p.part(FLAME_O, () => {
        const fx = x + 11 * g;
        const fy = y - 9 * g;
        p.poly([[fx - 4, fy + 2], [fx + 4, fy + 2], [fx + 3, fy - 3.5], [fx + 0.5, fy - 9.5 * g], [fx - 1.5, fy - 4], [fx - 3.6, fy - 5.5]], FLAME_M);
        p.poly([[fx - 1.8, fy + 2], [fx + 1.8, fy + 2], [fx, fy - 4]], FLAME_L);
      });
      break;
    case 'club':
      p.part(c, () => {
        p.curve(x - 2, y + 2, x + 11 * g, y + 5, x + 12 * g, y - 5 * g, 2.6, 2, c.m);
        p.bevel(c);
      });
      p.part(k.c2, () => {
        p.ball(x + 12 * g, y - 8.5 * g, 4.8 * g, 4.8 * g, k.c2);
        for (const [dx, dy] of [[-5, -2], [0, -6], [5, -2], [4, 3]] as [number, number][]) p.poly([[x + 12 * g + dx * 0.6 * g - 1, y - 8.5 * g + dy * 0.6 * g], [x + 12 * g + dx * 0.6 * g + 1, y - 8.5 * g + dy * 0.6 * g], [x + 12 * g + dx * 1.3 * g, y - 8.5 * g + dy * 1.3 * g]], k.c2.l);
      });
      break;
    case 'fan':
      p.part(k.c2, () => {
        for (let i = 0; i < 5; i++) {
          const a = -1.5 + i * 0.42;
          p.limb(x, y, x + Math.cos(a) * 14 * g + 3, y + Math.sin(a) * 14 * g, 2.6, 3, i % 2 ? k.c2.m : k.c3.m);
        }
        p.bevel(k.c2);
        p.bevel(k.c3);
      });
      break;
    case 'plumes':
      p.part(k.c3, () => {
        for (let i = 0; i < 4; i++) {
          const a = -1.35 + i * 0.4;
          p.curve(x, y, x + Math.cos(a) * 9 * g, y + Math.sin(a) * 14 * g, x + Math.cos(a + 0.5) * 17 * g, y + Math.sin(a + 0.3) * 17 * g, 2.2, 2.6, i % 2 ? k.c3.m : k.c2.m);
          p.oval(x + Math.cos(a + 0.5) * 17 * g, y + Math.sin(a + 0.3) * 17 * g, 1.4, 1.4, GOLD);
        }
        p.bevel(k.c3);
        p.bevel(k.c2);
      });
      break;
    case 'spike':
      p.part(c, () => {
        p.curve(x - 2, y + 3, x + 10 * g, y + 5, x + 15 * g, y - 2 * g, 3.8, 0.8, c.m);
        p.bevel(c);
      });
      p.part(k.c2, () => {
        p.poly([[x + 4 * g, y + 1], [x + 6 * g, y - 5.5 * g], [x + 8 * g, y + 1.5]], k.c2.m);
        p.poly([[x + 8.5 * g, y + 0.5], [x + 10.5 * g, y - 4.5 * g], [x + 12 * g, y]], k.c2.m);
      }, 'outer');
      break;
    case 'thick':
      p.part(c, () => {
        p.curve(x - 3, y + 1, x + 13 * g, y + 6, x + 15 * g, y - 8 * g, 5, 1.6, c.m);
        p.bevel(c, 2);
        if (k.m.has('plates') || k.m.has('belly')) p.masked(() => p.curve(x - 3, y + 3.5, x + 12 * g, y + 8, x + 15.5 * g, y - 6 * g, 1.6, 0.8, k.c2.l));
      });
      break;
    case 'sting':
      p.part(c, () => {
        p.curve(x, y, x + 16 * g, y - 4, x + 9 * g, y - 21 * g, 3.4, 2.4, c.m);
        p.bevel(c);
        p.masked(() => {
          for (let i = 1; i < 5; i++) {
            const t = i / 5;
            const bx = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * (x + 16 * g) + t * t * (x + 9 * g);
            const by = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y - 4) + t * t * (y - 21 * g);
            p.oval(bx, by, 3.6, 0.8, c.o);
          }
        });
      });
      p.part(k.c3, () => {
        p.ball(x + 8 * g, y - 22 * g, 3.6 * g, 3.6 * g, k.c3);
        p.poly([[x + 5.5 * g, y - 23 * g], [x + 0.5 * g, y - 19.5 * g], [x + 6 * g, y - 19.5 * g]], k.c3.m);
      });
      break;
    case 'rattle': {
      const tx = x + 13 * g;
      const ty = y - 9 * g;
      p.part(c, () => {
        p.curve(x - 2, y + 2, x + 8 * g, y + 3, tx - 3, ty + 3, 1.9, 1.5, c.m);
        p.bevel(c);
        p.masked(() => {
          for (let i = 0; i < 4; i++) p.oval(x + 2 * g + i * 2.6 * g, y + 1.8 - i * 1.6 * g, 0.9, 1.6, k.c2.d);
        });
      });
      p.part(k.c3, () => {
        for (let i = 0; i < 4 + k.age; i++) p.ball(tx + i * 1.7, ty - i * 2.2, 3 - i * 0.22, 2.6 - i * 0.2, i % 2 ? k.c3 : { ...k.c3, m: k.c3.d, l: k.c3.m });
      });
      break;
    }
    case 'puff':
      p.part(c, () => {
        p.curve(x - 2, y + 2, x + 8 * g, y + 4, x + 9 * g, y - 5 * g, 1.7, 1.4, c.m);
        p.bevel(c);
      });
      p.part(k.c2, () => p.ball(x + 9 * g, y - 8 * g, 4.4 * g, 4.4 * g, k.c2));
      break;
    case 'twin':
      for (const d of [0, 1])
        p.part(c, () => {
          p.curve(x - 2, y + 2, x + (12 - d * 6) * g, y + 4 - d * 3, x + (13 - d * 9) * g, y - (11 + d * 4) * g, 2.4, 1.2, c.m);
          p.bevel(c);
          p.masked(() => p.oval(x + (13 - d * 9) * g, y - (10.5 + d * 4) * g, 2.6, 3, k.c3.m));
        });
      break;
    default:
      break;
  }
}

/** a scarf tied where the tail meets the body, streaming up and back */
export function ribbon(k: K, x: number, y: number): void {
  if (k.a.extra !== 'ribbon') return;
  const p = k.p;
  const r = k.c3;
  p.part(r, () => {
    p.curve(x + 3, y + 1, x + 7, y - 7, x + 5, y - 15, 2, 0.8, r.m);
    p.curve(x + 3, y + 1, x + 12, y - 6, x + 13, y - 14, 2, 0.8, r.l);
    p.oval(x + 3, y + 1, 2, 2, r.d);
  });
}

/** fluffy collar under the chin */
export function ruff(k: K, x: number, y: number, w: number): void {
  if (!k.m.has('ruff')) return;
  const p = k.p;
  const r = k.c2;
  p.part(r, () => {
    const pts: [number, number][] = [[x - w, y - 2.5]];
    const n = 5;
    for (let i = 0; i <= n; i++) {
      const px = x - w + (2 * w * i) / n;
      pts.push([px, y + 4 + (i % 2 ? 0 : 1.6) - Math.abs(i - n / 2) * 0.5]);
      if (i < n) pts.push([px + w / n, y + 1.2]);
    }
    pts.push([x + w, y - 2.5]);
    p.poly(pts, k.back ? r.m : r.l);
  });
}

// ------------------------------------------------------------------ on the back

function wingPoly(k: K, kind: string, bx: number, by: number, s: number, g: number): void {
  const p = k.p;
  const sh: [number, number] = [bx + s * 3, by];
  if (kind === 'batwings') {
    p.part(k.c2, () => {
      p.poly([sh, [bx + s * 14 * g, by - 17 * g], [bx + s * 25 * g, by - 12 * g], [bx + s * 20 * g, by - 6 * g], [bx + s * 23 * g, by + 3 * g], [bx + s * 16 * g, by + 1 * g], [bx + s * 14 * g, by + 9 * g], [bx + s * 8 * g, by + 4 * g], [bx + s * 4, by + 8 * g]], k.c2.m);
      p.bevel(k.c2);
      p.masked(() => {
        p.poly([[bx + s * 4, by + 1], [bx + s * 14 * g, by - 13 * g], [bx + s * 18 * g, by - 6 * g], [bx + s * 13 * g, by + 6 * g], [bx + s * 7 * g, by + 3 * g]], k.c3.m);
        p.line(sh[0], sh[1], bx + s * 14 * g, by - 17 * g, k.c2.o);
        p.line(bx + s * 14 * g, by - 17 * g, bx + s * 20 * g, by - 6 * g, k.c2.o);
        p.line(bx + s * 14 * g, by - 17 * g, bx + s * 15 * g, by + 3 * g, k.c2.o);
        p.line(bx + s * 14 * g, by - 17 * g, bx + s * 8 * g, by + 4 * g, k.c2.o);
      });
    });
    p.part(null, () => p.poly([[bx + s * 13 * g, by - 17 * g], [bx + s * 15 * g, by - 17 * g], [bx + s * 14.5 * g, by - 21 * g]], CLAW));
  } else {
    // feathered: three tiers
    p.part(k.c2, () => {
      p.poly([sh, [bx + s * 13 * g, by - 15 * g], [bx + s * 25 * g, by - 13 * g], [bx + s * 24 * g, by - 6 * g], [bx + s * 22 * g, by - 1 * g], [bx + s * 19 * g, by + 4 * g], [bx + s * 15 * g, by + 8 * g], [bx + s * 10 * g, by + 10 * g], [bx + s * 4, by + 8 * g]], k.c2.m);
      p.bevel(k.c2);
      p.masked(() => {
        p.poly([sh, [bx + s * 12 * g, by - 12 * g], [bx + s * 17 * g, by - 8 * g], [bx + s * 12 * g, by + 3 * g], [bx + s * 5, by + 5 * g]], k.c1.m);
        for (let i = 0; i < 4; i++) p.line(bx + s * (13 + i * 3) * g, by - (9 - i * 1.5) * g, bx + s * (11 + i * 3) * g, by + (8 - i * 3) * g, k.c2.d);
        p.line(bx + s * 6, by + 2, bx + s * 15 * g, by - 4 * g, k.c1.d);
      });
    });
  }
}

/** behind = drawn before the body (wings, capes, quills); shells are finished by backOver */
export function backBehind(k: K, bx: number, by: number, rx: number, ry: number): void {
  const p = k.p;
  const g = 0.72 + k.age * 0.26;
  const kind = k.a.back ?? 'none';
  switch (kind) {
    case 'wings':
    case 'batwings':
      for (const s of [-1, 1]) wingPoly(k, kind, bx + s * rx * 0.4, by - ry * 0.55, s, g);
      break;
    case 'tinywings':
      for (const s of [-1, 1])
        p.part(k.c2, () => {
          p.poly([[bx + s * rx * 0.7, by - ry * 0.4], [bx + s * (rx + 8), by - ry - 5], [bx + s * (rx + 10), by - 2], [bx + s * (rx + 5), by + 2], [bx + s * rx * 0.7, by + 2]], k.c2.l);
          p.bevel({ ...k.c2, m: k.c2.l });
          p.masked(() => p.line(bx + s * (rx + 2), by - 1, bx + s * (rx + 7), by - ry - 1, k.c2.m));
        });
      break;
    case 'bugwings':
      for (const s of [-1, 1])
        p.part(hex('#7890b0'), () => {
          const w = hex('#dcf0fc');
          p.oval(bx + s * (rx + 6 * g), by - ry * 0.95, 8 * g, 4.6 * g, w);
          p.oval(bx + s * (rx + 4.5 * g), by - ry * 0.1, 6 * g, 3.4 * g, w);
          p.masked(() => {
            p.line(bx + s * rx, by - ry * 0.7, bx + s * (rx + 12 * g), by - ry * 1.05, hex('#98b8d8'));
            p.line(bx + s * (rx + 4 * g), by - ry * 0.8, bx + s * (rx + 8 * g), by - ry * 0.55, hex('#98b8d8'));
            p.line(bx + s * rx, by - ry * 0.1, bx + s * (rx + 9 * g), by - ry * 0.05, hex('#98b8d8'));
          });
        });
      break;
    case 'fairy':
    case 'butterfly':
      for (const s of [-1, 1])
        p.part(k.c3, () => {
          const r: Ramp = kind === 'fairy' ? { ...k.c3, m: k.c3.l, l: k.c3.h ?? k.c3.l, d: k.c3.m } : k.c3;
          p.ball(bx + s * (rx + 6.5 * g), by - ry * 0.9, 8 * g, 9 * g, r);
          p.ball(bx + s * (rx + 5 * g), by + 3.5, 5.4 * g, 5.4 * g, r);
          p.masked(() => {
            p.oval(bx + s * (rx + 7 * g), by - ry * 0.95, 3.2 * g, 3.8 * g, k.c2.l);
            p.oval(bx + s * (rx + 7 * g), by - ry * 0.95, 1.4 * g, 1.8 * g, kind === 'butterfly' ? BLACK : k.c2.m);
            p.oval(bx + s * (rx + 5 * g), by + 4, 1.8 * g, 1.8 * g, k.c2.l);
          });
        });
      break;
    case 'cape':
      p.part(k.c3, () => {
        p.poly([[bx - rx * 0.9, by - ry * 0.85], [bx + rx * 0.9, by - ry * 0.85], [bx + rx + 8 * g, by + ry + 3], [bx + rx * 0.5, by + ry], [bx, by + ry + 3], [bx - rx * 0.5, by + ry], [bx - rx - 8 * g, by + ry + 3]], k.c3.m);
        p.bevel(k.c3);
      });
      break;
    case 'fins':
      p.part(k.c2, () => {
        p.poly([[bx - 5, by - ry + 2], [bx + 2, by - ry - 10 * g], [bx + 8, by - ry + 2]], k.c2.m);
        p.bevel(k.c2);
        p.masked(() => p.line(bx + 1.5, by - ry - 6 * g, bx + 2, by - ry + 2, k.c2.d));
      });
      break;
    case 'spikes':
    case 'quills': {
      const n = kind === 'quills' ? 11 : 6;
      const len = (kind === 'quills' ? 8.5 : 7.5) * g;
      p.part(k.c2, () => {
        for (let i = 0; i < n; i++) {
          const a = -Math.PI * 0.95 + (i / (n - 1)) * Math.PI * 0.9;
          const ex = bx + Math.cos(a) * rx * 0.85;
          const ey = by + Math.sin(a) * ry * 0.85;
          const ll = len * (kind === 'quills' ? 0.8 + (i % 3) * 0.2 : 1);
          p.poly([[ex - Math.sin(a) * 2.5, ey + Math.cos(a) * 2.5], [ex + Math.sin(a) * 2.5, ey - Math.cos(a) * 2.5], [ex + Math.cos(a) * ll, ey + Math.sin(a) * ll]], i % 2 ? k.c2.m : k.c2.l);
        }
      });
      break;
    }
    case 'crystals':
      p.part(k.c3, () => {
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI * 0.88 + (i / 4) * Math.PI * 0.76;
          const ex = bx + Math.cos(a) * rx * 0.8;
          const ey = by + Math.sin(a) * ry * 0.8;
          const len = (7 + (i % 2) * 5) * g;
          p.poly([[ex - Math.sin(a) * 3, ey + Math.cos(a) * 3], [ex + Math.sin(a) * 3, ey - Math.cos(a) * 3], [ex + Math.cos(a) * len, ey + Math.sin(a) * len]], k.c3.m);
        }
        p.bevel(k.c3);
      });
      break;
    case 'leafs':
      for (const s of [-1, 1])
        p.part(k.c3, () => {
          p.poly([[bx + s * rx * 0.6, by], [bx + s * (rx + 11 * g), by - 9 * g], [bx + s * (rx + 13 * g), by - 1], [bx + s * (rx + 6 * g), by + 5]], k.c3.m);
          p.bevel(k.c3);
          p.masked(() => p.line(bx + s * rx * 0.8, by, bx + s * (rx + 11 * g), by - 7 * g, k.c3.d));
        });
      break;
    case 'shell':
    case 'plates':
      p.part(k.c2, () => {
        p.ball(bx + 1.5, by - 1.5, rx + 4.5 * g, ry + 4 * g, k.c2);
      });
      break;
    case 'wool':
      p.part(k.c2, () => {
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          p.ball(bx + Math.cos(a) * (rx + 1.5), by + Math.sin(a) * (ry + 1) - 1, 4.8 * g, 4.6 * g, k.c2);
        }
      });
      break;
    case 'pack':
      p.part(k.c3, () => {
        p.ball(bx + rx * 0.5, by - ry * 0.5, rx * 0.95, ry, k.c3);
        p.masked(() => p.line(bx, by - ry * 0.4, bx + rx * 1.3, by - ry * 0.6, k.c3.d));
      });
      break;
    case 'cannons':
      for (const s of [-1, 1])
        p.part(k.c3, () => {
          p.limb(bx + s * rx * 0.6, by - ry * 0.7, bx + s * (rx + 5), by - ry - 9 * g, 3.4, 3.4, k.c3.m);
          p.bevel(k.c3);
          p.oval(bx + s * (rx + 5.6), by - ry - 10.4 * g, 2.2, 2.2, BLACK);
        });
      break;
    case 'flamemane':
      p.part(FLAME_O, () => {
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI * 0.95 + (i / 5) * Math.PI * 0.9;
          const ex = bx + Math.cos(a) * rx * 0.8;
          const ey = by + Math.sin(a) * ry * 0.8;
          p.poly([[ex - Math.sin(a) * 3.4, ey + Math.cos(a) * 3.4], [ex + Math.sin(a) * 3.4, ey - Math.cos(a) * 3.4], [ex + Math.cos(a) * 9 * g + 2, ey + Math.sin(a) * 11 * g]], FLAME_M);
          p.poly([[ex - Math.sin(a) * 1.4, ey + Math.cos(a) * 1.4], [ex + Math.sin(a) * 1.4, ey - Math.cos(a) * 1.4], [ex + Math.cos(a) * 5 * g, ey + Math.sin(a) * 6 * g]], FLAME_L);
        }
      });
      break;
    default:
      break;
  }
}

/** shells, wool and spines also cover the body when seen from behind */
export function backOver(k: K, bx: number, by: number, rx: number, ry: number): void {
  const p = k.p;
  const kind = k.a.back ?? 'none';
  if (kind === 'shell' || kind === 'plates') {
    if (k.back) {
      p.part(k.c2, () => {
        p.ball(bx, by - 1, rx + 2, ry + 1, k.c2);
        p.masked(() => {
          if (kind === 'plates') for (let i = -1; i <= 1; i++) p.curve(bx - rx, by + i * ry * 0.5, bx, by + i * ry * 0.5 - 3, bx + rx, by + i * ry * 0.5, 0.6, 0.6, k.c2.o);
          else {
            p.oval(bx, by - 1, rx * 0.5, ry * 0.5, k.c2.d);
            p.oval(bx, by - 1, rx * 0.36, ry * 0.36, k.c2.l);
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * Math.PI * 2;
              p.line(bx + Math.cos(a) * rx * 0.5, by - 1 + Math.sin(a) * ry * 0.5, bx + Math.cos(a) * (rx + 2), by - 1 + Math.sin(a) * (ry + 1), k.c2.d);
            }
          }
        });
      });
    } else if (kind === 'plates') {
      p.part(null, () => {
        for (let i = 0; i < 3; i++) p.curve(bx - rx - 2, by - ry * 0.2 + i * 2.5, bx, by - ry - 5 + i * 2.5, bx + rx + 2, by - ry * 0.2 + i * 2.5, 0.6, 0.6, k.c2.o);
      });
    }
  }
  if (kind === 'wool' && k.back) p.part(k.c2, () => p.ball(bx, by, rx + 2, ry + 1, k.c2));
  if ((kind === 'spikes' || kind === 'quills' || kind === 'crystals') && k.back) {
    const cc = kind === 'crystals' ? k.c3 : k.c2;
    p.part(cc, () => {
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 5 - j; i++) {
          const ex = bx + (i - 2 + j * 0.5) * rx * 0.36;
          const ey = by - ry * 0.35 + Math.abs(i - 2) * 2 + j * ry * 0.6;
          p.poly([[ex - 2.4, ey + 3], [ex + 2.4, ey + 3], [ex, ey - 5.5]], (i + j) % 2 ? cc.m : cc.l);
        }
    });
  }
}

// ------------------------------------------------------------------ little extras around the Nixie

export function extras(k: K, hx: number, hy: number, hr: number): void {
  const p = k.p;
  if (k.small) return;
  const sparkle = (x: number, y: number, c: Col): void => {
    p.line(x - 2, y, x + 2, y, c);
    p.line(x, y - 2, x, y + 2, c);
    p.dot(x, y, WHITEC);
  };
  switch (k.a.extra ?? 'none') {
    case 'sparkles':
      p.part(null, () => {
        for (const [dx, dy] of [[-hr - 5, -6], [hr + 6, -9], [hr + 3, 9]] as [number, number][]) sparkle(hx + dx, hy + dy, hex('#fff8b0'));
      });
      break;
    case 'bubbles':
      p.part(hex('#5088c0'), () => {
        p.oval(hx + hr + 5, hy - 8, 2.4, 2.4, hex('#c8ecff'));
        p.dot(hx + hr + 4, hy - 9, WHITEC);
        p.oval(hx + hr + 9, hy - 14, 1.5, 1.5, hex('#c8ecff'));
        p.oval(hx - hr - 6, hy - 3, 1.7, 1.7, hex('#c8ecff'));
      });
      break;
    case 'zzz':
      p.part(null, () => {
        const z = (x: number, y: number, s: number): void => {
          p.line(x, y, x + s, y, hex('#6878c8'));
          p.line(x + s, y, x, y + s, hex('#6878c8'));
          p.line(x, y + s, x + s, y + s, hex('#6878c8'));
        };
        z(hx + hr + 3, hy - 10, 3);
        z(hx + hr + 8, hy - 16, 2);
      });
      break;
    case 'anger':
      p.part(null, () => {
        const x = hx + hr - 1;
        const y = hy - hr + 1;
        const c = hex('#e83030');
        p.line(x - 2, y - 1, x - 1, y - 2, c);
        p.line(x + 1, y - 2, x + 2, y - 1, c);
        p.line(x - 2, y + 1, x - 1, y + 2, c);
        p.line(x + 1, y + 2, x + 2, y + 1, c);
      });
      break;
    case 'drips':
      p.part(k.c3, () => {
        p.oval(hx - hr * 0.6, hy + hr + 4, 1.4, 2.2, k.c3.m);
        p.oval(hx + hr * 0.8, hy + hr + 8, 1.2, 2, k.c3.m);
      });
      break;
    case 'notes':
      p.part(BLACK, () => {
        const x = hx + hr + 5;
        const y = hy - 10;
        p.oval(x, y + 4, 1.6, 1.3, BLACK);
        p.line(x + 1, y + 4, x + 1, y - 2, BLACK);
        p.line(x + 1, y - 2, x + 3, y - 1, BLACK);
      });
      break;
    case 'stars':
      p.part(null, () => {
        sparkle(hx - hr - 6, hy - 10, hex('#fff8b0'));
        for (const [dx, dy] of [[hr + 7, -5], [-hr - 3, 8], [hr + 4, -15]] as [number, number][]) p.dot(hx + dx, hy + dy, hex('#fff8b0'));
      });
      break;
    case 'leaves':
      p.part(k.c3, () => {
        p.poly([[hx + hr + 3, hy - 8], [hx + hr + 8, hy - 11], [hx + hr + 7, hy - 6]], k.c3.m);
        p.poly([[hx - hr - 4, hy + 2], [hx - hr - 9, hy], [hx - hr - 7, hy + 5]], k.c3.m);
      });
      break;
    case 'flames':
      p.part(FLAME_O, () => {
        for (const dx of [-hr - 5, hr + 5]) {
          p.poly([[hx + dx - 2.4, hy + 4], [hx + dx + 2.4, hy + 4], [hx + dx + 0.5, hy - 4]], FLAME_M);
          p.dot(hx + dx, hy + 2, FLAME_L);
        }
      });
      break;
    case 'sweat':
      p.part(hex('#3878b8'), () => p.poly([[hx + hr - 1, hy - hr + 2], [hx + hr + 2, hy - hr + 7], [hx + hr - 3, hy - hr + 7]], hex('#a8dcf8')));
      break;
    case 'orbs':
      for (const [dx, dy] of [[-hr - 7, -2], [hr + 7, -6], [0, -hr - 9]] as [number, number][])
        p.part(k.c3, () => {
          p.ball(hx + dx, hy + dy, 2.6, 2.6, { ...k.c3, m: k.c3.l, l: WHITEC });
        });
      break;
    case 'hearts':
      p.part(hex('#a02048'), () => {
        for (const [dx, dy] of [[hr + 5, -9], [-hr - 6, -4]] as [number, number][]) {
          const x = hx + dx;
          const y = hy + dy;
          p.oval(x - 1.2, y, 1.5, 1.5, hex('#f05080'));
          p.oval(x + 1.2, y, 1.5, 1.5, hex('#f05080'));
          p.poly([[x - 2.6, y + 0.4], [x + 2.6, y + 0.4], [x, y + 3.6]], hex('#f05080'));
        }
      });
      break;
    case 'gloom':
      p.part(null, () => {
        for (let i = 0; i < 4; i++) p.line(hx - hr + 2 + i * 4, hy - hr - 6, hx - hr + 2 + i * 4, hy - hr - 2 - (i % 2) * 2, hex('#5058a0'));
      });
      break;
    default:
      break;
  }
}
