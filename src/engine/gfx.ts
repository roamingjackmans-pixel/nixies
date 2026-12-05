// The screen: a 240 x 160 canvas scaled up by whole device pixels, plus text and window drawing.
import { MAIN, TINY, measure, type FontDef } from './font';

export const W = 240;
export const H = 160;

export type Ctx = CanvasRenderingContext2D;

export let screen: HTMLCanvasElement;
export let ctx: Ctx;
/** device pixels per game pixel */
export let scale = 1;

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
}

export function ctxOf(c: HTMLCanvasElement): Ctx {
  const x = c.getContext('2d')!;
  x.imageSmoothingEnabled = false;
  return x;
}

export function initScreen(holder: HTMLElement): void {
  screen = makeCanvas(W, H);
  screen.id = 'screen';
  screen.style.imageRendering = 'pixelated';
  screen.style.display = 'block';
  screen.style.touchAction = 'none';
  holder.append(screen);
  ctx = screen.getContext('2d', { alpha: false })!;
  ctx.imageSmoothingEnabled = false;
}

/** size the canvas to the biggest whole multiple that fits in (availW, availH) CSS px */
export function fitScreen(availW: number, availH: number): { w: number; h: number } {
  const dpr = window.devicePixelRatio || 1;
  let k = Math.floor(Math.min((availW * dpr) / W, (availH * dpr) / H));
  if (k < 1) k = 1;
  scale = k;
  const w = (W * k) / dpr;
  const h = (H * k) / dpr;
  screen.style.width = `${w}px`;
  screen.style.height = `${h}px`;
  return { w, h };
}

// ---------------------------------------------------------------- text

interface Atlas {
  img: HTMLCanvasElement;
  pos: Map<string, { x: number; w: number }>;
}
const atlases = new Map<string, Atlas>();

function atlas(f: FontDef, color: string): Atlas {
  const key = `${f === TINY ? 't' : 'm'}${color}`;
  let a = atlases.get(key);
  if (a) return a;
  const chars = Object.keys(f.glyphs);
  let total = 0;
  for (const ch of chars) total += f.glyphs[ch]![0]!.length + 1;
  const img = makeCanvas(total, f.h);
  const g = ctxOf(img);
  g.fillStyle = color;
  const pos = new Map<string, { x: number; w: number }>();
  let x = 0;
  for (const ch of chars) {
    const rows = f.glyphs[ch]!;
    const w = rows[0]!.length;
    for (let r = 0; r < rows.length; r++) for (let c = 0; c < w; c++) if (rows[r]![c] === '#') g.fillRect(x + c, r, 1, 1);
    pos.set(ch, { x, w });
    x += w + 1;
  }
  a = { img, pos };
  atlases.set(key, a);
  return a;
}

export interface TextOpts {
  color?: string;
  font?: FontDef;
  /** drop shadow colour (one px right and down), FireRed style */
  shadow?: string | null;
  align?: 'left' | 'center' | 'right';
}

export const INK = '#484850';
export const INK_SHADOW = '#c8c8d0';
export const WHITE = '#f8f8f8';
export const WHITE_SHADOW = '#606068';

function run(c: Ctx, a: Atlas, f: FontDef, str: string, x: number, y: number): void {
  for (const ch of str) {
    if (ch === ' ') {
      x += f.space + 1;
      continue;
    }
    const p = a.pos.get(ch) ?? (f === TINY ? a.pos.get(ch.toUpperCase()) : undefined) ?? a.pos.get('?')!;
    c.drawImage(a.img, p.x, 0, p.w, f.h, x, y, p.w, f.h);
    x += p.w + 1;
  }
}

/** draw one line of text with its top-left at (x, y); returns the x just after it */
export function text(c: Ctx, str: string, x: number, y: number, o: TextOpts = {}): number {
  const f = o.font ?? MAIN;
  const w = measure(str, f);
  if (o.align === 'center') x -= Math.floor(w / 2);
  else if (o.align === 'right') x -= w;
  x = Math.round(x);
  y = Math.round(y);
  if (w > 0) c.drawImage(line(f, str, w, o.color ?? INK, o.shadow ?? null), x, y);
  return x + w;
}

/**
 * Each line of text drawn once into a picture of its own and kept: a letter is four little copies (three of them its
 * shadow), so a battle screen was some 250 draws a frame and is now a few dozen.
 */
const lines = new Map<string, HTMLCanvasElement>();
function line(f: FontDef, str: string, w: number, color: string, shadow: string | null): HTMLCanvasElement {
  const key = `${f === TINY ? 't' : 'm'}${color}${shadow ?? ''}\u0000${str}`;
  let img = lines.get(key);
  if (img) return img;
  if (lines.size >= 800) lines.clear();
  img = makeCanvas(w + 2, f.h + 1);
  const g = ctxOf(img);
  if (shadow) {
    const s = atlas(f, shadow);
    run(g, s, f, str, 1, 0);
    run(g, s, f, str, 0, 1);
    run(g, s, f, str, 1, 1);
  }
  run(g, atlas(f, color), f, str, 0, 0);
  lines.set(key, img);
  return img;
}

/** dark text with the light FireRed shadow, for white windows */
export function ink(c: Ctx, str: string, x: number, y: number, o: TextOpts = {}): number {
  return text(c, str, x, y, { color: INK, shadow: INK_SHADOW, ...o });
}

/** white text with a dark shadow, for coloured backgrounds */
export function lit(c: Ctx, str: string, x: number, y: number, o: TextOpts = {}): number {
  return text(c, str, x, y, { color: WHITE, shadow: WHITE_SHADOW, ...o });
}

export function tiny(c: Ctx, str: string, x: number, y: number, color = INK, align: TextOpts['align'] = 'left'): number {
  return text(c, str, x, y, { color, font: TINY, align });
}

// ---------------------------------------------------------------- windows

export interface BoxStyle {
  edge: string;
  rim: string;
  rim2: string;
  fill: string;
}
export const BOX: Record<string, BoxStyle> = {
  /** the standard message / menu window */
  plain: { edge: '#404858', rim: '#70a0c8', rim2: '#a8d0e8', fill: '#f8f8f8' },
  dark: { edge: '#181820', rim: '#585868', rim2: '#888898', fill: '#282830' },
  warm: { edge: '#584030', rim: '#d09050', rim2: '#f0c888', fill: '#fff8e8' },
  pink: { edge: '#583048', rim: '#e078a0', rim2: '#f8b8d0', fill: '#fff4f8' },
  green: { edge: '#284830', rim: '#58a868', rim2: '#a0d8a8', fill: '#f4fff4' },
};

/** a rounded window with a two-tone rim */
export function box(c: Ctx, x: number, y: number, w: number, h: number, style: BoxStyle | keyof typeof BOX = 'plain'): void {
  const s = typeof style === 'string' ? BOX[style]! : style;
  c.fillStyle = s.edge;
  c.fillRect(x + 2, y, w - 4, h);
  c.fillRect(x, y + 2, w, h - 4);
  c.fillRect(x + 1, y + 1, w - 2, h - 2);
  c.fillStyle = s.rim;
  c.fillRect(x + 2, y + 1, w - 4, h - 2);
  c.fillRect(x + 1, y + 2, w - 2, h - 4);
  c.fillStyle = s.rim2;
  c.fillRect(x + 2, y + 2, w - 4, h - 4);
  c.fillStyle = s.rim;
  c.fillRect(x + 3, y + 3, w - 6, h - 6);
  c.fillStyle = s.fill;
  c.fillRect(x + 4, y + 3, w - 8, h - 6);
  c.fillRect(x + 3, y + 4, w - 6, h - 8);
}

/** a flat rounded panel (1 px corner cut) */
export function panel(c: Ctx, x: number, y: number, w: number, h: number, fill: string, edge?: string): void {
  if (edge) {
    c.fillStyle = edge;
    c.fillRect(x + 1, y, w - 2, h);
    c.fillRect(x, y + 1, w, h - 2);
    c.fillStyle = fill;
    c.fillRect(x + 1, y + 1, w - 2, h - 2);
  } else {
    c.fillStyle = fill;
    c.fillRect(x + 1, y, w - 2, h);
    c.fillRect(x, y + 1, w, h - 2);
  }
}

export function rect(c: Ctx, x: number, y: number, w: number, h: number, fill: string): void {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
}

/** health-bar colour for a 0..1 fraction */
export function hpColor(f: number): string {
  return f > 0.5 ? '#58d080' : f > 0.2 ? '#f0c030' : '#e85040';
}

/** an HP-style bar: dark trough, coloured fill */
export function bar(c: Ctx, x: number, y: number, w: number, h: number, f: number, color: string, back = '#404850'): void {
  c.fillStyle = back;
  c.fillRect(x, y, w, h);
  const n = Math.max(f > 0 ? 1 : 0, Math.round(w * Math.max(0, Math.min(1, f))));
  c.fillStyle = color;
  c.fillRect(x, y, n, h);
  if (h >= 3 && n > 0) {
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.fillRect(x, y, n, 1);
  }
}
