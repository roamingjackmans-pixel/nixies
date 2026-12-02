// Buttons (keyboard, gamepad, on-screen pad) and taps on the game screen.
import { H, W, screen } from './gfx';

export type Btn = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'menu';
const BTNS: Btn[] = ['up', 'down', 'left', 'right', 'a', 'b', 'menu'];

const KEYS: Record<string, Btn> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
  KeyZ: 'a', Space: 'a', Enter: 'a', KeyJ: 'a',
  KeyX: 'b', Escape: 'b', Backspace: 'b', ShiftLeft: 'b', ShiftRight: 'b', KeyK: 'b',
  KeyM: 'menu', Tab: 'menu', KeyC: 'menu', KeyP: 'menu',
};

interface BState {
  down: boolean;
  /** went down this frame */
  hit: boolean;
  /** hit, or auto-repeat while held (menus) */
  rep: boolean;
  t: number;
  /** sources holding it (key codes, pad, touch ids) */
  src: Set<string>;
}

const st = {} as Record<Btn, BState>;
for (const b of BTNS) st[b] = { down: false, hit: false, rep: false, t: 0, src: new Set() };
const queued: Btn[] = [];

export interface Tap {
  x: number;
  y: number;
}
let tapNow: Tap | null = null;
let tapQueued: Tap | null = null;
export const pointer = { x: -1, y: -1, down: false };
/** true once a touch has been seen: shows the on-screen pad */
export let touchSeen = false;
const touchListeners: (() => void)[] = [];
export function onTouchSeen(fn: () => void): void {
  touchListeners.push(fn);
}
function sawTouch(): void {
  if (touchSeen) return;
  touchSeen = true;
  for (const fn of touchListeners) fn();
}

export function press(b: Btn, src: string): void {
  const s = st[b];
  if (!s.src.size) queued.push(b);
  s.src.add(src);
}
export function release(b: Btn, src: string): void {
  st[b].src.delete(src);
}
export function releaseAll(): void {
  for (const b of BTNS) st[b].src.clear();
}

function toGame(e: PointerEvent): Tap {
  const r = screen.getBoundingClientRect();
  return { x: Math.floor(((e.clientX - r.left) / r.width) * W), y: Math.floor(((e.clientY - r.top) / r.height) * H) };
}

let typing = false;
/** while true (a text field is open), keys go to the page, not the game */
export function setTyping(v: boolean): void {
  typing = v;
  if (v) releaseAll();
}

export function initInput(): void {
  window.addEventListener('keydown', (e) => {
    if (typing) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    const b = KEYS[e.code];
    if (!b) return;
    e.preventDefault();
    if (!e.repeat) press(b, e.code);
  });
  window.addEventListener('keyup', (e) => {
    const b = KEYS[e.code];
    if (b) release(b, e.code);
  });
  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseAll();
  });
  screen.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') sawTouch();
    const p = toGame(e);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = true;
    tapQueued = p;
    e.preventDefault();
  });
  screen.addEventListener('pointermove', (e) => {
    const p = toGame(e);
    pointer.x = p.x;
    pointer.y = p.y;
  });
  const up = (): void => {
    pointer.down = false;
  };
  screen.addEventListener('pointerup', up);
  screen.addEventListener('pointercancel', up);
  screen.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('touchstart', sawTouch, { passive: true, once: true });
}

const PAD_MAP: [number, Btn][] = [[12, 'up'], [13, 'down'], [14, 'left'], [15, 'right'], [0, 'a'], [2, 'a'], [1, 'b'], [3, 'menu'], [9, 'menu']];
function pollPads(): void {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const want = new Set<Btn>();
  for (const p of pads) {
    if (!p) continue;
    for (const [i, b] of PAD_MAP) if (p.buttons[i]?.pressed) want.add(b);
    const ax = p.axes[0] ?? 0;
    const ay = p.axes[1] ?? 0;
    if (ax < -0.5) want.add('left');
    if (ax > 0.5) want.add('right');
    if (ay < -0.5) want.add('up');
    if (ay > 0.5) want.add('down');
  }
  for (const b of BTNS) {
    if (want.has(b)) {
      if (!st[b].src.has('pad')) press(b, 'pad');
    } else st[b].src.delete('pad');
  }
}

/** call once per logic frame, before anything reads input */
export function pollInput(dtMs: number): void {
  pollPads();
  const hits = new Set(queued);
  queued.length = 0;
  for (const b of BTNS) {
    const s = st[b];
    const down = s.src.size > 0;
    s.hit = hits.has(b);
    s.rep = s.hit;
    if (down || s.hit) {
      s.t = s.hit ? 0 : s.t + dtMs;
      if (!s.hit && down && s.t > 320) {
        s.t -= 90;
        s.rep = true;
      }
    } else s.t = 0;
    s.down = down;
  }
  tapNow = tapQueued;
  tapQueued = null;
}

/** nothing below the top layer may read input this frame */
let muted = false;
export function muteInput(v: boolean): void {
  muted = v;
}

export const Input = {
  /** went down this frame */
  hit: (b: Btn): boolean => !muted && st[b].hit,
  /** hit or auto-repeat */
  rep: (b: Btn): boolean => !muted && st[b].rep,
  held: (b: Btn): boolean => !muted && st[b].down,
  /** the tap that landed this frame, if any */
  tap: (): Tap | null => (muted ? null : tapNow),
  /** was there a tap inside this rectangle this frame? */
  tapIn: (x: number, y: number, w: number, h: number): boolean => {
    const t = muted ? null : tapNow;
    return !!t && t.x >= x && t.y >= y && t.x < x + w && t.y < y + h;
  },
  /** use up this frame's tap and button hits so nothing else reacts to them */
  eat: (): void => {
    tapNow = null;
    for (const b of BTNS) {
      st[b].hit = false;
      st[b].rep = false;
    }
  },
  eatTap: (): void => {
    tapNow = null;
  },
  anyHit: (): boolean => !muted && (st.a.hit || st.b.hit || !!tapNow),
};
