// The Daycare: the Nanny's desk at every Care Club from Port Brine on (one nursery, like the Play Pen), the eggs you carry, and an egg
// hatching. The rules are in src/game/breed.ts; this file is only what you see and choose.
import { eggSprite, nixieIcon, nixieSprite } from '../art/sprites';
import { GROUPS } from '../data/breeding';
import { ITEMS, TEMPERAMENTS } from '../data/items';
import { MOVES } from '../data/moves';
import { species } from '../data/species';
import { STYLES } from '../data/styles';
import { music, sfx } from '../engine/audio';
import { now, pop, push, tween, wait, type Layer } from '../engine/core';
import { promptText } from '../engine/dom';
import { TINY, measure } from '../engine/font';
import { H, W, bar, box, ink, lit, panel, rect, text, tiny, type Ctx } from '../engine/gfx';
import { ask, choose, closeSay, fadeIn, fadeOut, hint, para, pickScreen, say } from '../engine/ui';
import { BASKET_MAX, EGG_STEPS, SHELF_MAX, gearKinds, isGenePlan, match, parents } from '../game/breed';
import { maxHp, nameOf } from '../game/calc';
import { count } from '../game/records';
import { G, PARTY_MAX, addNixie, flag, give, kin, registerCaught, setFlag, stamps, take, whyPen } from '../game/state';
import { STATS, STAT_SHORT, type Egg, type Nixie, type Sex } from '../game/types';
import { gearStock } from '../world/maps';
import { summary } from './menus';
import { SEX_SIGN, drawSex } from './sexmark';
import { buyList } from './town';

const WHO = 'Nanny';
const GRADE = (iv: number): string => (iv >= 30 ? 'S' : iv >= 24 ? 'A' : iv >= 16 ? 'B' : iv >= 8 ? 'C' : 'D');

/** the colour of the spots on an egg: the playstyle of the Nixie inside */
const eggColor = (e: Egg): string => STYLES[species(e.n.sp).style].color[0];

// ------------------------------------------------------------------ what the Nanny says (tests check the letters)

export const NANNY = {
  full: 'I take two at a time, sugar. Take one back first.',
  nobody: 'You have nobody to leave with me. I don\'t mind. More cake for me.',
  good: 'Now that is a couple. Go for a long walk, sugar. A long one.',
  alone: 'I\'ll keep it comfy. Bring it a friend: same group, and one of each.',
  group: 'I\'ll look after them both. But they are not each other\'s type, sugar. Different groups. No eggs.',
  sex: 'I\'ll look after them both. But it takes one of each, sugar. Biology. No eggs.',
  partyOnly: 'That one is in your party, and a Nixie only leaves your party when another takes its place. Your Play Pen is empty.',
  partyKin: 'That one is in your party, and a Nixie only leaves your party when another takes its place. Everybody in your Play Pen is of a family your party already has.',
  none: 'Nobody of yours is staying with me, sugar.',
  noEggs: 'No eggs yet. These things take time. And privacy.',
  basketFull: `Your basket is full. ${BASKET_MAX} eggs is plenty to be responsible for. Go for a walk.`,
  gear: 'Gear, is it? Whatever you hand me, I keep using until you take it back.',
  noGear: 'You have no breeder gear, sugar. I sell it. A nanny has overheads.',
  holding: 'I\'m not holding any of your gear.',
  have: 'I have one of those already. One is all it takes.',
  which: 'Whose looks should the baby get most of?',
  bed: [
    'Well, well. The Champion, at my little desk. I saw it on the telly. I cried. I had a lot of wine.',
    'I have something for you, sugar. My Glittery Bed. Sequins, a canopy, the works. Guests who sleep in it have glittery babies three times as often.',
    'Keep it in your Bag, and every egg you get from me is three times as likely to glitter. Don\'t ask what it has seen.',
  ],
  how: [
    'Leave me two Nixies from the same egg group, one female and one male. Go for a walk. Come back to an egg. I do not explain the middle part.',
    'The baby is always its mother\'s kind, in its very first form. It gets one gene from each parent, and sometimes moves they know, if its mother\'s family could ever learn them.',
    `Carry the egg and keep walking, and it hatches. You can carry ${BASKET_MAX}. I keep up to ${SHELF_MAX} on my shelf.`,
    'Bring me gear and I can do better: faster eggs, faster hatching, more genes from the parents, or none at all. I sell it, too.',
    'The Four Good Boys are one of a kind. They don\'t stay here. I have asked.',
  ],
};

/** how the pair are getting on, for the board behind the Nanny (two lines at most) */
export function pairMood(pair: Nixie[], steps: number, shelf: number): string {
  const [a, b] = pair;
  if (!a) return 'Nobody is staying. Leave me two of one group: one ♀, one ♂.';
  if (!b) return `${nameOf(a)} is here alone, rearranging the cushions.`;
  const m = match(a, b);
  if (m === 'group') return `Different groups: ${GROUPS[species(a.sp).group].name} and ${GROUPS[species(b.sp).group].name}. Just good friends.`;
  if (m === 'sex') return `Two ${a.sex === 'f' ? '♀' : '♂'}. They play cards all day. No eggs.`;
  if (m !== 'ok') return 'One of a kind. Flattered, but no.';
  if (shelf >= SHELF_MAX) return 'My shelf is full. They have taken up a hobby until you collect.';
  const k = steps / EGG_STEPS;
  return k < 0.34 ? 'They are getting along. Suspiciously well.' : k < 0.67 ? 'They keep asking for the room with the door that closes.' : 'Somebody is building a nest out of my good towels.';
}

/** what an egg is up to, by how far along it is */
export function eggMood(e: Egg): string {
  const k = e.total > 0 ? e.left / e.total : 0;
  return k > 0.66 ? 'Not much going on in there yet.' : k > 0.33 ? 'It moves now and then.' : k > 0.1 ? 'It rocks back and forth. Not long now.' : 'It is making noises! Any step now.';
}

// ------------------------------------------------------------------ the desk

function wallpaper(c: Ctx, title: string, right: string): void {
  rect(c, 0, 0, W, H, '#f8dce4');
  for (let y = 20; y < H; y += 12) for (let x = (y / 12) % 2 ? 9 : 3; x < W; x += 12) rect(c, x, y, 2, 2, '#f0c4d2');
  rect(c, 0, 0, W, 14, '#883c5c');
  lit(c, title, 6, 3);
  if (right) tiny(c, right, W - 6, 5, '#f8d0e0', 'right');
}

function guest(c: Ctx, n: Nixie | undefined, x: number, t: number, happy: boolean): void {
  box(c, x, 16, 116, 44, 'plain');
  if (!n) {
    tiny(c, 'NOBODY HERE', x + 58, 35, '#a898a8', 'center');
    return;
  }
  const sp = species(n.sp);
  const hop = happy ? Math.round(Math.abs(Math.sin(t / 220 + x)) * 3) : 0;
  c.drawImage(nixieIcon(n.sp, n.glitter, Math.floor(t / 300) % 2), x + 3, 22 - hop);
  const end = ink(c, nameOf(n), x + 38, 21);
  drawSex(c, n.sex, end + 3, 21);
  tiny(c, `LV ${n.lv}`, x + 38, 33, '#606878');
  tiny(c, GROUPS[sp.group].name.toUpperCase(), x + 110, 33, '#a03868', 'right');
  tiny(c, 'GENES', x + 38, 43, '#606878');
  n.iv.forEach((v, i) => tiny(c, GRADE(v), x + 64 + i * 8, 43, v >= 24 ? '#c89010' : '#606878'));
}

function desk(c: Ctx, t: number): void {
  const s = G.save;
  const d = s.daycare;
  wallpaper(c, 'THE DAYCARE', `EGGS HATCHED: ${s.stats.eggsHatched ?? 0}`);
  const ok = !!parents(d.pair);
  guest(c, d.pair[0], 2, t, ok);
  guest(c, d.pair[1], 122, t, ok);
  if (d.pair.length === 2) {
    panel(c, 113, 30, 14, 13, '#f8f8f8', '#883c5c');
    text(c, '♥', 118, 33, { color: ok ? '#e84868' : '#c8c8d0' });
  }
  box(c, 2, 62, 236, 28, 'warm');
  para(c, pairMood(d.pair, d.steps, d.shelf.length), 9, 67, 222, { max: 2, lineH: 11 });
  tiny(c, 'NEXT EGG', 6, 96, '#803858');
  bar(c, 44, 95, 64, 5, ok ? d.steps / EGG_STEPS : 0, '#e06088', '#d8b8c4');
  tiny(c, 'SHELF', 116, 96, '#803858');
  for (let k = 0; k < SHELF_MAX; k++) {
    const e = d.shelf[k];
    if (e) c.drawImage(eggSprite(eggColor(e)), 140 + k * 11, 92, 8, 9);
    else rect(c, 143 + k * 11, 98, 2, 2, '#d8b0c0');
  }
  tiny(c, `BASKET ${s.eggs.length}/${BASKET_MAX}`, W - 6, 96, '#803858', 'right');
  tiny(c, gearLine(d.gear, d.fav), 6, 105, '#606878');
}

/** shorter names for the gear line when all four pieces do not fit (Mood Lighting, a gene plan and the bed) */
const SHORT: Record<string, string> = { moodlighting: 'LIGHTING', spittingimage: 'IMAGE', carboncopy: 'COPY', milkmansnote: 'NOTE' };

/** what the Nanny holds, for the line under the board: gear that favours one parent says which */
export function gearLine(gear: string[], fav: Sex): string {
  if (!gear.length) return 'GEAR: NONE. THE NANNY SELLS IT.';
  const one = (id: string, short: boolean): string => {
    const g = ITEMS[id]!.gear;
    const who = g === 'one3' || g === 'one5' ? (fav === 'f' ? (short ? ' (MOM)' : ' (MOTHER)') : short ? ' (DAD)' : ' (FATHER)') : '';
    return ((short && SHORT[id]) || ITEMS[id]!.name.toUpperCase()) + who;
  };
  const line = (short: boolean): string => 'GEAR: ' + gear.map((id) => one(id, short)).join(', ');
  const long = line(false);
  return measure(long, TINY) <= GEAR_W ? long : line(true);
}

/** room for the gear line: the screen less its margins */
export const GEAR_W = W - 12;

/** the desk's six, two to a row: Collect eggs first, top left (2026-12-10), where the cursor starts */
const OPTIONS = ['Collect eggs', 'Leave a Nixie', 'Take one back', 'Breeder gear', 'How it works', 'Goodbye'];

/** the Nanny's desk: leave and collect Nixies, pick up eggs, hand over gear */
export async function daycare(): Promise<void> {
  // the desk stays up behind every question and answer until you leave
  const bg: Layer = { opaque: true, draw: (c) => desk(c, now) };
  push(bg);
  try {
    await atDesk();
  } finally {
    pop(bg);
  }
}

/** the Nanny's gift to a Champion, the first time at her desk after the League (flag gotBed) */
async function championGift(): Promise<void> {
  if (!flag('champion') || flag('gotBed')) return;
  for (const line of NANNY.bed) await say(line, { who: WHO });
  setFlag('gotBed');
  give('glitterybed');
  sfx('item');
  G.onChange();
  await say('You got the Glittery Bed! It went in the Bag. Somehow.');
}

async function atDesk(): Promise<void> {
  await championGift();
  let cur = 0;
  for (;;) {
    const d = G.save.daycare;
    const off = [!d.shelf.length, d.pair.length >= 2, !d.pair.length, false, false, false];
    const r = await pickScreen({
      count: OPTIONS.length,
      cols: 2,
      start: cur,
      onMove: (i) => (cur = i),
      rect: (i) => [4 + (i % 2) * 118, 113 + Math.floor(i / 2) * 12, 114, 12],
      opaque: false,
      draw(c, i) {
        box(c, 2, 111, 236, 39, 'plain');
        OPTIONS.forEach((label, k) => {
          const x = 4 + (k % 2) * 118;
          const y = 115 + Math.floor(k / 2) * 12;
          if (k === i) text(c, '▶', x + 2, y + 1, { color: '#e04848' });
          const str = k === 0 && d.shelf.length ? `${label} (${d.shelf.length})` : label;
          ink(c, str, x + 11, y, off[k] ? { color: '#a8a0a8', shadow: '#e0d8e0' } : {});
        });
        hint(c, 'A: CHOOSE   MENU: LOOK AT THEM   B: LEAVE');
      },
      extra: true,
    });
    if (r === -1 || r === 5) return;
    if (r <= -2) {
      if (d.pair.length) await summary(d.pair, 0);
      continue;
    }
    cur = r;
    if (r === 0) await collect();
    else if (r === 1) await leaveOne();
    else if (r === 2) await takeBack();
    else if (r === 3) await gearMenu();
    else if (r === 4) for (const line of NANNY.how) await say(line, { who: WHO });
  }
}

async function leaveOne(): Promise<void> {
  const s = G.save;
  const d = s.daycare;
  if (d.pair.length >= 2) return void (await say(NANNY.full, { who: WHO }));
  const other = d.pair[0];
  // the Play Pen first: those can simply be left. Nuzlocke saves never get here, so nobody is dead.
  const all = [...s.pen.map((n, i) => ({ n, where: 'pen' as const, i })), ...s.party.map((n, i) => ({ n, where: 'party' as const, i }))].filter((a) => !a.n.dead);
  if (!all.length) return void (await say(NANNY.nobody, { who: WHO }));
  const k = await choose(all.map((a) => {
    const sp = species(a.n.sp);
    const fits = !!other && match(other, a.n) === 'ok';
    return {
      label: `${nameOf(a.n)}${a.n.sex ? ` ${SEX_SIGN[a.n.sex]}` : ''}`,
      right: `${GROUPS[sp.group].name}  ${a.where}`,
      disabled: sp.group === 'unique',
      ...(fits ? { color: '#2c8a40' } : {}),
    };
  }), { title: other ? `A friend for ${nameOf(other)}? (green: a match)` : 'Leave which Nixie?', x: 6, y: 4, w: 228, rows: 9 });
  if (k < 0) return;
  const pick = all[k]!;
  if (pick.where === 'party') {
    // (one of each family: whoever takes the seat must not be of a family already in the party)
    const pens = s.pen.map((n, i) => ({ n, i })).filter((a) => !a.n.dead && !kin(s.party, a.n, pick.n));
    if (!pens.length) return void (await say(s.pen.some((n) => !n.dead) ? NANNY.partyKin : NANNY.partyOnly, { who: WHO }));
    const j = await choose(pens.map((a) => ({ label: nameOf(a.n), right: `Lv${a.n.lv}` })), { title: `Who takes ${nameOf(pick.n)}'s place?`, x: 20, y: 6, w: 200, rows: 9 });
    if (j < 0) return;
    s.party[pick.i] = pens[j]!.n;
    s.pen.splice(pens[j]!.i, 1);
  } else s.pen.splice(pick.i, 1);
  pick.n.hp = maxHp(pick.n);
  d.pair.push(pick.n);
  d.steps = 0;
  sfx('item');
  G.onChange();
  const m = d.pair.length === 2 ? match(d.pair[0]!, d.pair[1]!) : null;
  await say(m === null ? NANNY.alone : m === 'ok' ? NANNY.good : m === 'sex' ? NANNY.sex : NANNY.group, { who: WHO });
}

async function takeBack(): Promise<void> {
  const d = G.save.daycare;
  if (!d.pair.length) return void (await say(NANNY.none, { who: WHO }));
  let who: Nixie[];
  if (d.pair.length === 1) who = [d.pair[0]!];
  else {
    const k = await choose([...d.pair.map((n) => `${nameOf(n)}${n.sex ? ` ${SEX_SIGN[n.sex]}` : ''}`), 'Both of them', 'Never mind'], { title: 'Take who back?', x: W - 4, right: true, y: 30 });
    if (k < 0 || k === 3) return;
    who = k === 2 ? [...d.pair] : [d.pair[k]!];
  }
  for (const n of who) {
    d.pair.splice(d.pair.indexOf(n), 1);
    n.hp = maxHp(n);
    const where = addNixie(n);
    sfx('item');
    await say(where === 'party' ? `${nameOf(n)} is back in your party. It will not say what it has been up to.` : `${nameOf(n)} went to the Play Pen. It will not say what it has been up to.`, { who: WHO });
  }
  d.steps = 0;
  G.onChange();
}

async function collect(): Promise<void> {
  const s = G.save;
  const d = s.daycare;
  if (!d.shelf.length) return void (await say(NANNY.noEggs, { who: WHO }));
  let n = 0;
  while (d.shelf.length && s.eggs.length < BASKET_MAX) {
    s.eggs.push(d.shelf.shift()!);
    n++;
  }
  if (!n) return void (await say(NANNY.basketFull, { who: WHO }));
  sfx('item');
  G.onChange();
  await say(`You took ${n === 1 ? 'the egg' : `${n} eggs`}. Keep ${n === 1 ? 'it' : 'them'} warm and keep walking.${d.shelf.length ? ' The rest will keep on my shelf.' : ''}`, { who: WHO });
}

async function gearMenu(): Promise<void> {
  for (;;) {
    const d = G.save.daycare;
    const one = gearKinds(d.gear).some((g) => g === 'one3' || g === 'one5');
    const opts = ['Hand over gear', 'Take gear back', 'Buy gear', ...(one ? [`Favour the ${d.fav === 'f' ? 'father' : 'mother'}`] : []), 'Back'];
    await say(NANNY.gear, { who: WHO, hold: true });
    const i = await choose(opts, { x: W - 4, right: true, y: 24 });
    closeSay();
    const pick = opts[i] ?? 'Back';
    if (pick === 'Back') return;
    if (pick === 'Buy gear') await buyList(gearStock(stamps()), 'DAYCARE GEAR', WHO);
    else if (pick === 'Hand over gear') await handOver();
    else if (pick === 'Take gear back') await takeGear();
    else {
      d.fav = d.fav === 'f' ? 'm' : 'f';
      sfx('select');
      G.onChange();
      await say(`The ${d.fav === 'f' ? 'mother' : 'father'} it is. The baby will take after ${d.fav === 'f' ? 'her' : 'him'}.`, { who: WHO });
    }
  }
}

async function whichParent(): Promise<Sex | null> {
  await say(NANNY.which, { who: WHO, hold: true });
  const k = await choose(['The mother', 'The father'], { x: W - 4, right: true, y: 40 });
  closeSay();
  return k === 0 ? 'f' : k === 1 ? 'm' : null;
}

async function handOver(): Promise<void> {
  const d = G.save.daycare;
  const ids = Object.keys(G.save.bag).filter((id) => ITEMS[id]?.gear);
  if (!ids.length) return void (await say(NANNY.noGear, { who: WHO }));
  const k = await choose(ids.map((id) => ITEMS[id]!.name), { title: 'Hand over what?', x: 30, y: 10, w: 180, rows: 8 });
  if (k < 0) return;
  const id = ids[k]!;
  const kind = ITEMS[id]!.gear!;
  if (d.gear.includes(id)) return void (await say(NANNY.have, { who: WHO }));
  let fav: Sex | null = d.fav;
  if (kind === 'one3' || kind === 'one5') {
    fav = await whichParent();
    if (!fav) return;
  }
  // one plan for the genes at a time: the old one comes back to your bag
  const old = isGenePlan(kind) ? d.gear.find((g) => isGenePlan(ITEMS[g]?.gear)) : undefined;
  if (old) {
    d.gear.splice(d.gear.indexOf(old), 1);
    give(old);
  }
  take(id);
  d.gear.push(id);
  d.fav = fav;
  sfx('item');
  G.onChange();
  await say(`${ITEMS[id]!.name}. Lovely. I'll put it to work.${old ? ` Here is your ${ITEMS[old]!.name} back: one plan for the genes at a time.` : ''}`, { who: WHO });
}

async function takeGear(): Promise<void> {
  const d = G.save.daycare;
  if (!d.gear.length) return void (await say(NANNY.holding, { who: WHO }));
  const k = await choose(d.gear.map((id) => ITEMS[id]!.name), { title: 'Take back what?', x: 30, y: 10, w: 180, rows: 8 });
  if (k < 0) return;
  const id = d.gear.splice(k, 1)[0]!;
  give(id);
  sfx('item');
  G.onChange();
  await say(`Your ${ITEMS[id]!.name}. It has seen things.`, { who: WHO });
}

// ------------------------------------------------------------------ the eggs you carry

/** pause menu > Eggs: what you are carrying and how close each is */
export async function eggScreen(): Promise<void> {
  const eggs = G.save.eggs;
  await pickScreen({
    count: Math.max(1, eggs.length),
    rect: (i) => [4, 18 + i * 33, 232, 31],
    draw(c, i, t) {
      wallpaper(c, 'YOUR EGGS', `${eggs.length}/${BASKET_MAX}`);
      for (let k = 0; k < BASKET_MAX; k++) {
        const y = 18 + k * 33;
        const e = eggs[k];
        panel(c, 4, y, 232, 31, e && k === i ? '#f8f8f8' : '#f0e0e8', e && k === i ? '#e04848' : '#883c5c');
        if (!e) {
          tiny(c, 'ROOM FOR AN EGG', 120, y + 13, '#b898a8', 'center');
          continue;
        }
        const k2 = e.total > 0 ? e.left / e.total : 0;
        const rock = k2 <= 0.33 ? Math.round(Math.sin(t / (k2 <= 0.1 ? 60 : 140) + k) * (k2 <= 0.1 ? 2 : 1)) : 0;
        c.drawImage(eggSprite(eggColor(e), k2 <= 0.1 ? 1 : 0), 14 + rock, y + 6);
        ink(c, eggMood(e), 40, y + 5);
        bar(c, 40, y + 20, 150, 5, 1 - k2, '#e06088', '#d8b8c4');
      }
      hint(c, 'EGGS HATCH AS YOU WALK   B: BACK');
    },
  });
}

/** an egg hatches: the show, a nickname, and the baby joins you (or goes to the Play Pen). `place`: where you are. */
/** a newly hatched Nixie's name and sex, and its genes graded D to S as everywhere else (the numbers stay hidden) */
function drawGenes(c: Ctx, n: Nixie): void {
  // its temperament helps one stat (+) and holds back another (-); a neutral one (up = down) marks nothing
  const tm = TEMPERAMENTS[n.temp];
  const odd = !!tm && tm.up !== tm.down;
  // its name (the nickname once it has one) and its sex at the top
  box(c, 6, 6, 132, 96, 'warm');
  drawSex(c, n.sex, ink(c, nameOf(n), 14, 11) + 3, 11);
  tiny(c, 'GENES', 130, 13, '#606878', 'right');
  STATS.forEach((st, i) => {
    const y = 26 + i * 12;
    const v = n.iv[i] ?? 0;
    tiny(c, STAT_SHORT[st], 16, y + 1);
    if (odd && i === tm.up) lit(c, '+', 38, y - 1, { color: '#d04838' });
    if (odd && i === tm.down) lit(c, '-', 38, y - 1, { color: '#3878d0' });
    lit(c, GRADE(v), 130, y - 1, { align: 'right', color: v >= 24 ? '#c89010' : '#606878' });
  });
}

export async function hatchEgg(egg: Egg, place: string): Promise<void> {
  const n = egg.n;
  const sp = species(n.sp);
  const color = eggColor(egg);
  let t = 0;
  let crack = 0;
  let shake = 0;
  let out = false;
  let white = 0;
  const l: Layer = {
    opaque: true,
    update(dt) {
      t += dt;
    },
    draw(c: Ctx) {
      rect(c, 0, 0, W, H, '#281c2c');
      for (let i = 0; i < 9; i++) rect(c, 0, 40 + i * 9 + ((t / 30 + i * 7) % 9), W, 1, i % 2 ? '#30223a' : '#3a2844');
      // hatched: the baby on the right, and the genes it got on the left (clear of the text box and the Yes / No)
      if (out) {
        c.drawImage(nixieSprite(n.sp, { glitter: n.glitter, frame: Math.floor(t / 500) % 2 }), 160, 8);
        if (white <= 0) drawGenes(c, n);
      } else c.drawImage(eggSprite(color, crack), 96 + Math.round(Math.sin(t / 40) * shake), 32, 48, 54);
      if (white > 0) {
        c.globalAlpha = white;
        rect(c, 0, 0, W, H, '#ffffff');
        c.globalAlpha = 1;
      }
    },
  };
  await fadeOut(200);
  push(l);
  music('none');
  await fadeIn(200);
  await say('Oh? One of your eggs is moving!', { auto: 1000 });
  for (let k = 1; k <= 2; k++) {
    shake = 2 + k;
    sfx('wobble');
    await wait(520);
    shake = 0;
    crack = k;
    sfx('bump');
    await wait(420);
  }
  shake = 5;
  sfx('wobble');
  await wait(560);
  await tween(220, (k) => (white = k));
  out = true;
  shake = 0;
  await tween(350, (k) => (white = 1 - k));
  white = 0;
  sfx('caught');
  music('victory');
  n.metMap = place;
  n.hp = maxHp(n);
  const isNew = !G.save.caught.includes(n.sp);
  await say(`The egg hatched into ${sp.name}, the ${sp.kind} Nixie!${n.sex ? ` It is a ${n.sex === 'f' ? 'girl' : 'boy'}.` : ''}${isNew ? ' Its page was added to the Nixipedia.' : ''}`);
  if (n.glitter) await say('It glitters! It gets that from somebody. Nobody is saying who.');
  const known = n.moves.filter((m) => !sp.start.includes(m)).map((m) => MOVES[m]!.name);
  if (known.length) await say(`It already knows ${known.length > 1 ? `${known.slice(0, -1).join(', ')} and ${known[known.length - 1]}` : known[0]}. It gets that from its parents.`);
  if (n.seenMoves?.length) await say('It half-remembers a few more moves, too. The Move Tutor in Mulch Hollow can bring them back.');
  // keep it, or let it go here and now rather than fill the Play Pen (B keeps it; letting go asks again, No first)
  await say(`Keep ${sp.name}, or let it go off into the world right here?`, { hold: true });
  const keep = await choose(['Keep it', 'Let it go'], { x: W - 4, right: true, y: H - 46 - 40, cancel: 0 });
  closeSay();
  if (keep === 1 && (await ask(`Let ${sp.name} go for good? It will not come back.`, {}, false))) {
    count('eggsHatched');
    registerCaught(n.sp);
    sfx('back');
    await say(`${sp.name} blinks at you, sneezes, and toddles off to find its own way. They grow up so fast.`);
    G.onChange();
    await fadeOut(200);
    pop(l);
    return;
  }
  if (await ask(`Give ${sp.name} a nickname?`, {}, false)) {
    const nick = await promptText('Nickname', `What should ${sp.name} be called?`, sp.name, 12);
    if (nick && nick !== sp.name) n.nick = nick;
  }
  count('eggsHatched');
  const where = addNixie(n);
  await say(where === 'pen' ? `${whyPen(n)} Visit any Care Club to swap it in.` : `${nameOf(n)} joined your party!`);
  G.onChange();
  await fadeOut(200);
  pop(l);
}
