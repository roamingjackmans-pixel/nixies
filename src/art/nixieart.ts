// Draws a Nixie from its recipe (types.ts ArtRecipe). Every form has its own recipe, so an evolution is a new
// creature, not a bigger one: a baby is usually a round little plan (pup, chibi, blob...), and what it grows into
// uses a different plan with new anatomy (drake, brute, quad, raptor, naga, fae...). The shared pieces (heads, ears,
// tails, wings, patterns) are in nixieparts.ts.
import type { ArtRecipe } from '../game/types';
import { BLACK, WHITEC, hex, mix, ramp, shift, type Col, type Ramp, type Raster } from './raster';
import { PINK, Pen, backBehind, backOver, belly, coat, ears, extras, face, head, headSide, pattern, paw, ribbon, ruff, shadow, tail, top, tuft, type K } from './nixieparts';

export interface NixieRender {
  back?: boolean;
  /** 1 = full 64 px sprite; 0.5 = menu icon */
  scale?: number;
  glitter?: boolean;
  /** 1 = the "breathe in" frame */
  frame?: number;
}

type Plan = (k: K) => void;

function darker(r: Ramp): Ramp {
  return { ...r, m: r.d, l: r.d, h: r.m };
}
function pale(r: Ramp): Ramp {
  return { ...r, m: r.l };
}

// ------------------------------------------------------------------ babies and small things

/** four stubby legs seen from the front, with a big head: kittens, pups, cubs, fawns */
const pup: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const D = [
    { hy: 33, hrx: 14.5, hry: 13, by: 49.5, brx: 8.5, bry: 6.5, leg: 2.9, legTop: 50, wide: 4.4 },
    { hy: 28.5, hrx: 13, hry: 12, by: 45.5, brx: 10.5, bry: 8.5, leg: 3.2, legTop: 47, wide: 5.4 },
    { hy: 22, hrx: 12, hry: 11, by: 40.5, brx: 12.5, bry: 11.5, leg: 3.8, legTop: 43, wide: 6.8 },
  ][k.age - 1]!;
  shadow(k, D.brx + 6);
  const tx = 32 + D.brx * 0.7;
  const ty = D.by - 1;
  if (!k.back) {
    backBehind(k, 32, D.by, D.brx, D.bry);
    tail(k, tx, ty);
    ribbon(k, tx, ty);
  }
  for (const s of [-1, 1]) p.part(c, () => p.limb(32 + s * (D.wide + 3.4), D.legTop, 32 + s * (D.wide + 3.9), 56, D.leg, D.leg, c.d));
  coat(k, 32, D.by, D.brx, D.bry);
  belly(k, 32, D.by + 1, D.brx * 0.6, D.bry * 0.7);
  backOver(k, 32, D.by, D.brx, D.bry);
  if (k.back) {
    backBehind(k, 32, D.by, D.brx, D.bry);
    tail(k, 32 + D.brx * 0.2, ty);
    ribbon(k, 32 + D.brx * 0.2, ty);
  }
  for (const s of [-1, 1]) {
    const lx = 32 + s * D.wide * 0.9;
    p.part(c, () => {
      p.limb(lx, D.legTop, lx, 55, D.leg, D.leg * 1.05, c.m);
      p.bevel(c);
    });
    paw(k, lx, 57, D.leg + 1, 2.3, k.m.has('socks') ? pale(k.c2) : c, k.age >= 3);
  }
  ruff(k, 32, D.hy + D.hry * 0.74, D.hrx * 0.64);
  head(k, 32, D.hy, D.hrx, D.hry);
  extras(k, 32, D.hy, D.hrx);
};

/** upright with a big head */
const chibi: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const D = [
    { hy: 36, hrx: 14, hry: 12.5, by: 50.5, brx: 8.5, bry: 7.5 },
    { hy: 29.5, hrx: 12.5, hry: 11.5, by: 46.5, brx: 9.5, bry: 10.5 },
    { hy: 21.5, hrx: 11, hry: 10, by: 41, brx: 10.5, bry: 13.5 },
  ][k.age - 1]!;
  shadow(k, D.brx + 5);
  const tx = 32 + D.brx * 0.6;
  const ty = D.by + D.bry * 0.35;
  if (!k.back) {
    backBehind(k, 32, D.by - 1, D.brx, D.bry);
    tail(k, tx, ty);
    ribbon(k, tx, ty);
  }
  if (k.age >= 2) for (const s of [-1, 1]) p.part(c, () => {
    p.limb(32 + s * D.brx * 0.5, D.by + D.bry * 0.5, 32 + s * (D.brx * 0.55 + 1), 55.5, 3.8, 3.4, c.m);
    p.bevel(c);
  });
  for (const s of [-1, 1]) paw(k, 32 + s * (D.brx * 0.55 + 1.2), 57.2, k.age === 1 ? 3.8 : 4.6, k.age === 1 ? 2.5 : 2.8, k.m.has('socks') ? pale(k.c2) : c, k.age === 3);
  coat(k, 32, D.by, D.brx, D.bry);
  belly(k, 32, D.by + D.bry * 0.12, D.brx * 0.62, D.bry * 0.72);
  if (k.back) {
    backBehind(k, 32, D.by - 1, D.brx, D.bry);
    backOver(k, 32, D.by, D.brx, D.bry);
    tail(k, 32 + D.brx * 0.2, ty);
  } else backOver(k, 32, D.by, D.brx, D.bry);
  for (const s of [-1, 1]) {
    if (k.age === 1) p.part(c, () => p.ball(32 + s * (D.brx + 0.6), D.by - 1.5, 3, 3.4, c));
    else {
      const sx = 32 + s * (D.brx - 0.5);
      const sy = D.by - D.bry * 0.55;
      const hx2 = 32 + s * (D.brx + (k.age === 3 ? 5 : 3.5));
      const hy2 = D.by + (k.age === 3 ? 3 : 2);
      p.part(c, () => {
        p.limb(sx, sy, hx2, hy2, k.age === 3 ? 3.4 : 3, k.age === 3 ? 3.2 : 3, c.m);
        p.bevel(c);
      });
      paw(k, hx2, hy2 + 1.5, 3.4, 3, k.m.has('socks') ? pale(k.c2) : c, k.a.arms === 'claw');
    }
  }
  ruff(k, 32, D.hy + D.hry * 0.74, D.hrx * 0.64);
  head(k, 32, D.hy, D.hrx, D.hry);
  extras(k, 32, D.hy, D.hrx);
};

/** the face and head-top drawn straight onto a body (for round things without a separate head) */
function headless(k: K, x: number, y: number, rx: number, ry: number): void {
  const p = k.p;
  ears(k, x, y, rx, ry);
  const snout = k.a.snout ?? 'none';
  let my: number | undefined;
  if (!k.back) {
    if (snout === 'beak') {
      const by = y + 3.2;
      p.part(k.c3, () => {
        p.poly([[x - 2.8, by - 2], [x + 2.8, by - 2], [x, by + 2.8]], k.c3.m);
        p.masked(() => p.poly([[x, by - 2], [x + 2.8, by - 2], [x, by + 2.8]], k.c3.d));
      });
      my = -99;
    } else if (snout === 'bill') {
      p.part(k.c3, () => {
        p.ball(x, y + 4, 5, 2.4, k.c3);
        p.masked(() => p.line(x - 4, y + 4.6, x + 4, y + 4.6, k.c3.o));
      });
      my = -99;
    } else if (snout === 'button') {
      p.part(null, () => {
        p.oval(x, y + 4.5, rx * 0.36, ry * 0.26, k.c2.l, true);
        p.oval(x, y + 3.2, 1.5, 1, BLACK);
      }, 'outer');
      my = y + 6;
    }
  }
  if (k.m.has('mask') && !k.back) p.part(null, () => p.oval(x, y, rx * 0.86, ry * 0.26, k.c2.d, true), 'outer');
  if (k.m.has('cheeks') && !k.back) p.part(null, () => {
    p.oval(x - rx * 0.6, y + 3, 2.6, 2.2, k.c3.m, true);
    p.oval(x + rx * 0.6, y + 3, 2.6, 2.2, k.c3.m, true);
  }, 'outer');
  face(k, x, y, rx * 0.42, k.age === 1 ? 1 : 0.95, my);
  top(k, x, y - ry);
}

/** a round little bird; with age it gets a head of its own and proper wings */
const bird: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const D = [
    { by: 46.5, brx: 13, bry: 12, hy: 0, hr: 0 },
    { by: 46.5, brx: 11, bry: 10.5, hy: 31, hr: 10 },
    { by: 43, brx: 12, bry: 12.5, hy: 25, hr: 9.5 },
  ][k.age - 1]!;
  shadow(k, D.brx + 4);
  if (!k.back) tail(k, 32 + D.brx * 0.5, D.by + 3);
  backBehind(k, 32, D.by, D.brx, D.bry);
  for (const s of [-1, 1]) p.part(k.c3, () => {
    p.limb(32 + s * 4.5, D.by + D.bry - 2, 32 + s * 4.5, 57, 1, 1, k.c3.m);
    p.line(32 + s * 4.5 - 2.5, 58, 32 + s * 4.5 + 2.5, 58, k.c3.m);
  });
  coat(k, 32, D.by, D.brx, D.bry);
  belly(k, 32, D.by + 2, D.brx * 0.62, D.bry * 0.66);
  if (!k.back && !k.small && k.age >= 2) p.part(null, () => {
    for (const [dx, dy] of [[-3, 0], [3, 0], [0, 3], [-5, 4], [5, 4]] as [number, number][]) {
      p.over(32 + dx - 1, D.by + dy, k.c2.d);
      p.over(32 + dx, D.by + dy + 1, k.c2.d);
      p.over(32 + dx + 1, D.by + dy, k.c2.d);
    }
  });
  if (k.back) tail(k, 32 + D.brx * 0.1, D.by + 3);
  for (const s of [-1, 1]) p.part(c, () => {
    const wx = 32 + s * (D.brx - 0.5);
    p.ball(wx, D.by + 1.5, 3.6 + k.age, 5.5 + k.age * 1.5, k.c2);
    p.masked(() => {
      p.line(wx - s * 1, D.by + 2, wx + s * 2, D.by + 7 + k.age, k.c2.d);
      p.line(wx + s * 1, D.by, wx + s * 3, D.by + 5 + k.age, k.c2.d);
    });
  });
  if (D.hr) {
    if (!k.a.snout) k.a.snout = 'beak';
    head(k, 32, D.hy, D.hr, D.hr * 0.95);
    extras(k, 32, D.hy, D.hr);
  } else {
    if (!k.a.snout) k.a.snout = 'beak';
    headless(k, 32, D.by - 2.5, D.brx, D.bry);
    extras(k, 32, D.by - 3, D.brx);
  }
};

/** one round lump with a face */
const blob: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const D = [
    { rx: 13, ry: 11 },
    { rx: 16, ry: 14 },
    { rx: 20, ry: 18 },
  ][k.age - 1]!;
  const by = 58.5 - D.ry * 0.92;
  shadow(k, D.rx + 3);
  if (!k.back) {
    backBehind(k, 32, by, D.rx, D.ry);
    tail(k, 32 + D.rx * 0.7, by + D.ry * 0.3);
  }
  ears(k, 32, by, D.rx, D.ry);
  p.part(c, () => {
    p.ball(32, by, D.rx, D.ry, c);
    p.poly([[0, 59.2], [64, 59.2], [64, 64], [0, 64]], 0);
    pattern(k, 32, by, D.rx, D.ry);
    if (k.m.has('gloss')) p.masked(() => {
      p.oval(32 - D.rx * 0.45, by - D.ry * 0.5, D.rx * 0.22, D.ry * 0.14, WHITEC);
      p.dot(32 - D.rx * 0.15, by - D.ry * 0.68, WHITEC);
    });
  });
  belly(k, 32, by + D.ry * 0.3, D.rx * 0.6, D.ry * 0.5);
  if (k.back) {
    backBehind(k, 32, by, D.rx, D.ry);
    tail(k, 32 + D.rx * 0.3, by + D.ry * 0.3);
  }
  backOver(k, 32, by, D.rx, D.ry);
  if (k.m.has('feet')) for (const s of [-1, 1]) paw(k, 32 + s * D.rx * 0.5, 57.4, 3.8, 2.4, k.c2);
  if (k.m.has('arms')) for (const s of [-1, 1]) p.part(c, () => p.ball(32 + s * (D.rx + 0.5), by + 2, 3, 3.4, c));
  const save = k.a.ears;
  k.a.ears = 'none';
  headless(k, 32, by - (k.age === 1 ? 0 : 1), D.rx, D.ry);
  k.a.ears = save;
  extras(k, 32, by, D.rx);
};

/** a caterpillar, side-on */
const grub: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = [0.9, 1.1, 1.3][k.age - 1]!;
  shadow(k, 17 * g);
  const n = 4;
  for (let i = n - 1; i >= 0; i--) {
    const x = 30 + i * 6.2 * g;
    const y = 52 - Math.sin(i * 1.3) * 2 * g - (i === n - 1 ? 2 : 0);
    p.part(c, () => {
      p.ball(x, y, 5.6 * g, 5.8 * g, i % 2 === 0 && k.m.has('bands') ? k.c2 : c);
      if (i % 2 === 0 && !k.small) p.masked(() => p.oval(x, y - 2 * g, 1.4, 1.1, k.c3.m));
    });
    for (const dx of [-2, 2]) p.part(null, () => p.oval(x + dx, 58, 1.3, 1.2, c.o));
  }
  if (k.a.tail === 'spike' || k.a.tail === 'sting') p.part(k.c3, () => p.poly([[30 + 3 * 6.2 * g + 3, 47], [30 + 3 * 6.2 * g + 6, 39], [30 + 3 * 6.2 * g + 7, 48]], k.c3.m));
  const hx = 21;
  const hy = 47 - (k.age - 1);
  head(k, hx, hy, 9.5 * g, 9 * g);
  extras(k, hx, hy, 9 * g);
};

/** low and wide with the head set into the body: frogs, axolotls, lizards */
const squat: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = [0.88, 1.08, 1.28][k.age - 1]!;
  const by = 51 - (k.age - 1) * 1.5;
  const hy = by - 7.5 * g;
  shadow(k, 16 * g);
  if (!k.back) {
    backBehind(k, 33, by - 2, 12 * g, 7 * g);
    tail(k, 32 + 11 * g, by + 1);
  }
  for (const s of [-1, 1]) coat(k, 32 + s * 13 * g, 54.5, 5.2 * g, 4.8 * g, c, 'full', false);
  coat(k, 32, by, 14 * g, 7.5 * g);
  belly(k, 32, by + 1.5, 9 * g, 5 * g);
  if (k.back) {
    backBehind(k, 32, by - 2, 12 * g, 7 * g);
    tail(k, 32 + 6 * g, by + 1);
  }
  backOver(k, 32, by, 13 * g, 7 * g);
  for (const s of [-1, 1]) paw(k, 32 + s * 7.5 * g, 57.3, 3.9, 2.3, k.m.has('socks') ? k.c2 : c);
  const frog = k.a.ears === 'bulge';
  ears(k, 32, hy, 12.5 * g, 9 * g);
  p.part(c, () => {
    p.ball(32, hy, 13 * g, 9.5 * g, c);
    pattern(k, 32, hy, 13 * g, 9.5 * g, true);
  }, 'outer');
  if (frog) {
    face(k, 32, hy - 9.5 * g * 0.8 + 0.5, 13 * g * 0.55, 0.85, -99);
    if (!k.back && !k.small) p.part(null, () => {
      p.line(32 - 6 * g, hy + 4, 32 + 6 * g, hy + 4, BLACK);
      p.dot(32 - 6 * g - 1, hy + 3, BLACK);
      p.dot(32 + 6 * g + 1, hy + 3, BLACK);
      p.oval(32 - 9 * g, hy + 2, 1.8, 1, PINK, true);
      p.oval(32 + 9 * g, hy + 2, 1.8, 1, PINK, true);
    });
    top(k, 32, hy - 9.5 * g - 3);
  } else {
    const save = k.a.ears;
    k.a.ears = 'none';
    headless(k, 32, hy + 0.5, 13 * g, 9.5 * g);
    k.a.ears = save;
  }
  extras(k, 32, hy, 13 * g);
};

/** a stalk and a bloom */
const plant: Plan = (k) => {
  const p = k.p;
  const g = [0.88, 1.08, 1.25][k.age - 1]!;
  const hy = 40 - (k.age - 1) * 6;
  const hr = [10, 10.5, 11][k.age - 1]!;
  shadow(k, 11 * g);
  p.part(k.c3, () => {
    p.limb(32, 57, 32, hy + 6, 2.4, 2.2, k.c3.m);
    p.bevel(k.c3);
  });
  for (const s of [-1, 1]) p.part(k.c3, () => {
    const ly = 52 - (k.age - 1) * 3;
    p.poly([[32 + s * 1, ly + 2], [32 + s * 12 * g, ly - 6 * g], [32 + s * 14 * g, ly + 1], [32 + s * 6 * g, ly + 4.5]], k.c3.m);
    p.bevel(k.c3);
    p.masked(() => p.line(32 + s * 2, ly + 2, 32 + s * 12 * g, ly - 4 * g, k.c3.d));
    if (k.age >= 2) {
      p.poly([[32 + s * 1, ly - 6], [32 + s * 9 * g, ly - 13 * g], [32 + s * 11 * g, ly - 7], [32 + s * 5 * g, ly - 4]], k.c3.m);
      p.bevel(k.c3);
    }
  });
  if (k.m.has('petals')) {
    const n = 7 + k.age;
    p.part(k.c2, () => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        p.ball(32 + Math.cos(a) * (hr + 3), hy + Math.sin(a) * (hr + 3), 5 * g, 5 * g, k.c2);
      }
    });
  }
  backBehind(k, 32, hy, hr, hr);
  head(k, 32, hy, hr, hr);
  extras(k, 32, hy, hr);
};

/** floats: ghosts, jellies, wisps */
const float: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = [0.88, 1.08, 1.25][k.age - 1]!;
  const by = 36 - (k.age - 1) * 2;
  shadow(k, 9 * g);
  backBehind(k, 32, by, 11 * g, 11 * g);
  const tent = k.m.has('tentacles');
  const n = tent ? 5 : 3;
  for (let i = 0; i < n; i++) {
    const x = 32 + (i - (n - 1) / 2) * (tent ? 4.8 : 6.8) * g;
    p.part(tent ? k.c2 : c, () => {
      if (tent) {
        p.curve(x, by + 7 * g, x + (i % 2 ? 4 : -4), by + 15 * g, x + (i % 2 ? -2 : 2), by + (20 + (i % 2) * 3) * g, 2.4, 1, k.c2.m);
        p.bevel(k.c2);
      } else p.ball(x, by + 10.5 * g, 4.2 * g, 4.8 * g, c);
    });
  }
  p.part(c, () => {
    p.ball(32, by, 12.5 * g, 12.5 * g, c);
    pattern(k, 32, by - 3, 11 * g, 9 * g);
    if (k.m.has('gloss')) p.masked(() => p.oval(32 - 6 * g, by - 7 * g, 3 * g, 1.8 * g, WHITEC));
  });
  belly(k, 32, by + 5 * g, 7 * g, 5 * g);
  if (k.m.has('arms')) for (const s of [-1, 1]) p.part(c, () => p.ball(32 + s * 13 * g, by + 4 * g, 3.2, 3.6, c));
  backOver(k, 32, by, 12 * g, 12 * g);
  headless(k, 32, by + 1, 12.5 * g, 12.5 * g);
  extras(k, 32, by, 12.5 * g);
};

/** a single eye for side-on swimmers */
function faceOne(k: K, x: number, y: number, kind: string, sz: number): void {
  const saveMouth = k.a.mouth;
  const saveEyes = k.a.eyes;
  const saveM = k.m;
  const age = k.age;
  k.a.mouth = 'none';
  k.a.eyes = kind;
  k.m = new Set();
  k.age = 2;
  face(k, x, y, 0, sz, -99);
  k.age = age;
  k.a.mouth = saveMouth;
  k.a.eyes = saveEyes;
  k.m = saveM;
}

/** side-on swimmer, facing left; grown ones are sharks */
const fish: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const adult = k.age === 3;
  const g = [0.88, 1.08, 1.2][k.age - 1]!;
  const by = 44 - (k.age - 1) * 3;
  const rx = adult ? 21 : 14 * g;
  const ry = adult ? 10.5 : 10.5 * g;
  shadow(k, rx * 0.85);
  p.part(k.c2, () => {
    if (adult) p.poly([[32 + rx - 4, by], [32 + rx + 8, by - 13], [32 + rx + 4, by], [32 + rx + 7, by + 9]], k.c2.m);
    else p.poly([[32 + 10 * g, by], [32 + 20 * g, by - 9 * g], [32 + 17 * g, by], [32 + 20 * g, by + 9 * g]], k.c2.m);
    p.bevel(k.c2);
  });
  p.part(k.c2, () => {
    if (adult) p.poly([[28, by - 8], [38, by - 22], [42, by - 7]], k.c2.m);
    else p.poly([[32 - 4 * g, by - 8 * g], [32 + 3 * g, by - 16 * g], [32 + 8 * g, by - 7 * g]], k.c2.m);
    p.bevel(k.c2);
  });
  backBehind(k, 32, by, rx * 0.9, ry);
  p.part(c, () => {
    p.ball(32, by, rx, ry, c);
    if (adult) p.limb(32 + rx - 6, by, 32 + rx + 3, by, 5, 2.6, c.m);
    pattern(k, 34, by - 2, rx * 0.8, ry * 0.7);
    if (k.m.has('belly') || adult) p.masked(() => p.oval(32 - 2, by + ry * 0.75, rx * 0.9, ry * 0.5, k.c2.l));
    if (adult && !k.small) p.masked(() => {
      for (let i = 0; i < 3; i++) p.line(32 - 2 + i * 3, by - 3, 32 - 3 + i * 3, by + 3, c.d);
    });
  });
  p.part(k.c2, () => {
    p.poly([[32 + 1 * g, by + 3 * g], [32 + 9 * g, by + 10 * g], [32 + 1 * g, by + 9 * g]], k.c2.m);
    p.bevel(k.c2);
  });
  if (!k.back) {
    const ex = 32 - rx * 0.5;
    faceOne(k, ex, by - ry * 0.22, k.a.eyes ?? (adult ? 'fierce' : 'big'), k.age === 1 ? 1.15 : 1);
    if (!k.small) p.part(null, () => {
      if (!adult) p.oval(ex + 2.5, by + ry * 0.3, 1.8, 1, PINK, true);
      const mx = 32 - rx * 0.92;
      if (k.a.mouth === 'teeth' || k.a.mouth === 'fang' || adult) {
        p.line(mx, by + ry * 0.3, mx + rx * 0.45, by + ry * 0.42, BLACK);
        for (let x = mx + 1; x < mx + rx * 0.42; x += 2) {
          p.dot(x, by + ry * 0.3 + (x - mx) * 0.12 + 1, WHITEC);
          p.dot(x + 1, by + ry * 0.3 + (x - mx) * 0.12 - 1, WHITEC);
        }
      } else p.line(mx + 0.5, by + ry * 0.3, mx + 3.5 * g, by + ry * 0.38, BLACK);
    });
  }
  top(k, 32 - rx * 0.3, by - ry);
  extras(k, 32, by, rx);
};

/** a coil with a raised head */
const serpent: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = [0.85, 1.05, 1.2][k.age - 1]!;
  const hy = 39 - (k.age - 1) * 7;
  const hr = [10, 9.5, 9.5][k.age - 1]!;
  shadow(k, 15 * g);
  if (!k.back) tail(k, 32 + 10 * g, 54);
  coat(k, 32, 54.5, 15 * g, 4.8);
  if (k.age >= 2) coat(k, 32.5, 50.5, 11.5 * g, 4.4);
  backBehind(k, 31, hy + 8, 6, 8);
  if (k.m.has('hood')) p.part(c, () => {
    p.ball(31, hy + 6, 10.5 * g, 9 * g, k.c2);
    p.masked(() => {
      p.oval(31 - 6 * g, hy + 6, 1.6, 2.4, k.c3.m);
      p.oval(31 + 6 * g, hy + 6, 1.6, 2.4, k.c3.m);
    });
  });
  p.part(c, () => {
    p.curve(35, 52 - (k.age - 1) * 3, 37, hy + 12, 31, hy + 4, 5.6 * g, 4.8 * g, c.m);
    p.bevel(c, 2);
    pattern(k, 34, hy + 12, 6, 9);
    if ((k.m.has('belly') || k.m.has('plates')) && !k.back) p.masked(() => {
      p.curve(34, 52 - (k.age - 1) * 3, 35, hy + 12, 30, hy + 6, 2.4 * g, 2.2 * g, k.c2.l);
      for (let i = 0; i < 4; i++) p.line(30, hy + 9 + i * 3, 38, hy + 9.5 + i * 3, k.c2.d);
    });
  });
  head(k, 30.5, hy, hr, hr * 0.9);
  extras(k, 30.5, hy, hr);
};

/** a slug body with eye stalks and a shell */
const snail: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = [0.88, 1.08, 1.28][k.age - 1]!;
  shadow(k, 16 * g);
  const sx = 37;
  const sy = 44 - (k.age - 1) * 2.5;
  p.part(c, () => {
    p.curve(32 - 15 * g, 55, 32, 60, 32 + 16 * g, 56.5, 4.2, 2.6, c.m);
    p.bevel(c);
  });
  p.part(k.c2, () => {
    p.ball(sx, sy, 11.5 * g, 11 * g, k.c2);
    p.masked(() => {
      p.oval(sx + 0.5, sy + 0.5, 7.4 * g, 7 * g, k.c2.d);
      p.oval(sx, sy, 6.2 * g, 5.8 * g, k.c2.m);
      p.oval(sx + 0.5, sy + 0.5, 3.2 * g, 3 * g, k.c2.d);
      p.oval(sx, sy, 2.1 * g, 1.9 * g, k.c2.l);
      if (k.age >= 2) for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        p.dot(sx + Math.cos(a) * 9.4 * g, sy + Math.sin(a) * 9 * g, k.c3.m);
      }
    });
  });
  backBehind(k, sx, sy, 9 * g, 9 * g);
  const hx = 32 - 11 * g;
  const hy = 46.5 - (k.age - 1) * 1.5;
  for (const s of [-1, 1]) p.part(c, () => {
    p.line(hx + s * 3, hy - 5, hx + s * 4.5, hy - 12 * g, c.o);
    p.oval(hx + s * 4.5, hy - 12.5 * g, 2, 2, c.m);
  });
  p.part(c, () => {
    p.limb(hx + 2, 54, hx, hy, 5, 7 * g, c.m);
    p.bevel(c);
  }, 'outer');
  face(k, hx, hy, 3.6, 0.82);
  top(k, sx, sy - 11 * g);
  extras(k, hx, hy, 7);
};

/** wide and low with claws: crabs, scorpions, shrimp */
const crab: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = [0.82, 1.02, 1.25][k.age - 1]!;
  const by = 50 - (k.age - 1);
  shadow(k, 17 * g);
  if (!k.back) tail(k, 32 + 5 * g, by - 3);
  for (const s of [-1, 1]) p.part(null, () => {
    for (let i = 0; i < 3; i++) {
      p.line(32 + s * 8 * g, by + 2 + i, 32 + s * (14 + i * 2) * g, by + 1 + i * 2, c.o);
      p.line(32 + s * (14 + i * 2) * g, by + 1 + i * 2, 32 + s * (15 + i * 2.5) * g, 58, c.o);
      p.line(32 + s * 8 * g, by + 3 + i, 32 + s * (14 + i * 2) * g, by + 2 + i * 2, c.d);
    }
  });
  for (const s of [-1, 1]) {
    const big = (s === 1 ? 1.3 : 1) * (k.age === 3 ? 1.15 : 1);
    p.part(c, () => {
      p.limb(32 + s * 10 * g, by - 2, 32 + s * 17 * g, by - 9 * g, 2.4, 2.4, c.m);
      p.bevel(c);
    });
    p.part(k.c2, () => {
      const cx = 32 + s * 18 * g;
      const cy = by - 12 * g;
      p.ball(cx, cy, 5.6 * g * big, 5.2 * g * big, k.c2);
      p.poly([[cx, cy], [cx - s * 1, cy - 9 * g * big], [cx + s * 3.5, cy - 8 * g * big]], 0);
      if (k.age === 3) p.masked(() => p.oval(cx + s * 2, cy + 2, 1.5, 1.5, k.c3.m));
    });
  }
  p.part(c, () => {
    p.ball(32, by, 13.5 * g, 8.5 * g, c);
    pattern(k, 32, by - 2, 12 * g, 6 * g);
    if (k.age >= 2 && !k.small) p.masked(() => p.curve(32 - 10 * g, by - 2, 32, by - 7 * g, 32 + 10 * g, by - 2, 0.6, 0.6, c.d));
  });
  backBehind(k, 32, by - 2, 11 * g, 7 * g);
  if (!k.back) {
    for (const s of [-1, 1]) p.part(c, () => {
      p.line(32 + s * 4.5 * g, by - 6 * g, 32 + s * 5 * g, by - 12 * g, c.o);
      p.ball(32 + s * 5 * g, by - 13 * g, 3.6, 3.6, { ...c, m: WHITEC, l: WHITEC, d: hex('#c8d0e0'), dd: hex('#c8d0e0'), h: WHITEC });
      p.oval(32 + s * 5 * g, by - 12.6 * g, 1.7, 2, BLACK);
      p.dot(32 + s * 5 * g - 0.6, by - 13.4 * g, WHITEC);
      if (k.age === 3 || k.a.eyes === 'angry') p.line(32 + s * 2.5 * g, by - 16 * g, 32 + s * 7.5 * g, by - 14.5 * g, BLACK);
    });
    p.part(null, () => {
      const my = by + 1;
      const sad = (k.a.mouth ?? 'smile') === 'frown';
      p.dot(30.5, my + (sad ? 1 : 0), BLACK);
      p.dot(31.5, my + (sad ? 0 : 1), BLACK);
      p.dot(32.5, my + (sad ? 0 : 1), BLACK);
      p.dot(33.5, my + (sad ? 1 : 0), BLACK);
      if (k.age === 1) {
        p.oval(26, my, 1.8, 1, PINK, true);
        p.oval(38, my, 1.8, 1, PINK, true);
      }
    });
  }
  top(k, 32, by - 9 * g);
  extras(k, 32, by - 6, 13 * g);
};

/** a tall column: cacti, candles, pillars */
const column: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const D = [
    { w: 9, h: 23 },
    { w: 10, h: 31 },
    { w: 12, h: 40 },
  ][k.age - 1]!;
  const topY = 58 - D.h;
  shadow(k, D.w + 5);
  backBehind(k, 32, 58 - D.h / 2, D.w, D.h / 2);
  if (k.m.has('arms')) {
    for (const s of [-1, 1]) p.part(c, () => {
      const ay = topY + D.h * (s === 1 ? 0.5 : 0.62);
      p.limb(32 + s * D.w * 0.8, ay, 32 + s * (D.w + 6.5), ay, 3.4, 3.4, c.m);
      p.limb(32 + s * (D.w + 6.5), ay, 32 + s * (D.w + 6.5), ay - 8 - k.age * 2.5, 3.4, 3.2, c.m);
      if (k.age === 3) p.limb(32 + s * (D.w + 6.5), ay - 4, 32 + s * (D.w + 12), ay - 9, 2.4, 2.2, c.m);
      p.bevel(c);
    });
  }
  p.part(c, () => {
    p.limb(32, 58 - D.w, 32, topY + D.w, D.w, D.w, c.m);
    p.poly([[0, 59.2], [64, 59.2], [64, 64], [0, 64]], 0);
    p.bevel(c, 2);
    pattern(k, 32, 58 - D.h * 0.45, D.w, D.h * 0.4);
    if (k.m.has('ribs') && !k.back) p.masked(() => {
      for (const dx of [-D.w * 0.5, D.w * 0.5]) p.line(32 + dx, topY + 3, 32 + dx, 57, c.d);
      for (let y = topY + 4; y < 56; y += 5) {
        p.dot(32 - D.w + 1, y, WHITEC);
        p.dot(32 + D.w - 1, y + 2, WHITEC);
        p.dot(32, y + 3, WHITEC);
      }
    });
    if (k.m.has('drip') && !k.back) p.masked(() => {
      p.oval(32 - D.w * 0.5, topY + 3, 2.6, 4.4, c.l);
      p.oval(32 + D.w * 0.55, topY + 2, 2.2, 6.5, c.l);
      p.oval(32, topY + 1, D.w, 2.4, c.l);
    });
  });
  face(k, 32, topY + D.h * (k.age === 1 ? 0.42 : 0.3), Math.min(5.8, D.w * 0.52), k.age === 1 ? 1 : 0.95);
  top(k, 32, topY);
  extras(k, 32, topY + 8, D.w);
};

/** blocky and broad: golems and other heavy things */
const golem: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = [0.8, 1, 1.24][k.age - 1]!;
  const ty = 44 - (k.age - 1) * 2.5;
  const hy = ty - 15 * g;
  shadow(k, 15 * g);
  backBehind(k, 32, ty, 11 * g, 10 * g);
  const box = (x: number, y: number, w: number, h: number, r: Ramp, deco?: () => void): void => {
    p.part(r, () => {
      p.poly([[x - w + 2, y - h], [x + w - 2, y - h], [x + w, y - h + 2], [x + w, y + h - 2], [x + w - 2, y + h], [x - w + 2, y + h], [x - w, y + h - 2], [x - w, y - h + 2]], r.m);
      p.bevel(r, 2);
      if (deco) p.masked(deco);
    });
  };
  for (const s of [-1, 1]) box(32 + s * 6 * g, 55.5, 4.8 * g, 3.4, k.c2);
  for (const s of [-1, 1]) {
    p.part(c, () => {
      p.limb(32 + s * 12 * g, ty - 7 * g, 32 + s * 17 * g, ty + 5 * g, 4.2 * g, 4.6 * g, c.m);
      p.bevel(c, 2);
    });
    p.part(k.c2, () => {
      p.ball(32 + s * 17.5 * g, ty + 8 * g, 5.6 * g, 5.6 * g, k.c2);
      if (k.age >= 2) p.masked(() => p.line(32 + s * 15 * g, ty + 9 * g, 32 + s * 20 * g, ty + 9 * g, k.c2.o));
    });
    if (k.age === 3) p.part(k.c2, () => {
      p.poly([[32 + s * 9 * g, ty - 12 * g], [32 + s * 18 * g, ty - 10 * g], [32 + s * 16 * g, ty - 4 * g], [32 + s * 9 * g, ty - 6 * g]], k.c2.m);
      p.bevel(k.c2);
    });
  }
  box(32, ty, 12 * g, 10.5 * g, c, () => {
    if (k.m.has('cracks') && !k.back) {
      p.line(32 - 7 * g, ty - 6 * g, 32 - 3 * g, ty - 1 * g, c.o);
      p.line(32 - 3 * g, ty - 1 * g, 32 - 5 * g, ty + 4 * g, c.o);
      p.line(32 + 6 * g, ty + 2 * g, 32 + 9 * g, ty + 7 * g, c.o);
    }
    if (k.m.has('core') && !k.back) {
      p.oval(32, ty, 4 * g, 4 * g, k.c3.d);
      p.oval(32, ty, 3 * g, 3 * g, k.c3.m);
      p.oval(32 - 1, ty - 1, 1.2 * g, 1.2 * g, k.c3.h ?? k.c3.l);
    }
    if (k.m.has('moss')) {
      p.oval(32 - 8 * g, ty - 9 * g, 5, 2.4, hex('#58a048'));
      p.oval(32 + 9 * g, ty - 8 * g, 3.5, 2, hex('#58a048'));
    }
  });
  backOver(k, 32, ty, 11 * g, 10 * g);
  ears(k, 32, hy, 8.5 * g, 7 * g);
  box(32, hy, 9 * g, 7.2 * g, c, () => {
    if (k.m.has('moss')) p.oval(32 - 4 * g, hy - 7 * g, 5, 2, hex('#58a048'));
  });
  face(k, 32, hy + 0.5, 4.4 * g, 0.9);
  top(k, 32, hy - 7.2 * g);
  extras(k, 32, hy, 9 * g);
};

/** head, body and six legs, seen from the front */
const bug: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = [0.85, 1.02, 1.2][k.age - 1]!;
  const ay = 51 - (k.age - 1) * 1.5;
  const hy = ay - 12.5 * g;
  shadow(k, 12 * g);
  backBehind(k, 32, ay - 6 * g, 8 * g, 9 * g);
  const legs = k.m.has('eightlegs') ? 4 : 3;
  for (const s of [-1, 1]) p.part(null, () => {
    for (let i = 0; i < legs; i++) {
      const y0 = ay - 6 * g + i * 3.4 * g;
      p.line(32 + s * 6 * g, y0, 32 + s * (13 + i) * g, y0 - 2 * g, c.o);
      p.line(32 + s * (13 + i) * g, y0 - 2 * g, 32 + s * (15 + i * 1.2) * g, Math.min(58, y0 + 6 * g), c.o);
    }
  });
  p.part(c, () => {
    const r = k.m.has('twotone') ? k.c2 : c;
    p.ball(32, ay, 9.5 * g, 8 * g, r);
    p.masked(() => {
      if (k.m.has('stripes')) for (let i = -1; i <= 1; i++) p.oval(32, ay + i * 4 * g, 11 * g, 1.2, k.c2.d);
      if (k.m.has('ladybug')) {
        p.line(32, ay - 8 * g, 32, ay + 8 * g, BLACK);
        for (const [dx, dy] of [[-4, -3], [4, -3], [-5, 3], [5, 3]] as [number, number][]) p.oval(32 + dx * g, ay + dy * g, 1.5, 1.5, BLACK);
      }
    });
  });
  if (!k.back) tail(k, 32 + 6 * g, ay);
  backOver(k, 32, ay, 9.5 * g, 8 * g);
  const saveM = k.m;
  k.m = new Set([...k.m].filter((x) => x !== 'stripes'));
  head(k, 32, hy, 9.5 * g, 8.5 * g);
  k.m = saveM;
  extras(k, 32, hy, 9.5 * g);
};

// ------------------------------------------------------------------ grown forms

/** four legs, side-on, head to the left. Babies are simple; grown ones are proper beasts */
const quad: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const D = [
    { bx: 36, by: 48, brx: 11, bry: 8, hx: 23.5, hy: 39.5, hr: 11.5, leg: 2.9, top: 52 },
    { bx: 37.5, by: 43, brx: 13.5, bry: 9.5, hx: 21, hy: 31.5, hr: 10.5, leg: 3.3, top: 48 },
    { bx: 38, by: 38.5, brx: 16, bry: 11.5, hx: 17.5, hy: 23.5, hr: 10, leg: 4, top: 45 },
  ][k.age - 1]!;
  shadow(k, D.brx + 7);
  const tx = D.bx + D.brx * 0.8;
  const ty = D.by - 2;
  if (!k.back) {
    backBehind(k, D.bx, D.by - 1, D.brx * 0.85, D.bry);
    tail(k, tx, ty, k.age === 3 ? 1.1 : 1);
    ribbon(k, tx, ty);
  }
  const far = darker(c);
  for (const x of [D.bx - D.brx * 0.5 + 2, D.bx + D.brx * 0.62 + 1.5]) {
    p.part(c, () => p.limb(x, D.top - 1, x, 55.5, D.leg, D.leg * 0.9, far.m));
    paw(k, x - 0.8, 57.2, D.leg + 0.8, 2.2, far);
  }
  if (k.age >= 2) p.part(c, () => {
    p.limb(D.bx - D.brx * 0.62, D.by - D.bry * 0.25, D.hx + 4, D.hy + 4, D.bry * 0.78, D.hr * 0.62, c.m);
    p.bevel(c);
  }, 'outer');
  coat(k, D.bx, D.by, D.brx, D.bry, c);
  if (k.age === 3) {
    // deep chest and strong haunch
    coat(k, D.bx - D.brx * 0.6, D.by + 1, D.brx * 0.6, D.bry * 1.05, c, 'outer');
  }
  belly(k, D.bx - 1, D.by + D.bry * 0.55, D.brx * 0.72, D.bry * 0.42);
  backOver(k, D.bx, D.by, D.brx, D.bry);
  if (k.back) {
    backBehind(k, D.bx, D.by - 1, D.brx * 0.85, D.bry);
    tail(k, tx, ty);
  }
  const fx = D.bx - D.brx * 0.72;
  const hxx = D.bx + D.brx * 0.42;
  if (k.age === 3) coat(k, hxx + 1.5, D.by + 3.5, 6.8, 7.8, c, 'outer', false);
  for (const x of [fx, hxx]) {
    p.part(c, () => {
      p.limb(x, D.top - (k.age === 3 ? 3 : 0), x, 55.5, D.leg * (k.age === 3 ? 1.15 : 1), D.leg * 0.92, c.m);
      p.bevel(c);
    });
    paw(k, x - 1, 57.2, D.leg + 1.2, 2.4, k.m.has('socks') ? pale(k.c2) : c, k.age === 3 || k.a.arms === 'claw');
  }
  if (k.m.has('ruff') || k.m.has('chestfur')) {
    p.part(k.c2, () => {
      const nx = D.hx + 4;
      const ny = D.hy + D.hr * 0.75;
      p.poly([[nx - 5, ny - 2], [nx + 7, ny - 3], [nx + 6, ny + 5], [nx + 3, ny + 3], [nx + 1, ny + 8], [nx - 1.5, ny + 4], [nx - 4, ny + 6]], k.c2.l);
    });
  }
  headSide(k, D.hx, D.hy, D.hr);
  extras(k, D.hx, D.hy, D.hr);
};

/** upright and heavy: bears, apes, hippos, anything that punches */
const brute: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const teen = k.age < 3;
  const g = teen ? 0.82 : 1;
  const cy = teen ? 40 : 33;
  const hy = teen ? 27 : 18.5;
  shadow(k, 20 * g);
  if (!k.back) {
    backBehind(k, 32, cy + 2, 13 * g, 11 * g);
    tail(k, 32 + 10 * g, 49, 1.05);
  }
  for (const s of [-1, 1]) {
    coat(k, 32 + s * 8 * g, 50.5, 6.6 * g, 7.4 * g, c, 'full', false);
    paw(k, 32 + s * 9.5 * g, 57, 6.2 * g, 3, k.m.has('socks') ? pale(k.c2) : c, true);
  }
  coat(k, 32, cy + 10 * g, 13.5 * g, 12 * g, c);
  coat(k, 32, cy, 15.5 * g, 11 * g, c, 'outer');
  belly(k, 32, cy + 9 * g, 8.5 * g, 10 * g);
  if (k.m.has('chestfur') && !k.back) for (const dx of [-3, 0, 3]) tuft(k, 32 + dx, cy - 2, dx * 0.3, 5, pale(k.c2), 2.2);
  if (k.back) {
    backBehind(k, 32, cy + 2, 13 * g, 11 * g);
    backOver(k, 32, cy + 4, 13 * g, 13 * g);
    tail(k, 32 + 4, 49, 1.05);
  } else backOver(k, 32, cy + 4, 13 * g, 13 * g);
  for (const s of [-1, 1]) {
    const sx = 32 + s * 15.5 * g;
    coat(k, sx, cy - 2 * g, 6.2 * g, 6.2 * g, c, 'full', false);
    if (k.m.has('pads')) p.part(k.c2, () => {
      p.ball(sx + s * 1, cy - 5 * g, 6.6 * g, 4.4 * g, k.c2);
      p.poly([[sx - 8, cy - 3 * g], [sx + 8, cy - 3 * g], [sx + 8, cy + 6], [sx - 8, cy + 6]], 0);
    });
    p.part(c, () => {
      p.limb(sx + s * 1, cy + 2 * g, sx + s * 3.5 * g, cy + 12 * g, 5 * g, 5.4 * g, c.m);
      p.bevel(c, 2);
    });
    const arm = k.a.arms ?? 'fist';
    if (arm === 'pincer') {
      p.part(k.c2, () => {
        p.ball(sx + s * 4 * g, cy + 16 * g, 6.4 * g, 6 * g, k.c2);
        p.poly([[sx + s * 4 * g, cy + 16 * g], [sx + s * 1 * g, cy + 24 * g], [sx + s * 6 * g, cy + 24 * g]], 0);
      });
    } else paw(k, sx + s * 4 * g, cy + 15 * g, 5.8 * g, 5.4 * g, k.m.has('socks') ? pale(k.c2) : c, arm === 'claw');
  }
  ruff(k, 32, hy + 7.5 * g, 8 * g);
  head(k, 32, hy, teen ? 11 : 10, teen ? 10 : 9);
  extras(k, 32, hy, 10);
};

/** an upright dragon or dinosaur: long neck, snout, belly plates, thick tail, usually wings */
const drake: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const teen = k.age < 3;
  const g = teen ? 0.84 : 1;
  const by = teen ? 46 : 43;
  const hx = teen ? 29 : 27;
  const hy = teen ? 26 : 15.5;
  const hr = teen ? 9.5 : 8.5;
  if (!k.a.tail || k.a.tail === 'none') k.a.tail = 'thick';
  if (!k.a.snout) k.a.snout = 'long';
  if (!k.m.has('belly')) k.m.add('plates');
  shadow(k, 19 * g);
  if (!k.back) {
    backBehind(k, 32, by - 8 * g, 9 * g, 9 * g);
    tail(k, 32 + 9 * g, by + 5 * g, 1.15);
  }
  for (const s of [-1, 1]) {
    coat(k, 32 + s * 8 * g, 50, 6.2 * g, 7.6 * g, c, 'full', false);
    paw(k, 32 + s * 9.5 * g - 1.5, 57.2, 5.6 * g, 2.8, c, true);
  }
  coat(k, 32, by, 11.5 * g, 12.5 * g);
  coat(k, 32, by - 9 * g, 9.5 * g, 8.5 * g, c, 'outer');
  p.part(c, () => {
    p.curve(32, by - 13 * g, 33, hy + 10, hx + 2, hy + 4, 6 * g, 4.6 * g, c.m);
    p.bevel(c, 2);
  }, 'outer');
  if (!k.back) {
    belly(k, 32, by + 1, 7.4 * g, 10.5 * g);
    p.part(null, () => p.curve(32, by - 8 * g, 32.5, hy + 12, hx + 1.5, hy + 7, 2.6 * g, 2 * g, k.c2.l), 'outer');
  }
  if (k.back) {
    backBehind(k, 32, by - 8 * g, 9 * g, 9 * g);
    backOver(k, 32, by - 2, 11 * g, 12 * g);
    tail(k, 32 + 3, by + 5 * g, 1.15);
  } else backOver(k, 32, by - 2, 11 * g, 12 * g);
  for (const s of [-1, 1]) {
    p.part(c, () => {
      p.limb(32 + s * 9 * g, by - 9 * g, 32 + s * 14 * g, by - 2 * g, 3.2 * g, 2.8 * g, c.m);
      p.bevel(c);
    });
    paw(k, 32 + s * 14.5 * g, by - 0.5 * g, 3.2 * g, 2.8 * g, c, true);
  }
  headSide(k, hx, hy, hr);
  extras(k, hx, hy, hr);
};

/** a grown bird of prey: spread wings, talons, a proper beak */
const raptor: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  shadow(k, 18);
  const by = 39;
  p.part(k.c2, () => {
    for (let i = -2; i <= 2; i++) p.limb(32, by + 6, 32 + i * 4.5, 57 - Math.abs(i) * 1.5, 2.6, 2.8, i % 2 ? k.c3.m : k.c2.m);
    p.bevel(k.c2);
    p.bevel(k.c3);
  });
  for (const s of [-1, 1]) {
    p.part(k.c2, () => {
      const sx = 32 + s * 7;
      const sy = 29;
      p.poly([[sx, sy], [32 + s * 16, sy - 15], [32 + s * 30, sy - 13], [32 + s * 29, sy - 6], [32 + s * 30, sy - 1], [32 + s * 27, sy + 4], [32 + s * 27, sy + 9], [32 + s * 23, sy + 11], [32 + s * 21, sy + 16], [32 + s * 16, sy + 15], [32 + s * 12, sy + 18], [sx, sy + 12]], k.c2.m);
      p.bevel(k.c2);
      p.masked(() => {
        p.poly([[sx, sy], [32 + s * 16, sy - 13], [32 + s * 23, sy - 8], [32 + s * 18, sy + 3], [32 + s * 12, sy + 8], [sx, sy + 9]], c.m);
        p.poly([[sx, sy + 1], [32 + s * 14, sy - 8], [32 + s * 17, sy - 3], [32 + s * 11, sy + 5]], c.l);
        for (let i = 0; i < 5; i++) p.line(32 + s * (18 + i * 2.6), sy - 6 + i, 32 + s * (15 + i * 2.6), sy + 14 - i * 2.2, k.c2.d);
        for (let i = 0; i < 3; i++) p.line(32 + s * (11 + i * 3), sy - 5 + i * 2, 32 + s * (9 + i * 3), sy + 7 + i, c.d);
      });
    });
  }
  for (const s of [-1, 1]) {
    coat(k, 32 + s * 5.5, 48, 4.6, 5.4, c, 'full', false);
    p.part(k.c3, () => {
      p.limb(32 + s * 5.5, 52, 32 + s * 5.5, 56, 1.4, 1.4, k.c3.m);
      for (const d of [-3, 0, 3]) p.limb(32 + s * 5.5, 56.5, 32 + s * 5.5 + d, 58.4, 1.1, 0.8, k.c3.m);
    });
  }
  coat(k, 32, by, 10, 12.5);
  belly(k, 32, by + 2, 6.4, 8.5);
  if (!k.back && !k.small) p.part(null, () => {
    for (const [dx, dy] of [[-3, -3], [3, -3], [0, 0], [-4, 3], [4, 3], [0, 6]] as [number, number][]) {
      p.over(32 + dx - 1, by + dy, k.c2.d);
      p.over(32 + dx, by + dy + 1, k.c2.d);
      p.over(32 + dx + 1, by + dy, k.c2.d);
    }
  });
  ruff(k, 32, 27, 7);
  if (!k.a.snout) k.a.snout = 'hook';
  head(k, 32, 19.5, 9, 8.5);
  extras(k, 32, 19.5, 9);
};

/** a great serpent: coils, a rearing body with belly scales, a hood or frills */
const naga: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  shadow(k, 20);
  if (!k.back) {
    p.part(c, () => {
      p.curve(18, 55, 6, 52, 9, 38, 3.6, 1.6, c.m);
      p.bevel(c);
    });
    const t = k.a.tail;
    if (t === 'rattle') p.part(k.c3, () => {
      for (let i = 0; i < 6; i++) p.ball(9 - i * 0.6, 37 - i * 2.2, 3 - i * 0.2, 2.6 - i * 0.2, i % 2 ? k.c3 : { ...k.c3, m: k.c3.d, l: k.c3.m });
    });
    else if (t === 'sting' || t === 'spike') p.part(k.c3, () => p.poly([[6.5, 38], [11.5, 38], [9, 29]], k.c3.m));
    else if (t === 'flame') p.part(hex('#c03010'), () => {
      p.poly([[5, 38], [13, 38], [12, 33], [9.5, 26], [8, 32], [5.5, 31]], hex('#f87820'));
      p.poly([[7.5, 38], [10.5, 38], [9, 33]], hex('#f8e060'));
    });
  }
  coat(k, 31, 54, 19, 5.2);
  coat(k, 34, 49.5, 14.5, 5);
  coat(k, 31, 45, 10.5, 4.6);
  backBehind(k, 33, 30, 7, 9);
  if (k.m.has('hood')) p.part(c, () => {
    p.ball(31, 24, 14, 12, k.c2);
    p.masked(() => {
      for (const s of [-1, 1]) {
        p.oval(31 + s * 9, 24, 2.2, 3.4, k.c3.m);
        p.oval(31 + s * 9, 24, 1, 1.8, BLACK);
      }
      for (let i = 0; i < 5; i++) p.line(31 - 12, 16 + i * 4, 31 + 12, 16 + i * 4, k.c2.d);
    });
  });
  p.part(c, () => {
    p.curve(36, 46, 44, 32, 31, 26, 6.6, 5.6, c.m);
    p.curve(31, 26, 27, 23, 29, 18, 5.6, 5, c.m);
    p.bevel(c, 2);
    pattern(k, 38, 36, 8, 10);
    if (!k.back) p.masked(() => {
      p.curve(34.5, 46, 41.5, 32, 30, 28, 3, 2.6, k.c2.l);
      p.curve(30, 28, 27, 25, 28.5, 20, 2.6, 2.2, k.c2.l);
      for (let i = 0; i < 7; i++) p.line(28, 24 + i * 3.4, 44, 24.5 + i * 3.4, k.c2.d);
    });
  });
  if (k.a.arms && k.a.arms !== 'none') for (const s of [-1, 1]) {
    p.part(c, () => {
      p.limb(33 + s * 5, 30, 33 + s * 12, 35, 2.6, 2.4, c.m);
      p.bevel(c);
    });
    paw(k, 33 + s * 13, 36, 3, 2.8, c, true);
  }
  head(k, 29, 14.5, 9.5, 8.5);
  extras(k, 29, 14.5, 9.5);
};

/** a slender floating figure in a gown: grown mystics and nurturers */
const fae: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = k.age < 3 ? 0.86 : 1;
  const hy = k.age < 3 ? 27 : 18;
  const wy = hy + 15 * g;
  shadow(k, 12 * g);
  backBehind(k, 32, wy - 2, 6 * g, 8 * g);
  if (k.m.has('hair')) p.part(k.c3, () => {
    p.poly([[32 - 9 * g, hy - 4], [32 + 9 * g, hy - 4], [32 + 14 * g, hy + 22 * g], [32 + 6 * g, hy + 18 * g], [32, hy + 24 * g], [32 - 6 * g, hy + 18 * g], [32 - 14 * g, hy + 22 * g]], k.c3.m);
    p.bevel(k.c3);
  });
  p.part(k.c2, () => {
    const hem = 55;
    p.poly([[32 - 4.5 * g, wy], [32 + 4.5 * g, wy], [32 + 13 * g, hem - 2], [32 + 9 * g, hem + 1], [32 + 5 * g, hem - 2], [32, hem + 1.5], [32 - 5 * g, hem - 2], [32 - 9 * g, hem + 1], [32 - 13 * g, hem - 2]], k.c2.m);
    p.bevel(k.c2, 2);
    p.masked(() => {
      p.line(32 - 2, wy + 3, 32 - 5 * g, hem - 3, k.c2.d);
      p.line(32 + 2, wy + 3, 32 + 6 * g, hem - 3, k.c2.d);
      p.poly([[32 - 10 * g, hem - 6], [32 + 10 * g, hem - 6], [32 + 13 * g, hem - 2], [32 - 13 * g, hem - 2]], k.c3.m);
      for (let x = -9; x <= 9; x += 4.5) p.dot(32 + x * g, hem - 4, k.c3.h ?? k.c3.l);
    });
  });
  coat(k, 32, wy - 4 * g, 5.2 * g, 6.4 * g, c, 'full', false);
  if (!k.back) p.part(null, () => {
    p.oval(32, wy - 5 * g, 2.2, 2.2, k.c3.m, true);
    p.over(32 - 0.6, wy - 5.6 * g, WHITEC);
  }, 'outer');
  for (const s of [-1, 1]) {
    p.part(c, () => {
      p.limb(32 + s * 4.5 * g, wy - 7 * g, 32 + s * 11 * g, wy - 1 * g, 2, 1.8, c.m);
      p.bevel(c);
    });
    p.part(k.c2, () => {
      p.poly([[32 + s * 8 * g, wy - 5 * g], [32 + s * 14 * g, wy - 3 * g], [32 + s * 15 * g, wy + 5 * g], [32 + s * 9 * g, wy + 2 * g]], k.c2.m);
      p.bevel(k.c2);
    });
  }
  const big = k.age < 3 ? 1.5 : 0;
  head(k, 32, hy, 9.5 * g + big, 9 * g + big);
  extras(k, 32, hy, 10);
};

/** a grown insect standing up: blade arms, big eyes, wings, a segmented tail end */
const mantis: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  shadow(k, 15);
  backBehind(k, 32, 36, 6, 12);
  p.part(c, () => {
    for (let i = 0; i < 5; i++) p.ball(34 + i * 3.4, 43 + i * 2.6, 6 - i * 0.6, 5.2 - i * 0.5, i % 2 ? c : k.c2);
  });
  if (k.a.tail === 'sting') p.part(k.c3, () => p.poly([[49, 52], [56, 50], [50, 56]], k.c3.m));
  for (const s of [-1, 1]) p.part(null, () => {
    p.line(32 + s * 4, 42, 32 + s * 11, 47, c.o);
    p.line(32 + s * 11, 47, 32 + s * 9, 58, c.o);
    p.line(32 + s * 3, 45, 32 + s * 15, 51, c.o);
    p.line(32 + s * 15, 51, 32 + s * 16, 58, c.o);
    p.line(32 + s * 4, 43, 32 + s * 11, 48, c.d);
  });
  p.part(c, () => {
    p.limb(32, 44, 32, 29, 5.6, 6.2, c.m);
    p.bevel(c, 2);
    pattern(k, 32, 36, 6, 8);
    if (!k.back) p.masked(() => {
      p.oval(32, 38, 3.4, 7, k.c2.l);
      for (let i = 0; i < 4; i++) p.line(28, 33 + i * 3.2, 36, 33 + i * 3.2, k.c2.d);
    });
  });
  for (const s of [-1, 1]) {
    p.part(c, () => {
      p.limb(32 + s * 5.5, 30, 32 + s * 13, 34, 2.4, 2.2, c.m);
      p.bevel(c);
    });
    p.part(k.c3, () => {
      if ((k.a.arms ?? 'blade') === 'blade') {
        p.poly([[32 + s * 12, 35.5], [32 + s * 15, 33], [32 + s * 22, 17], [32 + s * 19, 13], [32 + s * 16, 22]], k.c3.m);
        p.bevel(k.c3);
        p.masked(() => p.line(32 + s * 14, 33, 32 + s * 20, 16, k.c3.h ?? k.c3.l));
      } else p.ball(32 + s * 15, 31, 4.6, 4.2, k.c3);
    });
  }
  if (!k.a.eyes) k.a.eyes = 'bug';
  head(k, 32, 19, 9.5, 7.8, { eyeDy: -0.05, sz: 0.9 });
  if (!k.back && !k.small) p.part(null, () => {
    p.line(30, 26, 29, 28.5, BLACK);
    p.line(34, 26, 35, 28.5, BLACK);
  });
  extras(k, 32, 19, 9.5);
};

/** a great mantle with a ring of arms */
const kraken: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = k.age < 3 ? 0.84 : 1;
  const my = 58 - 31 * g;
  shadow(k, 20 * g);
  backBehind(k, 32, my, 12 * g, 13 * g);
  const arms: [number, number, number, number, number][] = [[-9, 14, -22, 10, -1], [-5, 20, -15, 24, 1], [-2, 24, -5, 27, -1], [2, 24, 5, 27, 1], [5, 20, 15, 24, -1], [9, 14, 22, 10, 1]];
  for (const [x0, cyy, x1, y1, curl] of arms) {
    p.part(c, () => {
      const ex = 32 + x1 * g;
      const ey = Math.min(57, my + y1 * g + (y1 > 20 ? 2 : 0));
      p.curve(32 + x0 * g, my + 9 * g, 32 + (x0 + x1) * 0.6 * g, my + cyy * g, ex, ey, 3.2 * g, 1.3, c.m);
      p.curve(ex, ey, 32 + (x1 + curl * 3) * g, ey - 2 * g, 32 + (x1 + curl * 2) * g, ey - 5 * g, 1.3, 0.9, c.m);
      p.bevel(c);
      if (!k.back) p.masked(() => {
        for (let t = 0.3; t < 1; t += 0.22) {
          const bx = (1 - t) * (1 - t) * (32 + x0 * g) + 2 * (1 - t) * t * (32 + (x0 + x1) * 0.6 * g) + t * t * ex;
          const byy = (1 - t) * (1 - t) * (my + 9 * g) + 2 * (1 - t) * t * (my + cyy * g) + t * t * ey;
          p.dot(bx, byy + 1, k.c2.l);
        }
      });
    });
  }
  p.part(c, () => {
    p.ball(32, my - 4 * g, 13.5 * g, 16 * g, c);
    p.ball(32, my + 6 * g, 12 * g, 8 * g, c);
    pattern(k, 32, my - 8 * g, 12 * g, 10 * g);
    if (k.m.has('gloss')) p.masked(() => p.oval(32 - 6 * g, my - 13 * g, 3.2 * g, 2 * g, WHITEC));
  });
  const saveTop = k.a.top;
  k.a.top = 'none';
  headless(k, 32, my + 4 * g, 12 * g, 8 * g);
  k.a.top = saveTop;
  top(k, 32, my - 20 * g);
  extras(k, 32, my - 4, 13 * g);
};

/** a walking tree: trunk, root feet, branch arms, a crown of leaves */
const treant: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = k.age < 3 ? 0.85 : 1;
  shadow(k, 19 * g);
  const topY = 58 - 34 * g;
  p.part(k.c3, () => {
    for (const [dx, dy, r] of [[-12, 2, 8], [12, 2, 8], [-7, -6, 9], [7, -7, 9], [0, -10, 9], [0, 0, 9], [-16, 9, 6], [16, 9, 6]] as [number, number, number][]) p.ball(32 + dx * g, topY + dy * g, r * g, r * g, k.c3);
    if (!k.small) p.masked(() => {
      const col = k.m.has('fruit') ? hex('#e84060') : k.m.has('blossom') ? hex('#f8b0d0') : k.c3.l;
      for (const [dx, dy] of [[-10, -3], [9, -6], [2, -13], [-15, 8], [14, 6], [-3, 3]] as [number, number][]) p.oval(32 + dx * g, topY + dy * g, 1.6, 1.6, col);
    });
  });
  backBehind(k, 32, 44, 8 * g, 10 * g);
  for (const s of [-1, 1]) p.part(c, () => {
    p.limb(32 + s * 5 * g, 52, 32 + s * 13 * g, 57.5, 3.6, 2.2, c.m);
    p.limb(32 + s * 3 * g, 54, 32 + s * 6 * g, 58, 3, 2.4, c.m);
    p.bevel(c);
  });
  for (const s of [-1, 1]) {
    p.part(c, () => {
      p.limb(32 + s * 7 * g, 40, 32 + s * 17 * g, 35, 3, 2.2, c.m);
      p.limb(32 + s * 17 * g, 35, 32 + s * 21 * g, 28, 2, 1.4, c.m);
      p.limb(32 + s * 16 * g, 35.5, 32 + s * 22 * g, 38, 1.8, 1.2, c.m);
      p.bevel(c);
    });
    p.part(k.c3, () => {
      p.ball(32 + s * 22 * g, 26, 4.4 * g, 4.4 * g, k.c3);
      p.ball(32 + s * 23.5 * g, 38.5, 3.2 * g, 3.2 * g, k.c3);
    });
  }
  p.part(c, () => {
    p.poly([[32 - 8 * g, topY + 6 * g], [32 + 8 * g, topY + 6 * g], [32 + 9.5 * g, 56], [32 - 9.5 * g, 56]], c.m);
    p.bevel(c, 2);
    if (!k.back) p.masked(() => {
      p.line(32 - 5 * g, 47, 32 - 6 * g, 55, c.d);
      p.line(32 + 4 * g, 48, 32 + 6 * g, 55, c.d);
      p.line(32 - 1, 50, 32 - 1, 55, c.d);
      p.oval(32 + 5 * g, 44, 1.6, 2, c.d);
    });
  });
  face(k, 32, topY + 14 * g, 4.4 * g, 0.92);
  top(k, 32, topY - 12 * g);
  extras(k, 32, topY + 10, 12);
};

const PLANS: Record<string, Plan> = { pup, chibi, bird, blob, grub, squat, plant, float, fish, serpent, snail, crab, column, golem, bug, quad, brute, drake, raptor, naga, fae, mantis, kraken, treant };

export const PLAN_NAMES = Object.keys(PLANS);

// ------------------------------------------------------------------ entry point

function seedOf(a: ArtRecipe): number {
  let h = a.seed ?? 7;
  const s = a.plan + a.pal.join('');
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return h;
}

export function renderNixie(a: ArtRecipe, stage: number, o: NixieRender = {}): Raster {
  const scale = o.scale ?? 1;
  const size = Math.round(64 * scale);
  const sz = (a.size ?? 1) * scale;
  const breathe = o.frame ? 1 : 0;
  const pen = new Pen(size, sz * (1 + breathe * 0.025), sz * (1 - breathe * 0.03), !!o.back);
  const glit = (c: string): string | Col => (o.glitter ? shift(hex(c), 150, 1.05, 1.04) : c);
  let rs = seedOf(a);
  const k: K = {
    p: pen,
    a: { ...a },
    age: Math.max(1, Math.min(3, a.age ?? stage)),
    c1: ramp(glit(a.pal[0])),
    c2: ramp(glit(a.pal[1])),
    c3: ramp(glit(a.pal[2])),
    eyeCol: a.eye ? hex(a.eye) : mix(hex(a.pal[2]), hex('#4060c0'), 0.5),
    back: !!o.back,
    small: scale < 0.7,
    m: new Set((a.marks ?? '').split('+').filter(Boolean)),
    rnd: () => {
      rs = (Math.imul(rs, 1103515245) + 12345) | 0;
      return ((rs >>> 8) & 0xffff) / 0x10000;
    },
  };
  (PLANS[a.plan] ?? blob)(k);
  if (o.glitter && !k.small) {
    const b = pen.out.bounds();
    const pts: [number, number][] = [[b.x + 3, b.y + 5], [b.x + b.w - 4, b.y + 9], [b.x + b.w - 8, b.y + b.h - 12], [b.x + 6, b.y + b.h - 18]];
    for (const [x, y] of pts) {
      pen.out.set(x, y, WHITEC);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as [number, number][]) pen.out.set(x + dx, y + dy, hex('#fff8b0'));
    }
  }
  return pen.out;
}
