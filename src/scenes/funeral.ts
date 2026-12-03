// Nuzlocke endings. A small funeral at the Play Pen when a dead Nixie leaves the party (its picture over a fresh
// grave, its ghost drifting up, you and the Pen Pal by the grave), the end of a run when the whole party falls, and
// the memorial a finished run's save becomes. All drawn in code; the tune is 'funeral' (src/engine/audio.ts).
import { CH_TOP, charSprite, nixieIcon, nixieSprite } from '../art/sprites';
import { species } from '../data/species';
import { music, sfx } from '../engine/audio';
import { pop, push, type Layer } from '../engine/core';
import { H, W, box, ink, lit, rect, tiny, type Ctx } from '../engine/gfx';
import { fadeIn, fadeOut, hint, pickScreen, say } from '../engine/ui';
import type { Fallen, Save } from '../game/state';
import { TINY, wrap } from '../engine/font';

/** the cemetery at dusk: sky, moon, hills, a fence, old headstones; `graves` new ones with names */
function cemetery(c: Ctx, t: number, graves: { name: string; x: number }[]): void {
  const sky = ['#241c40', '#2e2450', '#3a2c5c', '#4a3868', '#5a4474'];
  sky.forEach((col, i) => rect(c, 0, i * 20, W, 20, col));
  // the moon, and a few stars that twinkle
  rect(c, 196, 14, 14, 14, '#f0e8c8');
  rect(c, 194, 16, 2, 10, '#f0e8c8');
  rect(c, 210, 16, 2, 10, '#f0e8c8');
  rect(c, 200, 17, 4, 3, '#d8d0b0');
  for (let i = 0; i < 14; i++) if ((Math.floor(t / 400) + i) % 5) rect(c, (i * 53) % 230 + 5, (i * 29) % 60 + 4, 1, 1, '#e8e0ff');
  // hills and ground
  for (let x = 0; x < W; x++) rect(c, x, 96 - Math.round(6 * Math.sin(x / 31) + 3 * Math.sin(x / 11)), 1, 30, '#26302a');
  rect(c, 0, 112, W, 48, '#2e3a2c');
  for (let i = 0; i < 40; i++) rect(c, (i * 37) % W, 114 + ((i * 17) % 44), 2, 1, '#3e4c38');
  // the iron fence
  rect(c, 0, 100, W, 1, '#141420');
  rect(c, 0, 108, W, 1, '#141420');
  for (let x = 2; x < W; x += 7) {
    rect(c, x, 97, 1, 15, '#141420');
    rect(c, x - 1, 96, 3, 1, '#141420');
  }
  // old headstones, leaning a little
  for (const [x, y] of [[18, 104], [44, 108], [196, 106], [222, 103]] as [number, number][]) stone(c, x, y, 12, 14, '#6c6c7c');
  // the new graves
  for (const g of graves) {
    rect(c, g.x - 16, 132, 32, 8, '#5a3c28');
    rect(c, g.x - 14, 130, 28, 2, '#6a4830');
    for (let k = 0; k < 6; k++) rect(c, g.x - 12 + k * 5, 131, 2, 2, ['#e85870', '#f8d040', '#f8f8f8', '#a878e8'][k % 4]!);
    stone(c, g.x - 13, 106, 26, 24, '#9c9cb0');
    tiny(c, 'R.I.P.', g.x, 111, '#3c3c4c', 'center');
    tiny(c, g.name.toUpperCase().slice(0, 7), g.x, 119, '#3c3c4c', 'center');
  }
}

function stone(c: Ctx, x: number, y: number, w: number, h: number, col: string): void {
  rect(c, x + 2, y, w - 4, 2, col);
  rect(c, x, y + 2, w, h - 2, col);
  rect(c, x, y + h - 1, w, 1, '#2c2c38');
  rect(c, x + w - 1, y + 2, 1, h - 2, '#4c4c5c');
}

/** the scene: the cemetery, the Nixies' pictures and ghosts, and you with the Pen Pal */
function scene(fallen: Fallen[], look: number): Layer & { t: number } {
  const xs = fallen.length === 1 ? [120] : fallen.map((_, i) => 36 + (i * 168) / Math.max(1, fallen.length - 1));
  const layer = {
    opaque: true,
    t: 0,
    update(dt: number) {
      layer.t += dt;
    },
    draw(c: Ctx) {
      const t = layer.t;
      cemetery(c, t, fallen.map((f, i) => ({ name: f.name, x: xs[i]! })));
      fallen.forEach((f, i) => {
        const x = xs[i]!;
        // a framed picture on the headstone's left, and the ghost drifting up over the grave
        rect(c, x - 30, 86, 18, 18, '#c8a050');
        rect(c, x - 29, 87, 16, 16, '#f8f0d8');
        c.drawImage(nixieIcon(f.sp, false, 0), x - 37, 79, 32, 32);
        const rise = Math.min(1, t / 6000);
        c.globalAlpha = 0.45 * (1 - rise * 0.6) * (0.85 + 0.15 * Math.sin(t / 300));
        const size = fallen.length > 2 ? 40 : 56;
        c.drawImage(nixieSprite(f.sp, { back: false, frame: Math.floor(t / 600) % 2 }), Math.round(x - size / 2), Math.round(40 - rise * 30 + Math.sin(t / 500) * 2 - size / 4), size, size);
        c.globalAlpha = 1;
      });
      // you and the Pen Pal, heads bowed, by the graves
      c.drawImage(charSprite(`player${look}`, 1, 0), 104, 138 - CH_TOP);
      c.drawImage(charSprite('ranger', 1, 0), 136, 138 - CH_TOP);
    },
  };
  return layer;
}

/** a Nixie laid to rest at the Play Pen */
export async function funeral(f: Fallen, look: number): Promise<void> {
  await fadeOut(300);
  const l = scene([f], look);
  push(l);
  music('funeral');
  await fadeIn(600);
  await say(`Here lies ${f.name}, a level ${f.lv} ${species(f.sp).name}.`, { style: 'dark' });
  await say(`Befriended in ${f.met}. It ${f.died}.`, { style: 'dark' });
  await say('The Pen Pal says a few words. They are mostly about snacks, and how much it liked them. They are good words.', { style: 'dark' });
  sfx('heal');
  await say(`Rest well, ${f.name}.`, { style: 'dark' });
  await fadeOut(600);
  pop(l);
}

/** Nuzlocke: the whole party has fallen. The end of the run, at the graves of all of them */
export async function runOver(fallen: Fallen[], look: number): Promise<void> {
  await fadeOut(400);
  const l = scene(fallen.slice(0, 4), look);
  push(l);
  music('funeral');
  await fadeIn(800);
  await say('Your whole party has fallen. The run is over.', { style: 'dark' });
  for (const f of fallen.slice(0, 4)) await say(`${f.name}, level ${f.lv}. It ${f.died}.`, { style: 'dark' });
  await say('This save is a memorial now. You can visit it from the title screen, but not play it.', { style: 'dark' });
  await fadeOut(800);
  pop(l);
}

/** as much of a line of small capitals as fits in this width, ending in ... if it was cut */
function oneLine(str: string, width: number): string {
  const lines = wrap(str, width - 12, TINY);
  return lines.length > 1 ? `${lines[0]}...` : str;
}

/** a finished Nuzlocke run, opened from the title: everyone who fell, in order */
export async function memorial(s: Save): Promise<void> {
  const fallen = s.fallen;
  let at = 0;
  const rows = 7;
  for (;;) {
    const r = await pickScreen({
      count: Math.max(1, fallen.length),
      start: at,
      onMove: (i) => (at = i),
      draw(c, i, t) {
        cemetery(c, t, []);
        rect(c, 0, 0, W, 14, '#141420');
        lit(c, `IN MEMORY: ${s.name.toUpperCase()}'S RUN`, 6, 3);
        box(c, 8, 18, 224, 126, 'dark');
        const top = Math.max(0, Math.min(fallen.length - rows, i - 3));
        fallen.slice(top, top + rows).forEach((f, k) => {
          const y = 23 + k * 17;
          const sel = top + k === i;
          c.drawImage(nixieIcon(f.sp, false, sel ? Math.floor(t / 300) % 2 : 0), 14, y - 2, 16, 16);
          ink(c, `${f.name}, Lv ${f.lv}`, 44, y, sel ? { color: '#f8d040' } : { color: '#e8e0f8' });
          tiny(c, oneLine(`IT ${f.died.toUpperCase()}`, 184), 44, y + 10, '#a098c0');
        });
        if (!fallen.length) ink(c, 'Nobody. Somehow.', 120, 70, { align: 'center', color: '#e8e0f8' });
        hint(c, `${fallen.length} FALLEN   B: BACK`);
      },
    });
    if (r < 0) return;
  }
}
