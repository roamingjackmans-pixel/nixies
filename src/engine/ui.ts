// Text boxes, menus and screen fades, all promise-based: `await say('Hello'); const i = await choose(['Yes', 'No']);`
import { Input, overlays, pop, push, tween, wait, type Layer } from './core';
import { BOX, H, W, box, ink, lit, rect, text, tiny, type BoxStyle, type Ctx } from './gfx';
import { MAIN, TINY, measure, wrap } from './font';
import { sfx } from './audio';

export const uiOpts = { textSpeed: 1 };
const CPS = [28, 55, 110, 9999];

// ------------------------------------------------------------------ message box

export interface SayOpts {
  /** name shown on a tab above the box */
  who?: string;
  style?: keyof typeof BOX;
  /** close by itself after this many ms instead of waiting for a button */
  auto?: number;
  /** leave the box on screen when done (the caller closes it) */
  hold?: boolean;
  y?: number;
}

class MessageBox implements Layer {
  passUpdate = true;
  lines: string[] = [];
  shown = 0;
  page = 0;
  done: (() => void) | null = null;
  t = 0;
  full = false;
  who = '';
  style: keyof typeof BOX = 'plain';
  auto = 0;
  hold = false;
  y = H - 46;
  blink = 0;

  start(textIn: string, o: SayOpts): Promise<void> {
    this.lines = wrap(textIn, W - 24);
    this.page = 0;
    this.shown = 0;
    this.full = false;
    this.who = o.who ?? '';
    this.style = o.style ?? 'plain';
    this.auto = o.auto ?? 0;
    this.hold = !!o.hold;
    this.y = o.y ?? H - 46;
    this.t = 0;
    return new Promise((res) => (this.done = res));
  }
  pageText(): string[] {
    return this.lines.slice(this.page * 2, this.page * 2 + 2);
  }
  update(dt: number, top: boolean): void {
    this.blink += dt;
    const cur = this.pageText();
    const total = cur.join('').length;
    if (!this.full) {
      const before = Math.floor(this.shown);
      this.shown += (CPS[uiOpts.textSpeed] ?? 55) * (dt / 1000) * (Input.held('a') || Input.held('b') ? 3 : 1);
      if (Math.floor(this.shown) > before && Math.floor(this.shown) % 3 === 0) sfx('text');
      if (this.shown >= total) {
        this.shown = total;
        this.full = true;
        this.t = 0;
      } else if (top && Input.anyHit()) {
        Input.eat();
        this.shown = total;
        this.full = true;
        this.t = 0;
        return;
      }
      return;
    }
    this.t += dt;
    const last = (this.page + 1) * 2 >= this.lines.length;
    const go = this.auto ? this.t >= this.auto : top && Input.anyHit();
    if (!go) return;
    if (!this.auto) {
      Input.eat();
      sfx('select');
    }
    if (!last) {
      this.page++;
      this.shown = 0;
      this.full = false;
      return;
    }
    const d = this.done;
    this.done = null;
    if (!this.hold) pop(this);
    d?.();
  }
  draw(c: Ctx): void {
    box(c, 2, this.y, W - 4, 44, this.style);
    if (this.who) {
      const w = measure(this.who) + 12;
      box(c, 6, this.y - 11, w, 15, this.style);
      rect(c, 10, this.y + 1, w - 8, 3, BOX[this.style]!.fill);
      ink(c, this.who, 12, this.y - 7);
    }
    let left = Math.floor(this.shown);
    const cur = this.pageText();
    cur.forEach((line, i) => {
      // nothing of a line until the one above it is done (a negative end would count back from the end of the line)
      const part = line.slice(0, Math.max(0, left));
      left -= line.length;
      if (part) (this.style === 'dark' ? lit : ink)(c, part, 12, this.y + 9 + i * 14);
    });
    if (this.full && !this.auto && Math.floor(this.blink / 300) % 2 === 0) text(c, '▼', W - 18, this.y + 30, { color: '#e04848' });
  }
}

let held: MessageBox | null = null;

/** show text in the message box and wait for the player to read it */
export async function say(textIn: string, o: SayOpts = {}): Promise<void> {
  closeSay();
  const m = new MessageBox();
  push(m);
  if (o.hold) held = m;
  await m.start(textIn, o);
}

/** remove a message box left up with { hold: true } */
export function closeSay(): void {
  if (held) {
    pop(held);
    held = null;
  }
}

// ------------------------------------------------------------------ choice menus

export interface MenuItem {
  label: string;
  right?: string;
  disabled?: boolean;
  color?: string;
}

export interface MenuOpts {
  x?: number;
  y?: number;
  w?: number;
  rows?: number;
  /** index returned by B (default -1; pass null to forbid cancelling) */
  cancel?: number | null;
  start?: number;
  title?: string;
  style?: BoxStyle | keyof typeof BOX;
  /** called when the cursor moves */
  onMove?: (i: number) => void;
  /** drawn under the menu every frame */
  under?: (c: Ctx, i: number) => void;
  /** right-align the box to x */
  right?: boolean;
  /** an extra button: returns -2 - n when pressed ('menu' key) */
  extra?: boolean;
  /** when this settles while the menu is still open, the menu closes and returns INTERRUPTED (to redraw it) */
  interrupt?: Promise<unknown>;
  /** lay the choices out in this many columns, read down each in turn (`w` is then one column's width; no scrolling) */
  cols?: number;
}

/** what choose() returns when its `interrupt` came first */
export const INTERRUPTED = -100;

class Menu implements Layer {
  i = 0;
  top = 0;
  done!: (v: number) => void;
  x: number;
  y: number;
  w: number;
  rows: number;
  cols: number;
  t = 0;
  constructor(public items: MenuItem[], public o: MenuOpts) {
    this.cols = Math.max(1, o.cols ?? 1);
    this.rows = this.cols > 1 ? Math.ceil(items.length / this.cols) : Math.min(o.rows ?? 8, items.length);
    let w = o.w ?? 0;
    if (!w) {
      for (const it of items) w = Math.max(w, measure(it.label) + (it.right ? measure(it.right) + 10 : 0));
      if (o.title) w = Math.max(w, measure(o.title));
      w += 26;
    }
    this.w = w;
    const h = this.rows * 13 + 12 + (o.title ? 12 : 0);
    this.x = o.x ?? W - w * this.cols - 2;
    if (o.right && o.x !== undefined) this.x = o.x - w * this.cols;
    this.y = o.y ?? 2;
    if (this.y + h > H) this.y = H - h;
    this.i = Math.max(0, Math.min(items.length - 1, o.start ?? 0));
    this.fix();
  }
  fix(): void {
    if (this.cols > 1) return;
    if (this.i < this.top) this.top = this.i;
    if (this.i >= this.top + this.rows) this.top = this.i - this.rows + 1;
  }
  move(d: number): void {
    const n = this.items.length;
    this.i = (this.i + d + n) % n;
    this.fix();
    sfx('move');
    this.o.onMove?.(this.i);
  }
  update(dt: number, top: boolean): void {
    this.t += dt;
    if (!top) return;
    if (Input.rep('up')) this.move(-1);
    else if (Input.rep('down')) this.move(1);
    else if (this.cols > 1 && (Input.rep('left') || Input.rep('right'))) {
      // across to the same row of the next column (the last column may be shorter)
      const to = this.i + (Input.rep('left') ? -this.rows : this.rows);
      if (to >= 0 && to < this.rows * this.cols) this.move(Math.min(this.items.length - 1, to) - this.i);
    }
    const y0 = this.y + 7 + (this.o.title ? 12 : 0);
    const tap = Input.tap();
    if (tap) {
      if (tap.x >= this.x && tap.x < this.x + this.w * this.cols && tap.y >= y0 && tap.y < y0 + this.rows * 13) {
        const row = this.cols > 1 ? Math.floor((tap.x - this.x) / this.w) * this.rows + Math.floor((tap.y - y0) / 13) : this.top + Math.floor((tap.y - y0) / 13);
        if (row < this.items.length) {
          if (row === this.i) return this.pick();
          this.i = row;
          this.o.onMove?.(this.i);
          sfx('move');
        }
        Input.eatTap();
      } else if (this.o.cancel !== null) {
        Input.eat();
        sfx('back');
        return this.finish(this.o.cancel ?? -1);
      }
    }
    if (Input.hit('a')) return this.pick();
    if (Input.hit('b') && this.o.cancel !== null) {
      Input.eat();
      sfx('back');
      return this.finish(this.o.cancel ?? -1);
    }
    if (this.o.extra && Input.hit('menu')) {
      Input.eat();
      return this.finish(-2 - this.i);
    }
  }
  pick(): void {
    Input.eat();
    if (this.items[this.i]?.disabled) {
      sfx('nope');
      return;
    }
    sfx('select');
    this.finish(this.i);
  }
  finished = false;
  finish(v: number): void {
    if (this.finished) return;
    this.finished = true;
    pop(this);
    this.done(v);
  }
  draw(c: Ctx): void {
    this.o.under?.(c, this.i);
    const h = this.rows * 13 + 12 + (this.o.title ? 12 : 0);
    box(c, this.x, this.y, this.w * this.cols, h, this.o.style ?? 'plain');
    let y = this.y + 7;
    if (this.o.title) {
      ink(c, this.o.title, this.x + 8, y, { color: '#3868b0' });
      y += 12;
    }
    for (let col = 0; col < this.cols; col++) {
      const x = this.x + col * this.w;
      for (let r = 0; r < this.rows; r++) {
        const k = this.cols > 1 ? col * this.rows + r : this.top + r;
        const it = this.items[k];
        if (!it) break;
        const yy = y + r * 13;
        if (k === this.i) text(c, '▶', x + 7, yy + 1, { color: '#e04848' });
        ink(c, it.label, x + 16, yy, it.disabled ? { color: '#a0a0a8', shadow: '#d8d8e0' } : it.color ? { color: it.color } : {});
        if (it.right) ink(c, it.right, x + this.w - 8, yy, { align: 'right', ...(it.disabled ? { color: '#a0a0a8', shadow: '#d8d8e0' } : {}) });
      }
    }
    if (this.cols > 1) return;
    if (this.top > 0) text(c, '▲', this.x + this.w - 12, this.y + 2, { color: '#3868b0' });
    if (this.top + this.rows < this.items.length) text(c, '▼', this.x + this.w - 12, this.y + h - 8, { color: '#3868b0' });
  }
}

/** a list to pick from; resolves to the index, or the cancel value */
export function choose(items: (string | MenuItem)[], o: MenuOpts = {}): Promise<number> {
  const m = new Menu(items.map((it) => (typeof it === 'string' ? { label: it } : it)), o);
  push(m);
  void o.interrupt?.then(
    () => m.finish(INTERRUPTED),
    () => m.finish(INTERRUPTED),
  );
  return new Promise((res) => (m.done = res));
}

/** a question with Yes / No; resolves true for Yes */
export async function ask(question: string, o: SayOpts = {}, yesFirst = true): Promise<boolean> {
  await say(question, { ...o, hold: true });
  const i = await choose(yesFirst ? ['Yes', 'No'] : ['No', 'Yes'], { x: W - 52, y: H - 46 - 40, cancel: yesFirst ? 1 : 0 });
  closeSay();
  return yesFirst ? i === 0 : i === 1;
}

/** pick a number with up/down (left/right moves by ten) */
export function pickNumber(max: number, label: (n: number) => string, start = 1): Promise<number> {
  return new Promise((res) => {
    let n = Math.min(start, max);
    const l: Layer = {
      update(_dt, top) {
        if (!top) return;
        if (Input.rep('up')) n = n >= max ? 1 : n + 1;
        else if (Input.rep('down')) n = n <= 1 ? max : n - 1;
        else if (Input.rep('right')) n = Math.min(max, n + 10);
        else if (Input.rep('left')) n = Math.max(1, n - 10);
        else if (Input.hit('a') || Input.tapIn(W - 110, H - 80, 108, 30)) {
          Input.eat();
          sfx('select');
          pop(l);
          res(n);
        } else if (Input.hit('b')) {
          Input.eat();
          sfx('back');
          pop(l);
          res(0);
        } else if (Input.tap()) {
          const t = Input.tap()!;
          if (t.y < H - 80) n = n >= max ? 1 : n + 1;
          else {
            pop(l);
            res(0);
          }
          Input.eatTap();
        }
      },
      draw(c) {
        box(c, W - 110, H - 80, 108, 30);
        ink(c, label(n), W - 102, H - 70);
        text(c, '▲', W - 18, H - 76, { color: '#3868b0' });
        text(c, '▼', W - 18, H - 62, { color: '#3868b0' });
      },
    };
    push(l);
  });
}

// ------------------------------------------------------------------ fades and flashes

const fader = { a: 0, color: '#000000' };
const fadeLayer: Layer = {
  passUpdate: true,
  draw(c) {
    if (fader.a <= 0) return;
    c.globalAlpha = Math.min(1, fader.a);
    c.fillStyle = fader.color;
    c.fillRect(0, 0, W, H);
    c.globalAlpha = 1;
  },
};

/** how dark the screen is faded right now: 0 not at all, 1 black */
export function fadeLevel(): number {
  return fader.a;
}

function keepFadeOnTop(): void {
  if (!overlays.includes(fadeLayer)) overlays.push(fadeLayer);
}

export async function fadeOut(ms = 250, color = '#000000'): Promise<void> {
  fader.color = color;
  keepFadeOnTop();
  const from = fader.a;
  await tween(ms, (k) => (fader.a = from + (1 - from) * k));
  fader.a = 1;
}
export async function fadeIn(ms = 250): Promise<void> {
  keepFadeOnTop();
  // from however dark it is now: fading in when nothing is faded does nothing
  const from = fader.a;
  if (from <= 0) return;
  await tween(ms * from, (k) => (fader.a = from * (1 - k)));
  fader.a = 0;
}
export async function flash(color = '#ffffff', ms = 120): Promise<void> {
  fader.color = color;
  keepFadeOnTop();
  fader.a = 0.8;
  await wait(ms / 2);
  await tween(ms, (k) => (fader.a = 0.8 * (1 - k)));
  fader.a = 0;
}
/** true while the screen is faded out (so a new screen can be put up underneath) */
export function isDark(): boolean {
  return fader.a >= 1;
}

// ------------------------------------------------------------------ small helpers for screens

/** a line of small help text along the bottom edge */
export function hint(c: Ctx, str: string): void {
  rect(c, 0, H - 9, W, 9, '#303848');
  tiny(c, str, 4, H - 7, '#d8e0f0');
}

/** text that never runs past a width: shortens with "..." */
export function clip(str: string, width: number): string {
  if (measure(str, MAIN) <= width) return str;
  let s = str;
  while (s.length > 1 && measure(`${s}…`, MAIN) > width) s = s.slice(0, -1);
  return `${s}…`;
}

/** a brief note at the top of the screen that goes away by itself */
export function toast(str: string, ms = 1600): void {
  let t = 0;
  const w = measure(str) + 16;
  const l: Layer = {
    passUpdate: true,
    update(dt) {
      t += dt;
      if (t > ms) {
        const i = overlays.indexOf(l);
        if (i >= 0) overlays.splice(i, 1);
      }
    },
    draw(c) {
      const y = Math.min(4, -16 + t * 0.12, 4 + (ms - t) * 0.12 - 0);
      box(c, Math.floor((W - w) / 2), Math.round(y), w, 17, 'dark');
      lit(c, str, W / 2, Math.round(y) + 4, { align: 'center' });
    },
  };
  overlays.unshift(l);
}

// ------------------------------------------------------------------ custom pick screens

export interface PickOpts {
  count: number;
  start?: number;
  /** draw the whole screen with item i highlighted */
  draw(c: Ctx, i: number, t: number): void;
  /** where item i is on screen, for taps */
  rect?(i: number): [number, number, number, number];
  cols?: number;
  /** B returns -1 (default true) */
  cancel?: boolean;
  /** left / right return -10 / -11 instead of moving (single-column screens) */
  lr?: boolean;
  /** the menu button returns -2 - i */
  extra?: boolean;
  /** the menu button returns this instead (tabs: next tab) */
  menuCode?: number;
  /** more places to tap (a row of tabs): tapping zone k returns TAPPED - k */
  taps?: [number, number, number, number][];
  /** sees every tap on the screen first (it does not use it up) */
  onTap?(x: number, y: number): void;
  /** called every frame the screen is on top, with the milliseconds since the last */
  tick?(dt: number): void;
  opaque?: boolean;
  onMove?(i: number): void;
  /** when this settles while the screen is still up, it closes and returns PICK_INTERRUPTED (the caller looks again) */
  interrupt?: Promise<unknown>;
}

/** what pickScreen returns for a tap on its `taps` zone 0 (zone k is TAPPED - k) */
export const TAPPED = -100;
/** what pickScreen returns when its `interrupt` came first */
export const PICK_INTERRUPTED = -1000;

/** a full-screen picker drawn by the caller: resolves to the chosen index, or a negative code */
export function pickScreen(o: PickOpts): Promise<number> {
  return new Promise((res) => {
    let i = Math.max(0, Math.min(o.count - 1, o.start ?? 0));
    let t = 0;
    const cols = o.cols ?? 1;
    let over = false;
    const done = (v: number): void => {
      if (over) return;
      over = true;
      pop(l);
      res(v);
    };
    void o.interrupt?.then(
      () => done(PICK_INTERRUPTED),
      () => done(PICK_INTERRUPTED),
    );
    const move = (d: number): void => {
      if (!o.count) return;
      i = (i + d + o.count * 8) % o.count;
      sfx('move');
      o.onMove?.(i);
    };
    const l: Layer = {
      opaque: o.opaque ?? true,
      update(dt, top) {
        t += dt;
        if (!top) return;
        o.tick?.(dt);
        if (Input.rep('up')) move(-cols);
        else if (Input.rep('down')) move(cols);
        else if (Input.rep('left')) {
          if (o.lr) return done(-10);
          if (cols > 1) move(-1);
        } else if (Input.rep('right')) {
          if (o.lr) return done(-11);
          if (cols > 1) move(1);
        }
        const tap = Input.tap();
        if (tap) o.onTap?.(tap.x, tap.y);
        if (tap && o.taps) {
          const k = o.taps.findIndex(([x, y, w, h]) => tap.x >= x && tap.x < x + w && tap.y >= y && tap.y < y + h);
          if (k >= 0) {
            Input.eatTap();
            sfx('move');
            return done(TAPPED - k);
          }
        }
        if (tap && o.rect) {
          for (let k = 0; k < o.count; k++) {
            const [x, y, w, h] = o.rect(k);
            if (tap.x >= x && tap.x < x + w && tap.y >= y && tap.y < y + h) {
              Input.eatTap();
              if (k === i) {
                sfx('select');
                return done(i);
              }
              i = k;
              sfx('move');
              o.onMove?.(i);
              return;
            }
          }
        }
        if (Input.hit('a')) {
          Input.eat();
          if (!o.count) return;
          sfx('select');
          return done(i);
        }
        if (Input.hit('b') && o.cancel !== false) {
          Input.eat();
          sfx('back');
          return done(-1);
        }
        if (o.menuCode !== undefined && Input.hit('menu')) {
          Input.eat();
          sfx('move');
          return done(o.menuCode);
        }
        if (o.extra && Input.hit('menu')) {
          Input.eat();
          return done(-2 - i);
        }
      },
      draw(c) {
        o.draw(c, i, t);
      },
    };
    push(l);
  });
}

/** draw wrapped text; returns the y after the last line */
export function para(c: Ctx, str: string, x: number, y: number, w: number, o: { lineH?: number; max?: number; color?: string; small?: boolean; light?: boolean } = {}): number {
  const lines = wrap(str, w, o.small ? TINY : MAIN).slice(0, o.max ?? 99);
  const lh = o.lineH ?? (o.small ? 7 : 12);
  for (const ln of lines) {
    if (o.small) tiny(c, ln, x, y, o.color ?? '#404858');
    else if (o.light) lit(c, ln, x, y);
    else ink(c, ln, x, y, o.color ? { color: o.color } : {});
    y += lh;
  }
  return y;
}
