// Bodies of the 1.1.0 Nurturer families: spring water, dawn, moss, hearth and rain. One body to a form, young ones
// included.
import { BLACK, WHITEC, hex, mix, ramp, type Ramp } from '../raster';
import { face, paw, shadow, type K } from '../nixieparts';
import { BARK, arm, darker, eyeAt, fluff, shape, twinkle, type Plan } from './kit';
import { motes, webfoot } from './nkit';

/** clear water: a spring, a brook, dew */
const SPRING: Ramp = { o: hex('#3878a8'), d: hex('#68b0d8'), m: hex('#a0d8f0'), l: hex('#e8f8ff') };

/** blades of grass or waterweed standing on the ground: [x, height, lean] */
function grass(k: K, r: Ramp, blades: [number, number, number][], base = 59.4): void {
  k.p.part(r, () => {
    for (const [x, h, lean] of blades) k.p.poly([[x - 1.5, base], [x + 1.5, base], [x + lean, base - h]], r.m);
  });
}

/** a drop of water sitting on something */
function drop(k: K, x: number, y: number, r = 1.7): void {
  if (k.small) return;
  k.p.part(SPRING.o, () => {
    k.p.oval(x, y, r, r, SPRING.m);
    k.p.dot(x - 0.6, y - 0.6, WHITEC);
  });
}

/** Dewcalf: rolled up in the wet grass with its chin on its own tail, looking up at whoever found it */
const dewcalf: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const g = k.c3;
  shadow(k, 17);
  grass(k, darker(g), [[13, 10, -2], [17.5, 13, -1], [47, 12, 1], [52, 14, 3], [56, 8, 3]]);
  p.part(c, () => {
    p.ball(36, 44, 14.5, 13.5, c);
    if (!k.small) p.masked(() => {
      for (const [x, y] of [[40, 40], [45, 46], [36, 48], [31, 37]] as [number, number][]) p.oval(x, y, 1.6, 1.2, c.l);
    });
  });
  // the tail comes round the front
  p.part(c, () => {
    p.curve(48, 49, 47, 59, 34, 55.5, 3.8, 3.2, c.m);
    p.bevel(c);
    p.ball(29, 55, 6.4, 3.2, c);
  });
  shape(k, c, [[35, 45], [40, 47.5], [39.5, 52], [35.5, 53.5], [33, 50]]);
  p.part(c, () => p.ball(23.5, 42, 9, 8.2, c));
  if (!k.back) {
    p.part(w, () => p.ball(23, 47.6, 5.8, 3.7, w), 'outer');
    if (!k.small) p.part(null, () => {
      p.dot(21.4, 46.4, c.o);
      p.dot(24.6, 46.4, c.o);
      p.dot(19, 48.6, c.d);
      p.dot(27, 48.6, c.d);
      p.dot(23, 49.6, c.d);
    });
  }
  face(k, 23.4, 41, 4.3, 0.72, -99);
  drop(k, 33.5, 31, 1.8);
  drop(k, 41, 32.5, 1.5);
  drop(k, 47, 37, 1.7);
  twinkle(k, 38, 27, SPRING.l, 1.6);
  grass(k, g, [[14.5, 8, -2.5], [18, 5, 1], [45.5, 5, -1], [50, 8, 2], [54.5, 11, 3.5]]);
  drop(k, 58, 48, 1.3);
};

/** Brookcow: tipped nose-down to graze the bed of a stream, and the stream runs up its back and off its tail */
const brookcow: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const g = k.c3;
  const tum: Ramp = { ...c, m: mix(c.m, w.m, 0.45), l: mix(c.l, w.l, 0.6) };
  shadow(k, 22);
  grass(k, darker(g), [[3.5, 7, -1], [7, 10, 1], [36, 6, 1], [40, 9, 2], [45, 5, 1]]);
  arm(k, far, 29, 48, 31.5, 56.5, 3, 2.4);
  // the paddle of the tail, the barrel, the stream
  shape(k, c, [[50, 24], [48.5, 18], [51.5, 13.5], [57.5, 12], [62, 15], [62.5, 21], [60, 26], [55, 28], [52.5, 27]], () => {
    if (k.small) return;
    p.line(53, 24.5, 53, 16, c.d);
    p.line(54.5, 24.5, 58, 15.5, c.d);
    p.line(55.5, 25.5, 60.5, 20.5, c.d);
  });
  p.part(c, () => {
    p.limb(23, 43, 41, 33.5, 9.2, 8.4, c.m);
    p.limb(41, 33.5, 52.5, 25, 8.2, 2.6, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      if (!k.back) p.curve(18, 50.5, 30, 52, 46, 39, 2.6, 1.4, tum.m);
      if (!k.small) for (const [x, y] of [[33, 41], [39, 36.5], [27, 44.5], [45, 32]] as [number, number][]) p.oval(x, y, 1.6, 1.1, c.l);
    });
  }, 'outer');
  p.part(SPRING, () => {
    p.curve(17, 38.5, 26, 27, 40, 23.5, 1.6, 1.9, SPRING.m);
    for (const [x, y] of [[22, 33.5], [29, 28.5], [37, 25.5]] as [number, number][]) p.ball(x, y, 2.3, 2.1, SPRING);
    p.curve(40, 23.5, 46, 21, 49.5, 16, 1.9, 1.5, SPRING.m);
    p.curve(49.5, 16, 52, 10.5, 58.5, 10.6, 1.5, 1.2, SPRING.m);
    p.bevel(SPRING);
  });
  drop(k, 62, 10, 1.3);
  drop(k, 60.5, 5.5, 1.1);
  motes(k, SPRING.m, [[57, 5], [63, 15], [9, 35], [6, 40]]);
  p.part(c, () => p.ball(15, 47, 7.4, 6.8, c));
  if (!k.back) p.part(w, () => p.ball(11.5, 52.4, 5.4, 4.4, w), 'outer');
  if (!k.back && !k.small) p.part(null, () => {
    p.dot(8.4, 51, c.o);
    p.dot(9.4, 54.6, c.d);
    p.dot(12, 55.4, c.d);
  });
  eyeAt(k, 16, 45, k.a.eyes ?? 'happy', 0.85);
  arm(k, c, 24, 49.5, 21, 56.5, 3.4, 2.8);
  grass(k, g, [[2, 6, -1], [5.5, 8.5, -2], [38, 7, 1.5], [42.5, 5, -1], [48, 8, 2]]);
};

/** Wellmanatee: upright in the spring that came up under it, flippers open, the water rising on both sides */
const wellmanatee: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const g = k.c3;
  const tum: Ramp = { ...c, m: mix(c.m, w.m, 0.45), l: mix(c.l, w.l, 0.6) };
  shadow(k, 28);
  // the pool
  p.part(SPRING, () => {
    p.oval(32, 55, 28, 4.6, SPRING.m);
    p.bevel(SPRING);
  });
  // the water coming up
  for (const s of [-1, 1]) {
    p.part(SPRING, () => {
      p.curve(32 + s * 16, 54, 32 + s * 23, 4, 32 + s * 29, 34, 3.4, 2, SPRING.m);
      if (s < 0) p.curve(32 + s * 21, 54, 32 + s * 26, 30, 32 + s * 30, 45, 2.4, 1.6, SPRING.m);
      p.bevel(SPRING);
    });
    drop(k, 32 + s * 29.4, 39.5, 1.5);
    drop(k, 32 + s * 28.4, 44.5, 1.1);
  }
  motes(k, SPRING.l, [[2.5, 43], [61.5, 44], [5, 22], [59, 21], [12, 14], [52, 14]]);
  motes(k, SPRING.d, [[1.5, 49], [62.5, 50], [8, 18], [56, 17]]);
  // the paddle of its tail lies on the water in front
  if (!k.back) p.part(c, () => {
    p.limb(40, 53, 49, 52, 4.4, 2.2, c.m);
    p.bevel(c);
    p.ball(55.5, 50.4, 6.6, 5.8, c);
    if (!k.small) p.masked(() => {
      p.line(51.5, 51.5, 57.5, 46.5, c.d);
      p.line(52, 52.5, 60.5, 50.5, c.d);
      p.line(52, 53.5, 58, 55, c.d);
    });
  });
  // flippers, held open
  for (const s of [-1, 1]) {
    shape(k, c, [[32 + s * 10, 31], [32 + s * 19, 27.5], [32 + s * 25, 30], [32 + s * 26, 34.5], [32 + s * 21, 37.5], [32 + s * 12, 40]], () => {
      if (k.small) return;
      for (const d of [0, 2.2, 4.4]) p.dot(32 + s * 24.6, 31 + d * 0.7, c.o);
    });
  }
  p.part(c, () => {
    p.ball(32, 41, 14.6, 15.2, c);
    p.limb(32, 25, 32, 36, 9.6, 12.5, c.m);
    p.ball(32, 21.5, 10, 9.4, c);
    p.masked(() => {
      if (!k.back) {
        p.oval(32, 44, 8.6, 10.5, tum.m);
        p.oval(31, 42.5, 6.4, 8, tum.l);
      }
      if (!k.small) for (const [x, y] of [[24.5, 16.5], [28, 13.5], [37.5, 14], [41, 17.5], [20, 32], [45, 33], [22.5, 37]] as [number, number][]) p.oval(x, y, 1.5, 1.1, g.m);
    });
  });
  if (!k.back) {
    p.part(w, () => p.ball(32, 27.2, 7.6, 5.2, w), 'outer');
    if (!k.small) p.part(null, () => {
      p.dot(29.8, 24.8, c.o);
      p.dot(34.2, 24.8, c.o);
      p.line(30.5, 29.6, 33.5, 29.6, c.d);
      for (const [x, y] of [[26.4, 27.4], [37.6, 27.4], [28, 29.6], [36, 29.6]] as [number, number][]) p.dot(x, y, c.d);
    });
  }
  face(k, 32, 19.4, 6.4, 0.85, -99);
  // the water wells up round its middle
  fluff(k, SPRING, [[14, 55, 3.2], [20, 53.6, 3.6], [26.5, 55, 3], [33, 54.2, 3.4], [39.5, 55.4, 3]]);
  twinkle(k, 9, 34, SPRING.l, 1.8);
};

const BILL = ramp('#f08a48');
const LEG = ramp('#4c4c5c');

/** ripples on still water: [x0, x1, y] */
function ripples(k: K, lines: [number, number, number][]): void {
  if (k.small) return;
  k.p.part(null, () => {
    for (const [x0, x1, y] of lines) k.p.line(x0, y, x1, y, SPRING.d);
  });
}

/** Lumicygnet: out of the reeds at last, neck stretched up to the first light, which its down has caught */
const lumicygnet: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const sun = k.c3;
  const reed = ramp('#6c9468');
  const dark = ramp('#5c5c6c');
  shadow(k, 15);
  grass(k, darker(reed), [[45.5, 22, 3], [50.5, 30, 1], [55, 19, 4]]);
  ripples(k, [[10, 20, 58.6], [42, 55, 58.6], [18, 30, 60.4]]);
  shape(k, c, [[42, 46], [50.5, 40.5], [48.5, 50]]);
  p.part(c, () => {
    p.ball(35, 49.5, 8.8, 8, c);
    p.ball(41, 48.5, 6.4, 6.4, c);
    p.ball(28.5, 49, 7, 7.4, c);
    if (!k.back) p.masked(() => {
      p.oval(25.5, 50, 6.6, 7, sun.m);
      p.oval(25, 49.6, 5, 5.4, sun.l);
      p.oval(24.6, 49.2, 3, 3.4, w.m);
    });
  });
  // a stub of a wing, lifted
  shape(k, c, [[33, 46.5], [41, 41], [47, 42.5], [43.5, 46], [45, 48.5], [38.5, 50.5], [33.5, 51]]);
  arm(k, c, 28, 45, 25, 36, 4.4, 4, 'outer');
  // the down on its head stands up, and is lit
  p.part(c, () => {
    p.ball(24, 32.5, 6.6, 6.2, c);
    if (!k.back) p.masked(() => p.oval(20.6, 29.4, 3.4, 2.4, sun.l));
  });
  if (!k.back && !k.small) p.part(null, () => {
    p.line(17, 46.5, 14.5, 45.5, sun.m);
    p.line(16.4, 50.5, 13.4, 51, sun.m);
    p.line(18, 54.5, 15.6, 56.4, sun.m);
  });
  shape(k, dark, [[18.6, 32], [11.5, 33.4], [18.6, 36]]);
  eyeAt(k, 22.6, 31.8, k.a.eyes ?? 'sparkle', 0.62);
  motes(k, sun.m, [[14, 25], [10, 41], [16, 43.5], [7, 30]]);
  twinkle(k, 8.5, 22.5, sun.l, 2);
};

/** Dawnswan: on the water with its wings arched and its head thrown back, singing the sun up */
const dawnswan: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const rose = k.c2;
  const sun = k.c3;
  const quill = mix(c.d, rose.m, 0.5);
  shadow(k, 22);
  ripples(k, [[6, 18, 58.6], [50, 62, 58.6], [12, 26, 60.4], [40, 54, 60.4]]);
  shape(k, rose, [[29, 40], [32, 25], [40, 17.5], [50, 15], [58, 18], [54, 22], [47, 21.5], [37, 25], [30, 33]]);
  shape(k, c, [[47, 46], [59.5, 42], [56, 49.5], [50, 53]]);
  p.part(c, () => p.ball(36, 49.5, 15, 8, c));
  p.part(c, () => {
    p.curve(24, 47, 11, 40, 18.5, 30, 3.8, 3, c.m);
    p.curve(18.5, 30, 23.5, 23, 18.5, 18.5, 3, 2.7, c.m);
    p.bevel(c);
    p.ball(17, 17, 4.5, 4.1, c);
  }, 'outer');
  // the near wing: daybreak runs along it, gold at the tips
  shape(k, c, [[27, 46], [29.5, 33], [37, 25], [47, 21.5], [56, 23], [61.5, 28], [56.5, 29.5], [59.5, 34], [54, 34.5], [56, 39.5], [50, 39], [51, 44], [44.5, 43], [43.5, 47.5], [36, 47], [31, 50]], () => {
    p.oval(56, 33, 15, 14, rose.l);
    p.oval(58, 33, 11, 11.5, rose.m);
    p.oval(60.5, 32, 6.5, 9, sun.m);
    if (k.small) return;
    p.line(30, 44, 56.5, 29.5, quill);
    p.line(32, 45.5, 54, 34.5, quill);
    p.line(34, 46.5, 50, 39, quill);
    p.line(37, 47, 44.5, 43, quill);
  });
  shape(k, BILL, [[13.4, 15], [5.5, 12], [13.2, 17.4]]);
  shape(k, BILL, [[13.2, 18], [7.5, 20.4], [13.8, 20]]);
  if (!k.back) p.part(null, () => p.poly([[12.6, 15.4], [15.4, 16.4], [13.2, 19]], BLACK));
  eyeAt(k, 17.8, 16.4, k.a.eyes ?? 'big', 0.5);
  motes(k, sun.m, [[3, 7], [9, 5], [2, 17], [11, 9]]);
  twinkle(k, 5, 4.5, sun.l, 1.8);
};

/** Solaceswan: one great wing brought round and down over whoever needs it, its head bowed to look in under it */
const solaceswan: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const rose = k.c2;
  const sun = k.c3;
  const quill = mix(c.d, rose.m, 0.5);
  shadow(k, 26);
  // the light that comes out from under the wing
  p.part(null, () => {
    p.oval(17, 57.8, 15, 2.2, sun.m);
    p.oval(17, 57.6, 10, 1.3, sun.l);
  });
  webfoot(k, LEG, 39, 52, 37.5, 57.4, -1);
  webfoot(k, LEG, 46, 52, 47.5, 57.4, 1);
  shape(k, c, [[50, 38], [60, 37], [62.5, 42], [57.5, 44], [60, 48.5], [50, 48.5]]);
  p.part(c, () => {
    p.ball(42, 42.5, 11, 11.5, c);
    p.curve(38, 36, 45, 12, 34, 7, 3.9, 3, c.m);
    p.curve(34, 7, 26, 5.5, 25.6, 15, 3, 2.7, c.m);
    p.bevel(c);
    p.ball(25.6, 18, 4.7, 4.4, c);
  });
  // the far wing stays folded
  shape(k, c, [[42, 35], [51, 37], [56, 43], [57, 50], [50, 48], [45, 44]], () => {
    if (k.small) return;
    p.line(44, 38, 55, 47, quill);
    p.line(44, 41, 51, 47, quill);
  }, 'outer');
  // the wing
  shape(k, c, [[38, 36], [30, 28.5], [20, 25.5], [10, 27], [4, 32], [1.5, 40], [2.5, 51], [5, 44.5], [7.5, 53], [10.5, 45.5], [13.5, 54], [16.5, 46], [20, 54], [23, 46], [26.5, 52.5], [29, 45.5], [32, 50], [34.5, 44.5], [38, 47]], () => {
    p.oval(16, 56, 24, 21, rose.l);
    p.oval(16, 56, 21, 14.5, rose.m);
    p.oval(16, 56, 18, 9, sun.m);
    p.oval(16, 56.5, 13, 5, sun.l);
    if (k.small) return;
    for (const [a, b, d, e] of [[30, 30.5, 32, 49], [24.5, 28, 26.5, 51], [17.5, 27, 20, 52], [10.5, 28.5, 13.5, 52], [5.5, 33, 7.5, 51]] as [number, number, number, number][]) p.line(a, b, d, e, quill);
  });
  motes(k, sun.l, [[4, 56], [11, 57], [24, 57], [30, 55.5]]);
  twinkle(k, 17.5, 57, sun.l, 1.6);
  shape(k, BILL, [[22.2, 18.4], [17.5, 25.2], [25, 22.2]]);
  if (!k.back) p.part(null, () => p.poly([[22, 17.4], [24.2, 18], [24.2, 21.6], [22.2, 20.2]], BLACK));
  eyeAt(k, 26.2, 17, k.a.eyes ?? 'happy', 0.7);
};

/** Mosscub: sat back on its rump, one paw up after a leaf that is coming down, moss already thick on one shoulder */
const mosscub: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const moss = k.c3;
  const leaf = ramp('#98c860');
  shadow(k, 18);
  if (!k.back) fluff(k, moss, [[43, 35.5, 5.2], [47, 41, 4.6], [39.5, 32.5, 3.8], [21, 37.5, 3.6], [47.5, 47, 3.4]]);
  p.part(c, () => {
    p.ball(32, 46, 12.4, 11.2, c);
    if (!k.back) p.masked(() => {
      p.oval(32, 48, 7.4, 7.6, w.m);
      p.oval(31, 47, 5.4, 5.6, w.l);
    });
  });
  if (k.back) {
    // from behind it is mostly moss
    fluff(k, moss, [[32, 40, 7.6], [25.5, 43.5, 5.6], [38.5, 43.5, 5.6], [32, 48, 6.6], [26.5, 50, 4], [38, 50.5, 4.2]]);
    p.part(c, () => p.ball(32, 55.4, 2.6, 2.4, c));
  }
  // feet out in front
  for (const s of [-1, 1]) {
    p.part(c, () => {
      p.ball(32 + s * 10.8, 54.6, 5.2, 3.8, c);
      if (!k.back) p.masked(() => p.oval(32 + s * 10.8, 55, 2.8, 2, w.d));
    });
  }
  arm(k, c, 41.5, 41, 43, 49.5, 3.6, 3.2);
  // the paw that is after the leaf
  arm(k, c, 23, 41, 16, 30.5, 3.9, 3.5);
  p.part(c, () => p.ball(15.6, 28.6, 4, 3.8, c));
  for (const s of [-1, 1]) {
    p.part(c, () => {
      p.ball(32 + s * 8.8, 21.4, 3.9, 3.7, c);
      if (!k.back) p.masked(() => p.oval(32 + s * 8.8, 21.8, 2, 1.9, w.d));
    });
  }
  p.part(c, () => p.ball(32, 30, 11.2, 9.6, c));
  if (!k.back) {
    p.part(w, () => p.ball(32, 34.4, 5, 3.6, w), 'outer');
    p.part(null, () => {
      p.oval(32, 32.8, 1.8, 1.3, BLACK);
      if (!k.small) {
        p.dot(32, 34.6, BLACK);
        p.dot(31, 35.6, BLACK);
        p.dot(33, 35.6, BLACK);
      }
    });
    fluff(k, moss, [[41.6, 38.6, 3.6], [44.8, 42.6, 3.4], [39, 36.6, 2.6], [45, 47, 2.6], [22, 51, 2.6], [25, 52.5, 2]], 'outer');
    // something has already sprouted in it
    if (!k.small) p.part(leaf, () => {
      p.line(44, 36, 44, 32.6, leaf.d);
      p.oval(42.4, 31.6, 1.7, 1.2, leaf.m);
      p.oval(45.8, 31.2, 1.7, 1.2, leaf.m);
    });
  }
  face(k, 32, 28.6, 5.6, 0.82, -99);
  shape(k, leaf, [[9, 17.5], [13.5, 15], [16, 18.5], [12, 21.5]], () => p.line(10, 18, 15, 18.6, leaf.d));
};

/** Grovebear: walks slowly and looks where it puts its feet, so as not to shake the young trees on its back */
const grovebear: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const moss = k.c3;
  const fir = ramp('#3c7850');
  const leaf = ramp('#90c458');
  const birch = ramp('#e0dcc8');
  shadow(k, 27);
  arm(k, far, 23, 45, 18.5, 54.5, 4.8, 4.2);
  paw(k, 17, 57, 5, 2.3, far);
  arm(k, far, 48, 46, 52, 55, 5, 4.4);
  paw(k, 52.5, 57, 5.2, 2.3, far);
  p.part(c, () => {
    p.limb(25, 39.5, 46, 41, 11.6, 11, c.m);
    p.bevel(c, 2);
  });
  // the young trees: a round one, a fir, a birch
  arm(k, BARK, 24, 29, 23, 16, 1.5, 1.1);
  fluff(k, leaf, [[23, 12, 4.8], [19.6, 15, 3.4], [26.8, 14.6, 3.6]]);
  arm(k, BARK, 35.5, 28, 35.5, 20, 1.5, 1.2);
  shape(k, fir, [[35.5, 12], [28.5, 24], [42.5, 24]]);
  shape(k, fir, [[35.5, 7], [29.5, 17.5], [41.5, 17.5]], undefined, 'outer');
  shape(k, fir, [[35.5, 2], [31, 11], [40, 11]], undefined, 'outer');
  p.part(birch, () => {
    p.limb(47, 30, 48.5, 15, 1.3, 1, birch.m);
    if (!k.small) p.masked(() => {
      p.dot(47.4, 26, birch.o);
      p.dot(48, 21, birch.o);
    });
  });
  fluff(k, leaf, [[49, 11.5, 4], [52.4, 14.6, 3], [45.6, 14, 3]]);
  // moss lies over its back like a saddle
  fluff(k, moss, [[17, 31.5, 4], [22, 29, 4.8], [28.5, 28, 4.8], [35, 27.6, 4.8], [41.5, 28, 4.8], [48, 29.5, 4.8], [53.5, 33, 4.2], [56, 38, 3.2], [20, 35, 3], [31, 32.5, 3.4], [44, 33.5, 3.6], [51, 37.5, 3]]);
  if (!k.small) p.part(w, () => {
    // a mushroom or two in it
    p.limb(40, 31, 40, 28.6, 0.7, 0.7, w.l);
    p.oval(40, 27.6, 2.2, 1.3, w.m);
    p.limb(44.6, 31.4, 44.6, 30, 0.6, 0.6, w.l);
    p.oval(44.6, 29.4, 1.6, 1, w.m);
  });
  arm(k, c, 45, 47, 43.5, 55, 5.4, 4.8);
  paw(k, 42, 57, 5.6, 2.4, c, true);
  // the near forefoot, lifted in mid step
  arm(k, c, 27, 46.5, 22.5, 51.5, 5.2, 4.4);
  paw(k, 19.6, 53.4, 4.8, 2.6, c, true);
  // head carried low
  p.part(c, () => p.ball(18.5, 30.5, 3.3, 3.2, c));
  p.part(c, () => {
    p.limb(21, 38, 13, 40.5, 8.6, 7.2, c.m);
    p.bevel(c, 2);
    p.ball(12, 40.5, 8, 7.4, c);
  }, 'outer');
  p.part(c, () => {
    p.ball(15.6, 32.4, 3.3, 3.2, c);
    if (!k.back) p.masked(() => p.oval(15.4, 32.8, 1.7, 1.6, w.d));
  }, 'outer');
  p.part(k.back ? c : w, () => p.ball(6, 44, 4.8, 3.7, k.back ? c : w), 'outer');
  if (!k.back) p.part(null, () => {
    p.oval(2.6, 42.6, 1.6, 1.3, BLACK);
    if (!k.small) p.line(3.4, 46, 7.4, 46.4, c.o);
  });
  eyeAt(k, 10.6, 38.6, k.a.eyes ?? 'tired', 0.62);
};

/** Hearthdove: just down, wings still up and round as a heart, and the coals in its breast lighting them from below */
const hearthdove: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const ember = k.c2;
  const hot = k.c3;
  const coal = hex('#7c3424');
  const foot = ramp('#d86858');
  const beak = ramp('#5c5464');
  const warm = mix(c.m, hot.m, 0.4);
  const warmer = mix(c.m, ember.m, 0.45);
  shadow(k, 17);
  const tail = (): void => shape(k, c, [[27, 45], [18, 52.5], [21.5, 53.5], [21.5, 57], [25.5, 55.5], [27.5, 58.5], [30, 55.5], [32, 58.8], [34, 55.5], [36.5, 58.5], [38.5, 55.5], [42.5, 57], [42.5, 53.5], [46, 52.5], [37, 45]], () => {
    p.oval(32, 44, 13, 9.5, c.d);
    p.oval(32, 44, 11, 7, c.m);
  });
  if (!k.back) tail();
  for (const s of [-1, 1]) {
    const X = (d: number): number => 32 + s * d;
    shape(k, c, [[X(6), 38], [X(9), 27], [X(14), 16], [X(20), 8.5], [X(26.5), 6], [X(30.5), 10], [X(27.5), 13], [X(30.8), 17.5], [X(27), 20], [X(29.6), 25], [X(25), 27], [X(26.5), 32], [X(21), 33], [X(21.5), 38], [X(15), 38.5], [X(11), 42]], () => {
      // the tips are smoked
      p.oval(X(31), 11, 6.5, 12, c.d);
      if (!k.back) {
        p.oval(32, 44, 27, 25, mix(c.m, hot.m, 0.16));
        p.oval(32, 44, 21.5, 19.5, warm);
        p.oval(32, 44, 16.5, 14.5, warmer);
      }
      if (k.small) return;
      p.line(X(11), 37, X(27.5), 13, c.d);
      p.line(X(12.5), 38, X(27), 20, c.d);
      p.line(X(14), 38.5, X(25), 27, c.d);
      p.line(X(15.5), 38.5, X(21), 33, c.d);
      p.line(X(10), 30, X(25), 8.5, c.d);
    });
  }
  for (const s of [-1, 1]) p.part(foot, () => {
    p.limb(32 + s * 3.6, 52, 32 + s * 3.8, 56.4, 0.8, 0.8, foot.m);
    p.poly([[32 + s * 3.8, 55.6], [32 + s * 6.6, 58.4], [32 + s * 1.2, 58.4]], foot.m);
  });
  p.part(c, () => {
    p.ball(32, 41.5, 11, 12, c);
    p.masked(() => {
      if (k.back) return;
      // banked coals: the fire shows through a crust that has cracked
      p.oval(32, 43.5, 8.6, 8.8, ember.d);
      p.oval(32, 43.5, 7.4, 7.6, ember.m);
      p.oval(32, 44, 5.6, 5.6, hot.m);
      p.oval(32, 44.5, 3.2, 3.2, hot.l);
      if (!k.small) for (const [x0, y0, x1, y1] of [[25.5, 40.5, 29, 42.5], [29, 42.5, 28, 46.5], [33.5, 39, 35.5, 42.5], [35.5, 42.5, 39, 42], [35.5, 42.5, 34.5, 46], [28, 46.5, 31, 49.5], [28, 46.5, 24.5, 47.5], [34.5, 46, 37, 49]] as [number, number, number, number][]) p.line(x0, y0, x1, y1, coal);
      // the breast feathers lap over the top of it
      for (const x of [25.5, 28.8, 32, 35.2, 38.5]) p.oval(x, 35.4 + Math.abs(x - 32) * 0.3, 2, 1.8, c.m);
    });
  });
  if (k.back) tail();
  p.part(c, () => {
    p.ball(32, 24.5, 6.9, 6.5, c);
    if (k.back) p.masked(() => p.oval(32, 30.4, 5.4, 1.4, beak.m));
  });
  if (!k.back) {
    shape(k, beak, [[30.6, 26.2], [33.4, 26.2], [32, 30]]);
    p.part(null, () => p.oval(32, 26.2, 1.5, 0.9, WHITEC));
  }
  face(k, 32, 23.4, 3.8, 0.7, -99);
  if (!k.back) {
    motes(k, hot.m, [[18, 43], [46, 42], [15, 49], [49.5, 48], [24, 31], [41, 30]]);
    motes(k, ember.m, [[20.5, 47], [44, 49], [13, 44], [51, 43]]);
  }
};

/** rain coming down: short slanted streaks from [x, y] */
function rain(k: K, pts: [number, number][], c = SPRING.d): void {
  if (k.small) return;
  k.p.part(null, () => {
    for (const [x, y] of pts) {
      k.p.line(x, y, x - 1, y + 3, c);
      k.p.dot(x - 1, y + 3, SPRING.m);
    }
  });
}

/** Raincrane: in the middle of its dance, one leg up, wings thrown open, bill to the sky, and the rain has come */
const raincrane: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far: Ramp = { ...c, m: mix(c.m, c.d, 0.6), l: c.m };
  const slate = k.c2;
  const plume: Ramp = { o: slate.d, d: slate.m, m: slate.l, l: c.l };
  const red = k.c3;
  const leg = ramp('#3c4860');
  const bill = ramp('#c8b060');
  shadow(k, 15);
  ripples(k, [[22, 44, 58.8], [27, 39, 60.6]]);
  // the far wing, held forward
  shape(k, far, [[28, 27], [18, 18.5], [8, 13], [1.5, 12.5], [5, 16.5], [1, 19.5], [6, 21.5], [2.5, 25.5], [9, 26], [7, 30.5], [15, 29.5], [22, 33.5]], () => {
    p.oval(1, 20, 7, 12, slate.l);
    p.oval(0, 20, 4.5, 11, slate.m);
    if (k.small) return;
    p.line(25, 28, 5, 16.5, c.d);
    p.line(24, 30, 6, 21.5, c.d);
    p.line(23, 32, 9, 26, c.d);
  });
  // its tail plumes hang like rain already falling
  for (const [cx, cy, x1, y1] of [[57, 30, 57, 45], [52, 33, 52.5, 49], [47, 35, 48, 46]] as [number, number, number, number][]) {
    p.part(plume, () => {
      p.curve(41, 32, cx, cy, x1, y1, 2.2, 0.7, plume.m);
      p.bevel(plume);
    });
    drop(k, x1 - 0.4, y1 + 3.4, 1.1);
  }
  // the leg that is up
  p.part(null, () => {
    p.limb(37, 35, 44, 42.5, 0.9, 0.8, leg.d);
    p.limb(44, 42.5, 39.5, 49, 0.8, 0.7, leg.d);
    p.poly([[39.5, 48], [36.5, 51.5], [40.5, 51], [39.6, 49.5]], leg.d);
    // and the one it stands on
    p.limb(33, 36, 34.5, 46.5, 0.9, 0.8, leg.d);
    p.limb(34.5, 46.5, 33, 57.6, 0.8, 0.7, leg.d);
    p.poly([[33, 56.4], [28.5, 58.8], [36.5, 58.8]], leg.d);
  });
  p.part(c, () => {
    p.limb(28, 29.5, 41, 33, 6.8, 5.6, c.m);
    p.bevel(c, 2);
  });
  // neck and head, bill straight up
  p.part(c, () => {
    p.curve(27, 28.5, 19.5, 25, 23.5, 15, 3, 2.3, c.m);
    p.bevel(c);
    p.ball(23.4, 11, 3.7, 3.5, c);
    p.masked(() => {
      if (!k.back) p.curve(25.6, 30, 18.6, 25, 22.6, 14.5, 1.3, 1, slate.m);
      p.oval(24.2, 8.4, 2.8, 1.5, red.m);
    });
  }, 'outer');
  shape(k, bill, [[21, 8.6], [14.5, 1.6], [20.6, 11.6]]);
  // the crest, up
  p.part(null, () => {
    for (const [x, y] of [[30.5, 2.5], [33.5, 5.5], [34, 9.5]] as [number, number][]) {
      p.limb(26, 9.6, x, y, 0.8, 0.5, red.m);
      p.dot(x, y, red.d);
    }
  });
  // the near wing, thrown up and back
  shape(k, c, [[29, 31], [31, 18], [38, 8], [48, 2.5], [45.5, 7.5], [52.5, 6.5], [48.5, 12], [55.5, 12.5], [50, 17.5], [55.5, 20], [48.5, 23], [51.5, 27.5], [43.5, 28], [38, 33]], () => {
    p.oval(55, 12, 9, 14, slate.l);
    p.oval(57, 12, 6.5, 12, slate.m);
    if (k.small) return;
    p.line(32, 28, 47, 5, c.d);
    p.line(33.5, 29.5, 52, 9.5, c.d);
    p.line(35, 30.5, 54, 16, c.d);
    p.line(36.5, 31.5, 50, 25, c.d);
  });
  eyeAt(k, 23.6, 11, k.a.eyes ?? 'big', 0.45);
  rain(k, [[58, 24], [61, 33], [56, 3], [8, 6], [3, 36], [12, 40], [9, 50], [60, 50], [18, 12], [44, 54]]);
};

export const N_NURTURER: Record<string, Plan> = { dewcalf, brookcow, wellmanatee, lumicygnet, dawnswan, solaceswan, mosscub, grovebear, hearthdove, raincrane };
