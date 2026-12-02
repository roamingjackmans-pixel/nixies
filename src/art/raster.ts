// A small pixel-art rasterizer. Everything in the game is drawn with it in code: shapes are filled into a pixel
// buffer with a three-tone colour ramp lit from the top-left, each part gets a dark outline, and the result becomes
// a canvas (or, in tools, a PNG). It has no DOM in it, so tests and scripts can use it too.

/** packed 0xAABBGGRR (the byte order ImageData wants on little-endian machines) */
export type Col = number;

export function rgb(r: number, g: number, b: number, a = 255): Col {
  return ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

export function hex(h: string): Col {
  let s = h.replace('#', '');
  if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  const n = parseInt(s, 16);
  return rgb((n >> 16) & 255, (n >> 8) & 255, n & 255);
}

export function toHex(c: Col): string {
  const r = c & 255;
  const g = (c >> 8) & 255;
  const b = (c >> 16) & 255;
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function toHsl(c: Col): [number, number, number] {
  const r = (c & 255) / 255;
  const g = ((c >> 8) & 255) / 255;
  const b = ((c >> 16) & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

function fromHsl(h: number, s: number, l: number): Col {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(1, s));
  l = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgb(Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255));
}

/** shift a colour: hue in degrees, saturation and lightness as multipliers */
export function shift(c: Col, dh: number, ks: number, kl: number): Col {
  const [h, s, l] = toHsl(c);
  return fromHsl(h + dh, s * ks, l * kl);
}

export function lighten(c: Col, k: number): Col {
  const [h, s, l] = toHsl(c);
  return fromHsl(h, s, l + (1 - l) * k);
}

export function mix(a: Col, b: Col, k: number): Col {
  const f = (sh: number): number => Math.round(((a >> sh) & 255) * (1 - k) + ((b >> sh) & 255) * k);
  return rgb(f(0), f(8), f(16));
}

/** outline, shadow, base, light: a pixel-art ramp whose shadows lean cool and lights lean warm */
export interface Ramp {
  o: Col;
  d: Col;
  m: Col;
  l: Col;
  /** deep shadow and specular, for big round shapes */
  dd?: Col;
  h?: Col;
}

const rampCache = new Map<string, Ramp>();
export function ramp(base: string | Col): Ramp {
  const key = String(base);
  let r = rampCache.get(key);
  if (r) return r;
  const m = typeof base === 'string' ? hex(base) : base;
  const [h, s, l] = toHsl(m);
  // toward blue-violet in the shadows, toward yellow in the lights
  const cool = h > 60 && h < 250 ? 14 : -14;
  r = {
    o: fromHsl(h + cool * 1.6, Math.min(1, s * 1.1 + 0.08), Math.max(0.07, l * 0.34)),
    d: fromHsl(h + cool, Math.min(1, s * 1.08 + 0.03), l * 0.72),
    m,
    l: fromHsl(h - cool * 0.7, s * 0.95, l + (1 - l) * 0.42),
    dd: fromHsl(h + cool * 1.4, Math.min(1, s * 1.1 + 0.05), l * 0.54),
    h: fromHsl(h - cool, s * 0.8, l + (1 - l) * 0.72),
  };
  rampCache.set(key, r);
  return r;
}

export const CLEAR: Col = 0;
export const BLACK = hex('#181820');
export const WHITEC = hex('#ffffff');

export class Raster {
  w: number;
  h: number;
  px: Uint32Array;
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.px = new Uint32Array(w * h);
  }
  get(x: number, y: number): Col {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.px[y * this.w + x]!;
  }
  set(x: number, y: number, c: Col): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.px[y * this.w + x] = c;
  }
  /** only where something is already drawn */
  over(x: number, y: number, c: Col): void {
    x = Math.round(x);
    y = Math.round(y);
    if (this.get(x, y)) this.px[y * this.w + x] = c;
  }
  rect(x: number, y: number, w: number, h: number, c: Col): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  /** flat filled ellipse */
  oval(cx: number, cy: number, rx: number, ry: number, c: Col, onlyOver = false): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) {
          if (onlyOver) this.over(x, y, c);
          else this.set(x, y, c);
        }
      }
  }
  /** a lit ball: light from the top-left, a shadow crescent at the bottom-right */
  ball(cx: number, cy: number, rx: number, ry: number, r: Ramp, lightK = 1): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        const q = dx * dx + dy * dy;
        if (q > 1) continue;
        const v = -dx * 0.55 - dy * 0.75 + Math.sqrt(1 - q) * 0.25;
        const big = rx >= 5 && ry >= 5;
        let c = r.m;
        if (v < -0.7 && big) c = r.dd ?? r.d;
        else if (v < -0.4) c = r.d;
        else if (v < -0.3 && big && (x + y) % 2 === 0) c = r.d;
        else if (v > 0.84 * (2 - lightK) && rx >= 7 && ry >= 7) c = r.h ?? r.l;
        else if (v > 0.66 * (2 - lightK) && rx > 2.5 && ry > 2.5) c = r.l;
        else if (v > 0.58 * (2 - lightK) && big && (x + y) % 2 === 0) c = r.l;
        this.set(x, y, c);
      }
  }
  /** filled convex or concave polygon (even-odd scanline) */
  poly(pts: [number, number][], c: Col): void {
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of pts) {
      minY = Math.min(minY, p[1]);
      maxY = Math.max(maxY, p[1]);
    }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const yy = y + 0.5;
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i]!;
        const b = pts[(i + 1) % pts.length]!;
        if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + ((yy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]!); x < Math.round(xs[i + 1]!); x++) this.set(x, y, c);
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: Col): void {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
  }
  /** a tapering capsule from (x0,y0) radius r0 to (x1,y1) radius r1 */
  limb(x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, c: Col): void {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2);
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const r = r0 + (r1 - r0) * k;
      this.oval(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, r, r, c);
    }
  }
  /** a curved tapering limb through a control point */
  curve(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, r0: number, r1: number, c: Col): void {
    const n = 28;
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const a = (1 - k) * (1 - k);
      const b = 2 * (1 - k) * k;
      const d = k * k;
      const r = r0 + (r1 - r0) * k;
      this.oval(a * x0 + b * cx + d * x1, a * y0 + b * cy + d * y1, r, r, c);
    }
  }
  /** bevel-shade flat colour: pixels of `r.m` get a shadow at the lower-right edge and a light at the upper-left */
  bevel(r: Ramp, depth = 1): void {
    const src = this.px.slice();
    const at = (x: number, y: number): Col => (x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : src[y * this.w + x]!);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (at(x, y) !== r.m) continue;
        let dark = false;
        for (let k = 1; k <= depth; k++) if (!at(x + k, y) || !at(x, y + k)) dark = true;
        if (dark) this.px[y * this.w + x] = r.d;
        else if (!at(x - 1, y) || !at(x, y - 1) || !at(x - 1, y - 1)) this.px[y * this.w + x] = r.l;
      }
  }
  /** a 1 px outline around everything drawn so far */
  outline(c: Col): void {
    const add: number[] = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (this.px[y * this.w + x]) continue;
        if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) add.push(y * this.w + x);
      }
    for (const i of add) this.px[i] = c;
  }
  /**
   * Draw a part on its own layer, outline it, and lay it over this raster. mode 'full' keeps the whole outline (the
   * part reads as separate); 'outer' keeps it only where nothing is underneath (the part merges into the body).
   */
  part(o: Col | null, fn: (l: Raster) => void, mode: 'full' | 'outer' = 'full', lite?: Col): void {
    const l = new Raster(this.w, this.h);
    fn(l);
    const fill = l.px.slice();
    if (o !== null) l.outline(o);
    const lit = o !== null && lite !== undefined ? lite : o;
    for (let i = 0; i < l.px.length; i++) {
      let c = l.px[i]!;
      if (!c) continue;
      if (!fill[i]) {
        if (mode === 'outer' && this.px[i]) continue;
        // an outline pixel whose part lies below or to the right of it is on the lit edge
        const x = i % this.w;
        if (lit !== o && ((x + 1 < this.w && fill[i + 1]) || fill[i + this.w]) && !(x > 0 && fill[i - 1]) && !(i >= this.w && fill[i - this.w])) c = lit!;
      }
      this.px[i] = c;
    }
  }
  blit(src: Raster, dx: number, dy: number): void {
    for (let y = 0; y < src.h; y++)
      for (let x = 0; x < src.w; x++) {
        const c = src.px[y * src.w + x]!;
        if (c) this.set(x + dx, y + dy, c);
      }
  }
  flipX(): Raster {
    const out = new Raster(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) out.px[y * this.w + (this.w - 1 - x)] = this.px[y * this.w + x]!;
    return out;
  }
  /** replace colours through a function (palette swaps) */
  recolor(fn: (c: Col) => Col): Raster {
    const out = new Raster(this.w, this.h);
    const cache = new Map<Col, Col>();
    for (let i = 0; i < this.px.length; i++) {
      const c = this.px[i]!;
      if (!c) continue;
      let n = cache.get(c);
      if (n === undefined) {
        n = fn(c);
        cache.set(c, n);
      }
      out.px[i] = n;
    }
    return out;
  }
  /** the box that holds every drawn pixel */
  bounds(): { x: number; y: number; w: number; h: number } {
    let x0 = this.w;
    let y0 = this.h;
    let x1 = -1;
    let y1 = -1;
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (this.px[y * this.w + x]) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    return x1 < 0 ? { x: 0, y: 0, w: 0, h: 0 } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
  bytes(): Uint8ClampedArray {
    return new Uint8ClampedArray(this.px.buffer, this.px.byteOffset, this.px.length * 4);
  }
}

/** a raster as a canvas (browser only) */
export function toCanvas(r: Raster): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = r.w;
  c.height = r.h;
  const g = c.getContext('2d')!;
  const img = g.createImageData(r.w, r.h);
  img.data.set(r.bytes());
  g.putImageData(img, 0, 0);
  return c;
}
