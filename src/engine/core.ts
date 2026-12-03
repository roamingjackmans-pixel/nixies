// The game loop, the stack of screens ("layers") and promise-based timing, so game flow can be written as plain
// async functions: `await wait(300); await tween(200, t => ...)`.
import { ctx } from './gfx';
import { Input, muteInput, pollInput } from './input';

export interface Layer {
  /** called every logic frame; `top` is true for the layer that owns input */
  update?(dt: number, top: boolean): void;
  draw(c: CanvasRenderingContext2D): void;
  /** layers under an opaque one are not drawn */
  opaque?: boolean;
  /** layers under this one still update (default: they are frozen) */
  passUpdate?: boolean;
}

export const layers: Layer[] = [];
/** always updated and drawn on top of every layer; they never get input (fades, toasts) */
export const overlays: Layer[] = [];

/**
 * When set, this layer is drawn over everything and owns input: every other layer goes on updating, but none is on
 * top and none hears a button (Soullocke's "waiting for your partner" box, which can come up in the middle of anything).
 */
export const gate: { layer: Layer | null } = { layer: null };

export function push<T extends Layer>(l: T): T {
  layers.push(l);
  return l;
}
export function pop(l: Layer): void {
  const i = layers.lastIndexOf(l);
  if (i >= 0) layers.splice(i, 1);
}
export function topLayer(): Layer | undefined {
  return layers[layers.length - 1];
}

interface Task {
  t: number;
  dur: number;
  fn?: (k: number) => void;
  done: () => void;
}
const tasks: Task[] = [];
/** game time in ms (advances only while the loop runs) */
export let now = 0;
/** frames drawn, for cheap animation phases */
export let frame = 0;
/** multiplies time for waits and tweens (the battle speed option) */
/** speed: how fast waits and tweens run (the battle speed option). turbo: whole-game fast-forward, for tests. */
export const clock = { speed: 1, turbo: 1 };

export function wait(ms: number): Promise<void> {
  return new Promise((done) => tasks.push({ t: 0, dur: ms, done }));
}

/** calls fn(k) every frame with k going 0 to 1 over `ms` */
export function tween(ms: number, fn: (k: number) => void): Promise<void> {
  return new Promise((done) => {
    fn(0);
    tasks.push({ t: 0, dur: ms, fn, done });
  });
}

export const ease = {
  out: (k: number): number => 1 - (1 - k) * (1 - k),
  in: (k: number): number => k * k,
  inOut: (k: number): number => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k)),
  back: (k: number): number => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
};

/** resolves on the next frame in which `test()` is true */
export function until(test: () => boolean): Promise<void> {
  return new Promise((done) => {
    const l: Task = { t: 0, dur: Infinity, fn: () => {
      if (test()) {
        l.dur = 0;
      }
    }, done };
    tasks.push(l);
  });
}

const STEP = 1000 / 60;
let acc = 0;
let last = 0;
let running = false;
export const perf = { fps: 60, ms: 0 };
let fpsT = 0;
let fpsN = 0;

function logic(dt: number): void {
  now += dt;
  pollInput(dt);
  // tasks first so awaited steps see fresh input in the same frame
  for (let i = 0; i < tasks.length; i++) {
    const k = tasks[i]!;
    k.t += dt * clock.speed;
    if (k.fn) k.fn(k.dur === Infinity ? 0 : Math.min(1, k.t / Math.max(1, k.dur)));
    if (k.t >= k.dur) {
      tasks.splice(i--, 1);
      k.done();
    }
  }
  // which layers update: from the top down until one does not pass
  let first = layers.length - 1;
  while (first > 0 && layers[first]!.passUpdate) first--;
  const snapshot = layers.slice(first);
  const held = gate.layer;
  const top = held ? undefined : layers[layers.length - 1];
  for (const l of snapshot) {
    muteInput(l !== top);
    l.update?.(dt, l === top);
  }
  muteInput(true);
  for (const o of overlays.slice()) o.update?.(dt, false);
  muteInput(false);
  // (the overlays may have just put the gate up or taken it down: it gets its first frame next time round)
  if (held && gate.layer === held) held.update?.(dt, true);
}

function render(): void {
  let from = layers.length - 1;
  while (from > 0 && !layers[from]!.opaque) from--;
  for (let i = Math.max(0, from); i < layers.length; i++) layers[i]!.draw(ctx);
  for (const o of overlays) o.draw(ctx);
  gate.layer?.draw(ctx);
  frame++;
}

function tick(t: number): void {
  if (!running) return;
  requestAnimationFrame(tick);
  const d = Math.min(100, t - last);
  last = t;
  acc += d * clock.turbo;
  const t0 = performance.now();
  let n = 0;
  const most = 5 * clock.turbo;
  while (acc >= STEP && n < most) {
    logic(STEP);
    acc -= STEP;
    n++;
  }
  if (n === most) acc = 0;
  if (n > 0) render();
  perf.ms = perf.ms * 0.9 + (performance.now() - t0) * 0.1;
  fpsN++;
  fpsT += d;
  if (fpsT >= 500) {
    perf.fps = Math.round((fpsN * 1000) / fpsT);
    fpsT = 0;
    fpsN = 0;
  }
}

export function startLoop(): void {
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(tick);
}

/** for tests and tools: run n logic frames right now */
export function stepFrames(n: number): void {
  for (let i = 0; i < n; i++) logic(STEP);
  render();
}

export { Input };
