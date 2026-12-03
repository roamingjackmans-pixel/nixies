// One-off bodies, first lot: the Four Good Boys, and the grown forms that used to be "a big body with ball hands".
import { BLACK, WHITEC, hex, mix, ramp, rgb, type Ramp } from '../raster';
import { PINK, coat, face, head, headSide, paw, shadow, tuft } from '../nixieparts';
import { BARK, FLAME, GOLD, STEEL, WATER, arm, bend, claws, darker, eyeAt, flame, fluff, mirrored, pale, shape, twinkle, type Plan } from './kit';

const LEAF = ramp('#58a048');

// ------------------------------------------------------------------ the Four Good Boys

/** Melancollie: sits with its back to the moon and sighs; the night sky hangs off its shoulders, and it rains a little */
const sighs: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  const night = ramp(mix(c.d, hex('#141430'), 0.55));
  shadow(k, 23);
  p.part(hex('#a08820'), () => {
    p.oval(45, 17, 12.5, 12.5, hex('#f8e890'));
    p.oval(50.5, 13, 11, 11, 0);
    p.masked(() => {
      p.oval(37.5, 21, 1.6, 1.6, hex('#e0c868'));
      p.oval(41.5, 27, 1.2, 1.2, hex('#e0c868'));
    });
  });
  if (!k.small) p.part(null, () => {
    for (const [x, y] of [[50, 27], [54, 30], [57, 27], [52, 34]] as [number, number][]) p.line(x, y, x - 1.5, y + 4, hex('#88a8f8'));
  });
  fluff(k, ramp('#8890b8'), [[49, 22.5, 3.4], [53.5, 21.5, 4.2], [58, 23.5, 2.8]]);
  // the mantle trails off behind it like the tail of a comet
  shape(k, night, [[30, 22], [40, 26], [48, 33], [56, 38], [62, 40], [59, 45], [63, 51], [57, 50], [56, 57], [50, 52], [47, 58], [42, 50], [34, 44]], () => {
    for (const [x, y] of [[44, 34], [52, 42], [48, 47], [57, 46], [40, 40], [54, 53], [45, 53]] as [number, number][]) p.dot(x, y, k.rnd() > 0.5 ? WHITEC : k.c3.m);
    p.line(50, 36, 50, 40, k.c3.l);
    p.line(48, 38, 52, 38, k.c3.l);
  }, 'full', 2);
  const far = darker(c);
  arm(k, far, 30.5, 42, 31, 55.5, 3, 2.6);
  paw(k, 30, 57.3, 3.8, 2.2, far);
  coat(k, 42, 48.5, 10.5, 9.5);
  paw(k, 36, 57.2, 5.6, 2.4, w, true);
  p.part(c, () => {
    p.limb(39, 46, 27, 31, 9, 7.2, c.m);
    p.bevel(c, 2);
  }, 'outer');
  // the mantle over its shoulders
  shape(k, night, [[25, 11], [31, 13], [37, 20], [42, 30], [44, 40], [39, 37], [37, 44], [33, 36], [29, 30], [26, 22]], () => {
    for (const [x, y] of [[30, 17], [35, 26], [39, 34], [32, 23], [36, 38]] as [number, number][]) p.dot(x, y, k.rnd() > 0.4 ? WHITEC : k.c3.m);
    p.line(34, 29, 34, 33, k.c3.l);
    p.line(32, 31, 36, 31, k.c3.l);
  }, 'full', 2);
  arm(k, c, 25, 40, 24.5, 55.5, 3.3, 2.8);
  paw(k, 23.5, 57.3, 4.2, 2.3, w, true);
  shape(k, w, [[18, 27], [29, 25], [33, 32], [31, 40], [28.5, 37], [27.5, 46], [24.5, 40], [22, 48], [20, 39], [16.5, 37], [18.5, 32]]);
  // head lifted and turned away a little: a long sigh
  headSide(k, 21.5, 18.5, 8.6);
  if (!k.back && !k.small) {
    p.part(hex('#3878b8'), () => p.poly([[19.5, 23], [21, 26.5], [18, 26.5]], hex('#a8dcf8')));
    // the sigh itself
    p.part(null, () => {
      p.curve(7, 30, 4, 31, 3, 34, 0.6, 0.6, hex('#e8ecff'));
      p.curve(6, 33, 3, 35, 4, 38, 0.6, 0.6, hex('#e8ecff'));
    });
  }
  twinkle(k, 9, 12, k.c3.l);
  twinkle(k, 60, 9, k.c3.l, 1.5);
};

/** Dozerman: asleep on a cloud since before the hills; moss and a sapling have settled on it */
const naps: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const tan = k.c2;
  const cloud = ramp('#eef0f8');
  const moss = ramp('#68a850');
  shadow(k, 26);
  fluff(k, cloud, [[9, 53, 6], [20, 51, 6.5], [32, 52, 6], [45, 51, 6.5], [55, 53, 6]]);
  // the tail, curled round to the front
  bend(k, c, 54, 44, 60, 54, 46, 55, 3.2, 2);
  p.part(c, () => {
    p.ball(37, 41.5, 20, 13.5, c);
    p.ball(48, 38.5, 11.5, 12, c);
    p.masked(() => {
      p.oval(40, 28.5, 13, 3, moss.m);
      p.oval(47, 27, 7, 2.2, moss.l);
      p.oval(32, 30.5, 5, 1.6, moss.d);
      for (const [x, y, col] of [[36, 28, '#f8f8f8'], [45, 27, '#f8b0d0'], [51, 28.5, '#f8e060'], [41, 30, '#f8f8f8']] as [number, number, string][]) p.dot(x, y, hex(col));
      // ribs rising and falling, slowly
      p.curve(30, 36, 34, 44, 31, 51, 0.6, 0.6, c.d);
      p.curve(38, 35, 42, 44, 39, 52, 0.6, 0.6, c.d);
    });
  });
  // a sapling has had time to grow
  p.part(moss, () => {
    p.line(43, 27, 43, 20, BARK.d);
    p.ball(43, 17.5, 4, 3.6, moss);
    p.ball(46.5, 20, 2.6, 2.4, moss);
  });
  paw(k, 43, 55, 5.5, 2.6, tan);
  for (const [x0, x1, x2] of [[13, 15.5, 20.5], [20.5, 24.5, 28]] as [number, number, number][])
    shape(k, c, [[x0, 39], [x1, 26], [x2, 38]], () => p.poly([[x0 + 2, 38], [x1 + 0.3, 30], [x2 - 2, 37]], PINK));
  paw(k, 12, 55.5, 5, 2.6, tan);
  paw(k, 23, 56, 5, 2.6, tan);
  p.part(c, () => p.ball(18.5, 45, 10, 8, c));
  p.part(tan, () => {
    p.limb(13, 49, 6, 51, 4, 3, tan.m);
    p.bevel(tan);
  }, 'outer');
  if (!k.back) {
    p.part(null, () => {
      p.oval(4.6, 49.8, 1.7, 1.4, BLACK);
      p.line(6, 53, 13, 52.5, BLACK);
      p.oval(15, 40.5, 1.4, 1.1, tan.m, true);
      p.oval(23, 47.5, 2.4, 1.6, tan.m, true);
    });
    eyeAt(k, 17, 45, 'sleepy', 1);
  }
  fluff(k, cloud, [[5, 57.5, 4], [15, 58.5, 4.5], [28, 58, 4.5], [40, 58.5, 4.5], [52, 58, 4.5], [60, 57.5, 3.5]]);
  p.part(GOLD.o, () => {
    p.oval(19, 21, 7.5, 2.3, hex('#f8e060'));
    p.oval(19, 21, 4.8, 0.9, 0);
  });
  if (!k.small) p.part(null, () => {
    const z = (x: number, y: number, s: number): void => {
      p.line(x, y, x + s, y, hex('#6878c8'));
      p.line(x + s, y, x, y + s, hex('#6878c8'));
      p.line(x, y + s, x + s, y + s, hex('#6878c8'));
    };
    z(30, 20, 4);
    z(36, 12, 3);
    z(41, 7, 2);
  });
};

/** Hangryhound: three heads, three burning manes, and a snapped chain */
const dinner: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  const far = darker(c);
  shadow(k, 24);
  flame(k, 52, 44, 5, 22, 7);
  flame(k, 46, 44, 4, 14, 4);
  for (const s of [-1, 1]) {
    arm(k, far, 32 + s * 14, 45, 32 + s * 17, 55, 4.2, 3.6);
    paw(k, 32 + s * 17.5, 57.2, 4.6, 2.3, far);
  }
  // the outer necks, with burning manes
  for (const s of [-1, 1]) {
    flame(k, 32 + s * 21, 33, 3, 9, s * 3);
    flame(k, 32 + s * 15, 24, 3, 8, s * 1);
    arm(k, c, 32 + s * 9, 41, 32 + s * 17, 31, 6.4, 5.2);
    shape(k, STEEL, [[32 + s * 11, 32], [32 + s * 16, 36.5], [32 + s * 18.5, 34], [32 + s * 13.5, 29.5]], () => {
      p.dot(32 + s * 13.5, 32.5, GOLD.m);
      p.dot(32 + s * 16, 34.5, GOLD.m);
    });
  }
  coat(k, 32, 45, 15.5, 11);
  if (!k.back) p.part(null, () => {
    p.oval(32, 48, 8, 7, w.m, true);
    p.oval(31, 47, 6, 5.4, w.l, true);
  }, 'outer');
  const side = (): void => headSide(k, 13, 26, 7.8);
  const saveMouth = k.a.mouth;
  side();
  mirrored(k, side);
  // the middle neck and the head that does the talking
  for (const s of [-1, 1]) flame(k, 32 + s * 9, 17, 3.2, 10, s * 3);
  flame(k, 32, 12, 3.6, 9, 0);
  arm(k, c, 32, 42, 32, 28, 7.4, 6.6);
  shape(k, STEEL, [[25, 30], [39, 30], [39.5, 34], [24.5, 34]], () => {
    for (const x of [27.5, 32, 36.5]) p.dot(x, 32, GOLD.m);
  });
  // the chain it snapped
  if (!k.small) p.part(STEEL.o, () => {
    for (let i = 0; i < 3; i++) p.oval(32 + (i % 2), 36.5 + i * 2.6, 1.3, 1.5, STEEL.l);
  });
  k.a.mouth = 'teeth';
  head(k, 32, 20, 10, 9);
  k.a.mouth = saveMouth;
  for (const s of [-1, 1]) {
    arm(k, c, 32 + s * 9, 46, 32 + s * 10.5, 55.5, 4.8, 4);
    paw(k, 32 + s * 11, 57.2, 5.4, 2.5, w, true);
  }
  // the ground smoulders where it stands
  if (!k.small) p.part(null, () => {
    for (const [x, y] of [[26, 58], [38, 57], [32, 59], [6, 56], [58, 55], [3, 48], [61, 46]] as [number, number][]) p.dot(x, y, k.rnd() > 0.5 ? FLAME.l : FLAME.m);
  });
  if (!k.back && !k.small) p.part(hex('#3878b8'), () => {
    p.oval(9, 35, 1, 1.8, hex('#a8dcf8'));
    p.oval(55, 35, 1, 1.8, hex('#a8dcf8'));
  });
};

/** Corgiggle: already gone. Flat out in mid-air, with the places it just was still fading behind it */
const zoomies: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  const z = k.c3;
  shadow(k, 19);
  if (!k.small) {
    const ghost = (dx: number, a: number): void => {
      const col = rgb(z.l & 255, (z.l >> 8) & 255, (z.l >> 16) & 255, a);
      p.part(null, () => {
        p.limb(22 + dx, 37, 40 + dx, 37, 8, 7.6, col);
        p.oval(15 + dx, 27, 9.5, 9, col);
        p.poly([[13 + dx, 20], [15 + dx, 8], [21 + dx, 19]], col);
        p.limb(37 + dx, 43, 47 + dx, 49, 2.6, 2.2, col);
      });
    };
    ghost(21, 70);
    ghost(11, 130);
    p.part(null, () => {
      for (const [x0, x1, y] of [[46, 63, 24], [50, 63, 31], [44, 60, 46], [52, 63, 52]] as [number, number, number][]) p.line(x0, y, x1, y, WHITEC);
    });
  }
  // the tail is a bolt of lightning
  shape(k, z, [[38, 36], [46, 28], [45, 33], [53, 26], [51.5, 32], [60, 24], [51, 38], [52.5, 33], [45, 39.5], [46, 35.5], [40, 40]], () => p.line(40, 37, 57, 27, z.h ?? z.l));
  const far = darker(c);
  arm(k, far, 22, 42, 14, 48.5, 2.6, 2.2);
  arm(k, far, 38, 42, 46, 49.5, 2.6, 2.2);
  p.part(c, () => {
    p.limb(20, 37, 38, 37, 8.5, 8, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      p.oval(28, 44, 12, 3.6, w.m);
      p.oval(45, 39, 3.4, 6.5, w.m);
    });
  });
  arm(k, c, 17.5, 43, 8.5, 47.5, 3, 2.6);
  paw(k, 6.5, 48.5, 3.3, 2.2, w);
  arm(k, c, 35.5, 43.5, 46, 50, 3.2, 2.6);
  paw(k, 48, 51, 3.3, 2.2, w);
  shape(k, w, [[12, 33], [22, 31], [24, 37], [21, 36], [20, 42], [17, 37], [14, 40], [13, 36]]);
  headSide(k, 14.5, 25.5, 10.6);
  if (!k.back && !k.small) {
    // tongue flapping in the wind
    p.part(hex('#b04060'), () => p.curve(8, 32.5, 9, 37, 13, 37.5, 1.6, 1.2, PINK));
    p.part(null, () => {
      for (const [x, y] of [[4, 53], [12, 55], [52, 56]] as [number, number][]) {
        p.line(x, y, x + 2, y - 2, GOLD.m);
        p.line(x + 2, y - 2, x + 1, y - 2, GOLD.m);
        p.line(x + 1, y - 2, x + 3, y - 4, GOLD.m);
      }
    });
  }
  twinkle(k, 30, 14, z.l);
  twinkle(k, 4, 14, GOLD.l, 1.5);
};

// ------------------------------------------------------------------ no more ball hands

/** Koalmdown: wrapped round a gum tree, chewing, going nowhere */
const clinger: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const gum = ramp('#cbb89a');
  const fur = pale(k.c2);
  shadow(k, 18);
  bend(k, gum, 22, 13, 36, 4, 53, 8, 2.6, 1.3);
  for (const [x, y, dx, dy] of [[38, 6, 2, 9], [44, 6, 4, 8], [50, 8, 5, 6], [54, 8, 2, 8]] as [number, number, number, number][]) shape(k, k.c3, [[x - 1.7, y], [x + 1.7, y], [x + dx, y + dy]]);
  // the far paw, round the back of the trunk
  paw(k, 16.5, 41, 3, 2.8, darker(c));
  shape(k, gum, [[17, 60], [18.5, 1], [26.5, 1], [27.5, 60]], () => {
    p.line(21, 8, 20, 20, gum.d);
    p.line(24, 26, 24.5, 40, gum.d);
    p.line(20, 44, 20.5, 55, gum.d);
    p.oval(23, 17, 1.4, 2.2, gum.d);
    p.poly([[18, 30], [22, 31], [19, 36]], gum.l);
  }, 'full', 2);
  coat(k, 38.5, 44, 11, 12.5);
  if (!k.back) p.part(null, () => p.oval(34, 45, 5, 8, fur.m, true), 'outer');
  // leg and arm hug the trunk
  coat(k, 37, 52, 7.5, 6, c, 'outer', false);
  arm(k, c, 33, 54, 22, 52, 3.4, 3);
  paw(k, 20.5, 52, 3.4, 3, c);
  claws(k, 18.5, 52, -1, 0.2, 1.6, 2.6);
  arm(k, c, 34, 37, 20.5, 34, 3.6, 3.2);
  paw(k, 19.5, 34, 3.4, 3.1, c);
  claws(k, 17.5, 34, -1, -0.1, 1.6, 2.6);
  // fluffy ears, a spoon of a nose, eyes mostly shut
  for (const s of [-1, 1]) p.part(c, () => {
    p.ball(36 + s * 11, 17, 7.6, 7.4, c);
    if (!k.back) {
      p.oval(36 + s * 11.3, 18, 4.6, 4.4, fur.m);
      p.oval(36 + s * 10.6, 17.4, 3, 2.8, fur.l);
    }
  });
  k.a.ears = 'none';
  k.a.snout = 'none';
  const mouthWas = k.a.mouth;
  k.a.mouth = 'none';
  head(k, 36, 24.5, 11, 9.8);
  k.a.mouth = mouthWas;
  if (!k.back) {
    p.part(null, () => {
      p.oval(36, 27.6, 2.6, 3.5, BLACK);
      p.dot(35, 25.6, hex('#787888'));
      p.line(33, 32.3, 35.5, 32.8, BLACK);
    });
    // a gum leaf, half eaten
    shape(k, k.c3, [[36.5, 32], [43, 33], [45, 37], [39, 35.5]], () => p.line(37, 32.8, 44, 36, k.c3.d));
  }
  if (!k.small) p.part(null, () => {
    const zc = hex('#6878c8');
    p.line(51, 12, 54, 12, zc);
    p.line(54, 12, 51, 15, zc);
    p.line(51, 15, 54, 15, zc);
  });
};

/** Slothario: hangs from a branch by both arms with a rose in its teeth, and all the time in the world */
const hanger: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  shadow(k, 11);
  bend(k, BARK, 2, 9, 30, 4.5, 62, 10, 2.8, 2.2);
  for (const [x, y, dx, dy] of [[6, 7, -3, 7], [11, 6, 2, 8], [54, 7, 3, 8], [59, 8, -1, 8], [47, 6, -2, 6]] as [number, number, number, number][]) shape(k, LEAF, [[x - 1.8, y], [x + 1.8, y], [x + dx, y + dy]]);
  // long arms up, three hooks over the branch
  for (const s of [-1, 1]) {
    bend(k, c, 32 + s * 7, 31, 32 + s * 13, 21, 32 + s * 10, 9.5, 3.3, 2.7);
    if (!k.small) p.part(hex('#807868'), () => {
      for (const d of [-1.8, 0, 1.8]) p.curve(32 + s * 10 + d, 9, 32 + s * 10 + d + s, 3, 32 + s * 10 + d + s * 3, 5.5, 0.8, 0.5, hex('#f4f0e0'));
    }, 'outer');
  }
  // legs crossed at the ankle, swinging a little
  bend(k, c, 28, 46, 25, 53, 31, 56, 3.4, 2.6);
  bend(k, c, 36, 46, 40, 52, 34, 57, 3.4, 2.6);
  claws(k, 32, 56.5, 1, 0.5, 1.2, 2.4);
  claws(k, 33, 57.5, -1, 0.5, 1.2, 2.4);
  coat(k, 32, 39.5, 9.6, 11.5);
  if (!k.back) {
    p.part(null, () => p.oval(32, 41, 5.6, 8, k.c2.l, true), 'outer');
    // the robe, worn open
    for (const s of [-1, 1]) shape(k, k.c3, [[32 + s * 3, 29], [32 + s * 10, 31], [32 + s * 10.5, 47], [32 + s * 6, 50], [32 + s * 4.5, 40]], () => p.line(32 + s * 4, 30, 32 + s * 5.5, 48, k.c3.l), 'outer');
    p.part(null, () => {
      for (const dx of [-1.5, 0, 1.5]) p.dot(32 + dx, 35 + Math.abs(dx), k.c1.d);
    });
  }
  head(k, 32, 25, 9.8, 8.6);
  if (!k.back) {
    // the rose
    p.part(null, () => p.line(28, 30.5, 40, 29, hex('#387030')));
    p.part(hex('#801028'), () => {
      p.oval(41.5, 28.5, 2.6, 2.4, hex('#e02850'));
      p.dot(41, 28, hex('#f890a8'));
    });
    shape(k, LEAF, [[34, 30], [37, 32.5], [36.5, 30]]);
  }
  if (!k.small) p.part(hex('#a02048'), () => {
    for (const [x, y] of [[50, 22], [14, 30]] as [number, number][]) {
      p.oval(x - 1.2, y, 1.5, 1.5, hex('#f05080'));
      p.oval(x + 1.2, y, 1.5, 1.5, hex('#f05080'));
      p.poly([[x - 2.6, y + 0.4], [x + 2.6, y + 0.4], [x, y + 3.6]], hex('#f05080'));
    }
  });
};

/** Hamageddon: all cheeks, flat out in a wheel that is starting to burn */
const wheel: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  shadow(k, 24);
  // the stand
  p.part(STEEL, () => {
    p.limb(32, 32, 14, 58, 1.2, 1.2, STEEL.d);
    p.limb(32, 32, 50, 58, 1.2, 1.2, STEEL.d);
    p.limb(10, 58.5, 54, 58.5, 1.2, 1.2, STEEL.m);
  });
  p.part(STEEL, () => {
    p.oval(32, 31, 26, 26, STEEL.m);
    p.oval(32, 31, 22.5, 22.5, 0);
    p.masked(() => {
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2 + 0.1;
        p.line(32 + Math.cos(a) * 22, 31 + Math.sin(a) * 22, 32 + Math.cos(a) * 27, 31 + Math.sin(a) * 27, STEEL.o);
      }
      p.curve(12, 16, 20, 7, 34, 6, 0.7, 0.7, STEEL.l);
    });
  });
  // the rim is on fire where its feet were
  flame(k, 49, 53, 3, 9, 5);
  flame(k, 55, 44, 2.6, 8, 5);
  flame(k, 57, 34, 2.2, 6, 4);
  // legs: one reaching, one kicked out behind
  arm(k, c, 27, 47, 20, 51, 3.2, 2.8);
  paw(k, 18, 52.5, 4.4, 2.2, w);
  arm(k, c, 38, 46, 45, 50, 3.2, 2.8);
  paw(k, 47, 49, 2.4, 4, w);
  p.part(c, () => {
    p.ball(32, 39, 13, 11.5, c);
    p.ball(31, 28.5, 11, 9.5, c);
    p.ball(19.5, 33.5, 8.2, 7.6, c);
    p.ball(43, 33.5, 8.2, 7.6, c);
    p.masked(() => {
      p.oval(19, 35, 6.5, 5.5, w.m);
      p.oval(43.5, 35, 6.5, 5.5, w.m);
      p.oval(31, 44, 8, 6.5, w.m);
      p.oval(30, 43, 6, 5, w.l);
      p.oval(37, 22, 5, 3.6, k.c2.d);
    });
  });
  for (const s of [-1, 1]) p.part(c, () => {
    p.ball(31 + s * 8.5, 19.5, 4.2, 4.2, c);
    if (!k.back) p.oval(31 + s * 8.5, 20, 2.2, 2.2, PINK);
  });
  // little fists pumping
  arm(k, c, 22, 41, 15, 43, 2.8, 2.6);
  paw(k, 13.5, 43, 3.2, 3, w);
  arm(k, c, 41, 41, 46, 37, 2.8, 2.6);
  paw(k, 47.5, 36, 3.2, 3, w);
  if (!k.back) {
    face(k, 31, 28, 4.6, 0.95, 34);
    p.part(null, () => {
      p.oval(31, 31.2, 1.4, 1, PINK);
      p.line(35.5, 21, 38.5, 25, c.o);
      p.line(35, 23.5, 39, 22.5, c.o);
    });
    // sweat flying off
    if (!k.small) p.part(hex('#3878b8'), () => {
      p.oval(9, 24, 1.1, 1.7, hex('#a8dcf8'));
      p.oval(6, 31, 1, 1.5, hex('#a8dcf8'));
    });
  }
};

/** Squirrage: all tail, leaning in, fists a blur */
const bushtail: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  shadow(k, 21);
  fluff(k, c, [[44, 52, 6], [51, 47.5, 7.6], [55.5, 39, 8.6], [56, 29, 9], [52, 19.5, 9.2], [45, 12.5, 8.6], [37, 10, 7.2], [30.5, 12, 5.6], [26.5, 16, 4]]);
  if (!k.small) p.part(null, () => {
    for (const [x, y] of [[50, 46], [54.5, 38], [55, 28], [51, 19], [44.5, 12.5], [37, 10.5], [31, 12.5]] as [number, number][]) {
      p.oval(x, y, 2.2, 2.2, k.c2.m, true);
      p.oval(x - 0.6, y - 0.6, 1.2, 1.2, k.c2.l, true);
    }
  }, 'outer');
  // the scarf's tails
  shape(k, k.c3, [[27, 33], [38, 30], [45, 26], [44, 30.5], [48, 32], [41, 34.5], [34, 36]], () => p.line(30, 34, 44, 28.5, k.c3.l));
  coat(k, 37, 48, 9.2, 9);
  paw(k, 31, 57.2, 7, 2.4, c, true);
  p.part(c, () => {
    p.limb(35, 45, 27, 34.5, 7.6, 6.4, c.m);
    p.bevel(c, 2);
  }, 'outer');
  if (!k.back) p.part(null, () => p.oval(27.5, 42, 4, 7, w.m, true), 'outer');
  // where its fists were a moment ago
  if (!k.small && !k.back) {
    p.part(null, () => {
      for (const [x, y] of [[7, 30], [5.5, 39], [8, 47], [11, 25]] as [number, number][]) {
        p.oval(x, y, 3, 3, c.l);
        p.oval(x, y, 2, 2, 0);
      }
      for (const [x0, y0, x1] of [[2, 34, 6], [1, 43, 5], [10, 51, 14], [4, 26, 7]] as [number, number, number][]) p.line(x0, y0, x1, y0, c.l);
    });
  }
  arm(k, c, 27, 39, 17.5, 43, 3, 2.8);
  paw(k, 15, 43.5, 3.6, 3.4, w);
  head(k, 22.5, 25, 9.6, 8.8);
  shape(k, k.c3, [[15.5, 31.5], [29.5, 30.5], [31, 35], [22, 37.5], [15, 35.5]], () => p.line(17, 33, 29, 32, k.c3.l));
  arm(k, c, 26, 35.5, 15, 34.5, 3, 2.8);
  paw(k, 12.5, 34.5, 3.8, 3.6, w);
};

/** Armadillord: a living keep. Its shell is banded like a wall, with a ridge of battlements */
const fortress: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const sh = k.c2;
  shadow(k, 26);
  // the tail is a mace
  bend(k, c, 54, 49, 60, 49, 60.5, 54.5, 2.6, 1.8);
  p.part(sh, () => {
    p.ball(60.5, 55, 3.2, 3.2, sh);
    for (const [dx, dy] of [[3.4, 0], [-1.5, 3.2], [2.4, -2.6]] as [number, number][]) p.poly([[60.5 + dx * 0.6 - 0.8, 55 + dy * 0.6], [60.5 + dx * 0.6 + 0.8, 55 + dy * 0.6], [60.5 + dx * 1.5, 55 + dy * 1.5]], sh.l);
  });
  for (const x of [23, 31, 44, 51]) {
    arm(k, x === 31 || x === 51 ? darker(c) : c, x, 50, x, 55.5, 3, 2.8);
    paw(k, x - 0.6, 57.2, 3.8, 2.2, x === 31 || x === 51 ? darker(c) : c, true);
  }
  const top = (x: number): number => 44 - 19 * Math.sqrt(Math.max(0, 1 - ((x - 37) / 20) ** 2));
  // battlements along the ridge
  p.part(sh, () => {
    for (const x of [22, 28, 34, 40, 46, 52]) p.poly([[x - 2, top(x) + 2], [x - 2, top(x) - 3], [x + 2, top(x) - 3], [x + 2, top(x) + 2]], sh.m);
    p.bevel(sh);
  });
  p.part(sh, () => {
    p.ball(37, 44, 20, 19, sh);
    p.poly([[0, 52.5], [64, 52.5], [64, 64], [0, 64]], 0);
    p.masked(() => {
      for (let i = -3; i <= 3; i++) p.curve(37 + i * 5, 25, 37 + i * 6.6, 38, 37 + i * 6.2, 52, 0.6, 0.6, sh.o);
      for (let i = -3; i <= 2; i++) p.dot(37 + i * 6.4 + 3, 48, k.c3.m);
      // an arrow slit and the gate
      p.poly([[36, 34], [38, 34], [38, 40], [36, 40]], sh.o);
      p.poly([[24.5, 52.5], [24.5, 46], [27, 44], [29.5, 46], [29.5, 52.5]], sh.o);
      p.line(27, 45, 27, 52, sh.d);
    });
  });
  // it looks out from under the gatehouse, unimpressed
  headSide(k, 14.5, 45.5, 7.4);
};

/** Tantrumpet: ears flung wide, one foot stamping, trunk up and blaring */
const trumpeter: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const iv = pale(k.c3);
  const inner = mix(k.c2.m, PINK, 0.4);
  shadow(k, 23);
  for (const s of [-1, 1]) arm(k, darker(c), 32 + s * 10, 47, 32 + s * 11.5, 55.5, 4.6, 4.4);
  for (const s of [-1, 1]) p.part(c, () => {
    p.ball(32 + s * 18, 25, 11.5, 14.5, c);
    p.poly([[32 + s * 22, 39], [32 + s * 30, 36], [32 + s * 26, 44]], 0);
    if (!k.back) p.masked(() => {
      p.oval(32 + s * 19, 26, 8, 11, inner);
      p.line(32 + s * 16, 18, 32 + s * 24, 22, k.c2.d);
      p.line(32 + s * 15, 29, 32 + s * 25, 30, k.c2.d);
    });
  });
  coat(k, 32, 45.5, 14, 10.5);
  // one foot planted, the other coming down hard
  arm(k, c, 23, 47, 22.5, 55.5, 5, 4.8);
  arm(k, c, 41, 44, 45, 50.5, 5, 4.8);
  if (!k.small) p.part(null, () => {
    for (const dx of [-2.6, 0, 2.6]) {
      p.dot(22.5 + dx, 58, iv.l);
      p.dot(45.5 + dx, 54, iv.l);
    }
    for (const [x0, y0, x1, y1] of [[39, 56, 37, 58], [45, 57, 45, 59.5], [51, 56, 53, 58]] as [number, number, number, number][]) p.line(x0, y0, x1, y1, c.o);
  });
  p.part(c, () => {
    p.ball(32, 25, 11.5, 11, c);
    if (!k.back && !k.small) p.masked(() => {
      p.line(28, 16.5, 36, 16.5, c.d);
      p.line(29, 18.5, 35, 18.5, c.d);
    });
  });
  face(k, 32, 23, 5.4, 0.92, -99);
  if (!k.back) {
    for (const s of [-1, 1]) bend(k, iv, 32 + s * 5, 31, 32 + s * 7, 38, 32 + s * 11.5, 35, 1.9, 0.8);
    p.part(c, () => {
      p.curve(32, 27, 31.5, 42, 22.5, 40, 4, 3.2, c.m);
      p.curve(22.5, 40, 9, 39, 9, 12, 3.2, 2.7, c.m);
      p.bevel(c);
      p.masked(() => {
        for (const [x0, y0, x1, y1] of [[28, 33, 36, 33], [27, 37, 35, 38], [22, 37, 23, 44], [15, 35, 11, 40], [6, 30, 12, 30], [6, 24, 12, 24], [6, 18, 12, 18]] as [number, number, number, number][]) p.line(x0, y0, x1, y1, c.d);
      });
    });
    // the end of the trunk flares like the bell of a horn
    shape(k, c, [[6, 13], [12, 13], [16.5, 5], [1.5, 5]], () => {
      p.oval(9, 5.8, 6.4, 1.9, c.o);
      p.oval(9, 6.2, 4.4, 1, PINK);
    });
    if (!k.small) p.part(BLACK, () => {
      for (const [x, y] of [[21, 4], [28, 8]] as [number, number][]) {
        p.oval(x, y + 4, 1.6, 1.3, BLACK);
        p.line(x + 1, y + 4, x + 1, y - 2, BLACK);
        p.line(x + 1, y - 2, x + 3, y - 1, BLACK);
      }
      p.line(17, 9, 19, 11, hex('#e83030'));
      p.line(1, 1, 3, 3, hex('#e83030'));
    });
  }
};

export const FINALS_A: Record<string, Plan> = { sighs, naps, dinner, zoomies, clinger, hanger, wheel, bushtail, fortress, trumpeter };

