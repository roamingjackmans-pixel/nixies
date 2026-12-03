// One-off bodies, fourth lot: the grown Venoms (spite, and proud of it) and the grown Spikers (it hurts to touch).
import { BLACK, WHITEC, hex, mix, ramp, rgb, type Col, type Ramp } from '../raster';
import { PINK, coat, eye, face, head, headSide, paw, shadow } from '../nixieparts';
import { BARK, GOLD, STEEL, arm, bend, claws, darker, eyeAt, fluff, pale, shape, twinkle, type Plan } from './kit';
import type { K } from '../nixieparts';

const LEAF = ramp('#58a048');
const STONE = ramp('#a09888');

/** a seam: a dark line with cross stitches (call inside a part or masked) */
function stitches(k: K, x0: number, y0: number, x1: number, y1: number, col: Col): void {
  const p = k.p;
  p.line(x0, y0, x1, y1, col);
  if (k.small) return;
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 3));
  const ux = (x1 - x0) / (Math.hypot(x1 - x0, y1 - y0) || 1);
  const uy = (y1 - y0) / (Math.hypot(x1 - x0, y1 - y0) || 1);
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = y0 + ((y1 - y0) * i) / n;
    p.line(x - uy * 1.4, y + ux * 1.4, x + uy * 1.4, y - ux * 1.4, col);
  }
}

/** a little heart */
function heart(k: K, x: number, y: number): void {
  if (k.small) return;
  k.p.part(hex('#a02048'), () => {
    k.p.oval(x - 1.2, y, 1.5, 1.5, hex('#f05080'));
    k.p.oval(x + 1.2, y, 1.5, 1.5, hex('#f05080'));
    k.p.poly([[x - 2.6, y + 0.4], [x + 2.6, y + 0.4], [x, y + 3.6]], hex('#f05080'));
  });
}

/** a rose on a stem, lying along (dx, dy) */
function rose(k: K, x: number, y: number, dx: number, dy: number): void {
  const p = k.p;
  p.part(null, () => p.line(x, y, x + dx, y + dy, hex('#387030')));
  shape(k, LEAF, [[x + dx * 0.5, y + dy * 0.5], [x + dx * 0.5 + 2, y + dy * 0.5 - 2.5], [x + dx * 0.7, y + dy * 0.7]]);
  p.part(hex('#801028'), () => {
    p.oval(x, y, 2.6, 2.4, hex('#e02850'));
    p.dot(x - 0.6, y - 0.6, hex('#f890a8'));
  });
}

// ------------------------------------------------------------------ Venom

/** Jaguarattle: mid stalk, belly to the ground, one paw off the floor, and now it lets you hear the rattle */
const prowler: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  shadow(k, 25);
  p.part(c, () => {
    p.curve(50, 41, 64, 33, 55, 17, 3.4, 2.6, c.m);
    p.curve(55, 17, 50, 7, 41, 9.5, 2.6, 2, c.m);
    p.bevel(c);
    p.masked(() => {
      for (const [x, y, rx, ry] of [[58.5, 32, 4, 1], [58, 24, 4, 1], [53, 13.5, 2.6, 2.6], [46, 9, 1, 3]] as [number, number, number, number][]) p.oval(x, y, rx, ry, k.c2.m);
    });
  });
  p.part(k.c3, () => {
    for (let i = 0; i < 4; i++) p.ball(38.5 - i * 3.3, 10 + i * 1, 3 - i * 0.35, 3 - i * 0.35, i % 2 ? { ...k.c3, m: k.c3.d, l: k.c3.m } : k.c3);
  });
  if (!k.small) p.part(null, () => {
    for (const [x0, y0, x1, y1] of [[25, 5, 23, 8], [31, 3, 30, 6], [22, 16, 20, 19], [29, 18, 28, 21], [37, 3, 37, 6]] as [number, number, number, number][]) p.line(x0, y0, x1, y1, k.c3.l);
  });
  arm(k, far, 49, 45, 51.5, 55.5, 3.4, 2.8);
  paw(k, 50.5, 57.3, 4, 2.2, far);
  arm(k, far, 30, 44, 31, 55.5, 3.2, 2.8);
  paw(k, 30, 57.3, 4, 2.2, far);
  // high shoulders, low slung belly
  coat(k, 37, 42.5, 12.5, 7.6);
  coat(k, 46, 43, 8, 8.4, c, 'outer');
  coat(k, 26.5, 38.5, 9.6, 9.8, c, 'outer');
  if (!k.back) p.part(null, () => p.oval(37, 49, 10, 2, c.l, true), 'outer');
  for (const [x, y] of [[27, 28], [33, 31.5], [39, 33.5], [45, 34]] as [number, number][]) shape(k, k.c3, [[x - 2, y + 2.5], [x + 2.5, y + 3], [x + 2.5, y - 2.5]]);
  arm(k, c, 46, 49, 43.5, 55.5, 3.6, 2.8, 'outer');
  paw(k, 42.5, 57.3, 4.6, 2.3, c, true);
  arm(k, c, 26, 45, 24.5, 55.5, 3.7, 3);
  paw(k, 23.5, 57.3, 4.8, 2.3, c, true);
  // the paw that has not come down yet
  bend(k, c, 21, 44, 14, 47, 15.5, 52, 3.2, 2.6);
  paw(k, 15, 53.5, 3.6, 2.6, c, true);
  p.part(c, () => {
    p.limb(23, 37.5, 17, 40, 7, 6.2, c.m);
    p.bevel(c);
  }, 'outer');
  headSide(k, 14.5, 40.5, 8);
};

/** Bufoon: mid act, throat blown up for the punchline, juggling toadstools nobody asked for */
const jester: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  const mg = k.c3;
  shadow(k, 26);
  const shroom = (x: number, y: number): void => {
    p.part(mg, () => {
      p.ball(x, y, 4, 3.2, mg);
      p.poly([[x - 6, y + 1], [x + 6, y + 1], [x + 6, y + 6], [x - 6, y + 6]], 0);
      p.limb(x, y + 1.5, x, y + 4.2, 1.5, 1.7, w.m);
      if (!k.small) {
        p.dot(x - 1.5, y - 1, WHITEC);
        p.dot(x + 1.5, y - 0.5, WHITEC);
      }
    });
  };
  shroom(10, 14);
  shroom(22, 5.5);
  shroom(42, 5.5);
  shroom(55, 13);
  if (!k.small) p.part(null, () => {
    p.curve(13, 10, 16, 6, 18, 5, 0.5, 0.5, w.m);
    p.curve(46, 5, 50, 7, 52, 9, 0.5, 0.5, w.m);
    p.curve(27, 3, 32, 1.5, 37, 3, 0.5, 0.5, w.m);
  });
  for (const s of [-1, 1]) {
    coat(k, 32 + s * 20, 50.5, 7.5, 6.5, c, 'full', false);
    paw(k, 32 + s * 22, 57.3, 6.6, 2.4, c);
  }
  // arms flung out, sticky fingers spread
  for (const s of [-1, 1]) {
    bend(k, c, 32 + s * 17, 41, 32 + s * 27, 42, 32 + s * 26.5, 29, 3, 2.6);
    p.part(c, () => {
      p.ball(32 + s * 26.5, 27, 3, 2.8, c);
      for (const [dx, dy] of [[-3, -2.6], [0, -4], [3, -2.6]] as [number, number][]) p.ball(32 + s * 26.5 + dx, 27 + dy, 1.5, 1.5, { ...c, m: c.l });
    });
  }
  p.part(c, () => {
    p.ball(32, 45.5, 20, 13.5, c);
    p.poly([[0, 59.4], [64, 59.4], [64, 64], [0, 64]], 0);
    // motley
    p.masked(() => {
      for (let i = -3; i <= 3; i++) {
        const x = 32 + i * 5.6;
        p.poly([[x, 46], [x + 2.8, 51], [x, 56], [x - 2.8, 51]], i % 2 ? w.m : mg.m);
      }
    });
  });
  p.part(c, () => p.ball(32, 29.5, 15.5, 10, c), 'outer');
  // the throat sac, full of hot air
  p.part(w, () => {
    p.ball(32, 41.5, 9.5, 7.2, w);
    if (!k.small) p.masked(() => p.oval(28.5, 38.5, 2.4, 1.4, WHITEC));
  });
  for (const s of [-1, 1]) p.part(c, () => p.ball(32 + s * 9.5, 20, 5.8, 5.6, c));
  if (!k.back) {
    p.part(null, () => {
      eye(k, 22.5, 20.5, 'wide', 0.95, true);
      eye(k, 41.5, 20.5, 'wide', 0.95, false);
      p.curve(19.5, 30, 32, 36.5, 44.5, 30, 0.5, 0.5, BLACK);
      p.dot(19, 29, BLACK);
      p.dot(45, 29, BLACK);
      if (!k.small) for (const [x, y] of [[24, 27], [36, 25.5], [14, 44], [50, 42], [20, 37], [45, 36], [31, 23]] as [number, number][]) {
        p.oval(x, y, 1.3, 1.1, c.d, true);
        p.over(x - 0.5, y - 0.6, c.l);
      }
    });
  }
};

/** Hisstrionic: reared to its full height with the hood thrown wide and the rattle held up high: look at me */
const diva: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = k.c2;
  shadow(k, 22);
  p.part(c, () => {
    p.curve(15, 53, 0, 40, 8, 24, 3.4, 2.4, c.m);
    p.curve(8, 24, 10.5, 16, 13, 13, 2.4, 1.8, c.m);
    p.bevel(c);
  });
  p.part(k.c3, () => {
    for (let i = 0; i < 4; i++) p.ball(14 + i * 1.3, 11 - i * 2.5, 2.7 - i * 0.25, 2.5 - i * 0.25, i % 2 ? { ...k.c3, m: k.c3.d, l: k.c3.m } : k.c3);
  });
  if (!k.small) p.part(null, () => {
    for (const [x0, y0, x1, y1] of [[8, 6, 6, 8], [10, 2, 8, 3], [22, 4, 24, 6], [21, 9, 23, 11]] as [number, number, number, number][]) p.line(x0, y0, x1, y1, k.c3.l);
  });
  coat(k, 31, 54, 19, 5.2);
  coat(k, 35, 49.5, 13.5, 5);
  // the hood, flared like a stage collar, with a crest it grew itself
  for (const [x, y] of [[23, 12], [31, 8.5], [39, 12]] as [number, number][]) shape(k, k.c3, [[x - 2.6, y + 3], [x + 2.6, y + 3], [x, y - 4]]);
  p.part(c, () => {
    p.ball(31, 22.5, 17, 13.5, c);
    p.masked(() => {
      p.oval(31, 22.5, 15, 11.8, g.m);
      if (!k.back) {
        for (const s of [-1, 1]) {
          p.oval(31 + s * 11.5, 24, 2.4, 3.6, k.c3.m);
          p.oval(31 + s * 11.5, 24, 1.1, 2, BLACK);
        }
        for (let i = 0; i < 7; i++) p.line(15, 13 + i * 3.6, 47, 13 + i * 3.6, g.d);
      }
    });
  });
  p.part(c, () => {
    p.curve(36, 47, 44, 38, 34, 30, 6.2, 5.4, c.m);
    p.curve(34, 30, 31, 27, 31, 21, 5.4, 5, c.m);
    p.bevel(c, 2);
    if (!k.back) p.masked(() => {
      p.curve(34.5, 47, 41.5, 38, 33, 31.5, 3, 2.6, g.l);
      p.curve(33, 31.5, 30.5, 29, 30.5, 23, 2.6, 2.2, g.l);
      for (let i = 0; i < 7; i++) p.line(26, 26 + i * 3.2, 44, 26.5 + i * 3.2, g.d);
    });
  });
  head(k, 31, 17, 8.8, 7.8);
};

/** Stankenstein: up on its hands, tail over the top, grinning back at you. You have about a second */
const handstand: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  const far = darker(c);
  const seam = c.o;
  const odd = ramp(mix(c.m, hex('#7858a0'), 0.55));
  shadow(k, 23);
  p.part(c, () => {
    for (const [x, y, r] of [[38, 21, 7.5], [45, 14.5, 8.5], [53, 17, 8.5], [57, 26, 8], [56.5, 36, 7.5], [53, 45, 6.5], [48, 52, 5]] as [number, number, number][]) p.ball(x, y, r, r, c);
    p.masked(() => {
      p.curve(37, 23, 49, 7, 56, 24, 2.8, 3.2, w.m);
      p.curve(56, 24, 59, 38, 48.5, 52, 3.2, 1.8, w.m);
      p.oval(51, 33, 4, 3.6, odd.m);
      p.oval(44, 20, 3.2, 3, k.c3.d);
      stitches(k, 47, 30, 54, 37, seam);
      stitches(k, 41, 16.5, 47, 22, seam);
      stitches(k, 58, 14, 62, 22, seam);
    });
  });
  if (!k.small) p.part(null, () => {
    for (const [x, y] of [[60, 9], [52, 4], [44, 3]] as [number, number][]) {
      p.curve(x, y + 4, x - 2, y + 2, x, y, 0.5, 0.5, k.c3.m);
      p.curve(x, y, x + 2, y - 2, x, y - 3, 0.5, 0.5, k.c3.m);
    }
  });
  arm(k, far, 27.5, 45, 28.5, 55.5, 3.2, 2.8);
  paw(k, 28.5, 57.3, 4, 2.2, far);
  arm(k, far, 31.5, 24, 33, 9, 3.4, 2.8);
  paw(k, 33.5, 6.5, 3.2, 2.6, far);
  p.part(c, () => {
    p.limb(24, 42, 31, 26, 8.2, 7.4, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      p.oval(30, 30, 4.4, 4.4, k.c3.d);
      p.oval(22, 41, 4, 3.4, odd.m);
      p.curve(20.5, 46, 26, 36, 33.5, 22, 1.4, 1.2, w.m);
      stitches(k, 26, 27, 34, 33, seam);
      stitches(k, 18, 38, 26, 43, seam);
    });
  });
  // hind legs kicking at the sky
  arm(k, c, 28.5, 25, 22.5, 10.5, 3.6, 3);
  paw(k, 22, 8, 3.8, 2.8, c);
  claws(k, 21.5, 6, -0.3, -1, 1.5, 2.4);
  arm(k, c, 21.5, 45, 19, 55.5, 3.5, 3);
  paw(k, 18.5, 57.3, 4.6, 2.3, c, true);
  // bolts, and a grin back over its shoulder
  for (const x of [3.6, 21.4]) p.part(STEEL, () => {
    p.poly([[x - 1.6, 43], [x + 1.6, 43], [x + 1.6, 46.5], [x - 1.6, 46.5]], STEEL.m);
    p.bevel(STEEL);
  });
  head(k, 12.5, 44, 8.6, 7.8);
  if (!k.back && !k.small) p.part(null, () => stitches(k, 8, 37.5, 14, 39, seam));
};

/** Slimeball: propped on one elbow, one long drip of an arm beckoning, winking. It called you sweetheart */
const sleaze: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const hi = k.c2;
  p.part(c, () => {
    p.oval(31, 58.8, 25, 2.4, c.d);
    p.oval(57, 59.2, 3.6, 1.3, c.d);
    p.oval(3.5, 59.3, 1.8, 1, c.d);
  });
  // the elbow it leans on
  bend(k, c, 44, 51, 59, 56, 50, 42.5, 3.6, 3.2);
  p.part(c, () => {
    p.ball(29, 45.5, 17, 14, c);
    p.ball(40, 49.5, 12, 10, c);
    p.ball(34, 33.5, 11.5, 9.5, c);
    p.curve(30, 27, 34, 17.5, 43, 22.5, 3.2, 1.3, c.m);
    p.poly([[0, 59.4], [64, 59.4], [64, 64], [0, 64]], 0);
    p.masked(() => {
      p.oval(27.5, 28.5, 3, 1.5, WHITEC);
      p.dot(32.5, 26.5, WHITEC);
      if (!k.small) {
        for (const [x, y, r] of [[19, 50, 2.4], [26, 54, 1.6], [43, 53, 2], [16, 43, 1.4], [36, 50, 1.3]] as [number, number, number][]) {
          p.oval(x, y, r, r, hi.m);
          p.oval(x + 0.3, y + 0.3, r - 0.8, r - 0.8, c.m);
        }
        p.oval(22, 37, 2, 1.6, c.d);
        p.oval(45, 44, 1.6, 1.3, c.d);
      }
      p.oval(30, 53, 9, 4, c.l);
    });
  });
  p.part(c, () => p.ball(48.5, 41.5, 3.6, 3.4, c));
  // come here
  p.part(c, () => {
    p.curve(15, 45, 6, 45, 7, 33, 3.2, 2.6, c.m);
    p.curve(7, 33, 8, 25, 14, 27.5, 2.6, 1.6, c.m);
    p.bevel(c);
  });
  if (!k.small) {
    p.part(c, () => {
      p.oval(11, 48.5, 1.2, 2, c.m);
      p.oval(54.5, 51, 1.1, 1.8, c.m);
      p.oval(23, 60, 1.1, 1.4, c.m);
    });
  }
  if (!k.back) {
    p.part(null, () => {
      eye(k, 29, 35.5, 'tired', 1, true);
      // the wink
      p.line(36, 36, 41, 35, BLACK);
      p.dot(41.5, 34, BLACK);
      p.dot(36, 37, BLACK);
      p.line(29, 42.5, 38, 42, BLACK);
      p.dot(39, 41, BLACK);
      p.dot(40, 40, BLACK);
    });
    // a blush of its own colour
    p.part(null, () => p.oval(24.5, 40, 2.4, 1.4, k.c3.m, true));
  }
};

/** Scornpion: arms folded, sting hanging over its head, shaking it slowly. It is not angry. It is disappointed */
const scorn: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const dk = k.c2;
  const y3 = k.c3;
  shadow(k, 24);
  for (const s of [-1, 1]) p.part(dk, () => {
    for (let i = 0; i < 4; i++) {
      p.limb(32 + s * 10, 47 + i * 1.4, 32 + s * (17 + i * 2.2), 44.5 + i * 2.2, 1.3, 1.1, dk.l);
      p.limb(32 + s * (17 + i * 2.2), 44.5 + i * 2.2, 32 + s * (19.5 + i * 2.6), 58, 1.1, 0.8, dk.l);
    }
  });
  // the tail, one fat segment after another, up and over
  const seg: [number, number, number][] = [[42, 40, 5.4], [48, 34, 5], [51, 26, 4.6], [49.5, 18, 4.2], [44.5, 12, 3.8], [38, 9.5, 3.4]];
  seg.forEach(([x, y, r], i) => p.part(c, () => {
    p.ball(x, y, r, r, i % 2 ? c : { ...c, m: c.d, l: c.m, d: c.dd ?? c.d });
  }));
  p.part(y3, () => {
    p.ball(32.5, 11.5, 3.6, 3.4, y3);
    p.poly([[30.8, 13.5], [34, 13.5], [31, 21]], y3.m);
    p.masked(() => p.line(32, 15, 31.2, 20, y3.d));
  });
  if (!k.small) p.part(null, () => {
    p.curve(26, 10, 24, 13, 25.5, 16, 0.5, 0.5, c.o);
    p.curve(37.5, 16, 39, 19, 37.5, 22, 0.5, 0.5, c.o);
    p.curve(22.5, 12, 21, 14, 22, 16, 0.5, 0.5, c.o);
  });
  p.part(c, () => {
    p.ball(32, 47.5, 14.5, 8.4, c);
    if (!k.small) p.masked(() => {
      p.curve(19, 44, 32, 37.5, 45, 44, 0.5, 0.5, c.d);
      p.curve(18, 49, 32, 43.5, 46, 49, 0.5, 0.5, c.d);
      for (const [x, y] of [[23, 42], [41, 42], [32, 40.5]] as [number, number][]) p.dot(x, y, y3.m);
    });
  });
  face(k, 32, 45.5, 5, 1, 50.5);
  // pincers folded like arms
  for (const s of [-1, 1]) {
    arm(k, dk, 32 + s * 13, 48, 32 - s * 2, 54.5, 2.7, 2.4);
    p.part(dk, () => {
      const cx = 32 - s * 6;
      p.ball(cx, 55, 4.8, 3.6, { ...dk, m: dk.l, l: dk.h ?? dk.l, d: dk.m });
      p.poly([[cx - s * 1, 55], [cx - s * 7, 52.5], [cx - s * 7, 55.6]], 0);
    });
  }
};

/** Huffenpuff: somebody said something. Fully inflated, fins going, cheeks out, hovering with rage */
const puffer: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  const f = k.c3;
  const cx = 32;
  const cy = 31;
  const R = 17;
  shadow(k, 13);
  shape(k, f, [[45, 26], [58, 16], [55.5, 26], [60.5, 35], [46, 33]], () => {
    p.line(48, 28, 56, 20, f.d);
    p.line(48, 31, 57, 32, f.d);
  });
  shape(k, f, [[27, 16], [33, 6], [39, 16]], () => p.line(33, 9, 33, 16, f.d));
  p.part(c, () => {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.2;
      const ux = Math.cos(a);
      const uy = Math.sin(a);
      p.poly([[cx + ux * (R - 2) - uy * 2.2, cy + uy * (R - 2) + ux * 2.2], [cx + ux * (R - 2) + uy * 2.2, cy + uy * (R - 2) - ux * 2.2], [cx + ux * (R + 5.5), cy + uy * (R + 5.5)]], w.m);
    }
  });
  p.part(c, () => {
    p.ball(cx, cy, R, R, c);
    p.masked(() => {
      p.oval(cx, cy + 10, 15, 10, w.m);
      p.oval(cx - 1, cy + 11, 12, 8, w.l);
      for (const [x, y] of [[23, 20], [36, 17.5], [43, 23], [28, 16]] as [number, number][]) p.oval(x, y, 2, 1.6, f.m);
      if (!k.small) for (const [x, y] of [[20, 27], [44, 30], [26, 44], [38, 45], [32, 21], [24, 37], [41, 38]] as [number, number][]) {
        p.dot(x, y, c.o);
        p.dot(x - 1, y + 1, c.o);
        p.dot(x + 1, y + 1, c.o);
      }
    });
  });
  for (const s of [-1, 1]) {
    shape(k, f, [[cx + s * 15, cy + 2], [cx + s * 24, cy - 5], [cx + s * 22.5, cy + 3], [cx + s * 25, cy + 9], [cx + s * 15, cy + 7]], () => p.line(cx + s * 17, cy + 4.5, cx + s * 23, cy + 2, f.d));
    if (!k.small) p.part(null, () => {
      p.line(cx + s * 27, cy - 6, cx + s * 29, cy - 8, f.d);
      p.line(cx + s * 27.5, cy + 10, cx + s * 29.5, cy + 12, f.d);
    });
  }
  face(k, cx, cy - 3, 6.6, 1, cy + 5);
  if (!k.back) {
    p.part(null, () => {
      p.oval(cx - 11.5, cy + 4, 3.2, 2.4, PINK, true);
      p.oval(cx + 11.5, cy + 4, 3.2, 2.4, PINK, true);
    });
    if (!k.small) {
      const puff = ramp('#f4f4fc');
      fluff(k, puff, [[7, 49, 2.4], [10.5, 47.5, 2], [5, 46.5, 1.6]]);
      fluff(k, puff, [[55, 50, 2.2], [58.5, 48.5, 1.8]]);
      p.part(null, () => {
        p.line(26, 42, 22, 45, puff.m);
        p.line(38, 42, 42, 45, puff.m);
      });
    }
  }
};

// ------------------------------------------------------------------ Spiker

/** Quillotine: crouched low under a sunburst of quills, every one of them pointed at you, and in no hurry at all */
const quillfan: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  const far = darker(c);
  const ox = 34;
  const oy = 46;
  shadow(k, 25);
  const quills = (n: number, a0: number, a1: number, len: number, wd: number): void => p.part(c, () => {
    for (let i = 0; i < n; i++) {
      const a = ((a0 + (i * (a1 - a0)) / (n - 1)) * Math.PI) / 180;
      const ux = Math.cos(a);
      const uy = Math.sin(a);
      const L = len + (i % 2 ? 0 : 3);
      p.poly([[ox + ux * 5 - uy * wd, oy + uy * 5 + ux * wd], [ox + ux * 5 + uy * wd, oy + uy * 5 - ux * wd], [ox + ux * L, oy + uy * L]], k.c3.m);
    }
    p.masked(() => {
      p.oval(ox, oy, len - 3.5, len - 3.5, w.m);
      p.oval(ox, oy, len - 9, len - 9, c.d);
      p.oval(ox, oy, len - 12.5, len - 12.5, w.l);
      p.oval(ox, oy, 8, 8, c.d);
    });
  });
  quills(13, 186, 348, 26, 2.1);
  quills(12, 197, 341, 19, 1.9);
  // a stub of a tail, bristling too
  arm(k, c, 44, 49, 53, 53, 3.4, 2);
  if (!k.small) p.part(c, () => {
    for (const [x, y] of [[48, 49], [51, 50.5], [54, 52]] as [number, number][]) p.poly([[x - 1, y + 1], [x + 1.2, y + 1], [x + 2.5, y - 4.5]], w.m);
  });
  arm(k, far, 27, 51, 28, 55.5, 3, 2.6);
  paw(k, 27.5, 57.3, 4, 2.2, far);
  arm(k, far, 37, 51, 37.5, 55.5, 3, 2.6);
  paw(k, 37, 57.3, 4, 2.2, far);
  coat(k, 31.5, 48, 13.5, 8);
  if (!k.back) p.part(null, () => p.oval(29, 52.5, 9, 3, w.m, true), 'outer');
  arm(k, c, 41.5, 51, 43.5, 55.5, 3.3, 2.8);
  paw(k, 44, 57.3, 4.6, 2.3, c, true);
  // one forepaw set down ahead of the other: it is coming this way, slowly
  bend(k, c, 22, 50, 17, 51, 14.5, 55.5, 3.2, 2.7);
  paw(k, 13, 57.3, 4.8, 2.3, c, true);
  p.part(c, () => {
    p.limb(24, 46, 18, 46.5, 6.4, 5.6, c.m);
    p.bevel(c);
  }, 'outer');
  // short quills down the brow
  if (!k.small) p.part(c, () => {
    for (const [x, y, dx] of [[13, 39, -1.5], [17, 37.5, 0], [21, 38, 1.5]] as [number, number, number][]) p.poly([[x - 1.2, y + 2], [x + 1.2, y + 2], [x + dx, y - 5]], w.m);
  });
  headSide(k, 15, 45.5, 7.4);
};

/** Cactastrophe: ninety years of sun, hunched over you with both spiny fists up */
const saguaro: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const lt = k.c2;
  const spine = hex('#f8f4d8');
  shadow(k, 20);
  if (!k.small) p.part(null, () => {
    for (const [x0, y0, x1, y1] of [[2, 58.5, 8, 59], [14, 59, 19, 57.5], [19, 57.5, 24, 58.5], [46, 58.5, 52, 57.5], [52, 57.5, 57, 59], [40, 59, 44, 57]] as [number, number, number, number][]) p.line(x0, y0, x1, y1, hex('#806848'));
    for (const [x, y, dx, dy] of [[2.5, 52, -1, -3], [17, 53, 2, -3], [3, 46.5, -1, -2], [19, 48, 2, -2]] as [number, number, number, number][]) p.line(x, y, x + dx, y + dy, WHITEC);
  });
  fluff(k, STONE, [[19.5, 44, 1.7], [3.5, 42, 1.3]]);
  fluff(k, STONE, [[51, 58, 2]]);
  fluff(k, STONE, [[22, 51.5, 1.2]]);
  const fist = (x: number, y: number): void => {
    if (k.small) return;
    p.part(null, () => {
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        p.line(x + Math.cos(a) * 4.5, y + Math.sin(a) * 4.5, x + Math.cos(a) * 7.5, y + Math.sin(a) * 7.5, spine);
      }
    });
  };
  // the arms: thick, crooked, and raised
  fist(9.5, 52.5);
  fist(55.5, 13);
  p.part(c, () => {
    p.curve(30, 37, 7, 31, 9.5, 51, 4.4, 4.8, c.m);
    p.oval(9.5, 53, 6, 5.6, c.m);
    p.curve(41, 36, 59, 39, 55.5, 16, 4.4, 4.4, c.m);
    p.oval(55.5, 13.5, 5.6, 5.6, c.m);
    p.poly([[0, 59.4], [64, 59.4], [64, 64], [0, 64]], 0);
    p.bevel(c, 2);
    if (!k.small) p.masked(() => {
      p.curve(30, 37, 7, 31, 9.5, 55, 0.5, 0.5, lt.m);
      p.curve(41, 36, 58, 38, 55.5, 12, 0.5, 0.5, lt.m);
    });
  });
  // roots heaving out of the cracked ground
  for (const s of [-1, 1]) arm(k, c, 35.5 + s * 5, 55, 35.5 + s * 13, 58.3, 3, 1.6);
  p.part(c, () => {
    p.curve(35.5, 56, 42, 33, 26.5, 16.5, 8.2, 7.6, c.m);
    p.poly([[0, 59.4], [64, 59.4], [64, 64], [0, 64]], 0);
    p.bevel(c, 2);
    p.masked(() => {
      p.curve(32, 57, 38.5, 33, 23, 17, 0.5, 0.5, c.d);
      p.curve(39, 57, 45.5, 33, 30, 15, 0.5, 0.5, c.d);
      p.curve(35.5, 57, 42, 33, 26.5, 10, 0.6, 0.6, lt.m);
      p.oval(39.5, 45, 1.8, 2.6, c.o);
      if (!k.small) for (const [x, y] of [[30, 50], [41, 51], [32, 40], [42, 38], [29, 31], [39, 29], [34, 46]] as [number, number][]) p.dot(x, y, spine);
    });
  });
  if (!k.small) p.part(null, () => {
    for (const [x, y, dx, dy] of [[26, 48, -3, -1], [43, 46, 3, -1], [27, 30, -3, -1.5], [44, 28, 3, -1.5], [19.5, 17, -2.5, -2], [33.5, 12.5, 2.5, -2], [14, 29.5, -1, -3], [4, 40, -2.5, -0.5], [48, 40, 0, 3], [61.5, 27, 2, 0], [50, 27, -2.5, 0], [16.5, 41, 2.5, 0.5], [45.5, 37, 1, 3]] as [number, number, number, number][]) p.line(x, y, x + dx, y + dy, spine);
  });
  face(k, 26, 22, 3.8, 0.95, 28);
  // one stubborn flower
  p.part(k.c3, () => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      p.ball(31.5 + Math.cos(a) * 3, 7.5 + Math.sin(a) * 2.8, 2.3, 2.2, k.c3);
    }
    p.oval(31.5, 7.5, 1.5, 1.5, hex('#f8d848'));
  });
};

/** Urchitect: on top of the reef it is building, setting the next piece with one tube foot. No doors. It is very proud */
const builder: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const tf = pale(k.c2);
  const coral = ramp('#e88470');
  const cx = 30;
  const cy = 31;
  shadow(k, 20);
  p.part(coral, () => {
    // forked branches, each ending in a knob
    for (const [x0, y0, x1, y1, w] of [[23, 54, 13, 49, 2.6], [13, 49, 7.5, 42, 2], [13, 49, 16.5, 41.5, 1.8], [40, 54, 50, 50, 2.6], [50, 50, 56, 44, 2], [50, 50, 47.5, 42.5, 1.8], [36, 46, 44, 41.5, 2]] as [number, number, number, number, number][]) {
      p.limb(x0, y0, x1, y1, w, w - 0.4, coral.m);
      p.oval(x1, y1 - 0.4, w + 0.3, w + 0.2, coral.m);
    }
    for (const [x, y, rx, ry] of [[31.5, 55, 12.5, 5.5], [25, 50, 6.5, 5.5], [37.5, 50.5, 6.5, 5.5], [31, 45, 8.5, 5.5]] as [number, number, number, number][]) p.oval(x, y, rx, ry, coral.m);
    p.poly([[0, 59.4], [64, 59.4], [64, 64], [0, 64]], 0);
    p.bevel(coral, 2);
    p.masked(() => {
      p.curve(20.5, 52, 25, 47, 30.5, 51, 0.5, 0.5, coral.d);
      p.curve(32, 51.5, 37, 46.5, 43, 51.5, 0.5, 0.5, coral.d);
      for (const [x, y] of [[27, 49.5], [37, 53.5], [24.5, 56], [33, 46.5]] as [number, number][]) p.oval(x, y, 1.4, 1.6, coral.o);
      if (!k.small) for (const [x, y] of [[31.5, 55.5], [41, 49.5], [21.5, 52], [43, 56.5], [7.5, 41.5], [16.5, 41], [56, 43.5], [47.5, 42], [44, 41]] as [number, number][]) p.dot(x, y, coral.o);
      if (!k.small) for (const [x, y] of [[29, 53], [35, 49], [23, 48.5], [39, 56.5]] as [number, number][]) p.dot(x, y, coral.l);
    });
  });
  // needles, longer than it is
  p.part(c, () => {
    const n = 19;
    for (let i = 0; i < n; i++) {
      const a = ((152 + (i * 236) / (n - 1)) * Math.PI) / 180;
      const ux = Math.cos(a);
      const uy = Math.sin(a);
      const L = 23 + (i % 2 ? 4.5 : 0) + (i % 3 === 0 ? 1.5 : 0);
      p.poly([[cx + ux * 8 - uy * 1.2, cy + uy * 8 + ux * 1.2], [cx + ux * 8 + uy * 1.2, cy + uy * 8 - ux * 1.2], [cx + ux * L, cy + uy * L * 0.94]], k.c3.m);
    }
    p.masked(() => p.oval(cx, cy, 21, 20, c.m));
  });
  p.part(c, () => {
    p.ball(cx, cy + 1, 11.5, 10.2, c);
    p.poly([[0, 40.6], [64, 40.6], [64, 50], [0, 50]], 0);
    if (!k.small) p.masked(() => {
      for (let i = 0; i < 5; i++) {
        const a = ((200 + i * 35) * Math.PI) / 180;
        p.line(cx + Math.cos(a) * 4, cy - 2 + Math.sin(a) * 3, cx + Math.cos(a) * 11, cy + Math.sin(a) * 10, c.d);
      }
      for (const [x, y] of [[23, 27], [37, 27], [30, 23.5], [20.5, 33], [39.5, 33]] as [number, number][]) p.dot(x, y, k.c3.m);
    });
    if (!k.back) p.masked(() => p.oval(cx, cy + 4, 7.6, 5.4, tf.m));
  });
  face(k, cx, cy + 2.5, 4.4, 0.92, cy + 7.2);
  // tube feet: one steadies it, one sets the next piece of reef
  bend(k, tf, 20.5, 37.5, 16, 37, 15, 33, 1.3, 1.1);
  bend(k, tf, 39.5, 36, 46, 37, 50, 30.5, 1.4, 1.1);
  p.part(coral, () => {
    p.ball(51, 28, 3, 2.8, coral);
    p.ball(53.5, 26, 1.8, 1.8, coral);
  });
  twinkle(k, 56.5, 21.5, k.c3.l, 1.5);
};

/** Thornado: a rose on top of a spinning cone of thorns, arms flung wide, shedding petals */
const twister: Plan = (k) => {
  const p = k.p;
  const r = k.c1;
  const v = k.c2;
  const thorn = hex('#f4f0d0');
  shadow(k, 11);
  if (!k.small) {
    fluff(k, ramp('#e8e0c8'), [[24, 57.5, 2.2], [20.5, 58.5, 1.6]]);
    fluff(k, ramp('#e8e0c8'), [[40, 57.5, 2.2], [44, 58.5, 1.6]]);
  }
  // vine arms, dragged round by the spin
  p.part(v, () => {
    p.curve(20, 33, 6, 38, 4.5, 25, 2.3, 1.3, v.m);
    p.curve(44, 32, 58, 28, 60, 40, 2.3, 1.3, v.m);
    p.bevel(v);
  });
  shape(k, v, [[4.5, 26], [1.5, 20], [7.5, 21]]);
  shape(k, v, [[60, 39], [63, 45], [57, 44.5]]);
  if (!k.small) p.part(v, () => {
    for (const [x, y, dx, dy] of [[12, 36, -1, 4], [7, 31, -4, 1], [51, 30.5, 1, -4], [58, 33, 4, -1]] as [number, number, number, number][]) p.poly([[x - 1, y], [x + 1, y], [x + dx, y + dy]], thorn);
  });
  // thorns stand out from every turn of the vine
  p.part(v, () => {
    for (let i = 0; i < 7; i++) {
      const y = 31 + i * 4.1;
      const rx = 17 - i * 2.45;
      const x = 32 + (i % 2 ? 1.3 : -1.3);
      for (const s of [-1, 1]) p.poly([[x + s * (rx - 1), y - 1.4], [x + s * (rx - 1), y + 1.4], [x + s * (rx + 4.5), y - 2.2]], thorn);
    }
  });
  p.part(v, () => {
    for (let i = 0; i < 7; i++) {
      const y = 31 + i * 4.1;
      const rx = 17 - i * 2.45;
      p.ball(32 + (i % 2 ? 1.3 : -1.3), y, rx, 3.5, i % 2 ? v : { ...v, m: v.d, l: v.m, d: v.dd ?? v.d });
    }
    p.poly([[30, 57.5], [34, 57.5], [32, 60]], v.d);
    if (!k.small) p.masked(() => {
      for (const [x0, y0, x1, y1] of [[18, 30, 26, 33], [30, 35, 40, 38], [22, 39, 30, 42], [34, 43, 41, 46], [26, 47, 33, 50], [30, 52, 35, 54]] as [number, number, number, number][]) p.line(x0, y0, x1, y1, v.l);
    });
  });
  // the bloom
  shape(k, v, [[20, 26], [26, 22], [32, 27.5], [38, 22], [44, 26], [38, 30], [26, 30]]);
  p.part(r, () => {
    for (const [x, y, rad] of [[21.5, 13, 5], [42.5, 13, 5], [32, 6.5, 5.5], [23, 22, 4.4], [41, 22, 4.4]] as [number, number, number][]) p.ball(x, y, rad, rad, { ...r, m: r.d, l: r.m, d: r.dd ?? r.d });
    p.ball(32, 16.5, 11, 10.2, r);
    if (!k.small) p.masked(() => {
      p.curve(22, 13, 32, 5, 42, 13, 0.5, 0.5, r.d);
      p.curve(23, 22, 32, 29, 41, 22, 0.5, 0.5, r.d);
    });
  });
  face(k, 32, 16.5, 4.5, 0.95, 21.5);
  // petals and motion
  if (!k.small) {
    for (const [x, y] of [[7, 10], [55, 6], [58, 52], [8, 50], [50, 21]] as [number, number][]) p.part(r, () => p.oval(x, y, 1.8, 1.3, r.m));
    p.part(null, () => {
      p.curve(9, 43, 12, 49, 19, 52, 0.5, 0.5, WHITEC);
      p.curve(55, 44, 52, 50, 46, 53, 0.5, 0.5, WHITEC);
      p.curve(13, 28, 16, 25, 20, 24, 0.5, 0.5, WHITEC);
      p.curve(51, 26, 48, 24.5, 45, 24, 0.5, 0.5, WHITEC);
    });
  }
};

/** Iguanope: draped over a warm rock with its chin in the air and its eyes shut. No */
const basker: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const lt = pale(k.c2);
  const far = darker(c);
  shadow(k, 28);
  shape(k, STONE, [[5, 59.4], [6.5, 50], [12, 45], [45, 44], [55, 48], [59, 59.4]], () => {
    p.poly([[12, 45.5], [45, 44.5], [41, 48], [15, 48.5]], STONE.l);
    p.line(22, 50, 26, 56, STONE.d);
    p.line(26, 56, 24, 59, STONE.d);
    p.line(44, 49, 47, 55, STONE.d);
  }, 'full', 2);
  // the tail hangs off the end of the rock
  p.part(c, () => {
    p.curve(42, 40, 61, 37, 59, 52, 4, 2, c.m);
    p.curve(59, 52, 58, 58, 53.5, 56, 2, 1, c.m);
    p.bevel(c);
    if (!k.small) p.masked(() => {
      for (const [x, y] of [[52, 39.5], [57.5, 43], [59, 49], [57.5, 55]] as [number, number][]) p.oval(x, y, 2.4, 1, k.c3.m);
    });
  });
  // a sail of spines from the nape to the hips
  for (let i = 0; i < 8; i++) {
    const x = 19 + i * 3.6;
    const y = i === 0 ? 30 : 33.6 + Math.abs(i - 3.5) * 0.3;
    shape(k, k.c3, [[x - 1.9, y + 2.5], [x + 1.9, y + 2.5], [x + 1.4, y - 5 + i * 0.25]]);
  }
  arm(k, far, 28, 43, 30, 47, 2.6, 2.2);
  p.part(c, () => {
    p.limb(22, 39.5, 43, 40, 6.4, 5.2, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      p.limb(21, 44.5, 43, 44, 2.2, 1.6, lt.m);
      if (!k.small) for (let x = 22; x < 44; x += 4) for (const y of [37, 40]) {
        p.dot(x + (y === 40 ? 2 : 0), y, c.d);
        p.dot(x + 1 + (y === 40 ? 2 : 0), y + 1, c.d);
      }
    });
  });
  bend(k, c, 39, 42, 46.5, 42.5, 47, 49, 3, 2.3);
  claws(k, 47, 50, 0.2, 1, 1.4, 2.2);
  // one foreleg dangles over the edge
  bend(k, c, 24, 42, 16.5, 44, 15.5, 51.5, 3, 2.3);
  claws(k, 15.5, 52.5, -0.1, 1, 1.4, 2.2);
  p.part(c, () => {
    p.limb(22.5, 38, 16, 28, 5.6, 4.8, c.m);
    p.bevel(c);
  }, 'outer');
  shape(k, k.c3, [[10.5, 29], [18.5, 31], [19.5, 40.5], [13.5, 38.5]], () => {
    p.line(12, 30.5, 18, 38.5, k.c3.d);
    p.line(15, 31, 19, 37, k.c3.d);
  });
  headSide(k, 14.5, 24.5, 6.8);
};

/** Burrito: has hold of a grass stalk with both arms and is not letting go. Delighted about it */
const hitcher: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const hook = pale(k.c2);
  const g = k.c3;
  const cx = 35;
  const cy = 31;
  const R = 10.5;
  shadow(k, 15);
  // grass
  p.part(g, () => {
    for (const [x0, x1, y1] of [[17, 12, 49], [21, 25, 47], [24, 30, 52], [15, 8, 54]] as [number, number, number][]) p.curve(x0 + 2, 59.4, (x0 + x1) / 2, y1 + 4, x1, y1, 1.4, 0.6, g.m);
    p.bevel(g);
  });
  // the stalk, bent right over under the weight
  p.part(g, () => {
    p.curve(20, 59.4, 14, 30, 30, 16, 1.9, 1.5, g.m);
    p.curve(30, 16, 39, 9, 50, 15, 1.5, 1.1, g.m);
    p.bevel(g);
  });
  shape(k, g, [[50, 14.5], [57, 13], [61, 18], [55, 19.5]], () => p.line(51, 15.5, 60, 17.5, g.d));
  shape(k, g, [[16.5, 43], [7.5, 36], [6, 42], [13, 46]], () => p.line(16, 43.5, 7, 38.5, g.d));
  // hooks all over
  p.part(c, () => {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.17;
      const ux = Math.cos(a);
      const uy = Math.sin(a);
      p.poly([[cx + ux * (R - 2) - uy * 1.5, cy + uy * (R - 2) + ux * 1.5], [cx + ux * (R - 2) + uy * 1.5, cy + uy * (R - 2) - ux * 1.5], [cx + ux * (R + 4.6), cy + uy * (R + 4.6)]], c.d);
      // the hook at the tip
      p.limb(cx + ux * (R + 4.6), cy + uy * (R + 4.6), cx + ux * (R + 3.8) - uy * 2.2, cy + uy * (R + 3.8) + ux * 2.2, 0.75, 0.65, c.d);
    }
  });
  // feet kicking
  arm(k, c, 31, 40, 28, 45.5, 1.9, 1.6);
  paw(k, 27, 46.8, 2.6, 1.8, hook);
  arm(k, c, 40, 40, 44.5, 44, 1.9, 1.6);
  paw(k, 45.8, 44.6, 2.6, 1.8, hook);
  p.part(c, () => {
    p.ball(cx, cy, R, R * 0.96, c);
    p.masked(() => {
      p.oval(cx + 1, cy + 4, 7, 5, hook.m);
      if (!k.small) for (const [x, y] of [[29, 25], [41, 26], [27, 33], [43, 34]] as [number, number][]) p.dot(x, y, c.d);
    });
  });
  face(k, cx, cy - 0.5, 4.2, 1, cy + 4.5);
  // both arms up round the stalk
  arm(k, c, 29, 24, 29, 18, 2, 1.8);
  p.part(c, () => p.ball(29.5, 16.5, 2.6, 2.4, { ...c, m: c.l }));
  arm(k, c, 41, 23.5, 41, 13.5, 2, 1.8);
  p.part(c, () => p.ball(41, 12, 2.6, 2.4, { ...c, m: c.l }));
  // a sprout of its own
  p.part(g, () => {
    p.poly([[35, 21], [31, 15.5], [35.5, 18]], g.m);
    p.poly([[35, 21], [38.5, 14.5], [36, 18.5]], g.m);
    p.bevel(g);
  });
  if (!k.small) p.part(null, () => {
    p.curve(50, 30, 53, 35, 51, 41, 0.5, 0.5, WHITEC);
    p.curve(54, 29, 57, 34, 55.5, 39, 0.5, 0.5, WHITEC);
  });
};

/** Pangopine: tucked into a cone of scales and already rolling, one paw out for balance and a face full of glee */
const roller: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = k.c2;
  const cream = k.c3;
  const cx = 30;
  const cy = 35;
  const R = 17;
  shape(k, g, [[1, 60], [63, 60], [63, 46.5], [1, 58]], () => {
    p.line(1, 58.6, 63, 47.2, g.l);
    if (!k.small) for (const [x, y] of [[8, 58.5], [50, 53], [58, 54.5], [44, 57]] as [number, number][]) {
      p.line(x, y, x - 1, y - 2, g.d);
      p.line(x + 1.5, y, x + 2, y - 2, g.d);
    }
  });
  // where it has been
  if (!k.small) {
    p.part(null, () => {
      p.curve(42, 13, 52, 18, 55, 30, 0.5, 0.5, WHITEC);
      p.curve(47, 9.5, 58, 16, 60, 29, 0.5, 0.5, WHITEC);
      for (const [x, y, dx, dy] of [[55, 38, 3, -2], [59, 42, 2, 2], [51, 8, 3, -1], [6, 20, -2, -2], [58, 34, -1, -3]] as [number, number, number, number][]) p.line(x, y, x + dx, y + dy, g.d);
    });
    fluff(k, ramp('#e8e0c8'), [[49, 49, 2.6], [53, 47.5, 2], [56, 46, 1.4]]);
  }
  // the end of the tail, last thing to tuck in
  p.part(c, () => {
    p.curve(40, 20, 53, 24, 52.5, 41, 4.2, 1.2, c.m);
    p.bevel(c);
    if (!k.small) p.masked(() => {
      for (const [x, y] of [[45, 20.5], [49, 24.5], [51, 29.5], [52, 34.5]] as [number, number][]) p.line(x - 2.5, y + 1.5, x + 2.5, y - 1, c.o);
    });
  });
  // scale tips all round the rim, like a pine cone
  p.part(c, () => {
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const ux = Math.cos(a);
      const uy = Math.sin(a);
      p.poly([[cx + ux * (R - 2) - uy * 2.4, cy + uy * (R - 2) + ux * 2.4], [cx + ux * (R - 2) + uy * 2.4, cy + uy * (R - 2) - ux * 2.4], [cx + ux * (R + 2.6) + uy * 2.2, cy + uy * (R + 2.6) - ux * 2.2]], c.m);
    }
    p.bevel(c);
  });
  p.part(c, () => {
    p.ball(cx, cy, R, R, c);
    p.masked(() => {
      for (const rr of [14, 10.2, 6.4, 2.6]) {
        const n = Math.max(4, Math.round(rr * 1.25));
        for (let j = 0; j < n; j++) {
          const a = (j / n) * Math.PI * 2 + rr;
          const ux = Math.cos(a);
          const uy = Math.sin(a);
          const x = cx + ux * rr;
          const y = cy + uy * rr;
          p.oval(x, y, 3.1, 3.1, c.o);
          p.oval(x - ux * 0.9, y - uy * 0.9, 2.5, 2.5, ux + uy < -0.5 ? c.l : ux + uy > 0.8 ? c.d : c.m);
        }
      }
    });
  });
  // a paw out for balance
  bend(k, c, 20, 30, 12, 31, 9.5, 24.5, 2.4, 2);
  paw(k, 9, 22.5, 3, 2.6, cream);
  claws(k, 8.5, 20.6, -0.3, -1, 1.5, 2.2);
  // the face, peeking out of the curl
  p.part(c, () => {
    p.ball(20, 40.5, 7.2, 6.6, cream);
    p.limb(15.5, 43, 10, 46, 2.8, 1.9, cream.m);
  });
  if (!k.back) {
    p.part(null, () => p.oval(9.2, 45.6, 1.3, 1.1, BLACK));
    face(k, 20, 39.5, 3.2, 0.9, 44.5);
  }
};

export const FINALS_D: Record<string, Plan> = { prowler, jester, diva, handstand, sleaze, scorn, puffer, quillfan, saguaro, builder, twister, basker, hitcher, roller };

void [BARK, STONE, eyeAt, bend, GOLD, heart, rose, rgb, twinkle, LEAF];
