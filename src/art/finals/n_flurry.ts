// Bodies of the 1.1.0 Flurry families: wind, sparks, sand and sunlight. One body to a form, young ones included.
import { BLACK, WHITEC, mix, ramp, type Col, type Ramp } from '../raster';
import { face, shadow, type K } from '../nixieparts';
import { arm, bend, darker, eyeAt, fluff, shape, twinkle, type Plan } from './kit';
import { bolt, motes, webfoot } from './nkit';

type Pt = [number, number];

/** a thin jointed leg through the points given, as one outlined part */
function joint(k: K, r: Ramp, pts: Pt[], r0 = 1.2, r1 = 0.8): void {
  k.p.part(r, () => {
    for (let i = 1; i < pts.length; i++) {
      const a = r0 + ((r1 - r0) * (i - 1)) / (pts.length - 1);
      const b = r0 + ((r1 - r0) * i) / (pts.length - 1);
      k.p.limb(pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], a, b, r.m);
    }
  });
}

/** a dragonfly's wing of glass from its root to its tip, w wide, with one vein and the dark cell near the tip */
function glass(k: K, r: Ramp, a: Pt, b: Pt, w: number, spot: Ramp): void {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * w;
  const ny = (dx / len) * w;
  const at = (t: number, s: number): Pt => [a[0] + dx * t + nx * s, a[1] + dy * t + ny * s];
  shape(k, r, [at(0, -0.25), at(0.4, -0.8), at(0.8, -1), at(0.96, -0.6), at(1, 0), at(0.9, 0.75), at(0.45, 0.55), at(0, 0.25)], () => {
    const p = k.p;
    if (k.small) return;
    p.line(a[0], a[1], at(0.9, -0.3)[0], at(0.9, -0.3)[1], r.d);
    p.line(at(0.35, 0)[0], at(0.35, 0)[1], at(0.7, 0.5)[0], at(0.7, 0.5)[1], r.d);
    p.line(at(0.8, -0.75)[0], at(0.8, -0.75)[1], at(0.9, -0.7)[0], at(0.9, -0.7)[1], spot.m);
  });
}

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
  for (const s of [-1, 1]) shape(k, far, [[32 + s * 2, 43], [32 + s * 7, 44], [32 + s * 14, 52.5], [32 + s * 8.5, 50.5], [32 + s * 3, 47.5]]);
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

/** Zapnymph: hunkered on the pond bed, tail lifted, and the three gills on the end of it ticking with charge */
const zapnymph: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const z = k.c3;
  shadow(k, 17);
  // the gills: three blades that have gone the colour of what they hold
  shape(k, z, [[46.5, 33.5], [44.5, 22], [50, 31.5]], () => p.line(46.6, 30.5, 45.6, 25, z.l));
  shape(k, z, [[48.5, 32.5], [57, 23.5], [51.5, 34.5]], () => p.line(50.5, 31.5, 54.5, 26.5, z.l));
  shape(k, z, [[50.5, 34.5], [60, 33], [51, 37.5]], () => p.line(52.5, 35, 57, 34.2, z.l));
  joint(k, far, [[19, 52], [13, 50.5], [11.5, 57.6]], 1.3, 0.9);
  joint(k, far, [[21, 45.5], [14.5, 43.5], [9.5, 54.5]], 1.3, 0.9);
  // the abdomen, ring after ring, with the charge showing in between
  p.part(c, () => {
    p.ball(48, 37, 3.8, 3.8, c);
    p.ball(42.5, 41.5, 6, 5.6, c);
    p.ball(34.5, 46, 8.4, 7.4, c);
    p.masked(() => {
      for (const [x0, y0, x1, y1] of [[35, 38, 41, 54], [40.5, 35, 46, 48], [45, 33, 49.5, 42.5]] as [number, number, number, number][]) p.line(x0, y0, x1, y1, z.m);
      if (!k.back) p.oval(36, 54, 9, 2.4, w.m);
    });
  });
  // wing buds: it will not need them for a year yet
  if (!k.small) shape(k, w, [[29.5, 40], [35.5, 37.5], [37.5, 40], [32, 42.5]]);
  joint(k, c, [[43, 46.5], [49.5, 45.5], [52, 56.6]], 1.3, 0.9);
  joint(k, c, [[37, 51.5], [42.5, 50.5], [44.5, 57.6]], 1.3, 0.9);
  p.part(c, () => {
    p.ball(24, 48.6, 10, 7.2, c);
    if (!k.back) p.masked(() => p.oval(24, 54.8, 6, 2.4, w.m));
  });
  joint(k, c, [[28.5, 54], [33, 53], [34.5, 57.6]], 1.3, 0.9);
  face(k, 24, 48, 6, 1, 53);
  motes(k, z.l, [[41, 25], [53, 19.5], [61, 28], [50.5, 27]]);
  twinkle(k, 58.5, 21, z.l, 1.6);
};

/** Arcdarter: its first crossing of the pond, flat out, on wings a day old, with the flash still hanging behind it */
const arcdarter: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const z = k.c3;
  const dark = ramp('#285868');
  shadow(k, 15);
  // the flash where it has been
  if (!k.small) p.part(z.o, () => {
    const pts: Pt[] = [[57.5, 36.5], [60, 41], [57.5, 42], [61.5, 47.5], [59, 48.5], [62.5, 54]];
    for (let i = 1; i < pts.length; i++) p.line(pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], z.m);
  });
  glass(k, darker(w), [20.5, 31], [25.5, 6], 3.4, c);
  glass(k, darker(w), [24, 31.5], [47, 13], 3.6, c);
  joint(k, dark, [[19, 39.5], [15.5, 43.5], [17.5, 46.5]], 0.9, 0.7);
  joint(k, dark, [[22, 40], [20.5, 45], [23.5, 47]], 0.9, 0.7);
  joint(k, dark, [[25, 39.5], [26, 44], [29.5, 45]], 0.9, 0.7);
  // the abdomen: a rod with the charge showing at every joint
  p.part(c, () => {
    p.limb(26, 36, 42, 33, 2.5, 2.1, c.m);
    p.limb(42, 33, 57, 36, 2.1, 1.1, c.m);
    p.bevel(c);
    p.masked(() => {
      for (const x of [31, 36, 41, 46, 51]) p.line(x, 30, x + 0.6, 39, z.m);
    });
  });
  shape(k, z, [[55.5, 34.5], [60.5, 33], [58, 36], [61, 38.5], [55.5, 37.5]]);
  p.part(c, () => {
    p.ball(21.5, 35.5, 6.2, 5.4, c);
    if (!k.back) p.masked(() => p.oval(20, 39.5, 5, 2.2, w.m));
  });
  glass(k, w, [20, 31.5], [15.5, 8], 3.6, c);
  glass(k, w, [23.5, 32], [39.5, 9.5], 3.8, c);
  p.part(c, () => p.ball(12.5, 37, 4.8, 4.6, c));
  eyeAt(k, 11.6, 36.2, 'bug', 1.05);
};

/**
 * Fulgurfly: seen from above as it comes down the way a bolt does, four wings of glass spread flat and the long
 * body behind them a single spark (from behind it goes up the sky instead)
 */
const fulgurfly: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const z = k.c3;
  const hx = 12;
  const hy = k.back ? 17 : 38;
  const ax = 0.832;
  const ay = k.back ? 0.555 : -0.555;
  // along the body from the head (u) and out to the side (v)
  const T = (u: number, v: number): Pt => [hx + ax * u - ay * v, hy + ay * u + ax * v];
  shadow(k, 15);
  for (const s of [-1, 1]) {
    glass(k, w, T(10.5, s * 1.5), T(19, s * 23), 3.8, c);
    glass(k, w, T(7, s * 1.5), T(3, s * 23.5), 4, c);
  }
  // the spark
  const zig: Pt[] = [[13, 0], [24, -4.2], [26, 2.4], [38, -3.6], [40, 2.2], [48, -2.4], [57, 0]];
  const rad = [2.5, 2.3, 2.2, 1.9, 1.8, 1.4, 0.6];
  p.part(z, () => {
    for (let i = 1; i < zig.length; i++) {
      const a = T(zig[i - 1]![0], zig[i - 1]![1]);
      const b = T(zig[i]![0], zig[i]![1]);
      p.limb(a[0], a[1], b[0], b[1], rad[i - 1]!, rad[i]!, z.m);
    }
    p.bevel(z);
    p.masked(() => {
      for (let i = 1; i < zig.length - 1; i++) {
        const a = T(zig[i - 1]![0], zig[i - 1]![1]);
        const b = T(zig[i]![0], zig[i]![1]);
        p.line(a[0], a[1], b[0], b[1], WHITEC);
      }
    });
  });
  p.part(c, () => {
    const a = T(5.5, 0);
    const b = T(13.5, 0);
    p.limb(a[0], a[1], b[0], b[1], 4.6, 3.2, c.m);
    p.bevel(c, 2);
    if (!k.small) p.masked(() => {
      const m = T(6, 0);
      const n = T(13, 0);
      p.line(m[0], m[1], n[0], n[1], z.m);
    });
  });
  const eyes: Ramp = { o: z.o, d: z.d, m: z.m, l: WHITEC };
  p.part(c, () => p.ball(T(0.5, 0)[0], T(0.5, 0)[1], 3.4, 3.4, c));
  for (const s of [-1, 1]) {
    const e = T(0, s * 3.2);
    p.part(eyes, () => {
      p.ball(e[0], e[1], 3, 3, eyes);
      if (!k.back && !k.small) p.dot(e[0] - 1, e[1] + 1, BLACK);
    });
  }
  const tip = T(57, 0);
  twinkle(k, tip[0] + 1, tip[1] + (k.back ? 1 : -1), WHITEC, 2.4);
  motes(k, z.l, [T(30, -9), T(44, 7), T(34, 8), T(50, -7)]);
};

/** Duneskip: at the top of a skip, ears back, feet just off the sand, and the tuft of its tail blowing away as grains */
const duneskip: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const t = k.c3;
  shadow(k, 13);
  // the sand its feet threw
  if (!k.small) {
    fluff(k, w, [[43, 57.4, 2.4], [47, 56.6, 1.9], [39.5, 58, 1.4]]);
    motes(k, t.m, [[41, 53.5], [46.5, 52.5], [37, 55.5], [50, 57.5]]);
  }
  // the tail, up behind it, and the tuft that is half sand already
  bend(k, c, 38.5, 38, 52, 46, 54.5, 29, 1.5, 1.1);
  fluff(k, t, [[55, 27, 3.1], [57.2, 23.6, 2.5], [59.2, 20.4, 1.7]]);
  if (!k.small) fluff(k, w, [[61, 17, 1.3], [58.5, 14.5, 1]]);
  motes(k, t.m, [[62.5, 21.5], [61.5, 12.5], [56.5, 18.5], [62.5, 9], [59, 10.5]]);
  // far hind leg
  joint(k, far, [[39, 41], [47, 43.5], [54, 49.5]], 1.6, 1.1);
  p.part(far, () => p.limb(25.5, 23, 29, 9.5, 2, 2.6, far.m));
  p.part(c, () => {
    p.ball(31, 35.5, 9.6, 7.8, c);
    p.masked(() => {
      if (k.back) return;
      p.oval(28, 41.5, 8.5, 3.2, w.m);
      // dune ripples down its back
      if (k.small) return;
      for (const x of [29, 33.5, 38]) {
        p.line(x - 1.5, 28.5, x, 31, t.m);
        p.line(x, 31, x - 1, 33.5, t.m);
      }
    });
  });
  // near hind leg: the thigh, and the long foot it lands on
  p.part(c, () => p.ball(36, 39.5, 5.2, 5, c));
  joint(k, c, [[37.5, 43], [45, 46.5]], 1.9, 1.5);
  joint(k, w, [[45, 46.5], [52.5, 53.5]], 1.5, 1.2);
  arm(k, far, 22.5, 39.5, 17.5, 42, 1.4, 1);
  arm(k, c, 24.5, 40, 20.5, 44, 1.5, 1.1);
  p.part(c, () => {
    p.ball(20, 28, 7.6, 6.8, c);
    p.ball(13.2, 30.4, 3.6, 3, c);
    if (!k.back) p.masked(() => p.oval(15.5, 33.5, 6.5, 2.4, w.m));
  });
  if (!k.back) p.part(null, () => {
    p.oval(10.2, 29.6, 1.1, 1, BLACK);
    if (k.small) return;
    p.line(12, 32, 6, 33.5, c.o);
    p.line(12.5, 32.6, 8, 36, c.o);
  });
  p.part(c, () => {
    p.limb(21, 22, 18.5, 7.5, 2.2, 3, c.m);
    p.bevel(c);
    if (!k.back) p.masked(() => p.limb(21, 21, 18.8, 8.5, 0.8, 1.5, t.l));
  });
  eyeAt(k, 18.8, 27.4, 'big', 0.95);
};

/** Sandspinner: turning on one toe in the still middle, and the desert going up round it in a widening coil */
const sandspinner: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const sand = k.c2;
  const t = k.c3;
  shadow(k, 15);
  const PI = Math.PI;
  const END = 4.5 * PI;
  // the coil, seen from a little above: f is how far round it has gone. It lies low in front and climbs behind
  const at = (f: number): Pt => {
    const u = f / END;
    const R = 5 + 23 * u;
    return [32 + R * Math.sin(f), 53.4 - 30 * u * u * u - 0.4 * R * Math.cos(f)];
  };
  const sweep = (f0: number, f1: number, r: Ramp, fat = 1): void => p.part(r, () => {
    const n = Math.ceil((f1 - f0) * 5);
    for (let i = 0; i <= n; i++) {
      const f = f0 + ((f1 - f0) * i) / n;
      const [x, y] = at(f);
      // thick where it passes in front or behind, thin where it turns the corner
      const rad = fat * (1.3 + 2.1 * (f / END)) * (0.45 + 0.55 * Math.abs(Math.cos(f))) * (1.05 + 0.35 * Math.sin(f * 5.1));
      p.ball(x, y, rad, rad, r);
    }
    // grains
    if (!k.small) p.masked(() => {
      for (let i = 0; i <= n; i += 2) {
        const [x, y] = at(f0 + ((f1 - f0) * (i + 0.5)) / n);
        p.dot(x, y + (i % 4 ? 1 : -1), t.m);
      }
    });
  });
  const dim: Ramp = { o: sand.o, d: sand.d, m: mix(sand.m, sand.d, 0.4), l: sand.m };
  sweep(3.5 * PI, END, dim, 1.5);
  sweep(1.5 * PI, 2.5 * PI, dim, 1.3);
  sweep(0, 0.5 * PI, dim);
  // the tail, flung out by the turning; what comes off the tuft joins the coil
  bend(k, c, 36, 43, 51, 49, 55, 38, 1.5, 1.1);
  fluff(k, t, [[55.5, 35.5, 3], [57.5, 31.5, 2.2]]);
  // the leg it is not standing on, tucked
  joint(k, far, [[35, 43], [40.5, 46.5], [37, 51]], 1.6, 1.1);
  joint(k, c, [[32.5, 43], [30, 50], [32, 57.4]], 1.8, 1.1);
  shape(k, sand, [[30.5, 56.6], [33.5, 56.6], [35, 58.6], [29, 58.6]]);
  // ears thrown outward
  for (const s of [-1, 1]) {
    const X = (d: number): number => 32 + s * d;
    shape(k, c, [[X(5), 15], [X(13), 6.5], [X(22), 4], [X(26), 6.5], [X(21), 14], [X(10), 21]], () => {
      if (!k.back) p.poly([[X(8), 16.5], [X(14), 9.5], [X(22), 6.5], [X(19), 12.5], [X(11), 18.5]], t.l);
    });
  }
  // arms out for balance
  arm(k, c, 25.5, 33.5, 19.5, 36.5, 1.7, 1.2);
  arm(k, c, 38.5, 33.5, 44.5, 31, 1.7, 1.2);
  p.part(c, () => {
    p.ball(32, 36.5, 8, 8.4, c);
    if (!k.back) p.masked(() => p.oval(32, 39, 5, 6, sand.m));
  });
  p.part(c, () => {
    p.ball(32, 20, 10, 7.6, c);
    p.ball(32, 25.5, 4.6, 3.6, c);
    if (!k.back) p.masked(() => p.oval(32, 27.6, 3.6, 2, sand.m));
  });
  if (!k.back) p.part(null, () => {
    p.oval(32, 25.6, 1.1, 0.8, t.o);
    if (k.small) return;
    for (const s of [-1, 1]) {
      p.line(32 + s * 4, 26, 32 + s * 10.5, 25, c.o);
      p.line(32 + s * 4, 27.2, 32 + s * 10, 28.6, c.o);
    }
  });
  face(k, 32, 19.6, 5.4, 0.95, -99);
  sweep(2.5 * PI, 3.5 * PI, sand);
  sweep(0.5 * PI, 1.5 * PI, sand);
  motes(k, sand.l, [[61, 19], [58, 16], [5, 33], [22, 47], [45, 44], [62, 28]]);
  motes(k, t.m, [[60, 13], [4, 38], [14, 30], [50, 42], [62, 22]]);
};

/** Sunflit: hanging in the air on wings that end in sunbeams, bill out, drinking the light */
const sunflit: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const lt = k.c2;
  const red = k.c3;
  const bill = ramp('#503020');
  const beam: Ramp = { o: c.d, d: c.m, m: lt.m, l: WHITEC };
  const dimbeam: Ramp = { o: c.o, d: c.d, m: c.d, l: c.m };
  shadow(k, 11);
  const RAD = Math.PI / 180;
  // a feather that is a ray: from (x, y), len long, at angle a (degrees: 0 is straight back, 90 straight up)
  const ray = (r: Ramp, x: number, y: number, a: number, len: number, w: number, tip?: Col): void => {
    const dx = Math.cos(a * RAD);
    const dy = -Math.sin(a * RAD);
    const q = (t: number, s: number): Pt => [x + dx * len * t - dy * w * s, y + dy * len * t + dx * w * s];
    shape(k, r, [q(0, -0.5), q(0.55, -1), q(1, 0), q(0.55, 1), q(0, 0.5)], () => {
      if (tip !== undefined) p.poly([q(0.62, -1.2), q(1.1, 0), q(0.62, 1.2)], tip);
      if (!k.small) p.line(q(0.1, 0)[0], q(0.1, 0)[1], q(0.9, 0)[0], q(0.9, 0)[1], r.l);
    });
  };
  const SX = 31;
  const SY = 28.5;
  // the far wing, a beat behind the near one
  for (const [a, len] of [[30, 27], [48, 28], [66, 27], [84, 25], [102, 23], [120, 20]] as Pt[]) ray(dimbeam, SX - 1, SY - 0.5, a, len, 2.2);
  // the tail, fanned
  ray(c, 35, 43, -40, 13.5, 2.5, red.m);
  ray(c, 35, 43, -86, 14.5, 2.5, red.m);
  ray(beam, 35, 43, -63, 16, 2.6, red.m);
  p.part(c, () => {
    p.limb(29, 33, 35, 43.5, 5.4, 3, c.m);
    p.bevel(c, 2);
    p.ball(27.5, 29.5, 6.6, 6.6, c);
    if (!k.back) p.masked(() => {
      p.oval(26.5, 37.5, 4, 6.5, lt.m);
      // the patch on its throat is the colour of the sun going down
      p.oval(22.5, 28.5, 5, 4.6, red.m);
      p.oval(21.5, 27.4, 2.6, 2.2, red.l);
    });
  });
  // the near wing, up and back: feathers at the root, light at the ends
  for (const [a, len, i] of [[6, 28, 0], [23, 30, 1], [40, 31, 0], [57, 30, 1], [74, 28, 0], [91, 26, 1]] as [number, number, number][]) ray(i ? c : beam, SX, SY, a, len, 2.4);
  shape(k, c, [[SX - 3.5, SY + 1], [SX - 1, SY - 12], [SX + 5, SY - 11.5], [SX + 10, SY - 7.5], [SX + 12.5, SY - 1.5], [SX + 4, SY + 3.5]], () => {
    if (k.small) return;
    for (const a of [22, 48, 74]) p.line(SX + 3 * Math.cos(a * RAD), SY - 3 * Math.sin(a * RAD), SX + 11 * Math.cos(a * RAD), SY - 11 * Math.sin(a * RAD), c.d);
  });
  p.part(c, () => p.ball(21, 19.5, 6.2, 5.8, c));
  if (!k.back) p.part(null, () => p.limb(15.4, 20.2, 2, 23.4, 1, 0.5, bill.o));
  eyeAt(k, 19.4, 18.8, 'big', 0.85);
  twinkle(k, 46, 3.5, WHITEC, 2);
  twinkle(k, 60, 14, WHITEC, 1.6);
  twinkle(k, 9, 11, WHITEC, 1.4);
};

/** Galemantis: reared, one blade up and the other at the end of its cut, wings thrown open into two gusts */
const galemantis: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const z = k.c3;
  const wind: Ramp = { o: z.m, d: z.l, m: w.m, l: WHITEC };
  const dimwind: Ramp = { o: z.m, d: z.l, m: mix(w.m, z.l, 0.5), l: w.m };
  shadow(k, 20);
  // its wings are open, and they are more wind than wing: the edges curl away
  shape(k, dimwind, [[38, 37], [41, 22], [46, 9], [52, 3], [57, 4], [55, 8], [60, 9.5], [57, 14], [61.5, 17], [57, 21], [50, 31], [43, 39]], () => {
    if (k.small) return;
    for (const pts of [[[40, 35], [47, 17], [52, 8], [54.5, 6.5], [55.5, 8.5], [53.5, 9.5]], [[42, 36], [51, 20], [56.5, 13], [58.5, 13.5], [58.5, 16], [56.5, 16]]] as Pt[][])
      for (let i = 1; i < pts.length; i++) p.line(pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], z.l);
  });
  shape(k, wind, [[40, 39], [48, 27], [57, 22], [62.5, 24], [60, 27.5], [63, 31], [58.5, 33.5], [60.5, 38], [54, 38.5], [46, 42]], () => {
    if (k.small) return;
    for (const pts of [[[42, 39], [52, 29], [58.5, 25.5], [60.5, 26.5], [59.5, 28.5], [57.5, 28]], [[44, 40.5], [53, 35], [58.5, 34], [59.5, 36], [57.5, 36.5]]] as Pt[][])
      for (let i = 1; i < pts.length; i++) p.line(pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], z.l);
  });
  joint(k, far, [[35, 42], [31.5, 49], [31, 58]], 1.2, 0.8);
  joint(k, far, [[42, 45], [48.5, 41], [52, 58]], 1.2, 0.8);
  // the far blade, at the end of its cut
  joint(k, far, [[28, 25], [17, 31.5], [11.5, 29]], 1.5, 1.1);
  shape(k, wind, [[12.5, 27.5], [7, 30], [3.5, 34.5], [2, 40.5], [4, 46.5], [8.5, 51], [6.5, 45], [5.8, 40], [6.8, 35.5], [9.5, 32], [13, 30.5]]);
  if (!k.small) p.part(null, () => {
    p.line(11, 51.5, 15, 46.5, z.l);
    p.line(15, 46.5, 16.5, 40, z.l);
    p.line(14, 55, 19.5, 49.5, z.l);
    p.line(19.5, 49.5, 21.5, 43.5, z.l);
  });
  // the abdomen, tip lifted
  p.part(c, () => {
    p.curve(38, 43, 51, 47, 59.5, 39, 5.6, 1.6, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      if (!k.back) p.curve(38, 47.5, 50, 51, 58, 42.5, 1.8, 0.8, w.m);
      if (!k.small) for (const [x, y] of [[44, 39.5], [48.5, 40.5], [52.5, 40], [56, 38]] as Pt[]) p.line(x, y, x + 1, y + 10, c.d);
    });
  });
  joint(k, c, [[36.5, 43], [28, 46.5], [24.5, 58]], 1.2, 0.8);
  joint(k, c, [[43, 46], [51.5, 50], [56.5, 58]], 1.2, 0.8);
  arm(k, c, 37.5, 42, 27, 20.5, 3.8, 2.6);
  // the head: a triangle with an eye at each top corner
  p.part(c, () => p.ball(29.5, 10.5, 2.7, 2.7, c));
  shape(k, c, [[17.5, 12.5], [22.5, 7.5], [30, 10], [28.5, 18], [22.5, 22.5]]);
  if (!k.small) p.part(null, () => {
    p.line(24.5, 8, 31, 2.5, c.o);
    p.line(31, 2.5, 38, 1.5, c.o);
    p.line(27, 8.5, 35, 5.5, c.o);
    p.line(35, 5.5, 40, 6, c.o);
  });
  eyeAt(k, 21.6, 12.8, 'slit', 0.9);
  // the near blade, raised
  joint(k, c, [[28.5, 23], [18, 23], [14.5, 12]], 1.6, 1.2);
  shape(k, wind, [[15.5, 13.5], [15, 7.5], [12, 3], [7.5, 1.5], [3.5, 4], [1.5, 9.5], [4.5, 6.5], [7.5, 5.2], [10.5, 6.2], [12.5, 9.5], [13, 14]]);
  motes(k, c.m, [[8, 55], [17, 56.5], [11, 45], [22, 53]]);
};

export const N_FLURRY: Record<string, Plan> = { gustlet, squallwing, tempestrel, zapnymph, arcdarter, fulgurfly, duneskip, sandspinner, sunflit, galemantis };
