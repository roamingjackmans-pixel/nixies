// Draws a Nixie from its recipe (types.ts ArtRecipe). Every form has its own recipe, so an evolution is a new
// creature, not a bigger one: a baby is usually a round little plan (pup, chibi, blob...), and what it grows into
// uses a different plan with new anatomy (drake, brute, quad, raptor, naga, fae...). The shared pieces (heads, ears,
// tails, wings, patterns) are in nixieparts.ts.
import type { ArtRecipe } from '../game/types';
import { BLACK, WHITEC, hex, mix, ramp, shift, type Col, type Ramp, type Raster } from './raster';
import { FINALS } from './finals';
import { BARK, WATER, flame, twinkle } from './finals/kit';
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

/** a little streak of movement beside something that is swinging, shaking or running */
function whoosh(k: K, x: number, y: number, dx: number, dy: number, n = 2): void {
  if (k.small) return;
  k.p.part(null, () => {
    for (let i = 0; i < n; i++) k.p.line(x + dy * i * 0.9, y + dx * i * 0.9 + i * 2.4, x + dx + dy * i * 0.9, y + dy + dx * i * 0.9 + i * 2.4, k.c1.o);
  });
}

/** how a stubby-legged baby carries itself (ArtRecipe.pose): paws are [left, right], each down, up, out, chest or face */
const PUP: Record<string, { sit?: boolean; lift?: number; hd?: [number, number]; paws?: [string, string]; low?: boolean; lie?: boolean; shake?: boolean; swing?: boolean }> = {
  stand: {},
  sit: { sit: true },
  wave: { sit: true, paws: ['down', 'up'] },
  beg: { sit: true, paws: ['chest', 'chest'], hd: [0, -1] },
  shy: { sit: true, paws: ['face', 'face'], hd: [0, 1.5] },
  hug: { sit: true, paws: ['out', 'out'] },
  box: { sit: true, paws: ['chest', 'out'], swing: true },
  swat: { sit: true, paws: ['down', 'out'], hd: [-1.5, 0], swing: true },
  tilt: { sit: true, hd: [-3.5, 0.5] },
  hop: { lift: 5 },
  stomp: { lift: 3, paws: ['out', 'out'], shake: true },
  shiver: { shake: true },
  pounce: { low: true, hd: [0, 4.5] },
  curl: { lie: true },
};

/** four stubby legs seen from the front, with a big head: kittens, pups, cubs, fawns */
const pup: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const P = PUP[k.a.pose ?? 'stand'] ?? PUP.stand!;
  const D = [
    { hy: 33, hrx: 14.5, hry: 13, by: 49.5, brx: 8.5, bry: 6.5, leg: 2.9, legTop: 50, wide: 4.4 },
    { hy: 28.5, hrx: 13, hry: 12, by: 45.5, brx: 10.5, bry: 8.5, leg: 3.2, legTop: 47, wide: 5.4 },
    { hy: 22, hrx: 12, hry: 11, by: 40.5, brx: 12.5, bry: 11.5, leg: 3.8, legTop: 43, wide: 6.8 },
  ][k.age - 1]!;
  const sock = k.m.has('socks') ? pale(k.c2) : c;
  shadow(k, D.brx + 6 - (P.lift ? 2 : 0));
  p.lift = P.lift ?? 0;
  if (P.lie) {
    // curled up asleep: a low body, the head down on its paws
    const hx = 26;
    const hy = 58.5 - D.hry * 0.92;
    if (!k.back) {
      backBehind(k, 37, 52, D.brx + 3, 5.5);
      tail(k, 40 + D.brx, 53);
    }
    coat(k, 37, 52.5, D.brx + 5, 6);
    backOver(k, 37, 52.5, D.brx + 4, 6);
    if (k.back) tail(k, 36, 53);
    head(k, hx, hy, D.hrx, D.hry);
    for (const dx of [-5, 4]) paw(k, hx + dx, 57.6, D.leg + 1.2, 2.2, sock);
    extras(k, hx, hy, D.hrx);
    return;
  }
  const by = D.by + (P.sit ? 2 : P.low ? -3.5 : 0);
  const hx = 32 + (P.hd?.[0] ?? 0);
  const hy = D.hy + (P.hd?.[1] ?? 0);
  const foot = P.lift ? 54 : 57;
  const tx = 32 + D.brx * 0.7;
  const ty = by - 1;
  if (!k.back) {
    backBehind(k, 32, by, D.brx, D.bry);
    tail(k, tx, ty);
    ribbon(k, tx, ty);
  }
  if (P.sit) {
    // haunches out to the sides, hind paws peeking
    for (const s of [-1, 1]) {
      coat(k, 32 + s * (D.brx + 0.5), by + 3, 4.8, 4.8, c, 'full', false);
      paw(k, 32 + s * (D.brx + 3), 57.6, D.leg + 1.3, 2.2, sock);
    }
  } else for (const s of [-1, 1]) p.part(c, () => {
    p.limb(32 + s * (D.wide + 3.4), D.legTop, 32 + s * (D.wide + 3.9), foot - 1, D.leg, D.leg, c.d);
    // Ocelattle's diamonds run down its legs too
    if (k.m.has('diamonds') && !k.small) {
      const lx = 32 + s * (D.wide + 3.65);
      const ly = (D.legTop + foot) / 2 - 1;
      p.poly([[lx, ly - 2], [lx + 1.5, ly], [lx, ly + 2], [lx - 1.5, ly]], k.c3.d);
    }
  });
  coat(k, 32, by, D.brx + (P.low ? 1 : 0), D.bry + (P.low ? 1 : 0));
  belly(k, 32, by + 1, D.brx * 0.6, D.bry * 0.7);
  backOver(k, 32, by, D.brx, D.bry);
  if (k.back) {
    backBehind(k, 32, by, D.brx, D.bry);
    tail(k, 32 + D.brx * 0.2, ty);
    ribbon(k, 32 + D.brx * 0.2, ty);
  }
  const state = (s: number): string => P.paws?.[s < 0 ? 0 : 1] ?? 'down';
  for (const s of [-1, 1]) {
    if (state(s) !== 'down') continue;
    if (P.low) {
      // down on its elbows: front paws out wide on the ground
      paw(k, 32 + s * (D.wide + 6.5), 57.4, D.leg + 2, 2.4, sock, k.age >= 3);
      continue;
    }
    const lx = 32 + s * D.wide * (P.sit ? 0.62 : 0.9);
    p.part(c, () => {
      p.limb(lx, D.legTop, lx, foot - 2, D.leg, D.leg * 1.05, c.m);
      p.bevel(c);
    });
    paw(k, lx, foot, D.leg + 1, 2.3, sock, k.age >= 3);
  }
  ruff(k, hx, hy + D.hry * 0.74, D.hrx * 0.64);
  head(k, hx, hy, D.hrx, D.hry);
  for (const s of [-1, 1]) {
    const st = state(s);
    if (st === 'down') continue;
    const sx = 32 + s * D.wide;
    if (st === 'up') {
      const px = hx + s * (D.hrx + 2.5);
      p.part(c, () => {
        p.limb(sx, by, px, hy + 3, D.leg, D.leg * 0.95, c.m);
        p.bevel(c);
      });
      paw(k, px, hy + 1, D.leg + 0.9, D.leg + 0.6, sock);
      whoosh(k, px + s * 4, hy - 4, s * 2, -2, 2);
    } else if (st === 'out') {
      const px = 32 + s * (D.brx + 9.5);
      p.part(c, () => {
        p.limb(sx + s * 2, by - 0.5, px, by - 3, D.leg, D.leg * 0.95, c.m);
        p.bevel(c);
      });
      paw(k, px + s * 1, by - 3.2, D.leg + 1, D.leg + 0.7, sock);
      if (P.swing) whoosh(k, px + s * 5.5, by - 6, s * 3, 0, 3);
    } else if (st === 'chest') paw(k, 32 + s * 3.4, hy + D.hry + 2.4, D.leg + 0.6, D.leg + 0.2, sock);
    else paw(k, hx + s * D.hrx * 0.5, hy + D.hry * 0.52, D.leg + 1, D.leg + 0.5, sock);
  }
  if (P.shake) for (const s of [-1, 1]) whoosh(k, 32 + s * (D.hrx + 5), hy + 6, 0, 3, 2);
  extras(k, hx, hy, D.hrx);
  p.lift = 0;
};

/** what an upright baby is doing with its arms (ArtRecipe.pose): [elbow x, elbow y, hand x, hand y] from the shoulder, outward and down */
const ARMS: Record<string, { L?: number[]; R?: number[]; lift?: number; hd?: [number, number]; held?: boolean; shake?: boolean; swing?: boolean }> = {
  cheer: { L: [5, -3, 7, -11], R: [5, -3, 7, -11] },
  wave: { R: [5, -3, 7.5, -11], swing: true },
  box: { L: [4, 3, 0.5, -2.5], R: [5, 0, 10.5, -3], swing: true },
  southpaw: { R: [4, 3, 0.5, -2.5], L: [5, 0, 10.5, -3], swing: true },
  hips: { L: [6.5, 3, 2, 7], R: [6.5, 3, 2, 7] },
  cross: { L: [4, 5, -11, 3.5], R: [4, 5, -11, 4.5] },
  hug: { L: [5, 0, 11, -2.5], R: [5, 0, 11, -2.5] },
  temple: { R: [7.5, -2, 5, -10.5], L: [6.5, 3, 2, 7] },
  point: { R: [5, -1, 12, -4.5], L: [6.5, 3, 2, 7] },
  nibble: { L: [3, 4, -6.4, 0.5], R: [3, 4, -6.4, 0.5], held: true },
  rub: { L: [3, 5, -6.6, 5], R: [3, 5, -6.6, 4] },
  onhead: { L: [7.5, -4, 3.5, -15], R: [7.5, -4, 3.5, -15] },
  tantrum: { L: [3, 4, 5.5, 9], R: [3, 4, 5.5, 9], lift: 3, shake: true },
  sleep: { hd: [-2, 3.5] },
};

/** upright with a big head */
const chibi: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const A = ARMS[k.a.pose ?? ''] ?? {};
  const D = [
    { hy: 36, hrx: 14, hry: 12.5, by: 50.5, brx: 8.5, bry: 7.5 },
    { hy: 29.5, hrx: 12.5, hry: 11.5, by: 46.5, brx: 9.5, bry: 10.5 },
    { hy: 21.5, hrx: 11, hry: 10, by: 41, brx: 10.5, bry: 13.5 },
  ][k.age - 1]!;
  const hand = k.m.has('gloves') ? k.c3 : k.m.has('socks') ? pale(k.c2) : c;
  shadow(k, D.brx + 5 - (A.lift ? 2 : 0));
  p.lift = A.lift ?? 0;
  const hx = 32 + (A.hd?.[0] ?? 0);
  const hy = D.hy + (A.hd?.[1] ?? 0);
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
  const spec = (s: number): number[] | undefined => (s < 0 ? A.L : A.R);
  for (const s of [-1, 1]) {
    if (spec(s)) continue;
    if (k.age === 1) p.part(c, () => p.ball(32 + s * (D.brx + 0.6), D.by - 1.5, 3, 3.4, hand === c ? c : hand));
    else {
      const sx = 32 + s * (D.brx - 0.5);
      const sy = D.by - D.bry * 0.55;
      const hx2 = 32 + s * (D.brx + (k.age === 3 ? 5 : 3.5));
      const hy2 = D.by + (k.age === 3 ? 3 : 2);
      p.part(c, () => {
        p.limb(sx, sy, hx2, hy2, k.age === 3 ? 3.4 : 3, k.age === 3 ? 3.2 : 3, c.m);
        p.bevel(c);
      });
      paw(k, hx2, hy2 + 1.5, 3.4, 3, hand, k.a.arms === 'claw');
    }
  }
  ruff(k, hx, hy + D.hry * 0.74, D.hrx * 0.64);
  head(k, hx, hy, D.hrx, D.hry);
  // arms that are doing something are drawn over the head, so a hand can reach a cheek or a temple
  const g = k.age === 1 ? 0.86 : 1;
  const shY = k.age === 1 ? D.by - D.bry * 0.25 : D.by - D.bry * 0.55;
  if (A.held && !k.back) p.part(k.c3, () => {
    p.ball(32, shY + 0.5 * g + 0.5, 3, 2.8, k.c3);
    p.dot(31, shY - 0.5, k.c3.h ?? k.c3.l);
  });
  for (const s of [-1, 1]) {
    const a = spec(s);
    if (!a) continue;
    const sx = 32 + s * (D.brx - 1);
    const ex = sx + s * a[0]! * g;
    const ey = shY + a[1]! * g;
    const px = sx + s * a[2]! * g;
    const py = shY + a[3]! * g;
    const r = k.age === 1 ? 2.3 : 2.8;
    p.part(c, () => {
      p.limb(sx, shY, ex, ey, r, r, c.m);
      p.limb(ex, ey, px, py, r, r * 0.95, c.m);
      p.bevel(c);
    });
    paw(k, px, py, k.age === 1 ? 3 : 3.4, k.age === 1 ? 2.8 : 3.1, hand, k.a.arms === 'claw');
    if (A.swing && a[2]! > 6) whoosh(k, px + s * 5, py - 4, s * 3, 0, 3);
  }
  if (A.shake) for (const s of [-1, 1]) whoosh(k, 32 + s * (D.hrx + 5), hy + 4, 0, 3, 2);
  extras(k, hx, hy, D.hrx);
  p.lift = 0;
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

/** what a little bird is up to (ArtRecipe.pose): wings are [left, right], each down, up or out */
const BIRD: Record<string, { wings?: [string, string]; lift?: number; hd?: [number, number]; step?: boolean; puff?: number; swing?: boolean }> = {
  cheer: { wings: ['up', 'up'] },
  flap: { wings: ['up', 'up'], lift: 4, swing: true },
  spread: { wings: ['out', 'out'], hd: [0, 1] },
  point: { wings: ['down', 'out'], swing: true },
  hop: { wings: ['out', 'out'], lift: 4 },
  strut: { step: true, hd: [-1.5, -1.5], puff: 1.06 },
  peck: { hd: [-5, 4.5], step: true },
  tilt: { hd: [-3.5, 0.5] },
  puff: { puff: 1.14, wings: ['out', 'out'] },
};

/** a round little bird; with age it gets a head of its own and proper wings */
const bird: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const B = BIRD[k.a.pose ?? ''] ?? {};
  const f = B.puff ?? 1;
  const D0 = [
    { by: 46.5, brx: 13, bry: 12, hy: 0, hr: 0 },
    { by: 46.5, brx: 11, bry: 10.5, hy: 31, hr: 10 },
    { by: 43, brx: 12, bry: 12.5, hy: 25, hr: 9.5 },
  ][k.age - 1]!;
  const D = { ...D0, brx: D0.brx * f, bry: D0.bry * f, by: D0.by - (f - 1) * D0.bry };
  shadow(k, D.brx + 4 - (B.lift ? 2 : 0));
  p.lift = B.lift ?? 0;
  if (!k.back) tail(k, 32 + D.brx * 0.5, D.by + 3);
  backBehind(k, 32, D.by, D.brx, D.bry);
  const footY = B.lift ? 55 : 57;
  for (const s of [-1, 1]) p.part(k.c3, () => {
    const up = B.step && s === -1 ? 3 : 0;
    const fx = 32 + s * 4.5 - (up ? 2 : 0);
    p.limb(32 + s * 4.5, D.by + D.bry - 2, fx, footY - up, 1, 1, k.c3.m);
    p.line(fx - 2.5, footY + 1 - up, fx + 2.5, footY + 1 - up, k.c3.m);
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
  for (const s of [-1, 1]) {
    const st = B.wings?.[s < 0 ? 0 : 1] ?? 'down';
    const a = 3.6 + k.age;
    const b = 5.5 + k.age * 1.5;
    p.part(c, () => {
      if (st === 'up') {
        // flung up: three flight feathers showing
        const wx = 32 + s * (D.brx + 2);
        const wy = D.by - D.bry * 0.35;
        for (const [dx, dy, r] of [[5.5, -4, 2.2], [3.5, -8.5, 2.4], [0.5, -10.5, 2.2]] as [number, number, number][]) p.limb(wx - s * 2, wy + 3, wx + s * dx, wy + dy - k.age, a * 0.7, r, k.c2.m);
        p.bevel(k.c2);
      } else if (st === 'out') {
        // held out: a tapering wing with three flight feathers hanging from it
        const wx = 32 + s * (D.brx - 1.5);
        const wy = D.by - 1;
        const L = 8.5 + k.age * 1.5;
        p.limb(wx, wy, wx + s * L, wy - 3.5, a * 0.72, 1.5, k.c2.m);
        for (const t of [0.3, 0.56, 0.82]) p.limb(wx + s * L * t, wy - 3.5 * t, wx + s * (L * t + 1.6), wy - 3.5 * t + 6.5 - t * 4, 1.9, 1, k.c2.m);
        p.bevel(k.c2);
      } else {
        const wx = 32 + s * (D.brx - 0.5);
        p.ball(wx, D.by + 1.5, a, b, k.c2);
        p.masked(() => {
          p.line(wx - s * 1, D.by + 2, wx + s * 2, D.by + 7 + k.age, k.c2.d);
          p.line(wx + s * 1, D.by, wx + s * 3, D.by + 5 + k.age, k.c2.d);
        });
      }
    });
    if (B.swing && st !== 'down') whoosh(k, 32 + s * (D.brx + 13), D.by - 9, s * 2, -2, 2);
  }
  if (!k.a.snout) k.a.snout = 'beak';
  if (D.hr) {
    const hx = 32 + (B.hd?.[0] ?? 0);
    const hy = D.hy + (B.hd?.[1] ?? 0) - (f - 1) * 10;
    head(k, hx, hy, D.hr, D.hr * 0.95);
    extras(k, hx, hy, D.hr);
  } else {
    headless(k, 32 + (B.hd?.[0] ?? 0) * 0.5, D.by - 2.5, D.brx, D.bry);
    extras(k, 32, D.by - 3, D.brx);
  }
  p.lift = 0;
};

/** what a round one is up to (ArtRecipe.pose) */
const BLOB: Record<string, { lift?: number; look?: [number, number]; up?: boolean; lines?: boolean }> = {
  cheer: { lift: 3, up: true },
  dream: { look: [-3, -2.5] },
  flutter: { lift: 6, lines: true },
};

/** one round lump with a face */
const blob: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const B = BLOB[k.a.pose ?? ''] ?? {};
  const D = [
    { rx: 13, ry: 11 },
    { rx: 16, ry: 14 },
    { rx: 20, ry: 18 },
  ][k.age - 1]!;
  const by = 58.5 - D.ry * 0.92;
  shadow(k, D.rx + 3 - (B.lift ? 2 : 0));
  p.lift = B.lift ?? 0;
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
  if (k.m.has('arms')) for (const s of [-1, 1]) {
    if (B.up) {
      p.part(c, () => {
        p.limb(32 + s * (D.rx - 1), by - 1, 32 + s * (D.rx + 4), by - 8, 2.6, 2.6, c.m);
        p.bevel(c);
      });
      p.part(c, () => p.ball(32 + s * (D.rx + 4.5), by - 10, 3.2, 3.2, c));
    } else p.part(c, () => p.ball(32 + s * (D.rx + 0.5), by + 2, 3, 3.4, c));
  }
  const save = k.a.ears;
  k.a.ears = 'none';
  headless(k, 32 + (B.look?.[0] ?? 0), by - (k.age === 1 ? 0 : 1) + (B.look?.[1] ?? 0), D.rx, D.ry);
  k.a.ears = save;
  if (B.lines) for (const s of [-1, 1]) whoosh(k, 32 + s * (D.rx + 7), by - 4, 0, 3, 2);
  extras(k, 32, by, D.rx);
  p.lift = 0;
};

/** a caterpillar, side-on. Poses: rear (the front half stood up), read (nose in a book) */
const grub: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = [0.9, 1.1, 1.3][k.age - 1]!;
  const rear = k.a.pose === 'rear';
  const read = k.a.pose === 'read';
  shadow(k, 17 * g);
  const n = 4;
  const up = rear ? [11, 4.5, 0, 0] : [0, 0, 0, 0];
  for (let i = n - 1; i >= 0; i--) {
    const x = 30 + i * 6.2 * g + (rear && i === 0 ? 1.5 : 0);
    const y = 52 - Math.sin(i * 1.3) * 2 * g - (i === n - 1 ? 2 : 0) - up[i]! * g;
    p.part(c, () => {
      p.ball(x, y, 5.6 * g, 5.8 * g, i % 2 === 0 && k.m.has('bands') ? k.c2 : c);
      if (i % 2 === 0 && !k.small) p.masked(() => p.oval(x, y - 2 * g, 1.4, 1.1, k.c3.m));
    });
    // feet: under it on the ground, or waving in the air on the part that is stood up
    if (up[i]) for (const dy of [-1.5, 2]) p.part(null, () => p.oval(x - 6 * g, y + dy, 1.3, 1.1, c.o));
    else for (const dx of [-2, 2]) p.part(null, () => p.oval(x + dx, 58, 1.3, 1.2, c.o));
  }
  if (k.a.tail === 'spike' || k.a.tail === 'sting') p.part(k.c3, () => p.poly([[30 + 3 * 6.2 * g + 3, 47], [30 + 3 * 6.2 * g + 6, 39], [30 + 3 * 6.2 * g + 7, 48]], k.c3.m));
  const hx = 21 + (rear ? 4 : read ? 1.5 : 0);
  const hy = 47 - (k.age - 1) - (rear ? 15 * g : read ? -1 : 0);
  head(k, hx, hy, 9.5 * g, 9 * g);
  if (read && !k.back) {
    // an open book propped in front of it
    p.part(k.c3, () => {
      p.poly([[4, 50.5], [12, 52.5], [20, 50.5], [20, 58], [12, 59.5], [4, 58]], k.c3.m);
      p.masked(() => {
        p.poly([[5, 50.3], [11.5, 52], [11.5, 58], [5, 56.6]], WHITEC);
        p.poly([[12.5, 52], [19, 50.3], [19, 56.6], [12.5, 58]], hex('#e8e8f0'));
        if (!k.small) for (const y of [53, 55]) {
          p.line(6.5, y, 10, y + 0.8, hex('#9098a8'));
          p.line(14, y + 0.8, 17.5, y, hex('#9098a8'));
        }
      });
    });
  }
  extras(k, hx, hy, 9 * g);
};

/** what a low, wide one is doing with its front feet (ArtRecipe.pose): [left, right], each down, up or out */
const SQUAT: Record<string, { lift?: number; hd?: [number, number]; paws?: [string, string]; shake?: boolean; legs?: boolean }> = {
  wave: { paws: ['down', 'up'] },
  cheer: { paws: ['up', 'up'], hd: [0, -1] },
  leap: { lift: 7, legs: true, paws: ['out', 'out'] },
  sneak: { hd: [-4.5, 1], paws: ['out', 'down'] },
  ouch: { lift: 2, paws: ['up', 'down'], shake: true },
};

/** low and wide with the head set into the body: frogs, axolotls, lizards */
const squat: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const S = SQUAT[k.a.pose ?? ''] ?? {};
  const g = [0.88, 1.08, 1.28][k.age - 1]!;
  const by = 51 - (k.age - 1) * 1.5;
  const hx = 32 + (S.hd?.[0] ?? 0);
  const hy = by - 7.5 * g + (S.hd?.[1] ?? 0);
  const sock = k.m.has('socks') ? k.c2 : c;
  shadow(k, 16 * g - (S.lift ? 3 : 0));
  p.lift = S.lift ?? 0;
  if (!k.back) {
    backBehind(k, 33, by - 2, 12 * g, 7 * g);
    tail(k, 32 + 11 * g, by + 1);
  }
  for (const s of [-1, 1]) {
    if (S.legs) {
      // in the air: the hind legs trail behind the jump
      p.part(c, () => {
        p.limb(32 + s * 11 * g, 54, 32 + s * 17 * g, 60.5, 3.4 * g, 2.6 * g, c.m);
        p.bevel(c);
      });
      paw(k, 32 + s * 18.5 * g, 62.5, 4.2, 2.2, sock);
    } else coat(k, 32 + s * 13 * g, 54.5, 5.2 * g, 4.8 * g, c, 'full', false);
  }
  coat(k, 32, by, 14 * g, 7.5 * g);
  belly(k, 32, by + 1.5, 9 * g, 5 * g);
  if (k.back) {
    backBehind(k, 32, by - 2, 12 * g, 7 * g);
    tail(k, 32 + 6 * g, by + 1);
  }
  backOver(k, 32, by, 13 * g, 7 * g);
  const state = (s: number): string => S.paws?.[s < 0 ? 0 : 1] ?? 'down';
  for (const s of [-1, 1]) if (state(s) === 'down') paw(k, 32 + s * 7.5 * g, 57.3, 3.9, 2.3, sock);
  const frog = k.a.ears === 'bulge';
  ears(k, hx, hy, 12.5 * g, 9 * g);
  p.part(c, () => {
    p.ball(hx, hy, 13 * g, 9.5 * g, c);
    pattern(k, hx, hy, 13 * g, 9.5 * g, true);
  }, 'outer');
  if (frog) {
    face(k, hx, hy - 9.5 * g * 0.8 + 0.5, 13 * g * 0.55, 0.85, -99);
    if (!k.back && !k.small) p.part(null, () => {
      p.line(hx - 6 * g, hy + 4, hx + 6 * g, hy + 4, BLACK);
      p.dot(hx - 6 * g - 1, hy + 3, BLACK);
      p.dot(hx + 6 * g + 1, hy + 3, BLACK);
      p.oval(hx - 9 * g, hy + 2, 1.8, 1, PINK, true);
      p.oval(hx + 9 * g, hy + 2, 1.8, 1, PINK, true);
    });
    top(k, hx, hy - 9.5 * g - 3);
  } else {
    const save = k.a.ears;
    k.a.ears = 'none';
    headless(k, hx, hy + 0.5, 13 * g, 9.5 * g);
    k.a.ears = save;
  }
  for (const s of [-1, 1]) {
    const st = state(s);
    if (st === 'down') continue;
    const sx = 32 + s * 11.5 * g;
    const px = st === 'up' ? 32 + s * (15 * g + 2.5) : 32 + s * (16 * g + 4);
    const py = st === 'up' ? hy - 5 : by + 0.5;
    p.part(c, () => {
      p.limb(sx, by + 1, px, py + (st === 'up' ? 2 : 0), 2.8 * g, 2.6 * g, c.m);
      p.bevel(c);
    });
    paw(k, px + s * 0.5, py, 3.6, 3.2, sock);
    if (st === 'up') whoosh(k, px + s * 4.5, py - 3, s * 2, -2, 2);
  }
  if (S.shake) for (const s of [-1, 1]) whoosh(k, 32 + s * (17 * g + 3), by + 2, 0, 3, 2);
  extras(k, hx, hy, 13 * g);
  p.lift = 0;
};

/** a stalk and a bloom. Pose: offer (the stalk bends your way and a leaf is held up) */
const plant: Plan = (k) => {
  const p = k.p;
  const g = [0.88, 1.08, 1.25][k.age - 1]!;
  const offer = k.a.pose === 'offer';
  const hx = 32 - (offer ? 3.5 : 0);
  const hy = 40 - (k.age - 1) * 6 + (offer ? 1 : 0);
  const hr = [10, 10.5, 11][k.age - 1]!;
  shadow(k, 11 * g);
  p.part(k.c3, () => {
    p.curve(32, 57, 32 + (offer ? 2 : 0), 50, hx, hy + 6, 2.4, 2.2, k.c3.m);
    p.bevel(k.c3);
  });
  for (const s of [-1, 1]) p.part(k.c3, () => {
    const ly = 52 - (k.age - 1) * 3;
    if (offer && s === 1) {
      // the leaf held up like an open hand
      p.poly([[32 + 1, ly + 2.5], [32 + 9 * g, ly - 13 * g], [32 + 15 * g, ly - 11 * g], [32 + 7 * g, ly + 3.5]], k.c3.m);
      p.bevel(k.c3);
      p.masked(() => p.line(32 + 3, ly + 1, 32 + 11 * g, ly - 11 * g, k.c3.d));
    } else {
      p.poly([[32 + s * 1, ly + 2], [32 + s * 12 * g, ly - 6 * g], [32 + s * 14 * g, ly + 1], [32 + s * 6 * g, ly + 4.5]], k.c3.m);
      p.bevel(k.c3);
      p.masked(() => p.line(32 + s * 2, ly + 2, 32 + s * 12 * g, ly - 4 * g, k.c3.d));
    }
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
        p.ball(hx + Math.cos(a) * (hr + 3), hy + Math.sin(a) * (hr + 3), 5 * g, 5 * g, k.c2);
      }
    });
  }
  backBehind(k, hx, hy, hr, hr);
  head(k, hx, hy, hr, hr);
  if (offer) whoosh(k, 32 + 17 * g, 52 - (k.age - 1) * 3 - 14 * g, 2, -2, 2);
  extras(k, hx, hy, hr);
};

/** floats: ghosts, jellies, wisps. Pose: drift (carried sideways, everything trailing behind) */
const float: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = [0.88, 1.08, 1.25][k.age - 1]!;
  const sway = k.a.pose === 'drift' ? 1 : 0;
  const bx = 32 - sway * 4;
  const by = 36 - (k.age - 1) * 2 - sway * 2;
  shadow(k, 9 * g);
  backBehind(k, bx, by, 11 * g, 11 * g);
  const tent = k.m.has('tentacles');
  const n = tent ? 5 : 3;
  for (let i = 0; i < n; i++) {
    const x = bx + (i - (n - 1) / 2) * (tent ? 4.8 : 6.8) * g;
    p.part(tent ? k.c2 : c, () => {
      if (tent) {
        p.curve(x, by + 7 * g, x + (i % 2 ? 4 : -4) + sway * 5, by + 15 * g, x + (i % 2 ? -2 : 2) + sway * (11 + i), by + (19 + (i % 2) * 3) * g, 2.4, 1, k.c2.m);
        p.bevel(k.c2);
      } else p.ball(x + sway * 3, by + 10.5 * g, 4.2 * g, 4.8 * g, c);
    });
  }
  p.part(c, () => {
    p.ball(bx, by, 12.5 * g, 12.5 * g, c);
    pattern(k, bx, by - 3, 11 * g, 9 * g);
    if (k.m.has('gloss')) p.masked(() => p.oval(bx - 6 * g, by - 7 * g, 3 * g, 1.8 * g, WHITEC));
  });
  belly(k, bx, by + 5 * g, 7 * g, 5 * g);
  if (k.m.has('arms')) for (const s of [-1, 1]) p.part(c, () => p.ball(bx + s * 13 * g, by + 4 * g, 3.2, 3.6, c));
  backOver(k, bx, by, 12 * g, 12 * g);
  headless(k, bx - sway * 1.5, by + 1, 12.5 * g, 12.5 * g);
  if (sway) {
    whoosh(k, bx + 15 * g, by - 6, 4, 0, 3);
    twinkle(k, bx - 15 * g, by - 9 * g, k.c3.h ?? k.c3.l, 2);
    twinkle(k, bx + 12 * g, by + 16 * g, k.c3.h ?? k.c3.l, 1.5);
  }
  extras(k, bx, by, 12.5 * g);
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

/** side-on swimmer, facing left; grown ones are sharks. Poses: leap (out of the water), wiggle (tail going) */
const fish: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const leap = k.a.pose === 'leap';
  const wig = k.a.pose === 'wiggle';
  const fl = leap ? -6 : wig ? 5 : 0;
  const adult = k.age === 3;
  const g = [0.88, 1.08, 1.2][k.age - 1]!;
  const by = 44 - (k.age - 1) * 3;
  const rx = adult ? 21 : 14 * g;
  const ry = adult ? 10.5 : 10.5 * g;
  shadow(k, rx * 0.85);
  if (leap && !k.small) {
    // the water it has just left
    p.part(WATER, () => {
      p.oval(30, 57.5, 9, 1.8, WATER.m);
      for (const [x, y] of [[20, 54], [27, 51.5], [36, 52.5], [43, 55]] as [number, number][]) p.poly([[x - 1.6, y + 3], [x + 1.6, y + 3], [x, y - 2.5]], WATER.l);
    });
  }
  p.lift = leap ? 7 : 0;
  p.part(k.c2, () => {
    if (adult) p.poly([[32 + rx - 4, by], [32 + rx + 8, by - 13], [32 + rx + 4, by], [32 + rx + 7, by + 9]], k.c2.m);
    else p.poly([[32 + 10 * g, by], [32 + 20 * g, by - 9 * g + fl], [32 + 17 * g, by + fl * 0.6], [32 + 20 * g, by + 9 * g + fl]], k.c2.m);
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
  if (wig && !k.small) {
    whoosh(k, 32 + 23 * g, by - 6, 0, 3, 2);
    whoosh(k, 32 + 23 * g, by + 8, 0, 3, 2);
    for (const [x, y, r] of [[13, by - 12, 1.8], [9, by - 18, 1.3]] as [number, number, number][]) p.part(WATER.o, () => {
      p.oval(x, y, r, r, WATER.l);
      p.dot(x - 0.5, y - 0.5, WHITEC);
    });
  }
  extras(k, 32, by, rx);
  p.lift = 0;
};

/** a coil with a raised head. Poses: sass (head cocked, tail tip flicking), strike (lunging low) */
const serpent: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = [0.85, 1.05, 1.2][k.age - 1]!;
  const sass = k.a.pose === 'sass';
  const strike = k.a.pose === 'strike';
  const dx = sass ? -5.5 : strike ? -9.5 : 0;
  const dy = sass ? 1.5 : strike ? 9 : 0;
  const hy = 39 - (k.age - 1) * 7 + dy;
  const hx = 30.5 + dx;
  const hr = [10, 9.5, 9.5][k.age - 1]!;
  shadow(k, 15 * g);
  if (!k.back) tail(k, 32 + 10 * g, 54);
  if (sass) {
    // the tail tip stuck up and twitching
    p.part(c, () => {
      p.curve(32 + 11 * g, 54, 32 + 18 * g, 52, 32 + 16 * g, 43, 3, 1.4, c.m);
      p.bevel(c);
    });
    whoosh(k, 32 + 20 * g, 42, 0, 3, 2);
  }
  coat(k, 32, 54.5, 15 * g, 4.8);
  if (k.age >= 2) coat(k, 32.5, 50.5, 11.5 * g, 4.4);
  backBehind(k, hx + 0.5, hy + 8, 6, 8);
  if (k.m.has('hood')) p.part(c, () => {
    p.ball(hx + 0.5, hy + 6, 10.5 * g, 9 * g, k.c2);
    p.masked(() => {
      p.oval(hx + 0.5 - 6 * g, hy + 6, 1.6, 2.4, k.c3.m);
      p.oval(hx + 0.5 + 6 * g, hy + 6, 1.6, 2.4, k.c3.m);
    });
  });
  const y0 = 52 - (k.age - 1) * 3;
  p.part(c, () => {
    p.curve(35, y0, 37 + dx * 0.2, hy + 12 - dy * 0.9, hx + 0.5, hy + 4, 5.6 * g, 4.8 * g, c.m);
    p.bevel(c, 2);
    pattern(k, 34 + dx * 0.5, hy + 12, 6, 9);
    if ((k.m.has('belly') || k.m.has('plates')) && !k.back) p.masked(() => {
      p.curve(34, y0, 35 + dx * 0.2, hy + 12 - dy * 0.9, hx - 0.5, hy + 6, 2.4 * g, 2.2 * g, k.c2.l);
      if (!strike) for (let i = 0; i < 4; i++) p.line(hx - 0.5, hy + 9 + i * 3, hx + 7.5, hy + 9.5 + i * 3, k.c2.d);
    });
  });
  head(k, hx, hy, hr, hr * 0.9);
  if (strike) whoosh(k, hx + hr + 5, hy - 7, 5, -1, 3);
  extras(k, hx, hy, hr);
};

/** how a snail carries its head (ArtRecipe.pose): hide (peeking from under the shell), tall (neck up), droop (chin on the ground) */
const SNAIL: Record<string, { hd: [number, number]; under?: boolean; limp?: boolean }> = {
  hide: { hd: [4.5, 3], under: true },
  tall: { hd: [-2, -7.5] },
  droop: { hd: [-3, 4], limp: true },
};

/** a slug body with eye stalks and a shell */
const snail: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const S = SNAIL[k.a.pose ?? ''];
  const g = [0.88, 1.08, 1.28][k.age - 1]!;
  shadow(k, 16 * g);
  const sx = 37;
  const sy = 44 - (k.age - 1) * 2.5;
  p.part(c, () => {
    p.curve(32 - 15 * g, 55, 32, 60, 32 + 16 * g, 56.5, 4.2, 2.6, c.m);
    p.bevel(c);
  });
  const hx = 32 - 11 * g + (S?.hd[0] ?? 0);
  const hy = 46.5 - (k.age - 1) * 1.5 + (S?.hd[1] ?? 0);
  const headPart = (): void => {
    for (const s of [-1, 1]) p.part(c, () => {
      if (S?.limp) {
        p.curve(hx + s * 3, hy - 5, hx + s * 6, hy - 9 * g, hx + s * 8.5, hy - 4.5, 0.5, 0.5, c.o);
        p.oval(hx + s * 8.5, hy - 4, 2, 2, c.m);
      } else {
        const len = S?.under ? 8.5 : 12;
        p.line(hx + s * 3 - (S?.under ? 2.5 : 0), hy - 5, hx + s * 4.5 - (S?.under ? 4 : 0), hy - len * g, c.o);
        p.oval(hx + s * 4.5 - (S?.under ? 4 : 0), hy - (len + 0.5) * g, 2, 2, c.m);
      }
    });
    p.part(c, () => {
      p.limb(hx + 2, 54, hx, hy, 5, 7 * g, c.m);
      p.bevel(c);
    }, 'outer');
  };
  if (S?.under) headPart();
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
  if (!S?.under) headPart();
  if (S?.under) face(k, hx - 3, hy + 0.5, 2.5, 0.78);
  else face(k, hx, hy, 3.6, 0.82);
  top(k, sx, sy - 11 * g);
  extras(k, hx, hy, 7);
};

/** where a crab holds its claws (ArtRecipe.pose): [further out, higher] for the left and the right one */
const CRAB: Record<string, { L?: [number, number]; R?: [number, number]; jab?: boolean }> = {
  snip: { R: [0.5, 9], L: [1, -5] },
  guard: { L: [-2.5, 7.5], R: [-2.5, 5] },
  punch: { L: [6.5, -6], R: [-6, 5], jab: true },
};

/** wide and low with claws: crabs, scorpions, shrimp */
const crab: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const C = CRAB[k.a.pose ?? ''] ?? {};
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
  const claw = (s: number): void => {
    const o = (s < 0 ? C.L : C.R) ?? [0, 0];
    const jab = !!C.jab && s < 0;
    const big = (s === 1 ? 1.3 : 1) * (k.age === 3 ? 1.15 : 1) * (jab ? 1.25 : 1);
    const cx = 32 + s * (18 * g + o[0]);
    const cy = by - 12 * g - o[1];
    p.part(c, () => {
      p.limb(32 + s * 10 * g, by - 2, cx - s * 1, cy + 3 * g, 2.4, 2.4, c.m);
      p.bevel(c);
    });
    p.part(k.c2, () => {
      p.ball(cx, cy, 5.6 * g * big, 5.2 * g * big, k.c2);
      if (jab) p.poly([[cx, cy], [cx + s * 9 * g * big, cy - 3.5 * g], [cx + s * 9 * g * big, cy + 0.5]], 0);
      else p.poly([[cx, cy], [cx - s * 1, cy - 9 * g * big], [cx + s * 3.5, cy - 8 * g * big]], 0);
      if (k.age === 3) p.masked(() => p.oval(cx + s * 2, cy + 2, 1.5, 1.5, k.c3.m));
    });
    if (jab) whoosh(k, cx + s * (7 * g * big + 3), cy - 4, s * 4, 0, 3);
    else if (o[1] > 7) whoosh(k, cx + s * 7 * g, cy - 6 * g, s * 2, -2, 2);
  };
  // a claw held in close is in front of the shell, one held out is behind it
  for (const s of [-1, 1]) if (((s < 0 ? C.L : C.R)?.[0] ?? 0) >= -3) claw(s);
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
  for (const s of [-1, 1]) if (((s < 0 ? C.L : C.R)?.[0] ?? 0) < -3) claw(s);
  top(k, 32, by - 9 * g);
  extras(k, 32, by - 6, 13 * g);
};

/** how a column holds itself (ArtRecipe.pose) */
const COLUMN: Record<string, { lean?: number; lift?: number; arms?: 'hug' | 'cross' }> = {
  skip: { lean: 3.5, lift: 3 },
  doze: { lean: -4.5 },
  hug: { arms: 'hug' },
  cross: { arms: 'cross' },
};

/** a tall column: cacti, candles, pillars */
const column: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const C = COLUMN[k.a.pose ?? ''] ?? {};
  const lean = C.lean ?? 0;
  const D = [
    { w: 9, h: 23 },
    { w: 10, h: 31 },
    { w: 12, h: 40 },
  ][k.age - 1]!;
  const topY = 58 - D.h;
  shadow(k, D.w + 5 - (C.lift ? 2 : 0));
  p.lift = C.lift ?? 0;
  backBehind(k, 32 + lean * 0.5, 58 - D.h / 2, D.w, D.h / 2);
  if (k.m.has('arms') && C.arms !== 'cross') {
    for (const s of [-1, 1]) p.part(c, () => {
      if (C.arms === 'hug') {
        // thrown wide open
        const ay = topY + D.h * 0.56;
        p.limb(32 + s * D.w * 0.8, ay, 32 + s * (D.w + 8.5), ay - 6, 3.4, 3.6, c.m);
      } else {
        const ay = topY + D.h * (s === 1 ? 0.5 : 0.62);
        p.limb(32 + s * D.w * 0.8, ay, 32 + s * (D.w + 6.5), ay, 3.4, 3.4, c.m);
        p.limb(32 + s * (D.w + 6.5), ay, 32 + s * (D.w + 6.5), ay - 8 - k.age * 2.5, 3.4, 3.2, c.m);
        if (k.age === 3) p.limb(32 + s * (D.w + 6.5), ay - 4, 32 + s * (D.w + 12), ay - 9, 2.4, 2.2, c.m);
      }
      p.bevel(c);
    });
  }
  p.part(c, () => {
    p.limb(32, 58 - D.w, 32 + lean, topY + D.w, D.w, D.w, c.m);
    p.poly([[0, 59.2], [64, 59.2], [64, 64], [0, 64]], 0);
    p.bevel(c, 2);
    pattern(k, 32 + lean * 0.5, 58 - D.h * 0.45, D.w, D.h * 0.4);
    if (k.m.has('ribs') && !k.back) p.masked(() => {
      for (const dx of [-D.w * 0.5, D.w * 0.5]) p.line(32 + dx + lean, topY + 3, 32 + dx, 57, c.d);
      for (let y = topY + 4; y < 56; y += 5) {
        p.dot(32 - D.w + 1, y, WHITEC);
        p.dot(32 + D.w - 1, y + 2, WHITEC);
        p.dot(32, y + 3, WHITEC);
      }
    });
    if (k.m.has('drip') && !k.back) p.masked(() => {
      p.oval(32 + lean - D.w * 0.5, topY + 3, 2.6, 4.4, c.l);
      p.oval(32 + lean + D.w * 0.55, topY + 2, 2.2, 6.5, c.l);
      p.oval(32 + lean, topY + 1, D.w, 2.4, c.l);
    });
  });
  if (C.arms === 'cross') {
    // folded across its front
    const ay = topY + D.h * 0.58;
    p.part(c, () => {
      for (const s of [-1, 1]) p.ball(32 + s * (D.w + 0.5), ay - 1, 3.2, 3.6, c);
      p.limb(32 + D.w, ay, 32 - D.w * 0.45, ay + 4.5, 3, 2.8, c.m);
      p.bevel(c);
    });
    p.part(c, () => {
      p.limb(32 - D.w, ay, 32 + D.w * 0.45, ay + 4.5, 3, 2.8, c.m);
      p.bevel(c);
    });
  }
  const fy = k.age === 1 ? 0.42 : 0.3;
  face(k, 32 + lean * (1 - fy), topY + D.h * fy, Math.min(5.8, D.w * 0.52), k.age === 1 ? 1 : 0.95);
  top(k, 32 + lean, topY);
  if (C.lift) for (const s of [-1, 1]) whoosh(k, 32 + s * (D.w + 5), 52, 0, 3, 2);
  extras(k, 32 + lean, topY + 8, D.w);
  p.lift = 0;
};

/** blocky and broad: golems and other heavy things. Pose: lounge (sat down, legs out, in no hurry) */
const golem: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const g = [0.8, 1, 1.24][k.age - 1]!;
  const sit = k.a.pose === 'lounge';
  const ty = sit ? 58 - 10.5 * g : 44 - (k.age - 1) * 2.5;
  const hx = 32 + (sit ? 3 : 0);
  const hy = ty - 15 * g + (sit ? 1.5 : 0);
  shadow(k, (sit ? 19 : 15) * g);
  backBehind(k, 32, ty, 11 * g, 10 * g);
  const box = (x: number, y: number, w: number, h: number, r: Ramp, deco?: () => void): void => {
    p.part(r, () => {
      p.poly([[x - w + 2, y - h], [x + w - 2, y - h], [x + w, y - h + 2], [x + w, y + h - 2], [x + w - 2, y + h], [x - w + 2, y + h], [x - w, y + h - 2], [x - w, y - h + 2]], r.m);
      p.bevel(r, 2);
      if (deco) p.masked(deco);
    });
  };
  if (!sit) for (const s of [-1, 1]) box(32 + s * 6 * g, 55.5, 4.8 * g, 3.4, k.c2);
  for (const s of [-1, 1]) {
    const hand: [number, number] = sit ? [32 + s * 19 * g, 53.4] : [32 + s * 17.5 * g, ty + 8 * g];
    p.part(c, () => {
      p.limb(32 + s * 12 * g, ty - 7 * g, hand[0] - s * 0.5 * g, hand[1] - 3 * g, 4.2 * g, 4.6 * g, c.m);
      p.bevel(c, 2);
    });
    p.part(k.c2, () => {
      p.ball(hand[0], hand[1], 5.6 * g, 5.6 * g, k.c2);
      if (k.age >= 2) p.masked(() => p.line(hand[0] - 2.5 * g, hand[1] + 1 * g, hand[0] + 2.5 * g, hand[1] + 1 * g, k.c2.o));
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
  // sat down: the soles of both feet toward you
  if (sit) for (const s of [-1, 1]) box(32 + s * 6.5 * g, 55.2, 4.6 * g, 3.8, k.c2, () => p.oval(32 + s * 6.5 * g, 55.6, 2.2 * g, 1.6, k.c2.d));
  backOver(k, 32, ty, 11 * g, 10 * g);
  ears(k, hx, hy, 8.5 * g, 7 * g);
  box(hx, hy, 9 * g, 7.2 * g, c, () => {
    if (k.m.has('moss')) p.oval(hx - 4 * g, hy - 7 * g, 5, 2, hex('#58a048'));
  });
  face(k, hx, hy + 0.5, 4.4 * g, 0.9);
  top(k, hx, hy - 7.2 * g);
  extras(k, hx, hy, 9 * g);
};

/** what a little bug is doing (ArtRecipe.pose) */
const BUG: Record<string, { lift?: number; fists?: 'up' | 'in'; ball?: boolean; shake?: boolean }> = {
  tantrum: { lift: 4, fists: 'up', shake: true },
  push: { ball: true },
  scheme: { fists: 'in' },
};

/** head, body and six legs, seen from the front */
const bug: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const B = BUG[k.a.pose ?? ''] ?? {};
  const g = [0.85, 1.02, 1.2][k.age - 1]!;
  const cx = 32 + (B.ball ? 7 : 0);
  const ay = 51 - (k.age - 1) * 1.5;
  const hy = ay - 12.5 * g;
  shadow(k, 12 * g + (B.ball ? 7 : 0) - (B.lift ? 2 : 0));
  if (B.ball) {
    // the ball it has been rolling all day
    const bx = cx - 18.5 * g;
    p.part(BARK, () => {
      p.ball(bx, 58.6 - 8 * g, 8 * g, 8 * g, BARK);
      if (!k.small) p.masked(() => {
        for (const [dx, dy] of [[-3, -2], [2, 3], [3, -4], [-2, 4]] as [number, number][]) p.dot(bx + dx * g, 58.6 - 8 * g + dy * g, BARK.o);
      });
    });
  }
  p.lift = B.lift ?? 0;
  backBehind(k, cx, ay - 6 * g, 8 * g, 9 * g);
  const legs = k.m.has('eightlegs') ? 4 : 3;
  for (const s of [-1, 1]) p.part(null, () => {
    for (let i = 0; i < legs; i++) {
      const y0 = ay - 6 * g + i * 3.4 * g;
      if (i === 0 && B.fists === 'in') continue;
      if (i === 0 && B.fists === 'up') {
        // little fists in the air
        p.line(cx + s * 6 * g, y0, cx + s * 12.5 * g, y0 + 1 * g, c.o);
        p.line(cx + s * 12.5 * g, y0 + 1 * g, cx + s * 14 * g, y0 - 6.5 * g, c.o);
        p.oval(cx + s * 14 * g, y0 - 7.5 * g, 1.6, 1.6, c.o);
      } else if (B.ball && s < 0 && i < 2) {
        // both near legs braced against the ball
        p.line(cx - 6 * g, y0, cx - 11.5 * g, y0 - 3 * g + i * 2, c.o);
        p.line(cx - 6 * g, y0 + 1, cx - 11.5 * g, y0 - 2 * g + i * 2, c.o);
      } else {
        p.line(cx + s * 6 * g, y0, cx + s * (13 + i) * g, y0 - 2 * g, c.o);
        p.line(cx + s * (13 + i) * g, y0 - 2 * g, cx + s * (15 + i * 1.2) * g, Math.min(58, y0 + 6 * g), c.o);
      }
    }
  });
  if (k.a.tail === 'sting') {
    // the sting is under it, where a sting is
    p.part(hex('#605040'), () => p.poly([[cx - 2.4, ay + 6.5 * g], [cx + 2.4, ay + 6.5 * g], [cx + 0.6, ay + 6.5 * g + 6.5]], hex('#f4f0e0')));
  }
  p.part(c, () => {
    const r = k.m.has('twotone') ? k.c2 : c;
    p.ball(cx, ay, 9.5 * g, 8 * g, r);
    p.masked(() => {
      if (k.m.has('stripes')) for (let i = -1; i <= 1; i++) p.oval(cx, ay + i * 4 * g, 11 * g, 1.2, k.c2.d);
      if (k.m.has('ladybug')) {
        p.line(cx, ay - 8 * g, cx, ay + 8 * g, BLACK);
        for (const [dx, dy] of [[-4, -3], [4, -3], [-5, 3], [5, 3]] as [number, number][]) p.oval(cx + dx * g, ay + dy * g, 1.5, 1.5, BLACK);
      }
    });
  });
  if (!k.back && k.a.tail !== 'sting') tail(k, cx + 6 * g, ay);
  backOver(k, cx, ay, 9.5 * g, 8 * g);
  const saveM = k.m;
  k.m = new Set([...k.m].filter((x) => x !== 'stripes'));
  head(k, cx, hy, 9.5 * g, 8.5 * g);
  k.m = saveM;
  if (B.fists === 'in' && !k.back) p.part(null, () => {
    // front legs brought together under its chin
    for (const s of [-1, 1]) {
      p.line(cx + s * 7.5 * g, ay - 5 * g, cx + s * 4 * g, ay - 1.5 * g, c.o);
      p.line(cx + s * 4 * g, ay - 1.5 * g, cx + s * 1, ay - 4 * g, c.o);
    }
    p.oval(cx, ay - 4.2 * g, 1.6, 1.3, c.o);
  });
  if (B.shake) for (const s of [-1, 1]) whoosh(k, cx + s * (13 * g + 6), ay - 2, 0, 3, 2);
  extras(k, cx, hy, 9.5 * g);
  p.lift = 0;
};

// ------------------------------------------------------------------ grown forms

/**
 * How a four-legged Nixie is standing or moving (ArtRecipe.pose). hd moves the head; fn, ff, hn, hf are the near and
 * far front and hind feet as [forward (negative) or back, lifted].
 */
const QUAD: Record<string, { hd?: [number, number]; lift?: number; fn?: [number, number]; ff?: [number, number]; hn?: [number, number]; hf?: [number, number]; sit?: boolean; lie?: boolean; lines?: boolean }> = {
  stand: {},
  walk: { fn: [-3.5, 0], ff: [3, 0], hn: [3, 0], hf: [-3.5, 0] },
  run: { lift: 2.5, hd: [-1, 1], fn: [-8, 2], ff: [-5, 4], hn: [7, 3], hf: [9, 1], lines: true },
  paw: { hd: [0, -1], fn: [-5, 6], hf: [2, 0] },
  brace: { hd: [-1, 4], fn: [-5, 0], ff: [-2, 0], hn: [4, 0], hf: [6, 0] },
  prowl: { hd: [-3, 9], fn: [-5, 0], ff: [1, 3], hn: [-2, 0], hf: [4, 0] },
  proud: { hd: [2.5, -3.5], fn: [-1, 0], hn: [1.5, 0] },
  tall: { hd: [4.5, -8.5], fn: [-1, 0], hn: [1.5, 0] },
  charge: { lift: 1.5, hd: [-4, 10], fn: [-7, 2], ff: [-4, 4], hn: [6, 3], hf: [8, 1], lines: true },
  sit: { sit: true, hd: [2, -4] },
  lie: { lie: true, hd: [-1, 3] },
};

/** four legs, side-on, head to the left. Babies are simple; grown ones are proper beasts */
const quad: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const Q = QUAD[k.a.pose ?? 'stand'] ?? QUAD.stand!;
  const D0 = [
    { bx: 36, by: 48, brx: 11, bry: 8, hx: 23.5, hy: 39.5, hr: 11.5, leg: 2.9, top: 52 },
    { bx: 37.5, by: 43, brx: 13.5, bry: 9.5, hx: 21, hy: 31.5, hr: 10.5, leg: 3.3, top: 48 },
    { bx: 38, by: 38.5, brx: 16, bry: 11.5, hx: 17.5, hy: 23.5, hr: 10, leg: 4, top: 45 },
  ][k.age - 1]!;
  // lying down, the whole body comes to the ground
  const drop = Q.lie ? 58 - D0.by - D0.bry : 0;
  const D = { ...D0, by: D0.by + drop, hx: D0.hx + (Q.hd?.[0] ?? 0), hy: Math.max(D0.hr + 3, D0.hy + drop * 0.8 + (Q.hd?.[1] ?? 0)) };
  const sock = k.m.has('socks') ? pale(k.c2) : c;
  shadow(k, D.brx + 7 - (Q.lift ? 2 : 0));
  p.lift = Q.lift ?? 0;
  const tx = D.bx + D.brx * 0.8;
  const ty = D.by - 2 + (Q.sit ? 5 : 0);
  if (!k.back) {
    backBehind(k, D.bx, D.by - 1, D.brx * 0.85, D.bry);
    tail(k, tx, ty, k.age === 3 ? 1.1 : 1);
    ribbon(k, tx, ty);
  }
  const far = darker(c);
  const fx = D.bx - D.brx * 0.72;
  const hxx = D.bx + D.brx * 0.42;
  const leg = (x: number, top: number, at: [number, number] | undefined, r: Ramp, w: number, pawR: Ramp, claw: boolean): void => {
    const ex = x + (at?.[0] ?? 0);
    const ey = 55.5 - (at?.[1] ?? 0);
    p.part(c, () => {
      p.limb(x, top, ex, ey, w, w * 0.9, r.m);
      if (r === c) p.bevel(c);
    });
    paw(k, ex - 0.8, ey + 1.7, w + 0.9, 2.3, pawR, claw);
  };
  if (!Q.lie) {
    if (!Q.sit) leg(D.bx + D.brx * 0.62 + 1.5, D.top - 1, Q.hf, far, D.leg, far, false);
    leg(D.bx - D.brx * 0.5 + 2, D.top - 1 - (Q.sit ? 5 : 0), Q.ff, far, D.leg, far, false);
  }
  if (k.age >= 2) p.part(c, () => {
    p.limb(D.bx - D.brx * 0.62, D.by - D.bry * 0.25 - (Q.sit ? 5 : 0), D.hx + 4, D.hy + 4, D.bry * 0.78, D.hr * 0.62, c.m);
    p.bevel(c);
  }, 'outer');
  if (Q.sit) {
    // sitting: the chest up, the rump down
    p.part(c, () => {
      p.limb(D.bx + D.brx * 0.45, D.by + 3, D.bx - D.brx * 0.5, D.by - 5, D.bry, D.bry * 0.86, c.m);
      p.bevel(c, 2);
      pattern(k, D.bx, D.by - 1, D.brx, D.bry);
    });
    belly(k, D.bx - D.brx * 0.45, D.by + 1, D.brx * 0.45, D.bry * 0.7);
  } else {
    coat(k, D.bx, D.by, D.brx, D.bry, c);
    if (k.age === 3) coat(k, D.bx - D.brx * 0.6, D.by + 1, D.brx * 0.6, D.bry * 1.05, c, 'outer');
    belly(k, D.bx - 1, D.by + D.bry * 0.55, D.brx * 0.72, D.bry * 0.42);
  }
  backOver(k, D.bx, D.by, D.brx, D.bry);
  if (k.back) {
    backBehind(k, D.bx, D.by - 1, D.brx * 0.85, D.bry);
    tail(k, tx, ty);
  }
  const claw = k.age === 3 || k.a.arms === 'claw';
  if (Q.lie) {
    // legs folded under: a paw out in front, a haunch behind
    coat(k, hxx + 1, D.by + 2, D.brx * 0.42, D.bry * 0.72, c, 'outer', false);
    paw(k, hxx - 3, 57.4, D.leg + 1.6, 2.3, sock, claw);
    paw(k, fx - 4, 57.4, D.leg + 1.8, 2.3, sock, claw);
    paw(k, fx + 3, 57.6, D.leg + 1.4, 2.2, far);
  } else if (Q.sit) {
    coat(k, hxx + 1, 50.5, D.brx * 0.5, 7, c, 'outer', false);
    paw(k, hxx - 4, 57.3, D.leg + 2, 2.3, sock, claw);
    leg(fx + 1, D.top - 6, Q.fn, c, D.leg, sock, claw);
  } else {
    if (k.age === 3) coat(k, hxx + 1.5, D.by + 3.5, 6.8, 7.8, c, 'outer', false);
    leg(hxx, D.top - (k.age === 3 ? 3 : 0), Q.hn, c, D.leg * (k.age === 3 ? 1.15 : 1), sock, claw);
    leg(fx, D.top - (k.age === 3 ? 3 : 0), Q.fn, c, D.leg * (k.age === 3 ? 1.15 : 1), sock, claw);
  }
  if (k.m.has('ruff') || k.m.has('chestfur')) {
    p.part(k.c2, () => {
      const nx = D.hx + 4;
      const ny = D.hy + D.hr * 0.75;
      p.poly([[nx - 5, ny - 2], [nx + 7, ny - 3], [nx + 6, ny + 5], [nx + 3, ny + 3], [nx + 1, ny + 8], [nx - 1.5, ny + 4], [nx - 4, ny + 6]], k.c2.l);
    });
  }
  headSide(k, D.hx, D.hy, D.hr);
  if (Q.lines) whoosh(k, D.bx + D.brx + 9, D.by - 6, 5, 0, 3);
  extras(k, D.hx, D.hy, D.hr);
  p.lift = 0;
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
    const arm = k.a.arms ?? 'fist';
    if (k.a.pose === 'flex') {
      // both arms up, showing off
      p.part(c, () => {
        p.limb(sx, cy, sx + s * 5.5 * g, cy + 1.5 * g, 5 * g, 5.2 * g, c.m);
        p.limb(sx + s * 5.5 * g, cy + 1.5 * g, sx + s * 4.5 * g, cy - 9 * g, 5 * g, 4.4 * g, c.m);
        p.bevel(c, 2);
      });
      paw(k, sx + s * 4.5 * g, cy - 12.5 * g, 5.6 * g, 5.2 * g, k.m.has('socks') ? pale(k.c2) : c, arm === 'claw');
      continue;
    }
    p.part(c, () => {
      p.limb(sx + s * 1, cy + 2 * g, sx + s * 3.5 * g, cy + 12 * g, 5 * g, 5.4 * g, c.m);
      p.bevel(c, 2);
    });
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
    if (k.a.pose === 'cast' && s === 1) {
      // one hand up with a flame standing over it
      p.part(k.c2, () => {
        p.poly([[32 + 4 * g, wy - 8 * g], [32 + 8 * g, wy - 4 * g], [32 + 15 * g, wy - 9 * g], [32 + 12 * g, wy - 13 * g]], k.c2.m);
        p.bevel(k.c2);
      });
      p.part(c, () => p.ball(32 + 15 * g, wy - 13 * g, 2.2, 2.2, c));
      flame(k, 32 + 15.5 * g, wy - 15.5 * g, 3, 8, 1);
      continue;
    }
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

const PLANS: Record<string, Plan> = { pup, chibi, bird, blob, grub, squat, plant, float, fish, serpent, snail, crab, column, golem, bug, quad, brute, drake, raptor, naga, fae, mantis, kraken, treant, ...FINALS };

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
