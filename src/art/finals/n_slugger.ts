// Bodies of the 1.1.0 Slugger families: quake, magma, magnetism, meteor and thunder.
import { BLACK, WHITEC, hex, mix, ramp, type Col, type Ramp } from '../raster';
import { face, paw, shadow, type K } from '../nixieparts';
import { STEEL, arm, bend, claws, darker, eyeAt, flame, fluff, pale, shape, type Plan } from './kit';
import { along, bolt, motes, teeth } from './nkit';

const STONE = ramp('#a09888');
const HORN = ramp('#e4d8bc');
const IRON = hex('#2c3440');
const STEAM: Ramp = { o: hex('#a4b4c0'), d: hex('#ccd8e0'), m: hex('#e8f0f4'), l: hex('#ffffff') };

/** a hoof of stone standing on (x, y) */
function hoof(k: K, x: number, y: number, r: Ramp = STONE, w = 3): void {
  k.p.part(r, () => {
    k.p.poly([[x - w, y], [x - w * 0.7, y - 3.2], [x + w * 0.7, y - 3.2], [x + w, y]], r.m);
    k.p.bevel(r);
  });
}

/** a crack: a line through the points, with a brighter dot at every joint */
function crack(k: K, pts: [number, number][], c: Col, hot?: Col): void {
  for (let i = 1; i < pts.length; i++) k.p.line(pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], c);
  if (hot !== undefined) for (let i = 1; i < pts.length - 1; i++) k.p.dot(pts[i]![0], pts[i]![1], hot);
}

/** Rumblecalf: bucking for joy, front hooves just down and the ground already cracked under them */
const rumblecalf: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const cream = k.c2;
  const wool = k.c3;
  const farStone = darker(STONE);
  shadow(k, 18);
  if (!k.small) p.part(null, () => {
    crack(k, [[20, 59], [14, 60], [9, 59], [4, 60]], wool.o);
    crack(k, [[25, 59], [31, 60], [36, 59]], wool.o);
    p.line(14, 60, 12, 61, wool.o);
  });
  // the tail, flung up
  bend(k, c, 47, 31, 54, 30, 54, 22, 1.3, 1);
  fluff(k, wool, [[54, 21, 2.4]]);
  arm(k, far, 29, 48, 28.5, 55, 2.6, 2.2);
  hoof(k, 28.5, 58.6, farStone, 2.6);
  arm(k, far, 44, 40, 49.5, 44, 2.6, 2);
  arm(k, far, 49.5, 44, 54, 41.5, 1.9, 1.6);
  p.part(farStone, () => p.ball(55.5, 40.8, 2.3, 2.2, farStone));
  p.part(c, () => {
    p.ball(41, 36, 8.6, 8, c);
    p.ball(28, 43, 9.6, 8.8, c);
    if (!k.back) p.masked(() => p.oval(33, 51, 8, 2.4, cream.m));
  });
  // the wool on its shoulders
  fluff(k, wool, [[28, 35, 4.2], [33, 33.6, 3.4], [23.5, 37.4, 3.4]], 'outer');
  // hind legs kicked out behind
  arm(k, c, 46, 38, 52.5, 38.5, 3.2, 2.2);
  arm(k, c, 52.5, 38.5, 57.5, 34, 2.1, 1.7);
  p.part(STONE, () => p.ball(59, 32.6, 2.7, 2.6, STONE));
  arm(k, c, 25, 49, 23.5, 55, 3.1, 2.6);
  hoof(k, 23, 58.6, STONE, 3.2);
  // head: ear, muzzle, two buds of horn
  shape(k, c, [[20.5, 41.5], [27.5, 38.5], [24, 45]]);
  p.part(c, () => {
    p.ball(16.5, 43.5, 8, 7.4, c);
    p.ball(10.5, 48, 5.2, 4.4, c);
    if (!k.back) p.masked(() => {
      p.oval(9.5, 49, 5.2, 4, cream.m);
      p.oval(8.5, 48, 3, 2, cream.l);
    });
  });
  fluff(k, wool, [[18, 37, 3.2], [21.5, 38.6, 2.6]], 'outer');
  shape(k, HORN, [[11.6, 38.6], [15, 37.6], [12, 33.4]]);
  if (!k.back) p.part(null, () => {
    p.dot(6.4, 47.6, BLACK);
    if (k.small) return;
    p.dot(8, 51.4, BLACK);
    p.dot(9, 52, BLACK);
    p.dot(10, 52, BLACK);
    p.dot(11, 51.4, BLACK);
  });
  eyeAt(k, 15.6, 43, k.a.eyes ?? 'big', 0.85);
  // pebbles, still in the air
  if (!k.small) {
    shape(k, STONE, [[2.5, 53], [5, 51], [6.5, 53.5], [4, 55]]);
    shape(k, STONE, [[2, 43], [4, 42], [4.5, 44.5]]);
    shape(k, STONE, [[36, 54.5], [38.5, 53], [39.5, 55.5]]);
  }
};

/** Tremorox: head down, a hoof pawing, and the ground giving way under the weight of it */
const tremorox: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const wool = k.c3;
  const cream = k.c2;
  shadow(k, 21);
  // the ground, buckled into two slabs
  for (const s of [-1, 1]) shape(k, STONE, [[32 + s * 27, 53], [32 + s * 2, 57.5], [32 + s * 2, 60], [32 + s * 27, 57]], () => {
    if (!k.small) p.line(32 + s * 27, 55.2, 32 + s * 2, 59, STONE.d);
  });
  const horns = (): void => {
    for (const s of [-1, 1]) bend(k, HORN, 32 + s * 7.5, 39.5, 32 + s * 17, 41, 32 + s * 17.5, 31, 2.6, 0.9);
  };
  const headPart = (): void => {
    horns();
    for (const s of [-1, 1]) shape(k, c, [[32 + s * 8.5, 42.5], [32 + s * 15.5, 44.5], [32 + s * 9, 47]]);
    shape(k, wool, [[28.5, 50.5], [35.5, 50.5], [34, 54], [32, 57.5], [30, 54]]);
    p.part(c, () => {
      p.ball(32, 44, 9.4, 8.6, c);
      p.masked(() => {
        p.oval(32, 50, 6, 3.4, cream.m);
        p.dot(29.6, 50, BLACK);
        p.dot(34.4, 50, BLACK);
      });
    });
    fluff(k, wool, [[32, 36.5, 4.4], [27.4, 38, 3], [36.6, 38, 3]], 'outer');
    face(k, 32, 43.5, 4.8, 0.8, -99);
  };
  if (k.back) horns();
  // shards of bedrock stand out of the hump
  const slab = (a: [number, number], b: [number, number], cc: [number, number], d: [number, number]): void => shape(k, STONE, [a, b, cc, d], () => {
    if (k.small) return;
    for (const t of [0.4, 0.7]) p.line(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, d[0] + (cc[0] - d[0]) * t, d[1] + (cc[1] - d[1]) * t, STONE.d);
  });
  slab([39, 27], [44, 18.5], [48, 21.5], [45, 30.5]);
  slab([18.5, 29.5], [16.5, 21.5], [21, 20], [24.5, 27.5]);
  slab([28, 26], [30, 14.5], [35.5, 16.5], [36.5, 26]);
  p.part(c, () => {
    p.ball(32, 35.5, 15.5, 11.8, c);
    if (!k.small) p.masked(() => {
      crack(k, [[36.5, 24.5], [38.5, 28], [37, 31], [41, 34], [40.5, 39]], wool.o);
      crack(k, [[25.5, 25], [23.5, 29], [26, 31.5]], wool.o);
      p.line(38.5, 28, 42.5, 28.5, wool.o);
      if (k.back) crack(k, [[30, 30], [28.5, 35], [31, 38.5], [29.5, 43]], wool.o);
    });
  });
  if (k.back) {
    // seen from behind: the rump, and a tail swinging
    bend(k, c, 32, 35, 35.5, 42, 33, 49, 1.5, 1.2);
    fluff(k, wool, [[33, 50, 2.4]]);
  } else fluff(k, wool, [[21.5, 37.5, 4.2], [25, 33.5, 4], [32, 32, 4.2], [39, 33.5, 4], [42.5, 37.5, 4.2]], 'outer');
  // one leg planted, one pawing
  arm(k, c, 20.5, 43, 20, 52, 4.4, 3.4);
  hoof(k, 20, 56.4, STONE, 3.8);
  arm(k, c, 43.5, 43, 47, 47.5, 4.4, 3.4);
  arm(k, c, 47, 47.5, 45, 50.5, 3.2, 2.8);
  hoof(k, 44.5, 53.8, STONE, 3.6);
  if (!k.small) {
    fluff(k, pale(STONE), [[50.5, 55.4, 2], [53.5, 54.4, 1.6]]);
    motes(k, STONE.d, [[49, 51], [53, 50.5], [40, 55.5]]);
  }
  if (!k.back) headPart();
};

/** Seismobison: the end of a charge, forelegs locked, and the crack it started still running on ahead */
const seismobison: Plan = (k) => {
  const p = k.p;
  const hide = k.c1;
  const far = darker(hide);
  const wool = ramp(mix(hide.m, BLACK, 0.34));
  const tan = k.c2;
  const glow = k.c3;
  shadow(k, 27);
  if (!k.small) p.part(null, () => {
    crack(k, [[20, 59], [15, 60.4], [11, 59.4], [6, 60.4], [1, 59.4]], glow.m, glow.l);
    p.line(11, 59.4, 9, 61, glow.d);
    crack(k, [[30, 60], [36, 60.6], [41, 59.6]], glow.d);
  });
  bend(k, hide, 57, 30, 63.5, 27, 60.5, 17, 1.6, 1.1);
  fluff(k, wool, [[60.5, 15.5, 2.6]]);
  arm(k, far, 31, 46, 28.5, 55, 3.6, 2.8);
  hoof(k, 28, 58.6, darker(STONE), 3.2);
  arm(k, far, 46, 44, 44, 55, 3.4, 2.6);
  hoof(k, 43.5, 58.6, darker(STONE), 3);
  bend(k, darker(HORN), 20.5, 33, 17.5, 29, 18, 22.5, 2, 0.8);
  // bedrock stands up out of the hump in tilted slabs
  const slab = (a: [number, number], b: [number, number], c: [number, number], d: [number, number]): void => shape(k, STONE, [a, b, c, d], () => {
    if (k.small) return;
    for (const t of [0.35, 0.68]) p.line(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, d[0] + (c[0] - d[0]) * t, d[1] + (c[1] - d[1]) * t, STONE.d);
  });
  slab([38, 22], [46, 12.5], [50, 16], [45, 26]);
  slab([29, 17], [37, 5.5], [42, 9.5], [37, 21]);
  slab([19, 18], [25, 4.5], [30.5, 7], [28, 19]);
  p.part(hide, () => {
    p.ball(49, 37, 10, 10.5, hide);
    p.ball(39, 37.5, 11, 11, hide);
  });
  arm(k, hide, 52, 45, 54.5, 51, 3.8, 2.8, 'outer');
  arm(k, hide, 54.5, 51, 52.5, 56, 2.8, 2.4);
  hoof(k, 52, 58.6, STONE, 3.2);
  p.part(wool, () => {
    p.ball(27.5, 27, 13.5, 14.5, wool);
    p.ball(27, 40, 11, 9, wool);
    p.masked(() => {
      // the fault
      const f: [number, number][] = [[31, 12], [28.5, 19], [33.5, 25], [30.5, 32], [35.5, 38], [32.5, 45], [34, 49]];
      for (let i = 1; i < f.length; i++) {
        p.line(f[i - 1]![0] + 1, f[i - 1]![1], f[i]![0] + 1, f[i]![1], glow.d);
        p.line(f[i - 1]![0], f[i - 1]![1], f[i]![0], f[i]![1], glow.m);
      }
      if (k.small) return;
      for (const [x, y] of f) p.dot(x, y, glow.l);
      p.line(33.5, 25, 38, 27, glow.m);
      p.line(30.5, 32, 25.5, 34.5, glow.m);
      p.line(28.5, 19, 23.5, 20.5, glow.d);
    });
  });
  // the near foreleg, in its trousers of wool
  p.part(wool, () => {
    p.limb(25, 44, 20.5, 52, 5.6, 4, wool.m);
    p.bevel(wool);
  }, 'outer');
  arm(k, wool, 20.5, 52, 19, 56, 3, 2.6);
  hoof(k, 18.5, 58.6, STONE, 3.6);
  if (!k.back) shape(k, wool, [[6.5, 51], [14.5, 49.5], [14, 54], [11, 58], [9, 54]]);
  p.part(wool, () => {
    p.ball(14.5, 39, 8.2, 8.6, wool);
    p.limb(11, 43.5, 7.5, 48.5, 5, 4, wool.m);
    p.bevel(wool);
    if (!k.back) p.masked(() => {
      p.oval(6, 49.5, 3.4, 3, tan.d);
      p.dot(4.6, 48.6, BLACK);
    });
  });
  bend(k, HORN, 18.5, 33.5, 12, 33.5, 10, 25, 2.6, 0.9);
  fluff(k, wool, [[19, 30, 3.8], [15, 31.5, 2.8]], 'outer');
  eyeAt(k, 11.4, 39.6, k.a.eyes ?? 'fierce', 0.8);
  if (!k.small) {
    shape(k, STONE, [[8.5, 55.5], [11.5, 52], [12.5, 56]]);
    shape(k, STONE, [[3.5, 56.5], [5.5, 54], [7, 57.5]]);
    motes(k, glow.m, [[7, 51], [2, 53]]);
  }
};

/** Cindersnap: sat in the warm mud with its head thrown right back, snapping at the steam as it comes up past */
const cindersnap: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const warm = k.c2;
  const hot = k.c3;
  const mud = ramp('#94705c');
  shadow(k, 22);
  if (!k.small) {
    fluff(k, STEAM, [[27.5, 20.5, 2.5], [30.5, 16.5, 2.3], [27.5, 12.5, 1.9], [29.5, 9, 1.3]]);
    fluff(k, STEAM, [[10.5, 46, 2], [8.5, 42, 1.3]]);
    fluff(k, STEAM, [[51, 41, 1.8], [52.5, 37.5, 1.2]]);
  }
  // the pool
  p.part(mud, () => {
    p.oval(32, 55.4, 23, 4.2, mud.d);
    p.oval(32, 54.8, 21.5, 3.4, mud.m);
    if (!k.small) {
      p.line(13, 53.8, 21, 52.8, mud.l);
      p.line(44, 52.6, 50, 53.2, mud.l);
      p.oval(15, 56.4, 1.5, 0.9, mud.l);
      p.oval(49.5, 56.8, 1.2, 0.8, mud.l);
    }
  });
  // the end of its tail comes up out of the mud behind it
  bend(k, c, 44, 56, 56, 57.5, 56, 46.5, 2.8, 1);
  if (!k.small) for (const t of [0.4, 0.68]) {
    const [x, y] = along(44, 56, 56, 57.5, 56, 46.5, t);
    shape(k, warm, [[x + 0.6, y - 1.6], [x + 3.8, y - 0.2], [x + 1, y + 1.6]]);
  }
  arm(k, far, 37.5, 47, 43.5, 44.5, 2.2, 1.8);
  p.part(far, () => p.ball(44.8, 43.8, 2.2, 1.9, far));
  // warm studs down its back
  for (const [x, y] of [[40, 45.5], [41.6, 49.5]] as [number, number][]) shape(k, warm, [[x - 1, y - 1.8], [x + 3, y - 0.4], [x - 0.4, y + 1.8]]);
  p.part(c, () => {
    p.ball(33, 50, 8.4, 7.2, c);
    if (!k.back) p.masked(() => {
      p.oval(30, 51.5, 5, 5.6, warm.m);
      if (!k.small) for (const y of [48.6, 51.4]) p.line(25, y, 35, y, warm.d);
    });
  });
  arm(k, c, 28, 47.5, 22, 44.5, 2.4, 2);
  p.part(c, () => p.ball(20.8, 43.8, 2.4, 2, c));
  // the mud closes round its middle
  p.part(null, () => {
    p.oval(33, 57.2, 10.5, 2, mud.m);
    if (!k.small) p.line(25, 55.6, 41, 55.6, mud.l);
  });
  arm(k, c, 32.5, 45.5, 31, 40.5, 4.6, 4.4, 'outer');
  // inside the mouth: a coal
  p.part(hot.o, () => {
    p.poly([[32, 38], [36, 24.5], [18.5, 28.5], [27, 40]], hot.d);
    p.poly([[31, 36.5], [34, 26.5], [21.5, 29.5], [27.5, 38]], hot.m);
    p.poly([[30, 36], [31.5, 29.5], [24.5, 31], [28, 37]], warm.m);
    p.oval(28.8, 34.6, 1.8, 2, warm.l);
  });
  arm(k, c, 27, 41, 18, 29.5, 3, 1.9);
  teeth(k, 25.4, 37.2, 19.6, 29.8, 4, 0.8, -0.6, 2);
  p.part(c, () => {
    p.ball(31.5, 40, 6.2, 5.6, c);
    p.limb(34, 36, 37, 25, 3.5, 2.3, c.m);
    p.ball(37.4, 24, 2.4, 2.1, c);
    p.bevel(c);
    if (!k.small) p.masked(() => {
      p.dot(38.2, 23.2, BLACK);
      p.line(37, 33, 38.6, 28, c.l);
    });
  });
  teeth(k, 32, 35, 34.6, 26, 4, -1, 0.2, 2);
  eyeAt(k, 33, 39.6, k.a.eyes ?? 'big', 0.9);
};

/** Lavajaw: sprawled flat beside a vent with every leg out, soaking the heat up through its belly; seen from above */
const lavajaw: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const lava = k.c2;
  const hot = k.c3;
  const rock = ramp('#50464e');
  // towards you its head is the near end; from behind it is the far one
  const Y = (y: number): number => (k.back ? 88 - y : y);
  const upper = k.back ? c : darker(c);
  const lower = k.back ? darker(c) : c;
  shadow(k, 26);
  // the vent
  shape(k, rock, [[36, 43], [42.5, 25.5], [53, 24.5], [61.5, 43]], () => {
    p.poly([[45, 26], [47.5, 26], [46.4, 33], [47.6, 38], [46.2, 42], [44.6, 37], [45.6, 32]], lava.m);
    if (!k.small) p.line(46.2, 27, 46.2, 37, hot.m);
  });
  flame(k, 47.5, 24.5, 3.2, 9.5, 1.5, { o: lava.o, d: lava.d, m: lava.m, l: hot.m });
  p.part(lava.o, () => {
    p.oval(47.5, 25, 5.6, 1.9, lava.m);
    p.oval(47.5, 25, 3.4, 1, hot.m);
  });
  motes(k, hot.m, [[44, 13], [51.5, 10], [48, 6], [54, 17]]);
  // tail
  bend(k, c, 42, Y(39), 62, Y(37), 57, Y(52), 5, 1.4);
  const leg = (r: Ramp, x0: number, y0: number, x1: number, y1: number, fx: number, fy: number): void => {
    arm(k, r, x0, Y(y0), x1, Y(y1), 3.1, 2.5);
    claws(k, fx + (fx - x1) * 0.8, Y(fy) + (Y(fy) - Y(y1)) * 0.8, fx - x1, Y(fy) - Y(y1), 1.3, 2.4);
    p.part(r, () => p.ball(fx, Y(fy), 2.9, 2.4, r));
  };
  leg(upper, 27, 40, 21.5, 35, 19.5, 33.5);
  leg(upper, 40, 34, 36.5, 28.5, 34.5, 27);
  leg(lower, 23, 49.5, 21.5, 55, 19.5, 56.6);
  leg(lower, 41, 45, 44.5, 51.5, 43, 54.6);
  p.part(c, () => {
    p.limb(25, Y(44), 41, Y(38), 8, 7, c.m);
    p.bevel(c, 2);
    if (!k.small) p.masked(() => {
      for (const [a, b, d, e] of [[26, 38, 28, 43], [28, 43, 25, 48], [28, 43, 33, 45.5], [36, 33, 38, 39], [38, 39, 43, 41], [38, 39, 36, 44]] as [number, number, number, number][]) p.line(a, Y(b), d, Y(e), lava.m);
      p.dot(28, Y(43), hot.m);
      p.dot(38, Y(39), hot.m);
    });
  });
  // plates down the spine, the hottest part of it
  for (const t of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
    const x = 23.5 + t * 19;
    const y = Y(43.2 - t * 7.2);
    shape(k, lava, [[x - 2.2, y + 1.6], [x + 2.2, y + 1.2], [x + 0.6, y - 4.2]], () => p.poly([[x - 0.8, y + 1.4], [x + 1.2, y + 1.2], [x + 0.5, y - 2]], hot.m));
  }
  // its jaws hang open to let the heat out: a broad flat head, the mouth glowing like the vent behind it
  const up = k.back ? -1 : 1;
  p.part(lava, () => {
    p.poly([[18, Y(48.4)], [3.4, Y(47.2)], [7.2, Y(61.4)]], lava.m);
    if (!k.small) p.poly([[15.4, Y(49.4)], [6.2, Y(49.6)], [8.8, Y(57.8)]], hot.m);
  });
  p.part(c, () => {
    p.ball(20.5, Y(46), 7.4, 6.4, c);
    // the upper jaw, and the lower one dropped open
    p.limb(18, Y(45.6), 5.2, Y(45.4), 5.2, 3.6, c.m);
    p.limb(19, Y(51), 9.2, Y(60.4), 4.4, 3, c.m);
    p.ball(18, Y(42.4), 2.9, 2.7, c);
    p.ball(23.4, Y(50.6), 2.9, 2.7, c);
    p.bevel(c);
    if (!k.small) p.masked(() => {
      p.dot(4.2, Y(44.4), BLACK);
      p.dot(6.2, Y(43.4), BLACK);
      p.line(15, Y(43.6), 8, Y(43.6), c.l);
    });
  });
  teeth(k, 15.6, Y(47.6), 5.6, Y(47.2), 4, 0, up, 2.2);
  teeth(k, 16, Y(53.2), 9.4, Y(59.2), 4, -0.7, -0.7 * up, 2);
  eyeAt(k, 18, 42.6, k.a.eyes ?? 'slit', 0.7);
  eyeAt(k, 23.4, 50.8, k.a.eyes ?? 'slit', 0.7);
};

/** Lodebeetle: marching north with its head down, a lodestone for a back, and a line of iron filings marching after it */
const lodebeetle: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const steel = k.c2;
  const red = k.c3;
  const lode = ramp('#3c4456');
  shadow(k, 19);
  // the filings that follow it
  if (!k.small) p.part(null, () => {
    for (const [x, h] of [[50.5, 2], [52.5, 1], [54.5, 2], [57, 1], [59, 2], [61, 1], [63, 1]] as [number, number][]) p.line(x, 58.8, x - 0.7, 58.8 - h, IRON);
  });
  const leg = (r: Ramp, hx: number, hy: number, kx: number, ky: number, fx: number, fy: number): void => p.part(r, () => {
    p.limb(hx, hy, kx, ky, 1.6, 1.3, r.m);
    p.limb(kx, ky, fx, fy, 1.3, 0.8, r.m);
  });
  leg(far, 27, 51, 24, 54.5, 25.5, 58.6);
  leg(far, 35, 52, 37.5, 55, 36, 58.6);
  leg(far, 43, 51, 47, 54, 46, 58.6);
  // the stone: one end red, one end bright, and filings standing on it like fur
  if (!k.small) p.part(null, () => {
    for (const [x, y, dx] of [[30, 30, -1.6], [33, 27.5, -1], [36.5, 25.5, -0.3], [40, 26.5, 0.4], [43.5, 27.5, 1], [47, 31, 1.7], [49, 34.5, 2]] as [number, number, number][]) p.line(x, y, x + dx, y - 3.2, IRON);
  });
  shape(k, lode, [[26.5, 41], [29, 31], [36, 26.5], [44.5, 28.5], [49.5, 36], [47.5, 43], [30, 44]], () => {
    p.poly([[26.5, 41], [29, 31], [33.5, 28], [34, 44], [30, 44]], red.m);
    p.poly([[45, 28.5], [49.5, 36], [47.5, 43], [43.5, 43]], steel.l);
    if (k.small) return;
    p.line(29.5, 31.5, 33, 29, red.l);
    p.line(36, 27, 38.5, 34, lode.l);
    p.line(38.5, 34, 36.5, 43, lode.d);
    p.line(38.5, 34, 44, 31, lode.l);
  });
  p.part(c, () => {
    p.ball(38.5, 46.5, 12.4, 8.4, c);
    if (!k.small) p.masked(() => p.line(27.5, 49, 50, 49.6, c.d));
  });
  p.part(c, () => p.ball(25.5, 47.5, 6, 6.2, c));
  // short jaws, tipped red
  for (const [pts, tip] of [
    [[[15.5, 48.5], [9, 45], [7, 47.2], [11.5, 49.2], [14.5, 50.6]], [[9, 45], [7, 47.2], [10.4, 48.6], [11.4, 46.2]]],
    [[[15, 51.4], [10.5, 51.6], [7.5, 54.6], [12.5, 54.2], [15.5, 53]], [[10, 52], [7.5, 54.6], [11, 54.4], [11.6, 52.4]]],
  ] as [[number, number][], [number, number][]][]) shape(k, steel, pts, () => p.poly(tip, red.m));
  // feelers that only ever point one way
  if (!k.small) p.part(null, () => {
    for (const [x, y] of [[13, 40.5], [10, 43]] as [number, number][]) {
      p.line(19, 46.5, x, y, c.o);
      p.dot(x, y - 1, c.o);
      p.dot(x - 1, y, c.o);
    }
  });
  p.part(c, () => p.ball(18.6, 49.6, 4.8, 4.4, c));
  eyeAt(k, 18.8, 48.8, k.a.eyes ?? 'bead', 0.75);
  leg(c, 24.5, 52.5, 19.5, 55, 18, 58.6);
  leg(c, 34, 54, 31, 56, 30, 58.6);
  leg(c, 45, 53.5, 50, 55, 51.5, 58.6);
};

/** Magnestag: head on, horns up, and whatever iron is about already hanging in the air between them */
const magnestag: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const steel = k.c2;
  const red = k.c3;
  shadow(k, 26);
  const leg = (s: number, hx: number, hy: number, kx: number, ky: number, fx: number, fy: number, r: Ramp): void => p.part(r, () => {
    p.limb(32 + s * hx, hy, 32 + s * kx, ky, 2, 1.6, r.m);
    p.limb(32 + s * kx, ky, 32 + s * fx, fy, 1.6, 0.9, r.m);
    p.bevel(r);
  });
  const horns = (): void => {
    for (const s of [-1, 1]) {
      const X = (d: number): number => 32 + s * d;
      shape(k, steel, [[X(6.5), 46.5], [X(15), 49], [X(22), 40], [X(25.5), 28], [X(23.5), 16], [X(18), 7], [X(19.5), 15], [X(20.5), 22], [X(14.5), 25.5], [X(20), 28.5], [X(19), 36], [X(13.5), 38.5], [X(15.5), 42], [X(7), 43.5]], () => {
        p.poly([[X(13), 4], [X(27), 4], [X(27), 16.5], [X(13), 15.5]], red.m);
        if (!k.small) p.line(X(19), 9, X(22.5), 15.5, red.l);
      });
    }
  };
  // the field: lines of force from tip to tip, and the iron caught in them
  if (!k.small) {
    p.part(null, () => {
      for (const [y0, cy] of [[8, -4], [10.5, 6.5], [13.5, 20]] as [number, number][])
        for (let i = 0; i < 14; i += 2) {
          const [ax, ay] = along(16, y0, 32, cy, 48, y0, i / 14);
          const [bx, by] = along(16, y0, 32, cy, 48, y0, (i + 1) / 14);
          p.line(ax, ay, bx, by, red.l);
        }
    });
    for (const [x, y, dx, dy] of [[27, 5, 3, -0.8], [35.5, 10, 2.6, 0.9], [29.5, 14, 2.8, 0.4]] as [number, number, number, number][])
      shape(k, STEEL, [[x, y], [x + dx, y + dy], [x + dx + 0.6, y + dy + 1.6], [x + 0.4, y + 1.6]]);
    motes(k, IRON, [[23, 4], [40, 3.5], [32, 8.5], [25, 12], [39, 14.5], [33, 17.5]]);
  }
  for (const s of [-1, 1]) {
    leg(s, 9, 38, 20, 41, 27, 58.6, far);
    leg(s, 9, 43, 17, 48, 21, 58.6, far);
  }
  const wings = (): void => p.part(c, () => {
    p.ball(32, 31, 13, 11.6, c);
    p.masked(() => {
      p.line(32, 19, 32, 43, c.o);
      if (k.small) return;
      // filings lie on its back the way they lie round a magnet
      for (const s of [-1, 1]) {
        p.curve(32 + s * 3, 23, 32 + s * 9, 31, 32 + s * 3, 40, 0.5, 0.5, steel.d);
        p.curve(32 + s * 5, 22, 32 + s * 15, 31, 32 + s * 5, 41, 0.5, 0.5, c.l);
      }
    });
  });
  const chest = (): void => p.part(c, () => p.ball(32, 42.5, 10.6, 6.6, c));
  const head = (): void => {
    p.part(c, () => p.ball(32, 49.4, 7.6, 5.4, c));
    if (k.back) return;
    for (const s of [-1, 1]) shape(k, steel, [[32 + s * 1, 53.4], [32 + s * 3.6, 53.4], [32 + s * 1.8, 57]]);
    // eyes like two pilot lights
    p.part(null, () => {
      for (const s of [-1, 1]) {
        p.oval(32 + s * 3.8, 48.8, 2.3, 2.2, BLACK);
        p.oval(32 + s * 3.8, 49, 1.5, 1.4, red.m);
        if (!k.small) p.dot(32 + s * 3.8 - 0.6, 48.4, red.l);
      }
    });
  };
  if (k.back) {
    horns();
    head();
    chest();
    wings();
  } else {
    wings();
    chest();
    head();
  }
  for (const s of [-1, 1]) leg(s, 7, 49, 12.5, 52.5, 12.5, 58.6, c);
  if (!k.back) horns();
};

/** Meteorhawk: wings swept back, talons out, coming down out of the sky with its own fire streaming behind it */
const meteorhawk: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const cream = k.c2;
  const fire = k.c3;
  const burn: Ramp = { o: fire.o, d: fire.d, m: fire.m, l: hex('#f8e060') };
  const yel = ramp('#f0b840');
  shadow(k, 11);
  // the trail it leaves
  p.part(fire.o, () => {
    p.poly([[34, 28], [37, 19], [42, 21], [45, 11], [50.5, 14], [55, 3.5], [58.5, 8], [62.5, 1.5], [61.5, 11], [57, 15], [59.5, 19.5], [52, 21], [53.5, 26], [46, 26.5], [44, 32]], fire.m);
    p.poly([[38, 27], [42.5, 22.5], [48, 15.5], [56.5, 7], [54, 15], [49, 21.5], [43, 27.5]], burn.l);
    p.poly([[39, 27], [43, 23.5], [47, 20], [43.5, 26]], WHITEC);
  });
  // far wing: a long narrow blade, like the near one
  shape(k, burn, [[30.5, 11.5], [38.5, 3.5], [35, 12]], () => p.poly([[32.5, 10.5], [36.5, 6.5], [34.5, 11]], burn.l));
  shape(k, far, [[22, 35.5], [16.5, 28.5], [18, 21.5], [24, 15], [35, 7], [29.5, 16], [26.5, 24], [28.5, 31]], () => {
    p.line(21.4, 34, 16.8, 28.5, fire.m);
    p.line(16.8, 28.5, 18.4, 21.8, fire.m);
    p.line(18.4, 21.8, 24, 15.6, fire.d);
    if (!k.small) p.line(21, 27, 31, 12, far.o);
  });
  shape(k, c, [[33, 27.5], [42, 18.5], [44.5, 21.5], [41, 23.5], [45, 26], [38, 31.5]], () => {
    if (!k.small) p.line(38, 24, 41.5, 28, c.d);
  });
  // talons, already open
  arm(k, yel, 23.5, 46, 18, 52, 1.5, 1.2);
  claws(k, 17.2, 53, -0.7, 0.75, 1.5, 3);
  arm(k, yel, 27.5, 48.5, 23.5, 54.5, 1.5, 1.2);
  claws(k, 22.8, 55.5, -0.6, 0.8, 1.5, 3);
  p.part(c, () => {
    p.limb(20, 41, 36, 27.5, 7.2, 4.4, c.m);
    p.ball(25.5, 46, 3.6, 3.4, c);
    p.bevel(c, 2);
    if (!k.back) p.masked(() => {
      p.poly([[13, 44], [19.5, 43], [26, 45], [31, 50], [22, 51], [15, 49]], cream.m);
      if (k.small) return;
      for (const [x, y] of [[19, 46.4], [22.5, 48], [26, 47], [21, 44.8]] as [number, number][]) p.line(x, y, x + 1.6, y + 0.6, c.d);
    });
  });
  // near wing: the leading edge glows with the heat of the fall
  shape(k, burn, [[53.5, 38], [62, 30], [58, 38.5]], () => p.poly([[55.5, 37], [60, 33], [57.5, 37.5]], burn.l));
  shape(k, c, [[21, 39], [26, 47.5], [32, 51.5], [39, 50.5], [48, 45], [58, 34], [48.5, 39.5], [39, 42], [30, 41]], () => {
    p.line(21.4, 40, 26.2, 47.4, fire.m);
    p.line(26.2, 47.4, 32, 51, fire.m);
    p.line(32, 51, 39, 50, fire.d);
    if (k.small) return;
    p.line(28, 45.5, 50, 41, c.d);
    p.line(34, 49, 54, 38, c.d);
  });
  p.part(c, () => {
    p.ball(15, 42.5, 5.6, 5.2, c);
    if (!k.back) p.masked(() => {
      p.oval(13, 45.8, 3.6, 2.4, cream.m);
      if (!k.small) p.line(15, 43.6, 16, 47.4, c.o);
    });
  });
  if (!k.back) shape(k, yel, [[10.8, 42.6], [6, 47.4], [7.8, 50.6], [9, 47.8], [11.8, 46.8]], () => p.poly([[6, 47.4], [7.8, 50.6], [8.8, 48]], hex('#403848')));
  eyeAt(k, 14.2, 41.6, k.a.eyes ?? 'fierce', 0.75);
  // the air piles up white-hot in front of it
  if (!k.small) {
    p.part(null, () => {
      p.curve(4.5, 37.5, 0.5, 49, 9.5, 56.5, 0.5, 0.5, fire.m);
      p.curve(2.5, 43, 1.5, 51, 6, 57.5, 0.5, 0.5, burn.l);
    });
    motes(k, burn.l, [[48, 4], [62, 15.5], [56.5, 23], [41, 8], [50, 32]]);
    motes(k, fire.m, [[52, 29], [60, 24], [47, 31]]);
  }
};

/** Thunderyak: plods the high pass with its head turned to look at you and its weather piled up on its shoulders */
const thunderyak: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const cloud = k.c2;
  const storm = ramp('#8888a4');
  const zap = k.c3;
  const dark = ramp('#3c3c4c');
  shadow(k, 26);
  // the tail is a rag of cloud
  fluff(k, storm, [[58.5, 37.5, 3.4], [60.5, 42, 3], [59.5, 46.5, 2.4]]);
  arm(k, far, 29, 48, 29.5, 55, 3.2, 2.8);
  hoof(k, 29.5, 58.6, dark, 3);
  arm(k, far, 49, 48, 50.5, 55, 3.2, 2.8);
  hoof(k, 50.5, 58.6, dark, 3);
  arm(k, c, 22.5, 48, 21.5, 55.5, 3.6, 3);
  hoof(k, 21.5, 58.6, dark, 3.4);
  arm(k, c, 43, 48, 44, 55.5, 3.6, 3);
  hoof(k, 44, 58.6, dark, 3.4);
  // the body, and hair down to its ankles
  p.part(c, () => {
    p.limb(27, 38, 48, 39, 11.5, 10.5, c.m);
    p.poly([[15.5, 40], [58.5, 40], [58, 49], [55.5, 53.5], [52.5, 49.5], [49.5, 54.5], [46, 50], [42.5, 55], [39, 50.5], [35.5, 55], [32, 50.5], [28.5, 55], [25, 50.5], [21.5, 54.5], [18.5, 50], [16, 52.5]], c.m);
    p.bevel(c, 2);
    if (!k.small) p.masked(() => {
      for (const x of [25.5, 32, 39, 46, 52.5]) p.line(x, 42.5, x - 0.6, 52, c.d);
      for (const x of [29, 35.5, 42.5, 49.5]) p.line(x, 40, x + 0.4, 48, c.l);
    });
  });
  // the thunderhead: dark and flat underneath, bright and spreading on top
  p.part(cloud, () => {
    for (const [x, y, r] of [[24, 27.5, 6], [31.5, 26, 6.6], [39.5, 27, 6.6], [47, 30, 5.2]] as [number, number, number][]) p.ball(x, y, r, r, storm);
    for (const [x, y, r] of [[28, 19.5, 6.6], [44, 19, 6.6], [36, 16.5, 7.6], [25.5, 11.5, 3.8], [49.5, 10, 5], [55.5, 12.5, 3.4], [33, 9.5, 6], [41, 8.5, 6.4]] as [number, number, number][]) p.ball(x, y, r, r, cloud);
    if (!k.small) p.masked(() => crack(k, [[36.5, 13.5], [38.5, 17.5], [35.5, 18.5], [37.5, 23.5], [34.5, 24.5], [36, 29]], zap.m, zap.l));
  });
  bolt(k, 51, 27, 1, 1.15);
  bolt(k, 33.5, 31.5, -1, 0.8);
  // horns, ears, the hair under its chin
  bend(k, dark, 11.5, 33.5, 1.5, 33.5, 4, 20, 2.5, 0.8);
  bend(k, dark, 23.5, 33.5, 33.5, 33.5, 31, 20, 2.5, 0.8);
  shape(k, c, [[10.5, 37.5], [4.5, 39.5], [10.5, 41]]);
  shape(k, c, [[24.5, 37.5], [30.5, 39.5], [24.5, 41]]);
  shape(k, c, [[11.5, 47], [23.5, 47], [22.5, 53], [19.5, 50.5], [17.5, 55.5], [15.5, 50.5], [12.5, 53]]);
  p.part(c, () => {
    p.ball(17.5, 39.5, 7.6, 8, c);
    p.ball(17.5, 45.5, 5.4, 4.4, c);
    if (!k.back) p.masked(() => {
      p.oval(17.5, 46.6, 4.6, 3.1, cloud.m);
      p.dot(15.6, 46.6, BLACK);
      p.dot(19.4, 46.6, BLACK);
    });
  });
  fluff(k, storm, [[18.5, 31.5, 3.8], [14, 33, 2.6], [22.5, 32, 3]], 'outer');
  face(k, 17.5, 39.4, 3.9, 0.8, -99);
};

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

export const N_SLUGGER: Record<string, Plan> = { rumblecalf, tremorox, seismobison, magmagator, cindersnap, lavajaw, lodebeetle, magnestag, meteorhawk, thunderyak };
