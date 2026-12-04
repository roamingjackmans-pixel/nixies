// Bodies of the 1.1.0 Trickster families: shadow, colour, mirage, glint and marsh light. One body to a form, young
// ones included.
import { BLACK, WHITEC, hex, mix, ramp, type Col, type Ramp } from '../raster';
import { face, paw, shadow, type K } from '../nixieparts';
import { arm, bend, darker, eyeAt, flame, pale, shape, twinkle, type Plan } from './kit';
import { motes } from './nkit';

/** an ear with a lynx's tuft on it: base a to b, tip at t, the tuft leaning by lean */
function tuftEar(k: K, r: Ramp, a: [number, number], t: [number, number], b: [number, number], inner: Col | null, lean: number, len = 4.5): void {
  const p = k.p;
  shape(k, r, [a, t, b], inner === null || k.back ? undefined : () => p.poly([[a[0] * 0.65 + b[0] * 0.35, a[1] * 0.65 + b[1] * 0.35 - 0.5], [t[0] * 0.75 + b[0] * 0.25, t[1] * 0.7 + b[1] * 0.3], [b[0] * 0.9 + a[0] * 0.1, b[1] - 0.5]], inner));
  p.part(null, () => p.poly([[t[0] - 0.9, t[1] + 0.6], [t[0] + 0.9, t[1] + 0.6], [t[0] + lean, t[1] - len]], r.o));
}

/** the same colour, see-through. Only for what is drawn before anything it would cover: it replaces what is under it */
const sheer = (c: Col, a: number): Col => (((c & 0xffffff) | (a << 24)) >>> 0);

/** eyes that give their own light: on a coat this dark the usual black-rimmed eye is lost, and so is the icon's */
function lampEyes(k: K, cx: number, y: number, spread: number, w: number, h: number, lid = 0): void {
  if (k.back) return;
  const p = k.p;
  p.part(null, () => {
    for (const s of [-1, 1]) {
      const x = cx + s * spread;
      p.oval(x, y, w + 0.9, h + 0.9, BLACK);
      p.oval(x, y, w, h, k.eyeCol);
      if (k.small) continue;
      if (lid < 0) p.oval(x, y + 0.2, w * 0.5, h * 0.7, BLACK);
      else {
        p.oval(x, y + h * 0.45, w * 0.7, h * 0.4, k.c3.l);
        p.line(x, y - h + 0.6, x, y + h - 0.6, BLACK);
      }
      if (lid > 0) {
        // a heavy lid: it is in no hurry
        p.poly([[x - w - 1.5, y - h - 1.5], [x + w + 1.5, y - h - 1.5], [x + w + 1.5, y - h + lid + s * 0.5], [x - w - 1.5, y - h + lid - s * 0.5]], k.c1.m);
        p.line(x - w - 1, y - h + lid - s * 0.5, x + w + 1, y - h + lid + s * 0.5, BLACK);
      } else p.dot(x - w * 0.5, y - h * 0.5, WHITEC);
    }
  });
}

/** where a body stops being solid: rows of single pixels that thin out going down (dy 1) or up (dy -1) */
function dissolve(k: K, c: Col, x0: number, x1: number, y0: number, rows: number, dy = 1): void {
  if (k.small) return;
  k.p.part(null, () => {
    for (let j = 0; j < rows; j++) for (let x = x0; x <= x1; x++) if ((x * 7 + j * 5) % (2 + j * 2) === 0) k.p.dot(x, y0 + j * dy, c);
  });
}

/** Shadekit: hunkered down in a patch of shade, quite sure nobody can see it, with both eyes wide open */
const shadekit: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const dim = k.c2;
  // the shade it sits in is lighter than the kitten
  const pool = mix(dim.d, c.m, 0.22);
  p.part(null, () => {
    p.oval(33, 57, 25, 4.6, pool);
    p.oval(35, 57.8, 17, 2.6, mix(pool, c.m, 0.4));
  });
  dissolve(k, pool, 9, 57, 51, 2, -1);
  // the stub of a tail
  bend(k, c, 46, 51, 54, 52, 54, 45, 2.8, 2.2);
  p.part(c, () => p.ball(38, 49, 11.5, 8.6, c));
  paw(k, 43.5, 56.6, 4.4, 2.1, c);
  paw(k, 22.5, 56.8, 3.3, 2, c);
  paw(k, 30, 57, 3.3, 2, c);
  tuftEar(k, darker(c), [17.5, 37], [15.5, 25.5], [24.5, 33.5], dim.d, -2, 5.5);
  tuftEar(k, c, [27.5, 33.5], [36.5, 25.5], [34.8, 37.5], dim.d, 2, 5.5);
  p.part(c, () => {
    p.ball(26, 42, 10.2, 8.8, c);
    // the ruff on its cheeks
    p.poly([[17, 44], [12, 49.5], [20, 49.5]], c.m);
    p.poly([[35, 44], [40, 49.5], [32, 49.5]], c.m);
  });
  lampEyes(k, 26, 42.4, 4.9, 2.9, 3.3, -1);
  if (!k.back && !k.small) p.part(null, () => {
    p.dot(26, 47.4, dim.m);
    p.dot(25, 47.4, dim.d);
    p.dot(27, 47.4, dim.d);
  });
};

/** Duskprowl: in the air between one shadow and the next, forepaws already reaching into the one ahead */
const duskprowl: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const dim = k.c2;
  const sh = mix(c.o, c.d, 0.4);
  // two shadows, and lit ground between them
  p.part(null, () => {
    p.oval(13, 58, 12, 2.8, sh);
    p.oval(53, 58, 10, 2.8, sh);
  });
  // the one it left has not quite let go of its heels
  if (!k.small) p.part(null, () => {
    p.limb(55, 57, 59.5, 47.5, 1.6, 0.6, sh);
    p.limb(51, 57, 56, 51, 1.4, 0.6, sh);
    p.dot(49, 54, sh);
    p.dot(60, 52, sh);
  });
  p.part(c, () => {
    p.curve(52, 24, 56, 24, 56.5, 20.5, 2.6, 2.2, c.m);
    p.bevel(c);
    p.masked(() => p.oval(57, 19.5, 2.6, 2, c.o));
  });
  // far legs: one trailing, one reaching
  p.part(far, () => {
    p.limb(50, 30, 58, 34, 3.6, 2.4, far.m);
    p.limb(58, 34, 61, 41, 2.2, 1.8, far.m);
    p.bevel(far);
  });
  p.part(far, () => {
    p.limb(23, 39, 12, 46, 3, 2.2, far.m);
    p.bevel(far);
    p.ball(9.5, 48.5, 3, 2.4, far);
  });
  // the body, at full stretch and coming down
  p.part(c, () => {
    p.limb(46, 27.5, 27, 36, 7.8, 7.2, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      if (!k.back) p.oval(35, 40.5, 11, 3, dim.d);
      if (k.small) return;
      for (const [x, y] of [[34, 28.5], [39, 28], [44, 25], [47, 30], [41, 32.5], [30, 32], [36, 33]] as [number, number][]) p.dot(x, y, c.o);
    });
  });
  // near hind leg, flung out behind
  p.part(c, () => {
    p.ball(47, 29.5, 6.4, 6.2, c);
    p.limb(49, 33, 56, 39.5, 3.4, 2.4, c.m);
    p.limb(56, 39.5, 58.5, 46.5, 2.3, 2, c.m);
  });
  // near foreleg, down into the shadow ahead
  p.part(c, () => {
    p.limb(26, 40, 17.5, 50.5, 3.5, 2.5, c.m);
    p.bevel(c);
    p.ball(15.5, 54, 3.7, 2.7, c);
  });
  if (!k.small) p.part(null, () => p.oval(14.5, 57, 5.5, 1.3, sh));
  arm(k, c, 27, 34.5, 20, 31, 6, 5.4, 'outer');
  tuftEar(k, far, [15.5, 26.5], [21, 17.5], [20.5, 26.5], null, 2, 5);
  tuftEar(k, c, [18, 26.5], [25.5, 18.5], [24.5, 28.5], dim.d, 2.2, 5);
  // a cat's head: a round skull and a short blunt muzzle
  p.part(c, () => {
    p.ball(17.5, 31, 6.8, 6.2, c);
    p.ball(12, 33.6, 3.4, 3, c);
    if (!k.back) p.masked(() => p.oval(12, 35.2, 3.6, 1.8, dim.m));
  });
  // the ruff streams back from its cheek
  if (!k.back) shape(k, dim, [[16.5, 34.5], [22, 33], [26.5, 36], [22, 36.5], [24, 40], [18.5, 38]]);
  if (!k.back && !k.small) p.part(null, () => {
    p.dot(9, 32.6, BLACK);
    p.line(10, 36, 13, 36, c.o);
  });
  eyeAt(k, 15, 30, 'slit', 0.8);
  if (k.small && !k.back) p.part(null, () => p.oval(15, 30, 1.6, 1.8, k.eyeCol));
};

/** Umbralynx: sits and waits. Its flanks are not fur but the dark itself, coming off it like smoke */
const umbralynx: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const dim = k.c2;
  const ruff: Ramp = { o: c.o, d: mix(c.m, dim.d, 0.5), m: dim.d, l: dim.m };
  // no shadow under it: it is one. The dark hangs round it and thins out into the air
  p.part(null, () => {
    type Puff = [number, number, number, number];
    for (const [x, y, rx, ry] of [[32, 51, 30, 9.5], [10.5, 40, 8, 12], [5.5, 25, 3.8, 8], [54.5, 36, 8, 14], [58.5, 18, 3.6, 8.5], [45, 26, 6.5, 9], [19.5, 28, 5.5, 7], [3.5, 12, 1.6, 2.8], [60, 5.5, 1.6, 2.6], [50.5, 11.5, 2, 3.2], [14, 16, 1.6, 2.4]] as Puff[]) p.oval(x, y, rx, ry, sheer(c.o, 64));
    for (const [x, y, rx, ry] of [[32, 52, 26, 8], [12, 42, 6.4, 9.5], [6.5, 28, 2.6, 5.5], [53, 39, 6.4, 11], [57.5, 22, 2.4, 5.6], [45, 29, 4.6, 6.4], [20, 31, 3.8, 4.8]] as Puff[]) p.oval(x, y, rx, ry, sheer(c.o, 128));
    for (const [x, y, rx, ry] of [[32, 53, 22, 6], [14, 45, 4.6, 6.5], [51, 43, 4.6, 7.5], [45.5, 33, 2.6, 3.6]] as Puff[]) p.oval(x, y, rx, ry, sheer(c.o, 200));
  });
  for (const s of [-1, 1]) p.part(far, () => p.ball(32 + s * 11.5, 48.5, 8.6, 8.6, far));
  dissolve(k, c.d, 10, 54, 58, 3);
  // chest and forelegs are still a lynx
  p.part(c, () => {
    p.ball(32, 38, 10, 12.5, c);
    p.limb(27.5, 44, 27, 54, 3.5, 3.1, c.m);
    p.limb(36.5, 44, 37, 54, 3.5, 3.1, c.m);
    if (!k.back && !k.small) p.masked(() => p.line(32, 46, 32, 56, c.o));
  });
  paw(k, 26, 57, 4.6, 2.3, c);
  paw(k, 38, 57, 4.6, 2.3, c);
  // from behind: the stub of a tail, black at the tip
  if (k.back) p.part(c, () => {
    p.ball(32, 52.5, 2.8, 3.4, c);
    p.masked(() => p.oval(32, 54.6, 2.8, 1.6, c.o));
  });
  tuftEar(k, c, [22, 16.5], [19.5, 6], [29, 11.5], dim.d, -1.8, 5);
  tuftEar(k, c, [35, 11.5], [44.5, 6], [42, 16.5], dim.d, 1.8, 5);
  // the ruff: two points to each cheek
  const cheeks = (): void => {
    for (const s of [-1, 1]) shape(k, ruff, [[32 + s * 4, 25], [32 + s * 10, 19], [32 + s * 16.5, 27.5], [32 + s * 12, 27.5], [32 + s * 13, 34], [32 + s * 5, 30]], k.small ? undefined : () => {
      p.line(32 + s * 9, 25, 32 + s * 13, 26.5, c.m);
      p.line(32 + s * 7.5, 28.5, 32 + s * 11.5, 31, c.m);
    });
  };
  if (k.back) cheeks();
  p.part(c, () => p.ball(32, 20.5, 10.6, 9, c));
  if (!k.back) cheeks();
  if (!k.back) p.part(c, () => p.ball(32, 23.5, 4.6, 3.6, c), 'outer');
  lampEyes(k, 32, 19.6, 5.2, 2.7, 2.6, 2);
  motes(k, c.d, [[8, 30], [58, 26], [4, 40], [61, 44], [26, 4], [47, 14]]);
};

const SPECTRUM = ['#f07888', '#f8a858', '#f8e070', '#80d890', '#68c0f0', '#a088e8'];

/** a cuttlefish's eye: the pupil is a W */
function cuttleEye(k: K, x: number, y: number, w: number, h: number): void {
  if (k.back) return;
  const p = k.p;
  p.part(null, () => {
    if (k.small) {
      p.oval(x, y, w, h, BLACK);
      return;
    }
    p.oval(x, y, w + 0.9, h + 0.9, BLACK);
    p.oval(x, y, w, h, k.eyeCol);
    const pts: [number, number][] = [[-0.85, -0.5], [-0.42, 0.55], [0, -0.15], [0.42, 0.55], [0.85, -0.5]];
    for (let i = 1; i < pts.length; i++) p.line(x + pts[i - 1]![0] * w, y + pts[i - 1]![1] * h, x + pts[i]![0] * w, y + pts[i]![1] * h, BLACK);
    p.dot(x - w * 0.4, y - h * 0.75, WHITEC);
  });
}

/** Huelet: something made it jump, and every colour it has ever seen is going across it at once */
const huelet: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const sea = k.c3;
  shadow(k, 10);
  // a frill of fin down each side
  for (const s of [-1, 1]) shape(k, pale(sea), [[32 + s * 8, 26.5], [32 + s * 14.5, 28], [32 + s * 13.5, 31.5], [32 + s * 16, 34], [32 + s * 14, 37.5], [32 + s * 15.5, 41], [32 + s * 9, 42]]);
  // arms flung out
  for (const s of [-1, 1]) {
    bend(k, c, 32 + s * 7.5, 44, 32 + s * 15.5, 46.5, 32 + s * 16.5, 40.5, 2.4, 1.1);
    bend(k, c, 32 + s * 5.5, 46.5, 32 + s * 11, 52.5, 32 + s * 14.5, 49.5, 2.4, 1.1);
    bend(k, c, 32 + s * 2.5, 47.5, 32 + s * 3.5, 54, 32 + s * 7.5, 53.5, 2.4, 1.1);
  }
  p.part(c, () => {
    p.ball(32, 32.5, 11.6, 10, c);
    p.ball(32, 42, 9.6, 6.6, c);
    // the colours run over the mantle like a wave
    p.masked(() => {
      [SPECTRUM[2]!, SPECTRUM[3]!, SPECTRUM[4]!, SPECTRUM[5]!].forEach((h, i) => p.ball(38 + i * 4.6, 29.5 - i * 1.6, 11.6, 10, ramp(h)));
    });
  });
  face(k, 32, 41.4, 5.6, 1.1, -99);
  if (!k.back) p.part(null, () => p.oval(32, 46.2, 1.2, 1.3, BLACK));
};

/** Prismcuttle: holds itself side on to the light, which leaves its back as a fan of colours, and says something with two raised arms */
const prismcuttle: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const teal = k.c3;
  shadow(k, 15);
  // the light it throws: a fan of bands behind its back
  p.part(null, () => {
    const ox = 37;
    const oy = 35;
    const ray = (a: number, r: number): [number, number] => [ox + Math.cos(a) * r, oy + Math.sin(a) * r];
    for (const [r, alpha] of [[25, 150], [18, 232]] as [number, number][]) {
      SPECTRUM.forEach((h, i) => {
        const a0 = (-128 + i * 18.5) * (Math.PI / 180);
        const a1 = (-128 + (i + 1) * 18.5) * (Math.PI / 180);
        p.poly([[ox, oy], ray(a0, r), ray((a0 + a1) / 2, r + 1), ray(a1, r)], sheer(hex(h), alpha));
      });
    }
  });
  // far arms, then the fin along its side
  bend(k, far, 16, 36, 9, 30, 11, 21, 2, 0.8);
  bend(k, far, 15, 39, 6, 37, 2.5, 39.5, 2, 0.7);
  shape(k, pale(teal), [[25, 39], [27.5, 45], [31.5, 43], [35, 46.5], [39, 43.5], [43, 46.5], [47, 43], [51, 45], [54, 41.5], [57.5, 41.5], [56, 34]]);
  p.part(c, () => {
    p.limb(31, 34, 52, 33, 9.4, 5.4, c.m);
    p.bevel(c, 2);
    // bands of colour across the mantle, as a cuttlefish has bands
    if (!k.small) p.masked(() => {
      SPECTRUM.forEach((h, i) => {
        const x = 27.5 + i * 4.9;
        p.poly([[x, 22], [x + 2.2, 22], [x + 3.4, 30], [x + 1.6, 38], [x + 2.6, 46], [x + 0.4, 46], [x - 0.6, 38], [x + 1.2, 30]], hex(h));
      });
    });
    else p.masked(() => p.oval(40, 30, 12, 3, hex(SPECTRUM[4]!)));
  });
  p.part(c, () => {
    p.ball(21.5, 37, 7.4, 6.8, c);
    if (!k.back) p.masked(() => p.oval(21, 41.5, 6, 2.6, w.m));
  });
  // near arms: a bunch held out ahead, and two raised to speak with
  bend(k, c, 16, 40, 8, 43, 3.5, 44.5, 2.2, 0.7);
  bend(k, c, 17, 41.5, 11, 47, 6, 49.5, 2.2, 0.7);
  bend(k, c, 19, 43, 15, 49.5, 11, 52.5, 2.1, 0.7);
  bend(k, c, 17.5, 33, 13, 26, 16, 17.5, 2.2, 1.2);
  if (!k.back) p.part(teal, () => p.ball(16.2, 17, 2.1, 2.4, teal));
  if (!k.back) p.part(darker(teal), () => p.ball(11.2, 20.5, 1.7, 2, darker(teal)));
  cuttleEye(k, 20, 35.8, 3, 2.6);
  twinkle(k, 33, 24.5, WHITEC, 2);
};

/** Mirrorcuttle: hangs aslant in the water with two arms raised, and what you see on its skin is the sea and the sky */
const mirrorcuttle: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const sky = k.c2;
  const pink = k.c3;
  const deep = ramp('#40587c');
  shadow(k, 16);
  // along the mantle from its tip (t 0) to the head (t 1), `off` to the side; wide(t) is half its width there
  const A: [number, number] = [54, 7];
  const B: [number, number] = [27, 36];
  const nx = 0.732;
  const ny = 0.681;
  const at = (t: number, off: number): [number, number] => [A[0] + (B[0] - A[0]) * t + nx * off, A[1] + (B[1] - A[1]) * t + ny * off];
  const wide = (t: number): number => 12.5 * Math.pow(Math.sin(Math.PI * 0.78 * Math.pow(Math.max(0, t), 0.8)), 0.8);
  const strip = (a: number, b: number, extra = 0): [number, number][] => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 10; i++) pts.push(at(i / 10, a * wide(i / 10) + Math.sign(a) * extra));
    for (let i = 10; i >= 0; i--) pts.push(at(i / 10, b * wide(i / 10) + Math.sign(b) * extra));
    return pts;
  };
  // the fins: a ribbon down each side, edged in pink
  const fin: Ramp = { o: pink.d, d: sky.d, m: sky.m, l: sky.l };
  for (const s of [-1, 1]) {
    const pts: [number, number][] = [at(-0.04, 0)];
    for (let i = 0; i <= 11; i++) {
      const t = 0.04 + i * 0.087;
      pts.push(at(t, s * (wide(t) + (i % 2 ? 5.4 : 2.2))));
    }
    pts.push(at(1, 0));
    shape(k, fin, pts, k.small ? undefined : () => {
      for (let i = 1; i <= 11; i += 2) {
        const t = 0.04 + i * 0.087;
        const [x0, y0] = at(t, s * wide(t));
        const [x1, y1] = at(t, s * (wide(t) + 4.4));
        p.line(x0, y0, x1, y1, pink.m);
      }
    });
  }
  // the far arms
  bend(k, far, 19, 38, 10, 33, 12.5, 22, 2.8, 1);
  bend(k, far, 18, 44, 8, 43, 3, 47.5, 2.6, 0.7);
  bend(k, far, 21, 47, 14, 53, 8.5, 57.5, 2.6, 0.7);
  // the mantle, polished: sky above the line, sea below it
  p.part(c, () => {
    p.poly(strip(-1, 1), c.m);
    p.masked(() => {
      p.poly(strip(-1, -0.6), sky.m);
      p.poly(strip(-0.6, -0.3), WHITEC);
      p.poly(strip(-0.3, -0.1), sky.m);
      p.poly(strip(-0.1, 0.12), deep.d);
      p.poly(strip(0.12, 0.5), deep.m);
      p.poly(strip(0.5, 0.78), c.m);
      p.poly(strip(0.78, 1, 1), sky.m);
      if (k.small) return;
      // a glint goes across all of it
      p.poly([at(0.3, -14), at(0.37, -14), at(0.67, 14), at(0.6, 14)], WHITEC);
      p.poly([at(0.45, -14), at(0.48, -14), at(0.78, 14), at(0.75, 14)], sky.l);
    });
  });
  // the head
  p.part(c, () => {
    p.ball(21.5, 42, 8.8, 8, c);
    p.masked(() => {
      p.oval(19, 37, 5.4, 1.8, sky.l);
      p.oval(23.5, 48, 6.4, 2, deep.m);
    });
  });
  // the near arms: three reach down and ahead, two are raised flat like blades
  const reach = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number): void => {
    p.part(c, () => {
      p.curve(x0, y0, cx, cy, x1, y1, 3, 0.8, c.m);
      p.bevel(c);
      if (!k.small && !k.back) p.masked(() => {
        for (const t of [0.3, 0.5, 0.7, 0.88]) {
          const u = 1 - t;
          p.dot(u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1 + 0.6, pink.m);
        }
      });
    });
  };
  reach(16, 45, 7, 47, 2, 53.5);
  reach(18, 47.5, 12, 53, 12.5, 59);
  reach(22.5, 49, 21, 55, 26, 59);
  shape(k, c, [[13.5, 40.5], [9, 31], [3, 26.5], [2, 19], [6, 13.5], [8.5, 22], [14, 28.5], [18.5, 36.5]], () => {
    p.poly([[5.5, 15.5], [7.4, 22.5], [13, 29], [17, 36.5], [15, 37.5], [10.5, 30.5], [5, 26], [3.6, 20]], sky.l);
    if (!k.small) p.line(4.5, 24.5, 8.5, 20, WHITEC);
  });
  cuttleEye(k, 19.8, 41, 3.6, 3.1);
  twinkle(k, 45, 11.5, WHITEC, 3);
  twinkle(k, 5.5, 14, WHITEC, 2);
};

/**
 * Heat haze: the rows from y0 to y1 of everything drawn so far slide sideways in a wave, between x0 and x1 only.
 * Call it between parts, never inside one.
 */
function ripple(k: K, x0: number, x1: number, y0: number, y1: number, period = 5, phase = 0): void {
  if (k.small) return;
  const p = k.p;
  const r = p.out;
  const a = Math.max(0, Math.round(Math.min(p.X(x0), p.X(x1))));
  const b = Math.min(r.w - 1, Math.round(Math.max(p.X(x0), p.X(x1))));
  const top = Math.round(p.Y(y0));
  const bot = Math.min(r.h - 1, Math.round(p.Y(y1)));
  for (let y = Math.max(0, top); y <= bot; y++) {
    const s = Math.round(Math.sin(((y - top + phase) / period) * Math.PI * 2));
    if (!s) continue;
    const row = r.px.slice(y * r.w, (y + 1) * r.w);
    for (let x = a; x <= b; x++) r.px[y * r.w + x] = x - s >= a && x - s <= b ? row[x - s]! : 0;
  }
}

/** a mirage breaks up near the ground: these rows of what is drawn so far are cleared */
function gaps(k: K, ys: number[]): void {
  if (k.small) return;
  const r = k.p.out;
  for (const yy of ys) {
    const y = Math.round(k.p.Y(yy));
    if (y >= 0 && y < r.h) r.px.fill(0, y * r.w, (y + 1) * r.w);
  }
}

/** hot air going up: wavering lines [x, top, bottom], to be drawn before the body */
function heat(k: K, c: Col, lines: [number, number, number][]): void {
  if (k.small) return;
  k.p.part(null, () => {
    for (const [x, y0, y1] of lines) for (let y = y0; y <= y1; y++) k.p.dot(x + [0, 1, 1, 0, -1, -1][(y - y0) % 6]!, y, c);
  });
}

/** Hazepup: chest down, rump up, asking you to chase it, and already going wavy at the tail and the ears */
const hazepup: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const hot = k.c3;
  shadow(k, 19);
  heat(k, sheer(w.m, 200), [[38, 14, 27], [45, 8, 21], [62, 30, 45], [2, 30, 43]]);
  // it shimmers at the edges: a second, fainter outline of its ears, tail and rump stands beside the real one
  p.part(null, () => {
    const g = sheer(c.m, 110);
    p.poly([[9.5, 37.5], [4, 20.5], [16.5, 33.5]], g);
    p.poly([[26.5, 33.5], [37.5, 20], [34, 38]], g);
    p.curve(52, 36.5, 62, 35, 59.5, 21.5, 3.4, 2.4, g);
    p.oval(49, 39.5, 7.2, 7.6, g);
  });
  // the tail, up and wagging
  p.part(c, () => {
    p.curve(49, 37, 58.5, 36, 56, 22.5, 3.4, 2.4, c.m);
    p.bevel(c);
    p.masked(() => p.oval(56.5, 23, 3.6, 4.4, hot.m));
  });
  arm(k, far, 49, 43, 51.5, 54, 3, 2.3);
  paw(k, 50.5, 57.2, 3.2, 1.9, far);
  arm(k, far, 28, 49.5, 19, 54.5, 2.6, 2.2);
  paw(k, 16, 56.8, 3, 1.9, far);
  // rump high, chest on the ground
  p.part(c, () => {
    p.ball(45, 40, 7.4, 7.6, c);
    p.limb(44, 40.5, 28.5, 47.5, 6.8, 6.2, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      p.oval(41, 34.5, 9, 3, c.d);
      if (!k.back) p.oval(35, 52, 8, 2.4, w.m);
    });
  });
  arm(k, c, 44.5, 45, 43, 54, 3.3, 2.5, 'outer');
  paw(k, 41.5, 57.2, 3.7, 2, c);
  arm(k, c, 27.5, 52, 14, 55.6, 2.9, 2.4);
  paw(k, 10.5, 56.8, 3.5, 2, c);
  // ears far too big for it
  shape(k, far, [[12.5, 38], [7.5, 21.5], [19.5, 34]], k.back ? undefined : () => p.poly([[12.5, 35], [9.5, 25.5], [17, 33.5]], w.m));
  shape(k, c, [[23.5, 34], [34, 21], [30.5, 38.5]], k.back ? undefined : () => p.poly([[25.5, 34], [32.4, 24.6], [30, 36]], w.m));
  p.part(c, () => {
    p.ball(21.5, 41.5, 9.2, 8.2, c);
    if (!k.back) p.masked(() => {
      p.oval(21.5, 47.5, 7.5, 3.6, w.m);
      p.oval(21.5, 45, 3.8, 3, w.m);
    });
  });
  face(k, 21.5, 40.6, 4.7, 1, 47.6);
  if (!k.back) p.part(null, () => p.oval(21.5, 45, 1.5, 1.1, BLACK));
  ripple(k, 38, 63, 16, 45, 8);
  ripple(k, 1, 38, 16, 32, 8, 4);
};

/** Miragejackal: stands at the edge of a pool with one paw lifted. Below the hocks neither of them is really there */
const miragejackal: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const w = k.c2;
  const sea = k.c3;
  shadow(k, 20);
  heat(k, sheer(w.m, 200), [[33, 6, 20], [42, 10, 23], [59, 14, 27], [5, 28, 42]]);
  // the brush, low behind it
  p.part(c, () => {
    p.curve(49.5, 31, 61, 31.5, 58.5, 47, 3.4, 2.6, c.m);
    p.bevel(c);
    p.masked(() => p.oval(58.5, 47.5, 4, 5, c.o));
  });
  // far legs: the hind one planted, the fore one lifted and bent
  p.part(far, () => {
    p.limb(43, 36, 40.5, 46, 3, 1.9, far.m);
    p.limb(40.5, 46, 42, 56, 1.8, 1.5, far.m);
    p.ball(41, 57.3, 2.7, 1.6, far);
  });
  p.part(far, () => {
    p.limb(27.5, 37, 20.5, 43.5, 2.7, 1.9, far.m);
    p.limb(20.5, 43.5, 22.5, 49.5, 1.8, 1.6, far.m);
  });
  // a lean body: deep chest, tucked waist
  p.part(c, () => {
    p.ball(26, 33.5, 7.6, 8, c);
    p.limb(29, 31.5, 45, 31.5, 6, 5.4, c.m);
    p.ball(45.5, 33, 6.4, 6.8, c);
    p.masked(() => {
      // the dark saddle of a jackal
      p.poly([[22, 28], [27, 23], [52, 24], [54, 31], [49.5, 33.5], [45.5, 31], [41, 34.5], [37, 31.5], [33, 34.5], [28.5, 31]], mix(c.d, c.o, 0.35));
      p.poly([[26, 25], [52, 25], [51.5, 29.5], [45.5, 28.5], [41, 31], [37, 28.5], [33, 31], [28.5, 28.5]], mix(c.d, c.o, 0.75));
      if (!k.back) p.oval(32, 40, 10, 2.4, w.m);
    });
  });
  p.part(c, () => {
    p.limb(47, 36, 51.5, 46, 3.6, 2, c.m);
    p.limb(51.5, 46, 49.5, 56, 1.9, 1.6, c.m);
    p.ball(48.4, 57.3, 2.9, 1.7, c);
    p.bevel(c);
  });
  p.part(c, () => {
    p.limb(25, 38, 24.5, 48, 2.9, 1.9, c.m);
    p.limb(24.5, 48, 24, 56, 1.8, 1.6, c.m);
    p.ball(23, 57.3, 2.9, 1.7, c);
    p.bevel(c);
  });
  arm(k, c, 25, 30, 19.5, 20.5, 5.6, 4.8, 'outer');
  if (!k.back) p.part(null, () => p.oval(20.5, 28, 2.6, 5, w.m, true));
  shape(k, far, [[11.5, 13.5], [11.5, 1.5], [18, 11.5]]);
  shape(k, c, [[16, 12.5], [21, 0.8], [24.5, 15]], k.back ? undefined : () => p.poly([[18, 12], [20.8, 4.5], [22.8, 13.5]], w.d));
  p.part(c, () => {
    p.ball(17, 17, 6.6, 5.8, c);
    p.poly([[13, 12], [3.4, 18.6], [3, 21], [7, 23.4], [16, 23]], c.m);
    // the ruff of its cheek
    p.poly([[17, 20], [24.5, 20.5], [21, 23.5], [22.5, 26.5], [16, 24.5]], c.m);
    p.bevel(c);
    if (!k.back) p.masked(() => {
      p.poly([[3, 21.2], [12, 20.4], [18, 22], [22.5, 26.5], [16, 24.6], [7, 23.6]], w.m);
    });
  });
  if (!k.back) p.part(null, () => {
    p.oval(3.6, 19.4, 1.3, 1.1, BLACK);
    if (!k.small) p.line(4.6, 21.8, 11, 21.2, c.o);
  });
  eyeAt(k, 13.8, 16.2, 'slit', 0.8);
  // the mirage: near the ground it comes apart into strips, and the water lies in the gaps
  ripple(k, 0, 63, 46, 61, 5);
  gaps(k, [52, 55]);
  p.part(null, () => {
    const bands: [number, number, number, Col][] = [[52, 5, 37, sea.m], [53, 10, 30, sea.l], [55, 1, 45, sea.m], [56, 6, 20, sea.l], [58, 3, 41, sea.m], [59, 26, 36, sea.l], [60, 9, 33, sea.d]];
    for (const [y, x0, x1, col] of bands) p.line(x0, y, x1, y, col);
    if (k.small) return;
    p.line(12, 55, 16, 55, WHITEC);
    p.line(30, 58, 33, 58, WHITEC);
    p.dot(8, 52, WHITEC);
  });
};

/** Glintfisher: halfway down, wings folded back to an arrowhead, and the river is about to flash */
const glintfisher: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const far = darker(c);
  const o = k.c2;
  const bill = ramp('#3c3848');
  const glint = hex('#c0f4ff');
  shadow(k, 10);
  // the river under it, and the way it came
  if (!k.small) p.part(null, () => {
    p.line(1, 58, 19, 58, c.l);
    p.line(5, 60, 15, 60, c.m);
    for (const [x, y, n] of [[49, 9, 9], [44, 3, 5], [62, 28, 4], [36, 0, 3]] as [number, number, number][]) p.line(x, y, x + n, y - n, sheer(glint, 190));
  });
  // the far wing, swept up
  shape(k, far, [[33, 28], [29, 17], [30, 3.5], [34.5, 9.5], [37.5, 5], [39.5, 12.5], [43.5, 10], [42, 20.5], [39, 26]], () => {
    p.poly([[30, 3.5], [34.5, 9.5], [30.4, 10]], glint);
    p.poly([[37.5, 5], [39.5, 12.5], [36.4, 10.5]], glint);
  });
  shape(k, far, [[40, 22.5], [46, 10.5], [48.5, 13.5], [51, 13], [45.5, 25]]);
  p.part(c, () => {
    p.limb(41.5, 22.5, 28.5, 35.5, 4.4, 7.4, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      if (!k.back) p.limb(43.5, 26, 32.5, 39.5, 2.2, 5, o.m);
      // the stripe of bright blue every kingfisher has down its back
      p.limb(39.5, 20, 26, 33.5, 0.8, k.back ? 2.4 : 1.2, glint);
    });
  });
  // the near wing, folded back: its tips have caught the light
  shape(k, c, [[26.5, 34], [35.5, 39], [47, 39], [61.5, 33.5], [54, 33], [59, 27], [50.5, 29], [53.5, 23], [44.5, 26.5], [37, 25]], () => {
    p.poly([[61.5, 33.5], [54, 33], [50, 36.5]], glint);
    p.poly([[59, 27], [50.5, 29], [52, 31.5]], glint);
    p.poly([[53.5, 23], [44.5, 26.5], [47, 28.5]], glint);
    p.poly([[29, 33], [37, 27], [44, 28.5], [36, 33.5]], c.l);
    if (k.small) return;
    p.line(36, 36.5, 52, 34.5, c.d);
    p.line(37, 33.5, 49.5, 30.5, c.d);
    for (const [x, y] of [[32, 32], [35.5, 30], [39, 29.5], [34.5, 32.5]] as [number, number][]) p.dot(x, y, glint);
  });
  // a big head and a bill like a dagger
  shape(k, bill, [[15.6, 43], [19.4, 46.8], [7, 56]], () => p.line(18.4, 46.8, 8, 55.6, o.m));
  p.part(c, () => {
    p.ball(22, 40.5, 7.2, 6.8, c);
    p.masked(() => {
      if (!k.back) {
        p.oval(24, 44, 3.4, 2.2, o.m);
        p.oval(28, 41.5, 2, 3, WHITEC);
        p.oval(20.5, 46.6, 3.4, 1.8, WHITEC);
      }
      if (k.small) return;
      for (const [x, y] of [[21, 35.5], [24, 36], [18.5, 37.5], [26, 38], [22.5, 37.5]] as [number, number][]) p.dot(x, y, glint);
    });
  });
  eyeAt(k, 19.4, 41, 'bead', 0.95);
  // the flash
  p.part(null, () => {
    if (k.small) {
      p.oval(7, 56, 1.6, 1.6, WHITEC);
      return;
    }
    p.line(1, 56, 13, 56, glint);
    p.line(7, 50, 7, 61, glint);
    p.line(4, 53, 10, 59, WHITEC);
    p.line(4, 59, 10, 53, WHITEC);
    p.line(3, 56, 11, 56, WHITEC);
    p.line(7, 52, 7, 60, WHITEC);
  });
};

/** Wispferret: up on its hind legs to look back at you, one paw beckoning, holding its light up to show the way */
const wispferret: Plan = (k) => {
  const p = k.p;
  const c = k.c1;
  const w = k.c2;
  const wisp = k.c3;
  const sable = ramp('#74604c');
  const fire: Ramp = { o: wisp.d, d: wisp.d, m: wisp.m, l: hex('#f4fff8') };
  shadow(k, 15);
  // the light it carries
  p.part(null, () => {
    p.oval(48.5, 13.5, 10.5, 11.5, sheer(wisp.l, 56));
    p.oval(48.5, 14, 7, 8, sheer(wisp.l, 120));
  });
  // the tail: out behind, then up and over like the crook of a lantern pole
  p.part(sable, () => {
    p.curve(40, 52.5, 63, 57, 58, 40, 3.4, 2.9, sable.m);
    p.curve(58, 40, 55.5, 28, 48.5, 24, 2.9, 1.9, sable.m);
    p.bevel(sable);
    if (!k.small) p.masked(() => {
      p.line(50, 24, 55, 29, wisp.l);
      p.line(55, 29, 57.5, 38, wisp.l);
      p.line(57.5, 38, 58.5, 46, wisp.m);
    });
  });
  flame(k, 48.5, 20.5, 3.6, 11.5, -1.2, fire);
  motes(k, wisp.l, [[42, 7], [55.5, 5], [58, 16], [40.5, 18], [45.5, 2]]);
  paw(k, 40.5, 57.2, 4.2, 2, sable);
  paw(k, 30.5, 57.2, 4.2, 2, sable);
  // one paw held out: this way
  const beckon = (): void => p.part(sable, () => {
    p.limb(27.5, 32, 19.5, 28.5, 2.2, 1.8, sable.m);
    p.ball(17.5, 27.5, 2.4, 2.2, sable);
  });
  if (k.back) beckon();
  // a long body in one curve from the haunches to the neck
  p.part(c, () => {
    p.ball(36.5, 49.5, 8.6, 7.6, c);
    p.curve(36, 46, 25, 38, 30.5, 22, 6.6, 5.2, c.m);
    p.bevel(c, 2);
    p.masked(() => {
      if (!k.back) p.curve(31.5, 50, 20, 39, 28, 23, 3.2, 2.6, w.m);
      if (!k.small) p.line(41.5, 44, 37.5, 30, wisp.l);
    });
  });
  // the other paw is on its chest
  if (!k.back) {
    arm(k, sable, 31, 35, 27.5, 38.5, 2, 1.8);
    beckon();
  }
  // small round ears, a dark mask, a pale muzzle
  for (const s of [-1, 1]) p.part(c, () => {
    p.ball(30.5 + s * 6, 10.5, 2.8, 2.8, c);
    if (!k.back) p.masked(() => p.oval(30.5 + s * 5.8, 11, 1.4, 1.5, sable.m));
  });
  p.part(c, () => {
    p.ball(30.5, 16, 7.8, 6.8, c);
    if (!k.back) p.masked(() => {
      p.oval(30.5, 15.4, 8, 2.7, sable.m);
      p.oval(30.5, 19.8, 3.8, 3, w.m);
    });
  });
  if (!k.back) p.part(null, () => {
    // bright eyes in the mask, each with the light in it
    for (const s of [-1, 1]) {
      p.oval(30.5 + s * 3.8, 15.4, 1.6, 1.8, BLACK);
      if (k.small) continue;
      p.dot(30.5 + s * 3.8 + 0.5, 14.6, wisp.l);
      p.line(30.5 + s * 3.8 - 1.5, 17.6, 30.5 + s * 3.8 + 1.5, 17.6, sable.l);
    }
    p.oval(30.5, 18.4, 1.2, 0.9, hex('#e88898'));
    if (!k.small) p.line(29.5, 20.6, 31.5, 20.6, sable.o);
  });
};

export const N_TRICKSTER: Record<string, Plan> = { shadekit, duskprowl, umbralynx, huelet, prismcuttle, mirrorcuttle, hazepup, miragejackal, glintfisher, wispferret };
