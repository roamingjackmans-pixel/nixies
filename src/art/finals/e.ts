// One-off bodies of fully grown Nixies (see kit.ts and a.ts): the Nurturers who care out loud, the Berserkers
// who have lost it, and the Tricksters caught in the act.
import { BLACK, WHITEC, hex, mix, ramp, type Ramp } from '../raster';
import { PINK, coat, face, head, headSide, paw, shadow, tuft } from '../nixieparts';
import { BARK, GOLD, STEEL, WATER, arm, bend, claws, darker, eyeAt, fluff, pale, shape, star, twinkle, type Plan } from './kit';

const LEAF = ramp('#58a048');
const STRAW = ramp('#d8b060');
const BONE = ramp('#e8e4d4');
const STEAM = hex('#f4f6ff');
const SPIT = hex('#a8dcf8');
const SPIT_O = hex('#3878b8');

type KK = Parameters<Plan>[0];

/** curls of steam rising from (x, y) */
function steam(k: KK, x: number, y: number, h = 8): void {
  if (k.small) return;
  const p = k.p;
  p.part(null, () => {
    p.curve(x, y, x - 2.5, y - h * 0.3, x, y - h * 0.55, 0.6, 0.6, STEAM);
    p.curve(x, y - h * 0.55, x + 2.5, y - h * 0.8, x + 0.5, y - h, 0.6, 0.6, STEAM);
  });
}

/** a little heart */
function heart(k: KK, x: number, y: number): void {
  if (k.small) return;
  k.p.part(hex('#a02048'), () => {
    k.p.oval(x - 1.2, y, 1.5, 1.5, hex('#f05080'));
    k.p.oval(x + 1.2, y, 1.5, 1.5, hex('#f05080'));
    k.p.poly([[x - 2.6, y + 0.4], [x + 2.6, y + 0.4], [x, y + 3.6]], hex('#f05080'));
  });
}

/** a small flower on a stem, growing at (x, ground) */
function bloom(k: KK, x: number, h: number, col: string): void {
  const p = k.p;
  p.part(LEAF, () => {
    p.line(x, 59, x, 59 - h, LEAF.d);
    p.poly([[x, 58], [x + 2.6, 56], [x + 0.6, 56.4]], LEAF.m);
  });
  p.part(mix(hex(col), BLACK, 0.45), () => {
    p.oval(x, 59 - h - 1, 1.9, 1.7, hex(col));
    p.dot(x, 59 - h - 1, hex('#f8e060'));
  });
}

// ------------------------------------------------------------------ Nurturers

/** Llamazing: cross-legged an inch off the floor, eyes shut, hooves on its knees, a ring of light behind its head */
const lotus: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const robe = k.c2;
  const hoof = ramp('#6a5040');
  shadow(k, 15);
  // a ring of light behind its head
  p.part(GOLD.o, () => {
    p.oval(31, 20, 12.5, 12.5, hex('#fff0a0'));
    p.oval(31, 20, 10.2, 10.2, 0);
  });
  if (!k.small) p.part(null, () => {
    for (const x of [22, 27, 32, 37, 42]) p.line(x, 54, x, 56 + (x % 2), k.c3.l);
  });
  // crossed legs: a low cushion of wool with a hoof poking out at each side
  for (const s of [-1, 1]) p.part(hoof, () => p.ball(31 + s * 15, 47, 3, 2.4, hoof));
  p.part(c, () => {
    p.ball(31, 47.5, 14.5, 5.4, c);
    p.masked(() => {
      p.curve(19, 47, 31, 43, 41, 50, 0.6, 0.6, c.d);
      p.curve(43, 47, 31, 44, 23, 50.5, 0.6, 0.6, c.d);
    });
  });
  fluff(k, c, [[31, 38.5, 8.6], [25.5, 41, 6], [36.5, 41, 6], [31, 33, 6]]);
  // a robe, off one shoulder
  shape(k, robe, [[24.5, 33.5], [30, 30.5], [38.5, 33], [42, 45], [20.5, 45]], () => {
    p.line(26, 34, 38, 44.5, robe.d);
    p.line(30, 32, 40.5, 42, robe.l);
    p.line(24, 38, 30, 44.5, robe.d);
  });
  arm(k, c, 31, 33, 31, 25, 3.4, 3);
  // hooves on its knees, tips pinched together
  for (const s of [-1, 1]) {
    arm(k, c, 31 + s * 7.5, 36.5, 31 + s * 13, 43, 3, 2.6);
    p.part(hoof, () => {
      p.ball(31 + s * 14, 44.5, 2.4, 2.2, hoof);
      p.oval(31 + s * 14, 44.5, 0.8, 0.8, 0);
    });
  }
  // topknot
  fluff(k, c, [[31, 11.5, 3.4], [28, 13.5, 2.6], [34, 13.5, 2.6]]);
  head(k, 31, 20, 7.8, 7.2);
  twinkle(k, 10, 26, k.c3.l, 1.5);
  twinkle(k, 52, 28, GOLD.l, 1.5);
};

/** Endeerment: a deep bow on one bent knee, antlers in bloom, flowers coming up wherever it puts a hoof */
const bower: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  const far = darker(c);
  const horn = ramp('#d8c8a0');
  const hoof = ramp('#4a3828');
  shadow(k, 23);
  bloom(k, 57, 5, '#f8b0d0');
  bloom(k, 40, 4, '#f8f8f8');
  // hind legs, rump held high
  arm(k, far, 44.5, 42, 43.5, 55.5, 2.6, 2);
  arm(k, c, 49, 42, 50.5, 55.5, 3, 2.2);
  for (const x of [43, 50]) p.part(hoof, () => p.ball(x, 57.3, 2.4, 1.8, hoof));
  fluff(k, w, [[56, 31.5, 2.8]]);
  // far foreleg stretched out in front
  arm(k, far, 27, 46, 15, 56, 2.4, 1.9);
  p.part(hoof, () => p.ball(13, 57.4, 2.4, 1.7, hoof));
  p.part(c, () => {
    p.limb(46, 37, 29, 42.5, 9.2, 7.6, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      for (const [x, y] of [[44, 31.5], [49, 34], [39, 34], [35, 37.5], [42, 37]] as [number, number][]) p.oval(x, y, 1.5, 1.2, w.m);
      p.oval(37, 47.5, 11, 2.6, w.m);
    });
  });
  // near foreleg folded under: down on one knee
  bend(k, c, 30.5, 47, 27, 57, 36, 57.5, 2.9, 2);
  p.part(hoof, () => p.ball(37.5, 57.6, 2.2, 1.6, hoof));
  // neck down and forward
  arm(k, c, 26.5, 41, 17, 37.5, 5.6, 4.4);
  if (!k.back) shape(k, w, [[22, 42.5], [29, 43.5], [27.5, 49], [25.5, 46.5], [24, 51], [22, 46.5]], undefined, 'outer');
  // antlers, in blossom
  for (const [dx, far2] of [[-4.5, true], [0, false]] as [number, boolean][]) {
    const r = far2 ? darker(horn) : horn;
    p.part(r, () => {
      p.limb(17 + dx, 28, 21 + dx * 1.8, 13, 1.5, 1.1, r.m);
      p.limb(19.5 + dx * 1.4, 20, 27 + dx * 1.6, 15, 1.2, 0.8, r.m);
      p.limb(20.5 + dx * 1.6, 15.5, 16 + dx * 1.8, 7, 1.1, 0.8, r.m);
      p.limb(21 + dx * 1.8, 13, 26 + dx * 2, 6, 1, 0.7, r.m);
      p.bevel(r);
    });
    if (!k.small) p.part(null, () => {
      for (const [x, y, col] of [[27, 15, '#f8b0d0'], [16, 7, '#f8f8f8'], [26, 6, '#f8b0d0'], [21, 13, '#78c060'], [19, 20, '#78c060']] as [number, number, string][]) {
        p.oval(x + dx * 1.7, y, 1.5, 1.4, hex(col));
        p.dot(x + dx * 1.7, y, hex('#f8e060'));
      }
    });
  }
  headSide(k, 13.5, 33.5, 7.2);
  bloom(k, 5, 6, '#f8b0d0');
  bloom(k, 22, 4, '#f8e060');
  heart(k, 33, 24);
};

/** Motherclucker: chicks tucked under one wing, the other flared wide, and a look that says try it */
const broody: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const red = k.c3;
  const chick = ramp('#f8d848');
  shadow(k, 25);
  // the nest
  p.part(STRAW, () => {
    p.ball(32, 55, 24, 5.5, STRAW);
    if (!k.small) p.masked(() => {
      for (let i = 0; i < 9; i++) p.line(10 + i * 5.2, 53 + (i % 3), 14 + i * 5.2, 57 + (i % 2), STRAW.o);
    });
  });
  coat(k, 32, 43, 17, 12.5, c, 'full', false);
  if (!k.back && !k.small) p.part(null, () => {
    for (const [x, y] of [[29, 44], [35, 44], [32, 48], [26, 49], [38, 49]] as [number, number][]) {
      p.over(x - 1, y, c.d);
      p.over(x, y + 1, c.d);
      p.over(x + 1, y, c.d);
    }
  });
  // the other wing is up and flared: come any closer
  shape(k, pale(k.c2), [[43, 39], [47, 25], [51, 13], [54.5, 20], [59, 14], [59.5, 23], [63, 22], [61, 30], [63, 35], [57, 37], [58, 42], [50, 42]], () => {
    p.line(45, 37, 51, 16, k.c2.m);
    p.line(48, 38, 58, 17, k.c2.m);
    p.line(51, 39, 61, 25, k.c2.m);
    p.line(53, 40, 61, 33, k.c2.m);
  });
  // the neck and head
  coat(k, 32, 31, 8, 7, c, 'outer', false);
  p.part(red, () => {
    for (const [x, y, r] of [[28.5, 14.5, 2.6], [32, 12.8, 3.1], [35.5, 14.5, 2.6]] as [number, number, number][]) p.ball(x, y, r, r, red);
  });
  head(k, 32, 23, 9, 8.4);
  if (!k.back) p.part(red, () => {
    p.ball(30.4, 31.2, 1.6, 2.4, red);
    p.ball(33.6, 31.2, 1.6, 2.4, red);
  });
  // chicks, then the wing over them
  for (const [x, y, s] of [[8.5, 53.5, -1], [17, 55.5, 1]] as [number, number, number][]) {
    p.part(chick, () => p.ball(x, y, 4, 3.8, chick));
    if (!k.back) p.part(null, () => {
      p.oval(x - 1.2 + s * 0.4, y - 0.3, 0.8, 1, BLACK);
      p.oval(x + 1.6 + s * 0.4, y - 0.3, 0.8, 1, BLACK);
      p.poly([[x - 0.8 + s * 0.4, y + 1], [x + 1.2 + s * 0.4, y + 1], [x + 0.2 + s * 0.4, y + 2.6]], hex('#f08030'));
    });
  }
  shape(k, pale(k.c2), [[21, 35], [10, 40], [3, 49], [7, 51.5], [12, 50], [15, 53.5], [20, 51], [24, 54], [27, 46]], () => {
    p.line(19, 38, 8, 49, k.c2.m);
    p.line(22, 40, 15, 52, k.c2.m);
    p.line(24, 43, 22, 52, k.c2.m);
  });
  // a third one has climbed up for a better view
  p.part(chick, () => p.ball(44.5, 31.5, 3.2, 3, chick));
  if (!k.back) p.part(null, () => {
    p.dot(43.5, 31, BLACK);
    p.dot(45.8, 31, BLACK);
    p.dot(44.6, 32.4, hex('#f08030'));
  });
};

/** Capybarista: up to its chin in a hot tub, holding out a mug of something warm. It already knows your order */
const tub: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const mug = pale(k.c2);
  shadow(k, 24);
  steam(k, 9, 31, 9);
  steam(k, 16, 27, 7);
  // shoulders, the mug arm, and the head
  coat(k, 29, 35, 12.5, 8, c, 'full', false);
  arm(k, c, 38, 35, 47.5, 30.5, 3.2, 2.8);
  for (const s of [-1, 1]) p.part(c, () => {
    p.ball(28 + s * 7.6, 15.5, 2.8, 2.8, c);
    if (!k.back) p.oval(28 + s * 7.6, 16, 1.4, 1.4, c.dd ?? c.d);
  });
  p.part(c, () => {
    p.ball(28, 23, 10.4, 9, c);
    p.ball(27.5, 29, 8.2, 5.6, c);
  });
  if (!k.back) {
    p.part(null, () => {
      p.oval(27.5, 29.5, 6.4, 4, c.l, true);
      p.oval(27.5, 26.6, 2.6, 1.5, BLACK);
      p.dot(26.6, 26.1, hex('#786868'));
      p.line(27.5, 28, 27.5, 30, BLACK);
      p.line(24.5, 31.2, 27.5, 30.4, BLACK);
      p.line(27.5, 30.4, 30.5, 31.2, BLACK);
      p.oval(19.5, 26, 1.8, 1, PINK, true);
      p.oval(36, 26, 1.8, 1, PINK, true);
    });
    eyeAt(k, 22.5, 21.5, 'happy', 1, true);
    eyeAt(k, 33.5, 21.5, 'happy', 1, false);
  }
  // the mug
  p.part(mug, () => {
    p.oval(57.5, 26, 2.6, 3, mug.m);
    p.oval(57.5, 26, 1.1, 1.5, 0);
  });
  shape(k, mug, [[48.5, 21.5], [56.5, 21.5], [56, 30.5], [49, 30.5]], () => {
    p.oval(52.5, 22, 3.6, 1.1, hex('#6a4028'));
    p.oval(52.5, 26.5, 1.4, 1.4, k.c3.m);
  });
  paw(k, 49.5, 30.5, 2.8, 2.4, c);
  steam(k, 52, 19.5, 9);
  // the water, a yuzu bobbing in it, and the staves of the tub in front
  p.part(WATER, () => {
    p.oval(32, 39.5, 22.5, 4, WATER.m);
    p.masked(() => {
      p.curve(15, 39, 22, 41.5, 30, 40.5, 0.6, 0.6, WATER.l);
      p.curve(36, 41.5, 43, 42.5, 49, 40, 0.6, 0.6, WATER.l);
      p.oval(29, 38.5, 14.5, 2, WATER.l);
    });
  });
  p.part(BARK, () => {
    p.poly([[9, 37], [55, 37], [52, 60], [12, 60]], BARK.m);
    p.oval(32, 38.5, 23, 4.6, 0);
    p.bevel(BARK, 2);
    p.masked(() => {
      for (let x = 15; x < 52; x += 6) p.line(x, 40, x + (x < 32 ? 1 : -1), 60, BARK.d);
      for (const y of [47, 55]) {
        p.limb(8, y, 56, y, 1.3, 1.3, STEEL.m);
        p.line(8, y + 1.4, 56, y + 1.4, STEEL.o);
      }
    });
  });
  p.part(hex('#b07818'), () => {
    p.oval(43, 39.4, 2.4, 2.2, hex('#f8d040'));
    p.dot(42.4, 38.6, hex('#fff4b0'));
  });
  // a small bird has taken the edge of the tub
  const bird = ramp('#f8d040');
  p.part(bird, () => {
    p.ball(12.5, 33.5, 3.4, 3.2, bird);
    p.poly([[15, 34.5], [19, 32], [16, 36.5]], bird.d);
  });
  if (!k.back) p.part(null, () => {
    p.dot(11.5, 32.8, BLACK);
    p.poly([[9.5, 33.5], [7, 34.3], [9.5, 35]], hex('#f08030'));
  });
};

/** Casserowl: both wings held wide open, head on one side. It is offering a hug, and it will wait */
const hugger: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  shadow(k, 20);
  // a low perch
  bend(k, BARK, 16, 58, 32, 56, 48, 58.5, 2.2, 1.8);
  for (const s of [-1, 1]) p.part(GOLD, () => {
    for (const d of [-2.4, 0, 2.4]) p.limb(32 + s * 5.5, 55, 32 + s * 5.5 + d, 57.4, 1.1, 0.8, GOLD.d);
  });
  // wings open like arms, pale underneath
  for (const s of [-1, 1]) {
    p.part(c, () => {
      p.poly([[32 + s * 9, 33], [32 + s * 20, 27], [32 + s * 30, 29], [32 + s * 28.5, 36], [32 + s * 30, 41], [32 + s * 25.5, 43], [32 + s * 25, 48.5], [32 + s * 20, 47.5], [32 + s * 17.5, 52], [32 + s * 13, 49], [32 + s * 9, 50]], c.m);
      p.bevel(c);
      if (!k.back) p.masked(() => {
        p.poly([[32 + s * 10, 36], [32 + s * 20, 30.5], [32 + s * 27, 32], [32 + s * 26, 38], [32 + s * 23, 42], [32 + s * 18, 45], [32 + s * 12, 46]], w.m);
        p.poly([[32 + s * 10, 36], [32 + s * 19, 31.5], [32 + s * 23, 33], [32 + s * 19, 39], [32 + s * 12, 42]], w.l);
        for (let i = 0; i < 4; i++) p.line(32 + s * (14 + i * 3.6), 34 - i * 0.6, 32 + s * (12.5 + i * 3.6), 47 - i * 0.4, k.c2.d);
      });
    });
  }
  coat(k, 32, 43.5, 11.5, 12.5, c, 'full', false);
  if (!k.back) p.part(null, () => {
    p.oval(32, 45.5, 7.6, 9.4, w.m, true);
    p.oval(31.5, 44.5, 6.2, 8, w.l, true);
    if (!k.small) for (const [x, y] of [[28.5, 47], [35, 48], [31.5, 51], [27.5, 52], [36, 53], [32, 44]] as [number, number][]) p.over(x, y, c.m);
  }, 'outer');
  // a round head, a little on one side, with a heart-shaped face
  for (const s of [-1, 1]) tuft(k, 30 + s * 9, 13.5, s * 3.5, -5.5, c, 2.6);
  p.part(c, () => {
    p.ball(30, 21, 12.5, 11, c);
    if (!k.back) p.masked(() => {
      p.oval(25.2, 20.5, 6.4, 7.2, w.l);
      p.oval(34.8, 20.5, 6.4, 7.2, w.l);
      p.poly([[21, 24], [39, 24], [30, 31.5]], w.l);
      p.oval(25.4, 25, 4.8, 2.8, w.m);
      p.oval(34.6, 25, 4.8, 2.8, w.m);
    });
  });
  if (!k.back) {
    face(k, 30, 20.5, 5, 0.95, -99);
    p.part(k.c3, () => p.poly([[28.4, 24], [31.6, 24], [30, 27.6]], k.c3.m));
    p.part(null, () => {
      p.oval(22, 25.5, 1.8, 1, PINK, true);
      p.oval(38, 25.5, 1.8, 1, PINK, true);
    });
  }
  heart(k, 49, 15);
};

// ------------------------------------------------------------------ Berserkers

/** Wolverrage: backed into a corner and past caring. Low, wide, every hair on end, and the scream has started */
const cornered: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const tan = k.c2;
  const far = darker(c);
  shadow(k, 26);
  // hackles: the whole back standing up behind its head
  shape(k, far, [[7, 42], [10, 30], [14.5, 34], [16.5, 21], [21.5, 27], [24, 14], [28.5, 21], [32, 8], [35.5, 21], [40, 14], [42.5, 27], [47.5, 21], [49.5, 34], [54, 30], [57, 42], [32, 48]], () => {
    p.curve(12, 39, 32, 19, 52, 39, 1.7, 1.7, tan.m);
    p.curve(14, 41, 32, 24, 50, 41, 0.6, 0.6, tan.d);
  }, 'full', 2);
  for (const s of [-1, 1]) {
    coat(k, 32 + s * 17.5, 47.5, 6.4, 7.6, far, 'full', false);
    paw(k, 32 + s * 20, 57.3, 4.2, 2.1, far);
  }
  coat(k, 32, 47, 11.5, 8.5, c, 'full', false);
  // forelegs braced wide, claws dug in
  for (const s of [-1, 1]) {
    arm(k, c, 32 + s * 9.5, 42, 32 + s * 18.5, 53, 5, 4.2);
    paw(k, 32 + s * 19.5, 55.8, 5.6, 3, c);
    claws(k, 32 + s * 19.5, 57, s * 0.4, 1, 2.3, 3.6);
  }
  if (!k.small) p.part(null, () => {
    for (const s of [-1, 1]) {
      p.line(32 + s * 25, 58, 32 + s * 29, 56.5, c.o);
      p.line(32 + s * 13, 59, 32 + s * 10, 60, c.o);
    }
  });
  for (const s of [-1, 1]) p.part(c, () => {
    p.ball(32 + s * 9.5, 27.5, 3.3, 3.3, c);
    if (!k.back) p.oval(32 + s * 9.5, 28, 1.6, 1.6, c.dd ?? c.d);
  });
  // the jaw has dropped right open
  p.part(c, () => p.ball(32, 47, 7, 3.8, c));
  p.part(c, () => {
    p.ball(32, 35, 11.5, 9.5, c);
    if (!k.back) p.masked(() => {
      p.oval(32, 29, 9.5, 2.6, tan.m);
      p.oval(32, 38.5, 6, 3, tan.d);
    });
  });
  if (!k.back) {
    p.part(BLACK, () => {
      p.poly([[24.5, 39.5], [39.5, 39.5], [37.5, 48], [26.5, 48]], hex('#581018'));
      p.oval(32, 46.5, 4, 2, PINK);
      for (const [x, d] of [[26.2, 1], [36, 1]] as [number, number][]) p.poly([[x, 39.5], [x + 2.4, 39.5], [x + 1.2 * d, 44]], WHITEC);
      for (const x of [28, 34.4]) p.poly([[x, 48], [x + 2, 48], [x + 1, 45]], WHITEC);
      for (const x of [30, 32, 34]) p.dot(x, 40, WHITEC);
    });
    p.part(null, () => {
      p.oval(32, 37.4, 2.3, 1.5, BLACK);
      p.line(26.5, 36.6, 29.5, 37.6, c.o);
      p.line(37.5, 36.6, 34.5, 37.6, c.o);
      // old scars
      p.line(38, 27, 41, 33, tan.l);
      p.line(21, 43, 25, 45, tan.l);
    });
    face(k, 32, 32.2, 5.6, 0.95, -99);
    if (!k.small) p.part(SPIT_O, () => {
      p.oval(20.5, 44, 1, 1.6, SPIT);
      p.oval(44, 45.5, 1, 1.6, SPIT);
      p.oval(41, 50.5, 0.9, 1.3, SPIT);
    });
  }
};

/** Gandemonium: neck down, wings up, coming straight at you with its bill wide open */
const honker: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const dk = k.c2;
  const o = k.c3;
  shadow(k, 22);
  // far wing
  shape(k, darker(c), [[38, 36], [31, 15], [38, 15], [41, 22], [45, 21], [46, 34]], () => p.poly([[31, 15], [38, 15], [41, 22], [38, 24]], dk.m));
  // one foot down hard, one kicked out behind
  p.part(o, () => {
    p.limb(41, 48, 38.5, 56, 1.5, 1.3, o.m);
    p.poly([[39.5, 55.5], [31.5, 58.8], [41, 58.8]], o.m);
  });
  p.part(o, () => {
    p.limb(49, 47, 55, 52, 1.5, 1.3, o.m);
    p.poly([[54.5, 51], [60, 51.5], [57, 56.5]], o.m);
  });
  shape(k, c, [[53, 36], [61.5, 31], [60.5, 40], [55, 44]], () => p.line(55, 38, 60, 34, c.d));
  coat(k, 44, 40, 12, 9.5, c, 'full', false);
  p.part(c, () => {
    p.curve(35, 39.5, 27, 35, 20.5, 42, 4.8, 3.6, c.m);
    p.bevel(c);
  }, 'outer');
  // near wing, thrown up
  shape(k, c, [[40, 37], [42, 12], [49, 8], [53, 15.5], [58, 15], [56.5, 23.5], [61.5, 26.5], [55.5, 32], [51, 39]], () => {
    p.poly([[42, 12], [49, 8], [53, 15.5], [58, 15], [56.5, 23.5], [61.5, 26.5], [58, 30], [52.5, 23], [46.5, 19.5]], dk.m);
    p.line(44, 34, 46, 20, c.d);
    p.line(47.5, 35, 52, 24, c.d);
    p.line(51, 36, 57, 30, c.d);
  });
  // the head and that bill
  if (!k.back) p.part(BLACK, () => {
    p.poly([[16, 41.5], [7.5, 40], [8.5, 48.5], [16.5, 45.5]], hex('#701828'));
    p.limb(15, 44.5, 10, 45.5, 1.3, 1, PINK);
  });
  p.part(o, () => {
    p.poly([[16.5, 39], [5.5, 36.5], [6.5, 40], [16, 42.5]], o.m);
    p.poly([[16, 45], [7, 49.5], [9.5, 50.6], [17, 47]], o.m);
    p.bevel(o);
    if (!k.small) p.masked(() => {
      for (const x of [8.5, 10.5, 12.5]) {
        p.dot(x, 41.2 - (12.5 - x) * 0.2, WHITEC);
        p.dot(x + 0.5, 48 - (x - 8.5) * 0.5, WHITEC);
      }
    });
  });
  p.part(c, () => p.ball(19, 42, 5.3, 4.7, c));
  if (!k.back) {
    eyeAt(k, 19.8, 40.6, 'wide', 0.62, false);
    p.part(null, () => p.line(16.5, 37.6, 22.5, 39.2, BLACK));
    if (!k.small) p.part(null, () => {
      p.curve(4.5, 34, 1.5, 43, 4.5, 52, 0.6, 0.6, WHITEC);
      p.curve(2.5, 37, 0.5, 43, 2.5, 49, 0.6, 0.6, WHITEC);
      p.line(21, 31, 20, 28, hex('#e83030'));
      p.line(24, 32, 25.5, 29.5, hex('#e83030'));
      for (const [x0, y0, x1, y1] of [[31, 56.5, 28.5, 54.5], [44, 57.5, 46.5, 56]] as [number, number, number, number][]) p.line(x0, y0, x1, y1, c.o);
    });
  }
  // feathers shaken loose
  for (const [x, y, dx] of [[27, 22, 3], [33, 9, -3]] as [number, number, number][]) shape(k, c, [[x, y], [x + dx, y - 5], [x + dx * 0.4, y + 0.5]]);
};

/** Chihuahorror: almost nothing but ears, eyes and teeth, braced on four tiny legs and shaking with it */
const gremlin: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const dk = k.c2;
  shadow(k, 16);
  // the tail, curled up tight over its back
  bend(k, c, 39, 45, 49, 46, 47, 37.5, 1.9, 1.2);
  for (const s of [-1, 1]) {
    arm(k, darker(c), 32 + s * 7.5, 49, 32 + s * 11.5, 55.5, 1.9, 1.6);
    paw(k, 32 + s * 12, 57.4, 2.6, 1.7, darker(c));
  }
  // hackles
  shape(k, dk, [[24.5, 44], [26, 37.5], [28.5, 41], [30.5, 35.5], [32.5, 40], [35, 35.5], [36.5, 41], [39, 37.5], [40, 44]]);
  coat(k, 32, 46, 8, 6, c, 'full', false);
  for (const s of [-1, 1]) {
    arm(k, c, 32 + s * 4.5, 48, 32 + s * 6.5, 56, 2.2, 1.9);
    paw(k, 32 + s * 7, 57.5, 3, 1.9, pale(dk));
    claws(k, 32 + s * 7, 58, s * 0.3, 1, 1.2, 1.8);
  }
  // a collar with studs on
  if (!k.back) shape(k, k.c3, [[25.5, 38.5], [38.5, 38.5], [37.5, 42], [26.5, 42]], () => {
    for (const x of [28.5, 32, 35.5]) p.dot(x, 40, GOLD.l);
  });
  // ears the size of the rest of it
  for (const s of [-1, 1]) p.part(c, () => {
    p.poly([[32 + s * 6, 19], [32 + s * 27, 2.5], [32 + s * 29.5, 14], [32 + s * 14, 29]], c.m);
    if (s === 1) p.poly([[59, 9], [56, 11.5], [60.5, 13]], 0);
    p.bevel(c);
    if (!k.back) p.masked(() => p.poly([[32 + s * 10.5, 20.5], [32 + s * 25, 7], [32 + s * 26, 14], [32 + s * 15.5, 25.5]], mix(PINK, c.m, 0.25)));
  });
  head(k, 32, 27, 13.5, 11, { sz: 1.22 });
  if (!k.back && !k.small) p.part(null, () => {
    // brows, wrinkles, a vein
    p.line(22.5, 20.5, 29, 23, BLACK);
    p.line(41.5, 20.5, 35, 23, BLACK);
    p.line(29.5, 31.5, 31, 30.5, c.o);
    p.line(34.5, 31.5, 33, 30.5, c.o);
    const red = hex('#e83030');
    p.line(42, 15.5, 43, 16.5, red);
    p.line(45, 16.5, 46, 15.5, red);
    p.line(42, 19.5, 43, 18.5, red);
    p.line(45, 18.5, 46, 19.5, red);
    // shaking
    for (const s of [-1, 1]) {
      p.line(32 + s * 19, 30, 32 + s * 21, 32, c.o);
      p.line(32 + s * 21, 32, 32 + s * 19, 34, c.o);
      p.line(32 + s * 16, 45, 32 + s * 18, 47, c.o);
      p.line(32 + s * 18, 47, 32 + s * 16, 49, c.o);
    }
  });
};

/** Cockadoodoom: up on a post with its chest out and its head thrown back, telling the whole valley */
const crower: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const dk = k.c2;
  const g = k.c3;
  const comb = ramp('#e83838');
  shadow(k, 14);
  // the tail: long sickle feathers arching up and over
  for (const [cx, cy, x1, y1, r] of [[52, 2, 61, 27, 2.8], [56, 12, 61.5, 38, 2.6], [57, 24, 58, 48, 2.4], [51, 32, 52, 51, 2.2]] as [number, number, number, number, number][]) {
    p.part(dk, () => {
      p.curve(41, 33, cx, cy, x1, y1, r, 0.9, dk.m);
      p.bevel(dk);
      if (!k.small) p.masked(() => p.curve(41.5, 32, cx - 1, cy + 2, x1 - 1.5, y1 - 2, 0.5, 0.5, dk.l));
    });
  }
  // the post
  shape(k, BARK, [[26.5, 46.5], [35.5, 46.5], [36.5, 60], [25.5, 60]], () => {
    p.oval(31, 47, 4.6, 1.3, BARK.l);
    p.line(29, 50, 29.5, 58, BARK.d);
    p.line(33, 52, 33, 59, BARK.d);
  }, 'full', 2);
  for (const x of [29, 34]) p.part(g, () => {
    p.limb(x + 1, 41, x, 45.5, 1.3, 1.2, g.d);
    for (const d of [-2.4, 0, 2.4]) p.limb(x, 45.5, x + d - 1, 47.2, 1, 0.8, g.d);
    p.limb(x + 0.5, 43.5, x + 3, 42.5, 0.8, 0.5, g.d);
  });
  coat(k, 35, 34.5, 9.5, 8.5, c, 'full', false);
  coat(k, 28.5, 31.5, 7.4, 8.4, c, 'outer', false);
  // the wing, held tight
  shape(k, dk, [[31, 31], [41, 30], [45, 36.5], [38, 40], [32, 37.5]], () => {
    p.line(33, 34, 42, 33.5, g.m);
    p.line(34, 36.5, 41, 37, g.d);
  });
  // neck stretched up and back, hackles gold
  p.part(c, () => {
    p.curve(27, 27, 23.5, 18, 28, 10.5, 4.8, 3.5, c.m);
    p.bevel(c);
    p.masked(() => {
      for (const [x, y] of [[24.5, 26], [27, 28.5], [29.5, 26], [25, 21.5], [28.5, 22], [26, 17]] as [number, number][]) p.line(x, y - 2.5, x + 0.5, y + 2, g.m);
    });
  }, 'outer');
  p.part(comb, () => {
    for (const [x, y, r] of [[30.5, 4.6, 2.2], [33.5, 6.4, 2.3], [35, 9.6, 2]] as [number, number, number][]) p.ball(x, y, r, r, comb);
  });
  if (!k.back) p.part(comb, () => p.ball(25.5, 14, 1.7, 2.6, comb));
  // beak open to the sky
  p.part(g, () => {
    p.poly([[26.5, 6], [19.5, 1.5], [25, 9]], g.m);
    p.poly([[24.5, 9.6], [17.5, 7.5], [25, 12]], g.d);
  });
  p.part(c, () => p.ball(29, 9, 4.7, 4.5, c));
  if (!k.back) {
    eyeAt(k, 29.6, 8.6, 'angry', 0.62, false);
    if (!k.small) p.part(null, () => {
      p.line(15, 3, 11.5, 1.5, g.l);
      p.line(13.5, 7, 9.5, 7.5, g.l);
      p.line(15, 11.5, 11.5, 13.5, g.l);
    });
  }
};

// ------------------------------------------------------------------ Tricksters

/** Kleptocoon: on tiptoe with the night's takings over its shoulder and a finger to its lips */
const sneak: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  const dark = ramp('#383440');
  const sack = ramp('#c8a868');
  shadow(k, 19);
  // ringed tail, held out for balance
  p.part(c, () => {
    p.curve(41, 47, 56, 50, 58.5, 37, 3.8, 3, c.m);
    p.bevel(c);
    p.masked(() => {
      for (const [x, y] of [[46, 48.5], [52, 47.5], [56.5, 43.5], [58.5, 38]] as [number, number][]) p.oval(x, y, 1.7, 4.4, dark.m);
    });
  });
  // the swag
  p.part(sack, () => {
    p.ball(47, 23.5, 11, 10, sack);
    p.poly([[36, 21], [41, 19], [41, 26]], sack.m);
    if (!k.small) p.masked(() => {
      p.poly([[49, 25], [54, 25], [54, 30], [49, 30]], sack.d);
      p.line(41, 20, 41.5, 26, sack.o);
      p.curve(42, 17, 47, 15, 52, 17.5, 0.6, 0.6, sack.l);
    });
  });
  if (!k.small) p.part(GOLD.o, () => {
    p.oval(55.5, 34.5, 1.5, 1.5, GOLD.m);
    p.oval(52, 39.5, 1.4, 1.4, GOLD.m);
  });
  // far leg up, mid step
  bend(k, darker(c), 33, 46, 24.5, 45.5, 24, 55, 3, 2.2);
  paw(k, 22.5, 57.4, 3.3, 1.8, dark);
  p.part(c, () => {
    p.limb(36.5, 44.5, 30.5, 31.5, 7, 6, c.m);
    p.bevel(c, 2);
  });
  if (!k.back) p.part(null, () => p.oval(31, 39.5, 3.4, 6.5, w.m, true), 'outer');
  bend(k, c, 37.5, 47, 43, 52, 40, 56.5, 3.2, 2.3);
  paw(k, 39, 58, 3, 1.6, dark);
  // one paw holds the neck of the sack
  arm(k, c, 34, 31.5, 37, 24, 2.8, 2.5);
  paw(k, 37.5, 22.5, 2.8, 2.6, dark);
  // the head: mask, brow, whiskers of fur
  for (const s of [-1, 1]) shape(k, c, [[25 + s * 4, 15], [25 + s * 8.5, 8.5], [25 + s * 9.5, 17]], () => p.poly([[25 + s * 5.5, 14.5], [25 + s * 8, 11], [25 + s * 8.6, 15.5]], dark.m));
  for (const s of [-1, 1]) {
    tuft(k, 25 + s * 8.4, 23, s * 5, 1.5, c, 2.4);
    tuft(k, 25 + s * 7.6, 25.5, s * 4, 3, c, 2);
  }
  p.part(c, () => {
    p.ball(25, 21, 9.6, 8.6, c);
    if (!k.back) p.masked(() => {
      p.oval(25, 17, 8.4, 2.2, w.l);
      p.oval(25, 21, 9.4, 3.1, dark.m);
      p.oval(25, 21, 1.2, 3.1, c.m);
    });
  });
  if (!k.back) {
    p.part(null, () => p.ball(25, 26, 4.4, 3.2, w), 'outer');
    p.part(null, () => p.oval(25, 24.4, 1.5, 1.1, BLACK));
    face(k, 25, 21, 4.4, 0.82, 27);
    // shh
    arm(k, c, 30, 33.5, 23, 31, 2.6, 2.3);
    p.part(dark, () => {
      p.ball(22, 30, 2.4, 2.3, dark);
      p.limb(22.5, 29, 23.5, 26, 1, 0.8, dark.m);
    });
    if (!k.small) p.part(null, () => {
      p.line(15, 58, 12, 57, c.o);
      p.line(16, 55.5, 13.5, 53.5, c.o);
    });
  } else arm(k, c, 30, 33.5, 23, 31, 2.6, 2.3);
};

/** Corvillain: its own wings for a cloak, one feathered hand raised, explaining exactly how you lose */
const cloak: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const sheen = k.c2;
  const v = k.c3;
  const beak = ramp('#e0d4b8');
  const hd = ramp(mix(sheen.l, v.m, 0.3));
  shadow(k, 15);
  // a dead branch to hold forth from
  p.part(BARK, () => {
    p.limb(31, 60, 31.5, 49, 3, 2.6, BARK.m);
    p.limb(31, 52, 16, 49.5, 2, 1.2, BARK.m);
    p.limb(32, 51.5, 46, 50, 2, 1.4, BARK.m);
    p.limb(42, 50.5, 47, 46, 1.2, 0.8, BARK.m);
    p.bevel(BARK);
  });
  // tail feathers hang below the cloak
  shape(k, sheen, [[28, 44], [36, 44], [37, 56], [34, 54], [32, 57.5], [30, 54], [27, 56]]);
  // the raised wing
  p.part(c, () => {
    p.limb(41, 27, 51, 17, 3.4, 2.4, c.m);
    for (const [x, y] of [[53, 4], [58, 7.5], [61, 13.5], [59.5, 20]] as [number, number][]) p.limb(51, 17, x, y, 1.9, 0.7, c.m);
    p.bevel(c);
    if (!k.small) p.masked(() => {
      p.line(43, 26, 51, 18, sheen.l);
      p.line(51, 16, 53.5, 6, sheen.l);
    });
  });
  // the lining shows where the wing lifts
  shape(k, v, [[41, 25], [50.5, 19], [47, 36]], () => p.line(43, 26, 48, 33, v.d));
  // the cloak
  shape(k, c, [[23, 21], [41, 21], [45.5, 33], [47.5, 45], [43, 43.5], [41, 48], [37, 44.5], [34, 49], [31, 44.5], [27.5, 48.5], [25, 44], [20, 46.5], [18.5, 34]], () => {
    p.poly([[20, 43], [47.5, 42], [47.5, 45], [20, 46.5]], v.d);
    for (const [x0, x1] of [[26, 22.5], [38, 41.5], [23, 20.5], [42, 45]] as [number, number][]) p.line(x0, 26, x1, 43, sheen.m);
  }, 'full', 2);
  // the other wing holds it shut
  if (!k.back) shape(k, sheen, [[19, 31.5], [28, 30], [34.5, 34.5], [32, 37.5], [34, 39.5], [29, 40.5], [27, 38], [22, 39]], () => p.line(21, 33.5, 31, 35, sheen.l));
  // the collar stands up either side of its head
  for (const s of [-1, 1]) shape(k, c, [[32 + s * 6, 24], [32 + s * 14.5, 8.5], [32 + s * 12, 23.5]], () => p.poly([[32 + s * 7.5, 22.5], [32 + s * 13, 12.5], [32 + s * 11, 22.5]], v.d));
  // swept-back crown feathers, its own
  for (const [x, y, dx, dy] of [[34, 9, 5, -5], [36.5, 11, 6, -2.5], [30.5, 8.5, 2, -6]] as [number, number, number, number][]) tuft(k, x, y, dx, dy, c, 1.8);
  p.part(c, () => p.ball(32, 16, 8, 7.4, hd));
  if (!k.back) {
    p.part(beak, () => {
      p.poly([[27.8, 17.4], [36.2, 17.4], [31, 28.5]], beak.m);
      p.masked(() => {
        p.poly([[32, 17.4], [36.2, 17.4], [31, 28.5]], beak.d);
        p.line(29, 20.4, 34.5, 20.4, beak.o);
        p.dot(30, 18.6, beak.l);
      });
    });
    face(k, 32, 14.4, 4.3, 1.1, -99);
    if (!k.small) p.part(null, () => {
      p.line(25, 10, 30, 11.8, BLACK);
      p.line(39, 10, 34, 11.8, BLACK);
    });
  }
  twinkle(k, 55, 28, v.l, 1.5);
  twinkle(k, 10, 14, v.l, 1.5);
};

/** Polecatapult: already in the air and at full stretch. The dust has not caught up */
const missile: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  const dk = k.c3;
  const dust = ramp('#e0d8c8');
  shadow(k, 17);
  // where it left the ground
  p.part(dust, () => {
    p.oval(50, 57.5, 11, 2.6, dust.m);
    p.oval(50, 57, 8, 1.4, 0);
  });
  fluff(k, dust, [[42, 55, 3], [58, 55.5, 2.8], [52, 53, 2.2]]);
  if (!k.small) p.part(null, () => {
    for (const [x0, y0, x1, y1] of [[47, 33, 57, 42], [39, 46, 46, 52.5], [52, 28, 59, 34.5], [31, 42, 36, 46.5]] as [number, number, number, number][]) p.line(x0, y0, x1, y1, WHITEC);
  });
  // tail streaming behind
  p.part(dk, () => {
    p.curve(47, 44, 56, 43, 60.5, 52, 4.2, 1.4, dk.m);
    p.bevel(dk);
  });
  // hind legs kicked out straight behind
  arm(k, dk, 46, 43, 55.5, 45.5, 3, 2);
  arm(k, dk, 42, 45.5, 50, 53, 3, 2);
  claws(k, 56.5, 46, 1, 0.4, 1.1, 2);
  claws(k, 51, 54, 0.8, 0.8, 1.1, 2);
  p.part(c, () => {
    p.curve(46, 42.5, 40, 25, 23, 22.5, 5.2, 4.6, c.m);
    // deep chest, narrow waist, strong haunches: an animal, not a sausage
    p.oval(44.5, 40.5, 7.4, 6.6, c.m);
    p.oval(27, 24.5, 7, 6, c.m);
    p.bevel(c, 2);
    if (!k.back) p.masked(() => p.curve(44.5, 46, 38, 30, 21, 26.5, 2.6, 2.2, w.m));
  });
  // both front paws out ahead
  arm(k, dk, 26, 27.5, 13.5, 23, 2.3, 1.9);
  arm(k, dk, 22, 22, 11, 14.5, 2.4, 2);
  claws(k, 10.5, 14, -1, -0.7, 1.1, 2);
  claws(k, 12.5, 22.5, -1, -0.4, 1.1, 2);
  for (const [x, y] of [[21.5, 9.5], [26.5, 11]] as [number, number][]) p.part(c, () => {
    p.ball(x, y, 2.6, 2.6, c);
    if (!k.back) p.oval(x, y + 0.3, 1.3, 1.3, w.m);
  });
  p.part(c, () => {
    p.ball(21, 16.5, 6.8, 6.2, c);
    p.limb(18, 16, 12.5, 11.5, 3.6, 2.2, c.m);
    if (!k.back) p.masked(() => {
      p.oval(21.5, 15.5, 6.6, 2.5, dk.m);
      p.limb(17, 17, 12, 12.5, 2.2, 1.6, w.l);
      p.oval(25, 19.5, 2.6, 1.8, w.l);
    });
  });
  if (!k.back) {
    p.part(null, () => {
      p.oval(11.8, 10.8, 1.4, 1.2, BLACK);
      p.line(13, 14, 18, 18, BLACK);
    });
    eyeAt(k, 21.5, 15.2, 'fierce', 0.8, false);
  }
};

/** Shameleon: one foot lifted and not sure about putting it down, half hidden by a leaf, going pink from the tail up */
const shy: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  const blush = k.c3;
  shadow(k, 22);
  bend(k, BARK, 2, 49, 30, 45.5, 62, 50, 2.6, 2);
  // the tail, wound up tight
  p.part(c, () => {
    p.curve(46, 36, 59, 33, 58.5, 43, 3.6, 2.6, c.m);
    p.curve(58.5, 43, 58, 51, 51, 48.5, 2.6, 1.8, c.m);
    p.curve(51, 48.5, 47.5, 46, 51, 43.5, 1.8, 1.2, c.m);
    p.curve(51, 43.5, 54, 43, 53.5, 46, 1.2, 0.9, c.m);
    p.bevel(c);
    p.masked(() => {
      p.oval(57, 43, 5, 8, blush.m);
      for (let i = 0; i < 9; i++) p.dot(49 + (i % 3) * 2, 34 + i, blush.m);
    });
  });
  // far legs
  arm(k, darker(c), 40.5, 38, 43.5, 44.5, 2, 1.7);
  // body, with a ridge along the back, turning pink from the back end forwards
  shape(k, c, [[22, 26], [26, 21], [28, 23.5], [32, 19.5], [34, 22], [38.5, 19.5], [40, 22.5], [44, 21.5], [45, 25], [48.5, 26], [47, 30]]);
  p.part(c, () => {
    p.ball(36, 32, 13, 9.6, c);
    p.masked(() => {
      p.oval(49, 32, 6.5, 11, blush.m);
      for (let y = 23; y < 42; y++) for (let x = 38; x < 44; x++) if ((x + y) % 2 === 0 && x - 38 > ((y * 7) % 4)) p.dot(x, y, blush.m);
      p.oval(34, 39.5, 10, 2.6, w.m);
      if (!k.small) for (const [x, y] of [[30, 28], [35, 26], [33, 33], [39, 31], [28, 34]] as [number, number][]) p.oval(x, y, 1.2, 1, c.l);
    });
  });
  // hind foot clamped on the branch, front foot hovering
  arm(k, c, 44, 38, 46, 44, 2.3, 1.9);
  p.part(c, () => {
    p.ball(44.6, 45.5, 1.7, 2.2, c);
    p.ball(47.6, 45.5, 1.7, 2.2, c);
  });
  bend(k, c, 28, 37.5, 24, 41.5, 19, 39, 2.2, 1.8);
  p.part(c, () => {
    p.ball(17.6, 37.8, 1.6, 1.8, c);
    p.ball(17.8, 40.6, 1.6, 1.6, c);
  });
  // the head: a casque, a turret of an eye that has found you, and a small worried mouth
  shape(k, c, [[17, 24], [26, 14.5], [29, 27]], () => p.line(20, 23, 26, 16.5, c.l));
  p.part(c, () => {
    p.ball(19.5, 29.5, 8.4, 7, c);
    p.limb(15, 31, 10.5, 32.5, 4, 2.8, c.m);
    if (!k.back) p.masked(() => p.oval(14, 34.5, 6, 1.8, w.m));
  });
  if (!k.back) {
    p.part(c, () => {
      p.ball(20.5, 27.5, 4.3, 4.3, pale(c));
      p.oval(20.5, 27.5, 2.6, 2.6, c.d);
      p.oval(19.8, 27.8, 1.5, 1.6, BLACK);
      p.dot(19.2, 27, WHITEC);
    });
    p.part(null, () => {
      p.line(9, 34.4, 15, 33.6, BLACK);
      p.dot(15.6, 34.2, BLACK);
      p.oval(15.5, 30.5, 2, 1.2, PINK, true);
      p.dot(8.4, 31.4, BLACK);
    });
    if (!k.small) p.part(SPIT_O, () => p.poly([[27.5, 12], [29.6, 16.5], [25.6, 16.5]], SPIT));
  }
  // the leaf it is not really hiding behind
  p.part(LEAF, () => {
    p.line(6, 47, 7.5, 40, LEAF.o);
    p.poly([[7.5, 42], [2, 30], [6, 17], [13, 26], [12.5, 37]], LEAF.m);
    p.bevel(LEAF);
    p.masked(() => {
      p.line(7.5, 41, 6.5, 20, LEAF.d);
      p.line(7, 33, 3.5, 29, LEAF.d);
      p.line(7, 30, 11.5, 26, LEAF.d);
    });
  });
};

/** Acrobat: one foot on the wire, the other out, wings thrown up for the crowd */
const wirewalker: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const mem = k.c2;
  const g = k.c3;
  shadow(k, 10);
  // the wire, sagging where it stands
  p.part(hex('#5a5040'), () => {
    p.line(0, 52, 32, 56, hex('#d8c8a0'));
    p.line(32, 56, 63, 52, hex('#d8c8a0'));
  });
  // wings up in a V: skin stretched between long finger bones
  for (const s of [-1, 1]) {
    p.part(mem, () => {
      p.poly([[32 + s * 5, 35], [32 + s * 12, 22], [32 + s * 27, 5], [32 + s * 29, 17.5], [32 + s * 24.5, 19], [32 + s * 26.5, 27.5], [32 + s * 20, 27], [32 + s * 20, 35.5], [32 + s * 13, 33.5], [32 + s * 11, 41]], mem.m);
      p.bevel(mem);
      if (!k.small) p.masked(() => {
        p.line(32 + s * 13, 23, 32 + s * 12, 38, mem.d);
        p.line(32 + s * 14, 22, 32 + s * 20, 34, mem.d);
      });
    });
    p.part(c, () => {
      p.limb(32 + s * 5, 35, 32 + s * 12, 22, 2, 1.5, c.m);
      p.limb(32 + s * 12, 22, 32 + s * 27, 5, 1.5, 0.8, c.m);
      p.limb(32 + s * 12, 22, 32 + s * 26, 26.5, 1.1, 0.7, c.m);
      p.limb(32 + s * 12, 22, 32 + s * 20, 34.5, 1.1, 0.7, c.m);
    });
    claws(k, 32 + s * 12, 21, s * 0.2, -1, 0.8, 2.2);
  }
  // one leg down the middle, one held out like a dancer's
  arm(k, c, 31.5, 45, 32, 54, 1.6, 1.3);
  p.part(c, () => p.limb(29.5, 55.5, 34.5, 55.5, 1.2, 1.2, c.d));
  bend(k, c, 34.5, 44.5, 41, 44, 46, 48.5, 1.7, 1.1);
  p.part(c, () => {
    p.ball(32, 39.5, 6.6, 7.4, c);
    if (!k.back) p.masked(() => {
      p.oval(32, 41.5, 4, 5, pale(c).m);
      p.oval(32, 45.5, 7, 2.6, mem.m);
    });
  });
  if (!k.back) star(k, 32, 40.5, 2.6);
  // neck ruff
  fluff(k, pale(c), [[28, 33.5, 2.4], [32, 34.2, 2.6], [36, 33.5, 2.4]]);
  head(k, 32, 25, 8.6, 7.8);
  twinkle(k, 8, 32, g.l);
  twinkle(k, 55, 36, g.l, 1.5);
  twinkle(k, 32, 7, WHITEC, 1.5);
};

/** Mocktopus: up on two arms, two more on its hips, one pointing the way you point. It has been watching you */
const mimic: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const t = k.c3;
  shadow(k, 20);
  const sucker = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number): void => {
    if (k.back || k.small) return;
    for (const u of [0.35, 0.55, 0.75]) p.dot((1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1 + 0.6, w.l);
  };
  const tent = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, r0 = 3, r1 = 1.4): void => {
    p.part(c, () => {
      p.curve(x0, y0, cx, cy, x1, y1, r0, r1, c.m);
      p.bevel(c);
      p.masked(() => sucker(x0, y0, cx, cy, x1, y1));
    });
  };
  // two left over, curled up behind
  tent(24, 40, 10, 44, 9, 53, 2.8, 1.4);
  tent(9, 53, 9, 57, 13, 55.5, 1.4, 1);
  tent(40, 40, 54, 44, 55, 53, 2.8, 1.4);
  tent(55, 53, 55, 57, 51, 55.5, 1.4, 1);
  // the pointing arm
  tent(41, 31, 52, 30, 58, 17, 3, 1.5);
  tent(58, 17, 59, 13, 61, 11, 1.5, 0.9);
  // legs, mid stride, with the toes turned up
  tent(28, 41, 22, 49, 26, 56.5, 3.4, 2.2);
  tent(26, 56.5, 23, 59, 19, 56, 2.2, 1.3);
  tent(36, 41, 43, 48, 39, 56.5, 3.4, 2.2);
  tent(39, 56.5, 42, 59, 46, 56.5, 2.2, 1.3);
  p.part(c, () => {
    p.ball(32, 21, 13.5, 13.5, c);
    p.ball(32, 33, 11.5, 8.5, c);
    p.ball(32, 40, 9, 4.4, c);
    if (!k.small) p.masked(() => {
      for (const [x, y, r] of [[25, 13, 1.8], [38, 11, 1.5], [32, 15.5, 1.3], [21.5, 20, 1.3], [42.5, 18.5, 1.6], [29, 9, 1.1]] as [number, number, number][]) p.oval(x, y, r, r * 0.9, w.m);
      p.oval(26, 12, 3.4, 2, WHITEC);
      // it is halfway to your colours already
      for (const [x, y, r] of [[36, 6.5, 2], [43, 13, 1.6], [40, 9, 1.2]] as [number, number, number][]) p.oval(x, y, r, r * 0.9, t.m);
    });
  });
  // hands on hips
  tent(22.5, 32, 10, 34, 15, 41, 2.8, 2);
  tent(15, 41, 18, 44, 24, 42, 2, 1.4);
  tent(41.5, 34, 50, 38, 45, 42.5, 2.6, 1.9);
  tent(45, 42.5, 43, 44, 40, 42.5, 1.9, 1.3);
  if (!k.back) {
    face(k, 32, 29, 5.4, 1, 35);
    if (!k.small) p.part(null, () => {
      p.line(23.5, 23.2, 29, 24.4, BLACK);
      p.line(35, 22, 40.5, 21, BLACK);
    });
  }
  twinkle(k, 6, 22, t.l, 1.5);
};

export const FINALS_E: Record<string, Plan> = { lotus, bower, broody, tub, hugger, cornered, honker, gremlin, crower, sneak, cloak, missile, shy, wirewalker, mimic };

void [headSide, claws, star, STEEL, BONE, SPIT, SPIT_O, hex, mix];
export type { Ramp };
