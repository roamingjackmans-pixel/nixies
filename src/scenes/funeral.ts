// Nuzlocke and Soullocke endings. A small funeral at the Play Pen when a dead Nixie leaves the party (its picture
// over a fresh grave, its ghost drifting up, you and the Pen Pal by the grave), the end of a run when the whole party
// falls, and the Memorial on the title screen, where every run that ended is kept (its save slot is emptied).
// All drawn in code; the tune is 'funeral' (src/engine/audio.ts).
import { CH_TOP, charSprite, nixieIcon, nixieSprite } from '../art/sprites';
import { species } from '../data/species';
import { music, sfx } from '../engine/audio';
import { pop, push, type Layer } from '../engine/core';
import { H, W, box, ink, lit, rect, tiny, type Ctx } from '../engine/gfx';
import { fadeIn, fadeOut, hint, pickScreen, say } from '../engine/ui';
import type { Fallen, Memorial } from '../game/state';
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

/** what the end of a run says (font glyphs checked in tests/unit/memorial.test.ts) */
export const OVER_TEXT = {
  nuz: 'Your whole party has fallen. The run is over.',
  soulMine: (peer: string): string => `Your whole party has fallen. Your souls were bound: the run is over for you and for ${peer}.`,
  soulTheirs: (peer: string): string => `${peer}'s whole party has fallen. Your souls were bound: the run is over for you both.`,
  after: 'This run is in the Memorial on the title screen now. Its save slot is free again.',
};

/**
 * Nuzlocke: the whole party has fallen. The end of the run, at the graves of all of them. In a Soullocke `soul` says
 * who the partner is and whether it was their party that fell (then yours went with it).
 */
export async function runOver(fallen: Fallen[], look: number, soul?: { peer: string; theirs: boolean }): Promise<void> {
  await fadeOut(400);
  const l = scene(fallen.slice(0, 4), look);
  push(l);
  music('funeral');
  await fadeIn(800);
  await say(!soul ? OVER_TEXT.nuz : soul.theirs ? OVER_TEXT.soulTheirs(soul.peer) : OVER_TEXT.soulMine(soul.peer), { style: 'dark' });
  for (const f of fallen.slice(0, 4)) await say(`${f.name}, level ${f.lv}. It ${f.died}.`, { style: 'dark' });
  await say(OVER_TEXT.after, { style: 'dark' });
  await fadeOut(800);
  pop(l);
}

/** as much of a line of small capitals as fits in this width, ending in ... if it was cut */
function oneLine(str: string, width: number): string {
  const lines = wrap(str, width - 12, TINY);
  return lines.length > 1 ? `${lines[0]}...` : str;
}

/** how long a run was played, as the save slots say it */
const played = (ms: number): string => {
  const mins = Math.floor(ms / 60000);
  return `${Math.floor(mins / 60)}H ${String(mins % 60).padStart(2, '0')}M`;
};

/** what kind of run it was, in small capitals */
export const memorialKind = (m: Memorial): string => [m.kind === 'soul' ? (m.partner ? `SOULLOCKE WITH ${m.partner.toUpperCase()}` : 'SOULLOCKE') : 'NUZLOCKE', m.hard ? 'HARD' : m.easy ? 'CAKEWALK' : '', m.cap ? 'CAP' : ''].filter(Boolean).join(' ');

/**
 * Title screen > Memorial: every Nuzlocke and Soullocke run that ended, newest first. A opens one (everyone who fell,
 * in order), B goes back.
 */
export async function memorialList(list: Memorial[]): Promise<void> {
  let cur = 0;
  const rows = 5;
  for (;;) {
    const r = await pickScreen({
      count: list.length,
      start: cur,
      onMove: (i) => (cur = i),
      rect: (i) => [8, 19 + (i - Math.max(0, Math.min(list.length - rows, cur - 2))) * 26, 224, 24],
      draw(c, i, t) {
        cemetery(c, t, []);
        rect(c, 0, 0, W, 14, '#141420');
        lit(c, 'MEMORIAL', 6, 3);
        tiny(c, `${list.length} RUN${list.length === 1 ? '' : 'S'} ENDED`, W - 6, 5, '#a098c0', 'right');
        const top = Math.max(0, Math.min(list.length - rows, i - 2));
        list.slice(top, top + rows).forEach((m, k) => {
          const y = 19 + k * 26;
          const sel = top + k === i;
          box(c, 8, y, 224, 24, 'dark');
          if (sel) rect(c, 10, y + 2, 2, 20, '#f8d040');
          lit(c, m.name, 18, y + 3, { color: sel ? '#f8d040' : '#e8e0f8' });
          tiny(c, memorialKind(m), 224, y + 5, '#c8a0a0', 'right');
          tiny(c, oneLine(`${m.fallen.length} FALLEN   ${m.stamps} STAMP${m.stamps === 1 ? '' : 'S'}   ${played(m.playMs)}${m.where ? `   ENDED IN ${m.where.toUpperCase()}` : ''}`, 212), 18, y + 15, '#a098c0');
        });
        hint(c, 'A: VISIT   B: BACK');
      },
    });
    if (r < 0) return;
    cur = r;
    await memorial(list[r]!);
  }
}

/** a run that ended, opened from the Memorial: everyone who fell, in order */
export async function memorial(s: Memorial): Promise<void> {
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
          lit(c, `${f.name}, Lv ${f.lv}`, 44, y, sel ? { color: '#f8d040' } : { color: '#e8e0f8' });
          tiny(c, oneLine(`IT ${f.died.toUpperCase()}`, 184), 44, y + 10, '#a098c0');
        });
        if (!fallen.length) lit(c, 'Nobody. Somehow.', 120, 70, { align: 'center', color: '#e8e0f8' });
        hint(c, oneLine(`${fallen.length} FALLEN   ${memorialKind(s)}   B: BACK`, 244));
      },
    });
    if (r < 0) return;
  }
}
