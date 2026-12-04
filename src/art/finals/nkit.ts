// Shared bits for the bodies of the 1.1.0 Nixies (the n_*.ts files): the elements they are crossed with.
import { hex, type Col, type Ramp } from '../raster';
import type { K } from '../nixieparts';

const TOOTH_O = hex('#807868');
const TOOTH = hex('#f8f4e0');

/** a fork of lightning starting at (x, y) and striking downward; side -1 leans it left, 1 right */
export function bolt(k: K, x: number, y: number, side = 1, size = 1, r: Ramp = k.c3): void {
  if (k.small) return;
  const s = side * size;
  const v = size;
  k.p.part(r.o, () => {
    k.p.poly([[x, y], [x + 3 * s, y + 5.5 * v], [x + 0.8 * s, y + 5.8 * v], [x + 4.5 * s, y + 12.5 * v], [x - 1.6 * s, y + 6.6 * v], [x + 0.6 * s, y + 6.2 * v], [x - 2.4 * s, y + 0.8 * v]], r.m);
    k.p.masked(() => k.p.line(x - 0.6 * s, y + 1, x + 1.6 * s, y + 5.6 * v, r.l));
  });
}

/** a thin leg from (x0, y0) to a webbed foot at (x1, y1); knee bends it when given (the y of the joint) */
export function webfoot(k: K, r: Ramp, x0: number, y0: number, x1: number, y1: number, dir = 1, knee?: number): void {
  const p = k.p;
  p.part(r, () => {
    if (knee === undefined) p.limb(x0, y0, x1, y1, 1.2, 1.1, r.m);
    else {
      const kx = (x0 + x1) / 2 + dir * 1.5;
      p.limb(x0, y0, kx, knee, 1.2, 1.1, r.m);
      p.limb(kx, knee, x1, y1, 1.1, 1, r.m);
    }
    p.poly([[x1, y1 - 1.2], [x1 - 3.4 * dir, y1 + 1.4], [x1 + 2.6 * dir, y1 + 1.4]], r.m);
  });
}

/** a row of n teeth from (x0, y0) to (x1, y1), each pointing along (nx, ny) */
export function teeth(k: K, x0: number, y0: number, x1: number, y1: number, n: number, nx: number, ny: number, len = 2.6, c: Col = TOOTH): void {
  if (k.small) n = Math.max(2, Math.round(n / 2));
  const p = k.p;
  const dx = (x1 - x0) / n;
  const dy = (y1 - y0) / n;
  p.part(TOOTH_O, () => {
    for (let i = 0; i < n; i++) {
      const ax = x0 + dx * i;
      const ay = y0 + dy * i;
      p.poly([[ax, ay], [ax + dx * 0.85, ay + dy * 0.85], [ax + dx * 0.42 + nx * len, ay + dy * 0.42 + ny * len]], c);
    }
  }, 'outer');
}

/** loose sparks, embers, snow or dust: single pixels (never on the icon) */
export function motes(k: K, c: Col, pts: [number, number][]): void {
  if (k.small) return;
  k.p.part(null, () => {
    for (const [x, y] of pts) k.p.dot(x, y, c);
  });
}

/** a quadratic curve's point at t */
export function along(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, t: number): [number, number] {
  const u = 1 - t;
  return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1];
}
