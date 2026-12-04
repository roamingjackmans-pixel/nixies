// Bodies of the 1.1.0 Mystic families: starlight, aurora, moonlight, time and dream.
import { BLACK, mix, type Ramp } from '../raster';
import { paw, shadow } from '../nixieparts';
import { arm, darker, eyeAt, fluff, pale, shape, twinkle, type Plan } from './kit';
import { motes } from './nkit';

/** Nebulafox: sits with its nose lifted to one star, and three tails of dust and starlight drift up behind it */
const nebulafox: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const cloud = k.c2;
  const st = k.c3;
  const dusk: Ramp = { o: c.o, d: c.m, m: mix(c.m, cloud.m, 0.5), l: cloud.m, dd: c.d, h: cloud.l };
  shadow(k, 21);
  // a tail: dark where it leaves the body, thinning into lit dust
  const plume = (pts: [number, number, number][]): void => {
    p.part(c, () => {
      pts.forEach(([x, y, r], i) => {
        const t = i / (pts.length - 1);
        p.ball(x, y, r, r, t < 0.3 ? c : t < 0.62 ? dusk : cloud);
      });
    });
  };
  plume([[47, 53, 3.6], [52.5, 54.5, 4], [57.5, 53.5, 3.6], [61, 50.5, 2.4], [62.5, 47.5, 1.4]]);
  plume([[49, 47, 3.8], [54, 43.5, 4.4], [58, 38.5, 4.6], [60.5, 32.5, 4], [61, 27, 2.8], [60, 23, 1.6]]);
  plume([[45, 44.5, 4], [46.5, 37.5, 4.8], [47, 30, 5.4], [45.5, 22.5, 5.2], [42.5, 15.5, 4.2], [39, 10, 3], [36, 6.5, 1.8]]);
  motes(k, st.l, [[47, 28], [43.5, 17], [59.5, 31], [55, 42], [47, 38], [56, 53.5]]);
  twinkle(k, 46, 22, st.l, 2);
  twinkle(k, 58.5, 37, st.l, 1.6);
  twinkle(k, 41.5, 13, st.l, 1.4);
  // sitting: far foreleg, haunch, chest
  arm(k, far, 31, 45, 31.5, 55.5, 2.5, 2.2);
  paw(k, 30.5, 57.4, 3.2, 1.9, far);
  p.part(c, () => {
    p.ball(39.5, 48.5, 8.8, 8.2, c);
    p.limb(37, 44, 29, 37, 7.4, 5.6, c.m);
    if (!k.small) p.masked(() => {
      // the constellation along its side
      const pts: [number, number][] = [[33, 40], [37, 43], [42, 44.5], [44, 49.5], [39.5, 52]];
      for (let i = 1; i < pts.length; i++) p.line(pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], c.l);
      for (const [x, y] of pts) p.dot(x, y, st.l);
    });
  });
  paw(k, 37, 57.3, 5, 2.1, c);
  arm(k, c, 27, 44, 25, 55.5, 2.7, 2.3);
  paw(k, 23.5, 57.4, 3.4, 1.9, c);
  // the ruff on its chest
  if (!k.back) fluff(k, pale(cloud), [[26.5, 38, 3.6], [28.5, 42, 3.2], [24.5, 41.5, 2.6]], 'outer');
  // neck, ears, head: the muzzle points at the sky
  arm(k, c, 29, 37, 25, 28, 5.2, 4.8, 'outer');
  shape(k, far, [[20, 19.5], [20.5, 8], [25.5, 18]]);
  shape(k, c, [[24.5, 19.5], [29, 7.5], [31.5, 21]], () => p.poly([[26.4, 18.5], [28.8, 11.5], [30, 19.5]], cloud.d));
  p.part(c, () => {
    p.ball(24, 24.5, 7.4, 6.8, c);
    p.poly([[19.5, 19.5], [10.5, 14.5], [9.6, 16.8], [11.6, 19.6], [18.5, 29.5]], c.m);
    if (!k.back) p.masked(() => {
      p.poly([[17, 24], [10.6, 17.4], [12, 20], [18, 29.5], [23, 30.5]], cloud.l);
      p.oval(24.5, 30, 4.4, 2.2, cloud.l);
    });
  });
  if (!k.back) p.part(null, () => {
    p.oval(10.6, 15.8, 1.3, 1.2, BLACK);
    if (!k.small) p.line(12.6, 20.6, 16, 24, c.o);
  });
  eyeAt(k, 21.6, 22.4, k.a.eyes ?? 'slit', 0.8);
  // the star it is looking at
  twinkle(k, 5.5, 6, st.l, 2.6);
};

export const N_MYSTIC: Record<string, Plan> = { nebulafox };
