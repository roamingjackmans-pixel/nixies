// The title screen, starting a new game, and the account panel (sign in, make an account, reset a password).
// Soullocke (a Nuzlocke two friends play together) starts here too: its own screens are in src/scenes/soul.ts.
import { scooterMode, setScooterMode } from '../engine/scooter';
import { CH_H, CH_TOP, CH_W } from '../art/chars';
import { charSprite, nixieSprite } from '../art/sprites';
import { SPECIES } from '../data/species';
import { music, setVolume, sfx, volumes } from '../engine/audio';
import { pop, push, type Layer } from '../engine/core';
import { button, h, openPanel, promptText } from '../engine/dom';
import { H, W, box, ctxOf, ink, lit, makeCanvas, rect, text, tiny, type Ctx } from '../engine/gfx';
import { FULLSCREEN_TEXT, fullscreenSupported, isFullscreen, toggleFullscreen } from '../engine/fullscreen';
import { ask, choose, fadeIn, fadeOut, hint, INTERRUPTED, para, pickScreen, say } from '../engine/ui';
import { NO_RULES, memorialOf, newSave, type Rules, type Save } from '../game/state';
import { Api, setToken, type ApiError } from '../net/api';
import { SLOTS, cloud, deleteSlot, describeSave, lastSlot, newer, readAllLocal, readMemorials, retireSlot, signIn, signOut, useAccount } from '../net/cloud';
import { INSTALL_TEXT, installChanged, installOffer, promptInstall } from '../net/install';
import { setTitleIdle } from '../net/update';
import { getMap, hasMap } from '../world/maps';
import { DIFFS, RULE_TEXT } from '../world/rules';
import { memorialList } from './funeral';
import { SOUL_TEXT, soulResume, soulTitle } from './soul';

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

/** sign in or make an account; resolves with the cloud's save in each slot, undefined if closed */
export function accountPanel(): Promise<(Save | null)[] | undefined> {
  return new Promise((res) => {
    const p = openPanel('Your account');
    let mode: 'in' | 'up' | 'forgot' | 'reset' = 'in';
    const email = h('input', { type: 'email', placeholder: 'Email', autocomplete: 'email', 'aria-label': 'Email' });
    const pass = h('input', { type: 'password', placeholder: 'Password (8 or more characters)', autocomplete: 'current-password', 'aria-label': 'Password' });
    const name = h('input', { type: 'text', placeholder: 'Name your friends will see', maxlength: '16', 'aria-label': 'Name' });
    const code = h('input', { type: 'text', placeholder: '6-digit code from the email', inputmode: 'numeric', 'aria-label': 'Reset code' });
    const err = h('div', { class: 'nx-err' });
    const form = h('div');
    const done = (v: (Save | null)[] | undefined): void => {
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
          done(await useAccount(await Api.me()));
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

/** which copy of slot `i` to play: the newer of the cloud's and this device's, or the player's pick when both differ */
async function pickCopy(fromCloud: Save | null, local: Save | null): Promise<Save> {
  const best = newer(fromCloud, local)!;
  if (fromCloud && local && Math.abs(fromCloud.updated - local.updated) > 60000 && fromCloud.playMs !== local.playMs) {
    await say(`There are two saves. Cloud: ${describeSave(fromCloud)}. This device: ${describeSave(local)}.`);
    const k = await choose(['Use the newer one', 'Use the cloud save', 'Use this device\'s save'], { x: 40, y: 60, cancel: 0 });
    return k === 1 ? fromCloud : k === 2 ? local : best;
  }
  return best;
}

/** what the slot screens and the title menu say (font glyphs checked in tests/unit/pwa.test.ts) */
export const SLOT_TEXT = {
  load: 'Load',
  loadTitle: 'LOAD A GAME',
  newTitle: 'NEW GAME: PICK A SLOT',
  empty: 'Empty',
  loadHint: 'A: LOAD   MENU: DELETE   B: BACK',
  newHint: 'A: START HERE   B: BACK',
  memorial: 'Memorial',
  deleteAsk: (slot: number, what: string): string => `Delete slot ${slot} for good? ${what}. It cannot be brought back.`,
  deleteSoul: (peer: string): string => `This is a Soullocke. Without it, ${peer} cannot carry on with theirs.`,
  deleted: 'Deleted. The slot is free.',
};

/** what the slot screen returns when MENU is pressed on slot i (Load: delete it) */
const SLOT_MENU = -2;

/**
 * The five save slots: who, where, stamps, Nixies and time played. 'load' picks one with a save in it, 'new' any
 * slot to start a new game in, 'soul' (Soullocke) one that `fits`: a free slot or a Soullocke save to carry on.
 * Resolves 0 to 4, -1 for B, or in 'load' SLOT_MENU - i when MENU was pressed on slot i (delete it).
 */
export async function slotScreen(mode: 'load' | 'new' | 'soul', saves: (Save | null)[], start: number, fits: (s: Save | null) => boolean = () => true): Promise<number> {
  const where = saves.map((s) => (s && hasMap(s.map) ? getMap(s.map).name : ''));
  let cur = start;
  for (;;) {
    const r = await pickScreen({
      count: SLOTS,
      start: cur,
      extra: mode === 'load',
      onMove: (i) => (cur = i),
      rect: (i) => [8, 19 + i * 26, 224, 24],
      draw(c, sel) {
        rect(c, 0, 0, W, H, mode === 'soul' ? '#4a3868' : '#3a6ea5');
        for (let y = 0; y < H; y += 8) rect(c, 0, y, W, 1, mode === 'soul' ? '#3e2e5a' : '#2c5888');
        rect(c, 0, 0, W, 14, mode === 'soul' ? '#241c40' : '#283848');
        lit(c, mode === 'load' ? SLOT_TEXT.loadTitle : mode === 'soul' ? SOUL_TEXT.slotTitle : SLOT_TEXT.newTitle, 6, 3);
        for (let i = 0; i < SLOTS; i++) {
          const y = 19 + i * 26;
          const s = saves[i];
          box(c, 8, y, 224, 24, i === sel ? 'warm' : 'plain');
          if (i === sel) text(c, '▶', 13, y + 8, { color: '#e04848' });
          ink(c, String(i + 1), 21, y + 7, { color: '#3868b0' });
          if (!s) {
            ink(c, SLOT_TEXT.empty, 34, y + 7, { color: '#a0a0a8', shadow: '#d8d8e0' });
            continue;
          }
          const mins = Math.floor(s.playMs / 60000);
          const st = Object.keys(s.flags).filter((k) => /^stamp\d$/.test(k)).length;
          // Soullocke: a save that cannot be carried on from here (another kind of game, or the other side's) is greyed
          const dim = fits(s) ? {} : { color: '#a0a0a8', shadow: '#d8d8e0' };
          ink(c, s.name, 34, y + 3, dim);
          ink(c, where[i]!, 224, y + 3, { align: 'right', color: '#3868b0', ...dim });
          tiny(c, `${st} STAMP${st === 1 ? '' : 'S'}   ${s.caught.length} NIXIES   ${Math.floor(mins / 60)}H ${String(mins % 60).padStart(2, '0')}M`, 34, y + 15, fits(s) ? '#606878' : '#a0a0a8');
          // the challenge rules it was started with: a Soullocke (and which side of it), or a Nuzlocke
          const tags = [s.soul ? (mode !== 'soul' ? 'SOUL' : s.soul.host ? 'HOST' : 'JOIN') : s.rules?.nuz ? 'NUZ' : '', s.rules?.hard ? 'HARD' : s.rules?.easy ? 'CAKE' : '', s.rules?.cap ? (s.rules.cakes ? 'CAP+' : 'CAP') : '', s.rules?.xp2 ? '2XP' : ''].filter(Boolean).join(' ');
          if (tags) tiny(c, tags, 224, y + 15, fits(s) ? '#c03030' : '#a0a0a8', 'right');
        }
        hint(c, mode === 'load' ? SLOT_TEXT.loadHint : mode === 'soul' ? SOUL_TEXT.slotHint : SLOT_TEXT.newHint);
      },
    });
    if (r === -1) return -1;
    if (r <= SLOT_MENU) {
      cur = SLOT_MENU - r;
      if (saves[cur]) return r;
      sfx('nope');
      continue;
    }
    if ((mode === 'load' && !saves[r]) || !fits(saves[r] ?? null)) {
      sfx('nope');
      cur = r;
      continue;
    }
    return r;
  }
}

/** shows the title until the player has a save to play; resolves with it and the slot (0 to 4) it is kept in */
export async function titleScreen(cloudSaves: (Save | null)[]): Promise<{ save: Save; slot: number }> {
  const back = new TitleBack();
  push(back);
  music('title');
  await fadeIn(300);
  let fromCloud = cloudSaves.slice();
  /** where the cursor was when the menu was redrawn (the install option came or went, full screen changed) */
  let keep = 0;
  try {
    for (;;) {
      const local = readAllLocal();
      const best = local.map((l, i) => newer(fromCloud[i], l));
      // a run that ended (a save closed in the middle of its ending, or a memorial from before the Memorial was its
      // own list) goes to the Memorial, and its slot is free again
      const ended = best.findIndex((s) => !!s?.over);
      if (ended >= 0) {
        const s = best[ended]!;
        await retireSlot(ended, memorialOf(s, hasMap(s.map) ? getMap(s.map).name : '', s.updated));
        fromCloud[ended] = null;
        continue;
      }
      /** the copy of slot k to play */
      const copy = (k: number): Promise<Save> => pickCopy(fromCloud[k] ?? null, local[k] ?? null);
      // Continue: the slot played last, or else the most recently saved one
      const last = lastSlot();
      let cont = best[last] ? last : -1;
      if (cont < 0) for (let k = 0; k < SLOTS; k++) if (best[k] && (cont < 0 || best[k]!.updated > best[cont]!.updated)) cont = k;
      const items: { label: string; right?: string; disabled?: boolean }[] = [];
      if (cont >= 0) items.push({ label: 'Continue' });
      items.push({ label: 'New game' });
      items.push({ label: SOUL_TEXT.label });
      if (cont >= 0) items.push({ label: SLOT_TEXT.load });
      const fallen = readMemorials();
      if (fallen.length) items.push({ label: SLOT_TEXT.memorial });
      items.push({ label: SETTINGS_TEXT.label });
      items.push({ label: cloud.user ? 'Sign out' : 'Sign in' });
      const offer = installOffer();
      if (offer) items.push({ label: INSTALL_TEXT.label });
      let cur = keep;
      keep = 0;
      // a new build that turns up while the menu waits is switched to now (src/net/update.ts): nothing to lose yet
      setTitleIdle(true);
      // more than six choices go in two columns, so the menu never climbs over the logo
      const cols = items.length > 6 ? 2 : 1;
      const i = await choose(items, {
        x: cols > 1 ? 16 : 70,
        // as low as it fits above the version line
        y: Math.min(78, 152 - (Math.ceil(items.length / cols) * 13 + 12)),
        w: cols > 1 ? 104 : 100,
        cols,
        cancel: null,
        start: cur,
        onMove: (k) => (cur = k),
        interrupt: installChanged(),
      });
      setTitleIdle(false);
      if (i === INTERRUPTED) {
        keep = cur;
        continue;
      }
      const label = items[i]!.label;
      if (label === SETTINGS_TEXT.label) {
        keep = i;
        await settingsScreen();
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
      /** play slot k: a Soullocke save first finds its partner (null if it did not) */
      const open = async (k: number): Promise<{ save: Save; slot: number } | null> => {
        const save = await copy(k);
        if (!save.soul) return { save, slot: k };
        if (!cloud.user && save.soul.over !== 2 && !(await soulSignIn())) return null;
        return soulResume(save, k);
      };
      /** a Soullocke needs an account on both sides; true once signed in */
      const soulSignIn = async (): Promise<boolean> => {
        if (cloud.user) return true;
        if (!(await ask(SOUL_TEXT.signIn))) return false;
        const r = await accountPanel();
        if (r !== undefined) fromCloud = r;
        return !!cloud.user;
      };
      if (label === 'Continue' && cont >= 0) {
        keep = i;
        const r = await open(cont);
        if (r) return r;
        continue;
      }
      if (label === SLOT_TEXT.load) {
        keep = i;
        const k = await slotScreen('load', best, cont);
        if (k === -1) continue;
        if (k <= SLOT_MENU) {
          // MENU on a slot: delete it, here and in the cloud
          const d = SLOT_MENU - k;
          const there = best[d]!;
          if (there.soul?.partner && there.soul.over !== 2) await say(SLOT_TEXT.deleteSoul(there.soul.partner.name));
          if (!(await ask(SLOT_TEXT.deleteAsk(d + 1, describeSave(there)), {}, false))) continue;
          await deleteSlot(d);
          fromCloud[d] = null;
          sfx('back');
          await say(SLOT_TEXT.deleted);
          continue;
        }
        const r = await open(k);
        if (r) return r;
        continue;
      }
      if (label === SOUL_TEXT.label) {
        keep = i;
        if (!(await soulSignIn())) continue;
        // (signing in may have brought cloud saves with it: the slots are looked at again)
        const now = readAllLocal().map((l, k) => newer(fromCloud[k], l));
        const r = await soulTitle(now, (k) => pickCopy(fromCloud[k] ?? null, readAllLocal()[k] ?? null));
        if (r) return r;
        continue;
      }
      if (label === SLOT_TEXT.memorial) {
        keep = i;
        await memorialList(fallen);
        continue;
      }
      if (label === 'New game') {
        keep = i;
        const empty = best.findIndex((s) => !s);
        const k = await slotScreen('new', best, empty >= 0 ? empty : 0);
        if (k < 0) continue;
        const there = best[k];
        if (there && !(await ask(`Start over in slot ${k + 1}? This replaces ${describeSave(there)}.`, {}, false))) continue;
        const s = await newGame();
        if (s) return { save: s, slot: k };
        continue;
      }
      if (label === 'Sign out') {
        if (await ask('Sign out? Your saves stay on this device.')) {
          await signOut();
          fromCloud = Array<null>(SLOTS).fill(null);
        }
        continue;
      }
      const r = await accountPanel();
      if (r !== undefined) {
        fromCloud = r;
        sfx('save');
        const found = r.filter((s): s is Save => !!s);
        // what this device had went into the account as it signed in (useAccount in net/cloud.ts)
        const mine = readAllLocal().filter((s) => !!s).length;
        const more = Math.max(0, found.length - mine);
        const these = mine === 1 ? 'This device\'s save' : `This device's ${mine} saves`;
        const went = cloud.status === 'ok' ? (mine === 1 ? 'is now in your account' : 'are now in your account') : 'will go to your account once there is a connection';
        const also = more ? `, beside ${more} more from the cloud. Load shows them all` : '';
        await say(
          mine
            ? `Signed in. ${these} ${went}${also}.`
            : found.length === 1
            ? `Signed in. Found a cloud save: ${describeSave(found[0]!)}.`
            : found.length
              ? `Signed in. Found ${found.length} cloud saves. Load shows them all.`
              : 'Signed in. Your saves will be kept in the cloud from now on.',
        );
      }
    }
  } finally {
    await fadeOut(250);
    pop(back);
  }
}

export const SCOOTER_TEXT = { label: 'Scooter', hold: 'Hold B', always: 'Always on' };

export const SETTINGS_TEXT = {
  label: 'Settings',
  title: 'SETTINGS',
  note: 'Kept on this device for every save, and for FlashGames. Scooter always on: hold B to walk instead.',
};

/** title > Settings: sound and music volume (this device's, src/engine/audio.ts) and full screen where there is one */
export async function settingsScreen(): Promise<void> {
  const rows: [string, () => string, (d: number) => void][] = [
    ['Sound', () => `${Math.round(volumes().sound * 10)}`, (d) => {
      const v = volumes();
      setVolume(Math.max(0, Math.min(1, Math.round((v.sound + d * 0.1) * 10) / 10)), v.music);
    }],
    ['Music', () => `${Math.round(volumes().music * 10)}`, (d) => {
      const v = volumes();
      setVolume(v.sound, Math.max(0, Math.min(1, Math.round((v.music + d * 0.1) * 10) / 10)));
    }],
  ];
  if (fullscreenSupported()) rows.push([FULLSCREEN_TEXT.label, () => (isFullscreen() ? FULLSCREEN_TEXT.on : FULLSCREEN_TEXT.off), () => toggleFullscreen()]);
  // Mom's scooter: hold B to scoot, or always on with B to walk (src/engine/scooter.ts)
  rows.push([SCOOTER_TEXT.label, () => (scooterMode() === 'always' ? SCOOTER_TEXT.always : SCOOTER_TEXT.hold), () => setScooterMode(scooterMode() === 'always' ? 'hold' : 'always')]);
  const back = rows.length;
  const rowY = (row: number): number => 28 + row * 18;
  let cur = 0;
  for (;;) {
    const r = await pickScreen({
      count: rows.length + 1,
      start: cur,
      lr: true,
      onMove: (i) => (cur = i),
      rect: (i) => [10, rowY(i) - 4, 220, 16],
      draw(c, i) {
        rect(c, 0, 0, W, H, '#3a6ea5');
        for (let y = 0; y < H; y += 8) rect(c, 0, y, W, 1, '#2c5888');
        rect(c, 0, 0, W, 14, '#283848');
        lit(c, SETTINGS_TEXT.title, 6, 3);
        box(c, 6, 18, 228, rowY(back) + 12 - 18, 'plain');
        rows.forEach(([label, val], k) => {
          const y = rowY(k);
          if (k === i) text(c, '▶', 14, y + 1, { color: '#e04848' });
          ink(c, label, 24, y);
          ink(c, `◀ ${val()} ▶`, 222, y, { align: 'right', color: '#3868b0' });
        });
        if (i === back) text(c, '▶', 14, rowY(back) + 1, { color: '#e04848' });
        ink(c, 'Back', 24, rowY(back), { color: '#2868b0' });
        box(c, 6, 112, 228, 34, 'warm');
        para(c, SETTINGS_TEXT.note, 14, 118, 212, { small: true });
        hint(c, i < back ? '◀▶ CHANGE   B: BACK' : 'A: BACK   B: BACK');
      },
    });
    if (r === -1 || (cur === back && r >= 0)) return;
    if (cur === back) continue;
    if (r === -10) rows[cur]![2](-1);
    else if (r === -11 || r >= 0) rows[cur]![2](1);
    // a blip at the new sound volume (the music, if it is playing, has already changed)
    sfx('move');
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
  box(c, 38, 68, 58, 78, 'plain');
  rect(c, 42, 136, 50, 1, '#d8dce8');
  c.drawImage(charSprite(`player${i}`, dir, frame), 43, 78 - CH_TOP * 3, CH_W * 3, CH_H * 3);
}

/** the rows of a new game's challenges that are a dropdown: what each choice is (RULE_TEXT), its label, and the plain one */
const DROPS = {
  cap: { name: 'Level cap', keys: ['capOff', 'cap', 'cakes'], labels: ['Off', 'On', 'Endless cake'], plain: 0 },
  diff: { name: 'Difficulty', keys: DIFFS, labels: DIFFS.map((d) => RULE_TEXT[d].name), plain: 1 },
} as const;
type Drop = keyof typeof DROPS;
const isDrop = (k: string): k is Drop => k in DROPS;

/**
 * A new game's challenges (src/world/rules.ts): on / off toggles, and two dropdowns of three, Level cap (Off, On,
 * Endless cake) and Difficulty (Cakewalk, Normy, Hardcore): A opens the list, left and right step through it. Once
 * chosen they cannot be changed for this save. `keys` are the rows, in order (a Soullocke has its own, under its own
 * title, with `note` on Start: it is a Nuzlocke already); null if B backs out.
 */
export async function rulesScreen(keys: readonly ('cap' | 'diff' | 'nuz' | 'xp2' | 'nodeath')[] = ['cap', 'diff', 'nuz'], title = 'NEW GAME: CHALLENGES', note = 'These cannot be changed once the game starts. Choose carefully. Your future self is watching, and they look tired.'): Promise<Rules | null> {
  const on: Rules = { ...NO_RULES };
  // each dropdown on its plain choice unless changed (no cap, Normy)
  const pick: Record<Drop, number> = { cap: DROPS.cap.plain, diff: DROPS.diff.plain };
  const soul = !keys.includes('nuz');
  const last = keys.length;
  // five rows (a Soullocke's four and Start) sit closer together
  const step = last > 3 ? 14 : 18;
  const rowY = (row: number): number => (step < 18 ? 25 : 28) + row * step;
  // the whole screen, with the cursor on row `i` (an open dropdown previews choice `j` on its row)
  const paint = (c: Ctx, i: number, open = -1): void => {
    rect(c, 0, 0, W, H, soul ? '#4a3868' : '#3a6ea5');
    for (let y = 0; y < H; y += 8) rect(c, 0, y, W, 1, soul ? '#3e2e5a' : '#2c5888');
    rect(c, 0, 0, W, 14, soul ? '#241c40' : '#283848');
    lit(c, title, 6, 3);
    box(c, 6, 18, 228, 76, 'plain');
    keys.forEach((k, row) => {
      const y = rowY(row);
      if (row === i) text(c, '▶', 14, y + 1, { color: '#e04848' });
      if (isDrop(k)) {
        const d = DROPS[k];
        ink(c, d.name, 24, y);
        if (!(open >= 0 && row === i)) ink(c, `${d.labels[pick[k]]} ▼`, 222, y, { align: 'right', color: pick[k] === d.plain ? '#3868b0' : '#c03030' });
        return;
      }
      ink(c, RULE_TEXT[k].name, 24, y);
      ink(c, `◀ ${on[k] ? 'On' : 'Off'} ▶`, 222, y, { align: 'right', color: on[k] ? '#c03030' : '#3868b0' });
    });
    const y = rowY(last);
    if (i === last) text(c, '▶', 14, y + 1, { color: '#e04848' });
    ink(c, 'Start', 24, y, { color: '#2868b0' });
    box(c, 6, 98, 228, 48, 'warm');
    const k = keys[i];
    para(c, i >= last || !k ? note : isDrop(k) ? RULE_TEXT[DROPS[k].keys[open >= 0 ? open : pick[k]]!].text : RULE_TEXT[k].text, 14, 104, 212, { small: true });
    hint(c, i >= last ? 'A: START   B: BACK' : k && isDrop(k) ? (open >= 0 ? 'A: CHOOSE   B: KEEP IT' : 'A: CHOOSE   ◀▶ CHANGE   B: BACK') : '◀▶ ON / OFF   B: BACK');
  };
  // on Start: A straight through is a normal game; the rules are one step up
  let cur = last;
  for (;;) {
    const r = await pickScreen({
      count: last + 1,
      start: cur,
      lr: true,
      onMove: (i) => (cur = i),
      rect: (i) => [10, rowY(i) - 4, 220, step - 2],
      draw: (c, i) => paint(c, i),
    });
    if (r === -1) return null;
    if (cur < last) {
      const k = keys[cur]!;
      if (isDrop(k)) {
        const d = DROPS[k];
        if (r === -10 || r === -11) {
          const to = Math.max(0, Math.min(d.keys.length - 1, pick[k] + (r === -10 ? -1 : 1)));
          if (to !== pick[k]) sfx('move');
          pick[k] = to;
        } else if (r >= 0) {
          // the dropdown, opened where the choice is shown
          const row = cur;
          const k2 = await choose([...d.labels], { x: 230, right: true, y: rowY(row) - 4, start: pick[k], cancel: pick[k], under: (c, j) => paint(c, row, j) });
          if (k2 >= 0) pick[k] = k2;
        }
        continue;
      }
      if (r === -10 || r === -11 || r >= 0) {
        on[k] = !on[k];
        sfx('move');
      }
      continue;
    }
    if (r < 0) continue;
    on.cap = pick.cap > 0;
    if (pick.cap === 2) on.cakes = true;
    else delete on.cakes;
    on.hard = pick.diff === 2;
    if (pick.diff === 0) on.easy = true;
    else delete on.easy;
    const picked = keys.filter((k) => (isDrop(k) ? pick[k] !== DROPS[k].plain : on[k])).map((k) => RULE_TEXT[isDrop(k) ? DROPS[k].keys[pick[k]]! : k].name);
    if (picked.length && !(await ask(`Start with ${picked.join(', ')}? It can never be changed for this game.`, {}, false))) continue;
    return on;
  }
}

/** a new game's first two questions: your name and your look; null if the name was cancelled */
export async function nameAndLook(title = 'New game'): Promise<{ name: string; look: number } | null> {
  const name = await promptText(title, 'What is your name?', cloud.user?.name.slice(0, 10) ?? '', 10);
  if (!name) return null;
  const look = await choose(['The red cap', 'The white visor'], { title: 'Your look', x: 102, y: 84, cancel: 0, under: lookPreview });
  return { name, look: Math.max(0, look) };
}

async function newGame(): Promise<Save | null> {
  const who = await nameAndLook();
  if (!who) return null;
  const rules = await rulesScreen();
  if (!rules) return null;
  const s = newSave(who.name, who.look, rules);
  await opening();
  return s;
}

/** how every new game begins: thirty-four, restructured, and back in your childhood bedroom */
export async function opening(): Promise<void> {
  await fadeOut(300);
  const veil: Layer = { opaque: true, draw: (c) => rect(c, 0, 0, W, H, '#181828') };
  push(veil);
  await fadeIn(200);
  await say('You are thirty-four. Last month the company "restructured." You were the structure.', { style: 'dark' });
  await say('You spent two years at Synergy Solutions building them something called Lanyard. They shipped it the day after they let you go. You never found out what it was for.', { style: 'dark' });
  await say('So you have moved back into your childhood bedroom in Dozewater. The glow-in-the-dark stars are still on the ceiling. They no longer glow.', { style: 'dark' });
  await say('Outside, small round creatures called Nixies are playing in the tall grass, without a care, or a lease.', { style: 'dark' });
  await say('Your mother is calling you downstairs. It is two in the afternoon.', { style: 'dark' });
  pop(veil);
}
