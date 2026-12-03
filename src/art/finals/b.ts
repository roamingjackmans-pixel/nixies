// One-off bodies, second lot: the grown Flurries (fast fighters, caught mid-move) and Sluggers (one huge hit, wound up).
import { BLACK, WHITEC, hex, ramp, rgb, type Col } from '../raster';
import { PINK, coat, face, head, headSide, paw, shadow, tuft, type K } from '../nixieparts';
import { BARK, GOLD, STEEL, WATER, arm, bend, claws, darker, eyeAt, fluff, pale, shape, twinkle, type Plan } from './kit';

/** the same colour, see-through: for where something was a moment ago */
const fade = (c: Col, a: number): Col => rgb(c & 255, (c >> 8) & 255, (c >> 16) & 255, a);
const INK = hex('#202028');

function note(k: K, x: number, y: number): void {
  if (k.small) return;
  k.p.part(BLACK, () => {
    k.p.oval(x, y + 4, 1.6, 1.3, BLACK);
    k.p.line(x + 1, y + 4, x + 1, y - 2, BLACK);
    k.p.line(x + 1, y - 2, x + 3, y - 1, BLACK);
  });
}

/** short streaks: something just moved fast */
function streaks(k: K, lines: [number, number, number, number][], c: Col = WHITEC): void {
  if (k.small) return;
  k.p.part(null, () => {
    for (const [x0, y0, x1, y1] of lines) k.p.line(x0, y0, x1, y1, c);
  });
}

// ------------------------------------------------------------------ Flurry

/** Pecktacular: drilling a stump to bits, one wing flung out for the applause */
const driller: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  const red = k.c3;
  shadow(k, 21);
  shape(k, BARK, [[2, 60], [2, 20], [4.5, 15], [6, 19.5], [8, 13], [10.5, 18], [11.5, 60]], () => {
    p.line(5, 26, 5, 37, BARK.d);
    p.line(8, 42, 8.5, 55, BARK.d);
    p.line(4, 46, 4, 52, BARK.l);
    p.oval(10.8, 22.5, 1.8, 2.8, BARK.o);
    p.oval(10.5, 33, 1.2, 1.8, BARK.o);
  }, 'full', 2);
  // a long show tail that does nothing either
  bend(k, red, 33, 46, 50, 60, 59.5, 45, 2.6, 1.5);
  bend(k, c, 33, 47, 43, 61, 53, 53, 2.6, 1.4);
  p.part(red, () => {
    p.ball(59.5, 43, 3.2, 3.2, red);
    p.dot(59.5, 43, GOLD.l);
  });
  p.part(c, () => {
    p.ball(53.5, 51.5, 2.6, 2.6, c);
    p.dot(53.5, 51.5, GOLD.l);
  });
  // ta-da
  shape(k, c, [[31, 29], [45, 17], [57, 13], [53.5, 19], [60, 20], [54, 25], [58, 28.5], [51, 30.5], [53, 35.5], [45, 35], [37, 40]], () => {
    p.line(40, 25, 55, 15.5, c.d);
    p.line(41, 29, 56, 22, c.d);
    p.line(42, 33, 54, 29.5, c.d);
    p.line(42, 36.5, 50, 34.5, c.d);
    p.oval(56.5, 15, 2.2, 1.6, w.m);
    p.oval(57.5, 21, 2.2, 1.6, w.m);
    p.oval(55.5, 28, 2.2, 1.6, w.m);
  });
  if (!k.small) p.part(red.o, () => {
    for (const y of [40.5, 46.5]) {
      p.line(26, y, 12.5, y - 1.5, red.d);
      p.line(12.5, y - 3, 12.5, y, red.d);
    }
  });
  p.part(c, () => {
    p.limb(28.5, 29, 32, 47, 8, 6.6, c.m);
    p.bevel(c, 2);
    if (!k.back) p.masked(() => {
      p.oval(24.5, 38, 4.6, 10.5, w.m);
      for (const [x, y] of [[23, 34], [25, 38], [23.5, 42], [26, 45]] as [number, number][]) p.dot(x, y, c.d);
    });
  });
  // the plume adds nothing. It knows
  bend(k, red, 29, 14, 29, 0, 42, 4.5, 2.6, 1.8);
  bend(k, red, 42, 4.5, 48, 8, 43.5, 12, 1.8, 1.2);
  bend(k, red, 30, 14.5, 36, 6, 37, 14, 1.8, 1.1);
  p.part(c, () => {
    p.ball(26, 20, 7.6, 7, c);
    p.masked(() => {
      p.oval(27, 15, 7.5, 3.2, red.m);
      if (!k.back) p.oval(23.5, 23.5, 3.4, 2.2, w.m);
    });
  });
  if (!k.back) {
    if (!k.small) p.part(null, () => {
      p.poly([[19, 14.5], [20.5, 18], [11.5, 13.5]], fade(k.c2.m, 150));
      p.poly([[19.5, 24.5], [20, 28], [11.5, 27.5]], fade(k.c2.m, 150));
    });
    shape(k, k.c2, [[19.5, 18], [19.5, 23], [10.8, 21.6]], () => p.line(12, 21.4, 19, 20.6, k.c2.d));
    eyeAt(k, 24.5, 19.5, 'happy', 1.05);
    if (!k.small) p.part(BARK.o, () => {
      p.poly([[13, 16], [16, 14], [15.5, 17]], BARK.l);
      p.poly([[14.5, 28.5], [17.5, 30], [14.5, 31]], BARK.l);
      p.poly([[12, 9], [14, 8], [14, 10.5]], BARK.m);
    });
  }
  twinkle(k, 49, 7, hex('#fff8b0'));
  twinkle(k, 20, 6, hex('#fff8b0'), 1.5);
};

/** Buzzkill: hangs in the air with its sting forward, tapping its watch. The party is over */
const hoverwasp: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const d = k.c2;
  const wg = k.c3;
  shadow(k, 12);
  p.part(wg, () => {
    p.poly([[33, 25], [41, 3], [51, 4.5], [45.5, 23]], wg.l);
    p.poly([[36, 27], [54, 9], [61, 15], [47, 29]], wg.m);
    p.masked(() => {
      p.line(35, 24, 46, 5, wg.d);
      p.line(39, 27, 57, 13, wg.d);
    });
  });
  if (!k.small) p.part(null, () => {
    p.curve(36, 6, 30, 12, 31, 20, 0.6, 0.6, fade(wg.l, 170));
    p.curve(56, 5, 61, 8, 62, 12, 0.6, 0.6, fade(wg.l, 170));
    p.curve(50, 30, 57, 27, 61, 21, 0.6, 0.6, fade(wg.l, 170));
  });
  // the abdomen curls under, and the sting points where it is going
  const seg: [number, number, number][] = [[39, 32.5, 6], [44.5, 38.5, 6.6], [45.5, 46, 6.2], [41, 51.5, 5.4], [34.5, 54, 4.4], [29, 54, 3.4]];
  p.part(c, () => seg.forEach(([x, y, r], i) => p.ball(x, y, r, r, i % 2 ? d : c)));
  shape(k, STEEL, [[26.5, 52.2], [26.5, 55.8], [15, 53.8]], () => p.line(18, 53.8, 26, 53, STEEL.l));
  twinkle(k, 14, 52.5, WHITEC, 1.5);
  if (!k.small) p.part(hex('#3c7818'), () => p.oval(14.5, 58, 1.1, 1.7, hex('#a8e048')));
  p.part(null, () => {
    p.line(30, 32, 28, 40, d.o);
    p.line(28, 40, 30, 45, d.o);
    p.line(34, 33, 34, 41, d.o);
    p.line(34, 41, 37, 45, d.o);
  });
  p.part(d, () => p.limb(35.5, 29.5, 38, 31, 2.4, 2.4, d.m));
  p.part(c, () => {
    p.ball(31.5, 27, 7.2, 6.6, c);
    p.masked(() => p.oval(33, 22.5, 7, 2.6, d.m));
  });
  // forelegs drawn up under its chin, ready
  for (const [ex, ey, hx2, hy2] of [[25, 35.5, 17.5, 33], [29.5, 37.5, 22, 38.5]] as [number, number, number, number][]) {
    arm(k, d, 29, 30.5, ex, ey, 1.7, 1.4);
    arm(k, d, ex, ey, hx2, hy2, 1.4, 1);
  }
  head(k, 21.5, 19.5, 8.2, 7.4);
};

/** Gnawty: reared up on its haunches with its hackles up and its teeth out, afraid of nothing */
const gnawer: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  const pk = k.c3;
  const skin = pale(pk);
  shadow(k, 22);
  p.part(pk, () => {
    p.curve(44, 54, 64, 58, 57.5, 39, 2, 1.4, pk.m);
    p.curve(57.5, 39, 54.5, 30, 49, 36, 1.4, 0.9, pk.m);
    p.bevel(pk);
  });
  coat(k, 41, 48, 10.5, 10);
  paw(k, 33, 57.2, 6.6, 2.4, skin, true);
  p.part(c, () => {
    p.limb(39, 45, 30, 33, 8.2, 6.6, c.m);
    p.bevel(c, 2);
  }, 'outer');
  if (!k.back) p.part(null, () => p.oval(30.5, 43, 4, 8.5, w.m, true), 'outer');
  // hackles up all the way down its back
  for (const [x, y, dx, dy] of [[36, 28, 3, -4.5], [40, 33, 4.5, -3.5], [44, 38, 5, -2.5], [48, 44, 5, -1]] as [number, number, number, number][]) tuft(k, x, y, dx, dy, c, 2.6);
  // the far paw, claws spread
  arm(k, darker(c), 30, 34, 20, 37, 2.6, 2.3);
  paw(k, 18, 37.5, 2.8, 2.5, darker(skin));
  claws(k, 16, 37.5, -1, 0.1, 1.6, 2.8);
  headSide(k, 23.5, 23, 9.4);
  if (!k.back) {
    // the teeth that went through a door, a safe and a marriage
    p.part(hex('#807868'), () => {
      p.poly([[11.5, 29], [16, 29], [15.5, 35.5], [12, 35.5]], WHITEC);
      p.line(13.7, 29.5, 13.7, 35, hex('#b0a898'));
    });
    if (!k.small) p.part(null, () => {
      // a notch out of one ear, from somebody who regrets it
      p.line(28, 12, 29.5, 14.5, c.o);
      p.line(31, 12.5, 29.5, 14.5, c.o);
    });
  }
  // the near paw, cocked back to swipe
  arm(k, c, 32, 37, 25, 43, 3, 2.7);
  paw(k, 23.5, 44, 3.2, 2.8, skin);
  claws(k, 21.5, 45, -1, 0.5, 1.7, 3);
  streaks(k, [[13, 42, 18, 46], [11, 45, 15, 48.5]]);
};

/** Hareicane: a flying side kick with a storm round its standing foot */
const flykick: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const wind = k.c2;
  const inner = hex('#f0b0c0');
  shadow(k, 17);
  const swirl = (y: number, w: number, bow: number, col: Col): void => {
    if (!k.small) p.part(null, () => p.curve(39 - w, y, 39, y + bow, 39 + w, y - 1, 0.8, 0.6, col));
  };
  swirl(57, 15, -4, wind.d);
  swirl(51, 11, -3.4, wind.d);
  swirl(45.5, 8, -3, wind.d);
  // ears streaming out behind
  for (const [x0, y0, cx, cy, x1, y1] of [[45, 10, 55, 1, 62, 8], [48, 13, 58, 9, 62.5, 17]] as [number, number, number, number, number, number][]) {
    p.part(c, () => {
      p.curve(x0, y0, cx, cy, x1, y1, 3.4, 1.8, c.m);
      p.bevel(c);
      if (!k.back) p.masked(() => p.curve(x0 + 2, y0, cx, cy + 0.6, x1 - 2, y1 - 0.6, 1.4, 0.7, inner));
    });
  }
  // the standing leg
  arm(k, c, 39, 41, 39, 54.5, 4.4, 3.2);
  paw(k, 36.5, 57.2, 6.8, 2.4, c, false);
  p.part(c, () => p.ball(46.5, 42, 3.4, 3.4, c));
  // the far arm, cocked at the hip
  arm(k, darker(c), 46, 29, 49, 35, 2.8, 2.6);
  paw(k, 49, 36.5, 3.2, 3, darker(c));
  p.part(c, () => {
    p.limb(39, 40, 43.5, 27, 7.2, 6.6, c.m);
    p.bevel(c, 2);
    if (!k.back) p.masked(() => {
      // the open jacket of a gi
      p.line(40, 22, 44, 36, c.d);
      p.line(47, 23, 43, 36, c.d);
    });
  });
  // a black belt, earned seventy times a minute
  shape(k, { o: INK, d: INK, m: hex('#383844'), l: hex('#585868') }, [[31.5, 36.5], [45.5, 39.5], [45, 43], [31, 40]]);
  shape(k, { o: INK, d: INK, m: hex('#383844'), l: hex('#585868') }, [[44, 40], [53, 37], [54, 39.5], [49, 41.5], [55, 44], [53.5, 46.5], [44, 42.5]]);
  // the kick
  if (!k.small && !k.back) p.part(null, () => {
    for (const [x, y] of [[9.5, 24], [8, 46]] as [number, number][]) {
      p.oval(x, y, 3.4, 6, fade(wind.l, 150));
      p.oval(x + 0.6, y, 2.2, 4.8, 0);
    }
  });
  arm(k, c, 37, 39, 22, 36, 4.8, 3.4);
  p.part(c, () => {
    p.ball(13, 35, 4, 7.4, c);
    if (!k.back && !k.small) p.masked(() => {
      p.oval(12, 36.5, 1.6, 2.6, inner);
      for (const dy of [-4.5, -2.5]) p.dot(11.5, 35 + dy, inner);
      p.dot(13.5, 31, inner);
    });
  });
  streaks(k, [[1, 30, 6, 30], [0, 35, 7, 35], [1, 40, 6, 40], [16, 27, 24, 28], [17, 44, 25, 43]]);
  // the near arm, up in a guard
  arm(k, c, 41, 29, 34, 31.5, 2.9, 2.7);
  paw(k, 32, 30.5, 3.4, 3.2, c);
  k.a.ears = 'none';
  // its muzzle is its own fur, not the colour of the wind
  k.c2 = pale(c);
  head(k, 44.5, 18, 9.4, 8.6, { sz: 0.9 });
  swirl(54, 13, 4, wind.l);
  swirl(48, 9.5, 3.4, wind.l);
  swirl(59.5, 16, 2.4, wind.l);
};

/** Piranhavoc: clear of the water, jaw first, with somebody's fishing float already in bits */
const leaper: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const fin = k.c2;
  const gold = k.c3;
  shadow(k, 18);
  // the tail and the fins
  shape(k, fin, [[45, 43], [57, 41], [54, 48], [59, 56], [48, 53]], () => {
    p.line(48, 46, 55, 44, fin.l);
    p.line(49, 50, 56, 53, fin.l);
  });
  shape(k, fin, [[30, 17], [41, 8], [46, 12], [45, 24]], () => {
    p.line(35, 16, 42, 11, fin.l);
    p.line(39, 19, 44.5, 14.5, fin.l);
  });
  // the lower jaw sticks out further than anything should
  p.part(c, () => {
    p.limb(27, 37, 9, 38.5, 4.6, 3.6, c.m);
    p.bevel(c);
  });
  p.part(c, () => {
    p.ball(27, 27, 14, 13, c);
    p.ball(38.5, 36.5, 9.5, 9, c);
    p.limb(42, 41, 47, 46.5, 5, 3, c.m);
    p.masked(() => {
      p.oval(33, 20, 13, 5.5, fin.m);
      p.oval(36, 18, 8, 3, fin.d);
      p.oval(30, 40, 10, 4.5, gold.m);
      p.oval(29, 41, 6, 2.5, gold.l);
      if (!k.small) for (const x of [32, 36.5, 41]) p.line(x, 24, x - 2, 34, c.d);
    });
  });
  shape(k, fin, [[30, 34], [39, 43], [31, 42]]);
  {
    // the mouth, wide open
    p.part(c.o, () => {
      p.poly([[9, 19.5], [25, 29], [8.5, 36]], hex('#58101c'));
      p.masked(() => p.oval(16, 31, 6, 2.6, hex('#c84860')));
    });
    p.part(hex('#807868'), () => {
      for (let i = 0; i < 4; i++) {
        const x = 10.5 + i * 3.6;
        const y = 20.4 + i * 2.1;
        p.poly([[x - 1.4, y - 0.8], [x + 1.6, y + 1], [x - 0.6, y + 3.6]], WHITEC);
      }
      for (let i = 0; i < 4; i++) {
        const x = 10 + i * 3.6;
        const y = 35.4 - i * 1.5;
        p.poly([[x - 1.6, y + 0.4], [x + 1.6, y - 0.9], [x + 0.2, y - 4.6]], WHITEC);
      }
    });
    eyeAt(k, 25, 20.5, 'angry', 1.1);
    if (!k.small && !k.back) p.part(null, () => {
      p.line(29, 14.5, 32, 21, c.o);
      p.line(28.5, 18.5, 33, 16.5, c.o);
    });
  }
  // the splash it left
  p.part(WATER, () => {
    p.oval(44, 58.5, 17, 2.6, WATER.m);
    p.poly([[34, 58], [36, 47], [39, 55], [42, 44], [45, 54], [49, 46], [50, 55], [55, 49], [55, 58]], WATER.m);
    p.masked(() => {
      p.line(37, 57, 37, 51, WATER.l);
      p.line(42.5, 55, 42.5, 47, WATER.l);
      p.line(49, 55, 49.5, 49, WATER.l);
      p.line(30, 59, 40, 59, WATER.l);
    });
  });
  if (!k.small) p.part(WATER.o, () => {
    for (const [x, y] of [[30, 50], [59, 44], [27, 55], [61, 53]] as [number, number][]) p.oval(x, y, 1.2, 1.6, WATER.l);
  });
};

/** Tarantapper: eight tap shoes and no rhythm, front legs up in jazz hands */
const tapspider: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const fuzz = k.c2;
  const shoe = (x: number, y: number, s: number): void => {
    p.part(INK, () => {
      p.oval(x + s * 1.2, y, 2.8, 1.6, hex('#30303c'));
      p.dot(x + s * 2.6, y + 0.8, GOLD.m);
      p.dot(x + s * 0.4, y - 0.8, hex('#787890'));
    });
  };
  /** a leg: hip, knee, foot, and a shoe pointing outward */
  const leg = (s: number, hx: number, hy: number, kx: number, ky: number, fx: number, fy: number, r: typeof c): void => {
    p.part(r, () => {
      p.limb(32 + s * hx, hy, 32 + s * kx, ky, 1.9, 1.6, r.m);
      p.limb(32 + s * kx, ky, 32 + s * fx, fy, 1.6, 1.2, r.m);
      p.bevel(r);
    });
    shoe(32 + s * fx, fy + 1.2, s);
  };
  shadow(k, 26);
  const far = darker(c);
  // the back legs: one planted each side, one mid-shuffle
  leg(-1, 6, 38, 20, 24, 27, 56, far);
  leg(1, 6, 38, 21, 22, 28, 49, far);
  leg(-1, 7, 40, 16, 30, 19, 50, far);
  leg(1, 7, 40, 15, 31, 20, 56, far);
  p.part(fuzz, () => {
    p.ball(32, 24, 13.5, 12.5, fuzz);
    for (let i = 0; i < 13; i++) {
      const a = Math.PI * (0.95 + (i / 12) * 1.1);
      p.poly([[32 + Math.cos(a - 0.12) * 12.5, 24 + Math.sin(a - 0.12) * 11.5], [32 + Math.cos(a + 0.12) * 12.5, 24 + Math.sin(a + 0.12) * 11.5], [32 + Math.cos(a) * 16, 24 + Math.sin(a) * 15]], fuzz.m);
    }
    if (!k.small) p.masked(() => {
      for (const [x, y] of [[26, 18], [37, 16], [32, 22], [40, 24], [24, 26]] as [number, number][]) p.oval(x, y, 1.6, 1.3, fuzz.l);
      p.oval(32, 15, 3, 1.6, fuzz.d);
    });
  });
  leg(-1, 7, 43, 13, 40, 11, 56, c);
  leg(1, 7, 43, 13, 40, 10.5, 56, c);
  p.part(c, () => {
    p.ball(32, 41, 9.5, 8, c);
    if (!k.small) p.masked(() => p.oval(32, 35.5, 6, 2, c.l));
  });
  if (!k.back) {
    face(k, 32, 40, 4, 0.95, 45.5);
    p.part(null, () => {
      for (const [dx, dy] of [[-6.5, -5], [6.5, -5], [-2.2, -6.4], [2.2, -6.4]] as [number, number][]) {
        p.oval(32 + dx, 41 + dy, 1.1, 1.1, BLACK);
        p.dot(32 + dx - 0.4, 41 + dy - 0.4, WHITEC);
      }
    });
  }
  // jazz hands
  for (const s of [-1, 1]) {
    p.part(c, () => {
      p.limb(32 + s * 7, 38, 32 + s * 17, 36, 2, 1.7, c.m);
      p.limb(32 + s * 17, 36, 32 + s * (s < 0 ? 24 : 23), s < 0 ? 22 : 17, 1.7, 1.3, c.m);
      p.bevel(c);
    });
    shoe(32 + s * (s < 0 ? 24.5 : 23.5), s < 0 ? 20.5 : 15.5, s);
  }
  streaks(k, [[3, 58.5, 1, 60], [6, 59.5, 6, 61], [60, 58.5, 62, 60], [57, 59.5, 57, 61], [57, 12, 60, 10], [59, 16, 62, 16], [5, 17, 2, 15], [4, 21, 1, 21]], INK);
  note(k, 9, 5);
  note(k, 50, 3);
};

/** Ottermatic: on its back in the water, a clam on its belly and a stone coming down again and again */
const backfloat: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  // the tail steers
  bend(k, c, 49, 44, 58, 46, 61, 37, 3.6, 2);
  // hind feet in the air, toes spread
  for (const [x, y, r] of [[46, 34, c], [51.5, 36.5, darker(c)]] as [number, number, typeof c][]) {
    arm(k, r, x - 1, y + 7, x, y, 2.8, 2.6);
    p.part(r, () => {
      p.ball(x, y - 1.5, 3.6, 3, r);
      if (!k.small) p.masked(() => {
        p.line(x - 1.4, y - 4, x - 1, y - 1, r.o);
        p.line(x + 1.4, y - 4, x + 1, y - 1, r.o);
      });
    });
  }
  p.part(c, () => {
    p.limb(19, 43, 47, 44, 8.6, 7.2, c.m);
    p.bevel(c, 2);
    if (!k.back) p.masked(() => {
      p.oval(32, 38.5, 14, 3.8, w.m);
      p.oval(30, 37.5, 10, 2.2, w.l);
    });
  });
  // the clam, and the paw that holds it still
  if (!k.back) {
    p.part(STEEL, () => {
      p.ball(34, 34, 5, 3.6, { ...STEEL, m: hex('#e0d8d0'), l: WHITEC });
      if (!k.small) p.masked(() => {
        for (const dx of [-2.6, 0, 2.6]) p.line(34 + dx, 31, 34 + dx * 1.5, 37, STEEL.d);
        p.line(32.5, 31, 34, 34, BLACK);
        p.line(34, 34, 35.5, 32, BLACK);
      });
    });
    arm(k, c, 40, 40, 38, 36, 2.6, 2.4);
    paw(k, 38, 35, 2.8, 2.4, w);
  }
  // the stone, and where it has just been
  if (!k.small && !k.back) p.part(null, () => {
    for (const [x, y] of [[20.5, 22.5], [36.5, 21.5]] as [number, number][]) {
      p.oval(x, y, 3.2, 2.8, fade(STEEL.l, 160));
      p.oval(x, y, 2.2, 1.8, 0);
    }
    p.curve(18, 26, 28, 14, 39, 25, 0.5, 0.5, fade(WHITEC, 200));
  });
  arm(k, c, 25.5, 39, 28, 27, 2.9, 2.6);
  p.part(STEEL, () => p.ball(28.5, 23.5, 3.6, 3.2, STEEL));
  paw(k, 28, 26.5, 2.8, 2.2, w);
  if (!k.back && !k.small) {
    streaks(k, [[31, 28, 32.5, 30], [37.5, 27.5, 36.5, 30], [40.5, 30.5, 38.5, 31.5]], hex('#f8e060'));
    p.part(STEEL.o, () => {
      p.poly([[42, 27], [44.5, 26], [44, 28.5]], hex('#e0d8d0'));
      p.poly([[25, 31], [23, 29.5], [23, 32]], hex('#e0d8d0'));
    });
  }
  head(k, 12.5, 35.5, 9, 8.2);
  // the water it lies in
  p.part(WATER, () => {
    p.oval(32, 54, 30, 5.2, WATER.m);
    p.masked(() => {
      p.oval(32, 56.5, 30, 3, WATER.d);
      for (const [x0, x1, y] of [[6, 16, 51.5], [24, 40, 50.5], [46, 56, 51.5], [14, 22, 55], [38, 50, 55.5]] as [number, number, number][]) p.line(x0, y, x1, y, WATER.l);
    });
  });
  if (!k.small) p.part(WATER.o, () => {
    p.oval(4, 46, 1.1, 1.5, WATER.l);
    p.oval(58, 49, 1.1, 1.5, WATER.l);
  });
};

// ------------------------------------------------------------------ Slugger

/** Unbearable: weight on the back foot, one fist drawn right back, the other paw picking you out */
const haymaker: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  shadow(k, 24);
  coat(k, 43, 48.5, 7.6, 8, c, 'full', false);
  paw(k, 47, 57, 6.6, 2.8, c, true);
  // the arm that ends the fight, wound up behind its shoulder
  if (!k.small) p.part(null, () => {
    p.curve(60, 30, 64, 18, 58, 7, 0.6, 0.6, fade(WHITEC, 210));
    p.curve(62, 34, 66, 26, 63, 14, 0.6, 0.6, fade(WHITEC, 150));
  });
  arm(k, c, 43, 30, 55, 32, 5.6, 5);
  arm(k, c, 55, 32, 53.5, 20, 5, 5.4);
  p.part(c, () => {
    p.ball(53, 14.5, 7, 6.4, c);
    if (!k.small) p.masked(() => {
      for (const dx of [-3, 0, 3]) p.line(53 + dx, 16, 53 + dx, 20, c.o);
    });
  });
  coat(k, 22, 49.5, 7.2, 7.4, c, 'full', false);
  paw(k, 18.5, 57, 6.6, 2.8, c, true);
  coat(k, 33, 40, 14.5, 13);
  if (!k.back) {
    p.part(null, () => {
      p.oval(29, 43, 8.5, 9.5, w.m, true);
      p.oval(28, 42, 6.5, 7.5, w.l, true);
    }, 'outer');
    for (const dx of [-3.5, 0, 3.5]) tuft(k, 29 + dx, 33, dx * 0.3, 5, w, 2.2);
  }
  // the other paw: you
  coat(k, 20, 31, 6.2, 6, c, 'full', false);
  arm(k, c, 19, 33, 9.5, 39, 5, 4.4);
  p.part(c, () => p.ball(8, 40.5, 4.8, 4.4, c));
  p.part(hex('#807868'), () => p.poly([[5, 39], [5.5, 42.5], [0.5, 43.5]], hex('#f4f0e0')), 'outer');
  head(k, 27.5, 19, 10.2, 9.2);
};

/** Clobster: reared up on its tail with the big claw held high, daring you */
const heavyclaw: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const d = k.c2;
  const g = k.c3;
  shadow(k, 23);
  p.part(d, () => {
    p.curve(28, 20, 18, 0, 5, 9, 0.9, 0.5, d.m);
    p.curve(34.5, 20, 50, -1, 60.5, 10, 0.9, 0.5, d.m);
  });
  for (const pts of [[[43, 52], [53, 44], [58, 47], [48, 56]], [[44, 54], [58, 50.5], [61, 55.5], [49, 59.5]], [[41, 55], [50, 56.5], [50, 61], [39, 60.5]]] as [number, number][][]) shape(k, d, pts, () => p.line(pts[0]![0] + 2, pts[0]![1] + 1, pts[1]![0], pts[1]![1] + 2, d.l));
  p.part(null, () => {
    for (const [x0, y0, x1, y1, x2] of [[26, 38, 19, 46, 17], [27, 41, 22, 49, 22], [36, 40, 40, 49, 42]] as [number, number, number, number, number][]) {
      p.line(x0, y0, x1, y1, c.o);
      p.line(x1, y1, x2, 58.5, c.o);
      p.line(x0 + 1, y0, x1 + 1, y1, c.d);
    }
  });
  for (const [x, y, r] of [[43, 52, 6.4], [40, 47, 7], [37, 42, 7.5]] as [number, number, number][]) p.part(c, () => {
    p.ball(x, y, r, r * 0.9, c);
    if (!k.small) p.masked(() => p.oval(x - 1, y + r * 0.55, r, 1.2, d.m));
  });
  // the cutter, low and patient
  arm(k, c, 39, 33, 49, 39.5, 2.8, 2.5);
  p.part(c, () => {
    p.ball(54.5, 41.5, 6.6, 4.4, c);
    p.poly([[54, 41.5], [63, 38.5], [63, 43.5]], 0);
    if (!k.small) p.masked(() => p.dot(52, 40, g.m));
  });
  p.part(c, () => {
    p.ball(31, 30, 9.6, 11.5, c);
    p.masked(() => {
      if (!k.back) {
        p.oval(31, 36, 6, 6.5, d.m);
        for (const y of [32.5, 35.5, 38.5]) p.line(25, y, 37, y, d.d);
      }
      p.oval(31, 20.5, 8, 2.4, c.l);
    });
  });
  // the crusher
  arm(k, c, 24, 29, 15.5, 22.5, 3.6, 3.4);
  p.part(c, () => {
    p.ball(12.5, 13, 9.8, 8.6, c);
    p.poly([[11, 12.5], [3.5, 1], [11.5, 0.5]], 0);
    p.masked(() => {
      p.oval(16, 16, 3, 2.4, g.m);
      p.oval(15.5, 15.5, 1.6, 1.2, g.l);
      if (!k.small) for (const [x, y] of [[9.4, 9], [8, 6], [11.4, 8], [11.6, 5]] as [number, number][]) p.dot(x, y, WHITEC);
    });
  });
  if (!k.back) {
    for (const s of [-1, 1]) p.part(c, () => {
      p.line(31 + s * 3.5, 21, 31 + s * 5, 14.5, c.o);
      p.ball(31 + s * 5.2, 13, 3.3, 3.3, { ...c, m: WHITEC, l: WHITEC, d: hex('#c8d0e0'), dd: hex('#c8d0e0'), h: WHITEC });
      p.oval(31 + s * 4.8, 13.4, 1.5, 1.8, BLACK);
      p.line(31 + s * 2, 9.6, 31 + s * 8, 11.6, BLACK);
    });
    p.part(null, () => {
      p.line(29, 27.5, 33, 27.5, BLACK);
      p.dot(28, 28.5, BLACK);
      p.dot(34, 28.5, BLACK);
    });
  }
};

/** Batteram: head down, horns first, already moving */
const charger: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const d = k.c2;
  const horn = ramp('#e8d8b0');
  const hoof = { o: INK, d: INK, m: hex('#383840'), l: hex('#606070') };
  const far = darker(c);
  shadow(k, 25);
  fluff(k, ramp('#d8ccb8'), [[56.5, 54.5, 3.4], [60.5, 50, 2.4], [51.5, 57, 2.4]]);
  streaks(k, [[50, 26, 62, 25], [54, 32, 63, 32], [56, 40, 63, 40.5]]);
  arm(k, far, 30, 44, 27, 55, 3, 2.5);
  p.part(hoof, () => p.ball(26.5, 57.2, 3, 2, hoof));
  // a back hoof tearing up the ground
  arm(k, far, 45, 43, 40, 50, 3, 2.4);
  arm(k, far, 40, 50, 45.5, 54, 2.4, 2);
  p.part(hoof, () => p.ball(47, 55, 2.4, 2.2, hoof));
  p.part(c, () => p.ball(57, 34, 2.6, 2.6, d));
  coat(k, 46, 37, 10.5, 9.8);
  coat(k, 31.5, 33.5, 14, 13.5);
  arm(k, c, 25, 46, 19.5, 55, 3.6, 2.8);
  p.part(hoof, () => p.ball(18.5, 57.2, 3.4, 2, hoof));
  arm(k, c, 50, 43.5, 54, 55, 3.6, 2.8);
  p.part(hoof, () => p.ball(54.5, 57.2, 3.4, 2, hoof));
  // a mane of dark wool over the shoulders
  fluff(k, d, [[36, 22, 5.4], [29, 20, 5.8], [22.5, 23.5, 5.4], [41.5, 26, 4.4], [26, 29, 5], [32.5, 27.5, 5]]);
  // the head, right down
  p.part(c, () => {
    p.ball(16, 41, 7.6, 7.2, c);
    p.limb(14, 45, 9.5, 52, 4.8, 3.4, c.m);
    if (!k.back) p.masked(() => p.limb(12.5, 49, 9, 53, 3, 2.6, d.m));
  });
  if (!k.back) {
    p.part(null, () => {
      p.oval(8, 53.2, 1.5, 1.2, BLACK);
      p.line(10, 55.4, 13.5, 53.6, BLACK);
    });
    eyeAt(k, 15.5, 35.5, 'angry', 0.9);
    if (!k.small) fluff(k, ramp('#f0f0f8'), [[4, 56, 1.8], [2.5, 53, 1.3]]);
  }
  // horns bigger than its head
  p.part(horn, () => {
    p.curve(23, 37, 23.5, 23, 11.5, 25, 4.4, 4, horn.m);
    p.curve(11.5, 25, 1.5, 28, 5, 39.5, 4, 3.2, horn.m);
    p.curve(5, 39.5, 7, 46.5, 12.5, 45.5, 3.2, 1.6, horn.m);
    p.bevel(horn);
    if (!k.small) p.masked(() => {
      for (const [x0, y0, x1, y1] of [[19, 22, 21, 30], [14, 21, 13, 29], [8, 23, 10, 30], [2, 30, 8, 33], [2, 37, 8, 38], [5, 43, 9, 41]] as [number, number, number, number][]) p.line(x0, y0, x1, y1, horn.d);
    });
  });
};

/** Kangaruin: rocked back on its tail with both feet coming at you */
const roo: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  const far = darker(c);
  shadow(k, 23);
  // the tail takes all of it
  p.part(c, () => {
    p.curve(42, 44, 51, 58, 62, 55.5, 5.4, 2.2, c.m);
    p.bevel(c, 2);
  });
  // the far foot, a little higher
  arm(k, far, 36, 44, 27, 43, 3.4, 3);
  p.part(far, () => p.limb(27, 43, 12.5, 37.5, 3, 2.6, far.m));
  p.part(c, () => {
    p.limb(42, 44, 33.5, 25, 9, 6.6, c.m);
    p.bevel(c, 2);
    if (!k.back) p.masked(() => {
      p.limb(37, 46, 29.5, 27, 4.4, 3, w.m);
      p.curve(33, 41, 36, 43.5, 39, 41.5, 0.5, 0.5, c.d);
    });
  });
  // the near leg: thigh like a ham, foot like a plank
  coat(k, 39, 46.5, 7.8, 7.4, c, 'outer', false);
  arm(k, c, 36, 50.5, 26.5, 51, 3.6, 3.2);
  p.part(c, () => {
    p.limb(26.5, 51, 10.5, 46, 3.2, 2.8, c.m);
    p.bevel(c);
    if (!k.back && !k.small) p.masked(() => p.oval(10, 46.5, 1.6, 2, w.m));
  });
  claws(k, 8.5, 45, -1, -0.35, 1.3, 2.6);
  streaks(k, [[1, 40, 6, 41.5], [0, 47, 5, 47], [2, 52, 6.5, 50.5], [3, 33, 8, 35]]);
  // small arms, held like it has done this before
  arm(k, far, 31, 27, 26, 25, 2.2, 2);
  paw(k, 24.5, 24.5, 2.8, 2.6, far);
  arm(k, c, 33, 30, 26, 32.5, 2.6, 2.3);
  paw(k, 24, 32.5, 3.2, 3, c);
  for (const [x, r] of [[27.5, far], [31, c]] as [number, typeof c][]) p.part(r, () => {
    p.curve(x, 11, x + 4, 1.5, x + 10.5, 3.5, 2.8, 1.4, r.m);
    p.bevel(r);
    if (!k.back && r === c) p.masked(() => p.curve(x + 1, 10, x + 4.5, 3.5, x + 9, 4.5, 1.1, 0.6, PINK));
  });
  k.a.ears = 'none';
  headSide(k, 26.5, 15, 7.6);
};

/** Mantislam: coiled like a spring, and the club has just gone off */
const snapper: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const pk = k.c2;
  const g = k.c3;
  shadow(k, 20);
  // the tail fan, bright as a flag
  for (const [pts, r] of [[[[27, 52], [17, 49], [15, 54.5], [24, 57]], pk], [[[28, 54], [19, 57.5], [22, 61], [30, 58.5]], g], [[[30, 51], [24, 44.5], [20.5, 48.5], [26, 54]], g]] as [[number, number][], typeof c][]) shape(k, r, pts);
  p.part(null, () => {
    for (const x of [33, 38, 43]) {
      p.line(x, 36, x - 2, 44, c.o);
      p.line(x - 2, 44, x - 1, 49, c.o);
    }
  });
  // the body: a tight curl, every segment loaded
  const seg: [number, number, number][] = [[31, 52, 5], [38, 53.5, 5.8], [45, 51, 6.4], [50, 45, 6.8], [51.5, 37, 7], [48.5, 29.5, 7.2], [42, 24.5, 7.4], [34, 23, 7.6]];
  seg.forEach(([x, y, r], i) => p.part(c, () => {
    p.ball(x, y, r, r, i % 2 ? c : { ...c, m: c.l, l: c.h ?? c.l, d: c.m });
    if (!k.small) p.masked(() => {
      p.dot(x - 1, y - 2, pk.m);
      p.dot(x + 2, y + 1, g.m);
    });
  }));
  // the carapace and the eyes on their stalks
  for (const [x, y] of [[18.5, 11], [27, 9.5]] as [number, number][]) p.part(c, () => {
    p.line(x + 2, y + 9, x, y + 2, c.o);
    p.ball(x, y, 3.8, 3.6, g);
    if (!k.back) {
      p.oval(x, y, 3.8, 1.4, pk.m);
      p.oval(x - 0.5, y, 1.5, 1.4, BLACK);
      p.dot(x - 1.2, y - 1.6, WHITEC);
    }
  });
  p.part(c, () => {
    p.ball(25.5, 25, 9, 8, c);
    if (!k.back) p.masked(() => {
      p.oval(27, 20, 7, 2.6, c.l);
      p.oval(20, 28.5, 3.4, 2, pk.m);
    });
  });
  shape(k, pk, [[18, 22], [9, 19.5], [8, 24], [16.5, 26.5]], () => p.line(10, 22, 17, 24, pk.l));
  if (!k.back && !k.small) p.part(null, () => {
    p.line(19.5, 29.8, 23.5, 30.4, BLACK);
    p.dot(24.5, 29.6, BLACK);
  });
  // the punch, and the water it boiled on the way
  if (!k.small) p.part(null, () => {
    p.curve(7, 30, 1.5, 38.5, 7, 47, 0.6, 0.6, WHITEC);
    p.curve(4, 27, -3.5, 38.5, 4, 50, 0.6, 0.6, fade(WHITEC, 170));
    for (const [x, y, r] of [[9, 28, 1.4], [3.5, 33, 1], [10.5, 49, 1.4], [5.5, 44.5, 1]] as [number, number, number][]) {
      p.oval(x, y, r + 0.6, r + 0.6, WATER.l);
      p.oval(x, y, r - 0.3, r - 0.3, 0);
    }
  });
  arm(k, c, 26, 33, 19, 38, 2.8, 2.6);
  p.part(pk, () => {
    p.limb(19, 38, 12.5, 38.5, 3, 4.6, pk.m);
    p.bevel(pk);
    p.masked(() => p.oval(11, 38.5, 2, 3, g.m));
  });
  streaks(k, [[16, 34.5, 22, 34], [15, 42.5, 21, 42]]);
};

/** Haymoose: reared right up with its head hauled back, about to bring all of it down. Tired already */
const windup: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const tan = k.c2;
  const bone = k.c3;
  const far = darker(c);
  const hoof = { o: INK, d: INK, m: hex('#383840'), l: hex('#606070') };
  shadow(k, 20);
  /** a long leg: hip, knee, hoof; pale below the knee */
  const leg = (x0: number, y0: number, kx: number, ky: number, x1: number, y1: number, r: typeof c): void => {
    p.part(r, () => {
      p.limb(x0, y0, kx, ky, 2.9, 2.2, r.m);
      p.limb(kx, ky, x1, y1, 2.2, 1.8, r.m);
      p.bevel(r);
      p.masked(() => p.limb((kx + x1) / 2, (ky + y1) / 2, x1, y1, 2.2, 1.8, r === far ? tan.d : tan.m));
    });
    const dx = x1 - kx;
    const dy = y1 - ky;
    const n = Math.hypot(dx, dy) || 1;
    p.part(hoof, () => p.ball(x1 + (dx / n) * 1.6, y1 + (dy / n) * 1.6, 2.6, 2.2, hoof));
  };
  // where all this is about to come down
  if (!k.small) p.part(null, () => {
    p.curve(8, 22, 1, 34, 5, 50, 0.6, 0.6, fade(WHITEC, 210));
    p.curve(12, 26, 6, 36, 9, 48, 0.6, 0.6, fade(WHITEC, 140));
  });
  leg(42, 42, 45, 49, 42.5, 56, far);
  leg(31, 28, 22, 24.5, 15, 29, far);
  const palm = (dx: number, dy: number, r: typeof bone): void => shape(k, r, [[29 + dx, 9 + dy], [32 + dx, 0.5 + dy], [36.5 + dx, 5.5 + dy], [40 + dx, -1 + dy], [44 + dx, 5 + dy], [49.5 + dx, 0 + dy], [51 + dx, 7 + dy], [58 + dx, 5 + dy], [56 + dx, 12 + dy], [62 + dx, 15 + dy], [55 + dx, 19 + dy], [44 + dx, 16.5 + dy], [33 + dx, 15 + dy]], () => {
    if (k.small) return;
    p.line(35 + dx, 12 + dy, 40 + dx, 3 + dy, r.d);
    p.line(42 + dx, 13 + dy, 48.5 + dx, 4 + dy, r.d);
    p.line(49 + dx, 15 + dy, 56 + dx, 8 + dy, r.d);
  });
  palm(-8, 3, darker(bone));
  // the body, tipped up on its hind legs
  p.part(c, () => {
    p.limb(46, 39, 31, 26, 9.4, 8.6, c.m);
    p.ball(30, 23, 8.6, 8, c);
    p.bevel(c, 2);
  });
  p.part(c, () => p.ball(55, 43, 2.2, 2.6, c));
  leg(48.5, 43, 53, 50, 49.5, 56, c);
  // front hooves pawing at nothing
  leg(27.5, 31, 17.5, 33.5, 14.5, 42, c);
  // neck, beard and the long sad head with its nose in the air
  arm(k, c, 29, 22, 25.5, 13, 6, 5);
  shape(k, tan, [[21.5, 20], [28, 23.5], [26, 30], [24, 27], [22, 32.5], [20.5, 27]]);
  p.part(c, () => {
    p.ball(25, 10.5, 6.2, 5.6, c);
    p.limb(22, 10.5, 12.5, 9, 4.8, 4, c.m);
    p.ball(11, 9.5, 4.6, 4.3, c);
    if (!k.back) p.masked(() => {
      p.oval(9.5, 11, 4.4, 3, tan.m);
      p.oval(8, 9.5, 1.1, 0.9, BLACK);
    });
  });
  p.part(c, () => p.limb(18, 14.5, 18.5, 21, 1.8, 2.5, c.m));
  if (!k.back) {
    eyeAt(k, 24, 9.5, 'tired', 0.85);
    if (!k.small) p.part(null, () => {
      p.line(8, 14, 13.5, 14.2, BLACK);
      p.line(15.5, 22, 14.5, 23.5, c.o);
      p.line(21.5, 22.5, 22.5, 24, c.o);
    });
    p.part(hex('#3878b8'), () => p.poly([[32, 17.5], [34, 21.5], [30, 21.5]], hex('#a8dcf8')));
  }
  shape(k, c, [[27, 8], [32.5, 6.5], [33, 11], [29, 12]], () => p.oval(31, 9, 1.4, 1.2, tan.m));
  palm(0, 0, bone);
};

/** Hippowham: a yawn you could park in. It is showing you where you are going */
const yawner: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const lip = k.c2;
  const ivory = pale(k.c3);
  shadow(k, 25);
  coat(k, 32, 46, 19, 11.5);
  for (const s of [-1, 1]) {
    arm(k, c, 32 + s * 15, 50, 32 + s * 16.5, 55.5, 5, 4.6);
    if (!k.small) p.part(null, () => {
      for (const dx of [-2.6, 0, 2.6]) p.dot(32 + s * 16.5 + dx, 58, ivory.l);
    });
  }
  // the bottom jaw, dropped right down
  p.part(c, () => {
    p.ball(32, 44.5, 17, 9, c);
    p.masked(() => p.oval(32, 50, 13, 3.4, lip.m));
  });
  if (!k.back) {
    p.part(c.o, () => {
      p.oval(32, 32, 15.5, 13.5, hex('#8c2848'));
      p.masked(() => {
        p.oval(32, 24, 12, 6, hex('#5c1830'));
        p.oval(32, 41, 10.5, 5.5, PINK);
        p.oval(31, 40, 7, 3, hex('#fcb8c8'));
        p.line(32, 37.5, 32, 44, hex('#d86080'));
        p.oval(32, 27.5, 1.6, 2.6, hex('#d86080'));
      });
    });
    // tusks like fence posts
    for (const s of [-1, 1]) {
      p.part(ivory, () => {
        p.limb(32 + s * 10.5, 42.5, 32 + s * 11.5, 31, 2.6, 1.3, ivory.m);
        p.bevel(ivory);
      });
      p.part(ivory, () => p.limb(32 + s * 4, 43, 32 + s * 4, 39.5, 1.3, 1, ivory.m));
      p.part(ivory, () => p.limb(32 + s * 7, 20, 32 + s * 7, 24, 1.5, 1, ivory.m));
    }
  } else coat(k, 32, 30, 16, 15, c, 'outer', false);
  // the top of its head, tipped right back
  for (const s of [-1, 1]) p.part(c, () => {
    p.ball(32 + s * 11.5, 6.5, 3, 3.2, c);
    if (!k.back) p.oval(32 + s * 11.5, 7, 1.4, 1.6, lip.d);
  });
  p.part(c, () => {
    p.ball(32, 15, 16.5, 8.6, c);
    p.poly([[10, 20.5], [54, 20.5], [54, 30], [10, 30]], 0);
    p.ball(32, 17.5, 16.5, 4, c);
    if (!k.back) p.masked(() => {
      p.oval(32, 19.5, 14, 2, lip.m);
      for (const s of [-1, 1]) p.oval(32 + s * 5.5, 17, 1.5, 1, c.o);
    });
  });
  if (!k.back) {
    face(k, 32, 10.5, 6.5, 0.85, -99);
    if (!k.small) {
      p.part(hex('#3878b8'), () => p.oval(21, 13.5, 1, 1.6, hex('#a8dcf8')));
      p.part(null, () => {
        p.curve(8, 26, 4, 28, 5, 32, 0.5, 0.5, WHITEC);
        p.curve(56, 26, 60, 28, 59, 32, 0.5, 0.5, WHITEC);
      });
    }
  }
};

export const FINALS_B: Record<string, Plan> = { driller, hoverwasp, gnawer, flykick, leaper, tapspider, backfloat, haymaker, heavyclaw, charger, roo, snapper, windup, yawner };

void [fluff, GOLD, PINK];
