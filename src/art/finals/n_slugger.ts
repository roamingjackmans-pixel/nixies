// Bodies of the 1.1.0 Slugger families: quake, magma, magnetism, meteor and thunder.
import { BLACK } from '../raster';
import { paw, shadow } from '../nixieparts';
import { arm, bend, darker, eyeAt, flame, shape, type Plan } from './kit';
import { motes, teeth } from './nkit';

/** Magmagator: up out of the crater with its jaws as wide as they go, and the mountain's fire showing inside */
const magmagator: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const lava = k.c2;
  const hot = k.c3;
  shadow(k, 26);
  // the tail, swung up behind, burning at the tip
  bend(k, c, 47, 48, 65, 51, 58.5, 31, 5, 1.7);
  flame(k, 58.5, 31, 2.6, 7.5, -1, { o: lava.o, d: lava.d, m: lava.m, l: hot.m });
  arm(k, far, 32, 48, 28, 55, 3.4, 3);
  paw(k, 26, 57.3, 4.2, 2.1, far);
  arm(k, far, 50, 49, 54, 55.5, 3.2, 2.8);
  paw(k, 55, 57.3, 4, 2.1, far);
  // plates down the back, lit from underneath
  for (const [x, y, h] of [[31, 35, 6], [37, 35, 7.5], [43, 36.5, 6.5], [48.5, 39, 5.5], [53, 42.5, 4]] as [number, number, number][])
    shape(k, lava, [[x - 3, y + 3.5], [x + 3, y + 4], [x + 1.2, y - h]], () => p.poly([[x - 1, y + 3.5], [x + 1.6, y + 3.5], [x + 0.9, y - h + 2.5]], hot.m));
  p.part(c, () => {
    p.limb(28, 43.5, 49, 46, 9.6, 7, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      p.oval(37, 54, 14, 3.2, lava.d);
      if (k.small) return;
      // the hide has cracked, and what is under it shows through
      for (const [a, b, d, e] of [[30, 38, 34, 44], [34, 44, 31, 50], [34, 44, 40, 46.5], [42, 39.5, 45, 45.5], [45, 45.5, 51, 46.5], [45, 45.5, 43, 52], [38, 38, 39, 42]] as [number, number, number, number][]) p.line(a, b, d, e, lava.m);
      p.dot(34, 44, hot.m);
      p.dot(45, 45.5, hot.m);
    });
  });
  arm(k, c, 30, 49.5, 24.5, 55.5, 3.6, 3.2);
  paw(k, 22, 57.3, 4.6, 2.2, c, true);
  arm(k, c, 47, 50, 46, 55.5, 3.6, 3.2);
  paw(k, 44.5, 57.3, 4.6, 2.2, c, true);
  // the neck lifts the head clear
  arm(k, c, 29, 40, 26, 29, 7, 6.2, 'outer');
  // the inside of the mouth
  p.part(lava.o, () => {
    p.poly([[26, 26], [16, 20.5], [7, 14.5], [6.5, 36], [16, 35], [26, 32]], lava.m);
    p.poly([[23.5, 27.5], [11, 21.5], [10.5, 33.5], [23.5, 31]], hot.m);
    p.poly([[20, 28.2], [14, 26], [13.6, 31.4], [20, 30.4]], hot.l);
  });
  // lower jaw, then the skull and the upper
  arm(k, c, 25, 32.5, 6.5, 39, 3.6, 2.4);
  teeth(k, 22, 30.2, 6, 36.2, 6, -0.34, -0.94, 2.8);
  p.part(c, () => p.ball(27.5, 19, 3.2, 2.8, c));
  p.part(c, () => {
    p.ball(26, 24, 6.8, 6.4, c);
    p.limb(23, 22, 6.5, 11.5, 4.4, 2.5, c.m);
    p.ball(6.2, 10, 2.2, 2, c);
    p.bevel(c);
    if (!k.small) p.masked(() => {
      p.line(20, 17, 16, 19.5, lava.m);
      p.line(16, 19.5, 17, 22, lava.m);
      p.line(28, 27, 31, 30, lava.m);
      p.dot(6, 9.6, BLACK);
    });
  });
  teeth(k, 20.5, 25.6, 5, 15.2, 6, -0.54, 0.84, 2.8);
  eyeAt(k, 25.4, 21.6, 'slit', 0.72);
  motes(k, hot.m, [[12, 6], [16, 3], [3, 21], [9, 27], [1, 30]]);
  motes(k, lava.m, [[14, 9], [2, 25], [19, 7]]);
};

export const N_SLUGGER: Record<string, Plan> = { magmagator };
