// Things people in towns do for you: the Care Club (treats, playtime and the Play Pen), shops, and a few experts.
import { nixieIcon } from '../art/sprites';
import { ITEMS, TEMPERAMENTS, itemLabel } from '../data/items';
import { MOVES } from '../data/moves';
import { learnedBy, species } from '../data/species';
import { STYLES, STYLE_IDS } from '../data/styles';
import { music, sfx } from '../engine/audio';
import { pop, push, wait, type Layer } from '../engine/core';
import { H, W, bar, box, hpColor, ink, lit, panel, rect, text, tiny, type Ctx } from '../engine/gfx';
import { PICK_INTERRUPTED, ask, choose, closeSay, fadeIn, hint, para, pickNumber, pickScreen, say } from '../engine/ui';
import { addBond, evolvesInto, ivRating, maxHp, nameOf } from '../game/calc';
import { count } from '../game/records';
import { G, PARTY_MAX, PEN_MAX, give, have, healParty, stamps, take } from '../game/state';
import { STAT_NAMES, STATS, type Nixie, type StyleId } from '../game/types';
import { shopStock, tapeStock } from '../world/maps';
import { layToRest, lightHere } from '../world/rules';
import { funeral } from './funeral';
import { pickParty, summary } from './menus';
import { drawSex } from './sexmark';
import { checkEvolutions, evolutionScene, learnMove } from './progress';

/** treats and playtime: every Nixie in the party is healed, with a little show */
export async function careHeal(who = 'Dale'): Promise<void> {
  const p = G.save.party;
  let t = 0;
  const hearts: [number, number, number][] = [];
  const l: Layer = {
    passUpdate: true,
    update(dt) {
      t += dt;
      if (Math.random() < 0.12) hearts.push([60 + Math.random() * 120, 70 + Math.random() * 20, 0]);
      for (const h of hearts) h[2] += dt;
    },
    draw(c: Ctx) {
      box(c, 40, 24, 160, 78, 'pink');
      tiny(c, 'TREATS AND PLAYTIME', 120, 31, '#a03868', 'center');
      p.forEach((n, i) => {
        const x = 52 + i * 36;
        const hop = Math.abs(Math.sin(t / 160 + i * 1.3)) * 8;
        c.drawImage(nixieIcon(n.sp, n.glitter, Math.floor(t / 200 + i) % 2), x, Math.round(52 - hop));
        // a treat that gets eaten
        const k = Math.min(1, t / (700 + i * 250));
        if (k < 1) {
          rect(c, x + 12, 44 - Math.round(hop), 6, 5, '#784018');
          rect(c, x + 13, 45 - Math.round(hop), Math.max(0, Math.round(4 * (1 - k))), 3, '#f0a848');
        }
      });
      for (const h of hearts) if (h[2] < 900) text(c, '♥', Math.round(h[0]), Math.round(h[1] - h[2] / 25), { color: '#e84868' });
    },
  };
  push(l);
  music('care');
  for (let i = 0; i < 5; i++) {
    await wait(330);
    sfx(i === 4 ? 'heal' : 'item');
  }
  healParty();
  for (const n of p) addBond(n, 2);
  await wait(300);
  pop(l);
  await say('All better! They have been fed, brushed, and told they are very special.', { who });
  await checkEvolutions(lightHere());
}

// ------------------------------------------------------------------ the Play Pen

function penRow(c: Ctx, n: Nixie | undefined, x: number, y: number, w: number, sel: boolean, mark: boolean, tag = ''): void {
  panel(c, x, y, w, 15, sel ? '#f8f8f8' : mark ? '#f8e8a0' : '#d0dcec', sel ? '#e04848' : '#283848');
  if (!n) {
    tiny(c, '-', x + w / 2, y + 5, '#8898a8', 'center');
    return;
  }
  const sp = species(n.sp);
  rect(c, x + 2, y + 2, 3, 11, STYLES[sp.style].color[0]);
  const end = ink(c, nameOf(n), x + 8, y + 3, n.dead ? { color: '#9098a8' } : {});
  if (!n.dead) drawSex(c, n.sex, end + 3, y + 3);
  // Nuzlocke: the dead are marked until another Nixie takes their place
  tiny(c, n.dead ? 'DEAD' : tag || `LV${n.lv}`, x + w - 4, y + 5, n.dead ? '#c03030' : tag ? '#3868b0' : '#606878', 'right');
}

/** Soullocke: what the host's Play Pen is told and asks (src/scenes/soul.ts) */
export interface PenSoul {
  /** why this Nixie in the pen cannot join the party (its soul partner is not there yet), or '' */
  blocked(n: Nixie): string;
  /** the cursor moved: the Nixie under it and the one picked up, for the partner who is watching */
  cursor(under: Nixie | undefined, held: Nixie | undefined, col: number): void;
  /** the party changed */
  swapped(): void;
  /** settles when the pen has to close (the partner left theirs) */
  closed: Promise<unknown>;
}

/** the pen's Nixies of one playstyle (all of them for null), in the pen's order */
export function penShown(style: StyleId | null | undefined): Nixie[] {
  return style ? G.save.pen.filter((n) => species(n.sp).style === style) : G.save.pen;
}

/**
 * The Play Pen as it looks: the party on the left, the pen on the right, the highlighted Nixie's card underneath.
 * `i` in the pen column counts the Nixies shown (those of `style`); with `chip` the playstyle filter sits over the
 * pen, and i = -1 there means the cursor is on it. `held.i` is a place in the party or the whole pen.
 */
export function drawPen(c: Ctx, o: { col: number; i: number; held: { col: number; i: number } | null; t: number; hint: string; tag?: (n: Nixie) => string; title?: string; style?: StyleId | null; chip?: boolean }): void {
  const s = G.save;
  const { col, i, held, t } = o;
  const shown = penShown(o.style);
  const heldN = held?.col === 1 ? s.pen[held.i] : undefined;
  rect(c, 0, 0, W, H, '#78b868');
  for (let y = 0; y < H; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < W; x += 16) rect(c, x, y, 2, 2, '#68a858');
  rect(c, 0, 0, W, 14, '#284830');
  lit(c, o.title ?? 'THE PLAY PEN', 6, 3);
  tiny(c, `${s.pen.length}/${PEN_MAX} IN THE PEN`, W - 6, 5, '#c8e8c8', 'right');
  tiny(c, 'YOUR PARTY', 8, 21, col === 0 ? '#ffffff' : '#c8e8c8');
  if (o.chip) {
    // the filter: which playstyle the pen is showing
    const on = col === 1 && i === -1;
    panel(c, 108, 17, 128, 12, on ? '#f8f8f8' : '#d0dcec', on ? '#e04848' : '#283848');
    if (o.style) rect(c, 110, 19, 3, 8, STYLES[o.style].color[0]);
    tiny(c, `SHOW: ${o.style ? STYLES[o.style].name.toUpperCase() : 'EVERY PLAYSTYLE'}`, 116, 21, on ? '#283848' : '#485868');
    tiny(c, `${shown.length}`, 232, 21, '#606878', 'right');
  } else tiny(c, 'IN THE PEN', 112, 21, col === 1 ? '#ffffff' : '#c8e8c8');
  for (let k = 0; k < PARTY_MAX; k++) penRow(c, s.party[k], 4, 30 + k * 17, 100, col === 0 && k === i, held?.col === 0 && held.i === k);
  const top = Math.max(0, Math.min(shown.length - 7, (col === 1 ? i : 0) - 3));
  for (let k = 0; k < 7; k++) {
    const n = shown[top + k];
    if (!n && k > 0) break;
    penRow(c, n, 108, 30 + k * 17, 128, col === 1 && top + k === i, !!n && n === heldN, n ? o.tag?.(n) : '');
  }
  const n = col === 0 ? s.party[i] : shown[i];
  box(c, 4, 100, 100, 48, 'warm');
  if (n) {
    c.drawImage(nixieIcon(n.sp, n.glitter, Math.floor(t / 300) % 2), 6, 104);
    const mh = maxHp(n);
    tiny(c, STYLES[species(n.sp).style].name.toUpperCase(), 40, 108, STYLES[species(n.sp).style].color[1]);
    bar(c, 40, 118, 56, 4, n.hp / mh, hpColor(n.hp / mh));
    tiny(c, (TEMPERAMENTS[n.temp]?.name ?? '').toUpperCase(), 40, 126, '#606878');
    tiny(c, n.moves.slice(0, 2).map((m) => MOVES[m]!.name.toUpperCase()).join(', ').slice(0, 24), 8, 138, '#606878');
  }
  hint(c, o.hint);
}

/** which playstyle the Play Pen shows (null: every one). Kept until the page closes, not saved. */
let penStyle: StyleId | null = null;

/**
 * The Play Pen: swap Nixies between your party and the pen. The party never shrinks: a Nixie only leaves it when
 * another takes its place (or joins, if you have fewer than four). In a Soullocke the host's Play Pen gets `soul`:
 * only Nixies whose soul partners are alive can come in, nobody is let go, and the partner watches every move.
 */
export async function playPen(soul?: PenSoul): Promise<void> {
  const s = G.save;
  let col = s.pen.length ? 1 : 0;
  // in the pen column row 0 is the playstyle filter, and the Nixies start at 1
  let cur = col;
  let held: { col: number; i: number } | null = null;
  for (;;) {
    // a filter that matches nobody any more (the last of that style was swapped out) shows everybody again
    if (penStyle && !penShown(penStyle).length) penStyle = null;
    const shown = penShown(penStyle);
    const count = col === 0 ? Math.max(s.party.length, 1) : 1 + Math.max(1, shown.length);
    cur = Math.min(cur, count - 1);
    const under = (i: number): Nixie | undefined => (col === 0 ? s.party[i] : shown[i - 1]);
    const heldNixie = (): Nixie | undefined => (held ? (held.col === 0 ? s.party : s.pen)[held.i] : undefined);
    soul?.cursor(under(cur), heldNixie(), col);
    const r = await pickScreen({
      count,
      start: cur,
      lr: true,
      extra: true,
      ...(soul ? { interrupt: soul.closed } : {}),
      onMove: (i) => {
        cur = i;
        soul?.cursor(under(i), heldNixie(), col);
      },
      rect: (i) => {
        if (col === 0) return [4, 30 + i * 17, 100, 15];
        if (i === 0) return [108, 17, 128, 12];
        const top = Math.max(0, Math.min(shown.length - 7, cur - 4));
        return [108, 30 + (i - 1 - top) * 17, 128, 15];
      },
      draw(c, i, t) {
        const onChip = col === 1 && i === 0;
        const help = onChip ? (held ? 'A: SHOW ONE PLAYSTYLE   B: PUT DOWN' : 'A: SHOW ONE PLAYSTYLE   ◀▶ SIDE   B: LEAVE') : held ? 'A: SWAP WITH THIS ONE   B: PUT DOWN' : '◀▶ SIDE   A: PICK UP   MENU: SUMMARY   B: LEAVE';
        drawPen(c, { col, i: col === 1 ? i - 1 : i, held, t, hint: help, style: penStyle, chip: true, ...(soul ? { tag: (n: Nixie) => (soul.blocked(n) ? 'WAITING' : '') } : {}) });
      },
    });
    // Soullocke: the partner left their Play Pen, so this one closes
    if (r === PICK_INTERRUPTED) return;
    if (r === -10 || r === -11) {
      col = 1 - col;
      cur = col;
      continue;
    }
    if (r === -1) {
      if (held) {
        held = null;
        continue;
      }
      return;
    }
    if (r <= -2) {
      const i = -2 - r;
      if (col === 0 && s.party[i]) await summary(s.party, i);
      else if (col === 1 && shown[i - 1]) await summary(shown, i - 1);
      continue;
    }
    cur = r;
    if (col === 1 && r === 0) {
      await pickStyle();
      cur = 1;
      continue;
    }
    // where the picked one really is: a place in the party, or in the whole pen
    const list = col === 0 ? s.party : s.pen;
    const at = col === 0 ? r : s.pen.indexOf(shown[r - 1]!);
    if (!held) {
      if (!list[at]) {
        sfx('nope');
        continue;
      }
      // Soullocke: a Nixie comes in only when its soul partner can, and nobody is let go
      if (soul && col === 1) {
        const why = soul.blocked(list[at]!);
        if (why) {
          sfx('nope');
          await say(why);
          continue;
        }
        if (s.party.length < PARTY_MAX) {
          s.party.push(s.pen.splice(at, 1)[0]!);
          sfx('item');
          G.onChange();
          soul.swapped();
          continue;
        }
      } else if (col === 1 && s.party.length < PARTY_MAX) {
        const act = await choose(['Add to your party', 'Swap with a party member', 'Let it go', 'Cancel'], { x: W - 4, right: true, y: 40, under: penUnder(r - 1) });
        if (act === 0) {
          s.party.push(s.pen.splice(at, 1)[0]!);
          sfx('item');
          G.onChange();
          continue;
        }
        if (act === 2) {
          await release(at);
          continue;
        }
        if (act !== 1) continue;
      } else if (col === 1) {
        const act = await choose(['Swap with a party member', 'Let it go', 'Cancel'], { x: W - 4, right: true, y: 40, under: penUnder(r - 1) });
        if (act === 1) {
          await release(at);
          continue;
        }
        if (act !== 0) continue;
      } else if (!s.pen.length) {
        await say('The pen is empty. A Nixie can only leave your party when another takes its place.');
        continue;
      }
      held = { col, i: at };
      col = 1 - col;
      cur = col;
      sfx('select');
      continue;
    }
    // second pick: swap the two
    if (held.col === col) {
      held = null;
      continue;
    }
    const pi = col === 0 ? at : held.i;
    const qi = col === 1 ? at : held.i;
    const a = s.party[pi];
    const b = s.pen[qi];
    if (!b) {
      sfx('nope');
      continue;
    }
    const why = soul?.blocked(b);
    if (why) {
      sfx('nope');
      await say(why);
      continue;
    }
    if (a?.dead) {
      // Nuzlocke: a dead Nixie does not go to the pen. It is laid to rest, and the other takes its place.
      if (!(await ask(`Lay ${nameOf(a)} to rest, and bring ${nameOf(b)} into your party?`, {}, false))) {
        held = null;
        continue;
      }
      s.party[pi] = b;
      s.pen.splice(qi, 1);
      const f = layToRest(a);
      held = null;
      G.onChange();
      soul?.swapped();
      await funeral(f, s.look);
      music('care');
      // fade back in over the Play Pen, which the next turn of this loop puts up straight away
      void fadeIn(400);
      continue;
    } else if (a) {
      a.hp = maxHp(a);
      s.party[pi] = b;
      s.pen[qi] = a;
    } else if (s.party.length < PARTY_MAX) {
      s.party.push(b);
      s.pen.splice(qi, 1);
    }
    held = null;
    sfx('item');
    G.onChange();
    soul?.swapped();
  }

  /** the pen as it stands, with the cursor on the i-th Nixie shown, under a choice made about it */
  function penUnder(i: number): (c: Ctx) => void {
    return (c) => drawPen(c, { col: 1, i, held, t: 0, hint: '', style: penStyle, chip: true });
  }

  /** the playstyles in the pen, how many of each, and "every playstyle" */
  async function pickStyle(): Promise<void> {
    const here = STYLE_IDS.filter((id) => s.pen.some((n) => species(n.sp).style === id));
    const items = [{ label: 'All', right: String(s.pen.length) }, ...here.map((id) => ({ label: STYLES[id].name, right: String(penShown(id).length) }))];
    // the pen stays up underneath and shows each playstyle as the cursor passes it
    const tag = soul ? { tag: (n: Nixie) => (soul.blocked(n) ? 'WAITING' : '') } : {};
    const under = (c: Ctx, i: number): void => drawPen(c, { col: 1, i: -1, held, t: 0, hint: 'A: SHOW THESE   B: BACK', style: i === 0 ? null : here[i - 1], chip: true, ...tag });
    const k = await choose(items, { x: 4, y: 18, title: 'Show in the pen', start: penStyle ? here.indexOf(penStyle) + 1 : 0, under });
    if (k < 0) return;
    penStyle = k === 0 ? null : here[k - 1]!;
    sfx('select');
  }

  async function release(i: number): Promise<void> {
    const n = s.pen[i]!;
    if (species(n.sp).legendary) {
      await say(`${nameOf(n)} looks at you. It is one of the Four Good Boys. You cannot possibly.`);
      return;
    }
    if (await ask(`Let ${nameOf(n)} go back to the wild for good?`, {}, false)) {
      s.pen.splice(i, 1);
      await say(`${nameOf(n)} waved, sort of, and wandered off. It will be fine. It has your number.`);
      G.onChange();
    }
  }
}

// ------------------------------------------------------------------ shops

/** things bought once: a mixtape never wears out, and one of each piece of breeder gear is all the Nanny uses */
const single = (id: string): boolean => ITEMS[id]!.pocket === 'tapes' || !!ITEMS[id]!.gear;
const owned = (id: string): boolean => single(id) && (have(id) > 0 || G.save.daycare.gear.includes(id));

export async function buyList(ids: string[], title: string, who: string): Promise<void> {
  let cur = 0;
  for (;;) {
    const r = await pickScreen({
      count: ids.length,
      start: cur,
      onMove: (i) => (cur = i),
      rect: (i) => {
        const top = Math.max(0, Math.min(ids.length - 8, cur - 4));
        return [4, 22 + (i - top) * 12, 150, 12];
      },
      draw(c, i) {
        rect(c, 0, 0, W, H, '#c89860');
        for (let y = 3; y < H; y += 8) rect(c, 0, y, W, 1, '#b88850');
        rect(c, 0, 0, W, 14, '#584030');
        lit(c, title, 6, 3);
        lit(c, `Coins: ${G.save.money}`, W - 6, 3, { align: 'right' });
        box(c, 2, 16, 156, 108, 'plain');
        const top = Math.max(0, Math.min(ids.length - 8, i - 4));
        for (let k = 0; k < 8; k++) {
          const id = ids[top + k];
          if (!id) break;
          const it = ITEMS[id]!;
          const y = 24 + k * 12;
          if (top + k === i) text(c, '▶', 8, y + 1, { color: '#e04848' });
          const got = owned(id);
          ink(c, itemLabel(id).slice(0, 19), 16, y, got ? { color: '#a0a0a8', shadow: '#d8d8e0' } : {});
          ink(c, got ? 'owned' : String(it.price ?? 0), 152, y, { align: 'right', color: (it.price ?? 0) > G.save.money ? '#c03030' : '#484850' });
        }
        box(c, 160, 16, 78, 108, 'warm');
        const it = ITEMS[ids[i]!]!;
        para(c, it.move ? `${it.desc} For ${MOVES[it.move]!.style === 'any' ? 'any' : STYLES[MOVES[it.move]!.style as keyof typeof STYLES].name} Nixies.` : it.desc, 166, 22, 68, { small: true, max: 12 });
        tiny(c, `IN BAG: ${have(ids[i]!)}`, 166, 112, '#606878');
        hint(c, 'A: BUY   B: DONE');
      },
    });
    if (r < 0) return;
    cur = r;
    const id = ids[r]!;
    const it = ITEMS[id]!;
    const price = it.price ?? 0;
    if (owned(id)) {
      await say(it.gear ? 'You have one of those already, sugar. One is all it takes.' : 'You already have that tape. One lasts forever.', { who });
      continue;
    }
    if (price > G.save.money) {
      sfx('nope');
      await say('You can\'t afford that. No judgment. Some judgment.', { who });
      continue;
    }
    const max = single(id) ? 1 : Math.min(99, Math.floor(G.save.money / Math.max(1, price)), 999 - have(id));
    const n = max <= 1 ? 1 : await pickNumber(max, (k) => `x${k}   ${k * price} coins`);
    if (n <= 0) continue;
    G.save.money -= n * price;
    count('coinsSpent', n * price);
    give(id, n);
    sfx('coin');
    G.onChange();
  }
}

async function sellList(who: string): Promise<void> {
  for (;;) {
    const ids = Object.keys(G.save.bag).filter((id) => {
      const it = ITEMS[id];
      return it && it.pocket !== 'key' && it.pocket !== 'tapes' && (it.sell || it.price);
    });
    if (!ids.length) {
      await say('You have nothing I\'d pay for.', { who });
      return;
    }
    const value = (id: string): number => ITEMS[id]!.sell ?? Math.floor((ITEMS[id]!.price ?? 0) / 2);
    const i = await choose(ids.map((id) => ({ label: ITEMS[id]!.name, right: `x${have(id)}  ${value(id)}` })), { title: 'Sell what?', x: 20, y: 10, w: 200, rows: 8 });
    if (i < 0) return;
    const id = ids[i]!;
    const n = have(id) === 1 ? 1 : await pickNumber(have(id), (k) => `x${k}   ${k * value(id)} coins`);
    if (n <= 0) continue;
    take(id, n);
    G.save.money += n * value(id);
    count('coinsEarned', n * value(id));
    sfx('coin');
    G.onChange();
  }
}

export async function shop(): Promise<void> {
  const who = 'Clerk';
  for (;;) {
    await say('Welcome in. Everything is priced to move. Nothing moves.', { who, hold: true });
    const i = await choose(['Buy', 'Sell', 'Leave'], { x: W - 60, y: H - 46 - 52 });
    closeSay();
    if (i === 0) await buyList(shopStock(stamps()), 'CORNER STORE', who);
    else if (i === 1) await sellList(who);
    else return;
  }
}

export async function tapeShop(): Promise<void> {
  await say('Mixtapes, friend. A Nixie vibes with one and learns a move. Never wears out. Analog, baby.', { who: 'Tape Guy' });
  await buyList(tapeStock(stamps()), 'MIXTAPES', 'Tape Guy');
}

// ------------------------------------------------------------------ experts

/** the Old Timer at every Care Club: how a Nixie was born and what its temperament does */
export async function judge(): Promise<void> {
  const who = 'Old Timer';
  if (!G.save.party.length) return void (await say('Come back with a Nixie and I\'ll tell you all about it. Whether you ask or not.', { who }));
  await say('I can tell how good a Nixie was born. Sixty years I\'ve been staring at them. Which one?', { who });
  const i = await pickParty('WHICH NIXIE?');
  if (i < 0) return;
  const n = G.save.party[i]!;
  const r = ivRating(n);
  const best = n.iv.indexOf(Math.max(...n.iv));
  const worst = n.iv.indexOf(Math.min(...n.iv));
  const verdict = r >= 85 ? 'One in a thousand. Don\'t tell it. It\'ll get a big head.' : r >= 65 ? 'A fine one. Better than most.' : r >= 45 ? 'Perfectly average. Like most of us.' : r >= 25 ? 'Not the pick of the litter. It makes up for it in personality. Supposedly.' : 'Oh. Oh dear. Well. It tries very hard.';
  await say(`Hmm. ${nameOf(n)}. ${verdict}`, { who });
  await say(`Its best gift is its ${STAT_NAMES[STATS[best]!]}. Its ${STAT_NAMES[STATS[worst]!]} is... there.`, { who });
  const t = TEMPERAMENTS[n.temp]!;
  await say(t.up === t.down ? `It's ${t.name}. No stat gets helped or hurt by that.` : `It's ${t.name}: that helps its ${STAT_NAMES[STATS[t.up]!]} and holds back its ${STAT_NAMES[STATS[t.down]!]}.`, { who });
}

/** teaches any move the Nixie could know by now, or has forgotten */
export async function moveTutor(): Promise<void> {
  const who = 'Move Tutor';
  await say('I remember every move your Nixies ever knew, and the ones they skipped. No charge. I\'m retired; I need this.', { who });
  for (;;) {
    const i = await pickParty('TEACH WHICH NIXIE?');
    if (i < 0) return;
    const n = G.save.party[i]!;
    const pool = [...new Set([...learnedBy(species(n.sp), n.lv), ...(n.seenMoves ?? [])])].filter((m) => !n.moves.includes(m) && MOVES[m]);
    if (!pool.length) {
      await say(`${nameOf(n)} already knows everything it can for now.`, { who });
      continue;
    }
    const k = await choose(pool.map((m) => ({ label: MOVES[m]!.name, right: MOVES[m]!.cat === 'phys' ? 'PHY' : MOVES[m]!.cat === 'spec' ? 'SPC' : 'UTL' })), { title: 'Which move?', x: 30, y: 8, w: 180, rows: 9 });
    if (k < 0) continue;
    await learnMove(n, pool[k]!, true);
    G.onChange();
  }
}

/** the Snack Chef: how much a Nixie likes you */
export async function bondCheck(): Promise<void> {
  const who = 'Snack Chef';
  const i = await pickParty('WHO SHOULD I LOOK AT?');
  if (i < 0) return;
  const n = G.save.party[i]!;
  const b = n.bond;
  const line = b >= 200 ? 'adores you. It would help you move. It would help you move a body.' : b >= 150 ? 'likes you a lot. You\'re its emergency contact.' : b >= 100 ? 'thinks you\'re fine. Solid "would wave at you" energy.' : b >= 50 ? 'is still deciding about you.' : 'is here for the snacks. Only the snacks.';
  await say(`${nameOf(n)} ${line}`, { who });
  if (species(n.sp).evo?.how === 'bond') await say(b >= 200 ? 'It looks like it\'s about to change. Give it a level, or a visit to the Care Club.' : 'This kind grows up when it truly loves its tamer. Treats, playtime, battles together. Keep at it.', { who });
  await checkEvolutions(lightHere(), n);
}

/** after the League: a man who takes a Nixie "on a little trip" so trade evolutions are possible alone */
export async function shadyTrader(): Promise<void> {
  const who = 'Shady Trader';
  if (!G.save.flags.champion) {
    await say('I do "imports." You\'re not ready for imports. Come back when you\'re somebody.', { who });
    return;
  }
  await say('Champion. Heard a lot about you. Some Nixies only grow up when they\'ve been traded, yeah? I can take one on a little trip. It comes back... worldly. Five thousand coins.', { who });
  const ok = (n: Nixie): boolean => evolvesInto(n, { traded: true }) !== null && species(n.sp).evo?.how === 'trade';
  if (!G.save.party.some(ok)) {
    await say('None of yours need my services. Suit yourself.', { who });
    return;
  }
  const i = await pickParty('SEND WHO ON A TRIP?', ok);
  if (i < 0) return;
  const n = G.save.party[i]!;
  if (!ok(n)) return void (await say('That one\'s a homebody.', { who }));
  if (G.save.money < 5000) return void (await say('Five thousand. I don\'t do layaway.', { who }));
  if (!(await ask(`Pay 5000 coins to send ${nameOf(n)} on a trip?`))) return;
  G.save.money -= 5000;
  count('coinsSpent', 5000);
  await say('Back in a jiffy. Don\'t ask where we went.', { who });
  await wait(600);
  const to = evolvesInto(n, { traded: true });
  if (to) await evolutionScene(n, to);
  G.onChange();
}
