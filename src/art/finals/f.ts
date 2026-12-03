// One-off bodies: the grown saboteurs.
import { BLACK, WHITEC, hex, mix, ramp } from '../raster';
import { PINK, coat, head, headSide, paw, shadow } from '../nixieparts';
import { GOLD, arm, bend, claws, darker, eyeAt, pale, shape, type Plan } from './kit';

/** Catastrophe: down on its chest with its rump in the air, wings up, both tails lashing: about to go */
const calamity: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const wing = k.c2;
  shadow(k, 23);
  // the far wing, then the tails
  shape(k, darker(wing), [[27, 36], [14, 20], [20, 12], [30, 9], [28, 18], [36, 14], [35, 24], [40, 24], [38, 34]]);
  bend(k, c, 50, 39, 63, 40, 58, 23, 2.6, 1.5);
  bend(k, c, 51, 42, 64, 52, 61, 36, 2.4, 1.4);
  arm(k, far, 27, 49, 17, 55, 2.6, 2.4);
  paw(k, 15, 57.2, 3.6, 2.1, far);
  arm(k, far, 47, 47, 50, 55.5, 3, 2.6);
  paw(k, 49, 57.3, 3.8, 2.1, far);
  p.part(c, () => {
    p.limb(44, 39.5, 27, 46.5, 8.2, 6.6, c.m);
    p.bevel(c, 2);
    if (!k.small) p.masked(() => {
      for (const [x, y] of [[34, 37], [38, 35.5], [42, 33.5], [46, 33]] as [number, number][]) p.poly([[x - 1.6, y + 2], [x + 1.6, y + 1.4], [x + 1, y - 2.6]], c.l);
    });
  });
  // the near wing: up and open
  shape(k, wing, [[33, 38], [25, 15], [35, 7], [48, 4], [44, 15], [53, 12], [49, 23], [56, 23], [47, 37]], () => {
    p.line(33, 37, 26, 16, wing.o);
    p.line(34, 37, 43, 9, wing.o);
    p.line(36, 37, 51, 17, wing.o);
    p.poly([[36, 34], [30, 18], [36, 12], [44, 9], [41, 18], [48, 17], [45, 26], [49, 27], [44, 34]], mix(wing.d, k.c3.d, 0.22));
    p.line(35, 35, 31, 19, mix(wing.m, k.c3.m, 0.5));
    p.line(37, 34, 42, 12, mix(wing.m, k.c3.m, 0.5));
    p.line(39, 34, 47, 19, mix(wing.m, k.c3.m, 0.5));
  });
  coat(k, 45, 46, 6.4, 7.6, c, 'outer', false);
  arm(k, c, 44, 50, 42, 55.5, 3.2, 2.8);
  paw(k, 40.5, 57.3, 4.4, 2.2, c, true);
  // forelegs flat out in front, claws in the dirt
  arm(k, c, 25, 50, 13, 55.5, 3, 2.6);
  paw(k, 10.5, 57.2, 4, 2.2, c);
  claws(k, 7.5, 57.5, -1, 0.15, 1.4, 3);
  headSide(k, 17, 41.5, 8.2);
  if (!k.small && !k.back) p.part(null, () => {
    p.line(4, 37, 1, 35, k.c3.m);
    p.line(4, 40, 0, 40, k.c3.m);
  });
};

/** Bureaucrat: tall, thin and severe: arms folded, chin up, looking down its nose; its tail is bound in red tape */
const official: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = pale(k.c2);
  const skin = ramp('#e8a0a8');
  const coatR = ramp('#4c4c60');
  shadow(k, 17);
  // the tail and its tape
  p.part(k.c3, () => {
    p.curve(38, 53, 60, 60, 57, 38, 1.9, 1.5, skin.m);
    p.curve(57, 38, 56, 27, 48, 26, 1.5, 0.9, skin.m);
    p.masked(() => {
      for (const [x, y] of [[45, 55.5], [51, 55.5], [56, 51], [57.5, 45], [57, 39], [55.5, 32], [52, 27.5]] as [number, number][]) p.oval(x, y, 1.3, 2.6, k.c3.m);
    });
  });
  shape(k, k.c3, [[48.5, 25.5], [43, 21], [45, 27], [41, 28.5], [47, 29.5]]);
  // long thin legs, one foot tapping
  arm(k, c, 30, 50, 29, 56, 2.6, 2.2);
  paw(k, 27.5, 57.5, 4.2, 1.9, skin);
  arm(k, c, 37, 50, 39, 55, 2.6, 2.2);
  p.part(skin, () => p.poly([[37, 55.5], [44, 53], [45, 55.5], [38.5, 58]], skin.m));
  if (!k.small) p.part(null, () => {
    p.line(46, 58, 48, 57, c.o);
    p.line(46, 60, 49, 60, c.o);
  });
  // a narrow frock coat, buttoned all the way
  shape(k, coatR, [[27, 30], [39, 30], [42, 44], [43.5, 53], [36, 51], [33.5, 54], [31, 51], [23.5, 53], [25, 44]], () => {
    if (k.back) return;
    p.poly([[30, 30], [36, 30], [33.5, 38]], w.m);
    p.poly([[32.5, 31], [34.5, 31], [34.2, 36], [33.5, 37.5], [32.8, 36]], k.c3.m);
    for (const y of [41, 44.5, 48]) p.dot(33.5, y, GOLD.m);
    p.line(33.5, 39, 33.5, 53, coatR.o);
  }, 'full', 2);
  if (!k.back) {
    // arms folded tight
    arm(k, coatR, 40, 34, 29.5, 40, 2.8, 2.6);
    arm(k, coatR, 27, 34, 37.5, 39.5, 2.8, 2.6);
    p.part(skin, () => p.ball(39.5, 39.6, 2.1, 2, skin));
  }
  // chin up, eyes down
  const c3 = k.c3;
  k.c3 = skin;
  headSide(k, 29.5, 19, 9.2);
  k.c3 = c3;
  if (!k.back && !k.small) p.part(hex('#303040'), () => {
    p.oval(31.5, 18.5, 3.6, 3.2, hex('#303040'));
    p.oval(31.5, 18.5, 2.6, 2.2, 0);
    p.line(35, 18, 38.5, 16.5, hex('#303040'));
    p.line(28, 18.5, 24.5, 19.5, hex('#303040'));
  });
};

/** Motheaten: hangs in the air like an old coat, wings worn through, shedding dust */
const tatters: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  shadow(k, 13);
  for (const s of [-1, 1]) {
    // hind wings, then the long drooping fore wings
    shape(k, darker(w), [[32 + s * 4, 34], [32 + s * 15, 40], [32 + s * 17, 50], [32 + s * 13, 47.5], [32 + s * 12, 55], [32 + s * 8.5, 50], [32 + s * 6, 54], [32 + s * 3, 44]]);
    p.part(w, () => {
      p.poly([[32 + s * 4, 22], [32 + s * 16, 12], [32 + s * 27, 11], [32 + s * 30, 18], [32 + s * 27, 30], [32 + s * 29, 36], [32 + s * 24.5, 36], [32 + s * 25, 43], [32 + s * 20.5, 40], [32 + s * 19, 46], [32 + s * 15.5, 41], [32 + s * 12, 44], [32 + s * 9, 37], [32 + s * 4, 36]], w.m);
      // worn through
      p.oval(32 + s * 21, 31, 2, 2.6, 0);
      p.oval(32 + s * 13, 35, 1.4, 1.8, 0);
      p.oval(32 + s * 25.5, 22, 1.3, 1.6, 0);
      p.bevel(w);
      if (!k.back) p.masked(() => {
        p.oval(32 + s * 19, 20, 5, 5, k.c3.d);
        p.oval(32 + s * 19, 20, 3.4, 3.4, k.c3.m);
        p.oval(32 + s * 19, 20, 1.6, 1.6, BLACK);
        p.line(32 + s * 5, 24, 32 + s * 27, 13, w.d);
        p.line(32 + s * 5, 30, 32 + s * 27, 33, w.d);
        p.line(32 + s * 5, 27, 32 + s * 29, 22, w.d);
      });
    });
  }
  // a long thin body, hands wrung together
  p.part(c, () => {
    for (let i = 4; i >= 0; i--) p.ball(32, 36 + i * 3.6, 4.4 - i * 0.55, 3 - i * 0.2, i % 2 ? darker(c) : c);
  });
  p.part(c, () => {
    for (const [dx, dy, r] of [[-4.5, 0, 4.4], [4.5, 0, 4.4], [0, -2, 5.4], [0, 3, 5], [-3, 3.5, 3.6], [3, 3.5, 3.6]] as [number, number, number][]) p.ball(32 + dx, 28.5 + dy, r, r, c);
  });
  for (const s of [-1, 1]) arm(k, darker(c), 32 + s * 5, 31, 32 + s * 1.2, 36, 1.3, 1.1);
  // feathered antennae, drooping
  for (const s of [-1, 1]) p.part(darker(c), () => {
    p.curve(32 + s * 3, 12, 32 + s * 9, 3, 32 + s * 15, 9, 0.9, 0.7, c.d);
    if (!k.small) for (let t = 0.25; t <= 1; t += 0.25) {
      const x = (1 - t) * (1 - t) * (32 + s * 3) + 2 * (1 - t) * t * (32 + s * 9) + t * t * (32 + s * 15);
      const y = (1 - t) * (1 - t) * 12 + 2 * (1 - t) * t * 3 + t * t * 9;
      p.line(x, y, x + s * 1, y + 3, c.d);
    }
  });
  k.a.ears = 'none';
  head(k, 32, 17, 7.6, 7, { sz: 0.95 });
  if (!k.small) p.part(null, () => {
    for (const [x, y] of [[12, 50], [17, 56], [47, 53], [53, 47], [25, 58], [41, 58]] as [number, number][]) p.dot(x, y, w.l);
  });
};

/** Coodetat: chest out, head high, one wing thrown up in command and a foot already marching */
const general: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const leg = ramp('#e06878');
  shadow(k, 19);
  shape(k, darker(c), [[43, 43], [58, 43], [62, 50], [56, 49.5], [57, 55], [50, 52], [44, 50]], () => {
    p.line(46, 45, 59, 47, c.o);
    p.line(46, 47.5, 56, 52, c.o);
  });
  // the raised wing
  shape(k, c, [[35, 34], [41, 14], [46, 17], [49, 9], [52, 18], [57, 15], [55, 25], [60, 26], [50, 39]], () => {
    p.line(39, 31, 48, 12, c.d);
    p.line(42, 33, 55, 18, c.d);
    p.line(45, 35, 58, 27, c.d);
    p.poly([[36, 33], [40, 22], [47, 27], [46, 37]], k.c2.m);
  });
  // legs: one planted, one lifted high
  p.part(leg, () => {
    p.limb(38, 49, 39, 56, 1.3, 1.2, leg.m);
    for (const d of [-3.5, 0, 3]) p.limb(39, 56.5, 39 + d - 1, 58.4, 1, 0.8, leg.m);
  });
  p.part(leg, () => {
    p.limb(28, 49, 21, 51, 1.3, 1.2, leg.m);
    p.limb(21, 51, 20, 55, 1.2, 1.1, leg.m);
    for (const d of [-3, -1, 1.5]) p.limb(20, 55, 18 + d, 57, 0.9, 0.7, leg.m);
  });
  p.part(c, () => {
    p.ball(36, 41, 12.5, 10.5, c);
    p.ball(26.5, 35.5, 10.5, 10.5, c);
    p.limb(27, 30, 28.5, 19, 6, 5, c.m);
    p.masked(() => {
      p.oval(24, 39, 8.5, 7, k.c2.l);
      // the sheen on its neck
      p.oval(28, 26.5, 7, 3, hex('#58a890'));
      p.oval(28, 23.5, 6, 1.6, hex('#9868c0'));
      // and a sash
      p.poly([[17, 31], [21, 28], [41, 49], [36, 51]], k.c3.m);
      p.line(19, 29.5, 38.5, 50, k.c3.l);
      for (const [x, y] of [[26, 38], [30, 42]] as [number, number][]) p.dot(x, y, GOLD.m);
      p.curve(34, 36, 42, 38, 46, 45, 0.6, 0.6, c.d);
      p.curve(36, 39, 42, 42, 44, 48, 0.6, 0.6, c.d);
    });
  });
  p.part(c, () => p.ball(28.5, 15.5, 6.8, 6.4, c));
  if (!k.back) {
    p.part(GOLD, () => {
      p.poly([[22.5, 14.5], [15.5, 17], [22.5, 19]], GOLD.d);
      p.masked(() => p.line(16, 17, 22.5, 17, GOLD.o));
    });
    p.part(null, () => p.oval(22.6, 14.2, 1.6, 1.2, WHITEC));
    eyeAt(k, 27, 14.5, 'angry', 0.8);
  }
};

/** Weevildoer: hunched under its wing cases like a cloak, long snout down, claws rubbing together */
const schemer: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const sh = k.c2;
  shadow(k, 18);
  // the cloak: wing cases flared, red beneath
  shape(k, sh, [[32, 18], [44, 20], [51, 30], [55, 46], [52, 55], [46, 51], [42, 57], [37, 52], [32, 58], [27, 52], [22, 57], [18, 51], [12, 55], [9, 46], [13, 30], [20, 20]], () => {
    if (!k.back) p.poly([[32, 24], [41, 27], [45, 44], [42, 52], [32, 54], [22, 52], [19, 44], [23, 27]], k.c3.d);
    else {
      p.line(32, 19, 32, 57, sh.o);
      for (const s of [-1, 1]) p.curve(32 + s * 6, 22, 32 + s * 14, 36, 32 + s * 12, 52, 0.6, 0.6, sh.d);
    }
  }, 'full', 2);
  for (const s of [-1, 1]) p.part(null, () => {
    p.line(32 + s * 5, 48, 32 + s * 9, 53, c.o);
    p.line(32 + s * 9, 53, 32 + s * 8, 58.5, c.o);
    p.line(32 + s * 8, 58.5, 32 + s * 11, 58.5, c.o);
  });
  p.part(c, () => {
    p.ball(32, 40, 7.6, 10.5, c);
    if (!k.back) p.masked(() => {
      p.oval(32, 42, 4.4, 8, k.c1.l);
      for (let i = 0; i < 4; i++) p.line(27, 37 + i * 3.4, 37, 37 + i * 3.4, c.d);
    });
  });
  if (!k.back) {
    // claws together: it has a plan
    for (const s of [-1, 1]) {
      p.part(null, () => {
        p.line(32 + s * 7, 33, 32 + s * 9.5, 38.5, c.o);
        p.line(32 + s * 9.5, 38.5, 32 + s * 2, 40.5, c.o);
      });
      p.part(c, () => p.ball(32 + s * 1.6, 40.5, 2.2, 2, c));
    }
  }
  p.part(c, () => p.ball(32, 22.5, 7.6, 6.8, c));
  if (!k.back) {
    // the snout, and the feelers that branch off it
    bend(k, c, 32, 25, 30, 34, 23.5, 37, 2.6, 1.5);
    for (const [x, y, s] of [[29.5, 31, -1], [31.5, 30, 1]] as [number, number, number][]) p.part(null, () => {
      p.line(x, y, x + s * 7, y - 3, c.o);
      p.curve(x + s * 7, y - 3, x + s * 11, y - 5, x + s * 10, y - 9, 0.6, 0.6, c.o);
    });
    eyeAt(k, 28, 21, 'angry', 0.8, true);
    eyeAt(k, 36, 21, 'angry', 0.8, false);
  }
};

/** Redtapeworm: wound up like a spring, turn on turn, with its head riding on top */
const ribbon: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  shadow(k, 19);
  const arc = (r: typeof c, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, r0: number, r1: number, bands = true): void => {
    p.part(r, () => {
      p.curve(x0, y0, cx, cy, x1, y1, r0, r1, r.m);
      p.bevel(r);
      if (bands && !k.small) p.masked(() => {
        for (let t = 0.1; t < 1; t += 0.2) {
          const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
          const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
          p.oval(x, y, 0.8, r0 + 1, r === c ? k.c3.m : k.c3.d);
        }
      });
    });
  };
  // the tail end lies along the ground
  arc(c, 18, 54, 8, 60, 3, 52, 3.2, 1, false);
  const turns = 4;
  for (let i = 0; i < turns; i++) {
    const y = 53 - i * 8.6;
    const r = 16 - i * 2.6;
    const r2 = 16 - (i + 1) * 2.6;
    const w = 4.2 - i * 0.3;
    // the front of the turn, left to right, then the back of it climbing to the next
    arc(c, 32 - r, y, 32, y + 7, 32 + r, y - 2.5, w, w);
    if (i < turns - 1) arc(far, 32 + r, y - 2.5, 32, y - 11, 32 - r2, y - 8.6, w - 0.4, w - 0.4);
  }
  // the neck leaves the last turn and the head looks down at you
  arc(c, 39.5, 24.5, 41, 17, 33, 16, 3.2, 3.2);
  head(k, 30, 12, 8.2, 7.2);
  if (!k.back && !k.small) p.part(null, () => {
    p.line(30, 18, 30, 21, hex('#901838'));
    p.line(30, 21, 28.5, 22.5, hex('#901838'));
    p.line(30, 21, 31.5, 22.5, hex('#901838'));
  });
};

/** Scapegoat: broke its tether and is done taking the blame. Braced, head low, looking back at you */
const fallguy: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const hoof = k.c3;
  const horn = ramp('#b8a888');
  shadow(k, 22);
  const leg = (x0: number, y0: number, x1: number, r: typeof c): void => {
    arm(k, r, x0, y0, x1, 54.5, 2.7, 2.1);
    p.part(hoof, () => p.poly([[x1 - 2.6, 54.5], [x1 + 2.2, 54.5], [x1 + 2.6, 58.5], [x1 - 3.2, 58.5]], hoof.m));
  };
  leg(27, 44, 22, far);
  leg(46, 44, 51, far);
  // a stub of a tail, up
  shape(k, c, [[50, 33], [56, 27], [55.5, 33.5], [52, 36]]);
  p.part(c, () => {
    p.limb(26, 38.5, 46, 37.5, 8.4, 7.6, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      p.oval(40, 33, 7, 4, k.c2.m);
      p.oval(28, 44, 5, 3, k.c2.m);
      // ribs: it has not been looked after
      if (!k.small) for (const x of [33, 36.5, 40]) p.curve(x, 37, x + 1.5, 41, x, 45, 0.6, 0.6, c.d);
    });
  });
  coat(k, 46.5, 40, 6.4, 7.4, c, 'outer', false);
  leg(24, 45, 17.5, c);
  leg(47, 45, 46, c);
  // a bandage on the near foreleg
  if (!k.small) p.part(null, () => {
    p.line(18.5, 49, 22, 51, WHITEC);
    p.line(18, 50.5, 21.5, 52.5, hex('#d8d8e0'));
  });
  // the neck dips, the head turns back
  arm(k, c, 25, 36, 17.5, 36.5, 5.6, 4.8, 'outer');
  // what is left of the tether
  p.part(ramp('#a08050'), () => {
    p.limb(21.5, 31, 22.5, 42, 1.1, 1.1, hex('#c0a068'));
    p.curve(22.5, 42, 27, 52, 33, 49, 0.9, 0.7, hex('#c0a068'));
  });
  for (const [dx, dk] of [[0, true], [3, false]] as [number, boolean][])
    bend(k, dk ? darker(horn) : horn, 12.5 + dx, 29.5, 20 + dx, 19, 29 + dx, 23, 2.3, 0.8);
  headSide(k, 13.5, 36.5, 8);
  if (!k.back) shape(k, pale(k.c2), [[8, 44], [12.5, 44.5], [10.5, 51]]);
};

export const FINALS_F: Record<string, Plan> = { calamity, official, tatters, general, schemer, ribbon, fallguy };
