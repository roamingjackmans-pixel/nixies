// The Friend Desk at every Care Club: open a room (a 4-digit code) or join a friend's, then trade Nixies or battle.
// It uses the shared account server's room relay: the host's browser runs the battle and sends each turn across.
import type { Socket } from 'socket.io-client';
import { MOVES } from '../data/moves';
import { SPECIES, species } from '../data/species';
import { STYLES } from '../data/styles';
import { TEMPERAMENTS } from '../data/items';
import { sfx } from '../engine/audio';
import { Input, pop, push, type Layer } from '../engine/core';
import { promptText } from '../engine/dom';
import { H, W, box, ink, tiny } from '../engine/gfx';
import { ask, choose, closeSay, say } from '../engine/ui';
import { createBattle, legal, replace, resolveTurn, type Action, type BattleState, type BattlerInit, type Ev } from '../game/battle';
import { evolvesInto, maxHp, nameOf, newUid, sexFor, toBattler } from '../game/calc';
import { Rng } from '../game/rng';
import type { Session } from '../game/session';
import { G, fillParty, kin, registerCaught, stat } from '../game/state';
import type { Nixie } from '../game/types';
import { battleScene } from '../scenes/battle';
import { evolutionScene } from '../scenes/progress';
import { accountPanel } from '../scenes/title';
import { Api, getToken, serverBase, type FriendsView } from './api';
import { cloud, saveSoon } from './cloud';

const WHO = 'Friend Desk';

type Msg =
  | { t: 'hello'; name: string }
  | { t: 'mode'; mode: 'trade' | 'battle' | 'idle'; flat?: boolean }
  | { t: 'offer'; n: Nixie }
  | { t: 'ok'; yes: boolean }
  | { t: 'team'; team: BattlerInit[]; name: string }
  | { t: 'start'; state: BattleState; ev: Ev[] }
  | { t: 'act'; a: Action }
  | { t: 'rep'; to: number }
  | { t: 'turn'; ev: Ev[]; state: BattleState }
  | { t: 'bye' };

/** one end of a two-person room */
class Link {
  queue: Msg[] = [];
  waiters: { types: string[]; res: (m: Msg | null) => void }[] = [];
  gone = false;
  goneFns: (() => void)[] = [];
  peer = 'your friend';
  code = '';
  constructor(public socket: Socket, public host: boolean) {
    const take = (m: Msg): void => {
      if (!m || typeof m !== 'object' || typeof (m as { t?: unknown }).t !== 'string') return;
      if (m.t === 'bye') return this.drop();
      if (m.t === 'hello') this.peer = String(m.name).slice(0, 16) || this.peer;
      const i = this.waiters.findIndex((w) => w.types.includes(m.t));
      if (i >= 0) this.waiters.splice(i, 1)[0]!.res(m);
      else this.queue.push(m);
    };
    if (host) socket.on('guest:msg', (p: { msg: Msg }) => take(p.msg));
    else socket.on('host:msg', (m: Msg) => take(m));
    socket.on('room:closed', () => this.drop());
    socket.on('guest:left', () => this.drop());
    socket.on('disconnect', () => this.drop());
  }
  drop(): void {
    if (this.gone) return;
    this.gone = true;
    for (const w of this.waiters.splice(0)) w.res(null);
    for (const f of this.goneFns.splice(0)) f();
  }
  send(m: Msg): void {
    if (!this.gone) this.socket.emit(this.host ? 'host:msg' : 'guest:msg', m);
  }
  /** the next message of one of these kinds, or null if the other player left */
  next<T extends Msg['t']>(...types: T[]): Promise<Extract<Msg, { t: T }> | null> {
    const i = this.queue.findIndex((m) => (types as string[]).includes(m.t));
    if (i >= 0) return Promise.resolve(this.queue.splice(i, 1)[0] as Extract<Msg, { t: T }>);
    if (this.gone) return Promise.resolve(null);
    return new Promise((res) => this.waiters.push({ types, res: res as (m: Msg | null) => void }));
  }
  close(): void {
    this.send({ t: 'bye' });
    this.socket.emit('room:leave');
    this.gone = true;
  }
}

/** a "please wait" box; B cancels. Resolves with the promise's value, or null when cancelled */
export function waiting<T>(label: string, p: Promise<T>, canCancel = true): Promise<T | null> {
  return new Promise((res) => {
    let t = 0;
    let done = false;
    const finish = (v: T | null): void => {
      if (done) return;
      done = true;
      pop(l);
      res(v);
    };
    const l: Layer = {
      update(dt, top) {
        t += dt;
        if (top && canCancel && Input.hit('b')) {
          Input.eat();
          finish(null);
        }
      },
      draw(c) {
        box(c, 20, 56, W - 40, 48, 'plain');
        ink(c, label, W / 2, 66, { align: 'center' });
        ink(c, '.'.repeat(1 + (Math.floor(t / 350) % 3)), W / 2, 78, { align: 'center' });
        if (canCancel) tiny(c, 'B: CANCEL', W / 2, 92, '#606878', 'center');
      },
    };
    push(l);
    void p.then((v) => finish(v), () => finish(null));
  });
}

async function connect(): Promise<Socket | null> {
  const base = await serverBase();
  const { io } = await import('socket.io-client');
  const socket = io(base || location.origin, { path: '/games/shoallhell/socket.io', auth: { token: getToken(), game: 'nx' }, transports: ['websocket', 'polling'], reconnection: false });
  const ok = await waiting('Connecting', new Promise<boolean>((res) => {
    socket.on('connect', () => res(true));
    socket.on('connect_error', () => res(false));
  }));
  if (!ok) {
    socket.close();
    return null;
  }
  return socket;
}

const emit = <T>(socket: Socket, ev: string, data: unknown): Promise<T> => new Promise((res) => socket.emit(ev, data, (r: T) => res(r)));

/** make sure a Nixie that arrived over the network is one this game could have made */
export function cleanNixie(raw: unknown): Nixie | null {
  const r = raw as Partial<Nixie> | null;
  if (!r || typeof r !== 'object') return null;
  const sp = Number(r.sp);
  if (!Number.isInteger(sp) || sp < 1 || sp > SPECIES.length) return null;
  const s = species(sp);
  const clampArr = (a: unknown, hi: number): number[] => [0, 1, 2, 3, 4, 5].map((i) => Math.max(0, Math.min(hi, Math.floor(Number((a as number[] | undefined)?.[i]) || 0))));
  const lv = Math.max(1, Math.min(100, Math.floor(Number(r.lv) || 1)));
  let moves = Array.isArray(r.moves) ? [...new Set(r.moves.filter((m): m is string => typeof m === 'string' && !!MOVES[m] && (MOVES[m]!.style === 'any' || MOVES[m]!.style === s.style)))] : [];
  for (const m of s.start) if (moves.length < 5 && !moves.includes(m)) moves.push(m);
  moves = moves.slice(0, 5);
  const ev = clampArr(r.ev, 252);
  let total = ev.reduce((a, b) => a + b, 0);
  for (let i = 5; i >= 0 && total > 510; i--) {
    const cut = Math.min(ev[i]!, total - 510);
    ev[i] = ev[i]! - cut;
    total -= cut;
  }
  const n: Nixie = {
    uid: newUid(new Rng(Date.now() | 0)),
    sp, lv, xp: Math.max(lv * lv * lv, Math.min((lv + 1) ** 3 - 1, Math.floor(Number(r.xp) || 0))),
    iv: clampArr(r.iv, 31), ev, temp: Math.max(0, Math.min(TEMPERAMENTS.length - 1, Math.floor(Number(r.temp) || 0))),
    moves, hp: 1, bond: 70, ot: String(r.ot ?? '').replace(/[^\x20-\x7e]/g, '').slice(0, 12), otId: String(r.otId ?? '').slice(0, 8),
    metMap: String(r.metMap ?? '').replace(/[^\x20-\x7e]/g, '').slice(0, 24), metLv: Math.max(1, Math.min(100, Math.floor(Number(r.metLv) || 1))),
  };
  if (lv <= 1) n.xp = 0;
  const nick = typeof r.nick === 'string' ? r.nick.replace(/[^\x20-\x7e]/g, '').trim().slice(0, 12) : '';
  if (nick) n.nick = nick;
  if (r.glitter) n.glitter = true;
  // its sex comes with it (one sent by an older version of the game gets one now); the Four Good Boys have none
  const sex = r.sex === 'f' || r.sex === 'm' ? r.sex : sexFor(s, n.uid);
  if (sex && s.female !== null) n.sex = sex;
  n.hp = maxHp(n);
  return n;
}

// ------------------------------------------------------------------ trading

async function pickOffer(): Promise<{ n: Nixie; where: 'party' | 'pen'; i: number } | null> {
  const s = G.save;
  const all = [...s.party.map((n, i) => ({ n, where: 'party' as const, i })), ...s.pen.map((n, i) => ({ n, where: 'pen' as const, i }))].filter((a) => !a.n.dead); // Nuzlocke: the dead are not traded
  const k = await choose(all.map((a) => ({ label: nameOf(a.n), right: `Lv${a.n.lv} ${a.where === 'party' ? 'party' : 'pen'}` })), { title: 'Offer which Nixie?', x: 20, y: 6, w: 200, rows: 9 });
  return k < 0 ? null : all[k]!;
}

function describeNixie(n: Nixie): string {
  const sp = species(n.sp);
  return `${nameOf(n)}${n.nick ? ` (${sp.name})` : ''}, level ${n.lv}, ${STYLES[sp.style].name}, ${TEMPERAMENTS[n.temp]?.name ?? ''}${n.glitter ? ', GLITTER' : ''}`;
}

async function trade(link: Link): Promise<void> {
  // Soullocke: every Nixie is soul-bound to one in the partner's save, so none can change hands
  if (G.save.soul) {
    link.send({ t: 'ok', yes: false });
    link.send({ t: 'mode', mode: 'idle' });
    return void (await say('Your Nixies are soul-bound: in a Soullocke nobody is traded. Battles are fine.', { who: WHO }));
  }
  const mine = await pickOffer();
  if (!mine) {
    link.send({ t: 'ok', yes: false });
    link.send({ t: 'mode', mode: 'idle' });
    return void (await say('Trade called off.', { who: WHO }));
  }
  link.send({ t: 'offer', n: mine.n });
  const got = await waiting(`Waiting for ${link.peer} to pick`, link.next('offer', 'ok'), false);
  if (!got || got.t !== 'offer') return void (await say(`${link.peer} called it off.`, { who: WHO }));
  const theirs = cleanNixie(got.n);
  if (!theirs) return void (await say('Something was wrong with that Nixie. Trade called off.', { who: WHO }));
  await say(`${link.peer} offers: ${describeNixie(theirs)}.`, { who: WHO });
  const yes = await ask(`Trade your ${nameOf(mine.n)} for it?`, { who: WHO });
  link.send({ t: 'ok', yes });
  const ans = await waiting(`Waiting for ${link.peer} to decide`, link.next('ok'), false);
  if (!yes || !ans || !ans.yes) return void (await say('No trade this time.', { who: WHO }));
  // swap: the new friend takes the old one's exact place, so a party never shrinks
  const list = mine.where === 'party' ? G.save.party : G.save.pen;
  list[mine.i] = theirs;
  // one of each family: a newcomer of a family the party has already goes to the pen, and the seat is filled from
  // there with another family (the strongest), if there is one
  const kinOf = mine.where === 'party' ? kin(G.save.party, theirs) : undefined;
  let moved = '';
  if (kinOf) {
    G.save.party.splice(G.save.party.indexOf(theirs), 1);
    G.save.pen.push(theirs);
    const sub = fillParty(G.save)[0];
    moved = ` ${nameOf(kinOf)} is of its family, so it went to the Play Pen${sub ? ` and ${nameOf(sub)} took its seat` : ''}.`;
  }
  const isNew = registerCaught(theirs.sp);
  stat('trades');
  saveSoon(true);
  sfx('caught');
  await say(`${nameOf(mine.n)} waves goodbye and goes home with ${link.peer}. ${nameOf(theirs)} sniffs your shoes.${moved}${isNew ? ' Its page was added to the Nixipedia.' : ''}`, { who: WHO });
  const to = evolvesInto(theirs, { traded: true });
  if (to && species(theirs.sp).evo?.how === 'trade') {
    await evolutionScene(theirs, to);
    saveSoon(true);
  }
}

// ------------------------------------------------------------------ battling

function battleTeam(flat: boolean): BattlerInit[] {
  return G.save.party.filter((n) => !n.dead).map((n) => {
    const copy: Nixie = { ...n, iv: [...n.iv], ev: [...n.ev], moves: [...n.moves] };
    if (flat) copy.lv = 50;
    copy.hp = maxHp(copy);
    return toBattler(copy);
  });
}

function hostSession(link: Link, state: BattleState, opening: Ev[]): Session {
  return {
    me: 0, state, opening, intent: () => null,
    async submit(a) {
      if (!legal(state, 0, a)) return [];
      state.sides[0].choice = a;
      const m = await link.next('act');
      const theirs: Action = m && legal(state, 1, m.a) ? m.a : m ? { t: 'pass' } : { t: 'run' };
      state.sides[1].choice = theirs;
      const ev = resolveTurn(state);
      link.send({ t: 'turn', ev, state });
      return ev;
    },
    async replace(to) {
      const ev: Ev[] = [];
      if (to !== null && state.sides[0].mustSwap) ev.push(...replace(state, 0, to));
      if (state.sides[1].mustSwap) {
        const m = await link.next('rep');
        const pick = m && state.sides[1].team[m.to] && state.sides[1].team[m.to]!.hp > 0 ? m.to : state.sides[1].team.findIndex((b) => b.hp > 0);
        ev.push(...replace(state, 1, pick));
      }
      link.send({ t: 'turn', ev, state });
      return ev;
    },
    onGone: (fn) => link.goneFns.push(fn),
  };
}

function guestSession(link: Link, state: BattleState, opening: Ev[]): Session {
  const take = async (): Promise<Ev[]> => {
    const m = await link.next('turn');
    if (!m) return [];
    Object.assign(state, m.state);
    return m.ev;
  };
  return {
    me: 1, state, opening, intent: () => null,
    submit(a) {
      if (!legal(state, 1, a)) return Promise.resolve([]);
      link.send({ t: 'act', a });
      return take();
    },
    replace(to) {
      if (to !== null) link.send({ t: 'rep', to });
      return take();
    },
    onGone: (fn) => link.goneFns.push(fn),
  };
}

async function battle(link: Link, flat: boolean): Promise<void> {
  link.send({ t: 'team', team: battleTeam(flat), name: G.save.name });
  const them = await waiting(`Waiting for ${link.peer}'s team`, link.next('team'), false);
  if (!them) return void (await say(`${link.peer} left.`, { who: WHO }));
  const theirTeam = (Array.isArray(them.team) ? them.team : []).slice(0, 4).filter((b) => b && SPECIES[b.sp - 1] && Array.isArray(b.moves) && b.moves.every((m) => MOVES[m]));
  if (!theirTeam.length) return void (await say('Their team could not be read. Battle called off.', { who: WHO }));
  let session: Session;
  if (link.host) {
    const { state, events } = createBattle('pvp', (Date.now() ^ (Math.random() * 1e9)) | 0, { name: G.save.name, team: battleTeam(flat) }, { name: String(them.name).slice(0, 12), team: theirTeam });
    link.send({ t: 'start', state, ev: events });
    session = hostSession(link, state, events);
  } else {
    const start = await waiting('Setting up the battle', link.next('start'), false);
    if (!start) return void (await say(`${link.peer} left.`, { who: WHO }));
    session = guestSession(link, start.state, start.ev);
  }
  const end = await battleScene({ session, kind: 'pvp', backdrop: 'league', tune: 'tamer', foeTitle: link.peer, foeLook: 'rival', intro: `${link.peer} wants to battle!`, canCatch: false, canRun: true, canItems: false });
  stat('friendBattles');
  if (end.result === 'win') stat('friendWins');
  await say(end.result === 'win' ? `You beat ${link.peer}! Your Nixies are fine: friend battles are just for fun.` : end.result === 'lose' ? `${link.peer} won this one. Your Nixies are fine: friend battles are just for fun.` : 'The battle is over.', { who: WHO });
}

// ------------------------------------------------------------------ the room

async function room(link: Link): Promise<void> {
  link.send({ t: 'hello', name: G.save.name });
  await say(link.host ? `${link.peer} is here! You choose what to do.` : `You joined ${link.peer}'s room. They choose what to do.`, { who: WHO });
  while (!link.gone) {
    if (link.host) {
      const i = await choose(['Trade Nixies', 'Battle (as they are)', 'Battle (everyone level 50)', 'Close the room'], { title: `With ${link.peer}`, x: 40, y: 30, w: 160, cancel: 3 });
      if (link.gone) break;
      if (i === 0) {
        link.send({ t: 'mode', mode: 'trade' });
        await trade(link);
      } else if (i === 1 || i === 2) {
        link.send({ t: 'mode', mode: 'battle', flat: i === 2 });
        await battle(link, i === 2);
      } else break;
    } else {
      const m = await waiting(`Waiting for ${link.peer} to choose`, link.next('mode'));
      if (!m) break;
      if (m.mode === 'trade') await trade(link);
      else if (m.mode === 'battle') await battle(link, !!m.flat);
    }
  }
  const left = link.gone;
  link.close();
  await say(left ? `${link.peer} has left the room.` : 'Room closed. Come back any time.', { who: WHO });
}

async function friendsMenu(socket: Socket, hostingCode: string | null): Promise<string | null> {
  for (;;) {
    let view: FriendsView;
    try {
      view = await Api.friends();
    } catch {
      await say('Could not load your friends list right now.', { who: WHO });
      return null;
    }
    const items: { label: string; right?: string }[] = [{ label: 'Add a friend by code', right: `yours: ${view.code}` }];
    for (const f of view.incoming) items.push({ label: `${f.name} wants to be friends`, right: 'accept' });
    for (const f of view.friends) items.push({ label: f.name, right: f.online ? (f.lobby && f.game === 'nx' ? 'in a room' : 'online') : 'offline' });
    const i = await choose(items, { title: 'Friends', x: 14, y: 6, w: 212, rows: 9 });
    if (i < 0) return null;
    if (i === 0) {
      const code = await promptText('Add a friend', `Your friend code is ${view.code}. Type your friend's 4-digit code.`, '', 6);
      if (code) {
        try {
          const r = await Api.addFriend(code.trim());
          await say(r.friends ? 'You are friends now!' : 'Request sent. They will see it next time they open their friends list.', { who: WHO });
        } catch (e) {
          await say((e as Error).message, { who: WHO });
        }
      }
      continue;
    }
    if (i <= view.incoming.length) {
      const f = view.incoming[i - 1]!;
      try {
        await Api.acceptFriend(f.id);
        await say(`You and ${f.name} are friends now.`, { who: WHO });
      } catch (e) {
        await say((e as Error).message, { who: WHO });
      }
      continue;
    }
    const f = view.friends[i - 1 - view.incoming.length]!;
    const opts = [f.lobby && f.game === 'nx' ? 'Join their room' : hostingCode ? 'Invite to my room' : 'Open a room and invite', 'Back'];
    const k = await choose(opts, { x: W - 4, right: true, y: 40 });
    if (k !== 0) continue;
    if (f.lobby && f.game === 'nx') {
      const r = await emit<{ ok?: boolean; code?: string; error?: string }>(socket, 'friend:lobby', { userId: f.id });
      if (r.ok && r.code) return r.code;
      await say(r.error ?? 'They are not in a room right now.', { who: WHO });
      continue;
    }
    return `invite:${f.id}`;
  }
}

const signedInAs = (): string | null => cloud.user?.name ?? null;

export async function linkDesk(): Promise<void> {
  // Soullocke: the two games already share a room on the server, and a second one would get in its way
  if (G.save.soul) return void (await say('A Soullocke! Your soul is spoken for, hon. The Friend Desk is closed to you until that is over, one way or the other.', { who: WHO }));
  // Nuzlocke: one Nixie an area means no trades. Nobody is at the desk in one (NpcDef.notNuz), so nobody gets here.
  if (G.save.rules?.nuz) return;
  await say('Welcome to the Friend Desk! Trade Nixies or battle with a friend who is at any Care Club right now.', { who: WHO });
  if (!cloud.user) {
    if (!(await ask('You need to be signed in for that. Sign in or make an account now?', { who: WHO }))) return;
    const r = await accountPanel();
    const user = signedInAs();
    if (r === undefined || !user) return;
    saveSoon(true);
    await say(`Signed in as ${user}. Your save is now kept in the cloud too.`, { who: WHO });
  }
  if (!G.save.party.length) return void (await say('Come back with a Nixie.', { who: WHO }));
  const socket = await connect();
  if (!socket) return void (await say('The Friend Desk can\'t reach the server right now. Try again in a bit.', { who: WHO }));
  try {
    for (;;) {
      const i = await choose(['Open a room', 'Join with a code', 'Friends', 'Leave'], { title: 'Friend Desk', x: 60, y: 30, w: 120, cancel: 3 });
      let join: string | null = null;
      let inviteId: string | null = null;
      if (i === 3 || i < 0) return;
      if (i === 2) {
        const r = await friendsMenu(socket, null);
        if (!r) continue;
        if (r.startsWith('invite:')) inviteId = r.slice(7);
        else join = r;
      }
      if (i === 1) {
        const code = await promptText('Join a room', 'Type the 4-digit code your friend sees.', '', 6);
        if (!code) continue;
        join = code.trim();
      }
      if (join) {
        const r = await emit<{ ok?: boolean; error?: string; room?: { host: string; players: { userId: string; name: string }[] } }>(socket, 'room:join', { code: join });
        if (!r.ok) {
          await say(r.error ?? 'Could not join that room.', { who: WHO });
          continue;
        }
        const link = new Link(socket, false);
        link.peer = r.room?.players.find((p) => p.userId === r.room?.host)?.name ?? 'your friend';
        await room(link);
        socket.removeAllListeners('host:msg');
        continue;
      }
      // host a room and wait for somebody
      const made = await emit<{ ok?: boolean; room?: { code: string } }>(socket, 'host:create', { chars: [] });
      if (!made.ok || !made.room) {
        await say('Could not open a room.', { who: WHO });
        continue;
      }
      const code = made.room.code;
      if (import.meta.env.DEV) (window as unknown as { __nxRoom?: string }).__nxRoom = code;
      if (inviteId) {
        const inv = await emit<{ ok?: boolean; error?: string }>(socket, 'friend:invite', { userId: inviteId });
        if (!inv.ok) await say(inv.error ?? 'Could not invite them.', { who: WHO });
      }
      const guest = await waiting(`Room code: ${code}   Waiting for a friend`, new Promise<{ name: string }>((res) => socket.once('guest:joined', (g: { name: string }) => res(g))));
      if (!guest) {
        socket.emit('room:leave');
        socket.removeAllListeners('guest:joined');
        continue;
      }
      const link = new Link(socket, true);
      link.peer = guest.name;
      link.code = code;
      await room(link);
      socket.removeAllListeners('guest:msg');
    }
  } finally {
    closeSay();
    socket.close();
  }
}

void H;
