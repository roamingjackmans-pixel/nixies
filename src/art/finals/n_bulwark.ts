// Bodies of the 1.1.0 Bulwark families: granite, glacier, iron, coral and basalt. One body to a form, young ones
// included.
import { BLACK, WHITEC, hex, mix, ramp, type Col, type Ramp } from '../raster';
import { face, paw, shadow, type K } from '../nixieparts';
import { STEEL, arm, bend, claws, darker, eyeAt, pale, shape, twinkle, type Plan } from './kit';
import { along, motes } from './nkit';

type Pt = [number, number];
type Seg = [number, number, number, number];

/** clear ice: tusks, floes, bergs */
const ICE: Ramp = { o: hex('#4878a8'), d: hex('#98c8e8'), m: hex('#d0ecfc'), l: WHITEC };

/** a handful of straight lines (cracks, seams, folds) */
function seams(k: K, c: Col, segs: Seg[]): void {
  for (const [a, b, d, e] of segs) k.p.line(a, b, d, e, c);
}

/** Gravelback: toddles along with its nose up, and the stones it has not grown into bounce off its back */
const gravelback: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const bel = k.c2;
  const st = k.c3;
  const st2 = ramp('#a09890');
  const st3 = ramp('#c4bcb0');
  shadow(k, 17);
  // the stone that has just come off
  shape(k, st2, [[51, 26.5], [55, 24.5], [58.5, 27.5], [57.5, 32], [52.5, 32.5]]);
  if (!k.small) p.part(null, () => {
    p.line(50, 34.5, 51.5, 36.5, st.m);
    p.line(54.5, 35, 55.5, 37.5, st.m);
  });
  // a stub of a tail, with one pebble on the end of it
  bend(k, c, 46, 48.5, 55, 53, 58.5, 46.5, 3.8, 2.4);
  shape(k, st, [[55, 46], [56.5, 41.5], [60.5, 41.5], [62, 45.5], [59.5, 48.5]]);
  arm(k, far, 31.5, 52, 30.5, 55.8, 2.9, 2.6);
  arm(k, far, 45, 52, 46.5, 55.8, 2.9, 2.6);
  p.part(c, () => {
    p.ball(37, 46.5, 12.5, 8.8, c);
    if (!k.back) p.masked(() => p.oval(34, 54.5, 10, 3.2, bel.m));
  });
  // nubs along its side, where the spikes will be
  if (!k.small) for (const x of [32, 38, 44]) shape(k, bel, [[x - 1.6, 48], [x + 1.6, 48], [x - 0.6, 51]]);
  arm(k, c, 42, 52.5, 41.5, 55.8, 3.1, 2.8);
  // one forefoot in the air
  arm(k, c, 28.5, 51, 23, 53.4, 2.9, 2.6);
  // the stones: loose, and none of them the same
  shape(k, st2, [[42.5, 43], [43, 36.5], [47.5, 34.5], [51, 38.5], [49.5, 43.5], [45.5, 45]]);
  shape(k, st3, [[26.5, 43], [26, 37.5], [30, 34.5], [34, 37], [33.5, 42.5], [29.5, 44.5]]);
  shape(k, st, [[32.5, 40.5], [33, 32.5], [38, 29], [43.5, 31.5], [44, 39.5], [38, 42]], () => {
    p.line(38, 30, 39, 36, st.d);
    p.line(39, 36, 43, 37.5, st.d);
  });
  shape(k, st3, [[37.5, 30], [39, 25.5], [43, 25], [44.5, 28.5], [41.5, 31]]);
  // the head: a beak, and two nubs where the horns will be
  shape(k, bel, [[25, 38], [30.5, 34.5], [29, 41]]);
  p.part(c, () => {
    p.ball(21, 43, 8, 7.2, c);
    p.poly([[15, 42], [11, 46.5], [12, 50], [18, 50]], c.m);
    if (!k.back) p.masked(() => p.poly([[14.5, 44], [10, 46.5], [11.5, 51], [17, 51]], bel.m));
  });
  if (!k.back && !k.small) p.part(null, () => {
    p.dot(12.6, 46.2, c.o);
    p.line(13.5, 49, 18.5, 48.6, c.o);
  });
  eyeAt(k, 20.5, 41.5, 'big', 0.95);
};

/** Boulderhide: lying down like the outcrop it is taken for, its tail drawn round beside it, and a bird has moved in */
const boulderhide: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const bel = k.c2;
  const moss = k.c3;
  const rock = ramp(mix(c.m, bel.m, 0.4));
  shadow(k, 25);
  // the tail lies round to one side, its little club on the ground
  bend(k, far, 47, 52, 61, 58, 58, 47, 3, 2.2);
  shape(k, rock, [[54.5, 46.5], [56, 41.5], [60, 40.5], [62, 44.5], [60.5, 48.5], [56.5, 49]]);
  // spikes along the edge of the shell
  for (const s of [-1, 1]) {
    shape(k, bel, [[32 + s * 18, 40], [32 + s * 26.5, 43], [32 + s * 19, 46]]);
    shape(k, bel, [[32 + s * 17, 47], [32 + s * 25, 51.5], [32 + s * 16, 53]]);
    shape(k, bel, [[32 + s * 15, 33], [32 + s * 23.5, 34], [32 + s * 18, 39]]);
  }
  for (const s of [-1, 1]) paw(k, 32 + s * 14.5, 56.2, 5.2, 2.6, far);
  // the knobs of the ridge
  for (const [x, y] of [[17, 31], [24.5, 26], [32, 24], [39.5, 26], [47, 31]] as Pt[])
    shape(k, rock, [[x - 4.4, y + 3], [x - 2.6, y - 4.4], [x + 2, y - 5.4], [x + 4.6, y + 3]]);
  p.part(c, () => {
    p.ball(32, 41, 20.5, 15.5, c);
    if (!k.small) p.masked(() => {
      // the stones have knit: seams between the plates
      seams(k, c.d, [[12, 37, 21, 34], [21, 34, 30, 35.5], [30, 35.5, 39, 33.5], [39, 33.5, 52, 37], [21, 34, 19, 27], [30, 35.5, 31, 27], [39, 33.5, 42, 27],
        [14, 44.5, 23, 43], [23, 43, 21, 34], [41, 43, 39, 33.5], [41, 43, 51, 45], [23, 43, 20, 52], [41, 43, 44, 52]]);
      // lichen
      p.oval(21, 30, 4.4, 2.4, moss.m);
      p.oval(18.5, 31, 1.6, 1.2, moss.l);
      p.oval(44, 38.5, 4, 2.6, moss.m);
      p.oval(45, 37.6, 1.6, 1, moss.l);
      p.oval(34, 30.5, 2.4, 1.4, moss.m);
      p.oval(15, 41, 2, 1.6, moss.d);
    });
  });
  if (k.back) return;
  // the head rests in front, heavy-lidded
  for (const s of [-1, 1]) shape(k, bel, [[32 + s * 5.5, 43], [32 + s * 11.5, 41], [32 + s * 8.5, 47.5]]);
  p.part(c, () => {
    p.ball(32, 48.5, 8.6, 7, c);
    p.masked(() => p.oval(32, 54.5, 5, 2.8, bel.m));
  });
  if (!k.small) p.part(null, () => {
    p.dot(30.4, 53.6, c.o);
    p.dot(33.6, 53.6, c.o);
  });
  face(k, 32, 47.5, 4.5, 0.74, -99);
  // the lodger
  if (!k.small) {
    const bird = ramp('#f0e4d0');
    p.part(bird, () => {
      p.ball(46.5, 22.5, 2.6, 2.4, bird);
      p.poly([[48.5, 22.5], [52, 20.5], [49, 24.5]], bird.m);
    });
    p.part(null, () => {
      p.dot(45.4, 21.8, BLACK);
      p.dot(43.4, 22.6, hex('#e8a048'));
    });
  }
};

/** Cragodon: planted, head low, the tail and its boulder held up over the ridge: it is waiting for you to try */
const cragodon: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const rock = k.c2;
  const moss = k.c3;
  shadow(k, 28);
  // the tail, up and over, and the boulder on the end of it
  bend(k, c, 48, 43, 65, 46, 56.5, 25, 5.4, 3);
  shape(k, rock, [[47, 21], [48, 13], [52.5, 8], [59, 8.5], [62.2, 14], [61.5, 22], [57, 26.5], [51, 26]], () => {
    seams(k, rock.d, [[53, 9, 52.5, 16], [52.5, 16, 57, 20], [52.5, 16, 48, 19], [57, 20, 57, 26]]);
    p.oval(58.5, 13.5, 2.4, 1.8, moss.m);
    p.dot(58, 13, moss.l);
  }, 'full', 2);
  arm(k, far, 20, 51, 18, 55.6, 4, 3.6);
  arm(k, far, 43, 51, 46, 55.6, 4, 3.6);
  // the ridge: crags of granite
  for (const [x, y, h] of [[13.5, 36, 6], [19.5, 34, 12], [26.5, 32.5, 17], [34, 32.5, 21], [41.5, 34, 14], [47.5, 37, 7]] as [number, number, number][])
    shape(k, rock, [[x - 4.6, y + 4], [x - 2.4, y - h * 0.5], [x + 0.4, y - h], [x + 2.6, y - h * 0.45], [x + 4.8, y + 4]], () => {
      p.poly([[x - 4.6, y + 4], [x - 2.4, y - h * 0.5], [x + 0.4, y - h], [x - 0.2, y + 4]], rock.l);
      p.line(x + 0.4, y - h, x - 0.2, y + 4, rock.d);
      if (h > 10) p.oval(x - 2.4, y + 1.5, 2.6, 2, moss.m);
    });
  p.part(c, () => {
    p.limb(20.5, 43.5, 44, 44.5, 11.5, 10.5, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      if (!k.back) p.oval(31, 55, 16, 2.6, rock.d);
      if (k.small) return;
      seams(k, c.d, [[11, 42, 23, 40], [23, 40, 36, 41], [36, 41, 54, 40.5], [23, 40, 21, 34], [36, 41, 38, 34], [12, 48, 28, 47], [28, 47, 30, 40.5], [28, 47, 45, 48], [45, 48, 46, 41]]);
      p.oval(41, 44.5, 2.6, 1.6, moss.m);
      p.oval(18.5, 44.5, 2, 1.4, moss.m);
      p.dot(40.5, 44, moss.l);
    });
  });
  // spikes along the flank
  for (const x of [22, 29, 36, 43]) shape(k, rock, [[x - 2.4, 49.5], [x + 2.2, 49.5], [x - 1.4, 54]]);
  arm(k, c, 25.5, 52, 23.5, 55.6, 4.4, 4);
  claws(k, 21, 57.6, -1, 0.1, 1.7, 2.4);
  arm(k, c, 40, 52, 41, 55.6, 4.4, 4);
  claws(k, 38.6, 57.6, -1, 0.1, 1.7, 2.4);
  // the head, carried low
  shape(k, rock, [[12, 41], [19.5, 34], [18, 44]]);
  p.part(c, () => {
    p.ball(11, 46, 7.8, 6.8, c);
    p.poly([[6.5, 41.5], [2.2, 48], [3, 53], [10, 53.4]], c.m);
    if (!k.back) p.masked(() => p.poly([[5.6, 46.5], [0, 48], [2, 54], [8.5, 54]], rock.m));
  }, 'outer');
  shape(k, rock, [[14.5, 50.5], [20, 52.5], [14.5, 54.5]]);
  if (!k.back && !k.small) p.part(null, () => {
    p.dot(3, 48.6, c.o);
    p.line(4, 52, 11, 51.6, c.o);
  });
  eyeAt(k, 11.5, 44.6, 'tired', 1);
  motes(k, rock.d, [[45, 7], [62, 29]]);
};

/** Floepup: flat on its floe with a flipper hooked over the edge, looking up at you: it is not letting go */
const floepup: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const sea = k.c3;
  shadow(k, 27);
  if (!k.small) p.part(null, () => {
    p.line(1, 55, 5, 55, sea.m);
    p.line(59, 54, 63, 54, sea.m);
    p.line(2, 58, 7, 58, sea.l);
    p.line(57, 58, 62, 58, sea.l);
  });
  // the floe: its edge, then the top of it
  shape(k, { ...ICE, m: ICE.d, d: sea.m, l: ICE.m }, [[5, 48], [59, 47], [60.5, 52], [55, 57.6], [12, 58.2], [4.5, 53.5]], () => {
    seams(k, sea.m, [[18, 52, 16.5, 58], [36, 52, 37.5, 58], [50, 51, 49, 57]]);
  });
  shape(k, w, [[4.5, 48.5], [13, 44.5], [52, 43.5], [60, 47], [57, 51], [11, 52]], () => {
    seams(k, ICE.d, [[40, 44, 44, 51], [44, 48, 52, 47]]);
  });
  // the hind flippers
  shape(k, far, [[49, 41.5], [57.5, 38], [60, 41], [56.5, 43], [59, 46], [51, 46]]);
  arm(k, c, 42, 42, 51.5, 44, 5.2, 3.2);
  p.part(c, () => {
    p.ball(33, 40, 11.5, 7.8, c);
    if (!k.back) p.masked(() => p.oval(30, 47, 9, 2.6, w.d));
  });
  // the head, chin on the ice
  p.part(c, () => {
    p.ball(20, 36.5, 9, 8.2, c);
    if (!k.back) p.masked(() => p.oval(14, 41.2, 5.6, 3.4, w.m));
  });
  if (!k.back) p.part(null, () => {
    p.oval(11.6, 38.6, 1.7, 1.2, BLACK);
    if (k.small) return;
    p.dot(13, 41.6, c.d);
    p.dot(15.4, 42.4, c.d);
    p.dot(17.6, 41.6, c.d);
  });
  eyeAt(k, 20.5, 34.8, 'sparkle', 1);
  // the near flipper, hooked over the edge
  shape(k, c, [[26.5, 42], [31, 45.5], [24, 50], [17.5, 53.5], [14.5, 52], [16, 49.5], [22, 46]], () => {
    seams(k, c.d, [[17, 51.5, 21, 49.5], [18.5, 53, 23, 50.5]]);
  });
  // tusks no longer than a milk tooth
  if (!k.back && !k.small) {
    shape(k, ICE, [[11.6, 44], [13.8, 44], [12.6, 47.6]]);
    shape(k, ICE, [[15.4, 44.6], [17.6, 44.6], [16.6, 48]]);
  }
};

/** Frostusk: hauled out beside the hole it keeps open, chest up, tusks grounded on the ice: on watch */
const frostusk: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const sea = k.c3;
  shadow(k, 25);
  // the breathing hole
  p.part(ICE.d, () => {
    p.oval(10.5, 57.4, 8.2, 2, sea.d);
    if (!k.small) p.line(6, 57, 12, 57, sea.l);
  });
  // hind flippers
  shape(k, far, [[50, 50], [59, 46.5], [62, 49.5], [58.5, 52], [61.5, 55], [52, 56]]);
  // the far foreflipper
  arm(k, far, 23, 46, 17, 55, 3.6, 3);
  shape(k, far, [[19, 54], [10, 55.5], [10, 58], [20.5, 58.2]]);
  // slabs of pack ice along the back
  shape(k, ICE, [[46.5, 43.5], [49.5, 38.5], [54.5, 40], [56.5, 45], [53.5, 49]]);
  shape(k, ICE, [[38.5, 36.5], [42, 30], [47.5, 32], [49.5, 37], [47, 42.5]], () => seams(k, ICE.d, [[43.5, 31.5, 44.5, 38]]));
  shape(k, ICE, [[29, 30], [31.5, 23], [37.5, 24.5], [40.5, 29], [39.5, 35]], () => seams(k, ICE.d, [[34, 24.5, 35.5, 31]]));
  p.part(c, () => {
    p.limb(27.5, 39, 40, 47.5, 11, 10.4, c.m);
    p.limb(40, 47.5, 56, 53.5, 10.4, 4, c.m);
    p.limb(27.5, 39, 23, 30, 9, 7, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      if (!k.back) {
        p.oval(21, 43, 6, 9, mix(c.m, w.m, 0.55));
        p.oval(31, 56.5, 12, 2.6, mix(c.m, w.m, 0.55));
      }
      if (k.small) return;
      // folds of hide
      seams(k, c.d, [[30, 30, 33.5, 36], [33, 31, 36, 36], [44, 42, 46.5, 50], [50, 46.5, 51.5, 52]]);
    });
  });
  // the near hind flipper
  shape(k, c, [[52, 52], [60, 53.5], [62, 56.5], [59.5, 58.4], [52, 58.4]], () => seams(k, c.d, [[55, 55, 61, 56.5]]));
  // the far tusk, then the head, then the near one
  if (!k.back) shape(k, { ...ICE, m: ICE.d, l: ICE.m }, [[11.5, 33], [14.5, 33], [12.6, 50.5], [10.6, 47]]);
  p.part(c, () => {
    p.ball(21, 27.5, 8.2, 7.6, c);
    p.ball(15, 31.5, 5.2, 4.6, k.back ? c : w);
    if (k.back || k.small) return;
    p.masked(() => {
      for (const [x, y] of [[12.5, 30], [15, 31.5], [13, 33], [17, 33.6], [16.6, 29.6]] as Pt[]) p.dot(x, y, c.d);
    });
  });
  if (!k.back) {
    shape(k, ICE, [[15.6, 34.5], [19.6, 34.5], [18.4, 47], [16.2, 53], [14.6, 49]], () => {
      // a ring for every winter
      if (!k.small) seams(k, ICE.d, [[15.6, 39, 19.2, 39], [15.2, 43, 18.8, 43], [15, 47, 17.8, 47]]);
      p.line(16.4, 35, 15.6, 48, WHITEC);
    });
    p.part(null, () => p.oval(11, 29.2, 1.7, 1.2, BLACK));
  }
  eyeAt(k, 22.5, 25.5, 'tired', 0.78);
  // the near foreflipper, planted
  arm(k, c, 28, 46.5, 24, 54.5, 4.2, 3.4);
  shape(k, c, [[26.5, 53], [14.5, 55.4], [13.5, 58.4], [27.5, 58.4]], () => seams(k, c.d, [[16, 56.5, 22, 55.5], [17, 58, 23, 57]]));
  motes(k, WHITEC, [[36, 19], [45, 25], [53, 33]]);
};

/**
 * Bergwalrus: asleep in the sea with an iceberg on its back; only its head is above the water, and the rest goes
 * down and down
 */
const bergwalrus: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const sea = k.c3;
  const deep = ramp(mix(sea.m, sea.o, 0.25));
  const WL = 35;
  shadow(k, 28);
  // under the water: flippers, and the bulk of it
  for (const s of [-1, 1]) shape(k, darker(deep), [[32 + s * 19, 47], [32 + s * 28.5, 46], [32 + s * 29.6, 52], [32 + s * 25.5, 58], [32 + s * 18, 57]]);
  p.part(deep, () => {
    p.ball(32, 47, 26.5, 11.6, deep);
    // light coming down through the water
    if (!k.small) p.masked(() => seams(k, deep.l, [[10, 42, 16, 42], [46, 41, 53, 41], [14, 49, 18, 49], [47, 50, 52, 50], [29, 44, 35, 44], [28, 52, 36, 52]]));
  });
  // the tusks go down into the dark
  if (!k.back) for (const s of [-1, 1])
    shape(k, ICE, [[32 + s * 5.4, 31], [32 + s * 9.6, 31], [32 + s * 11, 44], [32 + s * 9.6, 56], [32 + s * 6.8, 50]], () => {
      p.poly([[0, WL + 1], [64, WL + 1], [64, 64], [0, 64]], mix(ICE.d, sea.m, 0.45));
      p.line(32 + s * 6.8, WL + 2, 32 + s * 8.6, 52, ICE.d);
    });
  // the waterline
  p.part(null, () => {
    p.line(2, WL, 62, WL, sea.l);
    p.line(4, WL + 1, 60, WL + 1, sea.m);
    if (k.small) return;
    p.line(2, WL - 1, 8, WL - 1, WHITEC);
    p.line(55, WL - 1, 62, WL - 1, WHITEC);
    p.line(1, WL + 3, 5, WL + 3, sea.l);
    p.line(58, WL + 4, 63, WL + 4, sea.l);
  });
  const berg = (): void => {
    shape(k, ICE, [[10.5, WL], [13, 26], [19, 21.5], [23, 8], [28.5, 14.5], [34.5, 3.5], [40, 13], [44, 10.5], [48, 21.5], [53, 26], [54, WL]], () => {
      // the faces turned away from the light
      p.poly([[34.5, 3.5], [40, 13], [38, WL], [33, WL]], ICE.d);
      p.poly([[44, 10.5], [48, 21.5], [53, 26], [54, WL], [45, WL]], ICE.d);
      p.poly([[23, 8], [28.5, 14.5], [27, WL], [22.5, WL]], ICE.d);
      seams(k, sea.m, [[23, 8, 22.5, 24], [34.5, 3.5, 33, 20], [44, 10.5, 45, 24]]);
      seams(k, WHITEC, [[19, 21.5, 23, 8], [28.5, 14.5, 34.5, 3.5], [40, 13, 44, 10.5]]);
    });
  };
  const head = (): void => {
    p.part(c, () => {
      p.ball(32, 26, 11.4, 9.4, c);
      if (k.back || k.small) return;
      p.masked(() => seams(k, c.d, [[27, 18.4, 37, 18.4], [29, 20.2, 35, 20.2]]));
    });
    if (k.back) return;
    // the whisker pads
    p.part(w, () => {
      p.ball(27, 31, 5.4, 4.4, w);
      p.ball(37, 31, 5.4, 4.4, w);
      if (!k.small) p.masked(() => {
        for (const s of [-1, 1]) for (const [dx, dy] of [[3, -1.5], [6, -1], [4, 1], [7, 1.4], [5.4, 3]] as Pt[]) p.dot(32 + s * dx, 31 + dy, c.d);
      });
    });
    p.part(null, () => p.oval(32, 27.6, 2.2, 1.5, BLACK));
    face(k, 32, 23.4, 5.4, 0.8, -99);
  };
  if (k.back) {
    head();
    berg();
  } else {
    berg();
    head();
  }
  // where it breaks the surface
  if (!k.small) p.part(null, () => {
    p.line(9, WL, 14, WL, WHITEC);
    p.line(50, WL, 56, WL, WHITEC);
    if (!k.back) for (const s of [-1, 1]) p.line(32 + s * 2.6, WL, 32 + s * 10, WL, WHITEC);
  });
  twinkle(k, 25.5, 14, WHITEC, 1.6);
};

/** Oreling: nose down and rump up, rooting; it has just turned up a lump of ore */
const oreling: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const rust = k.c3;
  const hoof = ramp('#4a3830');
  const dirt = ramp('#7a5c40');
  shadow(k, 20);
  // a curl of tail, up
  bend(k, c, 50, 36, 57, 35, 54.5, 29, 1.5, 1.1);
  shape(k, rust, [[52.5, 29.5], [55, 24.5], [57, 29.5]]);
  // the far legs
  arm(k, far, 28, 50, 26, 55, 2.7, 2.2);
  arm(k, far, 45, 49, 48, 55, 2.9, 2.3);
  for (const [x, y] of [[25.6, 57], [48.4, 57]] as Pt[]) p.part(hoof, () => p.oval(x, y, 2.4, 1.6, hoof.d));
  // bristles down its spine: rusted at the tips
  for (let i = 0; i < 7; i++) {
    const [x, y] = along(50, 34, 38, 24, 23, 38, i / 6);
    const h = 5.5 + (i % 2) * 1.6;
    shape(k, rust, [[x - 2.8, y + 4], [x + 2.6, y + 4], [x + 1.4, y - h]], () => p.poly([[x - 3, y + 5], [x + 3, y + 5], [x + 2.4, y - h * 0.25], [x - 2.4, y - h * 0.25]], far.m));
  }
  p.part(c, () => {
    p.limb(42.5, 40, 30, 45, 10.4, 8.6, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      if (!k.back) p.oval(34, 53.5, 11, 3, w.d);
      if (k.small) return;
      // ore shows through its hide in places
      for (const [x, y] of [[44, 37], [36.5, 41.5], [47.5, 44.5]] as Pt[]) {
        p.poly([[x - 2, y], [x, y - 1.8], [x + 2.2, y - 0.4], [x + 1, y + 1.8], [x - 1.2, y + 1.6]], STEEL.d);
        p.dot(x, y - 0.6, STEEL.l);
      }
    });
  });
  // near legs and hooves
  arm(k, c, 42, 50, 43.5, 55, 3.1, 2.5);
  arm(k, c, 31, 51, 30, 55, 2.9, 2.4);
  for (const [x, y] of [[43.5, 57], [29.6, 57]] as Pt[]) p.part(hoof, () => p.oval(x, y, 2.6, 1.7, hoof.m));
  // what it has dug out
  shape(k, dirt, [[2, 58.8], [3.5, 55.5], [8, 54.5], [13.5, 56.5], [15, 58.8]]);
  shape(k, STEEL, [[3.2, 56], [4.2, 51.6], [7.8, 50.6], [10, 53.6], [8.8, 56.6]], () => {
    p.dot(5, 54, rust.m);
    p.dot(7.4, 53, rust.m);
  });
  // ear, head, snout
  shape(k, far, [[22.5, 41], [24, 32], [28.5, 39]]);
  p.part(c, () => {
    p.ball(20.5, 46, 8.2, 7.4, c);
    p.limb(15.5, 49, 12, 52.5, 4.4, 3.6, c.m);
  });
  shape(k, c, [[24.5, 42.5], [28.5, 33], [31, 43]], () => p.poly([[26.4, 41.5], [28.4, 36], [29.6, 42]], w.d));
  p.part(w, () => {
    p.ball(10.8, 53.6, 3.4, 3, w);
    if (!k.back && !k.small) p.masked(() => {
      p.dot(9.4, 53.4, hoof.o);
      p.dot(11.6, 54.6, hoof.o);
    });
  });
  if (!k.back) shape(k, pale(w), [[14.4, 51.6], [16.6, 51], [15.8, 47.4]]);
  eyeAt(k, 20.5, 44.6, 'big', 0.85);
  motes(k, dirt.m, [[12, 47], [7, 46], [16, 55], [2, 50]]);
  twinkle(k, 5.5, 50, WHITEC, 1.4);
};

/** Ferroboar: walking straight at you, head down, tusks out to either side: it has not sped up and it will not turn */
const ferroboar: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const st = k.c2;
  const rust = k.c3;
  const hoof = ramp('#2c303c');
  shadow(k, 25);
  // hind legs, seen between the front ones
  for (const s of [-1, 1]) arm(k, far, 32 + s * 9, 46, 32 + s * 8, 55.6, 3.6, 3);
  // the crest of bristles, rusted red
  for (let i = -5; i <= 5; i++) {
    const x = 32 + i * 3.1;
    const y = 14.5 + i * i * 0.3;
    const h = 8.5 - Math.abs(i) * 0.5 + (i % 2 ? 1.6 : 0);
    shape(k, rust, [[x - 2.4, y + 5], [x + 2.4, y + 5], [x + i * 0.5, y - h]]);
  }
  // the shoulders
  p.part(c, () => {
    p.ball(32, 31, 21, 17, c);
    if (!k.small) p.masked(() => {
      // hammered, every inch
      for (let j = 0; j < 7; j++)
        for (let x = 13 + (j % 2) * 2.6; x < 52; x += 5.2) {
          const y = 17 + j * 4.2;
          p.dot(x, y, c.d);
          p.dot(x + 1, y, c.d);
          p.dot(x, y - 1, c.l);
        }
      seams(k, rust.d, [[15, 26, 20, 30], [49, 26, 44, 30]]);
    });
  });
  // forelegs: one coming forward
  arm(k, c, 18.5, 43, 17, 53.5, 5.8, 4.8);
  arm(k, c, 45.5, 43, 46.5, 52, 5.6, 4.6);
  shape(k, hoof, [[11.6, 54.2], [22.4, 54.2], [23, 58.6], [17.6, 58.6], [17, 56.6], [16.4, 58.6], [11, 58.6]]);
  shape(k, hoof, [[41.6, 53], [51.4, 53], [52, 57.5], [47, 57.5], [46.5, 55.5], [46, 57.5], [41, 57.5]]);
  // ears
  for (const s of [-1, 1]) shape(k, c, [[32 + s * 8, 28.5], [32 + s * 17.5, 21], [32 + s * 14.5, 32.5]], () => p.poly([[32 + s * 10.5, 28.5], [32 + s * 15.6, 24], [32 + s * 14, 30.5]], rust.d));
  // the head
  p.part(c, () => {
    p.ball(32, 39, 13, 11.6, c);
    p.limb(32, 42, 32, 48, 8.4, 7.4, c.m);
    if (!k.small) p.masked(() => {
      seams(k, c.d, [[32, 28, 32, 37], [22, 33, 28, 31], [42, 33, 36, 31], [21, 43, 25, 46], [43, 43, 39, 46]]);
      seams(k, c.l, [[31, 28, 31, 37], [22, 32, 28, 30], [42, 32, 36, 30]]);
    });
  });
  if (!k.back) {
    // tusks with an edge on them
    for (const s of [-1, 1])
      shape(k, STEEL, [[32 + s * 6.5, 46.5], [32 + s * 9.5, 52], [32 + s * 18.5, 50.5], [32 + s * 25, 42.5], [32 + s * 27.5, 29], [32 + s * 21.5, 39.5], [32 + s * 14, 45.5]], () => {
        seams(k, WHITEC, [[32 + s * 9.5, 51, 32 + s * 18.5, 49.5], [32 + s * 18.5, 49.5, 32 + s * 24.4, 42], [32 + s * 24.4, 42, 32 + s * 27, 30.5]]);
      });
    p.part(st, () => {
      p.ball(32, 48.5, 7.4, 5.2, st);
      p.masked(() => {
        p.oval(29, 48.6, 1.4, 1.9, BLACK);
        p.oval(35, 48.6, 1.4, 1.9, BLACK);
      });
    });
  }
  face(k, 32, 37.6, 7, 1.05, -99);
  if (k.back) {
    bend(k, c, 32, 38, 37, 41, 35, 47, 1.6, 1.2);
    shape(k, rust, [[33.4, 46.5], [36.6, 46.5], [35.4, 51.5]]);
  }
};

/** Reefwarden: upright at its post, chin tucked and chest out, tail anchored: small fish shelter in front of it */
const reefwarden: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const teal = k.c3;
  const br = ramp('#f8b0a0');
  const gold = ramp('#f8d048');
  shadow(k, 15);
  // branches of coral: [x0, y0, x1, y1]
  const coral = (segs: Seg[], r: Ramp = br, wd = 1.4): void => {
    p.part(r, () => {
      for (const [a, b, d, e] of segs) p.limb(a, b, d, e, wd, wd * 0.8, r.m);
      for (const [, , d, e] of segs) p.oval(d, e, wd * 0.9, wd * 0.9, r.l);
    });
  };
  // one plate of its armour: a ring of coral, paler on the belly side
  const ring = (x: number, y: number, rx: number, ry: number): void => p.part(c, () => {
    p.ball(x, y, rx, ry, c);
    if (!k.back) p.masked(() => p.oval(x - rx * 0.8, y + 0.4, rx * 0.5, ry, w.m));
  });
  // the fin on its back
  shape(k, teal, [[41, 27], [51, 22], [56, 26.5], [53, 31], [57.5, 35], [52.5, 38.5], [54.5, 43], [43, 42.5]], () => {
    seams(k, teal.d, [[42, 31, 54, 25.5], [42.5, 35, 55.5, 34.5], [43, 39, 53, 41.5]]);
  });
  // the tail, coiled under it like a spring
  p.part(c, () => {
    p.curve(38, 46, 47.5, 57.2, 34, 55.8, 4.8, 3.1, c.m);
    p.curve(34, 55.8, 23, 56, 24.5, 50, 3.1, 2.2, c.m);
    p.curve(24.5, 50, 26, 45.5, 30.5, 49, 2.2, 1.4, c.m);
    p.bevel(c);
    if (!k.small) p.masked(() => seams(k, c.o, [[38, 50, 44.5, 49], [38, 53.4, 43, 55], [35, 52.5, 36.5, 59], [30.5, 53, 30.5, 59], [26.5, 53, 22.5, 56], [22, 51.5, 27, 51], [24.5, 46.5, 27, 49.5]]));
  });
  // growths on its back
  coral([[41, 26, 46.5, 18.5], [46.5, 18.5, 45.5, 12.5], [46.5, 18.5, 52, 16], [43.5, 22.5, 49.5, 23.5]]);
  // the trunk: plate over plate, each with a point at the back
  const trunk: [number, number, number, number][] = [[33.2, 24.4, 6, 3.8], [34.2, 29.6, 8, 4.2], [35, 35.2, 8.8, 4.4], [36, 40.8, 7.6, 4.2], [37.4, 45.6, 6, 3.6]];
  for (let i = trunk.length - 1; i >= 0; i--) {
    const [x, y, rx, ry] = trunk[i]!;
    if (i > 0) shape(k, br, [[x + rx - 1.5, y - 1.6], [x + rx + 2.8, y - 2], [x + rx - 1, y + 1.6]]);
    ring(x, y, rx, ry);
  }
  // the shoulder: a dome of brain coral
  p.part(br, () => {
    p.ball(39.5, 25, 5, 4.4, br);
    if (!k.small) p.masked(() => seams(k, c.m, [[36.5, 24, 39, 22.5], [39, 22.5, 41, 24.5], [41, 24.5, 43.5, 23.5], [37, 26.5, 39.5, 25.5], [39.5, 25.5, 42, 27.5]]));
  });
  // neck, the coral that grows for its crest, and the head
  arm(k, c, 33, 22, 29.5, 16.5, 5.4, 5.2, 'outer');
  coral([[31, 11, 32.5, 3.5], [32, 7, 36.5, 3.5], [30, 11, 25.5, 5], [27.5, 8, 23.5, 8.5], [33.5, 12, 39.5, 9], [37, 10.2, 39, 6]]);
  // the fin at its cheek
  shape(k, teal, [[33, 14.5], [39.5, 12], [38, 15.5], [41.5, 17.5], [37.5, 18.5], [38.5, 21.5], [33.5, 19.5]]);
  p.part(c, () => {
    p.ball(28.5, 15, 7, 6.4, c);
    p.limb(23, 17, 13.5, 22, 2.4, 1.8, c.m);
    p.ball(12.4, 22.6, 2.4, 2.4, c);
    if (!k.back) p.masked(() => {
      p.oval(26, 20.6, 5, 2, w.m);
      if (k.small) return;
      p.line(15.5, 20, 21, 17, c.l);
      p.dot(11.2, 23, BLACK);
    });
  });
  eyeAt(k, 27.4, 14.4, 'big', 0.9);
  // the ones it looks after
  if (!k.small && !k.back) {
    for (const [x, y] of [[13.5, 34], [18, 43]] as Pt[]) {
      p.part(gold, () => {
        p.poly([[x - 3, y], [x - 1, y - 2.2], [x + 2, y], [x - 1, y + 2.2]], gold.m);
        p.poly([[x + 1.5, y], [x + 4.4, y - 2.2], [x + 4.4, y + 2.2]], gold.m);
        p.masked(() => p.line(x - 1, y - 1.6, x + 1, y - 0.2, gold.l));
      });
      p.part(null, () => p.dot(x - 1.6, y - 0.4, BLACK));
    }
  }
  motes(k, WHITEC, [[9, 16], [7, 11], [10, 6]]);
};

/** Basalthorn: head down in the surf while a wave breaks on its face; the columns of its back have not moved */
const basalthorn: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const cap = k.c2;
  const hot = k.c3;
  const sea: Ramp = { o: hex('#285890'), d: hex('#3878b8'), m: hex('#58a0d8'), l: hex('#b8e4f8') };
  shadow(k, 28);
  // tail
  bend(k, c, 56, 33, 63, 34, 61, 44, 1.7, 1.2);
  shape(k, c, [[59.5, 43.5], [62.5, 43.5], [61.5, 49]]);
  // the far legs: columns themselves
  shape(k, far, [[21, 44], [29, 44], [29.5, 58], [20.5, 58]]);
  shape(k, far, [[46, 44], [54, 44], [55, 58], [46, 58]]);
  // the body: columns of different heights, six-sided, close as paving
  const cols: Pt[] = [[16, 27], [21, 21], [26, 15], [31, 12], [36, 16.5], [41, 20], [46, 18], [51, 22.5], [55.5, 28]];
  const each = (fn: (x: number, x1: number, top: number, i: number) => void): void =>
    cols.forEach(([x, top], i) => fn(x, i + 1 < cols.length ? cols[i + 1]![0] : 59.5, top, i));
  p.part(c, () => {
    each((x, x1, top) => p.poly([[x, top], [x1, top], [x1, 46], [x, 46]], c.m));
    p.oval(37.5, 44.5, 22, 7, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      // no two columns quite the same grey
      each((x, x1, top, i) => {
        if (i % 2) p.poly([[x + 1, top + 3], [x1, top + 3], [x1, 44], [x + 1, 44]], mix(c.m, cap.m, 0.2));
      });
      each((x, x1, top, i) => {
        // the end of each column catches the light
        p.poly([[x + 1, top], [x1 - 1, top], [x1, top + 1.5], [x1 - 1, top + 3], [x + 1, top + 3], [x, top + 1.5]], cap.m);
        p.line(x + 1, top, x1 - 1, top, cap.l);
        if (i === 0) return;
        p.line(x, top + 1, x, 45, c.o);
        if (!k.small) p.line(x + 1, top + 4, x + 1, 42, c.l);
      });
      if (k.small) return;
      // cross joints
      seams(k, c.o, [[21, 33, 26, 33], [26, 27, 31, 27], [31, 36, 36, 36], [36, 29, 41, 29], [41, 38, 46, 38], [46, 30, 51, 30], [51, 37, 55.5, 37], [26, 41, 31, 41], [36, 43, 41, 43]]);
      // it has not quite finished cooling
      seams(k, hot.m, [[31, 30, 31, 35], [41, 31, 41, 37], [26, 42, 26, 45], [46, 40, 46, 45], [51, 31, 51, 36]]);
      seams(k, hot.l, [[31, 32, 31, 33], [41, 33, 41, 35]]);
    });
  });
  // the near legs
  for (const [x0, x1] of [[26.5, 35], [43, 51]] as Pt[])
    shape(k, c, [[x0, 44], [x1, 44], [x1 + 0.5, 58], [x0 - 0.5, 58]], () => {
      p.line((x0 + x1) / 2, 46, (x0 + x1) / 2, 58, c.o);
      if (!k.small) p.line(x0, 50, (x0 + x1) / 2, 50, c.o);
    });
  // the head, low: the jaw first
  shape(k, far, [[19.5, 29.5], [20.5, 22.5], [24, 28.5]]);
  p.part(c, () => p.ball(11, 46.5, 5, 3.2, c));
  p.part(c, () => {
    p.limb(21.5, 35.5, 9.5, 42, 8.4, 5.4, c.m);
    p.bevel(c, 2);
    if (!k.small) p.masked(() => {
      // plates on the cheek and neck, seen end on
      for (const [x, y] of [[23.5, 37], [19, 40], [23.5, 43]] as Pt[])
        seams(k, c.l, [[x - 3, y, x - 1.5, y - 2.6], [x - 1.5, y - 2.6, x + 1.5, y - 2.6], [x + 1.5, y - 2.6, x + 3, y], [x + 3, y, x + 1.5, y + 2.6], [x + 1.5, y + 2.6, x - 1.5, y + 2.6], [x - 1.5, y + 2.6, x - 3, y]]);
      if (!k.back) p.dot(5.6, 43, c.o);
    });
  });
  shape(k, c, [[22, 30], [24.5, 22.5], [28, 30.5]], () => p.poly([[23.6, 29.5], [24.8, 25], [26.4, 29.6]], cap.d));
  // horns: prisms of the same stone, still hot at the root
  shape(k, cap, [[11.5, 36.5], [16.5, 34.5], [14.6, 26.5]], () => p.poly([[11, 37], [17, 35.5], [16.4, 33.6], [11.6, 35]], hot.m));
  shape(k, cap, [[3.2, 41.5], [10.5, 38.5], [9.8, 31], [7.6, 23], [4.6, 16.5], [4.2, 27], [2.6, 35]], () => {
    p.line(5.4, 20, 7.4, 38, cap.d);
    p.poly([[2.6, 42], [11, 39.5], [10.6, 37.4], [2.8, 39.8]], hot.m);
    p.line(4, 40.4, 9, 38.8, hot.l);
  });
  // a heavy lid, and a coal under it
  if (!k.back) p.part(null, () => {
    p.oval(17, 38.6, 2.5, 1.9, BLACK);
    p.oval(17, 39, 1.8, 1.2, k.eyeCol);
    if (k.small) return;
    p.dot(17, 39, hot.l);
    p.line(14.4, 37, 19.6, 37.6, BLACK);
  });
  // the sea: it breaks on the head and runs on past the legs
  const crest: Pt[] = [[2, 54.5], [5, 52], [10, 54.5], [20, 55.5], [30, 54.5], [40, 55.5], [50, 54.5], [58, 55.5], [62, 54.5]];
  p.part(sea, () => {
    p.poly([[2, 59.4], ...crest, [62, 59.4]], sea.m);
    p.masked(() => {
      for (let i = 1; i < crest.length; i++) p.line(crest[i - 1]![0], crest[i - 1]![1], crest[i]![0], crest[i]![1], WHITEC);
      if (!k.small) seams(k, sea.l, [[8, 57.5, 14, 57.5], [24, 58, 31, 58], [42, 57.5, 47, 57.5], [54, 58.5, 60, 58.5]]);
    });
  }, 'outer');
  // spray, thrown up off the horn
  p.part(sea.d, () => {
    for (const [x, y, r] of [[3.6, 50, 2.2], [6.8, 52, 2], [3, 46.5, 1.4]] as [number, number, number][]) p.oval(x, y, r, r, WHITEC);
  }, 'outer');
  motes(k, WHITEC, [[1.5, 40], [5, 47.5], [9, 50.5], [1, 35], [12.5, 52]]);
  motes(k, sea.l, [[2.5, 37.5], [8, 48]]);
};

export const N_BULWARK: Record<string, Plan> = { gravelback, boulderhide, cragodon, floepup, frostusk, bergwalrus, oreling, ferroboar, reefwarden, basalthorn };
