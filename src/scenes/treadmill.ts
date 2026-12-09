// The Treadmill (2026-12-09): a key item from the Snack Chef in Port Brine (the house beside the Care Club). Used from
// the Bag, it is set down where you stand and you run in place on it at four times the scooter's pace. Every stride
// is a step like any other (Save.steps): the pair at the Daycare comes nearer an egg and the eggs you carry nearer
// hatching. Nothing else happens on it: no tall grass, no tamers, no doors. The game's clock runs, as it does while
// you walk about. B and you hop off, fold it up and put it back in the Bag; an egg that is ready hatches, and you
// hop back on.
//
// The Bag only asks for it (`treadmill.pending`); the overworld sets it down once the menus are closed
// (Overworld.pause, then Overworld.treadmill), and draws the machine under you while `running` is set.
import { Input, push, pop, type Layer } from '../engine/core';
import { W, bar, box, lit, rect, tiny, type Ctx } from '../engine/gfx';
import { hint, toast } from '../engine/ui';
import { EGG_STEPS, SHELF_MAX, gearKinds, parents, readyEgg, stepDaycare } from '../game/breed';
import { advance } from '../game/clock';
import { G } from '../game/state';

/** real milliseconds a stride takes: the scooter takes 105 a tile, and this is four times as quick */
export const STRIDE_MS = 105 / 4;

/** asked for from the Bag; `running` while it is down and you are on it (the overworld draws the machine and your stride) */
export const treadmill = { pending: false, running: false, t: 0 };

/** one stride: a step for the save, the Daycare and the eggs (as Overworld.arrived does for a step on the map) */
export function stride(): void {
  G.save.steps++;
  if (G.flash) return;
  const shelf = G.save.daycare.shelf.length;
  stepDaycare(G.save.daycare, G.save.eggs, G.rng, { ot: G.save.name, otId: G.save.id });
  if (G.save.daycare.shelf.length > shelf) toast('The Nanny texts you: "Egg."', 2200);
}

/**
 * Run until a button is pressed ('off') or an egg in the basket is ready to hatch ('egg'). `steps` counts the
 * strides of this go on the machine (it carries on from one hatching to the next).
 */
export function run(steps: { n: number }): Promise<'off' | 'egg'> {
  return new Promise((done) => {
    let acc = 0;
    let over = false;
    const finish = (r: 'off' | 'egg'): void => {
      if (over) return;
      over = true;
      pop(l);
      done(r);
    };
    const l: Layer & { mill: true } = {
      mill: true,
      passUpdate: true,
      update(dt, top) {
        if (over) return;
        treadmill.t += dt;
        // the clock runs: you are out and about, if not going anywhere
        G.save.time = advance(G.save.time ?? 0, dt);
        acc += dt;
        while (acc >= STRIDE_MS) {
          acc -= STRIDE_MS;
          steps.n++;
          stride();
          if (readyEgg(G.save.eggs) >= 0) return finish('egg');
        }
        if (top && Input.hit('b')) {
          Input.eat();
          finish('off');
        }
      },
      draw(c) {
        drawPanel(c, steps.n);
      },
    };
    push(l);
  });
}

/** the box at the top: strides so far, the next egg at the Daycare, and the soonest egg in the basket */
function drawPanel(c: Ctx, n: number): void {
  const d = G.save.daycare;
  const eggs = G.save.eggs.filter((e) => e.left > 0);
  const kinds = gearKinds(d.gear);
  const rows: [string, number | null][] = [];
  if (parents(d.pair)) rows.push(['NEXT EGG', d.shelf.length >= SHELF_MAX ? null : Math.min(1, d.steps / EGG_STEPS)]);
  if (eggs.length) {
    const pace = kinds.includes('hatch') ? 2 : 1;
    const soon = eggs.reduce((a, e) => (e.left < a.left ? e : a));
    rows.push([`EGGS ${eggs.length}: ${Math.ceil(soon.left / pace)} TO GO`, 1 - soon.left / Math.max(1, soon.total)]);
  }
  const h = 24 + rows.length * 10;
  box(c, 4, 4, W - 8, h, 'warm');
  lit(c, 'TREADMILL', 12, 9);
  lit(c, `${n} STEPS`, W - 12, 9, { align: 'right' });
  rows.forEach(([label, f], i) => {
    const y = 22 + i * 10;
    tiny(c, label, 12, y);
    if (f === null) tiny(c, 'THE SHELF IS FULL', W - 12, y, undefined, 'right');
    else bar(c, W - 80, y + 1, 68, 4, f, '#e06088', '#d8b8c4');
  });
  hint(c, 'B: HOP OFF AND PACK IT UP');
}

/** the machine, drawn under the runner standing on tile (sx, sy) on screen; `t` moves the belt */
export function drawMachine(c: Ctx, sx: number, sy: number, t: number): void {
  // the uprights and the console behind you, with its little red numbers
  rect(c, sx - 1, sy - 9, 2, 19, '#687080');
  rect(c, sx + 15, sy - 9, 2, 19, '#687080');
  rect(c, sx - 2, sy - 12, 20, 4, '#383c48');
  rect(c, sx + 5, sy - 11, 6, 2, Math.floor(t / 300) % 2 ? '#f04838' : '#a02820');
  // the deck and the belt, running toward you
  rect(c, sx - 2, sy + 8, 20, 8, '#383c48');
  rect(c, sx - 1, sy + 9, 18, 6, '#202228');
  const off = Math.floor(t / 20) % 3;
  for (let y = sy + 9 + off; y < sy + 15; y += 3) rect(c, sx - 1, y, 18, 1, '#3c404c');
  rect(c, sx - 2, sy + 15, 20, 1, '#a8b0c0');
}

/** the runner's stride on the machine: the two feet in turn, quicker than walking */
export const millFrame = (t: number): number => [1, 0, 2, 0][Math.floor(t / 55) % 4]!;

