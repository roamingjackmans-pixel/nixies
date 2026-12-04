// Bodies of the 1.1.0 Venom families: toxin, spores, acid, rot and nightshade. One body to a form, young ones included.
import { BLACK, WHITEC, hex, lighten, ramp, type Col, type Ramp } from '../raster';
import { face, paw, shadow, type K } from '../nixieparts';
import { arm, bend, claws, darker, eyeAt, fluff, pale, shape, type Plan } from './kit';
import { along, motes } from './nkit';

const RAD = Math.PI / 180;

/** a fin ray: a thin banded needle from (x0, y0) to a point at (x1, y1), with a drop of venom on the point */
function needle(k: K, r: Ramp, band: Ramp, tip: Ramp | null, x0: number, y0: number, x1: number, y1: number, w = 1.1): void {
  const p = k.p;
  const n = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = (-(y1 - y0) / n) * (w + 0.6);
  const ny = ((x1 - x0) / n) * (w + 0.6);
  p.part(r, () => {
    p.limb(x0, y0, x1, y1, w, 0.5, r.m);
    if (!k.small) p.masked(() => {
      for (const t of [0.34, 0.62]) {
        const x = x0 + (x1 - x0) * t;
        const y = y0 + (y1 - y0) * t;
        p.line(x - nx, y - ny, x + nx, y + ny, band.m);
      }
    });
  });
  if (tip && !k.small) p.part(null, () => p.dot(x1, y1, tip.m));
}

/**
 * a banner: a spine from (x0, y0) to (x1, y1) with a long flag of skin hanging off the side `side` of it (1 or -1),
 * banded, and a bead of venom at the top
 */
function banner(k: K, r: Ramp, band: Ramp, tip: Ramp, x0: number, y0: number, x1: number, y1: number, wide: number, side = 1): void {
  const p = k.p;
  const n = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = (-(y1 - y0) / n) * side;
  const ny = ((x1 - x0) / n) * side;
  const at = (t: number, off: number): [number, number] => [x0 + (x1 - x0) * t + nx * off, y0 + (y1 - y0) * t + ny * off];
  shape(k, r, [at(0, -1), at(1, -0.4), at(1, 0.4), at(0.86, wide * 0.8), at(0.72, wide * 0.55), at(0.58, wide), at(0.42, wide * 0.7), at(0.26, wide * 0.9), at(0, 1.4)], () => {
    if (k.small) return;
    for (const t of [0.32, 0.54, 0.76]) p.poly([at(t, -1.5), at(t + 0.08, -1.5), at(t + 0.08, wide + 1), at(t, wide + 1)], band.m);
    p.line(x0, y0, x1, y1, r.l);
  });
  p.part(tip, () => p.ball(x1, y1, 1.6, 1.6, tip));
}

/**
 * a webbed fin opened like a fan from (bx, by): n rays between the angles a0 and a1 (degrees, 0 = right, 90 = down),
 * each len(angle) long, the web scalloped between them and banded; a bead of venom on every ray when tip is given
 */
function fan(k: K, r: Ramp, band: Ramp, tip: Ramp | null, bx: number, by: number, a0: number, a1: number, n: number, len: (deg: number) => number, dip = 0.78): void {
  const p = k.p;
  const at = (deg: number, f: number): [number, number] => [bx + Math.cos(deg * RAD) * len(deg) * f, by + Math.sin(deg * RAD) * len(deg) * f];
  const degs: number[] = [];
  for (let i = 0; i < n; i++) degs.push(a0 + ((a1 - a0) * i) / (n - 1));
  const pts: [number, number][] = [[bx, by]];
  degs.forEach((d, i) => {
    pts.push(at(d, 1));
    if (i < n - 1) pts.push(at((d + degs[i + 1]!) / 2, dip));
  });
  shape(k, r, pts, () => {
    if (k.small) return;
    // the rays are the warning colour, and the web between them is dotted with it
    for (let i = 0; i < n - 1; i++) {
      const [x, y] = at((degs[i]! + degs[i + 1]!) / 2, 0.52);
      p.dot(x, y, band.m);
    }
    for (const d of degs) {
      const [x, y] = at(d, 1);
      p.line(bx, by, x, y, band.m);
    }
  });
  if (tip) for (const d of degs) {
    const [x, y] = at(d, 1);
    p.part(tip, () => p.ball(x, y, 1.5, 1.5, tip));
  }
}

/** Barbfry: a finger of a fish with every spine it owns stood on end, trying to pass for a sea urchin */
const barbfry: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const red = k.c2;
  const tip = k.c3;
  shadow(k, 9);
  // the tail, flicked up
  shape(k, c, [[39, 40], [48, 31.5], [50.5, 36.5], [47.5, 39], [50.5, 43], [46.5, 46.5]], () => {
    p.line(41, 39.5, 49, 33, red.m);
    p.line(42, 41, 49, 44.5, red.m);
  });
  // spines along the back, bristling
  for (const [x0, x1, y1] of [[24, 18.5, 25], [28, 25.5, 21.5], [32, 33, 20.5], [36, 40, 22.5], [39, 45.5, 27]] as [number, number, number][])
    needle(k, c, red, tip, x0, 34, x1, y1, 1.2);
  p.part(c, () => {
    p.ball(31, 40, 10.4, 8, c);
    p.masked(() => {
      for (const x of [31.5, 36, 40]) p.poly([[x, 31], [x + 2, 31], [x + 0.8, 49], [x - 1.2, 49]], red.m);
      if (!k.back) p.oval(25, 45.5, 6, 2.6, c.l);
    });
  });
  // the near fin, spread as wide as it goes
  fan(k, c, red, null, 30, 43, 55, 150, 4, () => 10.5, 0.7);
  if (!k.back && !k.small) p.part(null, () => p.line(21, 43.5, 23.5, 43, c.o));
  eyeAt(k, 25.5, 38, 'big', 1);
};

/** Venomfin: seen head on, adrift with every needle spread: there is no side of it that is safe to touch */
const venomfin: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const red = k.c2;
  const tip = k.c3;
  const far = darker(c);
  const cx = 32;
  const cy = 38;
  shadow(k, 15);
  const ray = (deg: number, r0: number, r1: number, col: Ramp, w = 1.1): void => {
    const a = deg * RAD;
    needle(k, col, red, tip, cx + Math.sin(a) * r0, cy - Math.cos(a) * r0, cx + Math.sin(a) * r1, cy - Math.cos(a) * r1, w);
  };
  // the web between the roots of the rays
  const web = (a0: number, a1: number, r: number, col: Ramp): void => {
    const pts: [number, number][] = [[cx, cy]];
    for (let i = 0; i <= 8; i++) {
      const t = (a0 + ((a1 - a0) * i) / 8) * RAD;
      const rr = i % 2 ? r * 0.82 : r;
      pts.push([cx + Math.sin(t) * rr, cy - Math.cos(t) * rr]);
    }
    shape(k, col, pts);
  };
  // the fin along its back stands straight up behind the head
  web(-36, 36, 14, darker(red));
  for (const d of [-36, -18, 0, 18, 36]) ray(d, 8, d === 0 ? 22 : 20, far);
  // the side fins, opened like two hands
  for (const s of [-1, 1]) {
    web(s * 58, s * 146, 14.5, red);
    for (const d of [58, 80, 102, 124, 146]) ray(s * d, 8, d === 102 ? 22 : 20, c);
  }
  // two more under the chin
  for (const s of [-1, 1]) ray(s * 166, 8, 18.5, far);
  p.part(c, () => {
    p.ball(cx, cy, 10.4, 11, c);
    if (!k.back) p.masked(() => {
      // the warning stripes run through the eyes and meet under the mouth
      for (const s of [-1, 1]) {
        p.poly([[cx + s * 4, cy - 12], [cx + s * 6.2, cy - 12], [cx + s * 6.6, cy - 3], [cx + s * 4.6, cy - 3]], red.m);
        p.poly([[cx + s * 9, cy - 3], [cx + s * 11, cy - 3], [cx + s * 6, cy + 11], [cx + s * 4, cy + 10]], red.m);
      }
      p.poly([[cx - 1, cy - 12], [cx + 1, cy - 12], [cx + 0.8, cy - 5], [cx - 0.8, cy - 5]], red.m);
    });
    else p.masked(() => {
      for (const dx of [-7, -2.5, 2.5, 7]) p.poly([[cx + dx - 1, cy - 12], [cx + dx + 1, cy - 12], [cx + dx + 1, cy + 12], [cx + dx - 1, cy + 12]], red.m);
    });
  });
  if (k.back) return;
  // a wide mouth, turned down
  p.part(null, () => {
    p.line(cx - 4, cy + 7.4, cx - 2.4, cy + 6, BLACK);
    p.line(cx - 2.4, cy + 6, cx + 2.4, cy + 6, BLACK);
    p.line(cx + 2.4, cy + 6, cx + 4, cy + 7.4, BLACK);
  });
  eyeAt(k, cx - 5.2, cy - 1.5, 'slit', 0.95, true);
  eyeAt(k, cx + 5.2, cy - 1.5, 'slit', 0.95);
};

/** Scourgefin: hangs nose down in a slow wheel of its own banners, and lets them trail where they will */
const scourgefin: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const red = k.c2;
  const tip = k.c3;
  shadow(k, 20);
  // the far side fin shows ahead of the chin
  fan(k, far, red, null, 22, 40, 128, 186, 3, () => 15, 0.84);
  // the tail
  fan(k, c, red, null, 44, 37, -40, 44, 4, () => 16, 0.74);
  // the banners of its back, tallest in the middle, each with its flag let out behind it
  for (const [x0, x1, y1, wd] of [[41, 57, 15, 4], [37, 49.5, 7, 4.6], [33, 40, 3, 5], [28.5, 29.5, 2.5, 5], [24, 19, 5, 4.6], [20, 9, 12, 4]] as [number, number, number, number][])
    banner(k, c, red, tip, x0, 29, x1, y1, wd, 1);
  p.part(c, () => {
    p.limb(24, 35, 43, 36.5, 9.4, 4.4, c.m);
    p.ball(20.5, 36, 8.6, 8.6, c);
    p.bevel(c, 2);
    p.masked(() => {
      for (const [x, w] of [[24.5, 2.6], [30, 2.8], [35.5, 2.4], [40, 2]] as [number, number][]) p.poly([[x, 22], [x + w, 22], [x + w - 1.6, 48], [x - 1.6, 48]], red.m);
      if (!k.back) {
        p.poly([[17.6, 37], [20, 37], [18.4, 45], [16.4, 45]], red.m);
        p.oval(13.5, 41.5, 4.6, 2.6, c.l);
      }
    });
  });
  // the near side fin: let down like a curtain to the sea floor
  fan(k, c, red, tip, 29, 41, 22, 152, 6, (d) => Math.min(22, 16.4 / Math.max(0.3, Math.sin(d * RAD))), 0.82);
  if (k.back) return;
  // a soft horn over the eye, and the mouth
  needle(k, c, red, tip, 17.5, 28.5, 11.5, 19.5, 1.3);
  p.part(null, () => {
    p.line(11.6, 40.4, 14, 39.2, c.o);
    p.line(14, 39.2, 16.5, 39.4, c.o);
  });
  eyeAt(k, 17.5, 33.5, 'slit', 1.05);
};

/** a mushroom: a stem from (x0, y0) up to a domed cap at (x1, y1), with spots on the cap and gills showing under it */
function shroom(k: K, stem: Ramp, cap: Ramp, x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, spot?: Col, gill?: Col, w = 1.2): void {
  const p = k.p;
  p.part(stem, () => {
    p.limb(x0, y0, x1, y1, w + 0.4, w, stem.m);
    p.bevel(stem);
  });
  const rim = y1 + ry * 0.3;
  p.part(cap, () => {
    p.ball(x1, y1, rx, ry, cap);
    p.poly([[x1 - rx - 1, rim], [x1 + rx + 1, rim], [x1 + rx + 1, y1 + ry + 2], [x1 - rx - 1, y1 + ry + 2]], 0);
    p.masked(() => {
      if (gill !== undefined) p.line(x1 - rx + 1, rim - 1, x1 + rx - 1, rim - 1, gill);
      if (spot === undefined || k.small) return;
      p.oval(x1 - rx * 0.42, y1 - ry * 0.3, rx * 0.2, ry * 0.2, spot);
      p.oval(x1 + rx * 0.3, y1 - ry * 0.55, rx * 0.16, ry * 0.18, spot);
      if (rx >= 4.5) p.oval(x1 + rx * 0.55, y1 - ry * 0.05, rx * 0.14, ry * 0.16, spot);
    });
  });
}

/** a newt's hand, flat on the ground with the fingers spread */
function splay(k: K, r: Ramp, x: number, y: number, dir: number, len = 3): void {
  const p = k.p;
  p.part(r, () => {
    p.ball(x, y, 1.8, 1.5, r);
    if (k.small) {
      p.limb(x, y, x + dir * len * 0.8, y + 0.6, 1, 0.8, r.m);
      return;
    }
    for (const [dx, dy] of [[1, -0.9], [1.15, 0.3], [0.7, 1.3]] as [number, number][]) p.limb(x, y, x + dir * dx * len, y + dy * len * 0.55, 0.8, 0.6, r.m);
  });
}

/** a fallen leaf, spotted and curling */
function leaf(k: K, x: number, y: number, dir: number): void {
  if (k.small) return;
  const p = k.p;
  const r = ramp('#b0a048');
  p.part(r, () => {
    p.poly([[x - dir * 5, y + 0.6], [x - dir * 1.5, y - 2], [x + dir * 3.5, y - 1.6], [x + dir * 5.5, y - 3.4], [x + dir * 4.6, y + 0.6], [x, y + 1.6]], r.m);
    p.masked(() => {
      p.dot(x - dir * 1.5, y - 0.4, hex('#5a3820'));
      p.dot(x + dir * 1.6, y, hex('#5a3820'));
      p.dot(x + dir * 3.4, y - 1.2, hex('#5a3820'));
      p.line(x + dir * 4, y - 2.4, x + dir * 5.2, y - 3, r.d);
    });
  });
}

/** Sporeling: sits up and reaches a careful hand toward the mushroom growing out of its own neck */
const sporeling: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const pk = k.c3;
  shadow(k, 12);
  bend(k, c, 36, 54, 52, 61, 49.5, 48, 3.2, 1.1);
  const mush = (): void => shroom(k, w, w, 35.5, 35, 39.5, 26, 6.6, 5.4, pk.m, pk.d, 1.3);
  if (!k.back) mush();
  p.part(c, () => {
    p.ball(32, 50.5, 8, 7.4, c);
    if (!k.back) p.masked(() => p.oval(32, 52.5, 5, 5.4, w.m));
  });
  for (const s of [-1, 1]) splay(k, c, 32 + s * 6, 57.2, s, 2.6);
  // one hand up, not quite touching
  arm(k, c, 39, 47, 44.5, 37.5, 1.7, 1.4);
  if (!k.small) p.part(c, () => {
    for (const [dx, dy] of [[-1.6, -2], [0.2, -2.6], [1.8, -1.6]] as [number, number][]) p.limb(44.5, 37.5, 44.5 + dx, 37.5 + dy, 0.8, 0.6, c.m);
  });
  p.part(c, () => {
    p.ball(30.5, 40.4, 11.4, 7, c);
    if (!k.back) p.masked(() => p.oval(30.5, 46, 7.4, 2.6, w.m));
    else if (!k.small) p.masked(() => {
      for (const y of [37, 40.5, 44]) p.dot(30.5, y, c.d);
    });
  });
  if (k.back) mush();
  if (!k.back && !k.small) p.part(null, () => {
    p.line(26, 44.2, 28, 45.2, BLACK);
    p.line(28, 45.2, 33, 45.2, BLACK);
    p.line(33, 45.2, 35, 44.2, BLACK);
  });
  face(k, 30.5, 39.8, 6.6, 0.95, -99);
};

/** Blightnewt: stops in the middle of a step with one hand in the air, looking at the leaf it has just spoiled */
const blightnewt: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const pk = k.c3;
  shadow(k, 21);
  leaf(k, 11, 57.6, -1);
  leaf(k, 55, 58, 1);
  // the tail is carried high and curls over at the end
  p.part(c, () => {
    p.curve(44, 47.5, 62, 51, 56.5, 33, 4.6, 2.6, c.m);
    p.curve(56.5, 33, 53.5, 23, 46.5, 27, 2.6, 1.5, c.m);
    p.curve(46.5, 27, 43, 30.5, 47, 33, 1.5, 0.8, c.m);
    p.bevel(c);
  });
  // the hand it has lifted, and has not yet dared to put down
  arm(k, far, 21, 49, 13.5, 51.5, 2, 1.6);
  if (!k.small) p.part(far, () => {
    for (const [dx, dy] of [[-2.8, -0.4], [-2.6, 1.4], [-1.2, 2.6]] as [number, number][]) p.limb(13.5, 51.5, 13.5 + dx, 51.5 + dy, 0.8, 0.6, far.m);
  });
  arm(k, far, 40, 50, 37.5, 55.5, 2.4, 1.9);
  splay(k, far, 37, 57.3, -1, 2.6);
  p.part(c, () => {
    p.limb(24.5, 45, 43, 47, 7, 6, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      if (!k.back) p.oval(33, 53.5, 12, 2.6, w.m);
      if (k.small) return;
      // the folds along a newt's flank, and the blight coming out on its skin
      for (const x of [28, 32, 36, 40]) p.line(x, 46, x - 0.6, 51, c.d);
      for (const [x, y] of [[26, 42.5], [34.5, 43.5], [41, 45]] as [number, number][]) p.oval(x, y, 1.6, 1.3, pk.m);
    });
  });
  // what grows on its back
  shroom(k, w, w, 30, 40, 28.5, 33.5, 3.6, 3.2, pk.m, pk.d, 0.9);
  shroom(k, w, w, 36, 40.5, 36.5, 28, 5.6, 4.8, pk.m, pk.d, 1.2);
  shroom(k, w, w, 41.5, 42, 43.5, 36, 3.4, 3, pk.m, pk.d, 0.9);
  arm(k, c, 42, 50.5, 45.5, 55.5, 2.6, 2);
  splay(k, c, 45.5, 57.3, -1, 2.8);
  arm(k, c, 25.5, 50, 26.5, 55.5, 2.4, 1.9);
  splay(k, c, 26, 57.3, -1, 2.8);
  // head hung low
  p.part(c, () => {
    p.ball(19, 43, 5.6, 5.4, c);
    p.ball(13, 41.5, 6.6, 5.6, c);
    if (!k.back) p.masked(() => p.oval(12, 46.4, 5.6, 1.8, w.m));
  });
  if (!k.back && !k.small) p.part(null, () => {
    p.line(7, 44.4, 11, 45, c.o);
    p.line(11, 45, 14, 44.2, c.o);
    p.dot(7.4, 41, c.o);
  });
  eyeAt(k, 13.6, 40.6, 'tired', 0.85);
};

/** Miasmanewt: lies where it has lain for a century, the forest growing on its back and breathing through it */
const miasmanewt: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const v = k.c3;
  const haze: Ramp = { ...pale(v), o: v.d };
  shadow(k, 27);
  // the cloud the grove breathes out
  fluff(k, haze, [[11, 15, 4.6], [6.5, 10, 3.4], [15, 9, 3.6], [10, 5, 2.4]]);
  fluff(k, haze, [[53, 13, 4.6], [58, 8, 3.2], [49, 7, 3.4], [55, 3.5, 2.2]]);
  fluff(k, haze, [[32, 5, 3.4], [27.5, 3.5, 2.2], [36.5, 3, 2]]);
  bend(k, c, 45, 47, 67, 50, 52, 57.2, 4.6, 1.3);
  // the back row of the grove
  shroom(k, far, w, 23, 27, 20.5, 14.5, 5.6, 4.6, v.m, v.m, 1.3);
  shroom(k, far, w, 42, 27, 44.5, 13, 6, 5, v.m, v.m, 1.3);
  p.part(c, () => {
    p.ball(32, 36.5, 18, 13.5, c);
    if (!k.small) p.masked(() => {
      for (const [x, y] of [[20, 33], [27, 37], [44, 35], [38, 30], [17, 39], [47, 40]] as [number, number][]) p.oval(x, y, 1.3, 1, w.d);
    });
  });
  shroom(k, w, v, 32, 27, 32, 17.5, 9, 6.4, haze.l, haze.l, 1.8);
  shroom(k, w, w, 17.5, 33, 14.5, 26.5, 4.2, 3.6, v.m, v.m, 1);
  shroom(k, w, w, 47.5, 33, 50.5, 27, 4.2, 3.6, v.m, v.m, 1);
  shroom(k, w, v, 25, 32, 24, 27.5, 3, 2.6, undefined, haze.l, 0.8);
  shroom(k, w, v, 39.5, 32.5, 40.5, 28, 3, 2.6, undefined, haze.l, 0.8);
  for (const s of [-1, 1]) {
    arm(k, c, 32 + s * 15, 47, 32 + s * 22.5, 54.5, 4, 3.2);
    splay(k, c, 32 + s * 23.5, 57, s, 3.4);
  }
  if (k.back) {
    // from behind: the root of the tail and the spine under the grove
    if (!k.small) p.part(null, () => {
      for (const y of [41, 44.5, 48]) p.line(30, y, 34, y, c.d);
    });
    motes(k, haze.l, [[20, 4], [44, 3], [4, 18], [60, 16], [26, 10]]);
    return;
  }
  p.part(c, () => {
    p.ball(32, 47.5, 15.6, 8.8, c);
    p.masked(() => {
      p.oval(32, 55.5, 12.5, 3.6, w.m);
      if (k.small) return;
      for (const [x, y] of [[24, 41.5], [39, 41], [31, 40.5]] as [number, number][]) p.oval(x, y, 1.2, 0.9, w.d);
    });
  });
  p.part(null, () => {
    p.line(19, 50.4, 24, 52, c.o);
    p.line(24, 52, 40, 52, c.o);
    p.line(40, 52, 45, 50.4, c.o);
    if (k.small) return;
    p.dot(29.5, 48.5, c.o);
    p.dot(34.5, 48.5, c.o);
  });
  face(k, 32, 45.5, 9.5, 1, -99);
  motes(k, haze.l, [[20, 4], [44, 3], [4, 18], [60, 16], [26, 10]]);
};

/** n points evenly spaced along a smooth line through pts: [x, y, and the direction (dx, dy) the line is going there] */
function trail(pts: [number, number][], n: number): [number, number, number, number][] {
  const P = (i: number): [number, number] => pts[Math.max(0, Math.min(pts.length - 1, i))]!;
  const fine: [number, number][] = [];
  for (let i = 0; i < pts.length - 1; i++)
    for (let j = 0; j < 12; j++) {
      const t = j / 12;
      const a = P(i - 1);
      const b = P(i);
      const c = P(i + 1);
      const d = P(i + 2);
      const f = (q: 0 | 1): number => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
      fine.push([f(0), f(1)]);
    }
  fine.push(P(pts.length - 1));
  const len = [0];
  for (let i = 1; i < fine.length; i++) len.push(len[i - 1]! + Math.hypot(fine[i]![0] - fine[i - 1]![0], fine[i]![1] - fine[i - 1]![1]));
  const total = len[len.length - 1]!;
  const out: [number, number, number, number][] = [];
  let j = 1;
  for (let i = 0; i < n; i++) {
    const s = (total * i) / (n - 1);
    while (j < fine.length - 1 && len[j]! < s) j++;
    const a = fine[j - 1]!;
    const b = fine[j]!;
    const u = (s - len[j - 1]!) / (len[j]! - len[j - 1]! || 1);
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const m = Math.hypot(dx, dy) || 1;
    out.push([a[0] + dx * u, a[1] + dy * u, dx / m, dy / m]);
  }
  return out;
}

/** a drop of acid hanging at (x, y) */
function drop(k: K, r: Ramp, x: number, y: number): void {
  if (k.small) return;
  k.p.part(null, () => {
    k.p.dot(x, y, r.l);
    k.p.dot(x, y + 1, r.m);
  });
}

/** Etchling: has looked up from its writing, front half in the air, feelers out, to see who is reading */
const etchling: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const acid = k.c3;
  shadow(k, 15);
  // the line it has etched so far
  if (!k.small) p.part(null, () => {
    const pts: [number, number][] = [[40, 59.6], [45, 58.4], [49, 60.4], [53, 58.6], [56.5, 60.6], [60, 58.8], [63, 60]];
    for (let i = 1; i < pts.length; i++) p.line(pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], acid.l);
    p.dot(58, 57, acid.m);
    p.dot(47, 61.4, acid.m);
  });
  const segs = trail([[52.5, 50.5], [43, 51.4], [34, 50.6], [27, 47], [23.5, 40.5], [22, 33]], 7);
  // two tail feelers
  p.part(far, () => {
    p.limb(54, 49.5, 59.5, 45.5, 0.9, 0.6, far.m);
    p.limb(54.5, 51.5, 60.5, 52, 0.9, 0.6, far.m);
  });
  segs.forEach(([x, y, tx, ty], i) => {
    if (i === segs.length - 1) return;
    const up = i >= 3;
    // a leg on each side: down to the stone, or held out in front where it has reared up
    for (const s of [0.6, -0.6]) {
      const r = s > 0 ? far : c;
      const ex = up ? x - 6.4 : x + s * 4 - 2.4;
      const ey = up ? y + 2.6 + s * 2 : 58.2;
      p.part(r, () => p.limb(x - (up ? 2 : 0), y + (up ? 0.6 : 2), ex, ey, 0.9, 0.6, r.m));
      if (s < 0 || up) drop(k, acid, ex, ey);
    }
  });
  segs.forEach(([x, y], i) => {
    if (i === segs.length - 1) return;
    const r = i === 0 ? 3.4 : 4.3;
    p.part(c, () => {
      p.ball(x, y, r, r, c);
      if (!k.back) p.masked(() => {
        if (i >= 3) p.oval(x - 3.2, y + 0.6, 2.4, 3.6, w.m);
        else p.oval(x, y + 3.4, 3.6, 1.6, w.m);
      });
    });
  });
  // feelers, then the head
  p.part(far, () => {
    p.curve(19, 27, 14, 19, 7.5, 20.5, 0.9, 0.6, far.m);
    p.curve(23, 26, 22, 16, 15.5, 12.5, 0.9, 0.6, far.m);
  });
  p.part(c, () => p.ball(21, 31, 6.4, 6, c));
  if (k.back) return;
  // two small fangs, already wet
  for (const [x, y] of [[16.5, 35.5], [20, 36.5]] as [number, number][]) {
    p.part(w, () => p.poly([[x - 1.2, y - 1], [x + 1.2, y - 1], [x - 0.6, y + 2.6]], w.m));
    drop(k, acid, x - 0.6, y + 3);
  }
  eyeAt(k, 18.4, 30, 'bead', 1.15);
};

/** Vitriopede: reared up out of its own coils with the jaws open, every one of its forty feet dripping */
const vitriopede: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const acid = k.c3;
  shadow(k, 27);
  const segs = trail([[59, 45], [52, 51.5], [36, 52.5], [20, 51], [9, 44], [11, 33.5], [25, 29.5], [40, 30.5], [52, 24.5], [50, 14], [40, 9.5], [31, 12.5]], 22);
  const last = segs.length - 1;
  // the last pair of legs trails behind
  p.part(far, () => {
    p.limb(59.5, 44, 63, 37.5, 1, 0.6, far.m);
    p.limb(60, 46, 63.4, 50, 1, 0.6, far.m);
  });
  // forty legs: one pair to a ring
  for (let i = 1; i < last; i++) {
    const [x, y, tx, ty] = segs[i]!;
    for (const s of [-1, 1]) {
      const nx = -ty * s;
      const ny = tx * s;
      const ex = x + nx * 6.4 - tx * 1.6;
      const ey = Math.min(58.6, y + ny * 6.4 - ty * 1.6);
      p.part(far, () => p.limb(x + nx * 2, y + ny * 2, ex, ey, 0.9, 0.6, far.m));
      drop(k, acid, ex, ey);
    }
  }
  for (let i = 0; i < last; i++) {
    const [x, y] = segs[i]!;
    const r = Math.min(4.3, 2.8 + i * 0.45);
    // where it has reared up, the pale underside faces us
    const under = !k.back && i >= 12;
    p.part(c, () => {
      p.ball(x, y, r, r, c);
      p.masked(() => {
        if (under) p.oval(x, y, r * 0.62, r * 0.62, w.m);
        else if (!k.small) p.dot(x, y - 0.6, acid.m);
      });
    });
  }
  // feelers, then the head
  p.part(far, () => {
    p.curve(27.5, 9, 22, 2, 14, 5, 0.9, 0.6, far.m);
    p.curve(34, 8, 38, 1.5, 46.5, 3, 0.9, 0.6, far.m);
  });
  const red = ramp('#b86030');
  if (!k.back) {
    // the poison claws under the head
    for (const s of [-1, 1]) {
      bend(k, red, 31 + s * 4.6, 14.5, 31 + s * 10, 18.5, 31 + s * 4.4, 23, 1.6, 0.6);
      drop(k, acid, 31 + s * 4.4, 24);
    }
  }
  p.part(red, () => p.ball(31, 12.5, 6.2, 5.6, red));
  if (k.back) return;
  p.part(null, () => {
    for (const s of [-1, 1]) {
      p.oval(31 + s * 3, 12.4, 1.8, 2, BLACK);
      p.oval(31 + s * 3, 12.6, 1, 1.2, acid.l);
      if (!k.small) p.line(31 + s * 5.2, 9.4, 31 + s * 1.4, 10.8, BLACK);
    }
  });
};

/** Mirekomodo: walking, head low, tongue out for the scent, in no hurry at all; the swamp comes along on its back */
const mirekomodo: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const moss = k.c3;
  const mud = ramp('#4a4030');
  shadow(k, 29);
  // the tail swings out behind, clear of the ground
  bend(k, c, 45, 43, 57, 33, 62.5, 47, 5.6, 1.2);
  if (!k.small) fluff(k, moss, [[51.5, 36.6, 1.9], [55.5, 37.4, 1.5]], 'outer');
  // far legs: the front one is in the air, coming forward
  arm(k, far, 23, 46, 15.5, 51.5, 3.2, 2.6);
  paw(k, 13, 53.5, 3.4, 2, mud);
  arm(k, far, 42, 47, 39.5, 55, 3.4, 2.8);
  paw(k, 38.5, 57.3, 4, 2.1, mud);
  p.part(c, () => {
    p.limb(25, 41, 44, 42.5, 9.6, 7.6, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      if (!k.back) p.oval(34, 51, 14, 3, w.m);
      if (k.small) return;
      // scales, and the moss hanging down its sides
      for (let y = 37; y < 49; y += 3.4) for (let x = 19 + (Math.round(y) % 2) * 2.5; x < 52; x += 5) p.dot(x, y, c.d);
      for (const [x, d] of [[22, 5], [26.5, 8], [31, 4.5], [35.5, 7.5], [40, 4], [44.5, 6]] as [number, number][]) p.poly([[x - 2.2, 31], [x + 2.2, 31], [x + 0.4, 33 + d], [x - 0.6, 33 + d]], moss.d);
    });
  });
  // the swamp growing along its spine
  fluff(k, moss, [[21.5, 33.4, 2.6], [25.5, 31.6, 3.1], [30.5, 31.2, 2.7], [35, 32, 2.9], [39.5, 33, 2.5], [43.5, 34.6, 2.3]], 'outer');
  // mire running off its belly
  if (!k.small) p.part(null, () => {
    for (const [x, d] of [[30, 3], [34.5, 4.5], [38, 2.5]] as [number, number][]) {
      p.line(x, 51.5, x, 51.5 + d, mud.d);
      p.dot(x, 52.5 + d, mud.m);
    }
  });
  // near legs, caked to the elbow
  arm(k, c, 27, 46.5, 29, 51.5, 3.8, 3.2);
  arm(k, mud, 29, 51.5, 27.5, 55.5, 3.1, 2.8);
  paw(k, 25.5, 57.3, 4.6, 2.2, mud);
  claws(k, 22, 57.6, -1, 0.1, 1.3, 3);
  arm(k, c, 44, 46.5, 48.5, 51, 4, 3.2);
  arm(k, mud, 48.5, 51, 49.5, 55.5, 3.1, 2.8);
  paw(k, 48, 57.3, 4.6, 2.2, mud);
  claws(k, 44.5, 57.6, -1, 0.1, 1.3, 3);
  // neck and head, carried below the shoulders
  arm(k, c, 21, 40.5, 13, 43.5, 6.6, 5, 'outer');
  if (!k.back) {
    // the tongue, forked, tasting which way it went
    p.part(null, () => {
      const t = hex('#e0a830');
      p.line(5, 49, 3, 49.6, t);
      p.line(3, 49.6, 2, 52, t);
      if (k.small) return;
      p.line(2, 52, 0.8, 54.4, t);
      p.line(2, 52, 3.4, 54.6, t);
    });
  }
  arm(k, c, 13, 48, 4.5, 49.6, 2.4, 1.6);
  p.part(c, () => {
    p.ball(13.5, 43, 5.8, 5, c);
    p.limb(12, 43.6, 4.6, 45.6, 4, 2.7, c.m);
    p.bevel(c);
    if (!k.small) p.masked(() => {
      p.dot(3.4, 44.4, BLACK);
      p.line(16, 46, 18.5, 49, c.d);
      p.line(19, 44, 21, 48, c.d);
    });
  });
  if (!k.back && !k.small) {
    // what its bite leaves behind
    p.part(null, () => {
      p.line(8, 48.4, 8, 51, moss.l);
      p.dot(8, 52.4, moss.m);
      p.line(11.5, 48.6, 11.5, 50, moss.l);
    });
  }
  eyeAt(k, 13.4, 41.6, 'slit', 0.7);
};

/** Gloamloris: both arms raised over its head, slowly, the way a loris does before it bites; nightshade grows from its back */
const gloamloris: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const berry = ramp('#3a2058');
  const leafR = ramp('#4a7850');
  const bloom = k.c3;
  shadow(k, 17);
  // a spray of nightshade: a stem from (x0, y0) arching over to (x1, y1), with leaves, and berries hanging at the end
  const spray = (s: number, x0: number, y0: number, mx: number, my: number, x1: number, y1: number, fruit: number): void => {
    const X = (x: number): number => 32 + s * (x - 32);
    p.part(leafR, () => p.curve(X(x0), y0, X(mx), my, X(x1), y1, 0.9, 0.7, leafR.d));
    for (const t of [0.35, 0.62, 0.86]) {
      const [x, y] = along(x0, y0, mx, my, x1, y1, t);
      const up = t === 0.62 ? 1 : -1;
      shape(k, leafR, [[X(x - 1), y], [X(x + 1.5), y - 4.6 * up], [X(x + 5), y - 4.2 * up], [X(x + 3.6), y - 0.6 * up]], () => p.line(X(x), y, X(x + 4), y - 3.6 * up, leafR.d));
    }
    for (let i = 0; i < fruit; i++) {
      const bx = X(x1 + (i - (fruit - 1) / 2) * 3.6);
      const by = y1 + 3 + (i % 2) * 2.4;
      if (!k.small) p.part(null, () => p.line(X(x1), y1, bx, by - 1.5, leafR.d));
      p.part(berry, () => {
        p.ball(bx, by, 2.1, 2.1, berry);
        if (!k.small) p.dot(bx - 0.8, by - 0.9, WHITEC);
      });
    }
  };
  spray(1, 40, 42, 55, 22, 57, 36, 3);
  spray(-1, 40, 44, 53, 30, 56, 45, 2);
  // one flower still open
  p.part(bloom, () => {
    for (const [dx, dy] of [[0, -2.2], [2.1, -0.6], [1.3, 1.9], [-1.3, 1.9], [-2.1, -0.6]] as [number, number][]) p.ball(11.5 + dx, 31 + dy, 1.5, 1.5, bloom);
    p.masked(() => p.oval(11.5, 31, 1.1, 1.1, hex('#f8d848')));
  });
  // sat back on its haunches
  for (const s of [-1, 1]) {
    p.part(c, () => p.ball(32 + s * 10.5, 50, 5.6, 6, c));
    paw(k, 32 + s * 9.5, 57, 4.4, 2.2, far);
  }
  p.part(c, () => {
    p.ball(32, 46, 10.6, 11, c);
    p.masked(() => {
      if (!k.back) p.oval(32, 47.5, 6.6, 8, w.m);
      // the dark stripe every loris has down its back
      else p.poly([[31, 34], [33, 34], [33, 57], [31, 57]], c.d);
    });
  });
  // small round ears, then the head
  for (const s of [-1, 1]) p.part(c, () => {
    p.ball(32 + s * 10, 19.5, 3, 3, c);
    if (!k.back) p.masked(() => p.oval(32 + s * 10, 19.8, 1.5, 1.5, w.d));
  });
  p.part(c, () => {
    p.ball(32, 27.5, 11.6, 10, c);
    p.masked(() => {
      if (k.back) {
        p.poly([[31, 17], [33, 17], [33, 38], [31, 38]], c.d);
        return;
      }
      // a pale blaze between the eyes, dark rings round them
      p.oval(32, 32.5, 5, 4.6, w.m);
      p.poly([[30.6, 18], [33.4, 18], [33.8, 31], [30.2, 31]], w.m);
      for (const s of [-1, 1]) {
        p.oval(32 + s * 5.6, 27.5, 5.2, 5.6, far.d);
        p.poly([[32 + s * 3.6, 23.5], [32 + s * 8, 23.5], [32 + s * 6.6, 17], [32 + s * 5, 17]], far.d);
      }
    });
  });
  // the arms go up outside the ears and the hands meet over its head
  for (const s of [-1, 1]) {
    p.part(c, () => {
      p.limb(32 + s * 9.5, 38.5, 32 + s * 17.5, 24, 2.9, 2.5, c.m);
      p.limb(32 + s * 17.5, 24, 32 + s * 4.5, 10, 2.5, 2.1, c.m);
      p.bevel(c);
      // the gland inside the elbow, where the poison is made
      if (!k.back) p.masked(() => p.oval(32 + s * 15.6, 25, 1.5, 1.8, bloom.m));
    });
  }
  p.part(c, () => {
    p.ball(29.8, 9, 3, 2.7, c);
    p.ball(34.2, 9, 3, 2.7, c);
    if (!k.small) p.masked(() => {
      for (const x of [28.4, 30.4, 33.6, 35.6]) p.line(x, 8.4, x, 11, c.d);
    });
  });
  if (k.back) return;
  p.part(null, () => {
    for (const s of [-1, 1]) {
      const ex = 32 + s * 5.6;
      const ey = 27.5;
      p.oval(ex, ey, 4.3, 4.6, BLACK);
      p.oval(ex, ey, 3.5, 3.8, k.eyeCol);
      if (!k.small) p.oval(ex, ey + 1.6, 2.6, 1.6, lighten(k.eyeCol, 0.4));
      p.oval(ex, ey, 1.5, 2.3, BLACK);
      if (k.small) continue;
      p.oval(ex - 1.5, ey - 1.8, 1, 1, WHITEC);
    }
    p.oval(32, 33, 1.5, 1.1, BLACK);
    if (k.small) return;
    p.dot(32, 34.6, BLACK);
    p.dot(31, 35.4, BLACK);
    p.dot(33, 35.4, BLACK);
  });
};

export const N_VENOM: Record<string, Plan> = { barbfry, venomfin, scourgefin, sporeling, blightnewt, miasmanewt, etchling, vitriopede, mirekomodo, gloamloris };
