// The link between the two games of a Soullocke (rules: src/game/soul.ts, screens: src/scenes/soul.ts). It uses the
// shared account server's room relay, as the Friend Desk does: the host opens a room, the partner joins it, and each
// tells the other what its save has (stateOf) whenever that changes. Nothing is an event that can be missed: the
// whole state is sent again after any reconnection.
//
// It also keeps the two together. A dropped connection comes back by itself (the host takes its room back, or opens
// a new one; the joined player finds the host's room through the friends list, which the two join on first linking),
// and `up` is true only while both are in the room and have agreed which run this is. The game stops while it is not.
import type { Socket } from 'socket.io-client';
import { toast } from '../engine/ui';
import { nameOf } from '../game/calc';
import { STARTER, cleanState, shareNames, stateOf, take } from '../game/soul';
import { G } from '../game/state';
import { Api, getToken, serverBase } from './api';
import { saveSoon } from './cloud';
import { soulAreaName } from '../world/rules';

/** "this is who I am and which run I am playing", said by each side whenever they meet in the room */
export interface Hello {
  t: 'soul';
  v: 1;
  /** the run (null from a joining player who is starting a new game: they take the host's) */
  id: string | null;
  /** a new game that has never been linked */
  fresh: boolean;
  /** the tamer's name in this save */
  name: string;
  /** the challenges the host chose (the joining player of a new run plays by them) */
  cap: boolean;
  hard: boolean;
  /** Cakewalk (a game from before it has no such key: Normy) */
  easy?: boolean;
  xp2: boolean;
  /** the Level cap with endless cake, and No deaths (a game from before them has no such keys: off) */
  cakes?: boolean;
  nodeath?: boolean;
  /** the account's friend code, so the two can find each other's rooms later */
  fc: string;
}
type Msg =
  | Hello
  | { t: 'agree'; yes: boolean; why?: string }
  | { t: 'state'; st: unknown; pen: boolean }
  /** the host's cursor in the Play Pen, for the partner watching: the highlighted Nixie's area and the one picked up */
  | { t: 'pen'; key: string; held: string; col: number };

interface RoomView {
  code: string;
  host: string;
  hostOnline: boolean;
  players: { userId: string; name: string; online: boolean }[];
}
interface Ack {
  ok?: boolean;
  error?: string;
  code?: string;
  room?: RoomView;
}

/** which run this game is playing, as the link tells the other side */
export interface SoulSelf {
  id: string | null;
  fresh: boolean;
  name: string;
  cap: boolean;
  hard: boolean;
  easy?: boolean;
  xp2: boolean;
  cakes?: boolean;
  nodeath?: boolean;
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const text = (v: unknown, n: number): string => String(v ?? '').replace(/[^\x20-\x7e]/g, '').trim().slice(0, n);

export class SoulLink {
  socket: Socket | null = null;
  /** connected to the server */
  online = false;
  /** in the room */
  inRoom = false;
  /** the room's code (the host's to read out; the joined player's to come back to) */
  code = '';
  /** both are in the room and have agreed which run this is */
  up = false;
  /** the other player: their account, and their tamer's name once they have said hello */
  peer: { id: string; name: string } | null = null;
  /** what the other player last said about their run */
  hello: Hello | null = null;
  /** the last thing that went wrong, for the linking screens */
  error = '';
  /** an invitation that arrived while looking for a room (joining player of a new run) */
  invite: { code: string; from: string } | null = null;
  /** the game is being played: states are sent, and applied to G.save */
  live = false;
  /** each player is standing at a Play Pen */
  myPen = false;
  theirPen = false;
  /** the host's cursor in the Play Pen, for the partner watching */
  cursor = { key: '', held: '', col: 0 };
  /** something was heard that the game has not shown yet (src/scenes/soul.ts settle) */
  dirty = false;
  private fc = '';
  private friended = false;
  private lastSent = '';
  private timer = 0;
  private entering = 0;
  private closed = false;
  private watchers = new Set<() => void>();

  /**
   * A joining player starting a new run is asked whether to start the host's: its hello waits here until the screen
   * has asked and calls answer().
   */
  asking: Hello | null = null;
  /** a battle is on screen: the "waiting for your partner" box holds off until it is over */
  battle = false;

  /** `partner`: the account this run is shared with, when it has been linked before */
  constructor(public host: boolean, public me: SoulSelf, public partner: string | null) {}

  // ---------------------------------------------------------------- telling the screens

  private changed(): void {
    for (const f of [...this.watchers]) f();
  }
  /** resolves the next time anything about the link changes */
  next(): Promise<void> {
    return new Promise((res) => {
      const f = (): void => {
        this.watchers.delete(f);
        res();
      };
      this.watchers.add(f);
    });
  }
  private news: Promise<void> | null = null;
  private newsHeard: (() => void) | null = null;
  /** resolves when the server says a friend came, went, or opened a room (the invite screens read their list again) */
  friendsNews(): Promise<void> {
    return (this.news ??= new Promise((res) => (this.newsHeard = res)));
  }
  /** resolves once `test()` is true (looked at whenever the link changes) */
  async until(test: () => boolean): Promise<void> {
    while (!test() && !this.closed) await this.next();
  }

  // ---------------------------------------------------------------- the connection

  private emit<T = Ack>(ev: string, data: unknown): Promise<T> {
    return new Promise((res) => {
      const s = this.socket;
      if (!s?.connected) return res({ error: 'No connection.' } as T);
      // an answer that never comes (the connection dropped) must not hold the link up for ever
      const t = setTimeout(() => res({ error: 'No answer.' } as T), 8000);
      s.emit(ev, data, (r: T) => {
        clearTimeout(t);
        res(r ?? ({} as T));
      });
    });
  }
  private send(m: Msg): void {
    if (this.socket?.connected && this.inRoom) this.socket.emit(this.host ? 'host:msg' : 'guest:msg', m);
  }

  /** connect to the account server; false if it cannot be reached (it keeps trying all the same) */
  async connect(): Promise<boolean> {
    // (three things to fetch, none waiting for another; with no friend code the two need the room code each time)
    const [base, { io }, fc] = await Promise.all([serverBase(), import('socket.io-client'), Api.friends().then((f) => f.code, () => '')]);
    this.fc = fc;
    if (this.closed) return false;
    const s = io(base || location.origin, { path: '/games/shoallhell/socket.io', auth: { token: getToken(), game: 'nx' }, transports: ['websocket', 'polling'], reconnection: true, reconnectionDelay: 800, reconnectionDelayMax: 4000 });
    this.socket = s;
    const first = new Promise<boolean>((res) => {
      s.once('connect', () => res(true));
      s.once('connect_error', () => res(false));
      setTimeout(() => res(false), 9000);
    });
    s.on('connect', () => {
      this.online = true;
      this.changed();
      void this.enter();
    });
    s.on('disconnect', (reason: string) => {
      this.online = false;
      this.inRoom = false;
      this.down();
      // the server closed it (a restart): socket.io does not come back from that by itself
      if (reason === 'io server disconnect' && !this.closed) s.connect();
    });
    s.on('connect_error', (e: Error) => {
      this.error = /sign in/i.test(e.message) ? 'Your sign-in has run out. Sign in again from the title screen.' : 'Cannot reach the server right now.';
      this.changed();
    });
    s.on('friends:update', () => {
      const heard = this.newsHeard;
      this.news = this.newsHeard = null;
      heard?.();
    });
    if (this.host) {
      s.on('guest:joined', (g: { userId: string; name: string }) => {
        // a run that has been linked is for its partner only; a new one takes the first to arrive
        if (this.partner ? g.userId !== this.partner : this.peer && this.peer.id !== g.userId && this.peerHere) return;
        this.peer = { id: g.userId, name: this.peer?.id === g.userId ? this.peer.name : text(g.name, 16) || 'your friend' };
        this.peerHere = true;
        // (whatever the last visitor did wrong is no longer the news)
        this.error = '';
        this.down();
        this.sayHello();
      });
      s.on('guest:msg', (p: { from: string; msg: Msg }) => {
        if (p && this.peer && p.from === this.peer.id) this.hear(p.msg);
      });
      s.on('guest:left', (g: { userId: string }) => {
        if (g.userId !== this.peer?.id) return;
        this.peerHere = false;
        this.down();
      });
      s.on('room:update', (v: RoomView) => {
        const p = v?.players?.find((x) => x.userId === this.peer?.id);
        if (this.peer && this.peerHere && !p?.online) {
          this.peerHere = false;
          this.down();
        }
      });
    } else {
      s.on('host:msg', (m: Msg) => this.hear(m));
      s.on('host:away', () => {
        this.peerHere = false;
        this.down();
      });
      s.on('host:back', () => {
        this.peerHere = true;
        this.sayHello();
      });
      s.on('room:closed', () => {
        this.inRoom = false;
        this.peerHere = false;
        this.code = '';
        this.down();
        void this.enter();
      });
      s.on('friend:invite', (v: { fromId: string; fromName: string; code: string; game: string }) => {
        if (v?.game !== 'nx' || this.inRoom) return;
        if (this.partner) {
          if (v.fromId === this.partner) void this.joinCode(v.code);
          return;
        }
        this.invite = { code: text(v.code, 8), from: text(v.fromName, 16) || 'A friend' };
        this.changed();
      });
    }
    // a hello that got lost on the way is said again, and the state is looked at now and then for anything unsent
    this.timer = window.setInterval(() => {
      if (this.inRoom && this.peerHere && !this.up && !this.asking) this.sayHello();
      this.sync();
    }, 2500);
    return first;
  }

  /** the other player is in the room right now, as far as the server has said */
  private peerHere = false;

  /** get into the room: the host takes its room back or opens one, the joined player finds the host's */
  private async enter(): Promise<void> {
    const turn = ++this.entering;
    const mine = (): boolean => turn === this.entering && this.online && !this.closed;
    if (this.host) {
      let r: Ack = {};
      if (this.code) r = await this.emit('host:reclaim', { code: this.code });
      if (!mine()) return;
      if (!r.ok) {
        r = await this.emit('host:create', { chars: [] });
        if (!mine()) return;
        if (!r.ok || !r.room) {
          this.error = 'Could not open a room.';
          this.changed();
          // the server answered oddly: look again in a moment rather than leave the two apart
          await sleep(3000);
          if (mine()) void this.enter();
          return;
        }
      }
      this.code = r.room!.code;
      this.inRoom = true;
      this.error = '';
      if (import.meta.env.DEV) (window as unknown as { __nxRoom?: string }).__nxRoom = this.code;
      // the partner may be in it already (a room taken back after a dropped connection)
      const there = r.room!.players.find((p) => p.userId !== r.room!.host && p.online && (!this.partner || p.userId === this.partner));
      if (there) {
        this.peer = { id: there.userId, name: this.peer?.id === there.userId ? this.peer.name : text(there.name, 16) || 'your friend' };
        this.peerHere = true;
        this.sayHello();
      }
      // and wherever they are, they are told the room is open (it only reaches a friend who is online)
      if (this.partner && !there) void this.emit('friend:invite', { userId: this.partner });
      this.changed();
      return;
    }
    // the joined player: back to the room they were in, or the one their partner has open now
    while (mine() && !this.inRoom) {
      let code = this.code;
      if (!code && this.partner) {
        const r = await this.emit('friend:lobby', { userId: this.partner });
        if (!mine()) return;
        if (r.ok && r.code) code = r.code;
      }
      if (code && (await this.joinCode(code)) === null) return;
      if (!mine()) return;
      // a new run has no partner to look for: its screen asks for a code
      if (!this.partner) return;
      // (that room is gone, or was not theirs: next time the partner is asked where they are)
      if (!this.inRoom && !this.joining) this.code = '';
      await sleep(2500);
    }
  }

  private joining = false;

  /** join the room with this code; null when in, or what went wrong */
  async joinCode(code: string): Promise<string | null> {
    if (this.host) return 'The host does not join.';
    code = code.trim();
    // one way in at a time: an invitation and the search for the partner's room can both turn up the same room
    if (this.inRoom && this.code === code) return null;
    if (this.joining) return 'Already on the way in.';
    this.joining = true;
    try {
      return await this.enterRoom(code);
    } finally {
      this.joining = false;
    }
  }

  private async enterRoom(code: string): Promise<string | null> {
    const r = await this.emit('room:join', { code });
    if (!r.ok || !r.room) {
      this.error = r.error ?? 'Could not join that room.';
      this.changed();
      return this.error;
    }
    // somebody else's room is no use to a run that has a partner already
    if (this.partner && r.room.host !== this.partner) {
      this.socket?.emit('room:leave');
      this.error = 'That is not your partner\'s room.';
      this.changed();
      return this.error;
    }
    this.code = r.room.code;
    this.inRoom = true;
    this.invite = null;
    this.error = '';
    const h = r.room.players.find((p) => p.userId === r.room!.host);
    this.peer = { id: r.room.host, name: this.peer?.id === r.room.host ? this.peer.name : text(h?.name, 16) || 'your friend' };
    this.peerHere = r.room.hostOnline;
    if (this.peerHere) this.sayHello();
    this.changed();
    return null;
  }

  /** walk into the room a friend has open (the joining screen's list of friends who are hosting) */
  async joinFriend(userId: string): Promise<string | null> {
    const r = await this.emit('friend:lobby', { userId });
    if (r.ok && r.code) return this.joinCode(r.code);
    this.error = r.error ?? 'They are not in a room right now.';
    this.changed();
    return this.error;
  }

  /** leave the room without closing the connection (a joining player who backed out of the wrong room) */
  leaveRoom(): void {
    this.socket?.emit('room:leave');
    this.inRoom = false;
    this.peerHere = false;
    this.code = '';
    this.hello = null;
    this.asking = null;
    this.down();
  }

  /** ask a friend into the room (the host's invite screen) */
  async inviteFriend(userId: string): Promise<string | null> {
    const r = await this.emit('friend:invite', { userId });
    return r.ok ? null : (r.error ?? 'Could not invite them.');
  }

  // ---------------------------------------------------------------- agreeing which run this is

  private sayHello(): void {
    this.send({ t: 'soul', v: 1, id: this.me.id, fresh: this.me.fresh, name: this.me.name, cap: this.me.cap, hard: this.me.hard, easy: !!this.me.easy, xp2: this.me.xp2, cakes: !!this.me.cakes, nodeath: !!this.me.nodeath, fc: this.fc });
  }

  private hear(m: Msg): void {
    if (!m || typeof m !== 'object' || this.closed) return;
    if (m.t === 'soul') {
      const h: Hello = { t: 'soul', v: 1, id: typeof m.id === 'string' && m.id ? m.id.slice(0, 24) : null, fresh: !!m.fresh, name: text(m.name, 12) || 'Partner', cap: !!m.cap, hard: !!m.hard, easy: !!m.easy && !m.hard, xp2: !!m.xp2, cakes: !!m.cakes && !!m.cap, nodeath: !!m.nodeath, fc: text(m.fc, 12) };
      this.hello = h;
      this.peerHere = true;
      if (this.asking) return;
      if (this.up) {
        // a hello from someone already linked means they do not think so (they came into the room again, or missed
        // the answer): it is answered as it was the first time, or one side would wait for the other for ever
        if (h.id === this.me.id) {
          if (this.host) this.sayHello();
          else this.send({ t: 'agree', yes: true });
        }
        return;
      }
      if (this.host) {
        // the host only checks; the joined player is the one who says yes
        const same = this.me.fresh ? h.fresh && !h.id : h.id === this.me.id;
        if (!same) this.refuse(this.me.fresh ? `${h.name} is in the middle of another Soullocke.` : `${h.name} is not playing this Soullocke.`);
        return;
      }
      if (this.me.fresh) {
        if (!h.fresh || !h.id) return this.refuse(`${h.name}'s Soullocke is already under way with somebody else.`);
        // the joining screen asks, then calls answer()
        this.asking = h;
        this.changed();
        return;
      }
      if (h.id !== this.me.id) return this.refuse(`${h.name} is playing a different Soullocke.`);
      this.send({ t: 'agree', yes: true });
      this.linked();
      return;
    }
    if (m.t === 'agree') {
      if (!m.yes) {
        this.error = text(m.why, 80) || 'They said no.';
        this.down();
        return;
      }
      // (only the host is told yes, and only after the joined player has seen the host's hello)
      if (this.host && this.hello && !this.up) this.linked();
      return;
    }
    if (!this.up || !this.live || !G.save.soul) return;
    if (m.t === 'state') {
      const st = cleanState(m.st);
      const had = { ...G.save.soul.theirs };
      let news = take(G.save, st);
      // soul partners share a name: a Nixie of yours whose pair was named on the other side first takes that name
      const calledBefore = JSON.stringify(G.save.soul.called);
      for (const { n, was } of shareNames(G.save, true)) toast(`${this.peer?.name ?? 'Your partner'} named the pair from ${soulAreaName(n.area ?? '')} first: ${was} is ${nameOf(n)} now.`, 3200);
      if (calledBefore !== JSON.stringify(G.save.soul.called)) news = true;
      // a new friend on their side is worth a word (their starter is no news, and neither is anything known already)
      const fresh = Object.keys(st.marks).find((k) => st.marks[k] === 'has' && !had[k] && k !== STARTER);
      if (fresh && !st.over) toast(`${this.peer?.name ?? 'Your partner'} befriended a Nixie from ${soulAreaName(fresh)}.`, 2400);
      // either party falling ends the run for both: once heard, it is so, whatever happens to the connection next
      if (st.over && G.save.soul.over !== 2) {
        G.save.soul.over = 2;
        news = true;
      }
      const pen = !!m.pen;
      if (pen && !this.theirPen && !this.myPen) toast(`${this.peer?.name ?? 'Your partner'} is at a Play Pen, waiting for you.`, 2600);
      if (pen !== this.theirPen) this.theirPen = pen;
      if (news) {
        this.dirty = true;
        saveSoon();
      }
      this.sync();
      this.changed();
      return;
    }
    if (m.t === 'pen') {
      this.cursor = { key: text(m.key, 24), held: text(m.held, 24), col: m.col === 1 ? 1 : 0 };
      this.changed();
    }
  }

  /** a joining player's answer to the host's run (see `asking`) */
  answer(yes: boolean): void {
    const h = this.asking;
    this.asking = null;
    if (!h || this.closed || !this.inRoom) return this.changed();
    if (!yes) return this.refuse('You said no.', `${this.me.name} said no.`);
    this.me = { ...this.me, id: h.id, cap: h.cap, hard: h.hard, easy: !!h.easy, xp2: h.xp2, cakes: !!h.cakes, nodeath: !!h.nodeath };
    this.send({ t: 'agree', yes: true });
    this.linked();
  }

  private refuse(why: string, tell = why): void {
    this.send({ t: 'agree', yes: false, why: tell });
    this.error = why;
    this.down();
  }

  private linked(): void {
    this.up = true;
    this.error = '';
    this.me.fresh = false;
    if (this.peer && this.hello) this.peer.name = this.hello.name;
    this.partner ??= this.peer?.id ?? null;
    // friends on the account server from here on: that is how the joined player finds the host's room another day
    if (!this.friended && this.hello?.fc) {
      this.friended = true;
      void Api.addFriend(this.hello.fc).catch(() => undefined);
    }
    if (this.live && G.save.soul && this.peer) {
      G.save.soul.partner = { id: this.peer.id, name: this.peer.name };
      this.dirty = true;
    }
    this.lastSent = '';
    this.sync();
    this.changed();
  }

  private down(): void {
    this.up = false;
    this.theirPen = false;
    this.changed();
  }

  // ---------------------------------------------------------------- playing

  /** the title screen is done and the save is being played: start telling the partner what it has */
  play(): void {
    this.live = true;
    this.dirty = true;
    this.lastSent = '';
    this.sync();
  }

  /** tell the partner what this save has now, if that is anything new */
  sync(): void {
    if (!this.up || !this.live || !G.save.soul) return;
    const m: Msg = { t: 'state', st: stateOf(G.save), pen: this.myPen };
    const j = JSON.stringify(m);
    if (j === this.lastSent) return;
    this.lastSent = j;
    this.send(m);
  }

  /** the host's cursor in the Play Pen */
  point(key: string, held: string, col: number): void {
    if (this.cursor.key === key && this.cursor.held === held && this.cursor.col === col) return;
    this.cursor = { key, held, col };
    if (this.up) this.send({ t: 'pen', key, held, col });
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.live = false;
    this.up = false;
    window.clearInterval(this.timer);
    this.socket?.emit('room:leave');
    this.socket?.close();
    this.changed();
  }
}

/** the link of the Soullocke being played or set up (null in every other game) */
export const soul: { link: SoulLink | null } = { link: null };

/** tell the partner what the save has now (does nothing outside a Soullocke) */
export function soulSync(): void {
  soul.link?.sync();
}

export function closeSoul(): void {
  soul.link?.close();
  soul.link = null;
}
