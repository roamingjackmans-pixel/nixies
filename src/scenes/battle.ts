// The battle screen. It asks the Session for what happened each turn and plays the events back: lunges, hit
// flashes, damage numbers, HP bars. Your hand of moves is shown as cards with what each would do right now, and
// computer opponents show the move they are about to play.
import { CH_H, CH_TOP, charSprite, flatSprite, nixieIcon, nixieSprite } from '../art/sprites';
import { item as itemDef, ITEM_LIST } from '../data/items';
import { MOVES, describe, moreText, shortLine } from '../data/moves';
import { STYLES } from '../data/styles';
import { music, sfx, type TuneId } from '../engine/audio';
import { Input, clock, ease, pop, push, tween, wait, type Layer } from '../engine/core';
import { TINY, measure, wrap } from '../engine/font';
import { H, W, bar, box, hpColor, ink, lit, makeCanvas, panel, rect, text, tiny, type Ctx } from '../engine/gfx';
import { choose, fadeIn, fadeOut, flash } from '../engine/ui';
import { CRIT_BASE, EXPOSE_MULT, FOCUS_CRIT, MOMENTUM_BONUS, POISON_PER_STACK, REGEN_PCT, accMult, accOf, act, aimed, alive, canSwap, conNow, critChance, ctr, hitChance, hitCount, planAttack, snaps, stageMult, stageOf, thornsNow, type Action, type BattleKind, type BattleState, type Battler, type Card, type Ev, type HitPlan, type Result, type Snap } from '../game/battle';
import { BattleRecorder } from '../game/records';
import type { Session } from '../game/session';
import { G, have, take } from '../game/state';
import { STAGE_STATS, STAT_NAMES, STAT_SHORT, type Counter, type Move } from '../game/types';
import { drawSex } from './sexmark';

export interface BattleSetup {
  session: Session;
  kind: BattleKind;
  backdrop: string;
  tune: TuneId;
  /** "Jogger Brad" for a tamer; unused for wild battles */
  foeTitle: string;
  foeLook?: string;
  intro?: string;
  canCatch: boolean;
  /** a wild Nixie that cannot be befriended: why, said where the Bag is described */
  noCatch?: string;
  canRun: boolean;
  canItems: boolean;
  dark?: boolean;
  /** called for every event as it is played (FlashGames scoring) */
  onEvent?: (e: Ev, me: number) => void;
}

export interface BattleEnd {
  result: Result;
  state: BattleState;
  /** the snack that worked, when a wild Nixie was befriended */
  treat?: string;
}

// ------------------------------------------------------------------ backdrops

const BACK: Record<string, [string, string, string, string, string]> = {
  // sky top, sky low, far, ground, platform
  meadow: ['#88c8f8', '#c8ecf8', '#78c070', '#98d870', '#70b850'],
  forest: ['#68a8c8', '#a8d8c8', '#2c7038', '#58a050', '#408838'],
  beach: ['#70c8f8', '#d0f0f8', '#48a8e0', '#f0e0a8', '#d8c488'],
  desert: ['#f8d890', '#f8ecc0', '#d0a060', '#e8d090', '#d0b470'],
  swamp: ['#88a898', '#b8c8b0', '#486850', '#689868', '#507850'],
  snow: ['#a8c8e8', '#e0ecf8', '#c0d0e0', '#f0f4f8', '#d0dce8'],
  volcano: ['#583838', '#a05838', '#402828', '#786058', '#584840'],
  city: ['#88b8e8', '#c8dcf0', '#8890a8', '#c0c0c8', '#a0a0b0'],
  cave: ['#383040', '#484050', '#302830', '#807868', '#686050'],
  icecave: ['#405878', '#6888a8', '#385070', '#a0b8d0', '#88a0c0'],
  indoor: ['#e8d8b8', '#f0e4c8', '#c8b088', '#c89860', '#a87840'],
  league: ['#382850', '#584878', '#282038', '#903050', '#702040'],
  lake: ['#70c8f8', '#d0f0f8', '#3890d0', '#58a8e8', '#4090d0'],
};
const backs = new Map<string, HTMLCanvasElement>();
function backdrop(id: string): HTMLCanvasElement {
  let c = backs.get(id);
  if (c) return c;
  const [top, low, far, ground, plat] = BACK[id] ?? BACK.meadow!;
  c = makeCanvas(W, 92);
  const g = c.getContext('2d')!;
  g.fillStyle = top!;
  g.fillRect(0, 0, W, 92);
  g.fillStyle = low!;
  for (let y = 22; y < 52; y++) if (y > 36 || y % 2) g.fillRect(0, y, W, 1);
  g.fillRect(0, 44, W, 10);
  // far hills
  g.fillStyle = far!;
  for (let x = 0; x < W; x++) {
    const hgt = 8 + Math.round(5 * Math.sin(x / 23) + 3 * Math.sin(x / 7 + 1));
    g.fillRect(x, 52 - hgt, 1, hgt);
  }
  g.fillStyle = ground!;
  g.fillRect(0, 52, W, 40);
  g.fillStyle = plat!;
  for (let y = 56; y < 92; y += 6) g.fillRect(0, y, W, 1);
  const oval = (cx: number, cy: number, rx: number, ry: number): void => {
    for (let y = -ry; y <= ry; y++) {
      const half = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry)));
      g.fillRect(cx - half, cy + y, half * 2, 1);
    }
  };
  oval(192, 56, 42, 8);
  oval(46, 86, 50, 9);
  backs.set(id, c);
  return c;
}

// ------------------------------------------------------------------ small drawing helpers

const CTR_TAG: Partial<Record<Counter, [string, string]>> = {
  poison: ['PSN', '#a050c0'], mom: ['MOM', '#e88030'], mana: ['MANA', '#6878e0'], regen: ['RGN', '#e868a0'], charge: ['CHG', '#d84840'],
  guard: ['GRD', '#7888a0'], dodge: ['DGE', '#30a8b8'], extra: ['HIT+', '#e88030'], expose: ['EXP', '#b89030'], endure: ['HOLD', '#c03060'], jam: ['JAM', '#806040'], stun: ['STUN', '#806040'],
  focus: ['CRT', '#c89018'], braced: ['SAFE', '#7888a0'],
};

function tag(c: Ctx, x: number, y: number, str: string, color: string): number {
  const w = measure(str, TINY) + 4;
  panel(c, x, y, w, 7, color);
  tiny(c, str, x + 2, y + 1, '#ffffff');
  return w + 1;
}

function statusTags(c: Ctx, v: Snap, x: number, y: number, maxW: number): void {
  let cx = x;
  const put = (str: string, color: string): void => {
    const w = measure(str, TINY) + 5;
    if (cx + w > x + maxW) return;
    cx += tag(c, cx, y, str, color);
  };
  if (v.thorns) put(`THN${v.thorns}`, '#48a040');
  for (const [k, n] of Object.entries(v.c) as [Counter, number][]) {
    if (k === 'thorns' || !n) continue;
    const t = CTR_TAG[k];
    if (t) put(k === 'charge' ? `CHG+${n}%` : k === 'endure' || k === 'stun' ? t[0] : `${t[0]}${n}`, t[1]);
  }
  for (const [k, n] of Object.entries(v.stage) as [keyof Snap['stage'], number][]) if (n) put(`${STAT_SHORT[k]}${n > 0 ? '+' : ''}${n}`, n > 0 ? '#d04838' : '#3868b8');
  if (v.acc) put(`ACC${v.acc > 0 ? '+' : ''}${v.acc}`, v.acc > 0 ? '#d04838' : '#3868b8');
}

function conPips(c: Ctx, x: number, y: number, n: number): void {
  tiny(c, 'CON', x, y, '#606878');
  for (let i = 0; i < Math.min(n, 8); i++) {
    rect(c, x + 14 + i * 5, y, 4, 5, '#404858');
    rect(c, x + 15 + i * 5, y + 1, 2, 3, '#f8d040');
  }
  if (n === 0) tiny(c, '0', x + 14, y, '#c03030');
}

const KIND_COLOR = { phys: '#d86838', spec: '#6878e0', util: '#48a068' } as const;
const KIND_TAG = { phys: 'PHY', spec: 'SPC', util: 'UTL' } as const;

// ------------------------------------------------------------------ the screen

interface Float {
  x: number;
  y: number;
  text: string;
  color: string;
  t: number;
  big?: boolean;
}

/** a star or a speck of glitter flying off a glittering Nixie */
interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  life: number;
  size: number;
  color: string;
}
const SPARK_COLORS = ['#ffffff', '#fff8b0', '#f8d048', '#b8e8ff', '#f8b0e8', '#fff8b0'];

class BattleView implements Layer {
  opaque = true;
  sparks: Spark[] = [];
  /** a glittering Nixie keeps throwing off sparkles for a while: which side, and for how long yet (ms) */
  sparkling: { side: number; left: number; rate: number } | null = null;
  s: Session;
  me: number;
  foe: number;
  view: [Snap, Snap];
  hpShown: [number, number];
  /** which team member's sprite is on the field for each side (-1 = none) */
  out: [number, number] = [-1, -1];
  an = [{ dx: 0, dy: 0, a: 1, flash: 0, sink: 0 }, { dx: 0, dy: 0, a: 1, flash: 0, sink: 0 }];
  floats: Float[] = [];
  mode: 'anim' | 'pick' = 'anim';
  message = '';
  cur = 0;
  /** the description strip: which card it is showing, and since when (for turning its pages) */
  descFor = -1;
  descAt = 0;
  queued: number[] = [];
  resolvePick: ((a: Action) => void) | null = null;
  t = 0;
  shake = 0;
  busy = false;
  trainerX = 300;
  snackY = -1;
  snackWobble = 0;
  hidden = [false, false];

  rec: BattleRecorder;

  constructor(public setup: BattleSetup) {
    this.s = setup.session;
    this.me = this.s.me;
    this.foe = 1 - this.me;
    this.rec = new BattleRecorder(this.me);
    this.view = snaps(this.s.state);
    this.hpShown = [this.view[0].hp, this.view[1].hp];
  }

  get st(): BattleState {
    return this.s.state;
  }
  side(i: number): BattleState['sides'][0] {
    return this.st.sides[i]!;
  }

  /**
   * Everything affecting side i's Nixie right now, in words: the name box only has room for a few tags, and more
   * than that happens. From the battle as it stands (only opened while you pick, when nothing is mid-animation).
   */
  effectLines(i: number): { text: string; color: string }[] {
    const side = this.side(i);
    const b = act(side);
    const out: { text: string; color: string }[] = [];
    const add = (text: string, color = '#404858'): void => void out.push({ text, color });
    const turns = (n: number): string => `${n} more turn${n === 1 ? '' : 's'}`;
    add(`HP ${Math.max(0, b.hp)} of ${b.maxHp}.`);
    const con = conNow(side, b);
    const timedCon = b.timed.filter((t) => t.stat === 'con');
    const full = con <= 0 ? 'no hit of an attack meets full defense' : con === 1 ? 'the first hit of an attack meets full defense' : `the first ${con} hits of an attack meet full defense`;
    add(`Constitution ${con}: ${full}.${con !== b.con ? ` Normally ${b.con}.` : ''}${timedCon.map((t) => ` ${t.n > 0 ? '+' : ''}${t.n} of it for ${turns(t.turns)}.`).join('')}`, con < b.con ? '#3868b8' : con > b.con ? '#c84838' : '#404858');
    for (const s of STAGE_STATS) {
      const n = stageOf(b, s);
      if (!n) continue;
      const timed = b.timed.filter((t) => t.stat === s);
      const k = Math.abs(n);
      add(`${STAT_NAMES[s]} ${n > 0 ? 'raised' : 'lowered'} ${k} stage${k === 1 ? '' : 's'}: x${stageMult(n).toFixed(2)}.${timed.map((t) => ` ${t.n > 0 ? '+' : ''}${t.n} of it for ${turns(t.turns)}.`).join('')}`, n > 0 ? '#c84838' : '#3868b8');
    }
    const acc = accOf(b);
    if (acc) {
      const timed = b.timed.filter((t) => t.stat === 'acc');
      const k = Math.abs(acc);
      add(`Accuracy ${acc > 0 ? 'raised' : 'lowered'} ${k} stage${k === 1 ? '' : 's'}: its moves land x${accMult(acc).toFixed(2)} as often${acc > 0 ? ' (never more than always)' : ''}.${timed.map((t) => ` ${t.n > 0 ? '+' : ''}${t.n} of it for ${turns(t.turns)}.`).join('')} Swapping out clears it.`, acc > 0 ? '#c84838' : '#3868b8');
    }
    const c = (k: Counter): number => ctr(b, k);
    if (c('poison')) add(`Poison ${c('poison')}: loses ${Math.max(1, Math.floor(b.maxHp * POISON_PER_STACK * c('poison')))} HP at the end of the turn, then one stack wears off. Swapping out clears it.`, '#a050c0');
    if (c('mom')) add(`Momentum ${c('mom')}: +${Math.round(Math.min(25, c('mom')) * MOMENTUM_BONUS * 100)}% damage.`, '#e07028');
    if (c('mana')) add(`Mana ${c('mana')}: saved up for a big spell.`, '#5868d0');
    const th = thornsNow(b);
    if (th) add(`Thorns ${th}: hurts whatever hits it, ${th} for the first hit of an attack and half for the rest.`, '#409038');
    if (c('guard')) add(`Guard ${c('guard')}: blocks the next ${c('guard')} damage this turn.`, '#687890');
    if (c('dodge')) add(`Dodge ${c('dodge')}: the next ${c('dodge') === 1 ? 'hit misses' : `${c('dodge')} hits miss`}.`, '#289aa8');
    if (c('expose')) add(`Exposed: takes ${Math.round((EXPOSE_MULT - 1) * 100)}% more damage, for ${turns(c('expose'))}. Swapping out clears it.`, '#b08020');
    if (c('regen')) add(`Regen: heals ${REGEN_PCT}% HP at the end of each turn, for ${turns(c('regen'))}.`, '#d85890');
    if (c('charge')) add(`Charge: the next attack does ${c('charge')}% more.`, '#c84838');
    if (c('extra')) add(`Extra hits: +${c('extra')} on the next multi-hit move.`, '#e07028');
    if (c('stun')) add('Stunned: loses its move this turn.', '#806040');
    if (c('endure')) add('Enduring: cannot drop below 1 HP this turn.', '#c03060');
    if (c('focus')) add(`Focus ${c('focus')}: +${c('focus') * FOCUS_CRIT} in 100 to every hit's chance of a critical hit (most moves: ${CRIT_BASE + c('focus') * FOCUS_CRIT}% instead of ${CRIT_BASE}%).`, '#b88010');
    if (c('braced')) add(`Braced: takes no critical hits, for ${turns(c('braced'))}.`, '#687890');
    if (c('jam')) add(`Jammed: draws ${c('jam')} fewer move${c('jam') === 1 ? '' : 's'} next turn.`, '#806040');
    const res = (Object.entries(side.res) as [keyof typeof STYLES, number][]).filter(([, n]) => n >= 2);
    if (res.length) add(`Team Resonance: ${res.map(([id, n]) => `${STYLES[id].name} (${n >= 4 ? 'all four' : 'two'})`).join(', ')}. See Info, Playstyles.`, '#2868b0');
    if (out.length === 2 && !res.length) add('Nothing else is affecting it right now.', '#8890a0');
    return out;
  }

  /** the effects list over the battle: left / right for the other Nixie, up / down to scroll, A, B or a tap to close */
  openEffects(start: number): void {
    if (this.hidden[start]) return;
    sfx('select');
    let who = start;
    let scroll = 0;
    const rows = (): string[][] => this.effectLines(who).map((l) => wrap(l.text, 206, TINY));
    const fits = 15;
    // effects: true lets the dev test bot (src/debug.ts) tell this list apart
    const layer: Layer & { effects: true; text: () => string } = {
      effects: true,
      text: () => this.effectLines(who).map((l) => l.text).join(' '),
      update: (_dt, top) => {
        if (!top) return;
        const total = rows().reduce((a, r) => a + r.length, 0);
        if ((Input.rep('left') || Input.rep('right')) && !this.hidden[1 - who]) {
          who = 1 - who;
          scroll = 0;
          sfx('move');
        } else if (Input.rep('down') && scroll < total - fits) scroll++;
        else if (Input.rep('up') && scroll > 0) scroll--;
        const tap = Input.tap();
        if (tap || Input.hit('a') || Input.hit('b') || Input.hit('menu')) {
          if (tap) Input.eatTap();
          Input.eat();
          sfx('back');
          pop(layer);
        }
      },
      draw: (c) => {
        c.fillStyle = 'rgba(16,20,32,0.72)';
        c.fillRect(0, 0, W, H);
        box(c, 6, 4, 228, 152, 'warm');
        const b = act(this.side(who));
        ink(c, b.name, 14, 10);
        tiny(c, `LV${b.lv}  ${STYLES[b.style].name.toUpperCase()}  ${who === this.me ? 'YOURS' : this.setup.kind === 'wild' ? 'WILD' : 'THEIRS'}`, 226, 12, '#806040', 'right');
        let line = 0;
        let y = 26;
        for (const [k, l] of this.effectLines(who).entries()) {
          for (const ln of rows()[k]!) {
            if (line >= scroll && line < scroll + fits) {
              tiny(c, ln, 16, y, l.color);
              y += 7;
            }
            line++;
          }
          if (line > scroll && line <= scroll + fits) y += 1;
        }
        if (scroll > 0) text(c, '▲', 222, 22, { color: '#806040' });
        if (line > scroll + fits) text(c, '▼', 222, 136, { color: '#806040' });
        tiny(c, '◀▶ OTHER NIXIE   B: CLOSE', 120, 146, '#806040', 'center');
      },
    };
    push(layer);
  }
  /** the battler whose sprite is showing for a side */
  shownB(i: number): Battler | null {
    return this.out[i]! >= 0 ? this.side(i).team[this.out[i]!] ?? null : null;
  }
  nm(i: number, b: Battler | null = this.shownB(i)): string {
    const n = b?.name ?? '???';
    return i === this.me ? n : this.setup.kind === 'wild' ? `Wild ${n}` : `Foe ${n}`;
  }
  pos(i: number): [number, number] {
    return i === this.me ? [14, 24] : [160, -5];
  }

  // ---------------------------------------------------------------- input while choosing

  buttons(): { label: string; on: boolean; id: 'swap' | 'bag' | 'run' }[] {
    const side = this.side(this.me);
    return [
      { label: 'SWAP', on: canSwap(side).length > 0, id: 'swap' },
      { label: this.setup.canCatch ? 'BAG' : 'ITEMS', on: this.setup.canItems, id: 'bag' },
      { label: this.setup.kind === 'pvp' ? 'QUIT' : 'RUN', on: this.setup.canRun, id: 'run' },
    ];
  }

  cardRect(i: number, n: number): [number, number, number, number] {
    const cw = n <= 4 ? 47 : n === 5 ? 38 : 31;
    return [2 + i * (cw + 2), 110, cw, 48];
  }

  update(dt: number, top: boolean): void {
    this.t += dt;
    for (const f of this.floats) f.t += dt * clock.speed;
    this.floats = this.floats.filter((f) => f.t < 900);
    if (this.sparkling) {
      const s = this.sparkling;
      s.left -= dt;
      // a steady shower while it lasts, thinning out towards the end
      const n = Math.random() < (dt / 16) * s.rate * Math.min(1, s.left / 600) ? 2 : 0;
      if (n) this.spray(s.side, n, 0.55);
      if (s.left <= 0) this.sparkling = null;
    }
    if (this.sparks.length) {
      for (const p of this.sparks) {
        p.t += dt;
        p.x += (p.vx * dt) / 1000;
        p.y += (p.vy * dt) / 1000;
        p.vx *= Math.pow(0.12, dt / 1000);
        p.vy = p.vy * Math.pow(0.12, dt / 1000) + (40 * dt) / 1000;
      }
      this.sparks = this.sparks.filter((p) => p.t < p.life);
    }
    for (let i = 0; i < 2; i++) {
      const target = this.view[i]!.hp;
      const d = target - this.hpShown[i]!;
      if (Math.abs(d) < 1) this.hpShown[i] = target;
      else this.hpShown[i] = this.hpShown[i]! + d * Math.min(1, dt / 90) + Math.sign(d) * 0.5;
      if ((d > 0 && this.hpShown[i]! > target) || (d < 0 && this.hpShown[i]! < target)) this.hpShown[i] = target;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
    if (!top || this.mode !== 'pick' || this.busy) return;
    const hand = this.side(this.me).hand;
    const n = hand.length;
    const btns = this.buttons();
    const total = n + btns.length;
    if (this.cur >= total) this.cur = 0;
    if (Input.rep('left')) {
      this.cur = this.cur >= n ? Math.max(0, n - 1) : (this.cur + n - 1) % Math.max(1, n);
      sfx('move');
    } else if (Input.rep('right')) {
      this.cur = this.cur >= n ? this.cur : this.cur === n - 1 ? n : this.cur + 1;
      sfx('move');
    } else if (Input.rep('up') && this.cur >= n) {
      this.cur = n + ((this.cur - n + btns.length - 1) % btns.length);
      sfx('move');
    } else if (Input.rep('down') && this.cur >= n) {
      this.cur = n + ((this.cur - n + 1) % btns.length);
      sfx('move');
    } else if ((Input.rep('up') || Input.rep('down')) && this.cur < n) {
      this.cur = n;
      sfx('move');
    }
    // the menu button, or a tap on a name box: everything affecting that Nixie
    if (Input.hit('menu')) {
      Input.eat();
      this.openEffects(this.me);
      return;
    }
    const tap = Input.tap();
    if (tap) {
      for (const [who, [bx, by]] of [[this.foe, [2, 2]], [this.me, [126, 58]]] as [number, [number, number]][]) {
        if (tap.x >= bx && tap.x < bx + 112 && tap.y >= by && tap.y < by + 32) {
          Input.eatTap();
          this.openEffects(who);
          return;
        }
      }
      for (let i = 0; i < n; i++) {
        const [x, y, w, h] = this.cardRect(i, n);
        if (tap.x >= x && tap.x < x + w && tap.y >= y - 6 && tap.y < y + h) {
          Input.eatTap();
          if (this.cur === i) this.confirm();
          else {
            this.cur = i;
            sfx('move');
          }
          return;
        }
      }
      btns.forEach((_b, i) => {
        if (tap.x >= 198 && tap.x < 238 && tap.y >= 108 + i * 17 && tap.y < 124 + i * 17) {
          Input.eatTap();
          this.cur = n + i;
          this.confirm();
        }
      });
      return;
    }
    if (Input.hit('a')) {
      Input.eat();
      this.confirm();
    } else if (Input.hit('b')) {
      Input.eat();
      if (this.queued.length) {
        this.queued.pop();
        sfx('back');
      }
    }
  }

  confirm(): void {
    const side = this.side(this.me);
    const n = side.hand.length;
    if (this.cur < n) {
      if (this.queued.includes(this.cur)) {
        sfx('nope');
        return;
      }
      const m = MOVES[side.hand[this.cur]!.m]!;
      const left = n - this.queued.length - 1;
      if (m.quick && left > 0 && this.queued.length < 1) {
        this.queued.push(this.cur);
        sfx('select');
        // move the cursor to the next free card
        for (let k = 1; k <= n; k++) {
          const j = (this.cur + k) % n;
          if (!this.queued.includes(j)) {
            this.cur = j;
            break;
          }
        }
        return;
      }
      sfx('select');
      void this.finishCards([...this.queued, this.cur], m);
      return;
    }
    const b = this.buttons()[this.cur - n]!;
    if (!b.on) {
      sfx('nope');
      return;
    }
    sfx('select');
    if (b.id === 'swap') void this.pickSwapAction();
    else if (b.id === 'bag') void this.pickItem();
    else this.give({ t: 'run' });
  }

  give(a: Action): void {
    const r = this.resolvePick;
    this.resolvePick = null;
    this.mode = 'anim';
    this.queued = [];
    r?.(a);
  }

  async finishCards(idx: number[], last: Move): Promise<void> {
    const side = this.side(this.me);
    let swapTo: number | undefined;
    if (last.fx?.some((f) => f.k === 'swapOut') && canSwap(side).length) {
      this.busy = true;
      const to = await this.partyPick('Tag in who?', (b, i) => alive(b) && i !== side.active, true);
      this.busy = false;
      if (to < 0) return;
      swapTo = to;
    }
    this.give({ t: 'cards', idx, swapTo });
  }

  partyItems(ok: (b: Battler, i: number) => boolean): { label: string; right: string; disabled: boolean }[] {
    return this.side(this.me).team.map((b, i) => ({ label: b.name, right: `Lv${b.lv}  ${b.hp}/${b.maxHp}`, disabled: !ok(b, i) }));
  }

  partyPick(title: string, ok: (b: Battler, i: number) => boolean, cancel: boolean): Promise<number> {
    return choose(this.partyItems(ok), { title, x: 30, y: 20, w: 180, cancel: cancel ? -1 : null });
  }

  async pickSwapAction(): Promise<void> {
    const side = this.side(this.me);
    this.busy = true;
    const to = await this.partyPick('Swap to who?', (b, i) => alive(b) && i !== side.active, true);
    this.busy = false;
    if (to >= 0) this.give({ t: 'swap', to });
  }

  async pickItem(): Promise<void> {
    this.busy = true;
    try {
      const usable = ITEM_LIST.filter((it) => have(it.id) > 0 && (it.heal || it.revive || it.cure || (it.treat && this.setup.canCatch)));
      if (!usable.length) {
        await this.say('Nothing in the bag will help right now.', 900);
        return;
      }
      const i = await choose(usable.map((it) => ({ label: it.name, right: `x${have(it.id)}` })), { title: 'Use what?', x: 60, y: 10, w: 150, rows: 8 });
      if (i < 0) return;
      const it = usable[i]!;
      if (it.treat) {
        const foe = act(this.side(this.foe));
        let mult = it.treat;
        // night by the game's clock, or underground (encounter.ts works it out for the battle)
        if (it.treatRule === 'night') mult = this.setup.dark ? 3 : 1;
        if (it.treatRule === 'low') mult = foe.hp < foe.maxHp * 0.25 ? 3.5 : 1;
        if (it.treatRule === 'quick') mult = this.st.turn === 1 ? 4 : 1;
        if (it.treatRule === 'repeat') mult = G.save.caught.includes(foe.sp) ? 3 : 1;
        take(it.id);
        this.give({ t: 'catch', item: it.id, mult, sure: it.treatRule === 'sure' });
        return;
      }
      const side = this.side(this.me);
      // Nuzlocke: a Nixie that faints is dead, so nothing wakes it (src/world/rules.ts)
      const ok = (b: Battler, k: number): boolean => (it.revive ? b.hp <= 0 && !(G.save.rules?.nuz && !G.save.rules.nodeath) : alive(b) && ((!!it.heal && b.hp < b.maxHp) || (!!it.cure && k === side.active && (b.c.poison ?? 0) > 0)));
      if (!side.team.some(ok)) {
        await this.say('It would have no effect.', 900);
        return;
      }
      const to = await this.partyPick(`Use ${it.name} on who?`, ok, true);
      if (to < 0) return;
      take(it.id);
      this.give({ t: 'item', item: it.id, target: to, heal: it.heal, revive: it.revive, cure: it.cure });
    } finally {
      this.busy = false;
    }
  }

  pickAction(): Promise<Action> {
    this.plans.clear();
    this.mode = 'pick';
    this.queued = [];
    this.cur = Math.min(this.cur, Math.max(0, this.side(this.me).hand.length - 1));
    return new Promise((res) => (this.resolvePick = res));
  }

  // ---------------------------------------------------------------- messages and animation

  async say(str: string, ms = 700): Promise<void> {
    this.message = str;
    let t = 0;
    const need = ms + str.length * 14;
    // holding A hurries the text along
    while (t < need) {
      await wait(16 * clock.speed);
      t += 16 * (Input.held('a') || Input.held('b') ? 4 : 1);
    }
  }

  float(side: number, str: string, color: string, big = false): void {
    const [x, y] = this.pos(side);
    const n = this.floats.filter((f) => f.t < 400).length;
    this.floats.push({ x: x + 32 + ((n * 13) % 30) - 12, y: y + 20 - (n % 3) * 7, text: str, color, t: 0, big });
  }

  async lunge(side: number): Promise<void> {
    const dir = side === this.me ? 1 : -1;
    const a = this.an[side]!;
    await tween(90, (k) => {
      a.dx = dir * 12 * ease.out(k);
      a.dy = -dir * 5 * ease.out(k);
    });
    await tween(110, (k) => {
      a.dx = dir * 12 * (1 - k);
      a.dy = -dir * 5 * (1 - k);
    });
    a.dx = 0;
    a.dy = 0;
  }

  async pulse(side: number): Promise<void> {
    const a = this.an[side]!;
    await tween(220, (k) => (a.dy = -4 * Math.sin(k * Math.PI)));
    a.dy = 0;
  }

  async hitFx(side: number, big: boolean): Promise<void> {
    const a = this.an[side]!;
    a.flash = 1;
    if (big) this.shake = 180;
    await tween(big ? 200 : 130, (k) => {
      a.dx = Math.sin(k * Math.PI * 4) * (big ? 5 : 3) * (1 - k);
      a.flash = 1 - k;
    });
    a.dx = 0;
    a.flash = 0;
  }

  /** sparkle: a glittering Nixie throws off a few stars as it comes out (the wild one's big entrance does its own) */
  async sendOut(side: number, idx: number, sparkle = true): Promise<void> {
    this.out[side] = idx;
    const a = this.an[side]!;
    a.sink = 0;
    this.hidden[side] = false;
    sfx('jump');
    await tween(260, (k) => {
      a.a = k;
      a.dy = -10 * (1 - ease.out(k));
    });
    a.a = 1;
    a.dy = 0;
    if (sparkle && this.side(side).team[idx]?.glitter) void this.glitterBurst(side, false);
  }

  /** n sparks flung out from the middle of side's Nixie; power scales how far they fly */
  spray(side: number, n: number, power = 1, huge = false): void {
    const [x0, y0] = this.pos(side);
    const cx = x0 + 32;
    const cy = y0 + 36;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (60 + Math.random() * 190) * power;
      this.sparks.push({
        x: cx + Math.cos(a) * 6,
        y: cy + Math.sin(a) * 6,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 30 * power,
        t: 0,
        life: 600 + Math.random() * 900,
        size: huge && Math.random() < 0.2 ? 4 : Math.random() < 0.35 ? 3 : Math.random() < 0.6 ? 2 : 1,
        color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)]!,
      });
    }
  }

  /**
   * A glittering Nixie shows itself: it all but blows up in stars. A ring of big ones, a second wave, and a shower that
   * keeps coming off it for a while; the Nixie itself flashes white with each wave. `big` for a wild one turning up.
   */
  async glitterBurst(side: number, big: boolean): Promise<void> {
    const a = this.an[side]!;
    const waves = big ? 3 : 1;
    this.sparkling = { side, left: big ? 2600 : 900, rate: big ? 1 : 0.5 };
    for (let w = 0; w < waves; w++) {
      this.spray(side, big ? 90 - w * 25 : 22, big ? 1.7 - w * 0.3 : 0.8, big && w === 0);
      if (big) this.shake = 220;
      a.flash = 1;
      await tween(big ? 240 : 200, (k) => (a.flash = 1 - k));
      a.flash = 0;
    }
  }

  drawSparks(c: Ctx): void {
    for (const p of this.sparks) {
      const k = p.t / p.life;
      c.globalAlpha = k > 0.65 ? Math.max(0, 1 - (k - 0.65) / 0.35) : 1;
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      // twinkling: the bigger stars pulse between a cross and a dot
      const s = p.size >= 2 && Math.floor((p.t + p.life * 7) / 90) % 3 === 0 ? 1 : p.size;
      if (s === 1) rect(c, x, y, 1, 1, p.color);
      else {
        rect(c, x - s, y, s * 2 + 1, 1, p.color);
        rect(c, x, y - s, 1, s * 2 + 1, p.color);
        if (s >= 3) {
          rect(c, x - 1, y - 1, 3, 3, p.color);
          rect(c, x, y, 1, 1, '#ffffff');
        }
      }
    }
    c.globalAlpha = 1;
  }

  async recall(side: number): Promise<void> {
    const a = this.an[side]!;
    await tween(200, (k) => (a.a = 1 - k));
    this.hidden[side] = true;
    a.a = 1;
  }

  async play(events: Ev[]): Promise<void> {
    for (const e of events) {
      this.setup.onEvent?.(e, this.me);
      // Info > Stats: the save slot's battle numbers (not in FlashGames runs)
      this.rec.event(e);
      await this.playOne(e);
      if (e.v) this.view = e.v;
    }
    // a turn's events come together, and no move spans two turns
    this.rec.flush();
    this.view = snaps(this.st);
  }

  async playOne(e: Ev): Promise<void> {
    switch (e.e) {
      case 'turn':
      case 'draw':
        if (e.e === 'draw' && e.s === this.me) sfx('draw');
        break;
      case 'use': {
        const m = MOVES[e.move]!;
        this.message = `${this.nm(e.s)} used ${m.name}!`;
        if (m.cat === 'util') {
          sfx('buff');
          await this.pulse(e.s);
        } else await this.lunge(e.s);
        await wait(160);
        break;
      }
      case 'hit': {
        if (e.v) this.view = e.v;
        const big = e.n === 1 && e.dmg > (this.view[e.s]!.maxHp * 0.3);
        sfx(big ? 'bigHit' : e.n > 1 ? 'hit2' : 'hit');
        if (e.block) {
          this.float(e.s, `GUARD ${e.block}`, '#a8b8d0');
          if (e.dmg === 0) sfx('block');
        }
        if (e.dmg > 0) this.float(e.s, String(e.dmg), e.crit ? '#f8e040' : e.floor ? '#c8c8d0' : e.soft ? '#f8a030' : '#ffffff', big || !!e.crit);
        if (e.crit) {
          this.float(e.s, 'CRITICAL', '#f8e040');
          this.shake = Math.max(this.shake, 140);
        }
        if (e.crit) this.message = e.n > 1 ? `Hit ${e.i + 1} of ${e.n}: a critical hit!` : 'A critical hit!';
        else if (e.n > 1) this.message = `Hit ${e.i + 1} of ${e.n}!${e.soft && e.i > 0 ? ' Its guard is down!' : ''}`;
        else if (e.floor) this.message = 'It barely got through...';
        await this.hitFx(e.s, big);
        await wait(e.n > 1 ? 60 : 200);
        break;
      }
      case 'dodge':
        sfx('dodge');
        this.float(e.s, 'DODGE', '#58d8e8');
        this.message = `${this.nm(e.s)} dodged!`;
        await tween(200, (k) => (this.an[e.s]!.dx = Math.sin(k * Math.PI) * (e.s === this.me ? -12 : 12)));
        this.an[e.s]!.dx = 0;
        await wait(120);
        break;
      case 'miss':
        sfx('dodge');
        this.float(1 - e.s, 'MISS', '#b8c0d0');
        this.message = `${this.nm(e.s)} missed!`;
        await wait(520);
        break;
      case 'acc':
        sfx(e.n > 0 ? 'buff' : 'debuff');
        this.float(e.s, `ACC ${e.n > 0 ? '+' : ''}${e.n}`, e.n > 0 ? '#f88868' : '#78a8f8');
        this.message = `${this.nm(e.s)}'s accuracy ${e.n > 0 ? 'rose' : 'fell'}${Math.abs(e.n) > 1 ? ' sharply' : ''}!`;
        await wait(330);
        break;
      case 'thorn':
        if (e.v) this.view = e.v;
        sfx('thorn');
        this.float(e.s, String(e.dmg), '#68d058');
        this.an[e.s]!.flash = 0.6;
        await tween(110, (k) => (this.an[e.s]!.flash = 0.6 * (1 - k)));
        break;
      case 'hp': {
        if (e.v) this.view = e.v;
        const b = this.side(e.s).team[e.idx];
        const onField = e.idx === this.out[e.s];
        if (e.d > 0) {
          sfx('heal');
          if (onField) this.float(e.s, `+${e.d}`, '#68e088');
          if (e.why === 'revive') this.message = `${b?.name ?? 'It'} is back on its feet!`;
          else if (!onField) this.message = `${b?.name ?? 'It'} recovered ${e.d} HP.`;
          else if (e.why !== 'drain' && e.why !== 'regen') this.message = `${this.nm(e.s)} recovered ${e.d} HP.`;
        } else {
          sfx(e.why === 'poison' ? 'poison' : 'hit2');
          if (onField) this.float(e.s, String(-e.d), e.why === 'poison' ? '#c878e8' : '#f88878');
          if (e.why === 'poison') this.message = `${this.nm(e.s)} is hurt by Poison!`;
          else if (e.why === 'recoil') this.message = `${this.nm(e.s)} is hit by the recoil!`;
          else if (e.why === 'cost') this.message = `${this.nm(e.s)} paid ${-e.d} HP!`;
        }
        await wait(e.why === 'drain' || e.why === 'regen' ? 180 : 340);
        break;
      }
      case 'stage':
        sfx(e.n > 0 ? 'buff' : 'debuff');
        this.float(e.s, `${STAT_SHORT[e.stat]} ${e.n > 0 ? '+' : ''}${e.n}`, e.n > 0 ? '#f88868' : '#78a8f8');
        this.message = `${this.nm(e.s)}'s ${STAT_SHORT[e.stat]} ${e.n > 0 ? 'rose' : 'fell'}${Math.abs(e.n) > 1 ? ' sharply' : ''}!`;
        await wait(330);
        break;
      case 'con':
        sfx(e.n > 0 ? 'buff' : 'debuff');
        this.float(e.s, `CON ${e.n > 0 ? '+' : ''}${e.n}`, e.n > 0 ? '#f8d040' : '#78a8f8');
        this.message = `${this.nm(e.s)}'s Constitution ${e.n > 0 ? 'rose' : 'fell'}${e.turns === 1 ? ' for the turn' : ''}!`;
        await wait(330);
        break;
      case 'ctr': {
        if (!e.d) {
          this.message = `${this.nm(e.s)} is cured of Poison.`;
          await wait(300);
          break;
        }
        if (e.d < 0 || e.c === 'jam' || e.c === 'endure') break;
        const t = e.c === 'thorns' ? ['THN', '#68d058'] : CTR_TAG[e.c];
        if (t) this.float(e.s, e.c === 'charge' ? 'CHARGED' : e.c === 'guard' ? `GUARD ${e.d}` : `${t[0]} +${e.d}`, e.c === 'poison' ? '#c878e8' : '#f8e078');
        if (e.c === 'poison') {
          sfx('poison');
          this.message = `${this.nm(e.s)} was poisoned!`;
        } else if (e.c === 'guard') sfx('block');
        else if (e.c === 'expose') this.message = `${this.nm(e.s)} is Exposed!`;
        else if (e.c === 'stun') break;
        await wait(e.c === 'mom' ? 60 : 240);
        break;
      }
      case 'faint': {
        sfx('faint');
        this.message = `${this.nm(e.s, this.side(e.s).team[e.idx] ?? null)} is knocked out!`;
        const a = this.an[e.s]!;
        await tween(420, (k) => {
          a.sink = k * 40;
          a.a = 1 - k;
        });
        this.hidden[e.s] = true;
        a.a = 1;
        a.sink = 0;
        await wait(350);
        break;
      }
      case 'swap': {
        if (!this.hidden[e.s] && this.out[e.s] !== e.to) {
          this.message = e.s === this.me ? `${this.side(e.s).team[e.from]?.name ?? ''}, come back!` : `${this.setup.foeTitle || 'The foe'} called ${this.side(e.s).team[e.from]?.name ?? 'it'} back!`;
          await this.recall(e.s);
        }
        const b = this.side(e.s).team[e.to];
        this.message = e.s === this.me ? `Go, ${b?.name ?? ''}!` : `${this.setup.foeTitle || 'The foe'} sent out ${b?.name ?? ''}!`;
        if (e.v) {
          this.view = e.v;
          this.hpShown[e.s] = e.v[e.s]!.hp;
        }
        await this.sendOut(e.s, e.to);
        await wait(250);
        break;
      }
      case 'msg':
        await this.say(e.text, 350);
        break;
      case 'stunned':
        this.message = `${this.nm(e.s)} was caught off guard and lost its move!`;
        this.float(e.s, 'STUNNED', '#f8e078');
        await wait(700);
        break;
      case 'fail':
        this.message = 'But nothing happened.';
        await wait(450);
        break;
      case 'item': {
        const b = this.side(e.s).team[e.idx];
        this.message = `${e.s === this.me ? 'You' : this.setup.foeTitle} used ${itemDef(e.item).name}${b ? ` on ${b.name}` : ''}.`;
        sfx('item');
        await wait(450);
        break;
      }
      case 'catch': {
        this.message = `You offer the ${itemDef(e.item).name}...`;
        sfx('catchToss');
        const [fx, fy] = this.pos(this.foe);
        void fx;
        await tween(380, (k) => (this.snackY = 60 - Math.sin(k * Math.PI) * 50 + (fy + 40 - 60) * k));
        this.snackY = fy + 44;
        for (let i = 0; i < e.shakes; i++) {
          sfx('wobble');
          this.message = ['It sniffs it...', 'It takes a nibble...', 'It is thinking it over...'][i]!;
          await tween(360, (k) => (this.snackWobble = Math.sin(k * Math.PI * 2) * 3));
          await wait(260);
        }
        this.snackWobble = 0;
        this.snackY = -1;
        if (e.ok) {
          sfx('caught');
          this.message = `${this.shownB(this.foe)?.name ?? 'It'} decided it likes you!`;
          const a = this.an[this.foe]!;
          await tween(500, (k) => (a.dy = -Math.abs(Math.sin(k * Math.PI * 3)) * 8));
          a.dy = 0;
          await wait(500);
        } else {
          this.message = e.shakes === 0 ? 'It turned up its nose!' : e.shakes === 1 ? 'It ate it and felt nothing!' : 'So close! It wants a better offer!';
          await wait(700);
        }
        break;
      }
      case 'run':
        if (this.setup.kind === 'pvp') break;
        this.message = e.ok ? 'You got away safely!' : 'You couldn\'t get away!';
        sfx(e.ok ? 'jump' : 'nope');
        await wait(600);
        break;
      case 'end':
        break;
    }
  }

  // ---------------------------------------------------------------- drawing

  drawInfo(c: Ctx, i: number, x: number, y: number): void {
    const b = this.shownB(i);
    if (!b || this.hidden[i]) return;
    const v = this.view[i]!;
    const mine = i === this.me;
    box(c, x, y, 112, 32, 'warm');
    const nameEnd = ink(c, b.name, x + 6, y + 4);
    const st = STYLES[b.style];
    const code = st.name.slice(0, 3).toUpperCase();
    // its sign after the name, when the name leaves room before the level; a wild one's goes by its heart instead
    // (below), where there is always room: that is the one you might want for the Daycare
    const wild = !mine && this.setup.kind === 'wild';
    if (!wild && nameEnd + 10 <= x + 106 - measure(code, TINY) - 7 - measure(`LV${b.lv}`, TINY)) drawSex(c, b.sex, nameEnd + 3, y + 4);
    tag(c, x + 106 - measure(code, TINY) - 4, y + 4, code, st.color[1]);
    tiny(c, `LV${b.lv}`, x + 106 - measure(code, TINY) - 7, y + 5, '#606878', 'right');
    tiny(c, 'HP', x + 6, y + 16, '#c88020');
    const f = Math.max(0, this.hpShown[i]! / v.maxHp);
    rect(c, x + 16, y + 15, mine ? 52 : 62, 7, '#303840');
    bar(c, x + 17, y + 16, mine ? 50 : 60, 5, f, hpColor(f));
    if (mine) tiny(c, `${Math.max(0, Math.round(this.hpShown[i]!))}/${v.maxHp}`, x + 106, y + 16, '#404858', 'right');
    else if (this.setup.kind === 'wild') {
      // a wild Nixie is on its own: instead of team dots, a heart if you have already tamed one of its kind
      if (!G.flash && G.save.caught.includes(b.sp)) text(c, '♥', x + 88, y + 15, { color: '#e04868', shadow: '#f8d8e0' });
      drawSex(c, b.sex, x + 98, y + 15);
    } else {
      // which of the tamer's team are still standing
      const team = this.side(i).team;
      team.forEach((t, k) => rect(c, x + 84 + k * 6, y + 16, 4, 4, t.hp > 0 ? '#e85050' : '#b0b0b8'));
    }
    conPips(c, x + 6, y + 24, v.con);
    statusTags(c, v, x + 22 + Math.min(v.con, 8) * 5, y + 23, 112 - 26 - Math.min(v.con, 8) * 5);
  }

  drawSprite(c: Ctx, i: number): void {
    const b = this.shownB(i);
    if (!b || this.hidden[i]) return;
    const a = this.an[i]!;
    const [x0, y0] = this.pos(i);
    const breathe = Math.floor((this.t + i * 400) / 600) % 2;
    const img = nixieSprite(b.sp, { back: i === this.me, glitter: b.glitter, frame: breathe });
    const x = Math.round(x0 + a.dx + (this.shake > 0 ? Math.sin(this.t / 14) * 2 : 0));
    const y = Math.round(y0 + a.dy + a.sink);
    c.globalAlpha = Math.max(0, Math.min(1, a.a));
    if (a.sink > 0) {
      c.save();
      c.beginPath();
      c.rect(x, y0, 64, 64);
      c.clip();
      c.drawImage(img, x, y);
      c.restore();
    } else c.drawImage(img, x, y);
    if (a.flash > 0.05) {
      c.globalAlpha = Math.min(1, a.flash);
      c.drawImage(flatSprite(img, '#ffffff', `${b.sp}${i === this.me ? 'b' : 'f'}${b.glitter ? 'g' : ''}${breathe}`), x, y);
    }
    c.globalAlpha = 1;
  }

  /** what a move would do right now; worked out once per turn, not once per frame */
  plans = new Map<string, HitPlan>();
  plan(m: Move, first: boolean): HitPlan {
    const key = `${m.id}${first ? 1 : 0}`;
    let p = this.plans.get(key);
    if (!p) this.plans.set(key, (p = planAttack(this.st, this.me, m, first)));
    return p;
  }

  drawCard(c: Ctx, card: Card, i: number, n: number): void {
    const m = MOVES[card.m]!;
    const [x, y0, w, h] = this.cardRect(i, n);
    const sel = this.mode === 'pick' && this.cur === i;
    const q = this.queued.indexOf(i);
    const y = y0 - (sel ? 3 : 0) - (q >= 0 ? 3 : 0);
    const st = m.style === 'any' ? null : STYLES[m.style];
    const edge = st ? st.color[1] : '#585868';
    const fill = st ? st.color[2] : '#e8e8f0';
    panel(c, x, y, w, h, sel ? '#ffffff' : fill, edge);
    rect(c, x + 1, y + 1, w - 2, 9 + (w < 40 ? 6 : 6), st ? st.color[0] : '#9090a0');
    // name: up to two lines
    const lines = wrap(m.name.toUpperCase(), w - 4, TINY).slice(0, 2);
    lines.forEach((ln, k) => tiny(c, ln, x + Math.floor(w / 2), y + 2 + k * 6 + (lines.length === 1 ? 3 : 0), '#ffffff', 'center'));
    // the middle: what it will do right now
    let mid = '';
    let color = '#404858';
    if (m.cat === 'util') mid = shortLine(m);
    else {
      const first = this.side(this.me) && this.view[this.me]!.stage.spe >= -9;
      const p = this.plan(m, first);
      // the most it can do, every hit added up: always one number (a roll can take a little off; a critical hit adds
      // half). The HITS box over the cards says how many hits it is.
      mid = `${p.hi}`;
      if (p.floor.every(Boolean)) color = '#9098a8';
      else if (p.soft.some(Boolean)) color = '#d86818';
    }
    const midLines = measure(mid) <= w - 4 ? [mid] : wrap(mid, w - 4, TINY).slice(0, 2);
    if (midLines.length === 1 && measure(mid) <= w - 4 && m.cat !== 'util') ink(c, mid, x + Math.floor(w / 2), y + 22, { align: 'center', color, shadow: '#d8d8e0' });
    else midLines.forEach((ln, k) => tiny(c, ln, x + Math.floor(w / 2), y + 22 + k * 7, color, 'center'));
    if (m.cat !== 'util' && (m.hits ?? 1) > 1) tiny(c, `${hitCount(this.side(this.me), act(this.side(this.me)), m)} HITS`, x + Math.floor(w / 2), y + 32, '#d86818', 'center');
    // bottom: kind and flags
    tag(c, x + 2, y + h - 9, KIND_TAG[m.cat], KIND_COLOR[m.cat]);
    let fx = x + w - 2;
    const flagTag = (str: string, col: string): void => {
      const tw = measure(str, TINY) + 4;
      fx -= tw + 1;
      tag(c, fx + 1, y + h - 9, str, col);
    };
    // how often it lands, when that is not always
    const lands = hitChance(this.st, this.me, m);
    if (lands < 100) flagTag(`${lands}%`, lands < 70 ? '#c03030' : '#c07818');
    if (w >= 38) {
      if (m.quick) flagTag('Q', '#30a8b8');
      if (m.exhaust) flagTag('1X', '#c03060');
      if (m.prio) flagTag(m.prio > 0 ? '1ST' : 'LAST', '#806040');
    }
    if (q >= 0) tag(c, x + 2, y - 8, `${q + 1}`, '#30a8b8');
    if (sel) {
      c.strokeStyle = '#e04848';
      c.lineWidth = 1;
      c.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
    }
  }

  drawHand(c: Ctx): void {
    const side = this.side(this.me);
    const hand = side.hand;
    const n = hand.length;
    rect(c, 0, 92, W, 68, '#283040');
    rect(c, 0, 92, W, 1, '#101820');
    // what the highlighted thing does. A move: its damage, accuracy and hits in boxes, and the rest beside them
    let line = '';
    let tx = 4;
    if (this.cur < n) {
      const card = hand[this.cur]!;
      const m = MOVES[card.m]!;
      line = moreText(m);
      let hits = m.cat === 'util' ? 0 : m.hits ?? 1;
      if (m.cat !== 'util') {
        const p = this.plan(m, true);
        hits = p.hiDmg.length;
        if (p.hiDmg.length > 1 && !p.hiDmg.every((d) => d === p.hiDmg[0])) line = `${p.hiDmg.join('+')}=${p.hi}. ${line}`;
        // the luck in it, as things stand: the crit chance when it is not the usual one
        const cc = critChance(this.st, this.me, m);
        if (cc !== CRIT_BASE) line = `Crit ${cc}% now. ${line}`;
      }
      const lands = aimed(m) ? hitChance(this.st, this.me, m) : 100;
      const cell = (x: number, w: number, label: string, value: string, fill: string, ink2: string): void => {
        panel(c, x, 93, w, 13, fill, '#101820');
        tiny(c, label, x + w / 2, 94, ink2, 'center');
        tiny(c, value, x + w / 2, 100, '#ffffff', 'center');
      };
      cell(2, 30, 'DMG.', m.cat === 'util' ? '0' : `${m.pow}%`, KIND_COLOR[m.cat], '#e8eef8');
      cell(34, 27, 'ACC.', `${lands}%`, '#485468', '#d8e0f0');
      cell(63, 24, 'HITS', hits ? `${hits}${m.growHits ? '+' : ''}` : '-', '#485468', '#d8e0f0');
      panel(c, 89, 93, 149, 13, '#384252', '#101820');
      if (!line) line = m.cat === 'util' ? '' : 'Nothing fancy. It just hits.';
      tx = 92;
    } else {
      const b = this.buttons()[this.cur - n];
      line = b?.id === 'swap' ? 'Bring in a teammate. The one leaving loses all its boosts; its moves stay in the deck.' : b?.id === 'bag' ? (this.setup.canCatch ? 'Use an item, or offer the wild Nixie a snack.' : `Use an item.${this.setup.noCatch ? ` ${this.setup.noCatch}` : ''}`) : this.setup.kind === 'pvp' ? 'Give up the battle.' : this.setup.canRun ? 'Try to get away.' : 'There is no running from a tamer battle.';
    }
    // two lines fit above the cards: a longer description turns its pages every few seconds, from the first page
    // each time the cursor moves
    if (this.cur !== this.descFor) {
      this.descFor = this.cur;
      this.descAt = this.t;
    }
    const room = tx > 4 ? 142 : W - 8;
    let lines = wrap(line, room, TINY);
    // more than two lines: the pages turn, and say which one this is in the corner
    if (lines.length > 2) lines = wrap(line, room - 14, TINY);
    const pages = Math.ceil(lines.length / 2);
    const page = pages > 1 ? Math.floor((this.t - this.descAt) / 2600) % pages : 0;
    lines.slice(page * 2, page * 2 + 2).forEach((ln, k) => tiny(c, ln, tx, 94 + k * 6, '#e8ecf4'));
    if (pages > 1) tiny(c, `${page + 1}/${pages}`, 236, 100, '#8898b0', 'right');
    hand.forEach((card, i) => {
      if (i !== this.cur) this.drawCard(c, card, i, n);
    });
    if (this.cur < n) this.drawCard(c, hand[this.cur]!, this.cur, n);
    this.buttons().forEach((b, i) => {
      const sel = this.cur === n + i;
      panel(c, 198, 108 + i * 17, 40, 15, b.on ? (sel ? '#ffffff' : '#d8e0f0') : '#58606c', sel ? '#e04848' : '#101820');
      tiny(c, b.label, 218, 113 + i * 17, b.on ? '#283040' : '#8890a0', 'center');
    });
  }

  draw(c: Ctx): void {
    c.drawImage(backdrop(this.setup.backdrop), 0, 0);
    // trainer portrait sliding during the intro
    if (this.trainerX < W && this.setup.foeLook) {
      const img = charSprite(this.setup.foeLook, 0, 0);
      // three times size, low enough that a top hat clears the top of the screen
      c.drawImage(img, Math.round(this.trainerX), 16 - CH_TOP * 3, 48, CH_H * 3);
    }
    this.drawSprite(c, this.foe);
    this.drawSprite(c, this.me);
    if (this.snackY >= 0) {
      const [fx] = this.pos(this.foe);
      rect(c, fx + 28 + Math.round(this.snackWobble), Math.round(this.snackY), 7, 6, '#784018');
      rect(c, fx + 29 + Math.round(this.snackWobble), Math.round(this.snackY) + 1, 5, 4, '#f0a848');
    }
    this.drawInfo(c, this.foe, 2, 2);
    this.drawInfo(c, this.me, 126, 58);
    // a glittering Nixie's stars fly over everything but the cards and the text box
    if (this.sparks.length) this.drawSparks(c);
    // what the computer is about to do (FlashGames runs only: soloSession's `tell`)
    const intent = this.mode === 'pick' ? this.s.intent() : null;
    if (intent && !this.hidden[this.foe]) {
      let str = '';
      let col = '#606878';
      if (intent.t === 'cards') {
        const cards = intent.idx.map((k) => this.side(this.foe).hand[k]).filter((k): k is Card => !!k);
        const last = cards[cards.length - 1];
        if (last) {
          const m = MOVES[last.m]!;
          str = `${cards.length > 1 ? `${cards.length} MOVES: ` : ''}${m.name.toUpperCase()}${(m.hits ?? 1) > 1 ? ` ×${m.hits}` : ''}`;
          col = KIND_COLOR[m.cat];
        }
      } else if (intent.t === 'swap') str = 'SWAPPING OUT';
      if (str) {
        const w = measure(`NEXT ▶ ${str}`, TINY) + 6;
        panel(c, 4, 36, w, 9, '#f8f8f8', col);
        tiny(c, `NEXT ▶ ${str}`, 7, 38, col);
      }
    }
    for (const f of this.floats) {
      const k = f.t / 900;
      const y = Math.round(f.y - 16 * ease.out(Math.min(1, k * 1.6)));
      c.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
      if (f.big) lit(c, f.text, f.x + 1, y - 1, { align: 'center', color: '#f8e078' });
      text(c, f.text, f.x, y, { align: 'center', color: f.color, shadow: '#282830' });
      c.globalAlpha = 1;
    }
    if (this.mode === 'pick') this.drawHand(c);
    else {
      rect(c, 0, 92, W, 68, '#283040');
      box(c, 2, 104, W - 4, 54, 'plain');
      wrap(this.message, W - 28).slice(0, 3).forEach((ln, i) => ink(c, ln, 12, 114 + i * 13));
    }
  }
}

// ------------------------------------------------------------------ running one

export async function battleScene(setup: BattleSetup): Promise<BattleEnd> {
  const v = new BattleView(setup);
  const s = setup.session;
  const prevSpeed = clock.speed;
  // a turn at the default speed used to take about three seconds (tests/e2e/perf.spec.ts); a notch quicker reads better
  clock.speed = [0.85, 1.25, 1.8, 2.8][Math.round(G.save.opts.battle)] ?? 1.25;
  await fadeOut(120, '#ffffff');
  push(v);
  music(setup.tune);
  v.hidden = [true, true];
  let treat: string | undefined;
  try {
    await fadeIn(200);
    const st = s.state;
    const foeSide = st.sides[v.foe]!;
    const mySide = st.sides[v.me]!;
    if (setup.kind === 'wild') {
      v.message = `A wild ${act(foeSide).name} appeared!`;
      if (act(foeSide).glitter) {
        // it all but blows up in stars as it appears
        const appear = v.sendOut(v.foe, foeSide.active, false);
        sfx('caught');
        await flash('#fff8b0', 160);
        await v.glitterBurst(v.foe, true);
        await appear;
        await v.say('It glitters! You have never seen one this colour!', 900);
      } else {
        await v.sendOut(v.foe, foeSide.active);
        await wait(650);
      }
      // Nuzlocke: whether this one counts (src/world/rules.ts chanceText)
      if (setup.intro) await v.say(setup.intro, 1400);
    } else {
      v.trainerX = W;
      v.message = setup.intro ?? `${setup.foeTitle} wants to battle!`;
      await tween(280, (k) => (v.trainerX = W - 62 * ease.out(k)));
      await v.say(v.message, 800);
      await tween(200, (k) => (v.trainerX = W - 62 + 80 * k));
      v.trainerX = 400;
      v.message = `${setup.foeTitle} sent out ${act(foeSide).name}!`;
      await v.sendOut(v.foe, foeSide.active);
      await wait(400);
    }
    v.message = `Go, ${act(mySide).name}!`;
    await v.sendOut(v.me, mySide.active);
    await wait(300);
    await v.play(s.opening.filter((e) => e.e !== 'draw'));
    let gone = false;
    s.onGone?.(() => {
      gone = true;
      if (v.resolvePick) v.give({ t: 'run' });
    });
    while (st.phase !== 'over' && !gone) {
      if (st.phase === 'replace') {
        let to: number | null = null;
        if (st.sides[v.me]!.mustSwap) {
          v.mode = 'anim';
          v.message = 'Who goes in next?';
          to = await v.partyPick('Send out who?', (b) => alive(b), false);
        } else v.message = 'Waiting for the other tamer...';
        await v.play(await s.replace(to));
        continue;
      }
      const a = await v.pickAction();
      if (a.t === 'catch') treat = a.item;
      v.message = setup.kind === 'pvp' ? 'Waiting for the other tamer...' : '';
      const ev = await s.submit(a);
      if (!ev.length && (st.phase as string) !== 'over') {
        await v.say('That can\'t be done right now.', 500);
        continue;
      }
      await v.play(ev);
    }
    if (gone && st.phase !== 'over') {
      st.result = 'win';
      await v.say('The other tamer left. You win by default!', 900);
    }
    const res = st.result === null ? null : v.me === 0 ? st.result : st.result === 'win' ? 'lose' : st.result === 'lose' ? 'win' : st.result;
    if (res === 'win') {
      music('victory');
      await v.say(setup.kind === 'wild' ? 'You won!' : `You beat ${setup.foeTitle}!`, 900);
    } else if (res === 'lose') await v.say(setup.kind === 'pvp' ? 'You lost the battle.' : 'All of your Nixies are knocked out!', 1100);
    return { result: res, state: st, treat: res === 'caught' ? treat : undefined };
  } finally {
    clock.speed = prevSpeed;
    await fadeOut(200);
    pop(v);
    s.close?.();
    // back to whatever was underneath, so the messages that follow can be seen
    await fadeIn(200);
  }
}

/** a small canvas with a Nixie's icon, for menus that list a battle party */
export function iconOf(sp: number, glitter?: boolean): HTMLCanvasElement {
  return nixieIcon(sp, glitter);
}
