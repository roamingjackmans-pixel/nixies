// Development helpers on window.__nx (only loaded by the dev server): jump around, hand out Nixies, start battles,
// and a small "player bot" (walkTo, talkTo, auto) that the end-to-end tests drive the game with.
import { INFO, T } from './art/tiles';
import { sid, species } from './data/species';
import { clock, gate, layers } from './engine/core';
import { press, release } from './engine/input';
import { fadeIn, fadeLevel } from './engine/ui';
import { chooseAction } from './game/ai';
import { stepDaycare } from './game/breed';
import type { Action, BattleState } from './game/battle';
import { G, addNixie, give, healParty, mint, setFlag } from './game/state';
import { soul } from './net/soul';
import { fightTrainer, fightWild, rollWild } from './scenes/encounter';
import { soulName, soulTouch } from './scenes/soul';
import type { Overworld } from './scenes/overworld';
import { allMapIds, getMap } from './world/maps';

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const DX = [0, 0, -1, 1];
const DY = [1, -1, 0, 0];

/** true while the game is fast-forwarded: the bot then presses and looks again much more often */
const fast = (): boolean => clock.turbo > 1;

async function tap(b: 'a' | 'b' | 'up' | 'down' | 'left' | 'right' | 'menu', hold = 60): Promise<void> {
  press(b, 'bot');
  await sleep(fast() ? 20 : hold);
  release(b, 'bot');
  await sleep(fast() ? 14 : 40);
}

/**
 * Before any game is running (the title screen, New game): window.__nxTitle tells the end-to-end tests what is on
 * top, and picks a choice in a menu, so they can step through New game without guessing at timings.
 */
export function installTitleDebug(): void {
  (window as unknown as { __nxTitle: unknown }).__nxTitle = {
    top(): { kind: string; labels?: string[]; text?: string } {
      const t = layers[layers.length - 1] as unknown as { items?: { label: string }[]; lines?: string[] } | undefined;
      if (t?.items) return { kind: 'menu', labels: t.items.map((i) => i.label) };
      if (t?.lines) return { kind: 'text', text: t.lines.join(' ') };
      return { kind: 'other' };
    },
    pick(label: string): boolean {
      const t = layers[layers.length - 1] as unknown as { items?: { label: string }[]; i: number; pick(): void } | undefined;
      const k = t?.items?.findIndex((i) => i.label.startsWith(label)) ?? -1;
      if (k < 0) return false;
      t!.i = k;
      t!.pick();
      return true;
    },
  };
}

export function installDebug(ow: Overworld): void {
  let autoTimer = 0;
  const idle = (): boolean => layers[layers.length - 1] === ow && !ow.busy && !ow.pl.mv;
  const waitIdle = async (ms = 20000): Promise<boolean> => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      if (idle()) return true;
      await sleep(fast() ? 8 : 50);
    }
    return false;
  };
  /** shortest walk from the player to (tx, ty), or next to it when it is not walkable itself */
  const path = (tx: number, ty: number, adjacent: boolean): number[] | null => {
    const m = ow.map;
    const prev = new Int32Array(m.w * m.h).fill(-1);
    const dirOf = new Int8Array(m.w * m.h);
    const start = ow.pl.y * m.w + ow.pl.x;
    const q = [start];
    prev[start] = start;
    const goal = (x: number, y: number): boolean => (adjacent ? Math.abs(x - tx) + Math.abs(y - ty) === 1 : x === tx && y === ty);
    while (q.length) {
      const cur = q.shift()!;
      const x = cur % m.w;
      const y = Math.floor(cur / m.w);
      if (goal(x, y)) {
        const out: number[] = [];
        let c = cur;
        while (c !== start) {
          out.unshift(dirOf[c]!);
          c = prev[c]!;
        }
        return out;
      }
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d]!;
        const ny = y + DY[d]!;
        if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
        const k = ny * m.w + nx;
        if (prev[k]! >= 0) continue;
        const t = ow.tile(nx, ny);
        if (INFO[t]!.ledge) continue;
        if (!ow.free(nx, ny)) continue;
        // never plan a walk across a warp or a door mat unless that is where we are going
        if (ow.map.warps.some((w) => w.x === nx && w.y === ny) && !(nx === tx && ny === ty)) continue;
        prev[k] = cur;
        dirOf[k] = d;
        q.push(k);
      }
    }
    return null;
  };
  /**
   * Only the newest walk moves the player. One started while another is still going (a walkTo that was not waited
   * for, then a talkTo) takes over, and the older one gives up with false at its next step. Before this the two took
   * turns undoing each other's steps until one of them had seen the same tile four times and gave up: when that was
   * the talkTo, it went on to talk to an empty tile and still said true.
   */
  let walker = 0;
  const walk = async (me: number, tx: number, ty: number, adjacent: boolean): Promise<boolean> => {
    const visits = new Map<number, number>();
    for (let guard = 0; guard < 400; guard++) {
      if (!(await waitIdle()) || me !== walker) return false;
      // being sent back to the same tile again and again means something will not let us through
      const here = ow.pl.y * 1000 + ow.pl.x;
      visits.set(here, (visits.get(here) ?? 0) + 1);
      if (visits.get(here)! > 3) return false;
      const p = path(tx, ty, adjacent);
      if (!p) return false;
      if (!p.length) return true;
      const map = ow.map.id;
      ow.tryMove(p[0]!);
      await sleep(fast() ? 4 : 30);
      await waitIdle();
      if (ow.map.id !== map) return true;
    }
    return false;
  };
  type Menu = { items?: { label: string }[]; i: number; pick(): void; lines?: string[] };
  /** the menu on top once it has this choice (the cursor is put on it); A is pressed through text, and only text */
  const seek = async (label: string, ms: number): Promise<Menu | null> => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const t = layers[layers.length - 1] as unknown as Menu;
      if (t.items) {
        const k = t.items.findIndex((i) => i.label.startsWith(label));
        if (k >= 0) {
          t.i = k;
          return t;
        }
      } else if (t.lines) await tap('a');
      await sleep(90);
    }
    return null;
  };
  const nx = {
    ow,
    G,
    tap,
    idle,
    waitIdle,
    /** hand over a Nixie; `area` is where it came from (a Soullocke pairs the two players' Nixies by it) */
    give: (who: string | number, lv = 10, area?: string) => {
      const n = mint(typeof who === 'number' ? who : sid(who), lv);
      if (area) n.area = area;
      const where = addNixie(n);
      soulTouch();
      return where;
    },
    /** Soullocke: a Nixie joins the way a befriended one does: named first (asked for, or given its pair's name) */
    befriend: async (who: string | number, lv: number, area: string): Promise<boolean> => {
      // (the overworld does nothing asked of it while it is busy, telling the partner's news say)
      if (!(await waitIdle())) return false;
      await ow.run(async () => {
        const n = mint(typeof who === 'number' ? who : sid(who), lv);
        n.area = area;
        await soulName(n);
        addNixie(n);
        soulTouch();
      });
      return true;
    },
    /** Nuzlocke: the party's i-th Nixie dies here and now, as if a battle had just ended */
    fell(i: number, how = 'fell in a test'): void {
      const n = G.save.party[i];
      if (!n) return;
      n.hp = 0;
      n.dead = how;
      soulTouch();
    },
    /** Soullocke: the connection to the server drops, as on a bad line (it comes back by itself) */
    drop: () => void soul.link?.socket?.io.engine.close(),
    /** Soullocke: the save was changed by hand, so the partner is told */
    touch: () => soulTouch(),
    /** Soullocke: where the link to the partner's game stands, and whether the "waiting" box is up */
    soul: () => {
      const l = soul.link;
      return l ? { up: l.up, online: l.online, inRoom: l.inRoom, code: l.code, peer: l.peer?.name ?? '', myPen: l.myPen, theirPen: l.theirPen, waiting: !!gate.layer } : null;
    },
    /** the game's own clock (minutes past midnight): read it, or set it */
    time: (min?: number): number => (min === undefined ? G.save.time : (G.save.time = min)),
    /** n wild Nixies rolled here and now, as the tall grass (or the water) would: their names */
    roll: (n: number, water = false): string[] => Array.from({ length: n }, () => rollWild(ow.map, water)).map((x) => (x ? species(x.sp).name : '')),
    item: (id: string, n = 1) => give(id, n),
    flag: (k: string, v = 1) => setFlag(k, v),
    heal: () => healParty(),
    /** count n steps for the Daycare without walking them: eggs are laid, and the ones you carry get nearer hatching */
    steps(n: number): void {
      for (let i = 0; i < n; i++) stepDaycare(G.save.daycare, G.save.eggs, G.rng, { ot: G.save.name, otId: G.save.id });
    },
    warp: (map: string) => ow.run(() => ow.go(map)),
    /** a wild battle with that Nixie here and now (`glitter` makes it a glittering one) */
    wild: (who: string | number, lv = 5, glitter = false) => ow.run(async () => {
      const n = mint(typeof who === 'number' ? who : sid(who), lv);
      if (glitter) n.glitter = true;
      const r = await fightWild(n, ow.map);
      await fadeIn(200);
      // as in the game: losing carries you back to a Care Club (or, in a Nuzlocke, ends the run)
      if (r === 'lose') await ow.blackout();
    }),
    trainer: (id: string) => ow.run(async () => {
      await fightTrainer(id, ow.map);
      await fadeIn(200);
    }),
    species,
    /** how dark the screen is faded: 0 clear, 1 black (a scene that forgets to fade back in leaves it at 1) */
    fade: () => fadeLevel(),
    getMap,
    allMapIds,
    /** cut every bamboo thicket and blow up every cracked boulder on this map, as the katana and fireworks would */
    clear(): number {
      let n = 0;
      const m = ow.map;
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        const t = ow.tile(x, y);
        if (t === T.BAMBOO) ow.setTile(x, y, T.STUMP);
        else if (t === T.BOULDER) ow.setTile(x, y, m.biome === 'cave' || m.biome === 'icecave' ? T.CAVE : T.PATH);
        else continue;
        n++;
      }
      return n;
    },
    /** run the game clock faster (tests) */
    speed: (n: number) => void (clock.speed = n),
    /** fast-forward the whole game: n logic frames for every one drawn (tests) */
    turbo: (n: number) => void (clock.turbo = n),
    /**
     * press A (and sometimes move the cursor) whenever something other than walking is on screen. With `smart`, a
     * battle is played the way a computer tamer would play it instead of always taking the first card.
     */
    auto(on: boolean, smart = false): void {
      window.clearInterval(autoTimer);
      if (!on) return;
      let n = 0;
      autoTimer = window.setInterval(() => {
        const top = layers[layers.length - 1] as unknown as { items?: { disabled?: boolean }[]; i?: number; mode?: string; cur?: number; queued?: number[] };
        if ((top as unknown) === ow) return;
        n++;
        if (smart && nx.playSmart()) return;
        // a menu whose highlighted row is greyed out: move down
        if (top.items && top.i !== undefined && top.items[top.i]?.disabled) void tap('down');
        else void tap('a');
      }, fast() ? 45 : 110);
    },
    /** when a battle is waiting for your move, play what a computer tamer would; false if it is not waiting */
    playSmart(): boolean {
      const view = layers[layers.length - 1] as unknown as { mode?: string; s: { state: BattleState }; me: number; busy?: boolean; resolvePick: unknown; give(a: Action): void };
      if (view.mode !== 'pick' || view.busy || !view.resolvePick || view.s.state.phase !== 'choose') return false;
      const a = chooseAction(view.s.state, view.me, 'smart');
      if (a.t !== 'cards' && a.t !== 'swap') return false;
      view.give(a);
      return true;
    },
    /** the battle screen, if one is up (tests use it to set up a situation) */
    battleView(): unknown {
      return [...layers].reverse().find((l) => (l as unknown as { mode?: string }).mode !== undefined) ?? null;
    },
    /** 'pick' while a battle is waiting for your move */
    battleMode(): string | null {
      return (layers[layers.length - 1] as unknown as { mode?: string }).mode ?? null;
    },
    /** what is on top of the screen right now, for tests */
    top(): { kind: string; labels?: string[]; title?: string; text?: string } {
      const t = layers[layers.length - 1] as unknown as { items?: { label: string }[]; o?: { title?: string }; lines?: string[]; mode?: string };
      // (nothing at all for a moment between the game and the title screen)
      if (!t) return { kind: 'none' };
      if ((t as unknown) === ow) return { kind: 'world' };
      const fx = t as { effects?: boolean; text?: () => string };
      if (fx.effects) return { kind: 'effects', text: fx.text?.() };
      if (t.items) return { kind: 'menu', labels: t.items.map((i) => i.label), title: t.o?.title };
      if (t.lines) return { kind: 'text', text: t.lines.join(' ') };
      if (t.mode) return { kind: 'battle', text: (t as unknown as { message?: string }).message };
      // the pause menu's Map: the place under the cursor, or the place whose Nixies are open
      const map = t as unknown as { kind?: string; place?: () => string; zone?: () => string | null };
      if (map.kind === 'map') return { kind: 'map', title: map.zone?.() ?? undefined, text: map.place?.() };
      if ((t as { mill?: boolean }).mill) return { kind: 'treadmill' };
      return { kind: 'other' };
    },
    /** wait for a menu that has this choice, pressing A through any text on the way, then choose it */
    async menu(label: string, ms = 30000): Promise<boolean> {
      const t = await seek(label, ms);
      if (!t) return false;
      await sleep(60);
      t.pick();
      return true;
    },
    /**
     * The same, but the choice is left to you: resolves when a menu with this choice is up. For reading on to a menu
     * that comes back by itself (the Friend Desk's room, a shop), where auto() would answer it before you can.
     */
    waitMenu: async (label: string, ms = 30000): Promise<boolean> => !!(await seek(label, ms)),
    /**
     * walk to a tile (or next to it); resolves false if there is no way, something interrupted, or a newer walk
     * (walkTo, talkTo, exit, enter) took over. A scene on the way (a battle, an egg hatching) is waited out for 20
     * seconds, so have auto() or the test itself press through it.
     */
    walkTo: (tx: number, ty: number, adjacent = false): Promise<boolean> => walk(++walker, tx, ty, adjacent),
    /** walk up to someone and talk to them; resolves once the talk is over (true), or false if they were not reached */
    async talkTo(id: string): Promise<boolean> {
      const n = ow.npcs.find((x) => x.def.id === id);
      if (!n) return false;
      const me = ++walker;
      // across a counter if there is one in front of them
      let tx = n.x;
      let ty = n.y;
      let ok = await walk(me, tx, ty, true);
      if (!ok && me === walker) {
        tx = n.x + DX[n.dir]!;
        ty = n.y + DY[n.dir]!;
        ok = await walk(me, tx, ty, true);
      }
      if (!ok || me !== walker) return false;
      for (let d = 0; d < 4; d++) if (ow.pl.x + DX[d]! === tx && ow.pl.y + DY[d]! === ty) ow.pl.dir = d;
      await ow.run(() => ow.interact());
      return true;
    },
    /** leave the map by an edge: 'n', 's', 'e' or 'w' */
    async exit(d: 'n' | 's' | 'e' | 'w'): Promise<boolean> {
      const m = ow.map;
      const g = m.gates[d];
      if (g === undefined) return false;
      const [tx, ty] = d === 'n' ? [g, 0] : d === 's' ? [g, m.h - 1] : d === 'w' ? [0, g] : [m.w - 1, g];
      if (!(await nx.walkTo(tx, ty))) return false;
      if (ow.map.id !== m.id) return true;
      ow.tryMove(d === 'n' ? 1 : d === 's' ? 0 : d === 'w' ? 2 : 3);
      await sleep(600);
      return waitIdle();
    },
    /** walk into a building's door */
    async enter(to: string): Promise<boolean> {
      const { BUILDINGS } = await import('./art/tiles');
      const b = ow.map.buildings.find((x) => x.to === to);
      if (!b) return false;
      const k = BUILDINGS[b.kind]!;
      if (!(await nx.walkTo(b.x + k.door, b.y + k.h))) return false;
      ow.tryMove(1);
      await sleep(700);
      return waitIdle();
    },
  };
  (window as unknown as { __nx: typeof nx }).__nx = nx;
}
