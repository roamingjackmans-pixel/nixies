// Soullocke on screen (rules: src/game/soul.ts; the link between the two games: src/net/soul.ts).
// - The title screen's Soullocke: Host or Join, a save slot, a new game's two challenges, and the screens where the
//   two find each other (a room code, an invitation, or by themselves once they have linked before).
// - While playing: the "waiting for your partner" box that stops the game whenever the two are not both here, what
//   the partner's state does to this save (shared deaths, Nixies let go, the team) said in words, and the Play Pen
//   both stand at while the host swaps.
import { sfx } from '../engine/audio';
import { Input, gate, layers, overlays, type Layer } from '../engine/core';
import { promptText } from '../engine/dom';
import { measure } from '../engine/font';
import { H, W, box, ctxOf, ink, lit, makeCanvas, rect, text, tiny, type Ctx } from '../engine/gfx';
import { PICK_INTERRUPTED, ask, choose, clip, closeSay, fadeIn, hint, para, pickScreen, say, toast } from '../engine/ui';
import { species } from '../data/species';
import { nameOf } from '../game/calc';
import { linked, nameTaken, newSoul, reconcile, shareNames, unsettled, type Effect } from '../game/soul';
import { G, newSave, wipedOut, type Rules, type Save } from '../game/state';
import type { Nixie } from '../game/types';
import { Api, type Friend } from '../net/api';
import { leaveGame, saveSoon } from '../net/cloud';
import { waiting } from '../net/link';
import { SoulLink, closeSoul, soul, type Hello } from '../net/soul';
import { fallenOf, soulAreaName, soulPeer } from '../world/rules';
import { funeral } from './funeral';
import type { Overworld } from './overworld';
import { nameAndLook, opening, rulesScreen, slotScreen } from './title';
import { drawPen, playPen } from './town';

/** what the Soullocke screens say (font glyphs checked in tests/unit/soul.test.ts) */
export const SOUL_TEXT = {
  label: 'Soullocke',
  what: 'A Nuzlocke for two, each on your own save. Your Nixies are soul-bound, area by area: when one dies, so does its partner. And you only play together.',
  again: 'Soullocke: a Nuzlocke for two. Host one, or join one?',
  host: 'Host a Soullocke',
  join: 'Join a Soullocke',
  signIn: 'A Soullocke is played with a friend, so you both need an account. Sign in or make one now?',
  noSlot: 'Every save slot is taken, and none of them is a Soullocke on this side. Free one first: Load game, then Menu on a slot.',
  slotTitle: 'SOULLOCKE: PICK A SLOT',
  slotHint: 'A: START HERE, OR CARRY ON   B: BACK',
  rulesTitle: 'SOULLOCKE: CHALLENGES',
  // soul partners share a name: the first of the two to get a Nixie from an area chooses it
  nameIt: (kind: string, peer: string, from: string) => `Name your ${kind}. ${peer}'s Nixie from ${from} gets the same name, and nobody is renamed later. Choose like it is a tattoo.`,
  nameTaken: (name: string) => `Another pair is called ${name} already. That is how custody battles start. Pick another.`,
  namedFor: (kind: string, name: string, peer: string, from: string) => `${peer} named their Nixie from ${from} first, so your ${kind} is called ${name} too. Soul partners share a name.`,
  noRename: (name: string) => `Soul partners share a name, and it is for keeps. ${name} it is.`,
  rulesNote: 'A Soullocke is a Nuzlocke already. These are for both of you, and cannot be changed once the game starts. Talk it over first. Friendships have ended for less.',
  inviteTitle: 'SOULLOCKE: INVITE A FRIEND',
  joinTitle: 'SOULLOCKE: JOIN A FRIEND',
  code: 'ROOM CODE',
  tellNew: 'Your friend picks Soullocke on their title screen, then Join, and types this code.',
  tellBack: (peer: string): string => `${peer} picks Soullocke on their title screen, then Join, then their save. No code needed: you are friends now.`,
  findBack: (peer: string): string => `${peer} picks Soullocke on their title screen, then Host, then their save. You will find each other by yourselves.`,
  reminder: (soft: boolean): string => (soft ? 'The game only runs while you are both here. When a Nixie faints, so does its soul partner. Nobody dies. Nobody gets off lightly either.' : 'The game only runs while you are both here. When a Nixie dies, so does its soul partner. If either party falls, the run is over for you both.'),
  noFriends: 'No friends on this account yet. After this you two will be, and will not need a code again.',
  typeCode: 'Type a room code',
  bound: (peer: string): string => `Your souls are bound. Where ${peer} goes, you go. It seemed like a good idea at the time.`,
  unreachable: 'Soullocke can\'t reach the server right now. Try again in a bit.',
  offer: (h: Hello): string => `${h.name}'s Soullocke. Level cap: ${h.cap ? (h.cakes ? 'on, with endless cake' : 'on') : 'off'}. Difficulty: ${h.hard ? 'Hardcore' : h.easy ? 'Cakewalk' : 'Normy'}. Double XP: ${h.xp2 ? 'on' : 'off'}.${h.nodeath ? ' No deaths: fainting is only fainting.' : ''} Bind your soul to theirs? It can never be undone.`,
  fellAlone: (peer: string): string => `Your party fell last time, and ${peer} has not heard. Wait for them here, so the run ends for you both?`,
  waitFor: (peer: string): string => `Wait for ${peer}`,
  endAlone: 'End the run alone',
  gateQuit: 'MENU: SAVE AND QUIT',
  gateSure: 'MENU AGAIN: QUIT   B: STAY',
};

// ------------------------------------------------------------------ the title screen

export interface SoulStart {
  save: Save;
  slot: number;
}

const newId = (): string => `${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;

/**
 * Title screen > Soullocke (the player is signed in). `best` is the newest copy of each slot and `copy` picks which
 * copy of one to play. Resolves with the save to play and its slot, linked to the partner's game, or null for Back.
 */
export async function soulTitle(best: (Save | null)[], copy: (k: number) => Promise<Save>): Promise<SoulStart | null> {
  // the whole pitch once; anyone with a Soullocke save has heard it
  await say(best.some((s) => !!s?.soul) ? SOUL_TEXT.again : SOUL_TEXT.what, { hold: true });
  const side = await choose([SOUL_TEXT.host, SOUL_TEXT.join, 'Back'], { x: W - 4, right: true, y: 60, cancel: 2 });
  closeSay();
  if (side !== 0 && side !== 1) return null;
  const host = side === 0;
  // a free slot starts a new run; one of your own Soullocke saves on this side carries on
  const fits = (s: Save | null): boolean => !s || (!!s.soul && s.soul.host === host);
  if (!best.some(fits)) {
    await say(SOUL_TEXT.noSlot);
    return null;
  }
  let at = best.findIndex((s) => !!s?.soul && s.soul.host === host);
  if (at < 0) at = Math.max(0, best.findIndex((s) => !s));
  for (;;) {
    const k = await slotScreen('soul', best, at, fits);
    if (k < 0) return null;
    at = k;
    const r = best[k] ? await soulResume(await copy(k), k) : await soulNew(host, k);
    if (r) return r;
  }
}

async function soulNew(host: boolean, slot: number): Promise<SoulStart | null> {
  const who = await nameAndLook('Soullocke');
  if (!who) return null;
  // the host chooses the challenges for both; the joining player is shown them and says yes or no
  let rules: Rules = { cap: false, hard: false, nuz: true };
  if (host) {
    const r = await rulesScreen(['cap', 'diff', 'nodeath', 'xp2'], SOUL_TEXT.rulesTitle, SOUL_TEXT.rulesNote);
    if (!r) return null;
    rules = { cap: r.cap, hard: r.hard, ...(r.easy ? { easy: true } : {}), nuz: true, ...(r.xp2 ? { xp2: true } : {}), ...(r.cap && r.cakes ? { cakes: true } : {}), ...(r.nodeath ? { nodeath: true } : {}) };
  }
  const save = newSave(who.name, who.look, rules);
  save.soul = newSoul(host, host ? newId() : '');
  if (!(await linkUp(save))) return null;
  await opening();
  return { save, slot };
}

/** carry on a Soullocke save (also Continue and Load on the title screen); null if the two did not link */
export async function soulResume(save: Save, slot: number): Promise<SoulStart | null> {
  const s = save.soul;
  if (!s) return { save, slot };
  // both know the run is over: it ends as soon as the save is opened, with nobody to wait for
  if (s.over === 2) return { save, slot };
  if (s.over === 1) {
    const peer = s.partner?.name ?? 'your partner';
    await say(SOUL_TEXT.fellAlone(peer), { hold: true });
    const k = await choose([SOUL_TEXT.waitFor(peer), SOUL_TEXT.endAlone, 'Back'], { x: W - 4, right: true, y: 60, cancel: 2 });
    closeSay();
    if (k === 1) {
      s.over = 2;
      return { save, slot };
    }
    if (k !== 0) return null;
  }
  return (await linkUp(save)) ? { save, slot } : null;
}

/** open the link for this save and wait on the invite or join screen until the two are together */
async function linkUp(save: Save): Promise<boolean> {
  const s = save.soul!;
  closeSoul();
  const fresh = !s.partner;
  const link = new SoulLink(s.host, { id: s.id || null, fresh, name: save.name, cap: save.rules.cap, hard: save.rules.hard, easy: !!save.rules.easy, xp2: !!save.rules.xp2, cakes: !!save.rules.cakes, nodeath: !!save.rules.nodeath }, s.partner?.id ?? null);
  soul.link = link;
  const reached = await waiting('Connecting', link.connect());
  if (!reached) {
    closeSoul();
    await say(link.error || SOUL_TEXT.unreachable);
    return false;
  }
  if (!(s.host ? await hostScreen(link, save) : await joinScreen(link, save)) || !link.peer) {
    closeSoul();
    return false;
  }
  s.partner = { id: link.peer.id, name: link.peer.name };
  if (!s.host) {
    // the host's run, by the host's challenges
    s.id = link.me.id ?? s.id;
    save.rules.cap = link.me.cap;
    save.rules.hard = link.me.hard;
    if (link.me.easy && !link.me.hard) save.rules.easy = true;
    else delete save.rules.easy;
    if (link.me.xp2) save.rules.xp2 = true;
    else delete save.rules.xp2;
    if (link.me.cap && link.me.cakes) save.rules.cakes = true;
    else delete save.rules.cakes;
    if (link.me.nodeath) save.rules.nodeath = true;
    else delete save.rules.nodeath;
  }
  sfx('caught');
  if (fresh) await say(SOUL_TEXT.bound(link.peer.name), { style: 'dark' });
  return true;
}

function page(c: Ctx, title: string): void {
  rect(c, 0, 0, W, H, '#4a3868');
  for (let y = 0; y < H; y += 8) rect(c, 0, y, W, 1, '#3e2e5a');
  rect(c, 0, 0, W, 14, '#241c40');
  lit(c, title, 6, 3);
}

const dots = (t: number): string => '.'.repeat(1 + (Math.floor(t / 350) % 3));

let codeArt: { code: string; cv: HTMLCanvasElement } | null = null;
/** the room code, twice the size of everything else */
function bigCode(c: Ctx, code: string, x: number, y: number): void {
  if (codeArt?.code !== code) {
    const cv = makeCanvas(measure(code) + 2, 12);
    ink(ctxOf(cv), code, 1, 1, { color: '#c03030' });
    codeArt = { code, cv };
  }
  c.drawImage(codeArt.cv, x, y, codeArt.cv.width * 2, codeArt.cv.height * 2);
}

const later = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** the host's screen: the room code, friends to invite, and who has arrived; true once the two are linked */
async function hostScreen(link: SoulLink, save: Save): Promise<boolean> {
  const partner = save.soul!.partner;
  let friends: Friend[] = [];
  const asked = new Set<string>();
  let note = '';
  const load = async (): Promise<void> => {
    try {
      friends = (await Api.friends()).friends.slice().sort((a, b) => Number(!!b.online) - Number(!!a.online)).slice(0, 4);
    } catch {
      /* the list stays as it was */
    }
  };
  // the list is asked for now and looked at when it comes: the screen does not wait for it
  let listed = false;
  const first = partner ? null : load().then(() => void (listed = true));
  // ...and read again when the server says a friend came or went, or after a while: one reading at a time
  let again: Promise<void> | null = null;
  const refresh = (): Promise<void> => (again ??= Promise.race([later(6000), link.friendsNews()]).then(load).then(() => void (again = null)));
  let cur = 0;
  for (;;) {
    if (link.up) return true;
    const rows = partner ? [] : friends;
    cur = Math.min(cur, Math.max(0, rows.length - 1));
    const r = await pickScreen({
      count: Math.max(1, rows.length),
      start: cur,
      onMove: (i) => (cur = i),
      // anything new about the link redraws; a new run's friends list is read again now and then
      interrupt: partner ? link.next() : Promise.race([link.next(), listed ? refresh() : first]),
      rect: (i) => [10, 88 + i * 11, 220, 11],
      draw(c, i, t) {
        page(c, partner ? clip(`SOULLOCKE: WAITING FOR ${partner.name.toUpperCase()}`, 228) : SOUL_TEXT.inviteTitle);
        box(c, 6, 18, 228, 50, 'plain');
        tiny(c, SOUL_TEXT.code, 14, 24, '#606878');
        bigCode(c, link.code || '....', 13, 32);
        para(c, partner ? SOUL_TEXT.tellBack(partner.name) : SOUL_TEXT.tellNew, 84, 25, 142, { small: true });
        box(c, 6, 72, 228, 62, 'warm');
        if (partner) para(c, SOUL_TEXT.reminder(!!save.rules.nodeath), 14, 80, 212, { small: true });
        else if (!rows.length) {
          para(c, SOUL_TEXT.noFriends, 14, 80, 212, { small: true });
          para(c, SOUL_TEXT.reminder(!!save.rules.nodeath), 14, 102, 212, { small: true });
        }
        else {
          tiny(c, 'OR INVITE A FRIEND', 14, 78, '#a08060');
          rows.forEach((f, k) => {
            const y = 88 + k * 11;
            if (k === i) text(c, '▶', 13, y + 1, { color: '#e04848' });
            ink(c, clip(f.name, 120), 23, y);
            tiny(c, asked.has(f.id) ? 'INVITED' : f.online ? 'ONLINE' : 'OFFLINE', 226, y + 2, asked.has(f.id) ? '#2c8a40' : f.online ? '#3868b0' : '#a0a0a8', 'right');
          });
        }
        const here = link.peer && link.inRoom && !link.up && !link.error;
        const status = link.error || note || (here ? `${link.peer!.name} is here. Binding souls${dots(t)}` : !link.online ? `Connecting${dots(t)}` : `Waiting for ${partner?.name ?? 'a friend'}${dots(t)}`);
        tiny(c, clip(status.toUpperCase(), 236), W / 2, 139, link.error ? '#f8a0a0' : '#e8e0f8', 'center');
        hint(c, !partner && rows.length ? 'A: INVITE   B: BACK' : 'B: BACK');
      },
    });
    if (r === PICK_INTERRUPTED) continue;
    if (r < 0) return false;
    const f = rows[r];
    if (!f) continue;
    if (!f.online) {
      sfx('nope');
      note = `${f.name} is offline: read them the code`;
      continue;
    }
    const err = await link.inviteFriend(f.id);
    note = err ?? `Invited ${f.name}`;
    if (!err) asked.add(f.id);
  }
}

/** the joining player's screen: a code to type or a friend's room to walk into (a new run), or the search for the
 * partner's room (a run that has been linked before); true once the two are linked */
async function joinScreen(link: SoulLink, save: Save): Promise<boolean> {
  const partner = save.soul!.partner;
  let hosting: Friend[] = [];
  const load = async (): Promise<void> => {
    try {
      hosting = (await Api.friends()).friends.filter((f) => f.online && f.lobby && f.game === 'nx').slice(0, 3);
    } catch {
      /* the list stays as it was */
    }
  };
  let listed = false;
  const first = partner ? null : load().then(() => void (listed = true));
  let again: Promise<void> | null = null;
  const refresh = (): Promise<void> => (again ??= Promise.race([later(5000), link.friendsNews()]).then(load).then(() => void (again = null)));
  let cur = 0;
  const typeCode = async (): Promise<void> => {
    const code = await promptText('Join a Soullocke', 'Type the 4-digit code your friend sees.', '', 6);
    if (code) await waiting('Joining', link.joinCode(code), false);
  };
  for (;;) {
    if (link.up) return true;
    // a new run: the host's challenges are shown, and it is yes or no
    if (link.asking) {
      const yes = await ask(SOUL_TEXT.offer(link.asking), {}, false);
      link.answer(yes);
      if (!yes) link.leaveRoom();
      continue;
    }
    if (!partner && link.inRoom && link.error) {
      // the host's run is not one this save can join: out of the room, so another code can be tried
      const why = link.error;
      link.leaveRoom();
      link.error = '';
      await say(why);
      continue;
    }
    if (link.invite && !link.inRoom) {
      const inv = link.invite;
      link.invite = null;
      if (await ask(`${inv.from} invites you to a Soullocke. Join them?`)) await waiting('Joining', link.joinCode(inv.code), false);
      continue;
    }
    const rows = partner || link.inRoom ? [] : [SOUL_TEXT.typeCode, ...hosting.map((f) => `Join ${f.name}`)];
    cur = Math.min(cur, Math.max(0, rows.length - 1));
    const r = await pickScreen({
      count: Math.max(1, rows.length),
      start: cur,
      extra: !!partner,
      onMove: (i) => (cur = i),
      interrupt: partner ? link.next() : Promise.race([link.next(), listed ? refresh() : first]),
      rect: (i) => [10, 30 + i * 13, 220, 13],
      draw(c, i, t) {
        page(c, partner ? clip(`SOULLOCKE: LOOKING FOR ${partner.name.toUpperCase()}`, 228) : SOUL_TEXT.joinTitle);
        box(c, 6, 18, 228, 60, 'plain');
        if (partner) para(c, SOUL_TEXT.findBack(partner.name), 14, 26, 212, { small: true });
        else if (link.inRoom) para(c, `You are in ${link.peer?.name ?? 'the host'}'s room. Waiting for them to show you their Soullocke.`, 14, 26, 212, { small: true });
        else
          rows.forEach((label, k) => {
            const y = 30 + k * 13;
            if (k === i) text(c, '▶', 13, y + 1, { color: '#e04848' });
            ink(c, clip(label, 190), 23, y);
          });
        box(c, 6, 82, 228, 52, 'warm');
        para(c, SOUL_TEXT.reminder(!!save.rules.nodeath), 14, 90, 212, { small: true });
        const name = partner?.name ?? link.peer?.name ?? 'the host';
        const status = link.error || (!link.online ? `Connecting${dots(t)}` : link.inRoom ? `Found ${name}. Binding souls${dots(t)}` : partner ? `Looking for ${name}'s room${dots(t)}` : 'Ask your friend for their room code');
        tiny(c, clip(status.toUpperCase(), 236), W / 2, 139, link.error ? '#f8a0a0' : '#e8e0f8', 'center');
        hint(c, partner ? 'MENU: TYPE A ROOM CODE   B: BACK' : link.inRoom ? 'B: LEAVE THE ROOM' : 'A: CHOOSE   B: BACK');
      },
    });
    if (r === PICK_INTERRUPTED) continue;
    if (r <= -2) {
      await typeCode();
      continue;
    }
    if (r < 0) {
      if (partner || !link.inRoom) return false;
      link.leaveRoom();
      continue;
    }
    if (partner || link.inRoom) continue;
    if (r === 0) await typeCode();
    else if (hosting[r - 1]) await waiting('Joining', link.joinFriend(hosting[r - 1]!.id), false);
  }
}

// ------------------------------------------------------------------ while playing: both here, or nobody plays

let watcher: Layer | null = null;

/**
 * A Soullocke save is being played (main.ts): the link starts exchanging states, and from now on the game stops
 * under a "waiting for your partner" box whenever the two are not both in the room. `quit` is the pause menu's Quit.
 */
export function startSoul(ow: Overworld, quit: () => Promise<void>): void {
  const link = soul.link;
  if (!link || !G.save.soul) return;
  // (a save from before pairs shared names: the names its Nixies have are their pairs' from here on)
  shareNames(G.save);
  link.play();
  let downFor = 0;
  let t = 0;
  let sure = false;
  let leaving = false;
  const leave = async (): Promise<void> => {
    leaving = true;
    // from a quiet moment this is the pause menu's Quit; from the middle of anything else, the save is written (as it
    // is whenever the page closes: src/main.ts) and the page starts again at the title
    if (layers[layers.length - 1] === ow && !ow.busy) {
      ow.busy = true;
      await quit();
    } else {
      await leaveGame();
      location.reload();
    }
  };
  const waitBox: Layer = {
    update(dt) {
      t += dt;
      if (leaving) return;
      if (Input.hit('menu') || Input.tapIn(40, 96, 160, 14)) {
        Input.eat();
        if (!sure) {
          sure = true;
          sfx('select');
        } else {
          sfx('save');
          void leave();
        }
      } else if (sure && Input.hit('b')) {
        Input.eat();
        sure = false;
        sfx('back');
      }
    },
    draw(c) {
      c.globalAlpha = 0.55;
      rect(c, 0, 0, W, H, '#100c20');
      c.globalAlpha = 1;
      box(c, 20, 44, W - 40, 70, 'dark');
      const peer = soulPeer();
      lit(c, clip(`Waiting for ${peer}${dots(t)}`, W - 56), W / 2, 53, { align: 'center' });
      const how = !link.online ? 'RECONNECTING TO THE SERVER' : link.host ? `YOUR ROOM IS OPEN   CODE ${link.code || '....'}` : link.inRoom ? `IN THEIR ROOM, WAITING FOR THEM` : `LOOKING FOR THEIR ROOM`;
      tiny(c, how, W / 2, 70, '#a098c0', 'center');
      tiny(c, 'THE GAME GOES ON WHEN YOU ARE BOTH HERE', W / 2, 80, '#a098c0', 'center');
      tiny(c, leaving ? 'SAVING' : sure ? SOUL_TEXT.gateSure : SOUL_TEXT.gateQuit, W / 2, 101, sure ? '#f8d040' : '#e8e0f8', 'center');
    },
  };
  watcher = {
    update(dt) {
      if (soul.link !== link || !link.live) return;
      // the run is over and both know: nobody is waited for (the partner's game closes as theirs ends)
      if (G.save.soul?.over === 2) {
        if (gate.layer === waitBox && !leaving) gate.layer = null;
        return;
      }
      if (link.up) {
        downFor = 0;
        if (gate.layer === waitBox && !leaving) {
          gate.layer = null;
          toast(`${soulPeer()} is back.`);
        }
        return;
      }
      downFor += dt;
      // a blip is not worth a box, and a battle already under way is played to its end first
      if (downFor > 700 && !link.battle && !gate.layer) {
        sure = false;
        t = 0;
        gate.layer = waitBox;
      }
    },
    draw() {},
  };
  overlays.push(watcher);
}

/** the game is left (main.ts): no more box, and the link is closed */
export function stopSoul(): void {
  if (watcher) {
    const i = overlays.indexOf(watcher);
    if (i >= 0) overlays.splice(i, 1);
    watcher = null;
  }
  gate.layer = null;
  closeSoul();
}

/**
 * A Nixie that has just been befriended or given, before it is put in the save: soul partners share one name, so
 * the first of the two players to get a Nixie from an area must name it, and the other's gets that name unasked.
 * Nobody is renamed later (the pause menu says so).
 */
export async function soulName(n: Nixie): Promise<void> {
  const s = G.save.soul;
  const area = n.area;
  if (!s || !area) return;
  const peer = soulPeer();
  const kind = species(n.sp).name;
  const from = soulAreaName(area);
  if (!s.called[area]) {
    for (;;) {
      const typed = await promptText('Name the pair', SOUL_TEXT.nameIt(kind, peer, from), '', 12, false);
      // (the partner named theirs while this was being typed: they were first)
      if (s.called[area]) break;
      if (!typed) continue;
      if (nameTaken(s, area, typed)) {
        await say(SOUL_TEXT.nameTaken(typed));
        continue;
      }
      s.called[area] = n.nick = typed;
      soulTouch();
      return;
    }
  }
  n.nick = s.called[area]!;
  await say(SOUL_TEXT.namedFor(kind, n.nick, peer, from));
}

/** something about this save changed that the partner should hear, or that may want settling */
export function soulTouch(): void {
  const link = soul.link;
  if (!link) return;
  link.dirty = true;
  link.sync();
}

/**
 * Called by the overworld whenever nothing else is going on (Hooks.idle): applies what the partner said since last
 * time. True when it started something (then the overworld does nothing else this frame).
 */
export function soulIdle(ow: Overworld): boolean {
  const s = G.save.soul;
  if (!s) return false;
  // either party fell: the run ends here too
  if (s.over === 2 && !G.save.over) {
    void ow.run(() => ow.endRun(!wipedOut()));
    return true;
  }
  const link = soul.link;
  if (!link?.dirty) return false;
  link.dirty = false;
  if (!unsettled(G.save)) {
    link.sync();
    return false;
  }
  void ow.run(() => settle(ow));
  return true;
}

/** what one change to this save was, in words */
async function tell(e: Effect): Promise<void> {
  const peer = soulPeer();
  const name = nameOf(e.n);
  const area = soulAreaName(e.n.area ?? '');
  if (e.t === 'died') {
    sfx('faint');
    if (e.fallen) await say(`${name} was waiting in the Play Pen when its soul partner fell. It has been laid to rest.`);
    else await say(`${name} drops where it stands. Its soul partner, ${peer}'s ${G.save.soul?.names[e.n.area ?? ''] ?? 'Nixie'}, has fallen, and ${name} went with it. Its moves stay in your deck until another takes its place at a Play Pen.`);
  } else if (e.t === 'fainted') {
    sfx('faint');
    await say(`${name} keels over where it stands. Its soul partner, ${peer}'s ${name}, was knocked out, and ${name} is not about to let it nap alone.`);
  } else if (e.t === 'gone') {
    sfx('back');
    await say(`${peer} lost their one chance in ${area}, so the area is lost for you both. ${name} has to be let go. It waves, sort of. It does not understand either.`);
  } else if (e.t === 'joined') {
    sfx('item');
    await say(`${name} and its soul partner are both here now. ${name} joins your party!`);
  } else {
    sfx('item');
    await say(e.fallen ? `${peer} laid ${nameOf(e.out)}'s soul partner to rest, so ${nameOf(e.out)} is laid to rest too. ${name} takes its place.` : `${peer} changed the team: ${name} comes in for ${nameOf(e.out)}.`);
  }
}

/** bring this save in line with the partner's and say what happened; a whole party gone is the end of the run */
export async function settle(ow: Overworld): Promise<void> {
  const fx = reconcile(G.save, fallenOf);
  if (!fx.length) return;
  // told and saved first: the partner hears at once, and closing the page now loses nothing
  soul.link?.sync();
  saveSoon(true);
  for (const e of fx) await tell(e);
  // a party emptied by shared deaths is the partner's party falling: the run is over for both (with No deaths,
  // a party knocked out by shared faints wakes at its last Care Club, as after any lost battle)
  if (wipedOut()) await (G.save.rules?.nodeath ? ow.blackout() : ow.endRun(true));
}

/**
 * Your whole party fell: the partner is told, and the ending waits until they know (behind the "waiting" box if they
 * are not here). Nothing to wait for when both know already.
 */
export async function soulEnding(): Promise<void> {
  const s = G.save.soul;
  const link = soul.link;
  if (!s || s.over === 2) return;
  s.over = 1;
  saveSoon(true);
  if (!link) return;
  link.sync();
  await waiting(`Telling ${soulPeer()}`, link.until(() => G.save.soul?.over === 2), false);
}

// ------------------------------------------------------------------ the Play Pen, together

/**
 * The Play Pen in a Soullocke. Both players go to one (any Care Club's). The host swaps, and only Nixies whose soul
 * partners are alive can come in; the joined player watches their own Nixies make the same moves.
 */
export async function soulPen(ow: Overworld | null): Promise<void> {
  const link = soul.link;
  const s = G.save.soul;
  if (!link?.up || !s) return;
  const peer = soulPeer();
  // whatever the partner said last is applied before anything is moved
  if (ow && unsettled(G.save)) await settle(ow);
  if (G.save.over || wipedOut()) return;
  link.myPen = true;
  link.sync();
  try {
    if (!link.theirPen) {
      await say(`In a Soullocke you both stand at a Play Pen, and ${link.host ? 'you choose' : `${peer} chooses`} who is swapped. Any Care Club's will do.`, { who: 'Pen Pal' });
      const here = await waiting(`Waiting for ${peer} to visit a Play Pen`, link.until(() => link.theirPen).then(() => true));
      if (!here || !link.theirPen) return;
    }
    if (link.host) {
      await playPen({
        blocked: (n) => (n.dead || linked(s, n.area) ? '' : `${nameOf(n)} waits here until ${peer} has befriended a Nixie in ${soulAreaName(n.area ?? '')}.`),
        cursor: (under, held, col) => link.point(under?.area ?? '', held?.area ?? '', col),
        swapped: () => {
          link.sync();
          saveSoon(true);
        },
        closed: link.until(() => !link.up || !link.theirPen),
      });
      if (link.up && !link.theirPen) await say(`${peer} has left the Play Pen.`, { who: 'Pen Pal' });
    } else await watchPen(link);
  } finally {
    link.myPen = false;
    link.sync();
  }
}

/** the joined player's Play Pen: their own Nixies, the host's cursor, and every swap as it lands */
async function watchPen(link: SoulLink): Promise<void> {
  const peer = soulPeer();
  const s = G.save;
  for (;;) {
    // what the host just did, done here: the same areas swap, and a dead Nixie that leaves has its funeral
    const fx = reconcile(s, fallenOf);
    if (fx.length) {
      link.sync();
      saveSoon(true);
      sfx('item');
      for (const e of fx) {
        if (e.t === 'swapped' && e.fallen) {
          await funeral(e.fallen, s.look);
          void fadeIn(400);
        } else if (e.t !== 'swapped' && e.t !== 'joined') await tell(e);
      }
    }
    if (!link.up || !link.theirPen) return void (await say(`${peer} has left the Play Pen.`, { who: 'Pen Pal' }));
    const at = (key: string): { col: number; i: number } | null => {
      if (!key) return null;
      const p = s.party.findIndex((n) => n.area === key);
      if (p >= 0) return { col: 0, i: p };
      const q = s.pen.findIndex((n) => n.area === key);
      return q >= 0 ? { col: 1, i: q } : null;
    };
    const r = await pickScreen({
      count: 1,
      interrupt: link.next(),
      draw(c, _i, t) {
        const cur = at(link.cursor.key) ?? { col: link.cursor.col, i: 0 };
        drawPen(c, { col: cur.col, i: cur.i, held: at(link.cursor.held), t, hint: `${peer.toUpperCase()} IS CHOOSING   B: LEAVE`, title: 'THE PLAY PEN, TOGETHER', tag: (n: Nixie) => (n.dead || linked(s.soul!, n.area) ? '' : 'WAITING') });
      },
    });
    if (r === PICK_INTERRUPTED) continue;
    if (r === -1) return;
  }
}

void H;
