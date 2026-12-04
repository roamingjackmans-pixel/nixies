// Bodies of the 1.1.0 Saboteur families: omen, frost, drought, the deep and eclipse.
import { BLACK, WHITEC, hex, mix, ramp, rgb, type Ramp } from '../raster';
import { paw, shadow, type K } from '../nixieparts';
import { arm, bend, darker, eyeAt, fluff, pale, shape, type Plan } from './kit';
import { motes, teeth } from './nkit';

const CRACK = hex('#6a5038');

/** a bird's leg from (x0, y0) to a foot of three toes at (x1, y1); dir is the way the toes point */
function birdleg(k: K, r: Ramp, x0: number, y0: number, x1: number, y1: number, dir = -1, w = 1.2): void {
  const p = k.p;
  p.part(r, () => {
    p.limb(x0, y0, x1, y1, w, w * 0.85, r.m);
    p.limb(x1, y1, x1 + 3.4 * dir, y1 + 1, w * 0.8, 0.6, r.m);
    p.limb(x1, y1, x1 - 2.2 * dir, y1 + 1, w * 0.7, 0.6, r.m);
    if (!k.small) p.limb(x1, y1, x1 + 1.2 * dir, y1 + 1.5, w * 0.7, 0.6, r.m);
  });
}

/** an eye that is fixed on something: a ring of colour and a small pupil pulled toward (dx, dy) */
function stare(k: K, x: number, y: number, r: number, dx = 0, dy = 0): void {
  if (k.back) return;
  const p = k.p;
  p.part(null, () => {
    p.oval(x, y, r, r * 1.08, BLACK);
    if (k.small) {
      p.dot(x, y, k.eyeCol);
      return;
    }
    p.oval(x, y, r - 0.9, r * 1.08 - 0.9, k.eyeCol);
    p.oval(x + dx, y + dy, r * 0.42, r * 0.46, BLACK);
    p.dot(x + dx - 1, y + dy - 1.2, WHITEC);
  });
}

/** the mark all its line carries: an eye that is not an eye */
function omenEye(k: K, x: number, y: number, rx: number, ry: number): void {
  const p = k.p;
  const c = k.c3;
  p.oval(x, y, rx, ry, c.d);
  p.oval(x, y, rx - 0.9, ry - 0.8, c.l);
  p.oval(x, y, Math.max(0.6, rx * 0.36), Math.max(0.6, ry - 0.8), BLACK);
}

/** split ground: thin dark lines [x0, y0, x1, y1] (never on the icon) */
function cracks(k: K, lines: [number, number, number, number][]): void {
  if (k.small) return;
  k.p.part(null, () => {
    for (const [a, b, d, e] of lines) k.p.line(a, b, d, e, CRACK);
  });
}

/** Omenling: stopped in the middle of a step with its head on one side, staring at one spot on the ground */
const omenling: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const horn = pale(k.c2);
  shadow(k, 11);
  shape(k, far, [[38, 49], [48.5, 50.5], [47.5, 55.5], [40, 55]]);
  birdleg(k, horn, 29, 54, 27.5, 57, -1, 1.1);
  birdleg(k, horn, 36.5, 54, 38, 57, 1, 1.1);
  p.part(c, () => {
    p.ball(33, 49.5, 8.6, 7.4, c);
    if (!k.back) p.masked(() => {
      p.oval(31.5, 51.5, 5.4, 4.6, k.c2.d);
      p.oval(32.6, 52.8, 4.2, 3.4, c.l);
    });
  });
  shape(k, c, [[25.8, 44.5], [22, 49.5], [23.6, 55], [27, 52]]);
  shape(k, c, [[40.4, 44.5], [44.6, 49.5], [42.6, 55.5], [39, 52]]);
  // down that has not settled yet
  shape(k, c, [[32.5, 29.5], [36, 23.5], [37.5, 30]]);
  shape(k, c, [[36, 30.5], [42, 26], [40.4, 33]]);
  p.part(c, () => {
    p.ball(31, 37, 10.4, 9.2, c);
    if (!k.back && !k.small) p.masked(() => p.poly([[31.8, 28.4], [33.4, 30.4], [31.8, 32.6], [30.2, 30.4]], k.c3.m));
  });
  if (!k.back) shape(k, horn, [[27.6, 40.6], [33.4, 39.4], [30, 47]], () => p.line(28.6, 42.2, 32, 41.6, horn.o));
  stare(k, 25.4, 37.6, 4, -0.6, 1);
  stare(k, 36.4, 35.4, 4, -0.6, 1);
};

/** Hexcrow: bows low to lay one feather on the ground, tail fanned up behind it */
const hexcrow: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const horn = k.c2;
  const sheen = mix(c.l, k.c3.m, 0.35);
  shadow(k, 18);
  // the tail, fanned, with the marks on it
  shape(k, far, [[42, 37], [52, 20.5], [56.5, 21], [56.5, 25.5], [60.5, 27], [59, 31.5], [61.5, 34.5], [57, 38], [46, 43]], () => {
    p.line(44, 38, 54, 22, c.l);
    p.line(45.5, 39.5, 58, 28.5, c.l);
    p.line(46, 41.5, 59, 35, c.l);
    if (k.small) return;
    omenEye(k, 53.6, 25, 1.9, 1.6);
    omenEye(k, 56.4, 30.6, 1.9, 1.6);
    omenEye(k, 56.6, 35.4, 1.9, 1.5);
  });
  birdleg(k, darker(horn), 35, 46, 37, 57, -1, 1.2);
  p.part(c, () => {
    p.limb(27, 42.5, 42, 40, 7.6, 5.8, c.m);
    p.bevel(c, 2);
  });
  birdleg(k, horn, 28.5, 47, 26, 57, -1, 1.3);
  // the folded wing
  shape(k, c, [[24.5, 37], [34, 32.5], [46, 34.5], [56, 42.5], [47.5, 42.5], [50, 46], [41, 44.5], [31, 46.5]], () => {
    p.line(27, 39.5, 44, 37.5, sheen);
    p.line(31, 43, 47, 41, sheen);
    p.line(36, 36, 53, 41.5, c.l);
  });
  // neck and head, down
  arm(k, c, 26, 40.5, 20, 42.5, 5.6, 4.8, 'outer');
  shape(k, c, [[20.5, 46], [23, 52.5], [25.5, 46]]);
  shape(k, c, [[24, 46.5], [27.5, 51.5], [28.5, 45.5]]);
  if (!k.back) {
    // the feather it is leaving
    shape(k, c, [[5.6, 47.5], [8.4, 51], [7.6, 55.5], [4, 60], [2.2, 55.5], [3, 51]], () => {
      p.poly([[1, 54.5], [10, 54.5], [8, 60.5], [2, 60.5]], k.c3.m);
      p.line(5.6, 48.5, 4.4, 59, k.c3.l);
    });
    shape(k, horn, [[14, 40], [4.4, 46.8], [5.6, 49.4], [15, 46.5]], () => p.line(6.5, 47.4, 13.5, 44, horn.o));
  }
  p.part(c, () => p.ball(17.4, 42.6, 5.8, 5.4, c));
  eyeAt(k, 16.6, 41.4, 'slit', 0.74);
  motes(k, k.c3.l, [[11, 56], [12.5, 52.5], [10.5, 59.5]]);
};

/**
 * Dirgeraven: stands with its wings hung open like a cloak and its head thrown back, and calls: three notes go out
 */
const dirgeraven: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const horn = k.c2;
  const hx = k.c3;
  const sheen = mix(c.l, hx.m, 0.4);
  shadow(k, 23);
  shape(k, far, [[31, 48], [42, 48], [41, 57.5], [36.5, 60], [32, 57.5]], () => p.line(36.5, 50, 36.5, 59, c.m));
  birdleg(k, horn, 32, 50, 30, 57, -1, 1.5);
  birdleg(k, horn, 41, 50, 43, 57, 1, 1.5);
  // a wing: long feathers, a row of shorter ones over their roots, and the shoulder; `up` lifts the wrist
  const wing = (s: number, cx: number, up: number, tips: [number, number, number][]): void => {
    const X = (d: number): number => cx + s * d;
    for (const [rx, tx, ty] of tips)
      shape(k, c, [[X(rx - 2.6), 36 - up * 0.4], [X(rx + 2.6), 36 - up * 0.4], [X(tx + 2.2), ty - 5], [X(tx), ty], [X(tx - 2), ty - 5]], () => {
        if (!k.small) p.poly([[X(tx - 4), ty - 4.5], [X(tx + 4), ty - 4.5], [X(tx + 4), ty + 1], [X(tx - 4), ty + 1]], hx.d);
      });
    for (const [x, y] of [[22, 40], [17.5, 42.5], [12.5, 44], [7.5, 44], [3, 42.5]] as [number, number][]) {
      const yy = y - up * (x / 22) * 0.7;
      shape(k, c, [[X(x - 3.2), 30 - up * 0.5], [X(x + 3.2), 30 - up * 0.5], [X(x + 2.6), yy - 2.5], [X(x), yy], [X(x - 2.6), yy - 2.5]]);
    }
    shape(k, c, [[X(-1), 27], [X(7), 22 - up * 0.6], [X(16.5), 21 - up], [X(22.5), 25 - up * 0.6], [X(26), 33 - up * 0.3], [X(24), 36.5 - up * 0.3], [X(12), 34 - up * 0.3], [X(-1), 35]], () => {
      p.line(X(1), 28.5, X(7.5), 23.6 - up * 0.6, sheen);
      p.line(X(7.5), 23.6 - up * 0.6, X(16.5), 22.6 - up, sheen);
    }, 'full', 2);
  };
  wing(-1, 31, 0, [[23, 25.5, 51], [18, 21.5, 56], [12.5, 16, 58], [7, 10, 56.5], [2.5, 5, 51.5]]);
  wing(1, 41, 7, [[21, 22, 49], [16.5, 18.5, 54.5], [11.5, 13.5, 57.5], [6.5, 8.5, 56.5], [2.5, 4.5, 51.5]]);
  p.part(c, () => {
    p.ball(36.5, 40, 8.4, 11.5, c);
    if (!k.back && !k.small) p.masked(() => {
      for (const [x, y] of [[33, 36], [37, 38.5], [32.5, 42], [36.5, 44.5], [34, 48]] as [number, number][]) p.poly([[x - 1.4, y - 1.6], [x + 1.4, y - 1.6], [x, y + 2]], c.l);
    });
  });
  // the neck stretched up, shaggy at the throat
  arm(k, c, 35, 31, 31.5, 21, 5.8, 5, 'outer');
  shape(k, c, [[28.5, 22], [23, 27], [30, 27]]);
  shape(k, c, [[29, 26.5], [24.5, 32.5], [32, 31]]);
  shape(k, c, [[30.5, 31], [28, 37.5], [35, 35]]);
  // the open bill and what is in it
  p.part(hx.o, () => p.poly([[26, 13], [15, 8], [15.5, 15.5], [25.5, 20]], hx.m));
  shape(k, horn, [[28, 9.5], [21, 5], [12.5, 4.2], [11.5, 6.4], [15.5, 8.6], [25, 15]], () => p.line(14, 5.6, 24, 9.6, horn.l));
  shape(k, horn, [[25, 17.5], [15.5, 14.4], [13.5, 16], [16, 18.6], [25.5, 22]]);
  p.part(c, () => p.ball(30, 16.5, 6.6, 6.2, c));
  eyeAt(k, 28.4, 14.4, 'fierce', 0.78);
  // the call
  if (!k.small) p.part(null, () => {
    for (const [r, col] of [[3.5, hx.l], [4.2, hx.l], [7, hx.m], [7.7, hx.m], [10.5, hx.d], [11.2, hx.d]] as [number, number][]) {
      let px = 0;
      let py = 0;
      for (let i = 0; i <= 8; i++) {
        const a = ((150 + i * 10.5) * Math.PI) / 180;
        const x = 12.5 + Math.cos(a) * r;
        const y = 10 + Math.sin(a) * r;
        if (i) p.line(px, py, x, y, col);
        px = x;
        py = y;
      }
    }
  });
};

/** Winterwidow: reared up on six legs with the front pair raised like ice picks, in the middle of its own frost */
const winterwidow: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const ice = pale(k.c2);
  const red = k.c3;
  shadow(k, 25);
  // the web: threads of frost behind it
  if (!k.small) p.part(null, () => {
    for (const [x, y] of [[1, 3], [32, -2], [63, 3], [-2, 30], [66, 30]] as [number, number][]) p.line(32, 24, x, y, k.c2.d);
    for (const r of [14, 23]) {
      const ring: [number, number][] = [[32 - r * 1.25, 24 + r * 0.25], [32 - r * 0.9, 24 - r * 0.62], [32, 24 - r * 0.86], [32 + r * 0.9, 24 - r * 0.62], [32 + r * 1.25, 24 + r * 0.25]];
      for (let i = 1; i < ring.length; i++) p.line(ring[i - 1]![0], ring[i - 1]![1], ring[i]![0], ring[i]![1], k.c2.d);
    }
  });
  // a leg: hip, a knee rimed with frost, and a point
  const leg = (s: number, hx: number, hy: number, kx: number, ky: number, fx: number, fy: number, r: Ramp): void => {
    p.part(r, () => {
      p.limb(32 + s * hx, hy, 32 + s * kx, ky, 1.7, 1.4, r.m);
      p.limb(32 + s * kx, ky, 32 + s * fx, fy, 1.4, 0.7, r.m);
      p.bevel(r);
    });
    p.part(ice, () => p.ball(32 + s * kx, ky, 1.8, 1.7, ice));
  };
  for (const s of [-1, 1]) {
    leg(s, 4, 46, 9.5, 49, 11.5, 58.6, far);
    leg(s, 5, 45, 16, 41, 20.5, 58.6, far);
  }
  const abdomen = (): void => p.part(c, () => {
    p.ball(32, 23.5, 13.6, 12.6, c);
    p.masked(() => {
      // frost lies on the top of it, and runs down in points
      p.oval(32, 12, 12.5, 4.6, ice.m);
      for (const [x, d] of [[22, 5], [27, 7.5], [32, 5.5], [37, 8], [42, 5]] as [number, number][]) p.poly([[x - 2.6, 13], [x + 2.6, 13], [x, 13 + d]], ice.m);
      // the hourglass
      p.poly([[27.5, 21.5], [36.5, 21.5], [32, 27]], red.m);
      p.poly([[32, 27], [36.5, 32.5], [27.5, 32.5]], red.m);
      p.line(28.5, 22, 35.5, 22, red.l);
    });
  });
  const thorax = (): void => p.part(c, () => {
    p.ball(32, 44.5, 8.2, 7, c);
    p.masked(() => p.oval(32, 39.5, 6, 2, ice.m));
  });
  if (k.back) {
    thorax();
    abdomen();
  } else {
    abdomen();
    thorax();
  }
  for (const s of [-1, 1]) {
    leg(s, 6, 45, 21.5, 36, 28.5, 58.6, c);
    // the front pair, raised
    leg(s, 6, 42.5, 20.5, 27, 26.5, 7.5, c);
  }
  if (k.back) return;
  // fangs of ice, and too many eyes
  for (const s of [-1, 1]) shape(k, ice, [[32 + s * 1, 48.5], [32 + s * 4, 48.5], [32 + s * 2, 54.5]]);
  p.part(null, () => {
    for (const s of [-1, 1]) {
      p.oval(32 + s * 3.2, 43.6, 2.1, 2.3, BLACK);
      p.oval(32 + s * 3.2, 43.8, 1.3, 1.5, red.m);
      p.dot(32 + s * 3.2 - 0.6, 43, WHITEC);
      if (k.small) continue;
      p.dot(32 + s * 6, 41.4, red.m);
      p.dot(32 + s * 1.4, 40.6, red.m);
    }
  });
  motes(k, WHITEC, [[9, 20], [55, 16], [13, 44], [51, 47], [44, 3], [20, 4]]);
};

/** Chillspin: lets itself down head first on its first thread, legs out to feel for the cold */
const chillspin: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const ice = pale(k.c2);
  const blue = k.c3;
  shadow(k, 9);
  // the thread, beaded with frost
  p.part(null, () => {
    p.line(32, 1, 32, 26, k.c2.d);
    if (k.small) return;
    for (const y of [5, 12, 19]) p.dot(32, y, WHITEC);
  });
  const leg = (s: number, hx: number, hy: number, kx: number, ky: number, fx: number, fy: number, r: Ramp): void =>
    p.part(r, () => {
      p.limb(32 + s * hx, hy, 32 + s * kx, ky, 1.5, 1.2, r.m);
      p.limb(32 + s * kx, ky, 32 + s * fx, fy, 1.2, 0.7, r.m);
      p.bevel(r);
    });
  for (const s of [-1, 1]) {
    // the hind pair holds the thread
    leg(s, 3, 42, 10, 31.5, 2, 22.5, far);
    leg(s, 4, 43, 13.5, 37.5, 18, 29, far);
  }
  p.part(c, () => {
    p.ball(32, 33.5, 8.8, 8.2, c);
    p.masked(() => {
      p.oval(32, 26.5, 8, 3, ice.m);
      for (const [x, d] of [[26.5, 3], [32, 4.4], [37.5, 3]] as [number, number][]) p.poly([[x - 2.2, 28], [x + 2.2, 28], [x, 28 + d]], ice.m);
      if (k.small) return;
      // a first fern of frost
      p.line(32, 33, 32, 40, blue.m);
      p.line(28.6, 34.5, 32, 37.5, blue.m);
      p.line(35.4, 34.5, 32, 37.5, blue.m);
      p.dot(32, 33, blue.l);
    });
  });
  for (const s of [-1, 1]) {
    leg(s, 4.5, 45, 13, 44, 17.5, 51, c);
    leg(s, 3.5, 47.5, 9, 51.5, 6, 57, c);
  }
  p.part(c, () => p.ball(32, 45.5, 6.6, 6, c));
  if (k.back) return;
  for (const s of [-1, 1]) shape(k, ice, [[32 + s * 0.8, 50.5], [32 + s * 3, 50.5], [32 + s * 1.6, 54]]);
  eyeAt(k, 28.8, 46.6, 'bead', 1.1);
  eyeAt(k, 35.2, 46.6, 'bead', 1.1);
  if (!k.small) p.part(null, () => {
    p.dot(26.8, 42.8, k.eyeCol);
    p.dot(37.2, 42.8, k.eyeCol);
  });
};

/** Frostweaver: up on its hind legs at the corner of its web, drawing a new thread of ice across a gap */
const frostweaver: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const ice = pale(k.c2);
  const deep = k.c3;
  const red = ramp(k.eyeCol);
  shadow(k, 20);
  // the corner of the web
  if (!k.small) p.part(null, () => {
    const hub: [number, number] = [1, 3];
    const ends: [number, number][] = [[33, 1], [29, 14.5], [19, 25], [6, 31]];
    for (const [x, y] of ends) p.line(hub[0], hub[1], x, y, k.c2.d);
    for (const t of [0.42, 0.74])
      for (let i = 1; i < ends.length; i++) {
        if (t > 0.7 && i === 2) continue;
        const a = ends[i - 1]!;
        const b = ends[i]!;
        p.line(hub[0] + (a[0] - hub[0]) * t, hub[1] + (a[1] - hub[1]) * t, hub[0] + (b[0] - hub[0]) * t, hub[1] + (b[1] - hub[1]) * t, k.c2.d);
      }
  });
  const leg = (hx: number, hy: number, kx: number, ky: number, fx: number, fy: number, r: Ramp): void => {
    p.part(r, () => {
      p.limb(hx, hy, kx, ky, 1.6, 1.3, r.m);
      p.limb(kx, ky, fx, fy, 1.3, 0.7, r.m);
      p.bevel(r);
    });
    p.part(ice, () => p.ball(kx, ky, 1.7, 1.6, ice));
  };
  leg(29, 37, 30.5, 25.5, 23, 12, far);
  leg(30, 43, 28.5, 50, 27.5, 58.6, far);
  leg(32, 43, 36, 51, 37.5, 58.6, far);
  // shards of ice stand on its back
  for (const [x, y, tx, ty] of [[39, 33, 36.5, 20.5], [45.5, 31.5, 47.5, 17], [51.5, 34, 57.5, 23.5]] as [number, number, number, number][])
    shape(k, ice, [[x - 2.6, y + 2], [x + 2.6, y + 2], [tx, ty]], () => p.line(x - 0.6, y + 1, tx, ty + 2, WHITEC));
  p.part(c, () => {
    p.ball(45, 40.5, 11.2, 9.4, c);
    p.masked(() => {
      p.oval(44.5, 32.5, 10.5, 3.4, ice.m);
      for (const [x, d] of [[36.5, 4], [41.5, 6], [47, 4.5], [52.5, 5.5]] as [number, number][]) p.poly([[x - 2.6, 34], [x + 2.6, 34], [x, 34 + d]], ice.m);
      // half of the mark its kind ends up with
      p.poly([[40.5, 41], [48.5, 41], [44.5, 46.5]], red.m);
      p.line(41.5, 41.4, 47.5, 41.4, red.l);
    });
  });
  p.part(c, () => {
    p.ball(30, 40.5, 6.4, 5.6, c);
    p.masked(() => p.oval(30, 36.2, 5, 1.8, ice.m));
  });
  p.part(deep, () => p.ball(22.6, 43, 4.6, 4.2, c));
  // the thread it is laying, across the gap in the outer round
  if (!k.small) {
    p.part(deep.o, () => p.line(22.5, 11, 14.5, 19.5, WHITEC));
    p.part(null, () => {
      p.dot(20, 15, WHITEC);
      p.dot(17, 18.4, WHITEC);
    });
  }
  leg(28, 37, 24.5, 27, 14.5, 19.5, c);
  leg(26.5, 38, 16.5, 31.5, 11.5, 26.5, c);
  leg(31, 44.5, 25.5, 50.5, 21, 58.6, c);
  leg(33.5, 44.5, 40, 51.5, 45.5, 58.6, c);
  if (k.back) return;
  shape(k, ice, [[18.6, 45.4], [21.4, 46.2], [19, 50.6]]);
  p.part(null, () => {
    p.oval(21.2, 42.2, 2.1, 2.3, BLACK);
    p.oval(21.2, 42.4, 1.3, 1.5, red.m);
    p.dot(20.6, 41.6, WHITEC);
    if (k.small) return;
    p.dot(24.4, 40.2, red.m);
    p.dot(18.8, 44, red.m);
  });
  motes(k, WHITEC, [[8, 40], [56, 12], [60, 44], [4, 50]]);
};

/** Parchick: sits on cracked ground with its wings hung away from its sides, bill open to the sky, waiting it out */
const parchick: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const skin = k.c3;
  const horn = ramp('#5c4a40');
  const bill = ramp('#b8a488');
  shadow(k, 14);
  cracks(k, [[13, 59.5, 19, 60.6], [19, 60.6, 24, 59.4], [19, 60.6, 21, 61.4], [44, 60.4, 51, 59.4], [51, 59.4, 56, 60.6], [51, 59.4, 53, 57.8]]);
  shape(k, far, [[42, 46], [51, 49.5], [54.5, 57], [48, 55], [43, 54]]);
  birdleg(k, horn, 33, 55, 31, 57.2, -1, 1.2);
  birdleg(k, horn, 41, 55, 42.5, 57.2, 1, 1.2);
  p.part(c, () => {
    p.ball(38, 48.5, 9.6, 8.6, c);
    p.masked(() => {
      if (!k.back) p.oval(32.5, 51, 5.5, 5, w.m);
      if (k.small) return;
      // its down has dried into plates, like the mud
      for (const [a, b, d, e] of [[38, 41, 41, 45.5], [41, 45.5, 46, 44], [41, 45.5, 40, 50.5], [40, 50.5, 45, 53], [40, 50.5, 36.5, 53.5], [46, 44, 47.5, 49]] as [number, number, number, number][]) p.line(a, b, d, e, c.d);
    });
  });
  // the near wing, held off the body to cool
  shape(k, c, [[33.5, 43.5], [27.5, 49], [24, 57.5], [28.5, 55.5], [30.5, 58.5], [34.5, 54.5], [37.5, 49.5]], () => {
    p.line(32.5, 46, 26.5, 55.5, c.d);
    p.line(35, 48, 31, 56.5, c.d);
  });
  // the ruff, and a bare head on top of it
  fluff(k, w, [[30.5, 41.5, 4.2], [27, 43.5, 3.2], [34, 40, 3.4]]);
  shape(k, w, [[26, 28], [29.5, 22.5], [30, 29]]);
  shape(k, w, [[29, 28.5], [34, 24.5], [32.5, 31]]);
  if (!k.back) {
    p.part(horn.o, () => p.poly([[21, 33.5], [14.5, 31.5], [15, 36], [21, 38]], ramp('#a03838').m));
    shape(k, bill, [[22.5, 31], [15.5, 27.5], [12, 28.6], [12.2, 32.4], [14, 31.2], [20.5, 34.5]], () => p.poly([[11, 27.5], [14.5, 27.5], [14.5, 33], [11, 33]], horn.m));
    shape(k, bill, [[21, 36.5], [15, 35.5], [14, 37], [20.5, 39.5]]);
  }
  p.part(skin, () => {
    p.ball(26, 34.5, 6.8, 6.4, skin);
    if (!k.small && !k.back) p.masked(() => p.line(27.5, 39.5, 31.5, 37.5, skin.d));
  });
  eyeAt(k, 25, 32.4, 'big', 0.82);
  motes(k, w.d, [[8, 44], [56, 40], [59, 51], [6, 53]]);
};

/**
 * Droughtwing: hunched on dead ground, one wing folded into a hump higher than its head and the other half lifted,
 * bare neck hung low, watching something weaken
 */
const droughtwing: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const skin = k.c3;
  const horn = ramp('#5a4a40');
  const bill = ramp('#b8a488');
  shadow(k, 25);
  cracks(k, [[5, 59.6, 12, 60.6], [12, 60.6, 17, 59.4], [12, 60.6, 13.5, 61.4], [17, 59.4, 24, 60.8], [47, 60.6, 53, 59.4], [53, 59.4, 60, 60.4], [53, 59.4, 55, 57.6], [28, 61, 34, 60], [34, 60, 41, 61]]);
  // the far wing, half lifted behind its back
  shape(k, far, [[42, 30], [47, 14], [54.5, 4.5], [60, 6], [58.5, 12], [62, 15.5], [59, 21], [62, 26], [58, 30], [60, 36], [50, 38]], () => {
    p.line(45, 29, 56, 8, far.o);
    p.line(48, 32, 60, 17, far.o);
    p.line(50, 35, 60, 28, far.o);
  });
  shape(k, far, [[50, 46], [61, 52], [59.5, 57.5], [51, 54.5]]);
  birdleg(k, darker(horn), 43.5, 52, 45, 57, -1, 1.6);
  p.part(c, () => {
    p.ball(40, 40, 13, 12.4, c);
    if (!k.back) p.masked(() => p.oval(31, 44.5, 5.5, 7.5, c.l));
  });
  fluff(k, w, [[35.5, 51, 4.4], [37, 54, 2.8]]);
  birdleg(k, horn, 35.5, 54.5, 33.5, 57, -1, 1.7);
  // the near wing, folded: dried and split like the ground, the long feathers hanging past its tail
  shape(k, c, [[29.5, 31], [33, 20.5], [40, 15.5], [47.5, 17], [53, 23.5], [57, 33], [61, 46], [60.5, 54], [57, 49.5], [56, 55.5], [52.5, 49.5], [50.5, 54], [47.5, 47.5], [40, 46.5], [33, 42]], () => {
    p.poly([[30.5, 31], [34, 22], [40, 17.5], [46.5, 19], [50.5, 25], [46, 33], [37, 38.5]], c.l);
    if (k.small) return;
    p.line(46, 33, 59.5, 51, c.d);
    p.line(43, 36, 55.5, 52, c.d);
    p.line(40, 38.5, 50.5, 51, c.d);
    p.line(50.5, 25, 60, 45, c.d);
    for (const [a, b, d, e] of [[35, 23, 38.5, 26.5], [38.5, 26.5, 36.5, 31.5], [38.5, 26.5, 43.5, 25], [43.5, 25, 45.5, 20], [43.5, 25, 46.5, 29.5], [36.5, 31.5, 39.5, 35.5], [36.5, 31.5, 32.5, 33], [40.5, 18.5, 39, 22.5]] as [number, number, number, number][]) p.line(a, b, d, e, c.d);
  }, 'full', 2);
  // the ruff, and the neck out of it
  fluff(k, w, [[28.5, 31, 5], [25, 34, 3.8], [31.5, 27, 4], [28, 36.5, 3.6]]);
  p.part(skin, () => {
    p.curve(25.5, 31.5, 14.5, 26.5, 13.5, 37.5, 3.9, 3.3, skin.m);
    p.bevel(skin);
    if (!k.small) p.masked(() => {
      p.line(16, 28, 19.5, 31.5, skin.d);
      p.line(12.5, 31, 17, 34, skin.d);
    });
  });
  if (!k.back) shape(k, bill, [[10, 37.4], [3.2, 40.6], [2, 49], [5.8, 46.4], [11, 46.4]], () => {
    p.poly([[1, 45], [6.4, 45], [6.4, 50], [1, 50]], horn.m);
    p.line(5.8, 44.2, 10.4, 44.2, bill.o);
  });
  p.part(skin, () => p.ball(14.2, 39.6, 5.6, 5.1, skin));
  // an eye that can wait
  if (!k.back) p.part(null, () => {
    p.oval(14, 39, 2.5, 2.5, BLACK);
    if (k.small) return;
    p.oval(14, 39.5, 1.7, 1.6, k.eyeCol);
    p.dot(13.6, 39.8, BLACK);
    p.poly([[11, 35.8], [17, 35.8], [17, 38.2], [11, 38.2]], skin.d);
    p.line(11.2, 38.3, 16.8, 38.3, BLACK);
  });
  motes(k, w.d, [[7, 53], [21, 50], [22, 16], [18, 56], [27, 10]]);
};

/** Abyssangler: hangs in black water with its jaws ajar and the lure held out in front, where a mouth ought not to be */
const abyssangler: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const fin = k.c2;
  const glow = k.c3;
  const tooth = mix(WHITEC, glow.l, 0.35);
  shadow(k, 15);
  // what the light reaches
  if (!k.small) p.part(null, () => {
    p.oval(12, 13.5, 8, 8, rgb(120, 240, 224, 46));
    p.oval(12, 13.5, 5.4, 5.4, rgb(150, 248, 232, 84));
  });
  // tail, the fin on its back, the far fin underneath
  shape(k, fin, [[52, 33], [61.5, 24.5], [59.5, 34.5], [62, 44.5], [52, 40]], () => {
    p.line(53, 35, 60, 27.5, fin.o);
    p.line(53, 38, 60.5, 42, fin.o);
  });
  shape(k, fin, [[40, 22], [43, 11.5], [45.5, 19], [50, 13], [50.5, 21.5], [55, 19], [53.5, 27]], () => {
    p.line(42.5, 21, 43.2, 13.5, fin.o);
    p.line(48, 22, 49.6, 15, fin.o);
  });
  shape(k, darker(fin), [[38, 47], [44, 55], [47, 49]]);
  p.part(c, () => {
    p.ball(41, 35, 15.6, 14.6, c);
    p.limb(34, 27.5, 14, 25.5, 6.4, 2.4, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      // lit from in front by its own lure
      p.oval(22, 22.5, 7, 2.6, mix(c.l, glow.m, 0.35));
      if (k.small) return;
      for (const [x, y] of [[38, 37], [43, 39.5], [48, 39.5], [52, 37.5], [41, 44.5], [46, 45.5]] as [number, number][]) {
        p.dot(x, y, glow.m);
        p.dot(x + 1, y, glow.d);
      }
    });
  });
  // the inside of the mouth
  p.part(BLACK, () => p.poly([[35, 31], [15, 27.5], [11, 39], [19, 49], [35, 47.5]], mix(BLACK, c.d, 0.4)));
  teeth(k, 32.5, 31.2, 13.5, 27.8, 6, 0.16, 0.98, 6.2, tooth);
  teeth(k, 31, 47.6, 10.5, 40.4, 6, 0.32, -0.95, 7, tooth);
  // the lower jaw sticks out past the upper
  p.part(c, () => {
    p.curve(38, 48, 22, 54.5, 8.5, 40, 4.6, 1.9, c.m);
    p.bevel(c);
  });
  shape(k, fin, [[42, 41], [53, 46], [50.5, 53.5], [46.5, 49.5], [43.5, 52.5], [41, 46.5]], () => {
    p.line(43, 43, 50.5, 50.5, fin.o);
    p.line(42.5, 45, 45, 50.5, fin.o);
  });
  if (!k.back) p.part(null, () => {
    p.oval(33, 24, 2.6, 2.6, BLACK);
    p.oval(33, 24, 1.7, 1.7, glow.l);
    p.dot(32.6, 24, BLACK);
  });
  // the lure
  p.part(c, () => {
    p.curve(37, 21, 30, -3, 13.5, 10, 1.5, 0.8, c.m);
  });
  p.part(glow, () => p.ball(12, 13.5, 3.3, 3.3, { ...glow, l: WHITEC, h: WHITEC }));
  motes(k, glow.l, [[4, 8], [19, 5.5], [5, 20], [20, 19]]);
};

/** Eclipsehyena: comes on with its head up, laughing, hackles on end, and a dead sun standing behind its skull */
const eclipsehyena: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const sun = k.c3;
  shadow(k, 24);
  // the ring: a black disc, and the light that gets round it
  const ex = 30;
  const ey = 16.5;
  p.part(sun.d, () => {
    const lens = [16, 13.6, 15, 13.4, 16.4, 13.6, 14.6, 13.4, 15.6, 13.6, 15.2, 13.4];
    if (!k.small) lens.forEach((len, i) => {
      const a = (i / lens.length) * Math.PI * 2 + 0.2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      p.poly([[ex + ca * 11 - sa * 2, ey + sa * 11 + ca * 2], [ex + ca * 11 + sa * 2, ey + sa * 11 - ca * 2], [ex + ca * len, ey + sa * len]], sun.m);
    });
    p.oval(ex, ey, 12.6, 12.6, sun.m);
    p.oval(ex, ey, 11.4, 11.4, sun.l);
    p.oval(ex, ey, 10.2, 10.2, BLACK);
    p.oval(ex + 7.4, ey - 7.8, 1.5, 1.5, WHITEC);
  });
  // tail, far legs: the far forepaw is off the ground
  bend(k, far, 54.5, 41, 61.5, 42.5, 59.5, 50.5, 2, 1.4);
  fluff(k, darker(far), [[59.5, 51, 2.4], [59, 54, 1.8]]);
  bend(k, far, 31, 43, 22, 44, 19.5, 52, 3.2, 2.3);
  paw(k, 18.5, 53.6, 3.4, 2, far);
  bend(k, far, 53.5, 46, 60.5, 51.5, 55.5, 56, 3.2, 2.2);
  paw(k, 54.5, 57.3, 3.8, 2, far);
  // the body slopes from high shoulders to a low rump
  p.part(c, () => {
    p.limb(32, 36.5, 49.5, 43, 9.4, 6.8, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      if (!k.back) p.oval(39, 49, 11, 2.4, w.d);
      if (k.small) return;
      for (const [x, y, r] of [[36, 34.5, 1.7], [41.5, 37.5, 1.9], [46.5, 39, 1.6], [38, 41, 1.6], [44, 43.5, 1.8], [50.5, 42.5, 1.6], [33, 41.5, 1.4], [29, 36, 1.3]] as [number, number, number][]) p.oval(x, y, r, r * 0.85, c.o);
      // the ring's light along its back
      p.line(34, 28.4, 42, 31.6, sun.m);
      p.line(42, 31.6, 53, 37, sun.d);
    });
  });
  // near hind leg: a short, bent one
  p.part(c, () => {
    p.ball(49.5, 46, 5.6, 6, c);
    p.curve(49.5, 49, 55.5, 52.5, 50, 56, 3.2, 2.3, c.m);
    if (!k.small) p.masked(() => {
      p.oval(48.5, 45, 1.6, 1.4, c.o);
      p.oval(52, 48.5, 1.3, 1.2, c.o);
    });
  }, 'outer');
  paw(k, 48.5, 57.3, 4.2, 2.1, c, true);
  // near foreleg: long, planted
  p.part(c, () => {
    p.limb(29, 43, 27, 55.5, 3.6, 2.7, c.m);
    p.bevel(c);
    p.masked(() => p.limb(27.4, 51.5, 27, 56.5, 3.6, 3.2, far.m));
  }, 'outer');
  paw(k, 25.5, 57.3, 4.4, 2.2, c, true);
  // neck, and the hackles along it, lit from behind
  p.part(c, () => {
    p.limb(31, 34, 20, 27, 7.4, 6, c.m);
    p.bevel(c);
    if (!k.back) p.masked(() => p.limb(29, 41, 19, 33, 3.4, 2.6, w.d));
  }, 'outer');
  for (const [x, y, tx, ty] of [[21, 20.5, 25, 13], [24.5, 22.5, 30, 15.5], [28.5, 25, 34.5, 19], [32.5, 27, 39, 22.5], [37, 29, 43.5, 26], [41.5, 31.5, 48, 30]] as [number, number, number, number][])
    shape(k, far, [[x - 2.2, y + 1], [x + 2.4, y + 2.6], [tx, ty]], () => p.line(x - 1.2, y, tx, ty, sun.m));
  // ears, skull, muzzle
  p.part(far, () => p.ball(11.6, 18.4, 3.3, 3.8, far));
  p.part(c, () => {
    p.ball(15.5, 25, 6.8, 6.3, c);
    p.limb(12.5, 23.6, 5.4, 20.6, 4, 3.1, c.m);
    p.bevel(c);
    if (!k.back) p.masked(() => p.oval(6.6, 21.6, 4.2, 2.4, far.m));
  });
  p.part(c, () => {
    p.ball(20.4, 17.6, 3.8, 4.4, c);
    if (!k.back) p.masked(() => p.oval(20, 18.2, 2, 2.7, w.m));
  });
  if (!k.back) {
    // the laugh
    p.part(BLACK, () => p.poly([[15.5, 28], [5, 24], [6, 32.5], [15, 33]], ramp('#8c2838').m));
    teeth(k, 13.5, 27.2, 4.5, 23.8, 4, -0.3, 0.95, 2.4);
    arm(k, c, 16.5, 31.5, 6.5, 33, 2.6, 1.8);
    teeth(k, 13.5, 30.6, 5.5, 31.4, 3, 0.1, -1, 2.2);
    p.part(null, () => p.oval(3, 19.6, 1.6, 1.4, BLACK));
  }
  eyeAt(k, 14.2, 22.8, 'fierce', 0.78);
};

export const N_SABOTEUR: Record<string, Plan> = {
  omenling, hexcrow, dirgeraven, chillspin, frostweaver, winterwidow, parchick, droughtwing, abyssangler, eclipsehyena,
};
