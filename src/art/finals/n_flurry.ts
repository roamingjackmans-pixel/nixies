// Bodies of the 1.1.0 Flurry families: wind, sparks, sand and sunlight. One body to a form, young ones included.
import { ramp } from '../raster';
import { face, shadow } from '../nixieparts';
import { darker, eyeAt, fluff, shape, type Plan } from './kit';
import { bolt, webfoot } from './nkit';

/** Gustlet: a ball of down leaning into a gale it is far too small for, wings out, feet braced wide */
const gustlet: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const leg = ramp('#e8a048');
  shadow(k, 13);
  // the wind it is leaning into
  if (!k.small) p.part(null, () => {
    p.line(2, 27, 11, 27, w.d);
    p.line(5, 36, 12, 36, w.d);
    p.line(1, 46, 9, 46, w.d);
    p.line(50, 30, 61, 29, w.d);
    p.line(54, 50, 62, 49, w.d);
  });
  webfoot(k, leg, 25.5, 52, 23.5, 57.4, -1);
  webfoot(k, leg, 38, 52, 40.5, 57.4, 1);
  // the far wing is blown straight back
  shape(k, darker(c), [[39, 41], [51, 34], [56, 36], [52, 39], [56, 42], [50, 44], [42, 48]]);
  fluff(k, c, [[33, 46, 9.4], [28.5, 44, 6.6], [37.5, 43.5, 7.2], [32, 50, 7.6]]);
  if (!k.back) p.part(null, () => p.oval(30.5, 48.5, 6, 5.2, w.m, true), 'outer');
  // the near wing reaches forward for balance
  shape(k, c, [[24.5, 42], [13, 38.5], [10.5, 41.5], [15, 43], [12, 46.5], [18, 47], [24, 48.5]]);
  // down streaming off the back of its head
  shape(k, c, [[34, 21], [44, 14], [39.5, 24]]);
  shape(k, c, [[36, 25], [49, 22], [40, 29]]);
  shape(k, c, [[36, 30], [47, 31], [38, 34]]);
  p.part(c, () => p.ball(28.5, 30, 9.6, 8.8, c));
  if (!k.back) p.part(leg, () => p.poly([[26.4, 33.6], [30.2, 33.6], [28.3, 37.4]], leg.m));
  face(k, 28.3, 30, 4.4, 0.95, -99);
};

/** Squallwing: head down into the weather, one foot forward, wings up at the top of a beat */
const squallwing: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const y = k.c3;
  shadow(k, 17);
  shape(k, far, [[39, 36], [47, 21], [56, 8], [59.5, 11], [56, 16], [59.5, 19], [54, 23], [56.5, 27], [49.5, 30], [45, 40]], () => {
    p.line(41, 35, 57, 10, far.o);
    p.line(44, 36, 58, 19, far.o);
  });
  shape(k, far, [[43, 43], [57, 41.5], [61.5, 45], [56, 46.5], [60, 50.5], [50, 50], [44, 48.5]]);
  webfoot(k, y, 35, 49.5, 36.5, 57.4, 1);
  webfoot(k, y, 27.5, 49, 22.5, 57.4, -1);
  p.part(c, () => {
    p.limb(26, 40.5, 42, 45, 8.6, 6.4, c.m);
    p.bevel(c, 2);
    if (!k.back) p.masked(() => {
      p.oval(27, 47, 10.5, 4.6, w.m);
      p.oval(24, 45.5, 6, 3.4, w.l);
    });
  });
  // the near wing, raised
  shape(k, c, [[37, 37.5], [36, 22], [31, 6], [27, 7.5], [29, 13.5], [25, 15], [29, 21], [26, 23], [30, 28.5], [28, 32], [31, 41.5]], () => {
    p.line(35.5, 36, 30.5, 9, c.d);
    p.line(33.5, 37, 27, 16.5, c.d);
    p.line(32, 38, 27.5, 24.5, c.d);
    p.poly([[36.6, 36], [36, 26], [33.4, 29], [33, 38.5]], w.m);
  });
  p.part(c, () => {
    p.ball(19.5, 33, 6.8, 6.2, c);
    if (!k.back) p.masked(() => p.oval(18.5, 37, 5.2, 2.8, w.m));
  });
  shape(k, c, [[23, 27.5], [31.5, 23.5], [26.5, 30.5]]);
  if (!k.back) shape(k, y, [[14.2, 32.6], [6.5, 35.6], [14.2, 37]], () => p.line(8, 35.4, 14.2, 35.2, y.o));
  eyeAt(k, 18.4, 31.6, 'fierce', 0.8);
};

/**
 * Tempestrel: comes straight at you over the sea on wings as wide as the picture, its feet pattering on the water
 * as a storm petrel's do, and lightning falling from both wingtips
 */
const tempestrel: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const dark = ramp('#343c50');
  shadow(k, 12);
  // rings on the water where its feet come down
  if (!k.small) p.part(null, () => {
    for (const [x, r] of [[25.5, 5], [38.5, 5]] as [number, number][]) {
      p.line(x - r, 58.8, x + r, 58.8, w.m);
      p.line(x - r + 2, 60.6, x + r - 2, 60.6, w.d);
    }
  });
  // the fork of its tail shows behind
  for (const s of [-1, 1]) shape(k, far, [[32 + s * 1.5, 43], [32 + s * 10, 53], [32 + s * 6, 51.5], [32 + s * 4.5, 55], [32 + s * 1, 49]]);
  webfoot(k, dark, 29.6, 46, 26.5, 57.4, -1);
  webfoot(k, dark, 34.4, 46, 37.5, 57.4, 1);
  // long narrow wings, bent at the wrist
  for (const s of [-1, 1]) {
    const X = (d: number): number => 32 + s * d;
    shape(k, c, [[X(4), 30.5], [X(11), 21.5], [X(19), 17], [X(26), 20.5], [X(31.6), 30], [X(27), 27], [X(27.4), 32], [X(22.6), 27.4], [X(22), 33], [X(17.4), 28], [X(15.6), 34.5], [X(11), 30.5], [X(5), 39.5]], () => {
      p.poly([[X(5), 33], [X(11), 25.4], [X(18.4), 21.4], [X(17.4), 25.4], [X(10.4), 29.4], [X(5.4), 37.4]], k.back ? far.m : w.m);
      p.line(X(12), 22.4, X(19), 18.4, c.l);
      p.line(X(19), 18.4, X(25.6), 21.6, c.l);
      p.line(X(20), 22, X(22.4), 31, c.d);
      p.line(X(24.6), 23, X(27.2), 30.4, c.d);
    });
  }
  p.part(c, () => {
    p.ball(32, 39, 7.2, 9, c);
    p.masked(() => {
      if (!k.back) p.oval(32, 42.5, 5, 6, w.m);
      // the white rump every petrel has
      else p.oval(32, 46, 5.4, 2.6, w.l);
    });
  });
  p.part(c, () => p.ball(32, 28.4, 6.6, 6.1, c));
  // a hooked bill with the tube along the top
  if (!k.back) shape(k, dark, [[30, 30.4], [34, 30.4], [32.8, 36.4], [31.4, 35.4]], () => p.line(32, 30.6, 32, 33, dark.l));
  face(k, 32, 27.6, 3.5, 0.8, -99);
  bolt(k, 1.6, 30.5, 1, 1.3);
  bolt(k, 62.4, 30.5, -1, 1.3);
};

export const N_FLURRY: Record<string, Plan> = { gustlet, squallwing, tempestrel };
