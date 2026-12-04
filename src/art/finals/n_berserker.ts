// Bodies of the 1.1.0 Berserker families: maelstrom, wildfire, wrath, ash and ice. One body to a form, young ones
// included.
import { BLACK, WHITEC, hex, mix, ramp, type Col, type Ramp } from '../raster';
import { face, paw, shadow, type K } from '../nixieparts';
import { FLAME, WATER, arm, bend, claws, darker, eyeAt, flame, fluff, shape, type Plan } from './kit';
import { motes, teeth } from './nkit';

const RAD = Math.PI / 180;

/** part of a circle (or an ellipse, with ry) as a thin line, from a0 to a1 degrees (0 = right, 90 = down) */
function arc(k: K, cx: number, cy: number, rx: number, a0: number, a1: number, c: Col, ry = rx): void {
  const n = Math.max(2, Math.round((Math.abs(a1 - a0) / 360) * (rx + ry) * 3.2));
  let px = cx + Math.cos(a0 * RAD) * rx;
  let py = cy + Math.sin(a0 * RAD) * ry;
  for (let i = 1; i <= n; i++) {
    const a = (a0 + ((a1 - a0) * i) / n) * RAD;
    const x = cx + Math.cos(a) * rx;
    const y = cy + Math.sin(a) * ry;
    k.p.line(px, py, x, y, c);
    px = x;
    py = y;
  }
}

// ------------------------------------------------------------------ shark x maelstrom

/** Riptooth: a pup beating its way up a current that is much too strong for it, jaw set */
const riptooth: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const red = k.c3;
  shadow(k, 11);
  // the current it swims against
  if (!k.small) p.part(null, () => {
    for (const [x, y, n] of [[2, 29, 9], [1, 41, 5], [5, 52, 8], [45, 25, 11], [43, 56, 6]] as [number, number, number][]) p.line(x, y, x + n, y, WATER.m);
    // and the eddy its tail leaves
    arc(k, 57, 53, 4.6, 150, 400, WATER.m, 3.4);
    arc(k, 57.5, 53, 2, 0, 230, WATER.d, 1.4);
  });
  // the tail, in the middle of a beat
  shape(k, c, [[45, 42], [53, 30], [57, 29], [54, 38], [57, 49], [52, 47]]);
  shape(k, far, [[26, 47], [21, 55], [31, 51]]);
  shape(k, c, [[29, 33], [37, 22], [39, 34]]);
  p.part(c, () => {
    p.ball(29, 41.5, 11.5, 9.6, c);
    p.limb(36, 41.5, 47, 41.5, 6.5, 2.6, c.m);
    p.poly([[21, 33.5], [14.5, 40], [21, 46.5]], c.m);
    p.bevel(c);
    p.masked(() => {
      if (!k.back) {
        p.oval(27, 49, 12, 4.4, w.m);
        p.oval(24, 48, 7, 3, w.l);
      }
      if (!k.small) for (const x of [33, 35.5, 38]) p.line(x, 38, x - 0.6, 43, c.d);
    });
  });
  // a mouthful of teeth it was born with
  if (!k.back) {
    p.part(null, () => p.poly([[17.5, 44.2], [27, 45.4], [26, 48.4], [19, 47.2]], red.d));
    teeth(k, 17.8, 44.2, 27, 45.4, 5, 0.1, 1, 2);
  }
  shape(k, c, [[31, 46.5], [41, 54], [29, 52]]);
  eyeAt(k, 23.5, 38.6, 'angry', 0.85);
};

/** Frenzyfin: round and round after its own tail, faster each time, the scratch that started it still red */
const frenzyfin: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const red = k.c3;
  const cx = 33;
  const cy = 35;
  const R = 13;
  const at = (deg: number, r: number): [number, number] => [cx + Math.cos(deg * RAD) * r, cy + Math.sin(deg * RAD) * r];
  shadow(k, 17);
  // the water goes round with it
  if (!k.small) p.part(null, () => {
    arc(k, cx, cy, 24, 150, 215, WATER.m);
    arc(k, cx, cy, 23.5, 262, 300, WATER.m);
    arc(k, cx, cy, 24, 20, 48, WATER.m);
    arc(k, cx, cy, 23, 95, 125, WATER.m);
    arc(k, cx + 1, cy + 3, 4.5, 0, 200, WATER.m);
    arc(k, cx + 2, cy + 3, 2, 180, 380, WATER.d);
  });
  // fins on the outside of the turn: the tail and the two on its back
  shape(k, c, [[23.1, 47], [13.6, 48.6], [20.6, 42.4], [22.6, 35.4], [26.4, 43]]);
  shape(k, c, [at(292, R + 4), at(346, R + 4), at(4, R + 16.5)]);
  shape(k, c, [at(50, R + 1), at(74, R + 1), at(84, R + 8)]);
  const rad = (t: number): number => (t < 0.12 ? 6.6 + (t / 0.12) * 0.6 : 7.2 - ((t - 0.12) / 0.88) * 4.7);
  p.part(c, () => {
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const [x, y] = at(250 + 240 * t, R);
      p.oval(x, y, rad(t), rad(t), c.m);
    }
    p.poly([[26.4, 16.4], [15.4, 25.6], [31, 29.4]], c.m);
    p.bevel(c, 2);
    p.masked(() => {
      // pale on the inside of the turn
      if (!k.back) for (let i = 4; i <= 60; i++) {
        const t = i / 60;
        const [x, y] = at(250 + 240 * t, R - rad(t) * 0.62);
        p.oval(x, y, rad(t) * 0.5, rad(t) * 0.5, w.m);
      }
      if (k.small) return;
      for (const d of [280, 287, 294]) p.line(...at(d, R + 0.5), ...at(d + 3, R + 5), c.d);
      // the scratch
      for (const d of [350, 358, 366]) p.line(...at(d, R - 1), ...at(d + 9, R + 4.5), red.m);
    });
  });
  if (!k.back) {
    p.part(null, () => p.poly([[18.6, 26.2], [28.8, 28.4], [27.8, 32.4], [21.4, 30.4]], red.d));
    teeth(k, 18.6, 26.2, 28.6, 28.6, 5, -0.2, 1, 2.2);
  }
  // the near fin, inside the turn
  shape(k, c, [at(278, R - 3.5), at(303, R - 3), at(322, R - 10.5)]);
  eyeAt(k, 25.4, 22, 'angry', 0.85);
};

/** Maelshark: straight up out of the whirlpool it made, jaws open, with the sea still wound round it */
const maelshark: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const red = k.c3;
  const sea = WATER;
  shadow(k, 27);
  // one turn of the water: the half behind (front = false) or the half in front of the body
  const turn = (x: number, y: number, rx: number, ry: number, th: number, front: boolean): void => {
    const pts: [number, number][] = [];
    const a0 = front ? 0 : 180;
    for (let i = 0; i <= 10; i++) pts.push([x + Math.cos((a0 + i * 18) * RAD) * rx, y + Math.sin((a0 + i * 18) * RAD) * ry]);
    for (let i = 10; i >= 0; i--) pts.push([x + Math.cos((a0 + i * 18) * RAD) * (rx - th * 0.4), y + Math.sin((a0 + i * 18) * RAD) * ry - (front ? th : -th)]);
    shape(k, sea, pts, () => {
      if (!k.small) arc(k, x, y - (front ? th * 0.6 : -th * 0.6), rx - 2, a0 + 25, a0 + 110, sea.l, ry);
    });
  };
  // the whirlpool
  p.part(sea, () => {
    p.oval(32, 55, 28, 4.8, sea.m);
    p.masked(() => {
      p.oval(32, 55.6, 22, 3.2, sea.d);
      p.oval(33, 55.8, 12, 2, sea.o);
      if (k.small) return;
      arc(k, 32, 55, 25, 190, 300, sea.l, 3.6);
      arc(k, 32, 55.4, 17, 20, 150, sea.l, 2.6);
      arc(k, 33, 55.6, 9, 200, 330, sea.m, 1.6);
    });
  });
  turn(35, 46.5, 16, 3.4, 3, false);
  turn(37, 39.5, 11.5, 2.8, 2.6, false);
  // far fin, the fin on its back
  shape(k, far, [[41, 33], [57, 31], [60, 35], [52, 38], [42, 40]]);
  if (!k.back) shape(k, c, [[40, 23], [54, 14], [49, 34]]);
  p.part(c, () => {
    p.curve(38, 52, 44, 34, 30, 20, 7.8, 8.6, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      if (!k.back) p.curve(33.5, 52, 37.5, 37, 25.5, 27, 4.2, 4.6, w.m);
      if (k.small) return;
      for (const [x, y] of [[36, 24], [38.5, 26], [40.5, 28.5]] as [number, number][]) p.line(x, y, x - 3.4, y + 4.4, c.o);
      // old wounds
      p.line(40, 35, 45, 41, red.m);
      p.line(38, 37, 43, 43, red.m);
      p.line(43, 33.5, 46.5, 38, red.m);
    });
  });
  if (k.back) shape(k, c, [[34, 24], [36, 9], [43, 31]]);
  turn(37, 39.5, 11.5, 2.8, 2.6, true);
  turn(35, 46.5, 16, 3.4, 3, true);
  // the near lip of the pool closes over it
  p.part(sea, () => {
    const lip: [number, number][] = [];
    for (let i = 0; i <= 12; i++) lip.push([32 + Math.cos(i * 15 * RAD) * 28, 55 + Math.sin(i * 15 * RAD) * 4.8]);
    for (let i = 12; i >= 0; i--) lip.push([32 + Math.cos(i * 15 * RAD) * 28, 55 - Math.sin(i * 15 * RAD) * 1.4]);
    p.poly(lip, sea.m);
    p.masked(() => {
      p.oval(32, 57.4, 22, 1.6, sea.d);
      arc(k, 32, 55, 25, 30, 150, sea.l, 3.4);
      if (!k.small) for (const x of [29, 32, 35, 38, 41, 44, 47]) p.dot(x, 53.6 + (x % 2) * 0.6, WHITEC);
    });
  }, 'outer');
  // near fin, thrown wide
  shape(k, c, [[29, 31], [12, 37], [8, 42], [20, 42], [31, 38.5]]);
  // the inside of the mouth, the lower jaw, the head and the snout over it
  p.part(red.o, () => {
    p.poly([[28, 23], [14, 11], [9.5, 27], [20, 31.5], [28, 29]], red.d);
    p.poly([[24, 24], [15, 17], [13, 26.5], [23, 28]], mix(red.d, BLACK, 0.5));
  });
  arm(k, w, 27, 29, 12.5, 29.5, 3.6, 2);
  teeth(k, 24.5, 26.6, 12, 27.6, 5, 0.05, -1, 3);
  p.part(c, () => {
    p.ball(29, 19.5, 8.6, 8.2, c);
    p.limb(26, 16.5, 11, 6.5, 5.6, 2.2, c.m);
    p.bevel(c);
    if (!k.small) p.masked(() => {
      p.dot(12.5, 8.4, BLACK);
      p.line(31, 13, 35, 17, red.m);
    });
  });
  teeth(k, 26, 22.6, 10.4, 9.6, 7, -0.62, 0.78, 3);
  eyeAt(k, 26.6, 16.8, 'fierce', 0.8);
  motes(k, sea.l, [[6, 47], [10, 50], [57, 46], [60, 50], [3, 52], [21, 36], [50, 26]]);
  motes(k, WHITEC, [[8, 45], [55, 49], [18, 49]]);
};

// ------------------------------------------------------------------ Tasmanian devil x wildfire

const EAR = ramp('#e88878');

/** a spark: four points and a white-hot middle */
function spark(k: K, x: number, y: number, r: number): void {
  if (k.small && r < 2.4) return;
  k.p.part(FLAME.o, () => {
    k.p.poly([[x - r, y], [x - 0.7, y - 0.7], [x, y - r], [x + 0.7, y - 0.7], [x + r, y], [x + 0.7, y + 0.7], [x, y + r], [x - 0.7, y + 0.7]], FLAME.m);
    k.p.oval(x, y, r * 0.42, r * 0.42, FLAME.l);
  });
}

/** Sootwhelp: sat down hard by its own sneeze, paws in the air, and thrilled with the sparks it made */
const sootwhelp: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const fire = k.c3;
  shadow(k, 13);
  // a thick tail with an ember for a tip
  arm(k, far, 40, 53, 50.5, 50.5, 3.4, 2.5);
  p.part(fire, () => {
    p.ball(52, 50, 2.5, 2.5, fire);
    p.masked(() => p.dot(51.4, 49.4, FLAME.l));
  });
  paw(k, 24.5, 57.2, 4.4, 2.3, c);
  paw(k, 39.5, 57.2, 4.4, 2.3, c);
  p.part(c, () => {
    p.ball(32, 49.5, 10, 8, c);
    if (!k.back) p.masked(() => {
      // the white bar across the chest
      p.oval(32, 48.4, 7.4, 3.4, w.m);
      p.oval(32, 46.4, 8, 2.8, c.m);
    });
  });
  arm(k, c, 24.5, 47, 18.5, 42.5, 2.6, 2.4);
  arm(k, c, 39.5, 47, 45.5, 42.5, 2.6, 2.4);
  for (const s of [-1, 1]) p.part(c, () => {
    p.ball(32 + s * 9.4, 28.6, 4.6, 4.8, c);
    if (!k.back) p.masked(() => p.oval(32 + s * 9.4, 29, 3, 3.2, EAR.m));
  });
  p.part(c, () => {
    p.ball(32, 36.5, 11.6, 9, c);
    // a broad muzzle
    if (!k.back) p.masked(() => {
      p.oval(32, 40.6, 6.4, 4, mix(c.m, w.m, 0.34));
      p.oval(32, 38.4, 2.2, 1.5, EAR.m);
      p.oval(32, 42, 2.2, 1.6, BLACK);
      p.oval(32, 42.5, 1.3, 0.8, fire.m);
    });
  });
  face(k, 32, 34.6, 5.6, 0.9, -99);
  if (k.back) return;
  if (!k.small) p.part(null, () => {
    for (const s of [-1, 1]) {
      p.line(32 + s * 6.5, 40, 32 + s * 12.5, 38.6, w.d);
      p.line(32 + s * 6.5, 41.6, 32 + s * 12.5, 42.4, w.d);
    }
  });
  // the sneeze
  spark(k, 20.5, 46.5, 2.8);
  spark(k, 12.5, 39, 2.2);
  spark(k, 11, 49, 1.8);
  spark(k, 44, 46, 2.2);
  spark(k, 52, 39.5, 1.8);
  motes(k, FLAME.m, [[16, 43], [7, 44], [16, 52], [6, 35], [48, 43], [56, 44], [25, 51]]);
  motes(k, FLAME.l, [[9, 41], [17, 36], [54, 35], [48, 50]]);
};

/** Blazedevil: braced on all fours with its head thrown up, screaming, and the grass in front of it already alight */
const blazedevil: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const fire = k.c3;
  const hot: Ramp = { o: fire.o, d: fire.d, m: fire.m, l: FLAME.l };
  shadow(k, 21);
  // what the scream has started
  flame(k, 6.5, 58.6, 2.6, 7, -1, hot);
  flame(k, 12.5, 58.8, 2, 4.4, 1, hot);
  // the tail, up and burning at the tip
  bend(k, c, 50, 42, 59, 42, 57.5, 31, 3.2, 1.9);
  flame(k, 57.5, 31.5, 3.2, 9.5, 1.5, hot);
  arm(k, far, 28, 49, 24.5, 55, 3, 2.6);
  paw(k, 23, 57.3, 3.8, 2.1, far);
  arm(k, far, 47, 49, 50, 55, 3, 2.6);
  paw(k, 50, 57.3, 3.8, 2.1, far);
  p.part(c, () => {
    p.limb(28, 43, 45.5, 44, 8.6, 7.6, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      if (!k.back) p.oval(21.5, 45, 3.6, 6.5, w.m);
      p.oval(50.5, 40.5, 2.6, 4.4, w.m);
    });
  });
  arm(k, c, 32, 49.5, 30.5, 55.5, 3.3, 2.9);
  paw(k, 29, 57.3, 4.2, 2.2, c, true);
  arm(k, c, 43.5, 49.5, 43, 55.5, 3.4, 3);
  paw(k, 41.5, 57.3, 4.2, 2.2, c, true);
  arm(k, c, 26, 39, 22.5, 31.5, 6.6, 6.4, 'outer');
  // the far ear, the inside of the mouth, the jaw
  p.part(far, () => p.ball(21.5, 21.8, 3.2, 3.2, far));
  p.part(fire.o, () => {
    p.poly([[23, 30], [10.5, 23], [12, 41], [21, 37]], fire.d);
    p.poly([[20, 30.6], [12.6, 27], [13.6, 37.6], [19.6, 35]], fire.m);
    p.poly([[18.4, 31.6], [15, 30.2], [15.4, 34.6], [18.4, 33.6]], FLAME.l);
  });
  arm(k, c, 21.5, 36.8, 12.5, 41.2, 3.3, 2.5);
  teeth(k, 19.5, 34.4, 11.4, 38.4, 4, -0.43, -0.9, 2.6);
  p.part(c, () => {
    p.ball(22.5, 29.5, 7.6, 7, c);
    p.limb(20, 27, 11, 21.4, 4.6, 3.1, c.m);
    p.bevel(c);
    if (!k.back) p.masked(() => p.oval(9, 20, 1.7, 1.5, EAR.m));
  });
  teeth(k, 19, 30.6, 10, 24.8, 4, -0.54, 0.84, 2.6);
  p.part(c, () => {
    p.ball(27, 22.6, 3.9, 3.9, c);
    if (!k.back) p.masked(() => p.oval(26.6, 23, 2.2, 2.4, EAR.m));
  });
  eyeAt(k, 21.4, 27.2, 'angry', 0.8);
  if (!k.small && !k.back) p.part(null, () => {
    arc(k, 13, 31, 11.5, 150, 205, fire.m);
    arc(k, 13, 31, 15.5, 158, 200, fire.d);
  });
  motes(k, FLAME.m, [[52, 23], [61, 26], [3, 49], [10, 50], [16, 54]]);
};

/** Infernodevil: coming straight at you with its head down, and everything behind its shoulders is the fire */
const infernodevil: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const fire = k.c3;
  const deep: Ramp = { o: fire.o, d: fire.d, m: fire.d, l: fire.m };
  const hot: Ramp = { o: fire.d, d: fire.m, m: fire.m, l: FLAME.l };
  shadow(k, 25);
  const blaze = (): void => {
    flame(k, 9.5, 47, 6, 19, -4, deep);
    flame(k, 55, 47, 6, 21, 4, deep);
    flame(k, 31, 40, 12, 36, 3, deep);
    flame(k, 19, 44, 8.5, 29, -5, hot);
    flame(k, 45.5, 44, 8.5, 31, 5, hot);
    flame(k, 32.5, 40, 7.5, 24, -2, hot);
  };
  const legs = (): void => {
    arm(k, c, 18.5, 46, 14.5, 54.5, 4.2, 3.6);
    paw(k, 13, 57, 5.2, 2.5, c, true);
    arm(k, c, 45.5, 45, 51, 49.5, 4.2, 3.6);
    paw(k, 52.5, 51.6, 4.8, 2.8, c, true);
  };
  const torso = (): void => p.part(c, () => {
    p.ball(32, 42.5, 16.5, 11.5, c);
    p.masked(() => {
      // where the fur is catching
      p.oval(32, 31.5, 15, 2.6, fire.d);
      if (!k.small) for (const [x, y] of [[20, 34], [26, 33.5], [38, 33.5], [44, 34.5], [16, 37], [48, 37]] as [number, number][]) p.poly([[x - 1.6, y - 2], [x + 1.6, y - 2], [x, y + 2.6]], fire.m);
    });
  });
  const skull = (): void => {
    for (const s of [-1, 1]) p.part(c, () => {
      p.ball(31 + s * 10.4, 32.6, 4.8, 4.8, c);
      if (!k.back) p.masked(() => p.oval(31 + s * 10.4, 33.2, 2.9, 3.1, fire.m));
    });
    // the jaw, dropped as far as a devil's goes
    if (!k.back) p.part(c, () => p.ball(31, 50.6, 7.6, 4.6, c));
    p.part(c, () => {
      p.ball(31, 40.6, 12, 9.4, c);
      if (!k.back) p.masked(() => {
        p.oval(31, 44.6, 8.4, 4.4, mix(c.m, w.m, 0.22));
        p.oval(31, 41.6, 2.4, 1.6, EAR.m);
      });
    });
    if (k.back) return;
    p.part(null, () => {
      p.poly([[23.6, 45.2], [38.4, 45.2], [37, 53], [25, 53]], BLACK);
      p.poly([[26, 47.6], [36, 47.6], [35, 52.4], [27, 52.4]], fire.d);
      p.oval(31, 51, 3.4, 1.6, fire.m);
      p.oval(31, 51.4, 1.6, 0.8, FLAME.l);
    });
    teeth(k, 24, 45.2, 38, 45.2, 5, 0, 1, 2.8);
    teeth(k, 25.6, 53, 36.4, 53, 4, 0, -1, 2.4);
    face(k, 31, 38, 5.8, 0.95, -99);
  };
  if (k.back) {
    skull();
    legs();
    torso();
    blaze();
  } else {
    blaze();
    legs();
    torso();
    // the nearest flames stand on its shoulders
    flame(k, 14.5, 38, 4, 11, -3, hot);
    flame(k, 49, 38, 4, 12, 3, hot);
    skull();
  }
  motes(k, FLAME.l, [[6, 22], [58, 18], [24, 6], [42, 8], [3, 34], [61, 31]]);
  motes(k, fire.m, [[12, 16], [52, 12], [36, 3], [60, 24]]);
};

// ------------------------------------------------------------------ honey badger x wrath

/**
 * Fur standing on end along a line (drawn left to right over the top of the animal): a saw-edged strip, r at the
 * roots and `tip` at the points. len is how far the points stand out, lean pushes them along the line.
 */
function hackles(k: K, r: Ramp, tip: Col, line: [number, number][], len: (t: number) => number, lean = 0.5, step = 3.4): void {
  // walk the line in even steps
  const pts: [number, number][] = [line[0]!];
  let left = step;
  for (let i = 1; i < line.length; i++) {
    const [x0, y0] = line[i - 1]!;
    const [x1, y1] = line[i]!;
    const d = Math.hypot(x1 - x0, y1 - y0);
    let at = left;
    while (at <= d) {
      pts.push([x0 + ((x1 - x0) * at) / d, y0 + ((y1 - y0) * at) / d]);
      at += step;
    }
    left = at - d;
  }
  const edge: [number, number][] = [];
  const tips: [number, number][] = [];
  const inner: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i]!;
    const [nx, ny] = pts[Math.min(pts.length - 1, i + 1)]!;
    const [px, py] = pts[Math.max(0, i - 1)]!;
    const d = Math.hypot(nx - px, ny - py) || 1;
    const ux = (nx - px) / d;
    const uy = (ny - py) / d;
    edge.push([x, y]);
    inner.push([x - uy * 3.5, y + ux * 3.5]);
    if (i === pts.length - 1) break;
    const h = len((i + 0.5) / (pts.length - 1)) * (i % 2 ? 0.8 : 1);
    const t: [number, number] = [(x + nx) / 2 + uy * h + ux * h * lean, (y + ny) / 2 - ux * h + uy * h * lean];
    edge.push(t);
    tips.push(t);
  }
  shape(k, r, [...edge, ...inner.reverse()], () => {
    for (const [x, y] of tips) k.p.oval(x, y, 2.5, 2.5, tip);
  });
}

/** Spitekit: hunched over its grudge with its head sunk between its shoulders, hackles up, not speaking to you */
const spitekit: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const red = k.c3;
  shadow(k, 15);
  // the tail, stiff with temper
  p.part(c, () => {
    p.limb(46.5, 50, 54, 43.5, 3.3, 2.4, c.m);
    p.bevel(c);
    p.masked(() => p.limb(48.4, 49.4, 55.6, 42.6, 1.8, 1.7, w.m));
  });
  hackles(k, w, red.m, [[25, 31.6], [31, 32.4], [38, 34], [44.5, 37.5], [48, 43], [49, 47.5]], () => 4, 0.5, 4.5);
  p.part(c, () => {
    p.ball(36.5, 46.5, 12, 10.5, c);
    p.masked(() => {
      // the pale mantle every honey badger wears from its crown to its tail
      p.oval(39, 39.6, 12.5, 7.4, w.m);
      p.oval(36, 38, 7, 3.2, w.l);
    });
  });
  paw(k, 39.5, 57.3, 5.6, 2.2, c);
  arm(k, c, 27.5, 49, 25, 55.2, 2.9, 2.6);
  paw(k, 23.8, 57.3, 3.9, 2, c, true);
  p.part(c, () => {
    p.ball(23, 38.5, 8.8, 7.4, c);
    p.limb(18, 41, 13.6, 42.6, 3.6, 2.9, c.m);
    p.bevel(c);
    p.masked(() => {
      p.oval(26, 32.6, 9.4, 4.6, w.m);
      if (!k.back) p.oval(11.6, 41.8, 1.6, 1.4, BLACK);
    });
  });
  p.part(c, () => p.ball(28.6, 37.4, 2.1, 2.3, c));
  if (!k.back && !k.small) p.part(null, () => {
    p.line(13.6, 45.6, 18.4, 44.8, BLACK);
    p.dot(15, 46.4, WHITEC);
  });
  eyeAt(k, 19.6, 37.8, 'angry', 0.9);
};

/** Wrathbadger: off the ground and at your throat, claws first, its mantle streaming behind it red at every tip */
const wrathbadger: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const red = k.c3;
  shadow(k, 20);
  // a short brush of a tail
  p.part(c, () => {
    p.limb(49, 42, 57.5, 37.5, 3.3, 2.5, c.m);
    p.bevel(c);
    p.masked(() => p.limb(49.6, 40.2, 58, 35.8, 1.9, 1.8, w.m));
  });
  // the far legs: one reaching, one still pushing
  arm(k, far, 42.5, 47, 42, 55, 4, 3.2);
  paw(k, 40.6, 57.3, 4.6, 2.1, far, true);
  arm(k, far, 25, 30.5, 13, 29.5, 3.5, 2.9);
  claws(k, 10.4, 29.4, -1, 0.1, 2.6, 4.6);
  // the mantle, every hair of it on end: white at the root, red where the temper gets out
  hackles(k, w, red.m, [[17.5, 14.6], [22, 14], [27, 17], [33, 21.5], [39, 26.5], [45, 31.5], [50, 36.5], [52.5, 41]], (t) => 4.6 + Math.sin(t * Math.PI) * 3.4, 0.7, 4.7);
  p.part(c, () => {
    p.limb(45, 44, 27, 29.5, 8, 8.4, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      p.limb(49, 40, 30, 24.6, 5, 5.2, w.m);
      p.limb(44, 33.4, 34, 25.4, 2, 2.2, w.l);
      if (k.small) return;
      // what the lion left
      p.line(26.5, 34.5, 31, 39, red.m);
      p.line(29.5, 34, 34, 38.6, red.m);
      p.line(33, 35, 36.4, 38.6, red.m);
    });
  });
  // the near hind leg, at full stretch
  arm(k, c, 45.5, 46, 51.5, 52, 5, 3.5, 'outer');
  arm(k, c, 51.5, 52, 55.5, 56, 3.1, 2.6);
  paw(k, 57.4, 57.4, 4, 2, c, true);
  // the head: the mouth, the jaw, then a flat skull with the mantle over its crown
  p.part(red.o, () => {
    p.poly([[19, 22], [9.6, 17.6], [10.6, 26.4], [18, 27.6]], red.d);
    p.poly([[16.6, 22.6], [12, 21], [12.6, 25.2], [16.6, 26]], mix(red.d, BLACK, 0.55));
  });
  arm(k, c, 19.5, 27, 12, 26.6, 2.5, 1.7);
  teeth(k, 17, 25.4, 11, 25.2, 3, 0, -1, 2);
  p.part(c, () => {
    p.ball(20.5, 22.5, 7.6, 6.8, c);
    p.limb(17, 20.6, 10.6, 16, 3.7, 2.7, c.m);
    p.bevel(c);
    p.masked(() => {
      p.limb(18.5, 15.6, 28, 23.4, 3.2, 3.4, w.m);
      if (!k.back) p.oval(9.2, 15, 1.6, 1.4, BLACK);
    });
  });
  p.part(c, () => p.ball(24.4, 23.4, 1.9, 2.1, c));
  teeth(k, 16.6, 22.4, 9.8, 18.6, 4, -0.5, 0.86, 2.2);
  eyeAt(k, 17.6, 20.6, 'fierce', 0.75);
  // the near foreleg and what is on the end of it
  arm(k, c, 29, 34.5, 17.5, 39.5, 4.1, 3.5);
  p.part(c, () => p.ball(15.6, 40.4, 3.8, 3.4, c));
  claws(k, 12.4, 41, -1, 0.35, 2.8, 5.4);
};

// ------------------------------------------------------------------ mandrill x volcanic ash

/** Ashmandrill: one fist has just come down and the ground is smoking; the other is already up for the next */
const ashmandrill: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const red = k.c3;
  const skin = ramp(mix(c.m, BLACK, 0.5));
  const ember = ramp('#f0962c');
  const plume = ramp(mix(c.m, w.m, 0.55));
  shadow(k, 25);
  // the ground it has just hit
  if (!k.small) p.part(null, () => {
    p.line(11, 59.4, 3, 60.4, skin.o);
    p.line(11, 59.4, 18, 60.6, skin.o);
    p.line(6, 60, 4.6, 58.4, skin.o);
    p.dot(8, 60, red.m);
    p.dot(14.6, 60, red.m);
  });
  if (!k.small) p.part(null, () => {
    for (const [x, y] of [[4.6, 56], [8.6, 53], [1.8, 52]] as [number, number][]) {
      p.line(x, y, x - 1.2, y - 3.4, c.d);
      p.line(x - 1.2, y - 3.4, x + 0.8, y - 6.8, c.d);
      p.line(x + 0.8, y - 6.8, x - 0.4, y - 9.6, c.m);
    }
  });
  // the arm that is up
  arm(k, far, 44, 35, 54.5, 29.5, 4.6, 4);
  arm(k, c, 54.5, 29.5, 56, 15, 4.2, 3.8);
  p.part(skin, () => p.ball(56.2, 11.6, 5, 4.7, skin));
  if (!k.small) p.part(null, () => {
    p.line(53.6, 13.6, 58.6, 13.6, skin.o);
    p.line(56, 9, 56, 13, skin.o);
  });
  // squatting on short legs
  paw(k, 22, 57.1, 5.8, 2.5, skin);
  paw(k, 42.5, 57.1, 5.8, 2.5, skin);
  p.part(c, () => p.ball(22.5, 50.5, 6.6, 6, c));
  p.part(c, () => p.ball(42, 50.5, 6.6, 6, c));
  p.part(c, () => {
    p.ball(32, 44.5, 12.5, 10.5, c);
    p.masked(() => {
      if (!k.back) {
        p.oval(32, 47.5, 7.4, 7, w.m);
        p.oval(31, 46, 4.6, 4.4, w.l);
      } else {
        // what a mandrill shows you as it leaves
        p.oval(32, 51, 5.6, 3.6, red.m);
        p.oval(32, 50.4, 3.4, 1.8, red.l);
        p.line(32, 49, 32, 54, red.d);
      }
    });
  });
  // the arm that is down, on its knuckles
  arm(k, c, 21, 37, 12, 52, 4.8, 4.2);
  p.part(skin, () => p.ball(11.2, 55.4, 4.8, 3.6, skin));
  // the mane: a cloud of ash, still rising off the top of it
  fluff(k, c, [[32, 21, 13], [20, 25, 8.6], [44, 25, 8.6], [17.5, 34, 7], [46.5, 34, 7], [24.5, 13.5, 7], [39.5, 13, 7.4], [32, 11.6, 6.8], [23, 40, 5.4], [41, 40, 5.4]]);
  fluff(k, plume, [[36, 8.6, 4.6], [41.5, 6, 3.8], [46.4, 4.4, 2.8], [50.4, 3.4, 1.9]], 'outer');
  fluff(k, plume, [[24, 8.6, 3.2], [20.4, 6, 2.2]], 'outer');
  if (k.back) {
    fluff(k, c, [[32, 24, 8.6], [27, 31, 6.4], [37, 31, 6.4], [32, 34, 5]], 'outer');
    motes(k, w.l, [[8, 20], [56, 26], [12, 9], [53, 1.6], [60, 38]]);
    return;
  }
  // a beard the colour of what is under the ash
  shape(k, ember, [[27, 33], [37, 33], [35.6, 39.6], [32, 44.6], [28.4, 39.6]], () => p.poly([[30.4, 34], [33.6, 34], [32, 41]], ember.l));
  // the face: ridged cheeks either side of a nose as red as a vent
  p.part(skin, () => {
    p.ball(32, 25, 7.8, 10.4, skin);
    p.masked(() => {
      for (const s of [-1, 1]) {
        p.oval(32 + s * 4.2, 27.6, 2.5, 5.6, w.m);
        if (k.small) continue;
        p.line(32 + s * 3, 24, 32 + s * 6, 26, w.d);
        p.line(32 + s * 2.6, 27, 32 + s * 6.2, 29.4, w.d);
        p.line(32 + s * 2.8, 30.4, 32 + s * 5.6, 32.4, w.d);
      }
      p.poly([[30.8, 20], [33.2, 20], [34, 30], [35.4, 32.6], [32, 34.4], [28.6, 32.6], [30, 30]], red.m);
      p.line(31.4, 20.6, 31.4, 31, red.l);
      p.line(32.2, 22, 32.2, 30, FLAME.l);
      p.dot(30.6, 32.4, red.o);
      p.dot(33.4, 32.4, red.o);
      // the mouth, and the tips of two long teeth
      p.line(28.6, 35.4, 35.4, 35.4, BLACK);
      p.poly([[29, 35.4], [30.6, 35.4], [29.8, 38]], WHITEC);
      p.poly([[33.4, 35.4], [35, 35.4], [34.2, 38]], WHITEC);
      p.poly([[25, 16.4], [39, 16.4], [38.4, 19.2], [32, 20.4], [25.6, 19.2]], skin.d);
    });
  });
  face(k, 32, 21, 3.5, 0.72, -99);
  motes(k, w.l, [[8, 20], [56, 26], [12, 9], [53, 1.6], [60, 38], [2, 39], [10, 42]]);
};

// ------------------------------------------------------------------ sabre-toothed cat x ice

/** Glaciersaber: stalking down off the ice with its head low and its mouth open, a mane of ice blades behind its skull */
const glaciersaber: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const blue = k.c3;
  const ice: Ramp = { o: blue.o, d: blue.m, m: blue.l, l: WHITEC };
  const farIce: Ramp = { o: blue.o, d: blue.d, m: blue.m, l: blue.l };
  // a blade of ice from (x, y) to its point, wd wide at the root
  const blade = (r: Ramp, x: number, y: number, tx: number, ty: number, wd: number): void => {
    const d = Math.hypot(tx - x, ty - y) || 1;
    const nx = (-(ty - y) / d) * wd;
    const ny = ((tx - x) / d) * wd;
    const mx = x + (tx - x) * 0.55;
    const my = y + (ty - y) * 0.55;
    shape(k, r, [[x - nx, y - ny], [mx - nx * 0.9, my - ny * 0.9], [tx, ty], [mx + nx * 0.9, my + ny * 0.9], [x + nx, y + ny]], () => {
      p.poly([[x, y], [tx, ty], [mx + nx * 0.9, my + ny * 0.9], [x + nx, y + ny]], r.d);
    });
  };
  shadow(k, 26);
  // a bobbed tail, iced at the tip
  arm(k, c, 53, 39, 58, 35.6, 2.8, 2.1);
  blade(ice, 58, 35.4, 62.4, 30, 1.5);
  blade(ice, 58.4, 36, 63, 36, 1.2);
  // the far legs: one reaching forward
  arm(k, far, 23, 45, 15.5, 52, 3.7, 2.9);
  arm(k, far, 15.5, 52, 14, 55.5, 2.9, 2.6);
  paw(k, 12.5, 57.2, 4.7, 2.2, far, true);
  arm(k, far, 46, 46, 42.6, 52, 3.6, 2.7);
  arm(k, far, 42.6, 52, 42, 55.6, 2.6, 2.4);
  paw(k, 40.6, 57.3, 4.3, 2.1, far);
  // the mane: blades of ice standing back from its neck
  blade(farIce, 21, 24, 27, 9.5, 2.2);
  blade(farIce, 26, 30, 43.5, 22, 2.4);
  blade(ice, 23.5, 25, 33, 8, 2.6);
  blade(ice, 25, 27, 39.5, 13.5, 2.8);
  blade(ice, 26.5, 31, 42, 29, 2.2);
  p.part(c, () => {
    p.limb(28, 39.4, 46.5, 41.5, 10, 7.4, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      if (!k.back) {
        p.oval(31, 49.6, 9, 2.6, w.m);
        p.oval(24, 44, 3.6, 6, w.m);
      }
      if (k.small) return;
      // crevasses in its coat
      for (const [x0, y0, x1, y1] of [[34.5, 31.4, 36.5, 37], [39, 33, 40.6, 38], [45.6, 36, 47.4, 41.4], [50, 37, 51.6, 42]] as [number, number, number, number][]) p.line(x0, y0, x1, y1, blue.m);
    });
  });
  // the near hind leg, hock back
  p.part(c, () => p.ball(47.6, 43.4, 7.2, 7.8, c), 'outer');
  arm(k, c, 49.6, 48, 52.4, 52.6, 3.5, 2.7, 'outer');
  arm(k, c, 52.4, 52.6, 49, 56, 2.7, 2.4);
  paw(k, 47.4, 57.3, 4.9, 2.2, c, true);
  // the near foreleg: heavy, planted
  arm(k, c, 27.5, 45, 29, 51.5, 4.4, 3.5, 'outer');
  arm(k, c, 29, 51.5, 28.4, 55.6, 3.4, 3.1);
  paw(k, 27, 57.3, 5.7, 2.4, c, true);
  arm(k, c, 25, 35, 18.5, 30, 7.6, 6.6, 'outer');
  // the mouth, the lower jaw, the far fang
  p.part(blue.o, () => {
    p.poly([[18.5, 30.6], [6.6, 31.6], [9, 42], [17.6, 38.4]], mix(blue.o, hex('#a02840'), 0.6));
    p.poly([[16, 32.6], [10.4, 33.4], [11.4, 39], [16, 37]], mix(blue.o, BLACK, 0.5));
  });
  arm(k, c, 18, 37.4, 10.4, 42.6, 2.9, 2.1);
  blade(farIce, 5.8, 31.4, 5.6, 45, 1.3);
  p.part(c, () => {
    p.ball(17, 26, 7.8, 7, c);
    p.limb(13.4, 27.6, 9.4, 28.4, 4.9, 4.4, c.m);
    p.bevel(c);
    if (!k.back) p.masked(() => {
      p.oval(5.6, 26.4, 1.6, 1.5, blue.o);
      p.oval(9.6, 31.8, 4.6, 1.5, w.m);
      if (!k.small) for (const [x, y] of [[8, 29.4], [10.4, 30], [9, 28]] as [number, number][]) p.dot(x, y, c.d);
    });
  });
  // a cheek tuft, and the fang: blue ice, as long as a forearm
  shape(k, c, [[19.6, 29.6], [25, 31.6], [22.4, 33.4], [24, 37], [19, 35.4]], undefined, 'outer');
  shape(k, ice, [[9.4, 31.2], [12.8, 31.2], [12.8, 38], [11.8, 44.6], [10.2, 50.4], [9.8, 40]], () => {
    p.poly([[11.4, 31.2], [12.8, 31.2], [12.8, 38], [11.8, 44.6], [10.2, 50.4]], blue.m);
  });
  // round ears, laid back
  p.part(far, () => p.ball(17.6, 19.4, 2.6, 2.6, far));
  p.part(c, () => {
    p.ball(22, 20.4, 3.2, 3.2, c);
    if (!k.back) p.masked(() => p.oval(21.6, 20.8, 1.7, 1.9, blue.m));
  });
  eyeAt(k, 15.2, 24.4, 'fierce', 0.85);
  // its breath, and the frost where it treads
  motes(k, WHITEC, [[2.6, 35.6], [1.4, 39], [4, 43], [2, 46.4], [5, 37.6], [50, 22], [56, 26]]);
  if (!k.small) p.part(null, () => {
    p.line(20, 59.6, 36, 59.6, blue.l);
    p.line(39, 60.4, 52, 60.4, blue.l);
    p.line(6, 60, 17, 60, blue.l);
  });
};

export const N_BERSERKER: Record<string, Plan> = {
  riptooth, frenzyfin, maelshark, sootwhelp, blazedevil, infernodevil, spitekit, wrathbadger, ashmandrill, glaciersaber,
};
