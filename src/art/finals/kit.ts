// Shared bits for the one-off bodies of the fully grown Nixies (the files next to this one). A final form has a body
// of its own, drawn for that one Nixie: no two of them share a silhouette.
import { WHITEC, hex, type Col, type Ramp } from '../raster';
import { eye, type K } from '../nixieparts';

export type Plan = (k: K) => void;

export const darker = (r: Ramp): Ramp => ({ ...r, m: r.d, l: r.d, h: r.m });
export const pale = (r: Ramp): Ramp => ({ ...r, m: r.l, l: r.h ?? r.l, d: r.m, dd: r.m });

export const FLAME: Ramp = { o: hex('#c03010'), d: hex('#e85818'), m: hex('#f87820'), l: hex('#f8e060') };
export const GOLD: Ramp = { o: hex('#a87008'), d: hex('#d8a020'), m: hex('#f8d030'), l: hex('#fff0a0') };
export const BARK: Ramp = { o: hex('#4a3020'), d: hex('#7a5438'), m: hex('#9c7048'), l: hex('#c09868') };
export const STEEL: Ramp = { o: hex('#404858'), d: hex('#788090'), m: hex('#a0a8b8'), l: hex('#d8e0e8') };
export const WATER: Ramp = { o: hex('#2860a0'), d: hex('#4890d0'), m: hex('#68b8f0'), l: hex('#c8ecff') };

/** one eye, for a head seen from the side */
export function eyeAt(k: K, x: number, y: number, kind: string = k.a.eyes ?? 'fierce', sz = 0.9, left = false): void {
  if (k.back) return;
  k.p.part(null, () => eye(k, x, y, kind, sz, left));
}

/** draw something that only knows how to face left facing right instead: pass x as 64 - x */
export function mirrored(k: K, fn: () => void): void {
  k.p.flip = !k.p.flip;
  fn();
  k.p.flip = !k.p.flip;
}

/** a cloud of fur, wool, leaves or smoke: lit balls [x, y, r] in one outline */
export function fluff(k: K, r: Ramp, pts: [number, number, number][], mode: 'full' | 'outer' = 'full'): void {
  k.p.part(r, () => {
    for (const [x, y, rad] of pts) k.p.ball(x, y, rad, rad, r);
  }, mode);
}

/** a flat shape, bevel-shaded, as one outlined part; deco draws on top of it only */
export function shape(k: K, r: Ramp, pts: [number, number][], deco?: () => void, mode: 'full' | 'outer' = 'full', depth = 1): void {
  k.p.part(r, () => {
    k.p.poly(pts, r.m);
    k.p.bevel(r, depth);
    if (deco) k.p.masked(deco);
  }, mode);
}

/** a bevel-shaded tapering limb */
export function arm(k: K, r: Ramp, x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, mode: 'full' | 'outer' = 'full'): void {
  k.p.part(r, () => {
    k.p.limb(x0, y0, x1, y1, r0, r1, r.m);
    k.p.bevel(r);
  }, mode);
}

/** a bevel-shaded curved limb through a control point */
export function bend(k: K, r: Ramp, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, r0: number, r1: number, mode: 'full' | 'outer' = 'full'): void {
  k.p.part(r, () => {
    k.p.curve(x0, y0, cx, cy, x1, y1, r0, r1, r.m);
    k.p.bevel(r);
  }, mode);
}

/** a flame standing at (x, y), w wide and h tall, leaning by `lean` */
export function flame(k: K, x: number, y: number, w: number, h: number, lean = 0, r: Ramp = FLAME): void {
  k.p.part(r.o, () => {
    k.p.poly([[x - w, y], [x + w, y], [x + w * 0.8 + lean * 0.3, y - h * 0.35], [x + lean, y - h], [x - w * 0.25 + lean * 0.5, y - h * 0.5], [x - w * 0.9 + lean * 0.4, y - h * 0.62]], r.m);
    k.p.poly([[x - w * 0.5, y], [x + w * 0.5, y], [x + lean * 0.5, y - h * 0.55]], r.l);
  });
}

/** a four-pointed twinkle */
export function twinkle(k: K, x: number, y: number, c: Col = hex('#fff8b0'), r = 2): void {
  if (k.small) return;
  k.p.part(null, () => {
    k.p.line(x - r, y, x + r, y, c);
    k.p.line(x, y - r, x, y + r, c);
    k.p.dot(x, y, WHITEC);
  });
}

/** a five-pointed star */
export function star(k: K, x: number, y: number, r: number, c: Ramp = GOLD): void {
  k.p.part(c.o, () => {
    const pts: [number, number][] = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 ? r * 0.45 : r;
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    k.p.poly(pts, c.m);
    k.p.dot(x - r * 0.2, y - r * 0.2, c.l);
  });
}

/** three claws pointing along (dx, dy) from (x, y) */
export function claws(k: K, x: number, y: number, dx: number, dy: number, spread = 2, len = 3): void {
  if (k.small) return;
  const n = Math.hypot(dx, dy) || 1;
  const ux = dx / n;
  const uy = dy / n;
  k.p.part(hex('#807868'), () => {
    for (const t of [-1, 0, 1]) {
      const bx = x - uy * t * spread;
      const by = y + ux * t * spread;
      k.p.poly([[bx - uy * 0.9, by + ux * 0.9], [bx + uy * 0.9, by - ux * 0.9], [bx + ux * len, by + uy * len]], hex('#f4f0e0'));
    }
  }, 'outer');
}
