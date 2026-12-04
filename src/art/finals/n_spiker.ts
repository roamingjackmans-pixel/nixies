// Bodies of the 1.1.0 Spiker families: static, sun, frost, bramble and coral. One body to a form, young ones included.
import { BLACK, WHITEC, hex, mix, ramp, rgb, type Col, type Ramp } from '../raster';
import { face, paw, shadow, type K } from '../nixieparts';
import { arm, bend, claws, darker, eyeAt, fluff, pale, shape, twinkle, type Plan } from './kit';
import { along, bolt, motes } from './nkit';

const RAD = Math.PI / 180;

/** a quill, thorn or spine: where it stands, the way it points (degrees, 0 = right, 90 = up), its length, half its width */
type Q = [x: number, y: number, deg: number, len: number, w?: number];

const tipOf = (q: Q, t = 1): [number, number] => [q[0] + Math.cos(q[2] * RAD) * q[3] * t, q[1] - Math.sin(q[2] * RAD) * q[3] * t];

/** thin quills in one outline, banded from the tip inward: each band is [how far along the quill it ends, its colour] */
function quills(k: K, o: Ramp | Col, qs: Q[], bands: [number, Col][], mode: 'full' | 'outer' = 'full'): void {
  const p = k.p;
  p.part(o, () => {
    for (const [t, c] of bands)
      for (const q of qs) {
        const w = q[4] ?? 1;
        const [tx, ty] = tipOf(q, t);
        p.limb(q[0], q[1], tx, ty, w, w + (0.3 - w) * t, c);
      }
  }, mode);
}

/** a fat thorn: a bevel-shaded cone with an outline of its own; hot paints its tip */
function thorn(k: K, r: Ramp, q: Q, hot?: Col, mode: 'full' | 'outer' = 'full'): void {
  const p = k.p;
  const w = q[4] ?? 2;
  const [tx, ty] = tipOf(q);
  const nx = Math.sin(q[2] * RAD) * w;
  const ny = Math.cos(q[2] * RAD) * w;
  p.part(r, () => {
    p.poly([[q[0] + nx, q[1] + ny], [q[0] - nx, q[1] - ny], [tx, ty]], r.m);
    p.bevel(r);
    if (hot !== undefined) {
      const [mx, my] = tipOf(q, 0.55);
      p.masked(() => p.poly([[mx + nx * 0.6, my + ny * 0.6], [mx - nx * 0.6, my - ny * 0.6], [tx, ty]], hot));
    }
  }, mode);
}

/** a crackle of electricity through the points given */
function zig(k: K, r: Ramp, pts: [number, number][], w = 0.6): void {
  if (k.small) return;
  const p = k.p;
  p.part(r.o, () => {
    for (let i = 1; i < pts.length; i++) p.limb(pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], w, w, r.m);
    if (w >= 1) p.masked(() => {
      for (let i = 1; i < pts.length; i++) p.line(pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], r.l);
    });
  });
}

/** a spark: a little outlined cross */
function spark(k: K, r: Ramp, x: number, y: number, s = 1.5): void {
  if (k.small) return;
  const p = k.p;
  p.part(r.o, () => {
    p.line(x - s, y, x + s, y, r.m);
    p.line(x, y - s, x, y + s, r.m);
    p.dot(x, y, WHITEC);
  });
}

// ------------------------------------------------------------------ porcupine x static

const TOOTH = ramp('#e88830');

/** Bristlepup: sits and leans its head up to be stroked, every quill standing on end with the static of the last one */
const bristlepup: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const cream = k.c2;
  const y = k.c3;
  shadow(k, 14);
  const stand = (): void => quills(k, c, [
    [20.5, 39, 116, 8, 1.2], [23.5, 37, 106, 11.5, 1.2], [26.5, 36, 97, 9, 1.2], [29.5, 36, 90, 12.5, 1.2], [32.5, 37, 84, 9.5, 1.2], [35.5, 40, 79, 12.5, 1.2],
    [38.5, 43, 73, 9.5, 1.2], [41.5, 45, 66, 12, 1.2], [44.5, 48, 57, 9, 1.2], [46.5, 51, 44, 9, 1.2],
  ], [[1, cream.l], [0.66, c.o], [0.4, cream.d]]);
  if (!k.back) stand();
  // a stub of a tail
  p.part(c, () => p.ball(46.5, 53, 3.2, 2.8, c));
  paw(k, 41.5, 57.3, 3.8, 1.9, far);
  p.part(c, () => {
    p.ball(36.5, 50, 9.6, 7.6, c);
    if (!k.back) p.masked(() => p.oval(30.5, 52.5, 5.4, 4.8, cream.m));
  });
  paw(k, 36, 57.3, 3.8, 1.9, c);
  // one paw down, one lifted
  paw(k, 28.5, 57.3, 3, 1.8, c);
  arm(k, c, 26, 51, 21.5, 52.5, 2, 1.8, 'outer');
  paw(k, 20.5, 52.6, 2.5, 2.1, c);
  for (const x of [20, 34.2]) p.part(c, () => p.ball(x, 35.8, 2.6, 2.6, c));
  p.part(c, () => {
    p.ball(27, 42, 9, 8.2, c);
    if (!k.back) p.masked(() => p.oval(27, 46.6, 5.2, 3.4, cream.m));
  });
  if (k.back) stand();
  if (!k.back) p.part(null, () => p.oval(27, 45, 1.5, 1.1, BLACK));
  face(k, 27, 41.4, 4.7, 0.82, 47.4);
  spark(k, y, 34.5, 20);
  spark(k, y, 17, 27.5, 1);
  motes(k, y.m, [[24, 21], [41, 28], [48.5, 37], [39.5, 23.5]]);
};

/** Sparkquill: head down, feet wide, and the whole fan of quills thrown up behind it with a charge running tip to tip */
const sparkquill: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const cream = k.c2;
  const y = k.c3;
  shadow(k, 22);
  const outer: Q[] = [];
  const inner: Q[] = [];
  for (let i = 0; i <= 22; i++) {
    const a = -12 + i * 9.28;
    outer.push([32 + Math.cos(a * RAD) * 5, 47 - Math.sin(a * RAD) * 4, a, i % 2 ? 21.5 : 25.5, 1.3]);
    if (i < 22) inner.push([32 + Math.cos((a + 4.6) * RAD) * 5, 47 - Math.sin((a + 4.6) * RAD) * 4, a + 4.6, 15.5, 1.3]);
  }
  const fan = (): void => {
    quills(k, c, outer, [[1, y.m], [0.9, cream.l], [0.76, c.o], [0.56, cream.m], [0.44, c.d]]);
    quills(k, c, inner, [[1, cream.l], [0.72, c.o], [0.45, c.d]], 'outer');
  };
  for (const s of [-1, 1]) {
    arm(k, far, 32 + s * 8, 51, 32 + s * 11, 56, 3, 2.6);
    paw(k, 32 + s * 12, 57.3, 4.2, 2, far, !k.back);
  }
  if (!k.back) fan();
  p.part(c, () => p.ball(32, 48.5, 12, 8.6, c));
  if (k.back) {
    fan();
    // the rattle: hollow quills on the tail, shaken
    quills(k, cream, [[29.5, 51, 250, 6, 1.3], [32, 51.5, 270, 7, 1.3], [34.5, 51, 290, 6, 1.3]], [[1, cream.l], [0.5, cream.m]]);
    p.part(c, () => p.ball(32, 49.5, 4.4, 3.4, c));
  } else {
    // the crest: long pale bristles
    quills(k, cream, [[26.5, 42.5, 118, 11, 0.8], [29.5, 41.5, 102, 14, 0.8], [32, 41, 90, 12, 0.8], [34.5, 41.5, 78, 14, 0.8], [37.5, 42.5, 62, 11, 0.8]], [[1, cream.l], [0.6, cream.m]]);
    for (const s of [-1, 1]) p.part(c, () => p.ball(32 + s * 7.6, 43.2, 2.6, 2.6, c));
    p.part(c, () => {
      p.ball(32, 48.5, 8.6, 7.4, c);
      p.masked(() => p.oval(32, 53.2, 5.4, 3.6, cream.m));
    });
    p.part(null, () => {
      p.oval(32, 51, 2.2, 1.5, BLACK);
      if (!k.small) p.oval(32, 54, 1, 1.3, TOOTH.m);
    });
    face(k, 32, 47, 4.6, 0.78, -99);
  }
  // the charge jumping along the tips
  zig(k, y, [[9, 31], [11.5, 24.5], [15, 26], [18, 19.5]]);
  zig(k, y, [[41.5, 17.5], [45.5, 19], [47.5, 15], [52, 19.5], [54, 26]]);
  spark(k, y, 32, 16.5);
  spark(k, y, 59.5, 36, 1);
  motes(k, y.m, [[4, 39], [24, 14.5], [57, 27], [38, 13.5]]);
};

/**
 * Thunderquill: up on the highest rock on its hind legs, nose to the storm, every quill raised and one of them
 * taking the lightning
 */
const thunderquill: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const grey = k.c2;
  const y = k.c3;
  const rock = ramp('#74707c');
  shadow(k, 24);
  shape(k, rock, [[12, 59.8], [17, 57], [27, 56], [44, 56.3], [53, 57.6], [57.5, 59.8]], () => {
    p.line(27, 56, 29, 60, rock.d);
    p.line(44, 56.3, 42, 60, rock.d);
  });
  // the tail braces it, and rattles
  quills(k, grey, [[53.5, 54.5, 335, 7, 1.2], [54, 53, 355, 8, 1.2], [53.5, 51.5, 15, 7, 1.2]], [[1, grey.l], [0.5, grey.m]]);
  bend(k, c, 42, 49.5, 51, 48.5, 54, 54, 4, 2.2);
  arm(k, far, 33.5, 48.5, 30, 54.5, 3, 2.6);
  paw(k, 28.5, 55.4, 3.8, 1.9, far);
  // the mantle: a long row behind and a shorter one in front of it, from the crown to the tail
  const long: Q[] = [];
  const short: Q[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const [x, yy] = along(27, 23.5, 44, 28, 46, 50, t);
    const swell = Math.sin(Math.PI * (0.15 + t * 0.75));
    long.push([x, yy, 120 - t * 128, (i % 2 ? 13 : 17) * (0.72 + swell * 0.3), 1.3]);
    if (i < 16) short.push([x + 0.6, yy + 1.2, 120 - (t + 0.03) * 128, 9 + swell * 2, 1.3]);
  }
  const rod: Q[] = [[32.5, 26, 88, 17.5, 1.5]];
  const raise = (): void => {
    quills(k, c, long, [[1, y.m], [0.88, grey.l], [0.7, c.o], [0.48, grey.m], [0.36, c.d]]);
    quills(k, c, short, [[1, grey.l], [0.7, c.o], [0.4, c.d]], 'outer');
    quills(k, y, rod, [[1, WHITEC], [0.82, y.l], [0.5, y.m]]);
  };
  if (!k.back) raise();
  arm(k, far, 28.5, 35.5, 21.5, 33.5, 2.4, 2);
  paw(k, 20, 33, 2.6, 2.2, far);
  p.part(c, () => {
    p.limb(39, 46, 32, 34.5, 9, 7, c.m);
    p.bevel(c, 2);
    if (!k.back) p.masked(() => p.oval(29.5, 43.5, 5, 9, grey.m));
  });
  p.part(c, () => p.ball(40.5, 49.5, 6.8, 6.2, c), 'outer');
  paw(k, 36.5, 55.3, 4.8, 2.1, c, true);
  // head: a blunt muzzle lifted to the sky
  p.part(c, () => p.ball(30.5, 23.6, 2.4, 2.4, c));
  p.part(c, () => {
    p.ball(26.5, 27.5, 6.8, 6.4, c);
    p.limb(24.5, 27, 19.5, 23.6, 4.6, 3.8, c.m);
    p.bevel(c);
    if (!k.back) p.masked(() => {
      p.oval(21.5, 29.4, 5.5, 2.6, grey.m);
      p.oval(18.4, 24, 3.2, 2.8, grey.d);
    });
  });
  if (!k.back) p.part(null, () => {
    p.oval(16.8, 21.6, 2, 1.7, BLACK);
    if (!k.small) p.oval(17.6, 26.6, 0.9, 1.3, TOOTH.m);
  });
  eyeAt(k, 25.2, 25.4, 'fierce', 0.92);
  arm(k, c, 31, 37.5, 23.5, 40.5, 2.8, 2.3);
  paw(k, 22, 41, 3, 2.4, c);
  claws(k, 20, 41.6, -1, 0.5, 1.2, 2.4);
  if (k.back) raise();
  // the strike
  bolt(k, 29.6, -0.5, 1, 0.74);
  twinkle(k, 33, 8.6, WHITEC, 2.4);
  zig(k, y, [[49, 16], [52.5, 14.5], [53, 18.5], [56.5, 19]]);
  zig(k, y, [[58, 38], [61, 36.5], [60.5, 40.5]]);
  motes(k, y.m, [[26, 13], [40, 10], [47, 11], [61, 28], [22, 16]]);
};

// ------------------------------------------------------------------ thorny devil x desert sun

const DEW: Ramp = { ...ramp('#b0dcf8'), o: hex('#4c84b8') };
const SAND = ramp('#e8cc90');

/** a drop of water hanging on something */
function drop(k: K, x: number, y: number, r = 1.4): void {
  const p = k.p;
  p.part(DEW, () => {
    p.ball(x, y, r, r * 1.15, DEW);
    if (!k.small) p.dot(x - 0.5, y - 0.6, WHITEC);
  });
}

/** Barblet: up on its toes in the wet grass at sunrise, tail curled, a drop of dew on every thorn and one on its nose */
const barblet: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const belly = k.c2;
  const rust = k.c3;
  shadow(k, 16);
  // the tail, curled up over its back
  bend(k, c, 43, 49, 56.5, 50, 51.5, 36.5, 3.3, 1.3);
  thorn(k, rust, [54.5, 46, 10, 3.6, 1.5]);
  thorn(k, rust, [54.6, 41, 35, 3.4, 1.4]);
  arm(k, far, 30.5, 51, 30, 56.6, 1.9, 1.6);
  arm(k, far, 40, 51, 41, 56.6, 1.9, 1.6);
  const back: Q[] = [[27.5, 43, 112, 6, 2.1], [32, 41, 100, 7.5, 2.3], [36.5, 40.5, 88, 8, 2.3], [41, 41.5, 76, 7, 2.3], [45, 44, 62, 5.5, 2]];
  for (const q of back) thorn(k, rust, q);
  p.part(c, () => {
    p.ball(35.5, 47.5, 11.2, 7.4, c);
    p.masked(() => {
      for (const [x, y, rx, ry] of [[31, 44.5, 3, 2], [38.5, 44, 3.4, 2.2], [44, 47.5, 2.4, 2.4], [35, 49.5, 2.6, 1.5]] as [number, number, number, number][]) p.oval(x, y, rx, ry, rust.m);
      if (!k.back) p.oval(34, 54.5, 9, 3, belly.m);
    });
  });
  // near legs, held straight
  for (const [x0, x1] of [[28, 24.5], [42.5, 45.5]] as [number, number][]) {
    arm(k, c, x0, 51.5, x1, 56.6, 2.1, 1.7);
    paw(k, x1 - 0.8, 57.7, 2.8, 1.4, c);
  }
  // the knob behind its head that will pass for one some day
  p.part(c, () => p.ball(27.5, 40.5, 3, 2.8, c));
  thorn(k, rust, [18.5, 36.5, 112, 5, 1.6]);
  thorn(k, rust, [23, 35.8, 82, 5.5, 1.7]);
  arm(k, c, 28, 45.5, 22.5, 41.5, 4.6, 4.2, 'outer');
  p.part(c, () => {
    p.ball(20.5, 40.5, 6.8, 6, c);
    p.limb(18, 41.5, 14, 40.6, 3.8, 3.2, c.m);
    p.bevel(c);
    if (!k.back) p.masked(() => p.oval(18, 45.5, 6, 2.2, belly.m));
  });
  if (!k.back && !k.small) p.part(null, () => p.line(11.5, 42, 15.5, 43, c.o));
  eyeAt(k, 20.6, 39.8, 'big', 0.95);
  // dew
  drop(k, 36.9, 31.6);
  drop(k, 23.8, 29.8, 1.2);
  drop(k, 46.8, 38.4, 1.2);
  if (!k.back) drop(k, 11, 37.2, 1.5);
  twinkle(k, 30, 31.5, WHITEC, 1.6);
  twinkle(k, 7.5, 32.5, WHITEC, 1.4);
};

/**
 * Dunespine: sunk in the dune at noon with its real head tucked down to the sand, and the false one on its neck held
 * up where a beak will find it
 */
const dunespine: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const light = pale(c);
  const rust = k.c3;
  shadow(k, 29);
  shape(k, SAND, [[2, 59.6], [8, 54.5], [20, 51], [44, 50], [56, 53.5], [62, 59.6]]);
  // the end of its tail sticks out of the sand
  thorn(k, rust, [58.2, 50, 5, 4, 1.5]);
  thorn(k, rust, [58.6, 45.5, 25, 3.6, 1.4]);
  bend(k, c, 49, 54, 59.5, 55, 57.5, 41.5, 3, 1);
  // the thorns of its back
  for (const q of [[27.5, 36, 112, 8.5, 2.6], [32.5, 33.5, 99, 10.5, 2.8], [38, 32.5, 87, 11, 2.8], [43.5, 34, 74, 10, 2.8], [48.5, 37.5, 58, 8, 2.6]] as Q[]) thorn(k, rust, q);
  p.part(c, () => {
    p.ball(37, 44, 15, 12, c);
    p.masked(() => {
      for (const [x, y, rx, ry] of [[31, 39, 3.4, 2.4], [40, 37.5, 3.8, 2.4], [47, 43, 2.8, 3], [37, 45, 3, 2]] as [number, number, number, number][]) p.oval(x, y, rx, ry, rust.m);
    });
  });
  for (const q of [[30, 44, 100, 5, 2.1], [36.5, 41.5, 90, 5.5, 2.2], [43, 43.5, 78, 5, 2.1], [48, 47.5, 62, 4.5, 2]] as Q[]) thorn(k, rust, q);
  // the false head: horns, a blind spot for an eye, and nothing in it
  thorn(k, rust, [19.5, 25.5, 122, 7, 1.9]);
  thorn(k, rust, [24, 24.5, 84, 7.5, 2]);
  arm(k, c, 29, 39, 23.5, 31, 5.4, 4.6, 'outer');
  p.part(light, () => {
    p.ball(22, 29, 6.2, 5.4, light);
    p.limb(20, 30, 16.5, 30.5, 3.6, 3, light.m);
    p.masked(() => {
      p.oval(21, 28.4, 1.7, 1.9, rust.d);
      if (!k.small) p.line(14.5, 32, 18.5, 32.4, rust.d);
    });
  });
  // the real one, low
  thorn(k, rust, [15, 42.5, 112, 4.6, 1.6]);
  thorn(k, rust, [19.5, 42, 78, 5, 1.7]);
  arm(k, c, 26, 44, 19, 46, 5.4, 5, 'outer');
  p.part(c, () => {
    p.ball(17, 46.5, 6.8, 5.8, c);
    p.limb(14.5, 47.5, 9.5, 48.5, 3.8, 3, c.m);
    p.bevel(c);
  });
  if (!k.back && !k.small) p.part(null, () => p.dot(7.8, 47.4, BLACK));
  eyeAt(k, 16.6, 45.4, 'tired', 0.72);
  // the sand it lies in
  shape(k, SAND, [[2, 59.6], [5.5, 55], [11, 52], [20, 51], [27, 52.4], [36, 51.4], [46, 51.6], [55, 54.4], [62, 59.6]], () => {
    if (k.small) return;
    for (const [x, y] of [[9, 56], [16, 54.4], [24, 56.4], [31, 54.4], [39, 56.6], [46, 54.6], [53, 57.4]] as [number, number][]) p.dot(x, y, SAND.d);
    p.line(6, 58.4, 14, 58.4, SAND.l);
    p.line(44, 58.6, 56, 58.6, SAND.l);
  });
  claws(k, 25, 52.4, -1, -0.5, 1.4, 2.8);
};

/**
 * Sunthorn: pushed up on straight forelegs with its head to the sun at noon, and every thorn burning the colour of it.
 * It has no shadow: the ground under it is lit instead.
 */
const sunthorn: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const gold = k.c2;
  const fire = k.c3;
  const sun: Ramp = { o: fire.o, d: fire.m, m: gold.m, l: gold.l };
  const white = mix(gold.l, WHITEC, 0.6);
  const blaze = (q: Q): void => thorn(k, sun, q, white);
  p.part(null, () => p.oval(33, 59.4, 27, 2.4, rgb(255, 236, 160, 170)));
  // the tail lies along the ground and lifts at the end
  const tail: [number, number, number, number, number, number] = [46, 50, 63, 62, 60, 42];
  for (const [t, len] of [[0.34, 5.5], [0.55, 5.5], [0.74, 5], [0.9, 4]] as [number, number][]) {
    const [x, y] = along(...tail, t);
    blaze([x, y, 95 - t * 75, len + 2, 2]);
  }
  bend(k, c, 46, 50, 63, 62, 60, 42, 4.6, 1.4);
  arm(k, far, 43, 50, 39.5, 56.4, 2.8, 2.2);
  paw(k, 38.5, 57.6, 3.4, 1.7, far);
  arm(k, far, 27.5, 43, 29.5, 56.4, 2.6, 2);
  paw(k, 28.5, 57.6, 3.4, 1.7, far);
  // the thorns of its back
  for (const q of [[33, 31.5, 86, 14, 3], [37, 34, 73, 15, 3.1], [42, 37.5, 60, 13, 3], [46.5, 41.5, 47, 10.5, 2.8]] as Q[]) blaze(q);
  p.part(c, () => {
    p.limb(25, 36.5, 44, 47.5, 8.6, 7.2, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      for (const [x, y, rx, ry] of [[31, 35, 3.4, 2.2], [39, 40.5, 3.6, 2.4], [45.5, 46, 2.6, 2.4], [34, 44, 2.4, 1.6]] as [number, number, number, number][]) p.oval(x, y, rx, ry, c.d);
      if (!k.back) {
        p.oval(25, 45, 7.5, 5, gold.m);
        p.oval(36, 53.5, 9, 2.6, gold.m);
      }
    });
  });
  for (const q of [[31.5, 39.5, 96, 4.6, 1.7], [37.5, 42.5, 84, 4.6, 1.7], [43, 46, 72, 4, 1.6]] as Q[]) blaze(q);
  p.part(c, () => p.ball(45, 49.5, 5.2, 4.6, c), 'outer');
  arm(k, c, 47, 51.5, 50.5, 56.4, 2.8, 2.3);
  paw(k, 49.5, 57.6, 4, 1.8, c, true);
  blaze([23.5, 47, 0, 5, 1.6]);
  arm(k, c, 22.5, 42, 19.5, 56.4, 3.2, 2.3);
  paw(k, 18, 57.6, 4, 1.8, c, true);
  // the false head on the neck, and the real one above it
  arm(k, c, 24, 34.5, 18.5, 24, 5.6, 4.8, 'outer');
  blaze([25.5, 24.5, 108, 6.5, 1.8]);
  blaze([29.5, 25, 66, 7, 1.9]);
  p.part(c, () => {
    p.ball(27, 28, 4.8, 4.4, pale(c));
    if (!k.small) p.masked(() => p.oval(26, 27.6, 1.3, 1.5, fire.d));
  });
  blaze([15.5, 16.5, 108, 10.5, 2.3]);
  blaze([19.5, 16.5, 80, 11.5, 2.5]);
  blaze([20.5, 23, 15, 5.5, 1.7]);
  p.part(c, () => {
    p.ball(16.5, 20.5, 6.4, 5.6, c);
    p.limb(14.5, 21.5, 9.5, 21.5, 3.8, 3, c.m);
    p.bevel(c);
    if (!k.back) p.masked(() => p.oval(14.5, 25.4, 6, 2, gold.m));
  });
  if (!k.back && !k.small) p.part(null, () => {
    p.line(7.5, 23.2, 13, 24, c.o);
    p.dot(7.6, 20.6, BLACK);
  });
  eyeAt(k, 15.8, 19.4, 'fierce', 0.75);
  motes(k, white, [[10, 8], [26, 12], [45, 19], [53, 28], [56, 36], [36, 13]]);
  motes(k, gold.m, [[24, 7], [49, 23], [41, 14]]);
};

// ------------------------------------------------------------------ echidna x frost

const SNOW: Ramp = { o: hex('#7c98b8'), d: hex('#c0d4ea'), m: hex('#eef4fb'), l: WHITEC };
const WARM = ramp('#f06450');

/** Rimeburr: just awake under a night's frost it has not shaken off, nose up at the first snowflake of the day */
const rimeburr: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const frost = k.c2;
  const ice = k.c3;
  const skin = ramp('#8c6c78');
  // every spine is rimed white, with the blue of ice in its shadow
  const sp: Ramp = { o: mix(c.o, ice.o, 0.6), d: ice.m, m: frost.m, l: WHITEC };
  const tip = WHITEC;
  shadow(k, 18);
  for (let i = 0; i <= 12; i++) {
    const a = i * 15;
    thorn(k, sp, [32 + Math.cos(a * RAD) * 14.4, 44.5 - Math.sin(a * RAD) * 11.4, a, i % 2 ? 6 : 8, 2.3], tip);
  }
  for (const s of [-1, 1]) paw(k, 32 + s * 10.5, 57.3, 4.2, 2, far, !k.back);
  p.part(c, () => {
    p.ball(32, 44.5, 16, 12.6, c);
    p.masked(() => {
      // the frost lies on top of it, and has run down in points
      p.oval(32, 33.5, 13.5, 4, frost.l);
      for (const [x, d] of [[21, 4.5], [26, 7], [31.5, 5], [37, 7.5], [43, 4.5]] as [number, number][]) p.poly([[x - 2.6, 35], [x + 2.6, 35], [x, 35 + d]], frost.l);
    });
  });
  const on: Q[] = k.back
    ? [[21.5, 40, 104, 5.5, 2.2], [28.5, 38, 95, 6, 2.3], [35.5, 38, 85, 6, 2.3], [42.5, 40, 76, 5.5, 2.2], [18, 47, 112, 5, 2.1], [25, 46.5, 98, 5.5, 2.2], [32, 46, 90, 5.5, 2.2], [39, 46.5, 82, 5.5, 2.2], [46, 47, 68, 5, 2.1], [28.5, 53, 94, 4.5, 2], [35.5, 53, 86, 4.5, 2]]
    : [[21.5, 39, 104, 5.5, 2.2], [29, 36.5, 95, 6, 2.3], [36.5, 36.5, 85, 6, 2.3], [43, 39.5, 76, 5.5, 2.2], [42, 47, 74, 5, 2.1], [46.5, 49.5, 62, 4.5, 2], [19, 48.5, 116, 4.5, 2]];
  for (const q of on) thorn(k, sp, q, tip);
  if (!k.back) {
    p.part(c, () => p.ball(28, 48.5, 7.8, 6.6, c));
    face(k, 28, 46.6, 4.3, 0.72, -99);
    // the long bare snout, with the first flake of the day on the end of it
    p.part(skin, () => {
      p.limb(27.5, 52, 14.5, 54, 1.6, 1, skin.m);
      p.masked(() => p.dot(14.4, 54, BLACK));
    });
  }
  twinkle(k, 12.5, 50.5, WHITEC, 2.2);
  motes(k, WHITEC, [[6, 44], [54, 30], [57, 43], [48, 22], [16, 24], [9, 34]]);
};

/** an icicle of a spine: clear, with the light caught along one side */
function icicle(k: K, r: Ramp, q: Q): void {
  const p = k.p;
  const w = q[4] ?? 3;
  const [tx, ty] = tipOf(q);
  const nx = Math.sin(q[2] * RAD) * w;
  const ny = Math.cos(q[2] * RAD) * w;
  p.part(r, () => {
    p.poly([[q[0] + nx, q[1] + ny], [q[0] - nx, q[1] - ny], [tx, ty]], r.m);
    p.bevel(r);
    if (!k.small) p.masked(() => {
      const [ax, ay] = tipOf(q, 0.12);
      const [bx, by] = tipOf(q, 0.8);
      p.line(ax - nx * 0.2, ay - ny * 0.2, bx, by, r.l);
    });
  });
}

/**
 * Hoarspine: nose down a hole it has melted in the snow, digging for ants, with a back of icicles the length of an
 * arm standing over it
 */
const hoarspine: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const blue = k.c3;
  const ice: Ramp = { o: mix(blue.o, blue.d, 0.25), d: blue.m, m: mix(blue.l, WHITEC, 0.35), l: WHITEC };
  const farIce: Ramp = { o: ice.o, d: blue.d, m: blue.m, l: blue.l };
  shadow(k, 27);
  arm(k, far, 49, 49, 52, 56.4, 3.4, 2.8);
  paw(k, 52.5, 57.5, 4, 1.9, far);
  arm(k, far, 28, 51, 23.5, 56.4, 3, 2.6);
  paw(k, 22, 57.5, 3.6, 1.8, far);
  for (const q of [[26, 39.5, 122, 12, 2.6], [32, 36.5, 105, 18, 3], [39, 34, 87, 22, 3.2], [46, 32.5, 69, 21, 3.2], [52, 35, 50, 15, 3]] as Q[]) icicle(k, farIce, q);
  p.part(c, () => p.ball(56, 46.5, 3.4, 3, c));
  p.part(c, () => {
    p.limb(25.5, 46.5, 45, 41.5, 9.5, 11.5, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      // snow has settled along its back
      for (const [x, y, rx, ry] of [[27, 38.5, 5, 1.8], [36, 34, 6, 2], [46, 31.5, 6, 2]] as [number, number, number, number][]) p.oval(x, y, rx, ry, SNOW.m);
    });
  });
  p.part(c, () => p.ball(47.5, 48, 6.2, 6.2, c), 'outer');
  arm(k, c, 48, 51.5, 46.5, 56.4, 3.3, 2.8);
  paw(k, 45.5, 57.5, 4.4, 1.9, c, true);
  // head down, the long snout in the hole
  arm(k, c, 24.5, 45.5, 18.5, 46.5, 6.2, 5.4, 'outer');
  p.part(far, () => {
    p.limb(14, 48, 6.8, 53.4, 2.5, 1.6, far.m);
    p.bevel(far);
  });
  p.part(c, () => p.ball(16.5, 46.5, 6.2, 5.6, c));
  if (!k.back) p.part(WARM, () => p.ball(5.6, 54.2, 1.8, 1.7, WARM));
  eyeAt(k, 16.6, 45.4, 'tired', 0.68);
  // the forefoot that digs
  arm(k, c, 25.5, 50.5, 18.5, 55, 3.4, 3);
  paw(k, 16.5, 56.6, 3.6, 2.1, c);
  claws(k, 13.6, 57, -1, 0.3, 1.5, 4);
  for (const q of [[23, 43, 136, 9, 2.4], [29, 41, 115, 14, 2.8], [35.5, 38.5, 97, 21, 3.3], [42.5, 37, 78, 25, 3.4], [49.5, 37.5, 59, 21, 3.3], [53.5, 41, 41, 12.5, 3], [55.5, 45.5, 20, 7.5, 2.6]] as Q[]) icicle(k, ice, q);
  // what it has dug out, and the breath of a warm nose
  fluff(k, SNOW, [[9.5, 57.2, 3.4], [4.4, 57.8, 2.2]]);
  if (!k.small && !k.back) p.part(null, () => {
    p.line(3, 50, 4, 48, WHITEC);
    p.line(4, 46.5, 2.6, 44.5, WHITEC);
    p.line(3, 42.5, 4.4, 40.5, WHITEC);
  });
  motes(k, WHITEC, [[10, 49], [8, 44], [20, 36], [14, 52], [60, 28]]);
  twinkle(k, 48.5, 14.5, WHITEC, 2);
  twinkle(k, 33, 20, WHITEC, 1.5);
};

// ------------------------------------------------------------------ stag x bramble

const CANE = ramp('#7c5038');
const PETAL: Ramp = { o: hex('#a84c70'), d: hex('#f0a8c0'), m: hex('#fce0e8'), l: WHITEC };
const HOOF = ramp('#40343c');

/** a bramble leaf standing at (x, y) and pointing along deg */
function leaf(k: K, r: Ramp, x: number, y: number, deg: number, len = 4.6, w = 1.9): void {
  const p = k.p;
  const [tx, ty] = tipOf([x, y, deg, len]);
  const [mx, my] = tipOf([x, y, deg, len * 0.45]);
  const nx = Math.sin(deg * RAD) * w;
  const ny = Math.cos(deg * RAD) * w;
  p.part(r, () => {
    p.poly([[x, y], [mx + nx, my + ny], [tx, ty], [mx - nx, my - ny]], r.m);
    p.bevel(r);
  });
}

/** a bramble flower: five pale petals round a yellow middle */
function blossom(k: K, x: number, y: number, r = 1.7): void {
  const p = k.p;
  p.part(PETAL, () => {
    for (let i = 0; i < 5; i++) p.oval(x + Math.cos((90 + i * 72) * RAD) * r, y - Math.sin((90 + i * 72) * RAD) * r, 1.3, 1.3, i > 1 && i < 4 ? PETAL.d : PETAL.m);
    p.oval(x, y, 1, 1, hex('#f8d030'));
  });
}

/** a cane of bramble through a control point, with a thorn every so often on alternate sides */
function cane(k: K, r: Ramp, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, r0: number, r1: number, n: number): void {
  const p = k.p;
  p.part(r, () => {
    p.curve(x0, y0, cx, cy, x1, y1, r0, r1, r.m);
    if (k.small) return;
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1);
      const [x, y] = along(x0, y0, cx, cy, x1, y1, t);
      const [bx, by] = along(x0, y0, cx, cy, x1, y1, t + 0.04);
      const d = Math.hypot(bx - x, by - y) || 1;
      const s = i % 2 ? 1 : -1;
      const nx = (-(by - y) / d) * s;
      const ny = ((bx - x) / d) * s;
      p.poly([[x - (bx - x) / d, y - (by - y) / d], [x + (bx - x) / d, y + (by - y) / d], [x + nx * 2.8 + (bx - x) / d, y + ny * 2.8 + (by - y) / d]], r.m);
    }
  });
}

/**
 * Briarhart: stands at the edge of the thicket with one foreleg lifted and its head turned to the sound, under antlers
 * of living bramble that arch over, hang down and are in flower
 */
const briarhart: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const cream = k.c2;
  const green = k.c3;
  const farCane = darker(CANE);
  const farGreen = darker(green);
  shadow(k, 20);
  const hoof = (x: number, y: number): void => p.part(HOOF, () => p.poly([[x - 1.5, y - 1.6], [x + 1.5, y - 1.6], [x + 2, y + 0.6], [x - 2.2, y + 0.6]], HOOF.m));
  const leg = (r: Ramp, pts: [number, number][], r0: number): void => {
    p.part(r, () => {
      p.limb(pts[0]![0], pts[0]![1], pts[1]![0], pts[1]![1], r0, 1.7, r.m);
      p.limb(pts[1]![0], pts[1]![1], pts[2]![0], pts[2]![1], 1.6, 1.3, r.m);
      p.bevel(r);
    });
    hoof(pts[2]![0] - 0.3, pts[2]![1] + 1.2);
  };
  // far legs: the fore one lifted
  leg(far, [[43.5, 44], [45.5, 50.5], [43.5, 56.8]], 2.8);
  leg(far, [[28, 44], [22.5, 47.5], [24, 52.5]], 2.6);
  shape(k, cream, [[50.5, 37.5], [55.5, 31], [55, 39.5]]);
  p.part(c, () => {
    p.limb(26, 38, 45.5, 39.5, 8, 7.4, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      if (!k.back) p.oval(35, 47, 11, 2.4, cream.m);
      if (!k.small) for (const [x, y] of [[33, 35], [37, 37.5], [41, 35.5], [44.5, 38.5], [30, 38.5]] as [number, number][]) p.dot(x, y, cream.m);
    });
  });
  // thorns have come up along its back
  for (const q of [[29.5, 31, 100, 4.4, 1.5], [35, 31.5, 92, 4.8, 1.5], [40.5, 32.2, 84, 4.4, 1.5], [45.5, 33.5, 74, 3.8, 1.4]] as Q[]) thorn(k, CANE, q);
  p.part(c, () => p.ball(46.5, 41.5, 6, 6.4, c), 'outer');
  leg(c, [[48, 46], [51, 51.5], [48.5, 56.8]], 2.9);
  leg(c, [[26.5, 44.5], [26, 51], [26.5, 56.8]], 2.7);
  // neck and ruff
  arm(k, c, 26, 35.5, 20.5, 23, 6, 4.2, 'outer');
  if (!k.back) fluff(k, cream, [[23, 38.5, 3.2], [21.5, 34.5, 2.6], [24.5, 42, 2.4]], 'outer');
  // the far antler
  cane(k, farCane, 22.5, 16, 25, 5.5, 34, 8.5, 1.3, 1, 3);
  cane(k, farCane, 34, 8.5, 40, 10, 41.5, 16, 1, 0.7, 2);
  cane(k, farCane, 21, 15.5, 18.5, 8, 12, 10.5, 1.2, 0.8, 2);
  leaf(k, farGreen, 34, 8.5, 60, 4.2);
  leaf(k, farGreen, 41.5, 16, 280, 4.2);
  leaf(k, farGreen, 12, 10.5, 200, 4);
  shape(k, far, [[20.5, 17.5], [25, 12.5], [23.5, 19.5]]);
  p.part(c, () => {
    p.ball(18.5, 19.5, 5.2, 4.8, c);
    p.limb(16.5, 20.5, 9.8, 23.5, 3.4, 2.3, c.m);
    p.bevel(c);
    if (!k.back) p.masked(() => p.oval(11.5, 25.6, 4.6, 1.8, cream.m));
  });
  if (!k.back) p.part(null, () => p.oval(8.2, 22.8, 1.5, 1.3, BLACK));
  shape(k, c, [[21.5, 18.5], [28, 15.5], [24, 21.5]], () => p.poly([[23, 18.8], [26.5, 16.8], [24.2, 20.4]], cream.d));
  eyeAt(k, 17.6, 18.6, 'fierce', 0.72);
  // the near antler: one cane over its brow, one arching back over its shoulders and hanging down behind
  cane(k, CANE, 20.5, 15.5, 21.5, 0.5, 37, 4, 1.5, 1.1, 4);
  cane(k, CANE, 37, 4, 49.5, 6.5, 50.5, 18.5, 1.1, 0.7, 3);
  cane(k, CANE, 19.5, 14.5, 15.5, 3.5, 8, 6.5, 1.4, 0.9, 3);
  cane(k, CANE, 8, 6.5, 4.5, 8, 4, 13, 0.9, 0.6, 1);
  cane(k, CANE, 27.5, 4.6, 30, 3, 31.5, 1.5, 1, 0.7, 0);
  cane(k, CANE, 45.5, 7.5, 50, 5, 56, 7.5, 0.9, 0.6, 1);
  for (const [x, y, a] of [[24, 6, 150], [31.5, 2.5, 20], [37, 4, 95], [42, 5.5, 60], [47.5, 9.5, 190], [50.5, 14, 345], [13.5, 5.5, 100], [8, 6.5, 160], [18, 9, 20], [56, 7.5, 330]] as [number, number, number][]) leaf(k, green, x, y, a);
  blossom(k, 50.5, 20);
  blossom(k, 4.2, 14.4);
  blossom(k, 40, 3.2, 1.5);
  blossom(k, 58.5, 10.5, 1.5);
  blossom(k, 20.5, 5, 1.5);
};

// ------------------------------------------------------------------ crown-of-thorns x coral

/**
 * Crownstar: walking the reef on its lower arms with the rest raised, every arm edged with spines, and the ends of
 * the raised ones forked like the coral it eats
 */
const crownstar: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const pink = k.c2;
  const gold = k.c3;
  const X = 32;
  const Y = 32.5;
  shadow(k, 25);
  // [tip x, tip y, bend x, bend y, forked]
  const arms: [number, number, number, number, number][] = [
    [33, 5.5, 28, 19, 1], [46.5, 8.5, 42.5, 21.5, 1], [18.5, 9, 23, 21, 1], [57.5, 18, 49.5, 28.5, 1], [6.5, 19.5, 15, 28.5, 1],
    [59.5, 35.5, 50.5, 42, 0], [4.5, 36.5, 12.5, 42.5, 0],
    [55.5, 57.4, 50, 44, 0], [8.5, 57.4, 14.5, 44, 0], [41.5, 57.6, 40, 47, 0], [22.5, 57.6, 24, 47, 0],
  ];
  const spine: Ramp = { o: gold.o, d: mix(gold.m, c.m, 0.5), m: gold.m, l: gold.l };
  for (const [x1, y1, bx, by, fork] of arms) {
    const at = (t: number): [number, number] => along(X, Y, bx, by, x1, y1, t);
    // the spines down both edges
    const qs: Q[] = [];
    for (const t of k.small ? [0.55, 0.85] : [0.46, 0.62, 0.78, 0.92]) {
      const [x, y] = at(t);
      const [fx, fy] = at(t + 0.03);
      const deg = Math.atan2(-(fy - y), fx - x) / RAD;
      for (const s of [-1, 1]) qs.push([x, y, deg + s * 68, 6.6 - t * 2.6, 1]);
    }
    quills(k, spine, qs, [[1, gold.l], [0.72, gold.m], [0.5, c.d]]);
    if (fork) {
      const [x, y] = at(0.84);
      const deg = Math.atan2(-(y1 - y), x1 - x) / RAD;
      quills(k, pink, [[x, y, deg + 40, 5.5, 1.4], [x, y, deg - 40, 5.5, 1.4]], [[1, WHITEC], [0.72, pink.l], [0.3, pink.m]]);
    }
    p.part(c, () => {
      p.curve(X, Y, bx, by, x1, y1, 4.6, fork ? 1.5 : 1.8, c.m);
      p.bevel(c);
      p.masked(() => {
        if (fork) {
          const [x, y] = at(0.93);
          p.oval(x, y, 2, 2, pink.m);
          p.oval(x1, y1, 1.6, 1.6, pink.l);
        }
        if (k.small) return;
        for (const t of [0.44, 0.58, 0.72, 0.86]) {
          const [x, y] = at(t);
          p.dot(x, y, gold.m);
          p.dot(x + 1, y + 1, c.o);
        }
      });
    });
  }
  p.part(c, () => {
    p.ball(X, Y, 10.4, 9.8, c);
    if (!k.small) p.masked(() => {
      // the ring of polyps round its middle
      for (let i = 0; i < 12; i++) p.dot(X + Math.cos(i * 30 * RAD) * 7.4, Y + 0.5 - Math.sin(i * 30 * RAD) * 6.8, pink.m);
    });
  });
  for (const q of [[25.5, 27.5, 118, 4.4, 1.6], [32, 25, 90, 5, 1.7], [38.5, 27.5, 62, 4.4, 1.6], [23.5, 34, 165, 3.8, 1.5], [40.5, 34, 15, 3.8, 1.5], [27.5, 39.5, 235, 3.4, 1.4], [36.5, 39.5, 305, 3.4, 1.4]] as Q[]) thorn(k, spine, q);
  face(k, X, Y + 1, 3.5, 0.82, -99);
  motes(k, pink.l, [[5, 6], [59, 5], [62, 26], [2, 28]]);
};

export const N_SPIKER: Record<string, Plan> = {
  bristlepup, sparkquill, thunderquill, barblet, dunespine, sunthorn, rimeburr, hoarspine, briarhart, crownstar,
};
