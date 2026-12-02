// The title screen, starting a new game, and the account panel (sign in, make an account, reset a password).
import { CH_H, CH_W } from '../art/chars';
import { charSprite, nixieSprite } from '../art/sprites';
import { SPECIES } from '../data/species';
import { music, sfx } from '../engine/audio';
import { pop, push, type Layer } from '../engine/core';
import { button, h, openPanel, promptText } from '../engine/dom';
import { H, W, box, ctxOf, lit, makeCanvas, rect, text, tiny, type Ctx } from '../engine/gfx';
import { FULLSCREEN_TEXT, fullscreenChanged, fullscreenSupported, isFullscreen, toggleFullscreen } from '../engine/fullscreen';
import { ask, choose, fadeIn, fadeOut, INTERRUPTED, say } from '../engine/ui';
import { newSave, type Save } from '../game/state';
import { Api, setToken, type ApiError } from '../net/api';
import { cloud, describeSave, readLocal, signIn, signOut, unpack } from '../net/cloud';
import { INSTALL_TEXT, installChanged, installOffer, promptInstall } from '../net/install';
import { setTitleIdle } from '../net/update';

declare const __GAME_VERSION__: string;

// The logo: six chunky letters drawn pixel by pixel (rounded corners, a navy outline, a drop shadow and a gold
// gradient), each on its own little canvas so they can bob one after another.
const GLYPHS: Record<string, string[]> = {
  N: ['X...X', 'XX..X', 'XX..X', 'X.X.X', 'X..XX', 'X..XX', 'X...X'],
  I: ['XXX', '.X.', '.X.', '.X.', '.X.', '.X.', 'XXX'],
  X: ['X...X', 'X...X', '.X.X.', '..X..', '.X.X.', 'X...X', 'X...X'],
  E: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
  S: ['.XXXX', 'X....', 'X....', '.XXX.', '....X', '....X', 'XXXX.'],
};
const LOGO_K = 4;
const LOGO_PAD = 3;
const GOLD = ['#fff8b8', '#ffe868', '#fcd038', '#f8b020', '#f09018', '#e07010', '#c85808'];
interface LogoLetter {
  cv: HTMLCanvasElement;
  x: number;
}
let logo: { letters: LogoLetter[]; w: number } | null = null;
function drawLogo(): { letters: LogoLetter[]; w: number } {
  if (logo) return logo;
  const K = LOGO_K;
  const letters: LogoLetter[] = [];
  let x = 0;
  for (const ch of 'NIXIES') {
    const g = GLYPHS[ch]!;
    const gw = g[0]!.length * K;
    const gh = g.length * K;
    const cell = (px: number, py: number): boolean => px >= 0 && py >= 0 && g[Math.floor(py / K)]?.[Math.floor(px / K)] === 'X';
    // the outer corner pixel of every block is shaved off, which rounds the letters
    const fill = (px: number, py: number): boolean => {
      if (!cell(px, py)) return false;
      const sx = px % K === 0 ? -1 : px % K === K - 1 ? 1 : 0;
      const sy = py % K === 0 ? -1 : py % K === K - 1 ? 1 : 0;
      return !(sx && sy && !cell(px + sx, py) && !cell(px, py + sy) && !cell(px + sx, py + sy));
    };
    const edge = (px: number, py: number): boolean => {
      if (fill(px, py)) return false;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dy) <= 3 && fill(px + dx, py + dy)) return true;
      return false;
    };
    const cv = makeCanvas(gw + LOGO_PAD * 2, gh + LOGO_PAD * 2 + 2);
    const c = ctxOf(cv);
    for (let py = -LOGO_PAD; py < gh + LOGO_PAD + 2; py++)
      for (let px = -LOGO_PAD; px < gw + LOGO_PAD; px++) {
        let col = '';
        if (fill(px, py)) col = !fill(px, py - 1) ? '#fffde0' : !fill(px, py + 1) ? '#a84808' : !fill(px - 1, py) ? GOLD[Math.max(0, Math.floor((py * GOLD.length) / gh) - 1)]! : GOLD[Math.min(GOLD.length - 1, Math.floor((py * GOLD.length) / gh))]!;
        else if (edge(px, py)) col = '#28387c';
        else if (edge(px, py - 1) || edge(px, py - 2) || fill(px, py - 1) || fill(px, py - 2)) col = '#141c48';
        if (col) rect(c, px + LOGO_PAD, py + LOGO_PAD, 1, 1, col);
      }
    letters.push({ cv, x });
    x += gw + K;
  }
  logo = { letters, w: x - K + LOGO_PAD * 2 };
  return logo;
}

class TitleBack implements Layer {
  opaque = true;
  t = 0;
  crew: { sp: number; x: number; speed: number; phase: number }[] = [];
  constructor() {
    const firsts = SPECIES.filter((s) => s.stage === 1 && !s.legendary);
    for (let i = 0; i < 7; i++) this.crew.push({ sp: firsts[(i * 11 + 3) % firsts.length]!.id, x: i * 44 - 30, speed: 12 + (i % 3) * 5, phase: i * 1.7 });
  }
  update(dt: number): void {
    this.t += dt;
    for (const c of this.crew) {
      c.x += (c.speed * dt) / 1000;
      if (c.x > W + 10) {
        c.x = -70;
        const firsts = SPECIES.filter((s) => s.stage === 1 && !s.legendary);
        c.sp = firsts[Math.floor(Math.random() * firsts.length)]!.id;
      }
    }
  }
  draw(c: Ctx): void {
    rect(c, 0, 0, W, H, '#88c8f8');
    for (let y = 40; y < 90; y++) if (y > 64 || y % 2) rect(c, 0, y, W, 1, '#c8ecf8');
    for (let x = 0; x < W; x++) {
      const hh = 14 + Math.round(8 * Math.sin((x + this.t / 90) / 26) + 4 * Math.sin((x + this.t / 60) / 9));
      rect(c, x, 104 - hh, 1, hh, '#78c070');
    }
    rect(c, 0, 104, W, 56, '#98d870');
    for (let y = 108; y < H; y += 7) rect(c, 0, y, W, 1, '#80c858');
    const lg = drawLogo();
    const lx = Math.floor((W - lg.w) / 2);
    lg.letters.forEach((l, i) => c.drawImage(l.cv, lx + l.x, 9 + Math.round(Math.sin(this.t / 420 - i * 0.8) * 2.4)));
    lit(c, 'Play with them All!', W / 2, 52, { align: 'center', color: '#ffffff', shadow: '#3868a8' });
    for (const k of [...this.crew].sort((a, b) => a.phase - b.phase)) {
      const hop = Math.abs(Math.sin(this.t / 170 + k.phase)) * 6;
      c.drawImage(nixieSprite(k.sp, { back: false, frame: Math.floor(this.t / 300 + k.phase) % 2 }), Math.round(k.x), Math.round(64 - hop + (k.phase % 2) * 8), 64, 64);
    }
    tiny(c, `V${typeof __GAME_VERSION__ === 'string' ? __GAME_VERSION__ : ''}`, 2, H - 6, '#386028');
    if (cloud.user) tiny(c, `SIGNED IN: ${cloud.user.name.toUpperCase()}`, W - 2, H - 6, '#386028', 'right');
    else tiny(c, 'PLAYING OFFLINE ON THIS DEVICE', W - 2, H - 6, '#386028', 'right');
  }
}

// ------------------------------------------------------------------ account panel

/** sign in or make an account; resolves with the cloud save if there is one, undefined if closed */
export function accountPanel(): Promise<Save | null | undefined> {
  return new Promise((res) => {
    const p = openPanel('Your account');
    let mode: 'in' | 'up' | 'forgot' | 'reset' = 'in';
    const email = h('input', { type: 'email', placeholder: 'Email', autocomplete: 'email', 'aria-label': 'Email' });
    const pass = h('input', { type: 'password', placeholder: 'Password (8 or more characters)', autocomplete: 'current-password', 'aria-label': 'Password' });
    const name = h('input', { type: 'text', placeholder: 'Name your friends will see', maxlength: '16', 'aria-label': 'Name' });
    const code = h('input', { type: 'text', placeholder: '6-digit code from the email', inputmode: 'numeric', 'aria-label': 'Reset code' });
    const err = h('div', { class: 'nx-err' });
    const form = h('div');
    const done = (v: Save | null | undefined): void => {
      p.close();
      res(v);
    };
    const go = async (): Promise<void> => {
      err.textContent = '';
      try {
        if (mode === 'forgot') {
          await Api.forgot(email.value.trim());
          mode = 'reset';
          draw();
          err.textContent = 'If that email has an account, a code is on its way.';
          return;
        }
        if (mode === 'reset') {
          const r = await Api.reset(email.value.trim(), code.value.trim(), pass.value);
          setToken(r.token);
          const me = await Api.me();
          cloud.user = me.user;
          cloud.rev = me.rev;
          cloud.status = 'ok';
          done(unpack(me.profile));
          return;
        }
        done(await signIn(email.value.trim(), pass.value, mode === 'up', name.value.trim() || undefined));
      } catch (e) {
        const a = e as ApiError;
        err.textContent = a.status === 0 ? 'No connection right now. You can keep playing offline and sign in later.' : a.message;
      }
    };
    const draw = (): void => {
      form.replaceChildren();
      const tabs = h('div', { class: 'nx-row' },
        button('Sign in', () => {
          mode = 'in';
          draw();
        }, mode === 'in'),
        button('New account', () => {
          mode = 'up';
          draw();
        }, mode === 'up'));
      form.append(tabs);
      form.append(h('p', {}, mode === 'up' ? 'One account works for all of the games on this site. It keeps your save in the cloud and lets you trade and battle with friends.' : mode === 'forgot' ? 'Enter your email and we will send a code to reset your password.' : mode === 'reset' ? 'Enter the code from the email and a new password.' : 'Sign in to keep your save in the cloud and to trade and battle with friends.'));
      form.append(email);
      if (mode === 'up') form.append(name);
      if (mode === 'reset') form.append(code);
      if (mode !== 'forgot') form.append(pass);
      form.append(err);
      form.append(h('div', { class: 'nx-row' }, button(mode === 'in' ? 'Sign in' : mode === 'up' ? 'Make account' : mode === 'forgot' ? 'Send code' : 'Set password', () => void go(), true), button('Close', () => done(undefined))));
      if (mode === 'in') {
        const link = h('button', { class: 'nx-link', type: 'button' }, 'Forgot your password?');
        link.addEventListener('click', () => {
          mode = 'forgot';
          draw();
        });
        form.append(link);
      }
    };
    for (const el of [email, pass, name, code]) el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') void go();
    });
    p.body.append(form);
    draw();
    setTimeout(() => email.focus(), 30);
  });
}

// ------------------------------------------------------------------ the title flow

/** shows the title until the player has a save to play; resolves with it */
export async function titleScreen(cloudSave: Save | null): Promise<Save> {
  const back = new TitleBack();
  push(back);
  music('title');
  await fadeIn(300);
  let fromCloud = cloudSave;
  /** where the cursor was when the menu was redrawn (the install option came or went, full screen changed) */
  let keep = 0;
  try {
    for (;;) {
      const local = readLocal();
      const best = fromCloud && local ? (fromCloud.updated >= local.updated ? fromCloud : local) : fromCloud ?? local;
      const items: { label: string; right?: string; disabled?: boolean }[] = [];
      if (best) items.push({ label: 'Continue' });
      items.push({ label: 'New game' });
      items.push({ label: cloud.user ? 'Sign out' : 'Sign in' });
      if (fullscreenSupported()) items.push({ label: FULLSCREEN_TEXT.label, right: isFullscreen() ? FULLSCREEN_TEXT.on : FULLSCREEN_TEXT.off });
      const offer = installOffer();
      if (offer) items.push({ label: INSTALL_TEXT.label });
      let cur = keep;
      keep = 0;
      // a new build that turns up while the menu waits is switched to now (src/net/update.ts): nothing to lose yet
      setTitleIdle(true);
      const i = await choose(items, {
        x: 70,
        y: items.length > 4 ? 72 : 78,
        w: 100,
        cancel: null,
        start: cur,
        onMove: (k) => (cur = k),
        interrupt: Promise.race([installChanged(), fullscreenChanged()]),
      });
      setTitleIdle(false);
      if (i === INTERRUPTED) {
        keep = cur;
        continue;
      }
      const label = items[i]!.label;
      if (label === FULLSCREEN_TEXT.label) {
        keep = i;
        toggleFullscreen();
        continue;
      }
      if (label === INSTALL_TEXT.label) {
        keep = i;
        if (offer === 'ios') await say(INSTALL_TEXT.ios);
        else if ((await promptInstall()) === 'accepted') {
          sfx('save');
          await say(INSTALL_TEXT.done);
        }
        continue;
      }
      if (label === 'Continue' && best) {
        let pick = best;
        if (fromCloud && local && Math.abs(fromCloud.updated - local.updated) > 60000 && (fromCloud.playMs !== local.playMs)) {
          await say(`There are two saves. Cloud: ${describeSave(fromCloud)}. This device: ${describeSave(local)}.`);
          const k = await choose(['Use the newer one', 'Use the cloud save', 'Use this device\'s save'], { x: 40, y: 60, cancel: 0 });
          pick = k === 1 ? fromCloud : k === 2 ? local : best;
        }
        return pick;
      }
      if (label === 'New game') {
        if (best && !(await ask(`Start over? This replaces your save (${describeSave(best)}).`, {}, false))) continue;
        const s = await newGame();
        if (s) return s;
        continue;
      }
      if (label === 'Sign out') {
        if (await ask('Sign out? Your save stays on this device.')) {
          await signOut();
          fromCloud = null;
        }
        continue;
      }
      const r = await accountPanel();
      if (r !== undefined) {
        fromCloud = r;
        sfx('save');
        await say(r ? `Signed in. Found a cloud save: ${describeSave(r)}.` : 'Signed in. Your save will be kept in the cloud from now on.');
      }
    }
  } finally {
    await fadeOut(250);
    pop(back);
  }
}

/**
 * Beside the "Your look" choice: the tamer you would play as, three times size, walking on the spot and turning
 * (front, left, back, right) so every side of the look shows. Follows the cursor.
 */
function lookPreview(c: Ctx, i: number): void {
  const t = performance.now();
  const dir = [0, 2, 1, 3][Math.floor(t / 900) % 4]!;
  const frame = [0, 1, 0, 2][Math.floor(t / 180) % 4]!;
  box(c, 38, 72, 58, 74, 'plain');
  rect(c, 42, 136, 50, 1, '#d8dce8');
  c.drawImage(charSprite(`player${i}`, dir, frame), 43, 78, CH_W * 3, CH_H * 3);
}

async function newGame(): Promise<Save | null> {
  const name = await promptText('New game', 'What is your name?', cloud.user?.name.slice(0, 10) ?? '', 10);
  if (!name) return null;
  const look = await choose(['The red cap', 'The white visor'], { title: 'Your look', x: 102, y: 84, cancel: 0, under: lookPreview });
  const s = newSave(name, Math.max(0, look));
  await fadeOut(300);
  const veil: Layer = { opaque: true, draw: (c) => rect(c, 0, 0, W, H, '#181828') };
  push(veil);
  await fadeIn(200);
  await say('You are thirty-four. Last month the company "restructured." You were the structure.', { style: 'dark' });
  await say('So you have moved back into your childhood bedroom in Dozewater. The glow-in-the-dark stars are still on the ceiling. They no longer glow.', { style: 'dark' });
  await say('Outside, small round creatures called Nixies are playing in the tall grass, without a care, or a lease.', { style: 'dark' });
  await say('Your mother is calling you downstairs. It is two in the afternoon.', { style: 'dark' });
  pop(veil);

  return s;
}
