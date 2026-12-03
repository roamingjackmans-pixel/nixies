// One-off bodies, third lot: the walls (Bulwark) and the minds (Mystic). A playstyle is a flavour, not a uniform:
// no two of these share a body, a prop or a stance, and all but the cat and the safe are meant in earnest.
import { BLACK, WHITEC, hex, mix, ramp, rgb, type Ramp } from '../raster';
import { PINK, coat, face, head, headSide, paw, shadow } from '../nixieparts';
import { BARK, GOLD, arm, bend, claws, darker, eyeAt, flame, fluff, mirrored, pale, shape, star, twinkle, type Plan } from './kit';

const MOSS = ramp('#68a850');
const DIRT = ramp('#8a6848');
const STEAM = ramp('#f4f6fa');
const GHOSTFIRE: Ramp = { o: hex('#1868a8'), d: hex('#38a8e0'), m: hex('#58d0f8'), l: hex('#e8fcff') };
const GLASS: Ramp = { o: hex('#406080'), d: hex('#a8d0e0'), m: hex('#d8f0f8'), l: hex('#ffffff') };
const SWEAT = hex('#a8dcf8');
const SWEAT_O = hex('#3878b8');

// ------------------------------------------------------------------ Bulwark

/** Escargoliath: an ancient snail under a spire of a shell, head raised, looking down at you from a long way back in time */
const spire: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const sh = k.c2;
  shadow(k, 26);
  // the foot
  p.part(c, () => {
    p.curve(9, 54.5, 30, 61, 59, 56, 5, 2.8, c.m);
    p.poly([[0, 59.4], [64, 59.4], [64, 64], [0, 64]], 0);
    p.bevel(c);
    if (!k.small) p.masked(() => {
      for (let x = 12; x < 56; x += 5) p.line(x, 57, x + 2, 59, c.d);
    });
  });
  // the shell: five whorls, a tower's worth
  const W: [number, number, number, number][] = [[39, 43.5, 15.5, 10.5], [40, 32, 12.5, 8.5], [41, 22.5, 9.5, 6.8], [41.8, 14.5, 6.6, 5.2], [42.4, 8.3, 3.8, 3.6]];
  p.part(sh, () => {
    p.poly([[40.6, 6.5], [44.4, 6.5], [43, 1.6]], sh.m);
    for (const [x, y, rx, ry] of W) p.ball(x, y, rx, ry, sh);
    p.masked(() => {
      for (let i = 1; i < W.length; i++) {
        const [x, y, rx, ry] = W[i]!;
        p.curve(x - rx * 0.98, y + ry * 0.35, x, y + ry * 1.35, x + rx * 0.98, y + ry * 0.35, 0.6, 0.6, sh.o);
      }
      // moss in the lee of every ledge: it has not moved in a while
      p.oval(29, 37.5, 5, 2, MOSS.m);
      p.oval(32, 26.5, 3.6, 1.6, MOSS.m);
      p.oval(35.5, 18, 2.6, 1.3, MOSS.l);
      if (k.small) return;
      // growth rings, and old gold set into them
      for (const [x, y, rx, ry] of W.slice(0, 4)) {
        p.curve(x - rx * 0.7, y + ry * 0.2, x, y + ry * 0.75, x + rx * 0.8, y + ry * 0.1, 0.5, 0.5, sh.d);
        for (const d of [-0.5, 0, 0.5]) p.dot(x + d * rx + 2, y + ry * 0.05 - Math.abs(d) * 1.5, k.c3.m);
      }
      p.line(47, 38, 50, 44, sh.o);
      p.line(50, 44, 48, 48, sh.o);
    });
  });
  // armoured neck, head carried high
  p.part(c, () => {
    p.curve(23, 54, 10, 50, 13.5, 33, 6.2, 5, c.m);
    p.bevel(c, 2);
    if (!k.small) p.masked(() => {
      for (const y of [38, 42.5, 47, 51.5]) p.line(8, y + 1, 21, y - 1, c.d);
    });
  }, 'outer');
  const stalkEye = (x: number, y: number): void => {
    p.part(c, () => {
      p.oval(x, y, 2.9, 2.9, WHITEC);
      if (k.back) p.oval(x, y, 2.9, 2.9, c.m);
      else p.masked(() => {
        p.oval(x - 1, y + 0.6, 1.3, 1.5, BLACK);
        p.poly([[x - 3.4, y - 3.4], [x + 3.4, y - 3.4], [x + 3.4, y - 0.9], [x - 3.4, y - 0.9]], c.d);
        p.line(x - 3, y - 0.9, x + 3, y - 0.9, c.o);
      });
    });
  };
  bend(k, c, 10.5, 27, 5.5, 21, 7, 13.5, 1.6, 1.2);
  bend(k, c, 16.5, 27, 22, 22, 22, 15.5, 1.6, 1.2);
  p.part(c, () => p.ball(13.5, 31, 7.2, 6.2, c));
  stalkEye(7, 11.5);
  stalkEye(22, 13.5);
  // short feelers and a mouth that has seen it all
  if (!k.back) {
    p.part(c, () => {
      p.limb(8.5, 34, 5, 36.5, 1.1, 0.8, c.m);
      p.limb(11, 36, 9, 39.5, 1.1, 0.8, c.m);
    });
    p.part(null, () => p.line(9.5, 32.5, 14, 33.2, BLACK));
  }
};

/** Boulderdash: a living rockslide in mid lunge, one fist the size of its body coming down, a furnace roaring in the crack of its mouth */
const avalanche: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const dk = k.c2;
  shadow(k, 20);
  const rock = (r: Ramp, pts: [number, number][], deco?: () => void): void => shape(k, r, pts, deco, 'full', 2);
  shape(k, k.c3, [[43, 23], [46, 10], [50, 22]], () => p.line(46, 13, 47, 21, k.c3.l));
  shape(k, k.c3, [[48, 27], [55.5, 15], [55, 30]], () => p.line(54, 19, 52, 27, k.c3.l));
  // the arm it left behind
  rock(dk, [[50, 35], [54, 33], [55.5, 37], [52, 39]]);
  rock(c, [[54, 37], [59, 35], [62, 40], [60, 45.5], [55, 45.5], [52.5, 41]], () => p.line(56, 38, 58, 43, c.o));
  // legs, kicked up behind it
  rock(dk, [[40, 47], [49, 44], [55, 49], [51, 56], [43, 54]], () => p.line(45, 47, 47, 52, dk.o));
  rock(dk, [[23, 48], [31, 49], [33, 55], [27, 58], [20, 54]], () => p.line(25, 50, 27, 55, dk.o));
  rock(c, [[21, 25], [33, 19], [46, 22], [53, 32], [50, 44], [39, 51], [26, 48], [18, 38]], () => {
    p.oval(32, 20.5, 6, 2.4, MOSS.m);
    p.oval(43, 23, 4, 1.8, MOSS.l);
    p.line(22, 34, 26, 38, c.o);
    p.line(26, 38, 24, 43, c.o);
    p.line(47, 39, 50, 43, c.o);
    if (k.back) return;
    // the mouth is a crack with a furnace behind it
    p.poly([[29, 38], [33, 36], [36, 39], [40, 36], [44, 39], [41, 46], [32, 46]], c.o);
    p.poly([[31.5, 40], [42, 40], [40, 44.5], [33, 44.5]], k.c3.m);
    p.poly([[34, 42], [40, 42], [38.5, 44.5], [35, 44.5]], k.c3.l);
    p.poly([[25.5, 28], [33, 31], [33, 33.5], [26, 32]], c.o);
    p.poly([[38, 31], [46, 27.5], [46, 31.5], [38, 33.5]], c.o);
    p.oval(30.5, 31.6, 1.2, 1, k.c3.l);
    p.oval(41, 31.4, 1.2, 1, k.c3.l);
  });
  // the fist
  rock(dk, [[17, 22], [22, 20], [24.5, 25], [19, 27.5]]);
  rock(c, [[3, 9], [11, 3.5], [21, 5.5], [25.5, 14], [21, 23.5], [10, 25.5], [3, 19]], () => {
    p.oval(13, 5, 5, 1.8, MOSS.m);
    p.line(8, 12, 7, 21, c.o);
    p.line(13, 10, 12.5, 22, c.o);
    p.line(18, 10, 18.5, 21, c.o);
    p.line(4, 15, 22, 13.5, c.d);
  });
  if (!k.small) {
    for (const [x, y, r] of [[10, 33, 1.7], [6, 42, 1.2], [14, 47, 1.5], [59, 24, 1.3], [35, 55, 1.2], [58, 53, 1.5]] as [number, number, number][]) p.part(dk, () => p.oval(x, y, r, r * 0.9, c.m));
    p.part(null, () => {
      p.line(2, 27, 6, 29, c.o);
      p.line(1, 31, 4, 32, c.o);
    });
  }
};

/** Kettleback: its shell is a kettle on the boil. It marches with its chin up and its eyes shut, whistling steam */
const kettle: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const en = k.c2;
  const bl = k.c3;
  const far = darker(c);
  shadow(k, 23);
  for (const x of [30, 48]) {
    arm(k, far, x, 50, x + 0.5, 56, 3, 2.8);
    paw(k, x, 57.3, 3.6, 2.1, far);
  }
  shape(k, c, [[50, 48], [57.5, 51.5], [51, 53]]);
  // the handle
  p.part(bl, () => {
    p.curve(24.5, 31, 37.5, 3, 50.5, 31, 1.8, 1.8, bl.m);
    p.bevel(bl);
  });
  // the spout, whistling
  p.part(en, () => {
    p.curve(49, 43, 58.5, 41, 59, 28, 3.6, 2.2, en.m);
    p.bevel(en);
    p.masked(() => p.oval(59, 27.5, 2.6, 1.2, en.o));
  });
  fluff(k, STEAM, [[58.5, 22, 2.6], [55, 16.5, 3.4], [59, 10.5, 2.8]]);
  if (!k.small) p.part(null, () => {
    p.line(52, 25, 54, 26.5, bl.d);
    p.line(51, 21.5, 53, 22, bl.d);
    p.line(63, 25, 62, 27, bl.d);
  });
  p.part(en, () => {
    p.ball(37.5, 40.5, 16, 13.5, en);
    p.poly([[0, 52.6], [64, 52.6], [64, 64], [0, 64]], 0);
    p.masked(() => {
      p.oval(37.5, 47, 18, 1.5, bl.m);
      p.oval(37.5, 34.5, 14.5, 1.1, bl.m);
      p.oval(29, 32, 3, 1.6, WHITEC);
    });
  });
  // the lid, rattling
  p.part(bl, () => {
    p.poly([[29.5, 28.5], [45.5, 26], [45.8, 28.2], [29.8, 30.6]], bl.m);
    p.bevel(bl);
    p.ball(37.5, 24.8, 2.3, 2.1, bl);
  });
  if (!k.small) p.part(null, () => {
    p.line(27, 25.5, 25.5, 23.5, bl.o);
    p.line(30, 23.5, 29.5, 21.5, bl.o);
    p.line(47.5, 22.5, 49, 20.5, bl.o);
  });
  arm(k, c, 43, 50, 43.5, 56, 3.2, 3);
  paw(k, 43, 57.3, 4, 2.2, c);
  // a high, proud step
  bend(k, c, 27, 48, 19, 55, 13, 48.5, 3.3, 2.8);
  paw(k, 12, 48, 3.6, 2.4, c);
  // neck up, chin up, eyes shut
  p.part(c, () => {
    p.curve(24, 41, 15, 38, 15, 26, 4, 3.3, c.m);
    p.bevel(c);
    if (!k.small) p.masked(() => {
      for (const y of [30, 33.5, 37]) p.line(12, y, 18, y - 0.6, c.d);
    });
  }, 'outer');
  p.part(c, () => p.ball(13.5, 21.5, 6.3, 5.6, c));
  shape(k, GOLD, [[9.5, 18], [5.5, 16.8], [1.8, 17.6], [4.4, 20.6], [9, 24]], () => p.line(3, 18.6, 8.6, 20.6, GOLD.o));
  if (!k.back) {
    p.part(null, () => {
      p.line(12, 21.5, 16, 20.5, BLACK);
      p.dot(11.5, 20.8, BLACK);
      p.dot(16.5, 19.8, BLACK);
      p.line(11.5, 18, 15.5, 16.8, c.o);
      p.oval(15.5, 24, 1.6, 1, PINK, true);
    });
  }
};

/** Scarabulk: the sacred scarab, standing tall with its sun held overhead and its wing cases flared */
const atlas: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const dk = k.c2;
  const g = k.c3;
  const wing = ramp('#c8e0f0');
  shadow(k, 20);
  // planted legs
  for (const s of [-1, 1]) {
    bend(k, dk, 32 + s * 5, 50, 32 + s * 13, 50, 32 + s * 10.5, 57, 2.4, 1.9);
    p.part(dk, () => p.limb(32 + s * 10.5, 57.6, 32 + s * 14.5, 58.2, 1.3, 1, dk.m));
    // the middle pair, braced on its hips
    bend(k, dk, 32 + s * 9, 41, 32 + s * 17, 43, 32 + s * 12, 47, 1.8, 1.4);
  }
  // wings shaken out behind the cases
  for (const s of [-1, 1]) shape(k, wing, [[32 + s * 7, 37], [32 + s * 25, 37], [32 + s * 22, 50], [32 + s * 9, 50]], () => {
    p.line(32 + s * 9, 39, 32 + s * 22, 40, wing.d);
    p.line(32 + s * 9, 42, 32 + s * 21, 47, wing.d);
  });
  coat(k, 32, 45.5, 7.6, 9, dk, 'full', false);
  if (!k.small && !k.back) p.part(null, () => {
    for (const y of [43, 46.5, 50]) p.line(27, y, 37, y, dk.o);
  });
  // wing cases, flared
  for (const s of [-1, 1]) shape(k, c, [[32 + s * 1.5, 37], [32 + s * 11, 36.5], [32 + s * 16.5, 44], [32 + s * 12, 54.5], [32 + s * 5.5, 50]], () => {
    p.line(32 + s * 4, 39, 32 + s * 10, 51, c.l);
    p.line(32 + s * 8, 38.5, 32 + s * 13.5, 48, c.d);
    p.dot(32 + s * 12, 42, g.m);
  }, 'full', 2);
  p.part(c, () => {
    p.ball(32, 36.5, 10.5, 5.2, c);
    if (!k.back) p.masked(() => {
      p.oval(32, 37.5, 2.2, 2.2, g.m);
      p.dot(31.4, 37, g.l);
    });
  });
  // the sun
  if (!k.small) p.part(null, () => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      if (Math.sin(a) > 0.55) continue;
      p.line(32 + Math.cos(a) * 17.5, 17 + Math.sin(a) * 17, 32 + Math.cos(a) * (i % 2 ? 20 : 22), 17 + Math.sin(a) * (i % 2 ? 19.5 : 21.5), g.l);
    }
  });
  p.part(g, () => {
    p.ball(32, 17, 15, 14.5, g);
    p.masked(() => {
      p.oval(32, 17, 10, 9.6, g.l);
      p.oval(32, 17, 8.4, 8, g.m);
      p.oval(29, 13.5, 3.4, 2.6, g.h ?? g.l);
      if (!k.small) {
        p.oval(36, 20, 2, 1.6, g.d);
        p.oval(27, 21, 1.2, 1, g.d);
      }
    });
  });
  // arms locked straight under it
  for (const s of [-1, 1]) {
    bend(k, dk, 32 + s * 9, 36, 32 + s * 17, 35, 32 + s * 13.5, 28.5, 2.3, 1.9);
    p.part(dk, () => p.limb(32 + s * 11.5, 27.5, 32 + s * 15.5, 28.5, 1.4, 1.4, dk.m));
  }
  // horned head, level and sure
  p.part(dk, () => p.ball(32, 32.5, 6.4, 4.4, dk));
  shape(k, c, [[30.4, 31], [33.6, 31], [35.5, 25], [33.2, 27], [32, 24.5], [30.8, 27], [28.5, 25]]);
  if (!k.back) p.part(null, () => {
    for (const s of [-1, 1]) {
      p.oval(32 + s * 3.2, 32.8, 1.5, 1.4, g.l);
      p.dot(32 + s * 3, 33, BLACK);
      p.line(32 + s * 1.5, 31.4, 32 + s * 5, 30.8, BLACK);
    }
  });
};

/** Baalwark: a great ram stood square behind a wall of its own fleece, head lowered, horns forward, going nowhere */
const woolwall: Plan = (k) => {
  const p = k.p;
  const wl = k.c1;
  const dk = k.c3;
  const horn = ramp('#d8c498');
  shadow(k, 27);
  for (const x of [12, 24, 42, 52]) p.part(dk, () => {
    p.limb(x, 49, x + (x < 32 ? -1 : 1), 56.6, 2.6, 2.3, dk.m);
    p.poly([[x - 4, 56.5], [x + 4, 56.5], [x + 4, 59.2], [x - 4, 59.2]], dk.d);
    p.bevel(dk);
  });
  const pts: [number, number, number][] = [];
  for (let row = 0; row < 5; row++) {
    const y = 14.5 + row * 7.8;
    const odd = row % 2;
    for (let x = 8 + odd * 4; x <= 56 - odd * 4; x += 8) pts.push([x, y + (x < 12 || x > 52 ? 1.5 : 0), 6.8]);
  }
  fluff(k, wl, pts);
  if (!k.small) p.part(null, () => {
    for (const [x, y] of pts) if ((x + y) % 3 < 1.7) p.curve(x - 2, y + 1.5, x, y + 3.6, x + 2.4, y + 1, 0.5, 0.5, wl.d);
  });
  if (k.back) {
    // from behind: the wall, and a tail that has never once wagged
    fluff(k, pale(wl), [[32, 42, 4.2], [32, 46.5, 3.2]]);
    return;
  }
  // the great horns, a full turn each
  const hx = 32;
  const hy = 41;
  for (const s of [-1, 1]) p.part(horn, () => {
    p.curve(hx + s * 5, hy - 9, hx + s * 19, hy - 15, hx + s * 19, hy - 1, 4, 3.4, horn.m);
    p.curve(hx + s * 19, hy - 1, hx + s * 18, hy + 9, hx + s * 10.5, hy + 5, 3.4, 1.4, horn.m);
    p.bevel(horn);
    if (!k.small) p.masked(() => {
      for (const [x, y, dx, dy] of [[9, -11.5, 1, 3], [13.5, -10, 2, 2.6], [17.5, -6, 3, 1], [18.5, -1, 3, -0.5], [17, 4, 2.4, -2], [13.5, 5.5, 0.5, -2.6]] as [number, number, number, number][]) p.line(hx + s * (x - dx), hy + y - dy, hx + s * (x + dx), hy + y + dy, horn.d);
    });
  });
  for (const s of [-1, 1]) shape(k, dk, [[hx + s * 6, hy - 4], [hx + s * 12.5, hy - 1.5], [hx + s * 10.5, hy + 1.5], [hx + s * 6, hy - 0.5]]);
  // the face: long, dark and patient
  p.part(dk, () => {
    p.ball(hx, hy, 7, 9.5, dk);
    if (!k.back) p.masked(() => {
      p.oval(hx, hy + 6.5, 4, 3, dk.l);
      p.oval(hx, hy - 3, 1.6, 5, dk.l);
    });
  });
  fluff(k, wl, [[hx - 5, hy - 9.5, 3.4], [hx, hy - 11, 4], [hx + 5, hy - 9.5, 3.4]]);
  if (!k.back) p.part(null, () => {
    for (const s of [-1, 1]) {
      p.oval(hx + s * 3.4, hy - 1.5, 2, 1.8, hex('#f8e8a0'));
      // a ram's level pupil, under a heavy brow
      p.line(hx + s * 3.4 - 1.4, hy - 1.2, hx + s * 3.4 + 1.4, hy - 1.2, BLACK);
      p.poly([[hx + s * 0.8, hy - 4.2], [hx + s * 6.2, hy - 5], [hx + s * 6.2, hy - 2.6], [hx + s * 0.8, hy - 2.2]], dk.m);
      p.line(hx + s * 0.8, hy - 2.4, hx + s * 6, hy - 3, BLACK);
      p.dot(hx + s * 1.3, hy + 5.6, BLACK);
    }
    p.line(hx - 2, hy + 8.3, hx + 2, hy + 8.3, BLACK);
  });
  // breath
  if (!k.small && !k.back) for (const s of [-1, 1]) p.part(null, () => {
    p.curve(hx + s * 5, hy + 7, hx + s * 8, hy + 8, hx + s * 9, hy + 11, 0.5, 0.5, wl.l);
  });
};

/** Purrloaf: a perfect loaf on the book you were reading. Paws gone, eyes shut, one ear turned to hear you sigh */
const loaf: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  const cover = ramp('#5870b8');
  shadow(k, 27);
  p.part(cover, () => {
    p.poly([[6, 52.5], [58, 52.5], [59, 59.4], [5, 59.4]], cover.m);
    p.bevel(cover);
    p.masked(() => {
      p.poly([[5, 54.6], [57, 54.6], [57.6, 57.8], [5, 57.8]], hex('#f4ecd8'));
      p.line(5, 56.2, 57.4, 56.2, hex('#c8bca0'));
      p.poly([[49, 54], [52, 54], [52, 59.4], [50.5, 58], [49, 59.4]], hex('#e84848'));
    });
  });
  p.part(c, () => {
    p.ball(35, 41, 22.5, 13.5, c);
    p.poly([[0, 52.6], [64, 52.6], [64, 64], [0, 64]], 0);
    p.masked(() => {
      // tabby stripes, scored across the top like a crust
      for (let i = 0; i < 4; i++) p.limb(32 + i * 6.4, 26.5, 35.5 + i * 6.4, 35.5 - i * 0.6, 1.3, 0.5, k.c1.dd ?? c.d);
      p.oval(40, 51, 13, 3, w.m);
    });
  });
  // the tail, wrapped round and tucked in
  p.part(c, () => {
    p.curve(56, 46, 54, 54.5, 36, 51.5, 2.9, 2.2, c.m);
    p.bevel(c);
    p.masked(() => {
      for (const x of [41, 46, 51]) p.line(x, 49, x + 1, 55, c.d);
    });
  });
  // where the paws went
  for (const x of [22.5, 29.5]) p.part(c, () => p.ball(x, 51.3, 3, 1.8, w));
  // one ear up, one turned back at you
  shape(k, c, [[9.5, 31], [10.5, 19.5], [18.5, 27]], () => p.poly([[11.5, 29], [11.8, 22.5], [16, 27.5]], k.c3.m));
  shape(k, c, [[22, 27.5], [32.5, 21.5], [28.5, 31.5]], () => p.poly([[25, 27.5], [30.5, 23.5], [28, 29.5]], k.c1.d));
  k.a.ears = 'none';
  head(k, 18.5, 36.5, 10.6, 9.6);
  if (!k.small) {
    // purring
    p.part(null, () => {
      for (const [x, y] of [[42, 22], [50, 25]] as [number, number][]) {
        p.curve(x, y, x + 1.5, y - 2.5, x + 3, y, 0.5, 0.5, c.o);
        p.curve(x + 3, y, x + 4.5, y + 2.5, x + 6, y, 0.5, 0.5, c.o);
      }
    });
  }
};

/** Vaultoise: a safe on legs, neck craned right round to squint at its own dial. It has been 1987 for a long time */
const strongbox: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const st = k.c2;
  const g = k.c3;
  const far = darker(c);
  shadow(k, 23);
  for (const x of [31, 51.5]) {
    arm(k, far, x, 47, x, 56, 3.2, 3);
    paw(k, x - 0.5, 57.3, 3.8, 2.1, far, true);
  }
  shape(k, c, [[54, 43], [60.5, 47.5], [55, 48.5]]);
  p.part(c, () => {
    p.curve(23.5, 41, 5, 38, 12.5, 21, 4.3, 3.4, c.m);
    p.bevel(c);
    if (!k.small) p.masked(() => {
      for (const [x, y] of [[13, 37], [9.5, 33], [9, 28.5], [10.5, 24.5]] as [number, number][]) p.line(x - 2.5, y + 1.2, x + 2.5, y - 1.2, c.d);
    });
  });
  p.part(st, () => {
    p.poly([[22, 24.5], [24.5, 22], [52, 22], [54.5, 24.5], [54.5, 47], [52, 49.5], [24.5, 49.5], [22, 47]], st.m);
    p.bevel(st, 2);
    p.masked(() => {
      for (const [x0, y0, x1, y1] of [[26, 26, 51, 26], [51, 26, 51, 45.5], [26, 45.5, 51, 45.5], [26, 26, 26, 45.5]] as [number, number, number, number][]) p.line(x0, y0, x1, y1, st.d);
      for (const [x, y] of [[24, 24], [52.5, 24], [24, 47.5], [52.5, 47.5]] as [number, number][]) p.dot(x, y, st.l);
      p.poly([[51, 29], [53.5, 29], [53.5, 33], [51, 33]], st.o);
      p.poly([[51, 39], [53.5, 39], [53.5, 43], [51, 43]], st.o);
      if (k.back) return;
      // the dial
      p.oval(35.5, 35.5, 6.4, 6.4, st.o);
      p.oval(35.5, 35.5, 5.4, 5.4, hex('#e8ecf0'));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        p.dot(35.5 + Math.cos(a) * 4.2, 35.5 + Math.sin(a) * 4.2, st.o);
      }
      p.line(35.5, 35.5, 38, 32.5, hex('#d03030'));
      p.oval(35.5, 35.5, 1.2, 1.2, g.m);
      // the handle
      p.limb(45.5, 31, 45.5, 40, 1.3, 1.3, g.m);
      p.limb(45.5, 35.5, 48.5, 35.5, 1, 1, g.d);
      p.dot(45.5, 31, g.l);
      // a scratch from someone who tried
      p.line(28, 28, 31, 30, st.l);
      p.line(29, 42, 33, 44, st.l);
    });
  });
  arm(k, c, 45.5, 47, 45.5, 56, 3.4, 3.2);
  paw(k, 45, 57.3, 4, 2.2, c, true);
  // one foot off the ground, counting on its toes
  bend(k, c, 25.5, 47.5, 19, 54, 15.5, 47.5, 3.4, 3);
  paw(k, 14.8, 46.2, 3.5, 2.7, c, true, -1);
  mirrored(k, () => headSide(k, 64 - 15.5, 16.5, 6.6));
  if (!k.small && !k.back) {
    p.part(null, () => {
      const q = g.d;
      p.line(4, 6, 6, 4, q);
      p.line(6, 4, 8, 4, q);
      p.line(8, 4, 9, 6, q);
      p.line(9, 6, 6.5, 9, q);
      p.dot(6.5, 11.5, q);
    });
    p.part(SWEAT_O, () => p.poly([[24.5, 8], [26.5, 12.5], [22.5, 12.5]], SWEAT));
  }
};

// ------------------------------------------------------------------ Mystic

/** Axolunar: a moon spirit, cross-legged an inch off the ground with its gills spread, a light in one palm and the moon at its shoulder */
const moonlit: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const dp = k.c2;
  const y3 = k.c3;
  const gill = ramp(mix(dp.m, PINK, 0.55));
  shadow(k, 12);
  // the moon
  p.part(hex('#a08820'), () => {
    p.oval(54.5, 9.5, 7.2, 7.2, y3.m);
    p.oval(50.5, 7.5, 5.8, 5.8, 0);
    p.masked(() => p.oval(57, 13, 2, 1.6, y3.l));
  });
  // the tail
  p.part(c, () => {
    p.curve(37, 45, 57, 55, 54, 36, 3.6, 1.1, c.m);
    p.bevel(c);
  });
  if (!k.small) for (const [x, y, dx, dy] of [[50, 50, 4, 3], [55, 45, 4, 0], [55, 39.5, 3, -2]] as [number, number, number, number][]) shape(k, gill, [[x - 1, y - 1.5], [x + 1, y + 1.5], [x + dx, y + dy]]);
  // gills, spread like a mane
  for (const s of [-1, 1]) {
    for (const [ex, ey, mx, my] of [[19, -11.5, 11, -11], [23, -1, 17, -5], [20, 9, 16, 4]] as [number, number, number, number][]) {
      p.part(gill, () => {
        p.curve(32 + s * 9.5, 22, 32 + s * mx, 23 + my, 32 + s * ex, 23 + ey, 2.4, 1.2, gill.m);
        p.bevel(gill);
        if (!k.small) for (let t = 0.35; t <= 1; t += 0.22) {
          const bx = (1 - t) * (1 - t) * (32 + s * 9.5) + 2 * (1 - t) * t * (32 + s * mx) + t * t * (32 + s * ex);
          const by = (1 - t) * (1 - t) * 22 + 2 * (1 - t) * t * (23 + my) + t * t * (23 + ey);
          p.line(bx, by - 2.6, bx, by + 2.6, gill.l);
        }
        p.oval(32 + s * ex, 23 + ey, 1.6, 1.6, y3.m);
      });
    }
  }
  // legs folded
  for (const s of [-1, 1]) p.part(c, () => {
    p.ball(32 + s * 6.5, 48.5, 8.4, 4, c);
    if (!k.small) {
      p.over(32 - s * 0.5, 49.5, PINK);
      p.over(32 - s * 1.5, 50.5, PINK);
    }
  });
  coat(k, 32, 40.5, 7.4, 8, c, 'full', false);
  if (!k.back) p.part(null, () => p.oval(32, 42, 4.4, 5.4, c.h ?? c.l, true), 'outer');
  // one hand open on a knee, a little light sitting in it
  arm(k, c, 38, 37.5, 43.5, 44.5, 2.4, 2.1);
  p.part(c, () => p.ball(44.5, 45.6, 2.7, 2.1, c));
  p.part(y3, () => p.ball(45.5, 40, 2.4, 2.4, { ...y3, m: y3.l, l: WHITEC }));
  // the other with a finger raised
  arm(k, c, 26, 37.5, 18, 34.5, 2.4, 2.1);
  p.part(c, () => {
    p.ball(17, 33.5, 2.6, 2.5, c);
    p.limb(16.5, 32, 16.5, 26, 1.1, 1, c.m);
  });
  p.part(c, () => p.ball(32, 23, 11.6, 10, c));
  p.part(y3, () => {
    p.poly([[32, 12.4], [34.4, 15.6], [32, 18.8], [29.6, 15.6]], y3.m);
    p.dot(31.4, 14.6, y3.h ?? y3.l);
  });
  face(k, 32, 24, 5.6, 1, -99);
  if (!k.back) p.part(null, () => p.curve(26.5, 28.6, 32, 31.6, 37.5, 28.6, 0.5, 0.5, BLACK));
  twinkle(k, 8, 44, y3.l, 1.5);
  twinkle(k, 42, 4, y3.l, 1.5);
};

/** Chandelich: hangs from its chain and sways, four candles up on its arms and a fifth bad idea burning in its chest */
const chandelier: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const dk = k.c2;
  const wax = ramp('#f4f0e0');
  p.part(null, () => p.oval(32, 59.5, 13, 1.6, rgb(20, 20, 40, 48)));
  p.part(dk, () => {
    for (let i = 0; i < 4; i++) p.oval(31 + i * 0.3, 1.6 + i * 2.7, 1.3, 1.8, i % 2 ? dk.l : dk.m);
    p.oval(32, 12, 2.2, 1.4, dk.m);
  });
  const candle = (x: number, y: number, s: number, h: number): void => {
    p.part(dk, () => p.poly([[x - 3.6, y], [x + 3.6, y], [x + 2, y + 2.6], [x - 2, y + 2.6]], dk.m));
    p.part(wax, () => {
      p.limb(x, y - 1, x, y - 4.4, 1.5, 1.5, wax.m);
      p.masked(() => p.line(x + 1, y - 5, x + 1, y, wax.d));
    });
    flame(k, x, y - 5.6, 2.3, h, s * 1.5, GHOSTFIRE);
  };
  for (const s of [-1, 1]) {
    bend(k, dk, 32 + s * 7, 26, 32 + s * 21, 44, 32 + s * 22, 25.5, 2, 1.5);
    bend(k, dk, 32 + s * 5, 31, 32 + s * 12.5, 49, 32 + s * 13.5, 36.5, 2, 1.5);
    // crystal drops
    for (const [x, y] of [[32 + s * 18.5, 37.5], [32 + s * 11, 44.5]] as [number, number][]) p.part(GHOSTFIRE, () => {
      p.poly([[x - 1.6, y], [x + 1.6, y], [x, y + 5]], GHOSTFIRE.m);
      p.dot(x - 0.4, y + 1, GHOSTFIRE.l);
    });
    candle(32 + s * 22, 24.5, s, 8);
    candle(32 + s * 13.5, 35.5, s, 6.5);
  }
  p.part(c, () => {
    p.poly([[24, 27], [40, 27], [37, 40], [33.6, 46], [32, 54], [30.4, 46], [27, 40]], c.m);
    p.bevel(c, 2);
  });
  p.part(c, () => {
    p.ball(32, 23, 10.6, 10.6, c);
    p.masked(() => {
      p.oval(26.5, 16.5, 3, 1.8, WHITEC);
      // wax, run and set
      p.oval(38, 14.5, 2, 3.4, wax.m);
      p.oval(40.5, 17, 1.2, 2.6, wax.m);
    });
  }, 'outer');
  if (!k.back) {
    // the fifth flame
    p.part(GHOSTFIRE.o, () => {
      p.poly([[29.6, 41], [34.4, 41], [33.6, 37.5], [32.2, 34], [31, 37], [29.8, 36.2]], GHOSTFIRE.m);
      p.poly([[31, 41], [33, 41], [32, 38]], GHOSTFIRE.l);
    });
  }
  face(k, 32, 23, 4.6, 1, 28.4);
  if (!k.small) p.part(null, () => {
    p.curve(22, 51, 24, 54.5, 28, 55.5, 0.5, 0.5, dk.l);
    p.curve(36, 55.5, 40, 54.5, 42, 51, 0.5, 0.5, dk.l);
  });
};

/** Mothematics: a great pale moth with the night sky's own geometry on its wings, arms opened to the light */
const proof: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const sl = k.c2;
  const g = k.c3;
  const ink = sl.dd ?? sl.d;
  shadow(k, 21);
  for (const s of [-1, 1]) {
    // hind wings, with a tail each
    shape(k, sl, [[32 + s * 5, 33], [32 + s * 17, 34], [32 + s * 26, 40], [32 + s * 23, 49], [32 + s * 19, 51], [32 + s * 17.5, 58.5], [32 + s * 13.5, 52], [32 + s * 6, 47]], () => {
      p.oval(32 + s * 16.5, 43.5, 4.6, 4.6, ink);
      p.oval(32 + s * 16.5, 43.5, 3.6, 3.6, g.m);
      p.oval(32 + s * 16.5, 43.5, 2, 2, k.eyeCol);
      p.oval(32 + s * 16.5, 43.5, 1, 1, BLACK);
      p.dot(32 + s * 16, 42.8, WHITEC);
      p.curve(32 + s * 7, 37, 32 + s * 16, 35.5, 32 + s * 24, 41, 0.5, 0.5, sl.l);
    }, 'full', 2);
    // fore wings
    shape(k, sl, [[32 + s * 4, 27], [32 + s * 12, 11], [32 + s * 25, 4.5], [32 + s * 30, 11], [32 + s * 28.5, 26], [32 + s * 18, 35.5], [32 + s * 5, 34]], () => {
      // pale bands and a ringed eye, joined up like a star chart
      p.curve(32 + s * 9, 30, 32 + s * 18, 19, 32 + s * 28, 9, 1.6, 1.2, c.m);
      p.curve(32 + s * 13, 33, 32 + s * 22, 25, 32 + s * 29, 17, 0.8, 0.6, c.d);
      p.oval(32 + s * 20, 13, 3.6, 3.6, ink);
      p.oval(32 + s * 20, 13, 2.6, 2.6, g.m);
      p.oval(32 + s * 20, 13, 1.2, 1.2, BLACK);
      p.line(32 + s * 26.5, 6.5, 32 + s * 29, 11, g.m);
      if (k.small) return;
      for (const [x, y] of [[11, 17], [15, 24], [25, 22], [24, 29], [9, 24]] as [number, number][]) p.dot(32 + s * x, y, g.l);
      p.line(32 + s * 11, 17, 32 + s * 15, 24, sl.l);
      p.line(32 + s * 15, 24, 32 + s * 25, 22, sl.l);
      p.line(32 + s * 25, 22, 32 + s * 24, 29, sl.l);
    }, 'full', 2);
  }
  for (const s of [-1, 1]) p.part(null, () => {
    p.line(32 + s * 2, 49, 32 + s * 3.5, 58, c.o);
    p.line(32 + s * 3.5, 58, 32 + s * 5.5, 58.4, c.o);
  });
  p.part(c, () => {
    p.ball(32, 42.5, 5.6, 9, c);
    if (!k.small) p.masked(() => {
      for (const y of [41, 44.5, 48]) p.line(26, y, 38, y, sl.d);
    });
  });
  // feathery antennae
  for (const s of [-1, 1]) p.part(sl, () => {
    p.curve(32 + s * 3, 16, 32 + s * 5, 6, 32 + s * 11.5, 3.5, 0.9, 0.6, sl.d);
    if (!k.small) for (let t = 0.3; t <= 1; t += 0.175) {
      const bx = (1 - t) * (1 - t) * (32 + s * 3) + 2 * (1 - t) * t * (32 + s * 5) + t * t * (32 + s * 11.5);
      const by = (1 - t) * (1 - t) * 16 + 2 * (1 - t) * t * 6 + t * t * 3.5;
      p.line(bx, by, bx + s * 1.5, by + 3, c.m);
    }
  });
  // arms opened, palms up
  for (const s of [-1, 1]) {
    bend(k, c, 32 + s * 4, 34.5, 32 + s * 9, 39, 32 + s * 12, 33, 1.7, 1.4);
    p.part(c, () => p.ball(32 + s * 12.4, 31.8, 2, 1.9, c));
  }
  fluff(k, pale(c), [[27, 31.5, 3.6], [32, 32.8, 4], [37, 31.5, 3.6]]);
  head(k, 32, 22, 7.8, 7.2);
  // a mote of light it has called down
  p.part(g, () => p.ball(32, 8.5, 2.2, 2.2, { ...g, m: g.l, l: WHITEC }));
  twinkle(k, 32, 8.5, g.l, 4);
};

/** Medusage: three hundred years old, eyes shut, stroking a beard of frills. Two arms hold a pose; the advice is "drift" */
const sage: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const fr = k.c2;
  const y3 = k.c3;
  const beard = pale(fr);
  shadow(k, 15);
  // long ribbons, trailing the way it came
  const ribbon = (x0: number, len: number, ph: number): void => {
    p.part(c, () => {
      const n = Math.round(len * 1.5);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        p.oval(x0 + t * 7 + Math.sin(t * 7 + ph) * 2.2 * t, 28 + t * len, 1.7 - t * 0.9, 1.7 - t * 0.9, i % 6 < 3 ? c.m : c.l);
      }
    });
  };
  ribbon(17, 27, 0);
  ribbon(24, 30, 2);
  ribbon(39, 29, 4);
  ribbon(46, 25, 1);
  // two arms held out in a pose it learned abroad
  for (const s of [-1, 1]) {
    p.part(c, () => {
      p.curve(32 + s * 15, 27, 32 + s * 30, 41, 32 + s * 25.5, 31, 2.2, 1.3, c.m);
      p.bevel(c);
    });
    p.part(c, () => {
      p.oval(32 + s * 25.5, 29, 2.4, 2.4, c.l);
      p.oval(32 + s * 25.5, 29, 1, 1, 0);
    });
  }
  fluff(k, beard, [[32, 30.5, 4.8], [28.6, 34.5, 4], [35.4, 35.5, 4], [32, 39.5, 3.8], [31, 44, 3.1], [32.6, 47.6, 2.3], [32, 50.5, 1.5]]);
  // two more, stroking the beard
  bend(k, c, 21, 27, 18, 41, 28.5, 40.5, 1.9, 1.3);
  bend(k, c, 43, 27, 47, 45, 34.5, 45.5, 1.9, 1.3);
  p.part(c, () => {
    p.ball(32, 19.5, 22, 14.5, c);
    p.poly([[0, 27.6], [64, 27.6], [64, 64], [0, 64]], 0);
    p.masked(() => {
      p.oval(20.5, 11.5, 5, 2.4, WHITEC);
      p.dot(27.5, 8, WHITEC);
      if (k.small) return;
      for (const [x, y] of [[45, 10], [50, 17], [12, 20], [40, 7.5], [53, 23], [16, 15]] as [number, number][]) p.dot(x, y, y3.m);
    });
  });
  const rim: [number, number, number][] = [];
  for (let x = 11.5; x <= 53; x += 5.9) rim.push([x, 27.6, 3.3]);
  fluff(k, fr, rim);
  if (!k.back) {
    p.part(null, () => {
      p.poly([[32, 7.6], [34.6, 11], [32, 14.4], [29.4, 11]], y3.o);
      p.poly([[32, 8.8], [33.5, 11], [32, 13.2], [30.5, 11]], y3.l);
      // brows like two small clouds
      p.oval(24.5, 16.6, 3.6, 1.4, beard.l, true);
      p.oval(39.5, 16.6, 3.6, 1.4, beard.l, true);
    });
    face(k, 32, 20, 7, 1, 23.6);
  }
  for (const [x, y] of [[5, 9], [59, 13], [53, 47]] as [number, number][]) p.part(y3, () => p.ball(x, y, 2.4, 2.4, { ...y3, m: y3.l, l: WHITEC }));
  if (!k.small) p.part(hex('#5088c0'), () => {
    p.oval(9, 44, 1.6, 1.6, hex('#c8ecff'));
    p.oval(12.5, 50, 1.1, 1.1, hex('#c8ecff'));
  });
};

/** Kitsunova: sits side-on with one paw lifted and its nose up, two tails standing behind it like flames, a star alight over each */
const starburst: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const pu = k.c2;
  const g = k.c3;
  const fur: Ramp = { ...c, m: c.l, l: c.h ?? c.l, d: c.m };
  shadow(k, 22);
  const tailA: [number, number, number][] = [[46, 51, 4.6], [51, 47, 5.4], [55, 41, 6], [56.5, 34, 6], [55.5, 27, 5.4], [53.5, 21.5, 4.4], [52, 17, 3.2]];
  const tailB: [number, number, number][] = [[42, 46, 4.6], [43.5, 40, 5.2], [43, 33.5, 5.6], [41, 27, 5.4], [39, 21, 4.6], [38, 16, 3.6], [38, 12.5, 2.6]];
  for (const t of [tailB, tailA]) {
    fluff(k, c, t);
    p.part(null, () => {
      for (const [x, y, r] of t.slice(4)) p.oval(x, y - 0.5, r * 0.85, r * 0.85, pu.m, true);
      for (const [x, y, r] of t.slice(5)) p.oval(x - 0.6, y - 1.2, r * 0.45, r * 0.45, pu.l, true);
    }, 'outer');
  }
  star(k, 51.5, 9.5, 4.6);
  star(k, 37.5, 5.8, 3.9);
  if (!k.small) p.part(null, () => {
    for (const [x0, y0, x1, y1] of [[57.5, 6, 59.5, 4.5], [58, 11.5, 60.5, 12.5], [45.5, 7.5, 44, 6], [31.5, 3.5, 30, 2.5], [43, 3, 44.5, 2]] as [number, number, number, number][]) p.line(x0, y0, x1, y1, g.m);
    p.dot(60, 18, g.l);
    p.dot(47, 14, g.l);
    p.dot(32, 9.5, g.l);
  });
  // haunch and hind foot
  coat(k, 38.5, 49, 9, 8.6, c, 'full', false);
  paw(k, 35, 57.3, 4.6, 2.1, pu);
  // a long straight back
  p.part(c, () => {
    p.limb(24.5, 30, 35, 46, 5.6, 7.6, c.m);
    p.bevel(c, 2);
  }, 'outer');
  // the standing foreleg, in a purple sock
  arm(k, c, 25, 40, 24, 55.5, 2.7, 2.2);
  paw(k, 23.4, 57.3, 3.4, 2, pu);
  // the other, lifted and held
  bend(k, c, 22.5, 38, 14, 39, 14, 46, 2.5, 2);
  paw(k, 13.6, 47.2, 2.8, 2.3, pu);
  // a ruff
  shape(k, fur, [[17.5, 26.5], [27.5, 27], [29.5, 35], [26, 34], [25, 41], [21.5, 36], [18.5, 38], [18.5, 32.5], [15.5, 31]]);
  headSide(k, 20, 19, 8.2);
};

/** Owlchemist: a scholar owl with one wing behind its back, holding a glowing flask up to its goggles and studying it hard */
const alchemist: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const cr = pale(k.c2);
  const t = k.c3;
  const dk = darker(c);
  shadow(k, 19);
  shape(k, dk, [[26, 52], [39, 52], [41, 59], [35.5, 57], [33, 59.4], [30.5, 57], [25, 59]]);
  for (const s of [-1, 1]) p.part(GOLD, () => {
    for (const d of [-2.5, 0, 2.5]) p.limb(33 + s * 5.5, 55.5, 33 + s * 5.5 + d, 58.6, 1.1, 0.8, GOLD.m);
  });
  // the wing behind its back
  shape(k, dk, [[41, 27], [47.5, 33], [48.5, 44], [44.5, 53], [40, 48]], () => {
    p.line(44, 34, 45.5, 46, c.o);
    p.line(46.5, 37, 46, 47, c.o);
  });
  p.part(c, () => p.ball(33, 39.5, 12, 16.5, c));
  if (!k.back) p.part(null, () => {
    p.oval(32.5, 43.5, 8, 11, cr.m, true);
    p.oval(32, 42.5, 6.6, 9.6, cr.l, true);
    if (!k.small) for (let row = 0; row < 4; row++) for (let i = -1; i <= 1; i++) {
      const x = 32 + i * 4 + (row % 2) * 2 - 1;
      const y = 37 + row * 4;
      p.over(x - 1, y, k.c2.d);
      p.over(x, y + 1, k.c2.d);
      p.over(x + 1, y, k.c2.d);
    }
  }, 'outer');
  // the flask, held up to the light
  p.part(GLASS, () => {
    p.ball(9, 15, 5.4, 5.2, GLASS);
    p.limb(9, 10, 9, 5, 1.7, 1.7, GLASS.m);
    p.masked(() => {
      p.poly([[2, 15.5], [16, 15.5], [16, 22], [2, 22]], t.m);
      p.line(3.5, 15.5, 14.5, 15.5, t.l);
      p.dot(7, 18, t.l);
      p.dot(11, 17.5, t.l);
      p.dot(6.5, 12, WHITEC);
    });
    p.line(7, 4.5, 11, 4.5, GLASS.o);
  });
  if (!k.small) p.part(t, () => {
    p.oval(9.5, 2, 1.2, 1.2, t.l);
    p.oval(13.5, 3.5, 0.9, 0.9, t.l);
  });
  shape(k, c, [[24, 30], [14.5, 18.5], [10.5, 19.5], [12.5, 24], [9.5, 25.5], [14, 28.5], [12.5, 32], [17.5, 33.5], [21.5, 41]], () => {
    p.line(15, 21, 22, 33, c.d);
    p.line(13, 26.5, 20, 35, c.d);
  });
  // horned head
  shape(k, c, [[23, 13.5], [19.5, 2.5], [28.5, 10]], () => p.line(21.5, 6, 25, 11.5, c.d));
  shape(k, c, [[37.5, 10], [46.5, 2.5], [43, 13.5]], () => p.line(44.5, 6, 41, 11.5, c.d));
  p.part(c, () => p.ball(33, 18.5, 12, 10, c));
  if (k.back) p.part(null, () => p.line(21.5, 18, 44.5, 18, BARK.o));
  else {
    p.part(null, () => {
      p.oval(27.4, 20, 6.2, 6.6, cr.m, true);
      p.oval(38.6, 20, 6.2, 6.6, cr.m, true);
      p.line(21, 18.5, 45, 18.5, BARK.o);
    }, 'outer');
    for (const s of [-1, 1]) p.part(GOLD, () => {
      p.oval(33 + s * 5.7, 19.5, 5.3, 5.3, GOLD.m);
      p.oval(33 + s * 5.7, 19.5, 3.9, 3.9, hex('#d8f4f0'));
      p.masked(() => {
        // it only has eyes for the flask
        p.oval(33 + s * 5.7 - 1.8, 18.8, 1.6, 1.8, BLACK);
        p.dot(33 + s * 5.7 + 1.6, 17.4, WHITEC);
        p.line(33 + s * 5.7 - 3.5, 16.4, 33 + s * 5.7 + 3.5, 16.4, hex('#a8d0c8'));
      });
    });
    p.part(GOLD, () => {
      p.poly([[31.4, 22.8], [34.6, 22.8], [33, 27]], GOLD.m);
      p.masked(() => p.poly([[33, 22.8], [34.6, 22.8], [33, 27]], GOLD.d));
    });
  }
};

/** Cosmole: up out of its hill at night, face lifted, one great paw reaching for a star it can feel but not see */
const stargazer: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const lt = pale(k.c2);
  const hand = ramp('#f0a8b8');
  shadow(k, 25);
  // the star it is reaching for, and the rest of the sky
  star(k, 54.5, 8.5, 4.8);
  twinkle(k, 34, 5, k.c3.l);
  twinkle(k, 6, 9, k.c3.l, 1.5);
  twinkle(k, 59, 28, k.c3.l, 1.5);
  if (!k.small) p.part(null, () => {
    for (const [x, y] of [[24, 8], [44, 3], [4, 24], [60, 40], [8, 36], [43, 13]] as [number, number][]) p.dot(x, y, k.c3.l);
    p.line(60.5, 3, 62, 1.5, k.c3.l);
    p.line(48, 3.5, 46.5, 2, k.c3.l);
  });
  coat(k, 31, 46, 12.5, 13, c, 'full', false);
  if (!k.back) p.part(null, () => p.oval(28.5, 47, 7, 9, lt.m, true), 'outer');
  // one spade of a paw resting on the rim of the hill
  arm(k, c, 22, 43, 14.5, 49.5, 3.2, 2.8);
  paw(k, 12.5, 51, 4, 3, hand);
  claws(k, 10.5, 52.5, -1, 0.6, 1.8, 3);
  // head tipped back to the sky, star nose first
  p.part(c, () => p.ball(29.5, 29, 10.6, 9.6, c));
  p.part(k.c2, () => {
    p.limb(25, 26.5, 17.5, 19.5, 4, 2.6, k.c2.m);
    p.bevel(k.c2);
  });
  p.part(hex('#b04060'), () => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      p.limb(15.5, 17.5, 15.5 + Math.cos(a) * 3.6, 17.5 + Math.sin(a) * 3.6, 1, 0.6, PINK);
    }
    p.oval(15.5, 17.5, 1.5, 1.5, hex('#f8c0d0'));
  });
  if (!k.back) p.part(null, () => {
    // a small eye shut tight, and a smile
    p.curve(28.6, 26, 31.2, 22.6, 34, 25.6, 0.9, 0.9, lt.l);
    p.line(22.5, 29.5, 26, 32.2, BLACK);
    p.oval(27, 32.2, 1.5, 1.1, PINK, true);
    p.oval(34, 29.5, 2, 1.1, PINK, true);
  });
  // the other paw, stretched up as far as it goes
  arm(k, c, 39.5, 40, 47.5, 24.5, 3.2, 2.7);
  paw(k, 48.6, 22, 3.8, 3.3, hand);
  claws(k, 50, 19, 0.45, -1, 1.9, 3.6);
  // the hill
  p.part(DIRT, () => {
    p.ball(32, 59.5, 24.5, 9.5, DIRT);
    p.poly([[0, 60.4], [64, 60.4], [64, 64], [0, 64]], 0);
    if (!k.small) p.masked(() => {
      for (const [x, y] of [[16, 56.5], [24, 53.5], [40, 53], [47, 56.5], [31, 57], [54, 58.5]] as [number, number][]) p.oval(x, y, 1.5, 1, DIRT.d);
      p.oval(43, 52.5, 3, 1, MOSS.m);
    });
  });
  if (!k.small) for (const [x, y] of [[7, 54], [59, 53], [55, 49.5]] as [number, number][]) p.part(DIRT, () => p.oval(x, y, 1.5, 1.3, DIRT.m));
};

export const FINALS_C: Record<string, Plan> = { spire, avalanche, kettle, atlas, woolwall, loaf, strongbox, moonlit, chandelier, proof, sage, starburst, alchemist, stargazer };

