// Things people in towns do for you: the Care Club (treats, playtime and the Play Pen), shops, and a few experts.
import { nixieIcon } from '../art/sprites';
import { ITEMS, TEMPERAMENTS, itemLabel } from '../data/items';
import { MOVES } from '../data/moves';
import { learnedBy, species } from '../data/species';
import { STYLES, STYLE_IDS } from '../data/styles';
import { music, sfx } from '../engine/audio';
import { pop, push, wait, type Layer } from '../engine/core';
import { promptText } from '../engine/dom';
import { H, W, bar, box, hpColor, ink, lit, panel, rect, text, tiny, type Ctx } from '../engine/gfx';
import { PICK_INTERRUPTED, ask, choose, closeSay, fadeIn, hint, para, pickNumber, pickScreen, say } from '../engine/ui';
import { addBond, evolvesInto, ivRating, maxHp, nameOf } from '../game/calc';
import { count } from '../game/records';
import { clearSeat, fillFromParty, makeActive, partyName, renameParty, seats, setSeat, tidyParties, whyNotActive, type Seat } from '../game/parties';
import { theirKin } from '../game/soul';
import { G, PARTIES, PARTY_MAX, PARTY_NAME_MAX, PEN_MAX, endless, give, have, healParty, kin, kinText, stamps, take } from '../game/state';
import { STAT_NAMES, STATS, type Nixie, type StyleId } from '../game/types';
import { shopStock, tapeStock } from '../world/maps';
import { layToRest, lightHere, soulAreaName } from '../world/rules';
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

/** what the Play Pen screen shows (drawPen) */
export interface PenView {
  col: number;
  i: number;
  held: { col: number; i: number } | null;
  t: number;
  hint: string;
  /** a word in place of a Nixie's level, on the right (the pen's side) */
  tag?: (n: Nixie) => string;
  title?: string;
  style?: StyleId | null;
  chip?: boolean;
  /** the left column (the party, unless a saved party is being chosen) */
  left?: (Nixie | undefined)[];
  /** the same as `tag`, for the left column */
  leftTag?: (n: Nixie) => string;
  /** the right column (the pen of `style`, unless given) */
  shown?: Nixie[];
  /** the party's name over the left column, where you can rename it (i = -1 in column 0 is the cursor on it) */
  name?: string;
  /** the Nixie picked up on the right, when that is not the pen's `held.i` */
  heldN?: Nixie;
}

/**
 * The Play Pen as it looks: the party on the left, the pen on the right, the highlighted Nixie's card underneath.
 * `i` in the pen column counts the Nixies shown (those of `style`); with `chip` the playstyle filter sits over the
 * pen, and i = -1 there means the cursor is on it. `held.i` is a place in the party or the whole pen.
 */
export function drawPen(c: Ctx, o: PenView): void {
  const s = G.save;
  const { col, i, held, t } = o;
  const shown = o.shown ?? penShown(o.style);
  const left = o.left ?? s.party;
  const heldN = o.heldN ?? (held?.col === 1 ? s.pen[held.i] : undefined);
  rect(c, 0, 0, W, H, '#78b868');
  for (let y = 0; y < H; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < W; x += 16) rect(c, x, y, 2, 2, '#68a858');
  rect(c, 0, 0, W, 14, '#284830');
  lit(c, o.title ?? 'THE PLAY PEN', 6, 3);
  tiny(c, `${s.pen.length}/${PEN_MAX} IN THE PEN`, W - 6, 5, '#c8e8c8', 'right');
  if (o.name !== undefined) {
    // the party's name: A there renames it
    const on = col === 0 && i === -1;
    panel(c, 4, 17, 100, 12, on ? '#f8f8f8' : '#d0dcec', on ? '#e04848' : '#283848');
    tiny(c, o.name.toUpperCase(), 8, 21, on ? '#283848' : '#485868');
  } else tiny(c, 'YOUR PARTY', 8, 21, col === 0 ? '#ffffff' : '#c8e8c8');
  if (o.chip) {
    // the filter: which playstyle the pen is showing
    const on = col === 1 && i === -1;
    panel(c, 108, 17, 128, 12, on ? '#f8f8f8' : '#d0dcec', on ? '#e04848' : '#283848');
    if (o.style) rect(c, 110, 19, 3, 8, STYLES[o.style].color[0]);
    tiny(c, `SHOW: ${o.style ? STYLES[o.style].name.toUpperCase() : 'EVERY PLAYSTYLE'}`, 116, 21, on ? '#283848' : '#485868');
    tiny(c, `${shown.length}`, 232, 21, '#606878', 'right');
  } else tiny(c, 'IN THE PEN', 112, 21, col === 1 ? '#ffffff' : '#c8e8c8');
  for (let k = 0; k < PARTY_MAX; k++) {
    const n = left[k];
    penRow(c, n, 4, 30 + k * 17, 100, col === 0 && k === i, held?.col === 0 && held.i === k, n ? o.leftTag?.(n) : '');
  }
  const top = Math.max(0, Math.min(shown.length - 7, (col === 1 ? i : 0) - 3));
  for (let k = 0; k < 7; k++) {
    const n = shown[top + k];
    if (!n && k > 0) break;
    penRow(c, n, 108, 30 + k * 17, 128, col === 1 && top + k === i, !!n && n === heldN, n ? o.tag?.(n) : '');
  }
  const n = col === 0 ? left[i] : shown[i];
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

/** where the party list's rows are */
const listRow = (k: number): [number, number, number, number] => [4, 17 + k * 13, 100, 12];

/** how the list of saved parties is shown in the League (the picker at the door and the attendants' switcher) */
interface PartyListOpts {
  title: string;
  /** the parties that can be picked: the rest are greyed out */
  only?: readonly number[];
  /** the parties picked so far, ticked */
  picked?: readonly number[];
  /** said under the highlighted party's Nixies, and the line of keys at the bottom */
  note: string;
  hint: string;
}

/** the ten saved parties on the left, the highlighted one's Nixies on the right, and whether it can be taken out */
function drawParties(c: Ctx, cur: number, t: number, all: Seat[][], why: string, o?: PartyListOpts): void {
  const s = G.save;
  const league = !!o;
  rect(c, 0, 0, W, H, league ? '#485878' : '#78b868');
  for (let y = 0; y < H; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < W; x += 16) rect(c, x, y, 2, 2, league ? '#3c4a68' : '#68a858');
  rect(c, 0, 0, W, 14, league ? '#202838' : '#284830');
  lit(c, o?.title ?? 'THE PLAY PEN', 6, 3);
  if (!league) tiny(c, `${s.pen.length}/${PEN_MAX} IN THE PEN`, W - 6, 5, '#c8e8c8', 'right');
  else if (o.picked) tiny(c, `${o.picked.length}/3 PICKED`, W - 6, 5, '#d8e0f0', 'right');
  for (let k = 0; k < PARTIES; k++) {
    const [x, y, w, h] = listRow(k);
    const sel = k === cur;
    const on = k === s.active;
    const out = !!o?.only && !o.only.includes(k);
    panel(c, x, y, w, h, sel ? '#f8f8f8' : out ? '#a0a8b8' : on ? '#f8e8a0' : '#d0dcec', sel ? '#e04848' : '#283848');
    if (o?.picked?.includes(k)) text(c, '✓', x + w - 30, y + 2, { color: '#20a050' });
    // the number of the party you walk with is lit up, wherever the cursor is
    if (on) rect(c, x + 2, y + 2, 12, h - 4, '#3868b0');
    tiny(c, `${k + 1}`, x + 11, y + 3, on ? '#ffffff' : '#808898', 'right');
    tiny(c, partyName(s, k).toUpperCase(), x + 18, y + 3, on ? '#283848' : '#485868');
    // a pip for each Nixie in it, in its playstyle's colour
    all[k]!.forEach(({ n, at }, j) => rect(c, x + w - 23 + j * 5, y + 3, 3, 6, n.dead ? '#9098a8' : at === 'daycare' ? '#c8c0a8' : STYLES[species(n.sp).style].color[0]));
  }
  box(c, 108, 17, 128, 131, 'warm');
  const on = cur === s.active;
  tiny(c, partyName(s, cur).toUpperCase(), 113, 22, '#504030');
  if (on) tiny(c, 'ACTIVE', 231, 22, '#3868b0', 'right');
  const list = all[cur]!;
  for (let j = 0; j < PARTY_MAX; j++) {
    const cx = 140 + (j % 2) * 64;
    const cy = 31 + Math.floor(j / 2) * 48;
    const seat = list[j];
    if (!seat) {
      rect(c, cx - 10, cy + 14, 20, 2, '#d8c8a8');
      continue;
    }
    const { n, at } = seat;
    c.drawImage(nixieIcon(n.sp, n.glitter, Math.floor(t / 300 + j) % 2), cx - 16, cy);
    tiny(c, nameOf(n).toUpperCase(), cx, cy + 33, n.dead ? '#9098a8' : '#504030', 'center');
    tiny(c, n.dead ? 'DEAD' : at === 'daycare' ? 'AT THE DAYCARE' : `LV${n.lv}`, cx, cy + 40, n.dead ? '#c03030' : at === 'daycare' ? '#a07838' : '#806850', 'center');
  }
  para(c, o ? o.note : on ? 'You are walking with these.' : why || 'Press MENU and these four are your party.', 113, 128, 118, { small: true, max: 2, color: '#806850' });
  hint(c, o?.hint ?? 'A: CHOOSE NIXIES   MENU: MAKE ACTIVE   B: LEAVE');
}

/** can saved party k go out right now ('' if so): the one you walk with always can */
const readyWhy = (k: number): string => (k === G.save.active ? (G.save.party.length ? '' : 'Nobody is in it.') : whyNotActive(G.save, k));

/**
 * At the League's door (2026-12-09): pick three saved parties to take in, the only three its attendants will swap
 * between. Each must be ready to go out (whyNotActive). True once three are picked; false if B backs out, or if fewer
 * than three are ready (then you are told so).
 */
export async function pickLeagueTeams(): Promise<boolean> {
  const s = G.save;
  tidyParties(s);
  const ready = Array.from({ length: PARTIES }, (_, k) => k).filter((k) => !readyWhy(k));
  if (ready.length < 3) {
    await say(`The League takes three teams in, and you have ${ready.length === 0 ? 'none' : ready.length === 1 ? 'one' : 'two'} ready. Make them at a Play Pen first: the Care Club is right behind you. A Nixie can be on more than one team.`, { who: 'Doorman' });
    return false;
  }
  await say('Pick three of your saved teams to take in. Between fights, the attendants will swap you to any of the three. Only those three.', { who: 'Doorman' });
  const picked: number[] = (s.league ?? []).filter((k) => ready.includes(k)).slice(0, 3);
  let cur = picked[0] ?? s.active;
  for (;;) {
    const all = Array.from({ length: PARTIES }, (_, k) => seats(s, k));
    const r = await pickScreen({
      count: PARTIES,
      start: cur,
      extra: true,
      onMove: (i) => (cur = i),
      rect: listRow,
      draw: (c, i, t) => drawParties(c, i, t, all, '', {
        title: 'THE LEAGUE: PICK THREE TEAMS', only: ready, picked,
        note: picked.includes(i) ? 'Going in. A takes it off the list.' : readyWhy(i) || 'A puts it on the list.',
        hint: picked.length === 3 ? 'A: PICK / UNPICK   MENU: GO IN   B: BACK' : 'A: PICK / UNPICK   B: BACK',
      }),
    });
    if (r === -1) return false;
    if (r >= 0) {
      cur = r;
      const at = picked.indexOf(r);
      if (at >= 0) {
        picked.splice(at, 1);
        sfx('back');
      } else if (!ready.includes(r)) {
        sfx('nope');
        await say(readyWhy(r));
      } else if (picked.length >= 3) {
        sfx('nope');
        await say('Three teams, no more. Take one off the list first.');
      } else {
        picked.push(r);
        sfx('select');
      }
      continue;
    }
    // MENU: in we go, with the three
    if (picked.length < 3) {
      sfx('nope');
      await say(`Pick ${3 - picked.length} more.`);
      continue;
    }
    s.league = [...picked].sort((a, b) => a - b);
    // the party you walk in with is one of the three: the one you were walking with if it is, else the first picked
    if (!s.league.includes(s.active)) await takeOut(picked[0]!, false);
    G.onChange();
    return true;
  }
}

/**
 * The attendant in each League room: swap to another of the three teams picked at the door, before the fight. The
 * team swapped out keeps its wounds (makeActive with rest false). Nuzlocke: the dead are laid to rest as they leave.
 */
export async function leagueSwitch(): Promise<void> {
  const s = G.save;
  const who = 'Attendant';
  const three = s.league ?? [];
  if (s.soul) return void (await say('A Soullocke goes in with the team you and your partner chose. Both of you. I don\'t make the rules.', { who }));
  if (three.length < 3) return void (await say('You came in without picking three teams? Nobody does that. Good luck, I suppose.', { who }));
  await say('Three teams on the list. Which one is going in?', { who });
  let cur = s.active;
  for (;;) {
    tidyParties(s);
    const all = Array.from({ length: PARTIES }, (_, k) => seats(s, k));
    const r = await pickScreen({
      count: PARTIES,
      start: cur,
      onMove: (i) => (cur = i),
      rect: listRow,
      draw: (c, i, t) => drawParties(c, i, t, all, '', {
        title: 'THE LEAGUE: YOUR THREE TEAMS', only: three,
        note: i === s.active ? 'Going in now.' : three.includes(i) ? readyWhy(i) || 'A sends this team in. Wounds and all.' : 'Not one of your three.',
        hint: 'A: SEND THIS TEAM IN   B: KEEP THIS ONE',
      }),
    });
    if (r < 0) return;
    cur = r;
    if (r === s.active) return void (await say(`${partyName(s, r)} is already going in.`, { who }));
    if (!three.includes(r)) {
      sfx('nope');
      await say('Only the three teams you picked at the door. Rules of the League.', { who });
      continue;
    }
    const no = readyWhy(r);
    if (no) {
      sfx('nope');
      await say(no);
      continue;
    }
    await takeOut(r, false);
    if (s.active === r) return;
  }
}

/**
 * Saved party k becomes the one you walk with (its readiness checked already), as MENU at the Play Pen does: the
 * dead of a Nuzlocke who leave are laid to rest, with a funeral each. `rest`: the team that leaves is rested (not in
 * the League). False if the player would not lay the dead to rest.
 */
async function takeOut(k: number, rest: boolean, soul?: PenSoul): Promise<boolean> {
  const s = G.save;
  const next = seats(s, k).map((x) => x.n);
  const dead = s.party.filter((n) => n.dead && !next.includes(n));
  // Nuzlocke: the dead do not go back to the pen. They are laid to rest as the new party comes out.
  if (dead.length && !(await ask(`Lay ${listNames(dead)} to rest, and take out ${partyName(s, k)}?`, {}, false))) return false;
  // the dead are laid to rest before anything is saved or the soul partner is told, as with a single swap
  const fallen = makeActive(s, k, rest).map(layToRest);
  sfx('item');
  G.onChange();
  soul?.swapped();
  for (const f of fallen) {
    await funeral(f, s.look);
    music(rest ? 'care' : 'league');
    void fadeIn(400);
  }
  if (!fallen.length) await say(rest ? `${partyName(s, k)} is your party now. The others went for a nap in the pen.` : `${partyName(s, k)} is going in. The others wait outside.`);
  return true;
}

/**
 * The Play Pen opens to the ten saved parties (src/game/parties.ts). A chooses a party's Nixies: the active one with
 * the pen's swaps (`editActive`), any other from every Nixie you have (`editSaved`), the same Nixie in as many as you
 * like. MENU makes one the party you walk with. In a Soullocke only the host gets here (`soul`): a party is only taken
 * out when every soul partner is there, and the partner's save follows it area for area.
 */
export async function playPen(soul?: PenSoul): Promise<void> {
  const s = G.save;
  let closed = false;
  void soul?.closed.then(() => (closed = true), () => (closed = true));
  let cur = s.active;
  for (;;) {
    if (closed) return;
    tidyParties(s);
    soul?.cursor(undefined, undefined, 0);
    // nothing changes while the list is up: each party's Nixies are looked up once, and why it can't go out as needed
    const all = Array.from({ length: PARTIES }, (_, k) => seats(s, k));
    const whys = new Map<number, string>();
    const why = (k: number): string => {
      if (!whys.has(k)) whys.set(k, k === s.active ? '' : whyNotActive(s, k, soul?.blocked));
      return whys.get(k)!;
    };
    const r = await pickScreen({
      count: PARTIES,
      start: cur,
      extra: true,
      ...(soul ? { interrupt: soul.closed } : {}),
      onMove: (i) => (cur = i),
      rect: listRow,
      draw: (c, i, t) => drawParties(c, i, t, all, why(i)),
    });
    if (r === PICK_INTERRUPTED || r === -1) return;
    if (r >= 0) {
      cur = r;
      if (r === s.active) await editActive(soul);
      else await editSaved(r, soul);
      continue;
    }
    // MENU: this one becomes the party you walk with
    const k = -2 - r;
    cur = k;
    if (k === s.active) {
      await say(`${partyName(s, k)} is already your party.`);
      continue;
    }
    const no = why(k);
    if (no) {
      sfx('nope');
      await say(no);
      continue;
    }
    await takeOut(k, true, soul);
  }
}

/** "Ana", "Ana and Bo", "Ana, Bo and Cy" */
function listNames(ns: Nixie[]): string {
  const names = ns.map(nameOf);
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** asks for a saved party's new name */
async function rename(k: number): Promise<void> {
  const s = G.save;
  const name = await promptText('Party name', `What should ${partyName(s, k)} be called? (Type Party ${k + 1} to give it back its number.)`, partyName(s, k), PARTY_NAME_MAX);
  if (name === null) return;
  renameParty(s, k, name);
  sfx('select');
  G.onChange();
}

/** the playstyles among `list`, how many of each, and "every playstyle"; the screen `under` stays up underneath */
async function pickStyle(list: Nixie[], under: (c: Ctx, style: StyleId | null) => void): Promise<void> {
  const here = STYLE_IDS.filter((id) => list.some((n) => species(n.sp).style === id));
  const items = [{ label: 'All', right: String(list.length) }, ...here.map((id) => ({ label: STYLES[id].name, right: String(list.filter((n) => species(n.sp).style === id).length) }))];
  const k = await choose(items, { x: 4, y: 18, title: 'Show in the pen', start: penStyle ? Math.max(0, here.indexOf(penStyle) + 1) : 0, under: (c, i) => under(c, i === 0 ? null : here[i - 1]!) });
  if (k < 0) return;
  penStyle = k === 0 ? null : here[k - 1]!;
  sfx('select');
}

/**
 * Choosing the Nixies of a saved party you are not walking with. On the left its four seats, on the right every
 * living Nixie you have that is not in it yet (your party's too: a Nixie can be in several saved parties). Nothing
 * moves between the party and the pen here; that happens when the party is made active.
 */
/** a saved party's seat refused (setSeat's reason): says why; true if it was */
async function seatWhy(why: string): Promise<boolean> {
  if (!why) return false;
  sfx('nope');
  await say(why);
  return true;
}

async function editSaved(k: number, soul?: PenSoul): Promise<void> {
  const s = G.save;
  const p = s.parties[k]!;
  let col = 0;
  // row 0 of each column is its chip (the name, the playstyle filter); the Nixies start at 1
  let cur = 1;
  let held: { col: number; i: number; n?: Nixie } | null = null;
  for (;;) {
    tidyParties(s);
    const left = seats(s, k);
    const lefts = left.map((x) => x.n);
    const others = [...s.party, ...s.pen].filter((n) => !n.dead && !p.uids.includes(n.uid));
    if (penStyle && !others.some((n) => species(n.sp).style === penStyle)) penStyle = null;
    const shown = penStyle ? others.filter((n) => species(n.sp).style === penStyle) : others;
    const count = col === 0 ? 1 + PARTY_MAX : 1 + Math.max(1, shown.length);
    cur = Math.min(cur, count - 1);
    const leftTag = (n: Nixie): string => (left.find((x) => x.n === n)?.at === 'daycare' ? 'DAYCARE' : soul?.blocked(n) ? 'WAITING' : '');
    const tag = soul ? (n: Nixie): string => (soul.blocked(n) ? 'WAITING' : '') : undefined;
    const view = (c: Ctx, i: number, t: number, hintText: string, style = penStyle, list = shown): void =>
      drawPen(c, { col, i, held, t, hint: hintText, style, chip: true, left: lefts, leftTag, shown: list, name: partyName(s, k), ...(held?.n ? { heldN: held.n } : {}), ...(tag ? { tag } : {}) });
    const r = await pickScreen({
      count,
      start: cur,
      lr: true,
      extra: true,
      ...(soul ? { interrupt: soul.closed } : {}),
      onMove: (i) => (cur = i),
      rect: (i) => {
        if (i === 0) return col === 0 ? [4, 17, 100, 12] : [108, 17, 128, 12];
        if (col === 0) return [4, 30 + (i - 1) * 17, 100, 15];
        const top = Math.max(0, Math.min(shown.length - 7, cur - 4));
        return [108, 30 + (i - 1 - top) * 17, 128, 15];
      },
      draw: (c, i, t) => {
        const help = i === 0 ? (col === 0 ? 'A: RENAME, FILL OR EMPTY   ◀▶ SIDE   B: DONE' : 'A: SHOW ONE PLAYSTYLE   ◀▶ SIDE   B: DONE') : held ? (held.col === 0 && col === 0 ? 'A: CHANGE PLACES   B: PUT DOWN' : 'A: PUT IN THIS SEAT   B: PUT DOWN') : col === 0 ? '◀▶ SIDE   A: PICK UP   MENU: SUMMARY   B: DONE' : '◀▶ SIDE   A: ADD   MENU: SUMMARY   B: DONE';
        view(c, i - 1, t, help);
      },
    });
    if (r === PICK_INTERRUPTED) return;
    if (r === -10 || r === -11) {
      col = 1 - col;
      cur = 1;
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
      const i = -2 - r - 1;
      if (col === 0 && lefts[i]) await summary(lefts, i);
      else if (col === 1 && shown[i]) await summary(shown, i);
      continue;
    }
    cur = r;
    if (r === 0) {
      if (col === 0) {
        // the name: rename it, or start it again from the party you walk with, or from nothing
        const act = await choose(['Rename', 'Fill with your party', 'Empty it', 'Cancel'], { x: 4, y: 30, under: (c) => view(c, -1, 0, '') });
        if (act === 0) await rename(k);
        else if (act === 1) {
          fillFromParty(s, k);
          sfx('item');
          G.onChange();
        } else if (act === 2 && p.uids.length && (await ask(`Take everybody out of ${partyName(s, k)}? They stay yours, in the pen or your party.`, {}, false))) {
          p.uids.length = 0;
          sfx('back');
          G.onChange();
        }
      } else await pickStyle(others, (c, style) => view(c, -1, 0, 'A: SHOW THESE   B: BACK', style, style ? others.filter((n) => species(n.sp).style === style) : others));
      continue;
    }
    const i = r - 1;
    if (col === 0) {
      const n = lefts[i];
      if (held?.col === 1 && held.n) {
        // a Nixie from the right goes into this seat (or the first empty one)
        if (await seatWhy(setSeat(s, k, i, held.n))) continue;
        held = null;
        sfx('item');
        G.onChange();
        continue;
      }
      if (held?.col === 0) {
        if (n && held.n && n !== held.n) setSeat(s, k, i, held.n);
        held = null;
        sfx('select');
        G.onChange();
        continue;
      }
      if (!n) {
        // an empty seat: choose who sits in it
        col = 1;
        cur = 1;
        continue;
      }
      const act = await choose(['Swap with another', 'Change places', 'Take out', 'Cancel'], { x: W - 4, right: true, y: 40, under: (c) => view(c, i, 0, '') });
      if (act === 0) {
        held = { col: 0, i, n };
        col = 1;
        cur = 1;
        sfx('select');
      } else if (act === 1) {
        held = { col: 0, i, n };
        sfx('select');
      } else if (act === 2) {
        clearSeat(s, k, i);
        sfx('back');
        G.onChange();
      }
      continue;
    }
    const n = shown[i];
    if (!n) {
      sfx('nope');
      continue;
    }
    if (held?.col === 0) {
      // the seat picked up on the left gets this one
      if (await seatWhy(setSeat(s, k, held.i, n))) continue;
      held = null;
      col = 0;
      cur = 1;
      sfx('item');
      G.onChange();
      continue;
    }
    if (p.uids.length < PARTY_MAX) {
      if (await seatWhy(setSeat(s, k, PARTY_MAX, n))) continue;
      sfx('item');
      G.onChange();
      continue;
    }
    // the party is full: pick the seat it takes
    held = { col: 1, i, n };
    col = 0;
    cur = 1;
    sfx('select');
  }
}

/**
 * The party you walk with: swap Nixies between it and the pen. The party never shrinks: a Nixie only leaves it when
 * another takes its place (or joins, if you have fewer than four). In a Soullocke the host's Play Pen gets `soul`:
 * only Nixies whose soul partners are alive can come in, nobody is let go, and the partner watches every move.
 */
async function editActive(soul?: PenSoul): Promise<void> {
  const s = G.save;
  /** why b cannot take a's seat (or an empty one): one of its family is in the party, on this side or the partner's */
  const famWhy = (b: Nixie, a?: Nixie): string => {
    const k = kin(s.party, b, a);
    if (k) return kinText(b, k);
    const sl = s.soul;
    if (!sl || !b.area) return '';
    const other = theirKin(sl, [...s.party.filter((m) => m !== a).map((m) => m.area ?? ''), b.area], b.area);
    return other ? `${sl.partner?.name ?? 'Your partner'}'s Nixie from there is of one family with theirs from ${soulAreaName(other)}. A team takes one of each family.` : '';
  };
  let col = s.pen.length ? 1 : 0;
  // row 0 of each column is its chip (the party's name, the pen's playstyle filter); the Nixies start at 1
  let cur = 1;
  let held: { col: number; i: number } | null = null;
  for (;;) {
    // a filter that matches nobody any more (the last of that style was swapped out) shows everybody again
    if (penStyle && !penShown(penStyle).length) penStyle = null;
    const shown = penShown(penStyle);
    const count = col === 0 ? 1 + Math.max(s.party.length, 1) : 1 + Math.max(1, shown.length);
    cur = Math.min(cur, count - 1);
    const under = (i: number): Nixie | undefined => (col === 0 ? s.party[i - 1] : shown[i - 1]);
    const heldNixie = (): Nixie | undefined => (held ? (held.col === 0 ? s.party : s.pen)[held.i] : undefined);
    const tag = soul ? { tag: (n: Nixie) => (soul.blocked(n) ? 'WAITING' : '') } : {};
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
        if (i === 0) return col === 0 ? [4, 17, 100, 12] : [108, 17, 128, 12];
        if (col === 0) return [4, 30 + (i - 1) * 17, 100, 15];
        const top = Math.max(0, Math.min(shown.length - 7, cur - 4));
        return [108, 30 + (i - 1 - top) * 17, 128, 15];
      },
      draw(c, i, t) {
        const onChip = i === 0;
        const help = onChip ? (col === 0 ? (held ? 'A: RENAME   B: PUT DOWN' : 'A: RENAME   ◀▶ SIDE   B: DONE') : held ? 'A: SHOW ONE PLAYSTYLE   B: PUT DOWN' : 'A: SHOW ONE PLAYSTYLE   ◀▶ SIDE   B: DONE') : held ? 'A: SWAP WITH THIS ONE   B: PUT DOWN' : '◀▶ SIDE   A: PICK UP   MENU: SUMMARY   B: DONE';
        drawPen(c, { col, i: i - 1, held, t, hint: help, style: penStyle, chip: true, name: partyName(s, s.active), ...tag });
      },
    });
    // Soullocke: the partner left their Play Pen, so this one closes
    if (r === PICK_INTERRUPTED) return;
    if (r === -10 || r === -11) {
      col = 1 - col;
      cur = 1;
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
      const i = -2 - r - 1;
      if (col === 0 && s.party[i]) await summary(s.party, i);
      else if (col === 1 && shown[i]) await summary(shown, i);
      continue;
    }
    cur = r;
    if (r === 0) {
      if (col === 0) await rename(s.active);
      else await pickStyle(s.pen, (c, style) => drawPen(c, { col: 1, i: -1, held, t: 0, hint: 'A: SHOW THESE   B: BACK', style, chip: true, name: partyName(s, s.active), ...tag }));
      continue;
    }
    // where the picked one really is: a place in the party, or in the whole pen
    const list = col === 0 ? s.party : s.pen;
    const at = col === 0 ? r - 1 : s.pen.indexOf(shown[r - 1]!);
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
          const fam = famWhy(list[at]!);
          if (fam) {
            sfx('nope');
            await say(fam);
            continue;
          }
          s.party.push(s.pen.splice(at, 1)[0]!);
          sfx('item');
          G.onChange();
          soul.swapped();
          continue;
        }
      } else if (col === 1 && s.party.length < PARTY_MAX) {
        const act = await choose(['Add to your party', 'Swap with a party member', 'Let it go', 'Cancel'], { x: W - 4, right: true, y: 40, under: penUnder(r - 1) });
        if (act === 0) {
          const fam = famWhy(list[at]!);
          if (fam) {
            sfx('nope');
            await say(fam);
            continue;
          }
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
      cur = 1;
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
    const why = soul?.blocked(b) || famWhy(b, a);
    if (why) {
      sfx('nope');
      await say(why);
      held = null;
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
    return (c) => drawPen(c, { col: 1, i, held, t: 0, hint: '', style: penStyle, chip: true, name: partyName(s, s.active) });
  }

  async function release(i: number): Promise<void> {
    const n = s.pen[i]!;
    if (species(n.sp).legendary) {
      await say(`${nameOf(n)} looks at you. It is one of the Four Good Boys. You cannot possibly.`);
      return;
    }
    const saved = s.parties.filter((p, k) => k !== s.active && p.uids.includes(n.uid)).length;
    const also = saved ? ` It is in ${saved === 1 ? 'one of your saved parties' : `${saved} of your saved parties`} too.` : '';
    if (await ask(`Let ${nameOf(n)} go back to the wild for good?${also}`, {}, false)) {
      s.pen.splice(i, 1);
      tidyParties(s);
      await say(`${nameOf(n)} waved, sort of, and wandered off. It will be fine. It has your number.`);
      G.onChange();
    }
  }
}

// ------------------------------------------------------------------ shops

/** things bought once: a mixtape never wears out, and one of each piece of breeder gear is all the Nanny uses */
const single = (id: string): boolean => ITEMS[id]!.pocket === 'tapes' || !!ITEMS[id]!.gear;
const owned = (id: string): boolean => single(id) && (have(id) > 0 || G.save.daycare.gear.includes(id));

export async function buyList(all: string[], title: string, who: string): Promise<void> {
  // nobody sells you what you already have without end (Rules.cakes)
  const ids = all.filter((id) => !endless(id));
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
      // the endless Birthday Cake is not for sale (Rules.cakes)
      return it && it.pocket !== 'key' && it.pocket !== 'tapes' && (it.sell || it.price) && !endless(id);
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
