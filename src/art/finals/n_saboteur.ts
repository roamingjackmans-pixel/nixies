// Bodies of the 1.1.0 Saboteur families: omen, frost, drought, the deep and eclipse.
import { BLACK, WHITEC, type Ramp } from '../raster';
import { shadow } from '../nixieparts';
import { darker, pale, shape, type Plan } from './kit';
import { motes } from './nkit';

/** Winterwidow: reared up on six legs with the front pair raised like ice picks, in the middle of its own frost */
const winterwidow: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const ice = pale(k.c2);
  const red = k.c3;
  shadow(k, 25);
  // the web: threads of frost behind it
  if (!k.small) p.part(null, () => {
    for (const [x, y] of [[1, 3], [32, -2], [63, 3], [-2, 30], [66, 30]] as [number, number][]) p.line(32, 24, x, y, k.c2.d);
    for (const r of [14, 23]) {
      const ring: [number, number][] = [[32 - r * 1.25, 24 + r * 0.25], [32 - r * 0.9, 24 - r * 0.62], [32, 24 - r * 0.86], [32 + r * 0.9, 24 - r * 0.62], [32 + r * 1.25, 24 + r * 0.25]];
      for (let i = 1; i < ring.length; i++) p.line(ring[i - 1]![0], ring[i - 1]![1], ring[i]![0], ring[i]![1], k.c2.d);
    }
  });
  // a leg: hip, a knee rimed with frost, and a point
  const leg = (s: number, hx: number, hy: number, kx: number, ky: number, fx: number, fy: number, r: Ramp): void => {
    p.part(r, () => {
      p.limb(32 + s * hx, hy, 32 + s * kx, ky, 1.7, 1.4, r.m);
      p.limb(32 + s * kx, ky, 32 + s * fx, fy, 1.4, 0.7, r.m);
      p.bevel(r);
    });
    p.part(ice, () => p.ball(32 + s * kx, ky, 1.8, 1.7, ice));
  };
  for (const s of [-1, 1]) {
    leg(s, 4, 46, 9.5, 49, 11.5, 58.6, far);
    leg(s, 5, 45, 16, 41, 20.5, 58.6, far);
  }
  const abdomen = (): void => p.part(c, () => {
    p.ball(32, 23.5, 13.6, 12.6, c);
    p.masked(() => {
      // frost lies on the top of it, and runs down in points
      p.oval(32, 12, 12.5, 4.6, ice.m);
      for (const [x, d] of [[22, 5], [27, 7.5], [32, 5.5], [37, 8], [42, 5]] as [number, number][]) p.poly([[x - 2.6, 13], [x + 2.6, 13], [x, 13 + d]], ice.m);
      // the hourglass
      p.poly([[27.5, 21.5], [36.5, 21.5], [32, 27]], red.m);
      p.poly([[32, 27], [36.5, 32.5], [27.5, 32.5]], red.m);
      p.line(28.5, 22, 35.5, 22, red.l);
    });
  });
  const thorax = (): void => p.part(c, () => {
    p.ball(32, 44.5, 8.2, 7, c);
    p.masked(() => p.oval(32, 39.5, 6, 2, ice.m));
  });
  if (k.back) {
    thorax();
    abdomen();
  } else {
    abdomen();
    thorax();
  }
  for (const s of [-1, 1]) {
    leg(s, 6, 45, 21.5, 36, 28.5, 58.6, c);
    // the front pair, raised
    leg(s, 6, 42.5, 20.5, 27, 26.5, 7.5, c);
  }
  if (k.back) return;
  // fangs of ice, and too many eyes
  for (const s of [-1, 1]) shape(k, ice, [[32 + s * 1, 48.5], [32 + s * 4, 48.5], [32 + s * 2, 54.5]]);
  p.part(null, () => {
    for (const s of [-1, 1]) {
      p.oval(32 + s * 3.2, 43.6, 2.1, 2.3, BLACK);
      p.oval(32 + s * 3.2, 43.8, 1.3, 1.5, red.m);
      p.dot(32 + s * 3.2 - 0.6, 43, WHITEC);
      if (k.small) continue;
      p.dot(32 + s * 6, 41.4, red.m);
      p.dot(32 + s * 1.4, 40.6, red.m);
    }
  });
  motes(k, WHITEC, [[9, 20], [55, 16], [13, 44], [51, 47], [44, 3], [20, 4]]);
};

export const N_SABOTEUR: Record<string, Plan> = { winterwidow };
