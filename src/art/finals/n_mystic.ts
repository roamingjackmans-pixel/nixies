// Bodies of the 1.1.0 Mystic families: starlight, aurora, moonlight, time and dream.
import { BLACK, WHITEC, hex, mix, ramp, type Col, type Ramp } from '../raster';
import { face, paw, shadow, type K } from '../nixieparts';
import { arm, bend, darker, eyeAt, fluff, pale, shape, twinkle, type Plan } from './kit';
import { motes, webfoot } from './nkit';

/** light with no edge to it: every other pixel of an oval (never on the icon) */
function haze(k: K, x: number, y: number, rx: number, ry: number, c: Col): void {
  if (k.small) return;
  k.p.part(null, () => {
    for (let yy = Math.ceil(y - ry); yy <= y + ry; yy++)
      for (let xx = Math.ceil(x - rx); xx <= x + rx; xx++) {
        const dx = (xx - x) / rx;
        const dy = (yy - y) / ry;
        if (dx * dx + dy * dy <= 1 && (xx + yy) % 2 === 0) k.p.dot(xx, yy, c);
      }
  });
}

/** Glimkit: curled up for the night with its tail round its feet, looking up at the one star that is out */
const glimkit: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const st = k.c3;
  shadow(k, 15);
  twinkle(k, 52, 22, st.l, 2.6);
  haze(k, 24.5, 54, 6.5, 5, st.m);
  // the body is one curl
  p.part(c, () => p.ball(36, 50, 12.4, 7.8, c));
  // ears too big for it, dark at the tips
  shape(k, c, [[20.5, 37], [15.5, 20.5], [28.5, 30.5]], () => {
    if (!k.back) p.poly([[21.6, 33.5], [18.6, 25.5], [25.6, 31]], w.d);
    p.poly([[14, 19], [19.5, 19], [20, 26], [16, 26]], c.d);
  });
  shape(k, c, [[32, 30], [44, 20.5], [40.5, 37]], () => {
    if (!k.back) p.poly([[34.6, 30.8], [40.6, 25.5], [39.4, 33.5]], w.d);
    p.poly([[40, 19], [46, 19], [44, 26], [39.6, 25.4]], c.d);
  });
  p.part(c, () => {
    p.ball(30, 39.5, 9.6, 8, c);
    // cheek fur and a narrow chin
    p.poly([[21.5, 40], [15.5, 45.5], [23, 47]], c.m);
    p.poly([[38.5, 40], [44.5, 45.5], [37, 47]], c.m);
    p.poly([[25, 45.5], [35, 45.5], [30, 50.5]], c.m);
    if (!k.back) p.masked(() => p.poly([[24, 45.4], [30, 43.2], [36, 45.4], [39.5, 47.6], [30, 51.5], [20.5, 47.6]], w.l));
  });
  face(k, 30, 39.6, 4.9, 0.76, 47);
  if (!k.back) p.part(null, () => p.oval(30, 45.4, 1.1, 0.8, BLACK));
  // the tail comes round in front, and its tip is the first light of the evening
  p.part(c, () => {
    p.curve(48.5, 47.5, 50, 60, 33, 55.2, 3, 4.6, c.m);
    p.ball(28.5, 54.6, 4.4, 4, c);
    p.bevel(c, 2);
    p.masked(() => {
      p.poly([[33.5, 49], [31, 52], [33, 54], [30.6, 56.5], [33, 60], [22, 60], [22, 49]], st.m);
      p.oval(27, 54.2, 3.2, 2.8, st.l);
      p.oval(26.4, 53.6, 1.4, 1.2, WHITEC);
    });
  });
  twinkle(k, 22.5, 49.5, WHITEC, 1.5);
};

/** Astrafox: at the top of a pounce, coming down forepaws first, with its constellation lit along its side */
const astrafox: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const st = k.c3;
  shadow(k, 15);
  // the tail streams out behind and above it
  p.part(c, () => {
    p.curve(45, 27, 50, 28, 54.5, 23, 3, 5.4, c.m);
    p.curve(54.5, 23, 58.5, 18.5, 61, 9.5, 5.4, 1.2, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      p.poly([[52, 15.5], [56, 17.5], [58, 15], [60.5, 17.5], [64, 14], [64, 5], [55, 5]], w.m);
      p.poly([[57.5, 11], [60.5, 13], [63, 11], [63, 6], [59, 6]], w.l);
    });
  });
  motes(k, st.l, [[57, 5.5], [52.5, 12], [51, 19], [62.5, 21]]);
  // far legs
  arm(k, far, 44, 29, 54, 35, 2.6, 1.8);
  arm(k, far, 27, 42, 21.5, 53, 2.4, 1.8);
  paw(k, 20.5, 55, 2.6, 1.8, far);
  // the body, hips high
  p.part(c, () => {
    p.limb(42, 28.5, 28, 38.5, 6.4, 6.8, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      if (!k.back) p.oval(30, 45, 7, 2.6, w.m);
      const pts: [number, number][] = [[45, 26.5], [40.5, 30], [36, 29.5], [32.5, 35], [27.5, 36.5], [33, 40]];
      if (!k.small) for (let i = 1; i < 5; i++) p.line(pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], w.m);
      if (!k.small) p.line(32.5, 35, 33, 40, w.m);
      for (const [x, y] of pts) p.oval(x, y, 1, 1, st.l);
      if (!k.small) for (const [x, y] of pts) p.dot(x, y, WHITEC);
    });
  });
  // near hind leg, kicked out behind
  arm(k, c, 46, 31, 51, 38, 3.4, 2.2);
  arm(k, c, 51, 38, 57.5, 39, 2, 1.6);
  // near foreleg, reaching for the ground
  arm(k, c, 25.5, 42, 15, 53.5, 2.8, 2);
  paw(k, 13.6, 55.4, 2.9, 1.9, c);
  // ears laid back, head, the muzzle aimed where it will land
  shape(k, far, [[21, 30], [27, 21.5], [26, 32]]);
  shape(k, c, [[23.5, 32], [32, 24], [28.5, 35.5]], () => {
    if (!k.back) p.poly([[25.6, 31.6], [30.4, 26.6], [28, 33.6]], w.d);
  });
  p.part(c, () => {
    p.ball(20, 36.5, 6.6, 6.2, c);
    p.poly([[15, 33], [7, 42.5], [8.6, 44.6], [11.5, 44.4], [20, 43]], c.m);
    if (!k.back) p.masked(() => {
      p.poly([[13, 39.5], [8, 43.5], [11.5, 44.6], [20, 43.2], [23, 40.5]], w.l);
    });
  });
  if (!k.back) p.part(null, () => p.oval(7.6, 43.2, 1.2, 1.1, BLACK));
  eyeAt(k, 17.6, 35.8, k.a.eyes ?? 'big', 0.74);
};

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

/** Glowray: flat on the sand of the shallows, lit along both rims, one wingtip lifted to feel which way the tide runs */
const glowray: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const g = k.c3;
  shadow(k, 22);
  // its light on the sand
  haze(k, 32, 50, 30, 10, g.m);
  // the tail lies curled on the sand behind it
  p.part(c, () => {
    p.curve(34, 39, 39, 29.5, 50, 32, 2, 1.1, c.m);
    p.curve(50, 32, 57, 34, 55.5, 39.5, 1.1, 0.6, c.m);
  });
  // the two small fins either side of the tail
  shape(k, darker(c), [[26, 39], [22.5, 34.5], [30, 37]]);
  shape(k, darker(c), [[38, 39], [42.5, 35], [35, 37]]);
  p.part(c, () => {
    p.poly([[32, 36.5], [41, 38], [50, 42.5], [60, 49.5], [51, 53.8], [41, 57.4], [32, 58.2], [23, 57.4], [13, 53.8], [8, 50.5], [2.5, 41.5], [8.5, 43.6], [14, 42.5], [23, 38]], c.m);
    p.bevel(c, 2);
    p.ball(32, 46.5, 11.5, 7.6, c);
    p.masked(() => {
      // the underside of the lifted tip
      p.poly([[2.5, 41.5], [8.5, 43.6], [10.5, 48.5], [8, 50.5]], w.m);
      for (const [x, y] of [[13.5, 49], [18.5, 52.4], [25, 55], [51.5, 49], [45.5, 52.4], [39, 55], [20, 43.4], [44, 43.4], [32, 39.4]] as [number, number][]) {
        p.oval(x, y, 1.5, 1.2, g.l);
        if (!k.small) p.dot(x, y, WHITEC);
      }
    });
  });
  // eyes on top of its head, as a ray's are
  p.part(c, () => {
    p.ball(26.6, 48, 3.5, 3.3, c);
    p.ball(37.4, 48, 3.5, 3.3, c);
  }, 'outer');
  face(k, 32, 48.2, 5.4, 0.64, -99);
};

/** Auroray: climbing out of the bay into the night air on the upstroke, and the light it trails unrolls behind it */
const auroray: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const g = k.c3;
  shadow(k, 16);
  // the ribbon: it leaves the tail, turns, and wavers away under it
  p.part(g.d, () => {
    p.curve(46, 34.5, 58, 29, 60, 40, 1.2, 2.8, g.m);
    p.curve(60, 40, 61.5, 50.5, 45, 47, 2.8, 3.2, g.m);
    p.curve(45, 47, 33, 44.5, 24, 52, 3.2, 1, g.m);
    p.bevel(g, 1);
  });
  if (!k.small) p.part(null, () => {
    // it sheds light downward as the real thing does
    for (const [x, y, n] of [[57, 51.5, 5], [52, 51.5, 7], [47, 51.5, 5], [42, 50.5, 7], [37, 50.5, 5], [32, 51.5, 4], [61.5, 46, 4]] as [number, number, number][]) for (let i = 0; i < n; i += 2) p.dot(x, y + i, i < 3 ? g.m : g.d);
  });
  // far wing, a beat behind the near one
  shape(k, far, [[16, 30], [16.5, 14], [20.5, 7], [24.5, 11.5], [29, 29]]);
  // tail
  bend(k, c, 38, 33.5, 43, 37, 47, 34.5, 1.8, 0.9);
  // the body: a flat wedge, nose up
  p.part(c, () => {
    p.poly([[8.5, 29.5], [13, 25.4], [24, 25], [34, 28.5], [41, 33.5], [34, 37.6], [22, 38], [12.5, 35]], c.m);
    p.bevel(c, 2);
    if (!k.back) p.masked(() => p.poly([[8.5, 31.5], [12.5, 35.2], [22, 38.4], [34, 38], [41, 33.8], [32, 34.6], [20, 34.6], [12, 32.4]], w.m));
  });
  // the two lobes by its mouth
  shape(k, far, [[11, 30.5], [5.5, 33], [6.5, 36.5], [12, 34]]);
  shape(k, c, [[13.5, 31.5], [8, 35], [9.5, 38.6], [15.5, 35.5]]);
  // near wing, at the top of the stroke, the tip curling over
  shape(k, c, [[17, 27.5], [25, 14], [33, 5.5], [41, 4], [42.5, 6.5], [38.5, 12], [37.5, 22], [39.5, 32.5], [28, 31]], () => {
    p.line(22, 27, 35.5, 8, c.d);
    p.line(30, 29.5, 37.5, 10, c.d);
    for (const [x, y] of [[37.5, 6.4], [32, 9.6], [27.6, 14.4], [24, 19.6], [20.6, 25]] as [number, number][]) p.oval(x, y, 1.1, 1.1, g.m);
  });
  eyeAt(k, 15.6, 28.6, k.a.eyes ?? 'big', 0.72);
};

/**
 * Borealmanta: banks across the whole sky toward you, wider than the picture can hold, and the northern lights hang
 * from the trailing edge of both wings
 */
const borealmanta: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = k.c2;
  const v = k.c3;
  const sn = Math.sin(-0.2);
  const cs = Math.cos(-0.2);
  // a point of the banked body: dx to the side, dy down, from the middle of its head
  const at = (dx: number, dy: number): [number, number] => [32 + dx * cs - dy * sn, 25 + dx * sn + dy * cs];
  shadow(k, 15);
  // the curtains of light: green where they leave the wing, violet where they give out
  for (const s of [-1, 1]) {
    p.part(g.d, () => {
      for (let i = 0; i < 9; i++) {
        const dx = 8 + i * 2.75;
        const [x, y] = at(s * dx, 3.5 - (dx - 9) * 0.87);
        const len = 22 + Math.sin(i * 1.9 + (s > 0 ? 1.2 : 0)) * 6 - i * 0.5;
        const wd = i % 3 === 1 ? 2 : 3;
        for (let yy = 0; yy < len; yy++)
          for (let xx = 0; xx < wd; xx++) {
            const t = yy / len;
            const odd = (xx + yy) % 2 === 0;
            p.dot(x - 1 + xx, y + yy, t < 0.34 ? g.l : t < 0.44 ? (odd ? g.l : g.m) : t < 0.66 ? g.m : t < 0.78 ? (odd ? g.m : v.m) : v.m);
          }
        if (!k.small) for (let j = 0; j < 5; j += 2) p.dot(x, y + len + 1 + j, v.d);
      }
    });
  }
  // wings
  for (const s of [-1, 1]) {
    const P = (dx: number, dy: number): [number, number] => at(s * dx, dy);
    shape(k, c, [P(3, -6.5), P(13, -10.5), P(23, -16), P(30.5, -17.5), P(31.5, -15), P(27.5, -9.5), P(19, -2), P(9, 5.5), P(3, 6)], () => {
      // the leading edge carries the same light
      const e = [P(6, -7), P(13.5, -9.6), P(23, -14.8), P(29.6, -16)];
      for (let i = 1; i < e.length; i++) p.line(e[i - 1]![0], e[i - 1]![1], e[i]![0], e[i]![1], g.m);
      if (k.back) p.poly([P(4, -5), P(12, -8), P(10, -2), P(4, 1)], pale(c).m);
    }, 'full', 2);
  }
  if (k.back) {
    p.part(c, () => {
      const [x, y] = at(0, -0.5);
      p.ball(x, y, 9.6, 7, c);
    });
    // the tail, a whip: only to be seen once it has gone past
    p.part(c, () => {
      const [x0, y0] = at(0, 4);
      p.curve(x0, y0, x0 + 6, y0 + 10, x0 + 1, y0 + 19, 1.5, 0.9, c.d);
      p.curve(x0 + 1, y0 + 19, x0 - 2, y0 + 24, x0 + 2, y0 + 29, 0.9, 0.5, c.d);
    });
  } else {
    // coming straight at you with its mouth open, as they feed, between the two lobes that steer the sea into it
    const lip = mix(c.l, WHITEC, 0.55);
    p.part(c, () => {
      const [x, y] = at(0, 4.6);
      p.oval(x, y, 7.4, 4.6, c.o);
      p.masked(() => {
        p.oval(x, y + 2.2, 6.4, 2.6, c.d);
        p.oval(x, y + 3.4, 5.2, 1.5, lip);
        if (k.small) return;
        for (const dx of [-3.4, 0, 3.4]) {
          const [ax, ay] = at(dx, 5.5);
          p.dot(ax, ay, g.d);
          p.dot(ax, ay + 1, g.d);
        }
      });
    });
    p.part(c, () => {
      const [x, y] = at(0, -2.2);
      p.ball(x, y, 11.2, 6, c);
      // the eyes sit out at the corners of the head
      for (const s of [-1, 1]) {
        const [ex, ey] = at(s * 10.8, -0.6);
        p.ball(ex, ey, 3.2, 3.2, c);
      }
    });
    for (const s of [-1, 1]) {
      const [ax, ay] = at(s * 8.6, 2.5);
      const [bx, by] = at(s * 11, 8);
      const [ex, ey] = at(s * 6.4, 11.5);
      bend(k, c, ax, ay, bx, by, ex, ey, 2.4, 1.5);
    }
    // half-closed, and giving off the same green
    p.part(null, () => {
      for (const s of [-1, 1]) {
        const [x, y] = at(s * 10.8, -0.4);
        p.oval(x, y, 2.8, 2.4, c.o);
        p.oval(x, y + 0.6, 2.1, 1.5, g.l);
        if (!k.small) p.dot(x - 0.8, y + 0.2, WHITEC);
      }
    });
  }
  motes(k, g.l, [[6, 30], [58, 26], [50, 48], [12, 52]]);
  motes(k, v.m, [[22, 55], [45, 53], [60, 38]]);
};

/** Lunette: sat back on its hocks with its head tipped as far as it goes, following a moon that is not there yet */
const lunette: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const m = k.c3;
  const dark = ramp('#48506c');
  shadow(k, 12);
  webfoot(k, dark, 30, 53, 27.5, 57.4, -1);
  webfoot(k, dark, 37.5, 53, 39.5, 57.4, 1);
  // a stub of a tail and the far wing, held out for balance
  shape(k, darker(c), [[41, 47], [48.5, 44], [47, 50.5], [41, 52]]);
  fluff(k, c, [[34, 47.5, 8.6], [38, 45.5, 6.4], [30, 46.5, 6], [34.5, 51, 6.4]]);
  // the mark on its breast is the moon two days old
  if (!k.back) p.part(null, () => {
    p.oval(30.5, 49.5, 5.4, 4.6, w.m, true);
    p.curve(29.5, 52.6, 26.4, 51, 27, 46.4, 1.3, 0.5, m.l);
    p.curve(29.5, 52.6, 32, 53.4, 34.4, 51.6, 1.3, 0.5, m.l);
  }, 'outer');
  // the near wing: not much of one yet
  shape(k, c, [[35, 43.5], [43.5, 47.5], [41, 52], [35.5, 50.5]], () => p.line(36.5, 48.5, 41, 50, c.d));
  // the neck, craned back
  arm(k, c, 30.5, 42, 27.5, 34.5, 4, 3.4, 'outer');
  // the bill, still short, only starting to curve
  p.part(dark, () => {
    p.curve(21.5, 28, 16.5, 21.5, 12, 21.6, 2.1, 0.6, dark.m);
    p.bevel(dark);
  });
  // down standing up on the back of its head, and the bare dark face every ibis has
  shape(k, c, [[30, 26], [35.5, 22.5], [33, 28.5]]);
  shape(k, c, [[31.5, 29.5], [37.5, 28.5], [32.5, 33]]);
  p.part(c, () => {
    p.ball(26, 30.5, 6.8, 6.4, c);
    if (!k.back) p.masked(() => {
      p.oval(21.4, 29.4, 4.6, 4.8, dark.m);
      p.oval(20.6, 28.4, 2.4, 2.2, dark.l);
    });
  });
  eyeAt(k, 23.6, 29.8, k.a.eyes ?? 'big', 0.82);
};

/** Lunibis: wading on one leg with its head bowed, so that its crescent bill hangs over the moon in the water */
const lunibis: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const n = k.c2;
  const m = k.c3;
  const leg = ramp('#48507c');
  const moon: Ramp = { o: m.o, d: m.m, m: m.l, l: WHITEC };
  shadow(k, 16);
  // the moon in the water, and the rings round the leg it stands on
  if (!k.small) p.part(null, () => {
    p.oval(13, 58.6, 5.6, 1.5, m.l);
    p.line(4, 60.6, 9, 60.6, m.m);
    p.line(13, 61, 21, 61, m.m);
    p.line(32, 59, 42, 59, n.m);
    p.line(34.5, 60.8, 39.5, 60.8, n.d);
  });
  // the leg it stands on
  p.part(leg, () => {
    p.limb(38, 40, 36.6, 49, 1.4, 1.1, leg.m);
    p.limb(36.6, 49, 37.2, 57.6, 1.1, 1, leg.m);
    p.ball(36.6, 49, 1.6, 1.5, leg);
    p.poly([[37.2, 56.4], [31, 58.6], [41, 58.6]], leg.m);
  });
  // tail plumes, dark, falling behind
  shape(k, darker(n), [[47, 28.5], [58, 33.5], [61.5, 41.5], [56.5, 38.5], [58, 45.5], [52.5, 40.5], [51.5, 46], [46.5, 38]]);
  shape(k, n, [[45, 27], [55.5, 29], [61, 35.5], [55, 34.5], [57.5, 40.5], [50.5, 37], [45, 36]]);
  // the leg it has lifted, toes hanging
  p.part(leg, () => {
    p.limb(31.5, 39, 25, 44.5, 1.5, 1.1, leg.m);
    p.limb(25, 44.5, 29, 51, 1.1, 1, leg.m);
    p.ball(25, 44.5, 1.6, 1.5, leg);
    p.poly([[29, 50], [24.6, 54.6], [28, 53.4], [29.6, 55.6], [31, 52.6]], leg.m);
  });
  // body, with the folded wing lying along it
  p.part(c, () => {
    p.ball(38, 32, 12, 8.6, c);
    p.poly([[46, 27], [53, 33], [46, 38]], c.m);
    p.masked(() => {
      p.oval(42, 33.5, 9.5, 4.6, c.d);
      p.oval(41.4, 32.4, 9.4, 4.4, c.m);
      if (!k.small) {
        p.line(36, 35.5, 49, 36.5, c.d);
        p.line(40, 33, 51, 34.4, c.d);
      }
    });
  });
  // the neck: up, over and down
  p.part(c, () => {
    p.curve(29.5, 29, 30.5, 17, 24.5, 11, 3.8, 2.6, c.m);
    p.bevel(c);
    p.masked(() => p.poly([[20, 5], [30.6, 5], [30.6, 15], [26.5, 17.5], [20, 15]], n.m));
  }, 'outer');
  // the bill is the moon, four days old
  p.part(moon, () => {
    p.curve(18.5, 11.5, 7.5, 12, 7.5, 29.5, 2.1, 0.6, moon.m);
    p.curve(18, 12.6, 9.6, 13.6, 8.6, 24, 1.2, 0.7, moon.m);
    p.bevel(moon);
  });
  p.part(n, () => p.ball(22, 11.6, 4.8, 4.5, n));
  eyeAt(k, 20.4, 11.2, k.a.eyes ?? 'sleepy', 0.72);
};

// the light kept in the chambers of the Aeonautilus, the newest century first
const ERAS: Col[] = ['#58c8d8', '#50a8e0', '#5880e0', '#7060d8', '#9858d0', '#c058b8', '#e06090', '#f07860', '#f0a048', '#f0c850', '#f8e890', '#fff4c8'].map(hex);

/**
 * Aeonautilus: drifts with its arms trailing and one lifted to feel the way, in no hurry at all; the shell is open to
 * the light from the living chamber back, and every chamber has kept the colour of its own century
 */
const aeonautilus: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const h = k.c2;
  const t = k.c3;
  const skin = pale(c);
  const CX = 40;
  const CY = 25.5;
  const F0 = (125 * Math.PI) / 180;
  const TURN = Math.PI * 2;
  // a point of the spiral, a radians back from the lip of the shell; f < 1 is nearer the middle
  const P = (a: number, f = 1): [number, number] => {
    const r = 29 * Math.exp(-0.17 * a) * f;
    return [CX + r * Math.cos(F0 - a), CY + r * Math.sin(F0 - a)];
  };
  shadow(k, 21);
  // an arm from its mouth through one point to the next, and a curl at the tip
  const arms = (list: [number, number, number, number, number, number][], r: Ramp): void => {
    for (const [cx, cy, x, y, tx, ty] of list) p.part(r, () => {
      p.curve(22.5, 47, cx, cy, x, y, 2.1, 1.1, r.m);
      p.curve(x, y, x + (x - cx) * 0.3, y + (y - cy) * 0.3, tx, ty, 1.1, 0.6, r.m);
      p.bevel(r);
    });
  };
  // the far arms
  arms([[14, 40, 8.5, 40, 6, 37], [12, 51.5, 5.5, 52, 3, 55], [18, 55, 16.5, 58.5, 14, 59.6]], { o: h.o, d: h.d, m: mix(h.m, skin.m, 0.35), l: mix(h.m, skin.m, 0.5) });
  // the shell
  p.part(c, () => {
    const rim: [number, number][] = [];
    for (let a = 0; a <= TURN + 0.01; a += 0.15) rim.push(P(a));
    p.poly(rim, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      // the living chamber is still striped
      for (let a = 0.16; a < 1.4; a += 0.3) p.poly([P(a - 0.08), P(a + 0.08), P(a + 0.16, 0.52)], h.m);
      // the old ones
      let i = 0;
      for (let a = 1.55; a < TURN * 1.75; a += 0.5, i++) {
        const b = a + 0.41;
        const m = (a + b) / 2;
        const col = ERAS[Math.min(i, ERAS.length - 1)]!;
        p.poly([P(a, 0.9), P(m, 0.9), P(b, 0.9), P(b, 0.385), P(m, 0.385), P(a, 0.385)], col);
        if (k.small || i > 9) continue;
        const [x0, y0] = P(a + 0.04, 0.85);
        const [x1, y1] = P(b - 0.06, 0.85);
        p.line(x0, y0, x1, y1, mix(col, WHITEC, 0.5));
        const [dx, dy] = P(m + 0.05, 0.6);
        if (i % 2 === 0) p.dot(dx, dy, WHITEC);
      }
      const [ox, oy] = P(TURN * 1.8, 0.5);
      p.oval(ox, oy, 1.6, 1.6, WHITEC);
    });
  });
  // the hood, drawn down over its head
  shape(k, h, [[36, 32.5], [28.5, 32], [21.5, 35.5], [16.5, 41.5], [15.5, 46], [20.5, 43.5], [26.5, 41.5], [32, 41]], () => {
    if (k.small) return;
    for (const [x, y] of [[28.5, 35], [23.5, 38], [19.5, 41.5], [31.5, 37.5], [26, 39.6]] as [number, number][]) p.dot(x, y, h.l);
  }, 'full', 2);
  // the head under it
  p.part(skin, () => {
    p.ball(23.5, 45.6, 5.6, 4.6, skin);
    p.poly([[18, 43.5], [26, 41.5], [31, 42], [28.5, 49.6], [20, 49.6]], skin.m);
  }, 'outer');
  // the near arms: most trail, one feels ahead
  arms([[11, 46, 6.5, 37, 9.5, 32.5], [12, 48.5, 4.5, 46, 2.5, 42.5], [14.5, 52, 9.5, 57, 6.5, 58.6], [22, 54, 25.5, 58, 28.5, 59]], skin);
  eyeAt(k, 24.8, 44.6, k.a.eyes ?? 'slit', 1);
  motes(k, t.l, [[10, 28], [6, 22], [16, 24], [61, 54], [56, 57]]);
  twinkle(k, 12, 16, t.l, 1.8);
};

/** Reveriekoi: swims up through the air of a bedroom in one slow curve, and its long fins fray into what is being dreamed */
const reveriekoi: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const o = k.c2;
  const d = k.c3;
  shadow(k, 17);
  // a fin: a veil with its rays drawn in
  const fin = (r: Ramp, pts: [number, number][], rays: [number, number][]): void =>
    shape(k, r, pts, () => {
      if (k.small) return;
      for (let i = 1; i < rays.length; i += 2) p.line(rays[i - 1]![0], rays[i - 1]![1], rays[i]![0], rays[i]![1], r.d);
      // the far end of every ray is a star
      for (let i = 1; i < rays.length; i += 2) p.dot(rays[i]![0], rays[i]![1], WHITEC);
    });
  // where the fins give out they are only mist
  haze(k, 59, 57, 4, 3.4, d.m);
  haze(k, 61, 21.5, 2.6, 3.4, d.m);
  haze(k, 29, 53.5, 3.4, 3, d.m);
  // far fin by the gills
  fin(darker(d), [[17, 33], [13.5, 42.5], [18, 40.5], [21.5, 35]], []);
  // the tail: two long veils
  fin(d, [[47, 38], [52, 31.5], [55.5, 24.5], [60, 20.5], [62.5, 23.5], [60.5, 28], [62.5, 32], [58.5, 36], [57, 41], [60.5, 45], [59, 49], [62, 53.5], [59.5, 58], [55, 54.5], [51.5, 49], [46.5, 45]], [[49.5, 39.5], [59.5, 23.5], [50.5, 40.5], [60, 31.5], [50.5, 43.5], [59.5, 55], [50.5, 42.5], [58.5, 47.5]]);
  // the fin along its back
  fin(d, [[21, 21], [24.5, 10.5], [29, 6.5], [33, 9.5], [37.5, 8], [41, 12.5], [45.5, 12.5], [47.5, 18.5], [51.5, 21], [47, 28.5], [36, 22.5]], [[25, 19], [27, 10], [30, 19], [33.5, 11.5], [35.5, 20.5], [40, 13.5], [41, 23.5], [46, 15.5]]);
  // the fin under its belly
  fin(d, [[35.5, 38.5], [41.5, 40], [43, 50], [38.5, 46.5], [35.5, 49]], [[37.5, 40.5], [38, 46], [39.5, 41], [42, 48]]);
  // the body: one curve from nose to tail
  p.part(c, () => {
    p.curve(16.5, 27.5, 30, 21.5, 41, 33.5, 7.4, 6.6, c.m);
    p.curve(41, 33.5, 45.5, 38.5, 50, 41.5, 6.6, 2.8, c.m);
    p.ball(15.5, 28, 7.4, 7, c);
    p.bevel(c, 2);
    p.masked(() => {
      // the red of a koi, in the three places it should be
      p.oval(17.5, 22, 6.6, 3.6, o.m);
      p.oval(16, 21.2, 3.4, 1.4, o.l);
      p.oval(33, 21.5, 6.6, 4.6, o.m);
      p.oval(31.5, 20, 3.6, 1.6, o.l);
      p.oval(46, 35, 3.6, 3.6, o.m);
      p.oval(38.5, 34, 2.2, 1.8, o.m);
      if (k.small) return;
      // gill, scales
      p.line(22.5, 24, 23.5, 30, c.d);
      p.line(23.5, 30, 21.5, 34, c.d);
      for (const [x, y] of [[27, 26.5], [31, 27.5], [29, 31], [35, 29.5], [33.5, 33.5], [38.5, 30], [39.5, 37], [43, 39.5], [26.5, 34.5]] as [number, number][]) {
        p.dot(x, y, c.d);
        p.dot(x + 1, y + 1, c.d);
        p.dot(x + 2, y, c.d);
      }
    });
  });
  // the near fin by its gills, the longest of them
  fin(d, [[22.5, 32], [28.5, 33.5], [33, 40], [31.5, 45], [33, 52.5], [28.5, 49.5], [26.5, 53], [23.5, 48], [22, 41.5]], [[24, 34.5], [31.5, 49.5], [24, 36.5], [26.5, 50], [25.5, 34.5], [31.5, 42.5]]);
  if (!k.back) p.part(null, () => {
    // its mouth, the two barbels
    p.oval(8.4, 30.6, 1.2, 1.1, c.o);
    if (k.small) return;
    p.line(9.5, 32.5, 7.5, 36, c.d);
    p.line(11.5, 33.6, 11, 37, c.d);
  });
  eyeAt(k, 13.6, 27.2, k.a.eyes ?? 'sleepy', 0.8);
  // what it breathes out: the start of a dream
  if (!k.small) p.part(null, () => {
    for (const [x, y, r] of [[5, 24.5, 1.2], [3.6, 18, 1.8], [6.5, 10.5, 2.6]] as [number, number, number][]) {
      p.oval(x, y, r, r, d.m);
      if (r > 1.5) p.oval(x, y, r - 1, r - 1, d.l);
      p.dot(x - r * 0.4, y - r * 0.4, WHITEC);
    }
  });
  motes(k, d.l, [[55, 8], [58, 13], [12, 50], [46, 56], [18, 8]]);
};

export const N_MYSTIC: Record<string, Plan> = { glimkit, astrafox, nebulafox, glowray, auroray, borealmanta, lunette, lunibis, aeonautilus, reveriekoi };
