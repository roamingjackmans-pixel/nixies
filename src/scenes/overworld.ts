// Walking around: the map, people, doors, tall grass, tamers who spot you, key items, and the pause menu.
import { scooting } from '../engine/scooter';
import { BUILDINGS, INFO, T, TS, groundUnder } from '../art/tiles';
import { CH_TOP, alertSprite, buildingSprite, charSprite, flamingoSprite, giftSprite, nixieIcon, tileset } from '../art/sprites';
import { ITEMS, QUICK_USE } from '../data/items';
import { music, sfx } from '../engine/audio';
import { Input, now, pop, push, tween, wait, type Layer } from '../engine/core';
import { H, W, box, ctxOf, ink, lit, makeCanvas, rect, tiny, type Ctx } from '../engine/gfx';
import { TINY, measure } from '../engine/font';
import { ask, choose, fadeIn, fadeOut, say, toast } from '../engine/ui';
import { readyEgg, stepDaycare } from '../game/breed';
import { advance, bandAt, clockText } from '../game/clock';
import { reconcile } from '../game/soul';
import { G, eggOpts, flag, give, have, healParty, memorialOf, partyAlive, setFlag, wipedOut, type Memorial } from '../game/state';
import { getMap, hasMap, roadsBehind, townOfRoom } from '../world/maps';
import { afterBattle, runScript, type World } from '../world/story';
import { trainer } from '../world/trainers';
import { flavorAt } from '../world/flavor';
import { deadly, fallenOf, layToRest, nuzlocke, soulPeer } from '../world/rules';
import { runOver } from './funeral';
import { soulEnding, soulName, soulPen } from './soul';
import { tileAt, type MapDef, type NpcDef } from '../world/types';
import { fightTrainer, fightWild, rollWild } from './encounter';
import { daycare, eggScreen, hatchEgg } from './daycare';
import { bagScreen, dexScreen, infoScreen, partyScreen, useItem } from './menus';
import { worldMap } from './worldmap';
import { careFlag, doorOf, travel, type Trip } from './travel';
import { drawMachine, millFrame, run as runMill, treadmill } from './treadmill';
import { placeOf } from '../world/habitat';
import { bondCheck, careHeal, judge, leagueSwitch, moveTutor, pickLeagueTeams, playPen, shadyTrader, shop, tapeShop } from './town';

const DX = [0, 0, -1, 1];
const DY = [1, -1, 0, 0];
const OPP = [1, 0, 3, 2];
/** how much of each tile walked is spent with a foot out (the rest passes through standing) */
const STRIDE = 0.55;

interface NpcRT {
  def: NpcDef;
  x: number;
  y: number;
  px: number;
  py: number;
  dir: number;
  frame: number;
  /** steps taken so far: even steps lead with one foot, odd steps with the other */
  stepN: number;
  look: string;
  /** walking: from/to in pixels */
  mv: { fx: number; fy: number; tx: number; ty: number; t: number; dur: number } | null;
  wait: number;
  alert: number;
}

export interface Hooks {
  /** open the Friend Desk (trading and battles with friends) */
  link(): Promise<void>;
  /** write the save (and send it to the cloud when signed in) */
  save(): void;
  /** save, then leave to the title screen (resolves once the screen has faded out) */
  quit(): Promise<void>;
  /** a Nuzlocke or Soullocke run is over: it goes to the Memorial, its slot is emptied, and it is the title screen */
  retire(m: Memorial): Promise<void>;
  /** asked every frame nothing else is going on; true if it started something (Soullocke: src/scenes/soul.ts) */
  idle?(): boolean;
}

/** Pause menu > Quit (font glyphs checked in tests/unit/pwa.test.ts) */
export const QUIT_ASK = 'Quit to the title screen? Your game is saved first.';

/** how long MENU must be held to use the registered key item, in ms (a shorter press opens the menu) */
export const QUICK_HOLD_MS = 400;

/** the key item registered in the Bag, if you still have it and it can be registered */
function registered(): string | undefined {
  const id = G.save.reg;
  return id && QUICK_USE.includes(id) && have(id) > 0 ? id : undefined;
}

export class Overworld implements Layer {
  opaque = true;
  map!: MapDef;
  tiles!: Uint8Array;
  base: HTMLCanvasElement[] = [];
  npcs: NpcRT[] = [];
  pl = { x: 0, y: 0, px: 0, py: 0, dir: 0, frame: 0, mv: null as NpcRT['mv'], jump: 0, surf: false, stepN: 0 };
  busy = false;
  /** how long MENU has been held, with a key item registered (-1: not held); a short press still opens the menu */
  menuT = -1;
  banner = { text: '', t: 9999 };
  t = 0;
  grace = 4;
  darkMask: HTMLCanvasElement[] = [];
  lastHint = 0;

  constructor(public hooks: Hooks) {}

  // ---------------------------------------------------------------- loading a map

  load(id: string, x: number, y: number, dir: number): void {
    const m = getMap(id);
    this.map = m;
    this.tiles = m.tiles.slice();
    // a Soullocke has a patch of tall grass in the first two towns
    if (G.save.soul && m.soul) for (const i of m.soul.grass) this.tiles[i] = T.TALL;
    // a Nuzlocke has no Daycare: the Nanny's corner of a Care Club is the plain room's
    if (nuzlocke() && m.nuz) for (const [i, t] of m.nuz) this.tiles[i] = t;
    this.pl.x = x;
    this.pl.y = y;
    this.pl.px = x * TS;
    this.pl.py = y * TS;
    this.pl.dir = dir;
    this.pl.mv = null;
    this.pl.surf = INFO[this.tile(x, y)]?.water ?? false;
    G.save.map = id;
    // the Care Clubs you have been to: the Teleporter goes to their front doors
    if (id.endsWith('_care')) setFlag(careFlag(id.slice(0, -5)));
    G.save.x = x;
    G.save.y = y;
    G.save.dir = dir;
    // a save that was already past a closed road when the roads were closed (see ROADBLOCKS) keeps that road open
    for (const n of roadsBehind(m.zone)) if (!flag(`stamp${n}`) && !flag(`past${n}`)) setFlag(`past${n}`);
    this.buildBase();
    this.spawnNpcs();
    this.unstick();
    this.banner = { text: m.name, t: 0 };
    music(m.music);
    this.grace = 4;
  }

  /**
   * A save from before a map changed can open where nobody can stand now (1.1.0 made every road a labyrinth, and put
   * Jerry and his clock in a corner of every Care Club): step to the nearest place that is free.
   */
  unstick(): void {
    const p = this.pl;
    if (this.free(p.x, p.y) || (p.surf && have('flamingo') > 0 && INFO[this.tile(p.x, p.y)]?.water)) return;
    const m = this.map;
    const seen = new Uint8Array(m.w * m.h);
    const q: number[] = [p.x, p.y];
    seen[p.y * m.w + p.x] = 1;
    for (let i = 0; i < q.length; i += 2) {
      const x = q[i]!;
      const y = q[i + 1]!;
      if (this.free(x, y) && !INFO[this.tile(x, y)]?.water) {
        p.x = x;
        p.y = y;
        p.px = x * TS;
        p.py = y * TS;
        p.surf = false;
        G.save.x = x;
        G.save.y = y;
        return;
      }
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d]!;
        const ny = y + DY[d]!;
        if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || seen[ny * m.w + nx]) continue;
        seen[ny * m.w + nx] = 1;
        q.push(nx, ny);
      }
    }
  }

  tile(x: number, y: number): number {
    return x < 0 || y < 0 || x >= this.map.w || y >= this.map.h ? -1 : this.tiles[y * this.map.w + x]!;
  }

  buildBase(): void {
    const m = this.map;
    const set = tileset(m.biome);
    this.base = [0, 1].map((frame) => {
      const c = makeCanvas(m.w * TS, m.h * TS);
      const g = ctxOf(c);
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) this.paintTile(g, set, x, y, frame);
      return c;
    });
  }

  paintTile(g: Ctx, set: HTMLCanvasElement[][], x: number, y: number, frame: number): void {
    const id = this.tiles[y * this.map.w + x]!;
    const under = groundUnder(id, this.map.biome);
    if (under >= 0) g.drawImage(set[under]![0]!, x * TS, y * TS);
    if (INFO[id]!.tall) return;
    const f = set[id]!;
    g.drawImage(f[frame % f.length]!, x * TS, y * TS);
  }

  setTile(x: number, y: number, id: number): void {
    this.tiles[y * this.map.w + x] = id;
    const set = tileset(this.map.biome);
    this.base.forEach((c, frame) => this.paintTile(ctxOf(c), set, x, y, frame));
  }

  spawnNpcs(): void {
    this.npcs = [];
    for (const d of this.map.npcs) {
      if (d.hideIf && anyFlag(d.hideIf)) continue;
      if (d.showIf && !anyFlag(d.showIf)) continue;
      // one Nixie an area: no eggs and no trades, so no Nanny and nobody at the Friend Desk
      if (d.notNuz && nuzlocke()) continue;
      const look = d.trainer ? trainer(d.trainer).look : d.look;
      this.npcs.push({ def: d, x: d.x, y: d.y, px: d.x * TS, py: d.y * TS, dir: d.dir, frame: 0, stepN: 0, look, mv: null, wait: 500 + Math.random() * 2000, alert: 0 });
    }
  }

  // ---------------------------------------------------------------- what is in the way

  buildingAt(x: number, y: number): { b: MapDef['buildings'][0]; door: boolean } | null {
    for (const b of this.map.buildings) {
      const k = BUILDINGS[b.kind];
      if (!k) continue;
      if (x >= b.x && x < b.x + k.w && y >= b.y && y < b.y + k.h) return { b, door: x === b.x + k.door && y === b.y + k.h - 1 };
    }
    return null;
  }

  npcAt(x: number, y: number): NpcRT | undefined {
    return this.npcs.find((n) => n.x === x && n.y === y);
  }

  /** the gift bag on a tile (one hidden on the ground too, with `hidden`: those do not stand in the way) */
  pickupAt(x: number, y: number, hidden = false): MapDef['pickups'][0] | undefined {
    return this.map.pickups.find((p) => p.x === x && p.y === y && (hidden || !p.hidden) && !flag(`p_${p.id}`));
  }

  /** can a person stand here? */
  free(x: number, y: number, forNpc = false): boolean {
    const t = this.tile(x, y);
    if (t < 0) return false;
    const i = INFO[t]!;
    if (i.solid || (i.water && (forNpc || !have('flamingo'))) || (forNpc && i.ledge)) return false;
    if (this.buildingAt(x, y)) return false;
    if (this.npcAt(x, y) || this.pickupAt(x, y)) return false;
    if (forNpc && this.pl.x === x && this.pl.y === y) return false;
    return true;
  }

  // ---------------------------------------------------------------- the world handle given to scripts

  world(npc: NpcDef | null): World {
    const ow = this;
    return {
      npc,
      mapId: this.map.id,
      say: (text, who) => say(text, who ? { who } : {}),
      ask: (text, who) => ask(text, who ? { who } : {}),
      choose: (options) => choose(options, { x: W - 4, right: true, y: 40 }),
      battle: (id) => ow.trainerBattle(id),
      wild: async (n, legend) => {
        const r = await fightWild(n, ow.map, { legend });
        await fadeIn(200);
        music(ow.map.music);
        if (r === 'lose') await ow.blackout();
        return r;
      },
      warp: async (map) => {
        await ow.go(map);
      },
      stepBack: () => ow.walkPlayer(OPP[ow.pl.dir]!, true),
      refresh: () => ow.spawnNpcs(),
      heal: () => careHeal(npc?.name ?? 'Dale').then(() => music(ow.map.music)),
      rest: async (to) => {
        await fadeOut(400);
        G.save.time = to;
        sfx('heal');
        await wait(500);
        await fadeIn(400);
      },
      pen: () => (G.save.soul ? soulPen(ow) : playPen()),
      link: () => ow.hooks.link(),
      shop: () => shop(),
      tapes: () => tapeShop(),
      judge: () => judge(),
      tutor: () => moveTutor(),
      bond: () => bondCheck(),
      trader: () => shadyTrader(),
      leagueTeams: () => pickLeagueTeams(),
      leagueSwitch: () => leagueSwitch(),
      daycare: () => daycare(),
      name: (n) => soulName(n),
      credits: () => credits(),
      setHome: () => {
        G.save.home = { map: ow.map.id, x: ow.pl.x, y: ow.pl.y };
      },
      save: () => ow.hooks.save(),
    };
  }

  async run(fn: () => Promise<void>): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      await fn();
    } catch (e) {
      console.error(e);
    } finally {
      this.busy = false;
      G.save.x = this.pl.x;
      G.save.y = this.pl.y;
      G.save.dir = this.pl.dir;
    }
  }

  // ---------------------------------------------------------------- battles

  /** true if won. A loss carries the player back to a Care Club. */
  async trainerBattle(id: string): Promise<boolean> {
    const won = await fightTrainer(id, this.map);
    await fadeIn(200);
    music(this.map.music);
    if (!won) {
      await this.blackout();
      return false;
    }
    await afterBattle(this.world(null), id);
    this.spawnNpcs();
    return true;
  }

  async blackout(): Promise<void> {
    // Nuzlocke: losing the whole party ends the run (not in a Soullocke with No deaths)
    if (deadly()) return this.endRun();
    await carriedHome(this.map);
    await fadeOut(200);
    const woke = this.wake();
    await fadeIn(300);
    await say(woke);
    this.hooks.save();
    this.aborted = true;
  }

  /**
   * The end of a wipe-out: a few coins gone, everyone fed, and you are where you last rested (the last Care Club you
   * used, or Mom's house). Returns what to say about it.
   */
  private wake(): string {
    const lost = Math.floor(G.save.money * 0.08);
    G.save.money -= lost;
    healParty();
    const h = G.save.home;
    if (hasMap(h.map)) this.load(h.map, h.x, h.y, 1);
    else this.load('home1f', 5, 5, 1);
    return `You wake up at ${this.map.name}. Your Nixies have been fed and fussed over.${lost ? ` Somebody also took ${lost} coins from your pocket. For snacks, presumably.` : ''}`;
  }

  /**
   * Start playing the save at (map, x, y). A save can be opened with the whole party knocked out: the page saves
   * whenever it is hidden or closed, and that can happen after a battle is lost but before you wake up. Then the
   * wipe-out is finished here instead of leaving you beside the tamer who beat you with nobody able to fight: you
   * start where you last rested, with everyone fed (in a Nuzlocke the run is over, as it would have been).
   * Returns what is still to be shown once the screen has faded in.
   */
  begin(map: string, x: number, y: number, dir: number): () => Promise<void> {
    if (!wipedOut()) {
      this.load(map, x, y, dir);
      return async () => {};
    }
    if (deadly()) {
      this.load(map, x, y, dir);
      return () => this.run(() => this.endRun());
    }
    const woke = this.wake();
    return () => this.run(async () => {
      await say(woke);
      this.hooks.save();
    });
  }
  /**
   * Nuzlocke: the whole party fell. Everyone in it is laid to rest, the run goes to the title screen's Memorial and
   * its save slot is emptied (G.save.over marks a run that ended, should the page close before that is done).
   * Soullocke: the partner is told first, and it ends for both; `theirs` when it was the partner's party that fell.
   */
  async endRun(theirs = false): Promise<void> {
    this.aborted = true;
    const soul = G.save.soul;
    if (soul) await soulEnding();
    const peer = soulPeer();
    if (soul && theirs) {
      // those whose soul partners fell go with them, and the rest have nobody left to play with
      reconcile(G.save, fallenOf);
      for (const n of G.save.party) {
        if (n.dead) continue;
        n.dead = `went when ${peer}'s party fell`;
        n.hp = 0;
      }
    }
    const fallen = G.save.party.map((n) => layToRest(n));
    G.save.party = [];
    G.save.over = 1;
    G.save.x = this.pl.x;
    G.save.y = this.pl.y;
    this.hooks.save();
    await runOver(fallen, G.save.look, soul ? { peer, theirs } : undefined);
    await this.hooks.retire(memorialOf(G.save, this.map.name, Date.now()));
  }

  /** set when a wipe-out moved the player: whatever script was running should stop */
  aborted = false;

  // ---------------------------------------------------------------- moving between maps

  /** where you turn up in `to` when coming from `from` */
  arrival(from: string, to: MapDef): [number, number, number] {
    for (const b of to.buildings) {
      if (b.to !== from) continue;
      const k = BUILDINGS[b.kind]!;
      return [b.x + k.door, b.y + k.h, 0];
    }
    const w = to.warps.find((x) => x.to === from);
    if (w) {
      const order: [number, number, number][] = [[0, -1, 1], [0, 1, 0], [-1, 0, 2], [1, 0, 3]];
      for (const [dx, dy, dir] of order) {
        const t = tileAt(to, w.x + dx, w.y + dy);
        if (t >= 0 && !INFO[t]!.solid && !to.warps.some((o) => o.x === w.x + dx && o.y === w.y + dy)) return [w.x + dx, w.y + dy, dir];
      }
    }
    if (to.edges.s === from && to.gates.s !== undefined) return [to.gates.s, to.h - 1, 1];
    if (to.edges.n === from && to.gates.n !== undefined) return [to.gates.n, 0, 0];
    if (to.edges.w === from && to.gates.w !== undefined) return [0, to.gates.w, 3];
    if (to.edges.e === from && to.gates.e !== undefined) return [to.w - 1, to.gates.e, 2];
    for (let i = 0; i < to.tiles.length; i++) if (to.tiles[i] === T.MAT) return [i % to.w, Math.floor(i / to.w) - 1, 1];
    for (let y = to.h - 1; y >= 0; y--) for (let x = 0; x < to.w; x++) if (!INFO[to.tiles[y * to.w + x]!]!.solid) return [x, y, 1];
    return [1, 1, 0];
  }

  async go(id: string, at?: [number, number, number], door = false): Promise<void> {
    const from = this.map.id;
    if (door) sfx('door');
    await fadeOut(160);
    const to = getMap(id);
    const [x, y, dir] = at ?? this.arrival(from, to);
    this.load(id, x, y, dir);
    await fadeIn(180);
    this.hooks.save();
  }

  // ---------------------------------------------------------------- walking

  startMove(o: { x: number; y: number; px: number; py: number; mv: NpcRT['mv'] }, tx: number, ty: number, dur: number): void {
    o.mv = { fx: o.px, fy: o.py, tx: tx * TS, ty: ty * TS, t: 0, dur };
    o.x = tx;
    o.y = ty;
  }

  /** walk the player one step in a direction, no questions asked (used by scripts) */
  async walkPlayer(dir: number, backwards = false): Promise<void> {
    const p = this.pl;
    const tx = p.x + DX[dir]!;
    const ty = p.y + DY[dir]!;
    if (!backwards) p.dir = dir;
    if (!this.free(tx, ty)) return;
    this.startMove(p, tx, ty, 200);
    await wait(210);
  }

  tryMove(dir: number): void {
    const p = this.pl;
    p.dir = dir;
    const tx = p.x + DX[dir]!;
    const ty = p.y + DY[dir]!;
    const m = this.map;
    // off the edge of the map: on to the next one
    if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) {
      const d = ty < 0 ? 'n' : ty >= m.h ? 's' : tx < 0 ? 'w' : 'e';
      const next = m.edges[d];
      if (next) void this.run(() => this.edgeExit(d, next));
      else this.bump();
      return;
    }
    const b = this.buildingAt(tx, ty);
    if (b) {
      if (b.door && dir === 1) void this.run(() => this.enter(b.b));
      else this.bump();
      return;
    }
    const t = this.tile(tx, ty);
    const info = INFO[t]!;
    if (info.ledge) {
      // hop down over it
      if (dir === 0 && this.free(tx, ty + 1)) {
        sfx('jump');
        this.startMove(p, tx, ty + 1, 300);
        p.jump = 1;
      } else this.bump();
      return;
    }
    if (info.water && !have('flamingo')) {
      this.bump();
      if (now - this.lastHint > 4000) {
        this.lastHint = now;
        toast('The water is too deep to wade.');
      }
      return;
    }
    if (!this.free(tx, ty)) {
      this.bump();
      return;
    }
    const wasSurf = p.surf;
    p.surf = !!info.water;
    if (p.surf && !wasSurf) sfx('jump');
    // the scooter: hold B to scoot, or (title > Settings) always on, with B held to walk
    const run = scooting(Input.held('b')) && !!flag('scooter') && !p.surf;
    this.startMove(p, tx, ty, p.surf ? 170 : run ? 105 : 185);
  }

  lastBump = 0;
  bump(): void {
    if (now - this.lastBump > 320) {
      this.lastBump = now;
      sfx('bump');
    }
  }

  async edgeExit(d: 'n' | 's' | 'e' | 'w', next: string): Promise<void> {
    const to = getMap(next);
    const m = this.map;
    const back = d === 'n' ? 's' : d === 's' ? 'n' : d === 'w' ? 'e' : 'w';
    // a cave or wood that opens onto a door on the other map
    if (to.edges[back] !== m.id || to.gates[back] === undefined) return this.go(next);
    let x: number;
    let y: number;
    if (d === 'n' || d === 's') {
      x = to.gates[back]! + (this.pl.x - (m.gates[d] ?? this.pl.x));
      y = d === 'n' ? to.h - 1 : 0;
      if (INFO[tileAt(to, x, y)]?.solid ?? true) x = to.gates[back]!;
    } else {
      y = to.gates[back]! + (this.pl.y - (m.gates[d] ?? this.pl.y));
      x = d === 'w' ? to.w - 1 : 0;
      if (INFO[tileAt(to, x, y)]?.solid ?? true) y = to.gates[back]!;
    }
    await this.go(next, [x, y, this.pl.dir]);
  }

  async enter(b: MapDef['buildings'][0]): Promise<void> {
    if (b.script) {
      const ok = await runScript(this.world(null), b.script);
      if (ok === false || this.aborted) {
        this.aborted = false;
        return;
      }
    }
    if (b.to) await this.go(b.to, undefined, true);
  }

  /** everything that can happen when the player lands on a tile */
  async arrived(): Promise<void> {
    const p = this.pl;
    G.save.steps++;
    p.jump = 0;
    // the Daycare: every step brings the pair nearer an egg and the eggs you carry nearer hatching (src/game/breed.ts)
    if (!G.flash) {
      const shelf = G.save.daycare.shelf.length;
      stepDaycare(G.save.daycare, G.save.eggs, G.rng, eggOpts());
      if (G.save.daycare.shelf.length > shelf) toast('The Nanny texts you: "Egg."', 2200);
    }
    const w = this.map.warps.find((x) => x.x === p.x && x.y === p.y);
    if (w) {
      await this.go(w.to, w.tx >= 0 ? [w.tx, w.ty, w.dir ?? p.dir] : undefined, true);
      return;
    }
    for (const tr of this.map.triggers) {
      if (p.x < tr.x || p.y < tr.y || p.x >= tr.x + tr.w || p.y >= tr.y + tr.h) continue;
      if (tr.once && flag(tr.once)) continue;
      await runScript(this.world(null), tr.script);
      if (tr.once) setFlag(tr.once);
      return;
    }
    if (await this.checkSight()) return;
    if (await this.hatchEggs()) return;
    const t = this.tile(p.x, p.y);
    const info = INFO[t]!;
    if (info.wild) sfx('grass');
    if (this.grace > 0) {
      this.grace--;
      return;
    }
    if (!G.save.party.length || !partyAlive()) return;
    const water = !!info.water;
    const chance = info.wild ? 1 / 8 : water && this.map.waterWild ? 1 / 10 : this.map.caveWild && t === T.CAVE ? 1 / 18 : 0;
    if (chance && G.rng.next() < chance) {
      const n = rollWild(this.map, water);
      if (!n) return;
      sfx('alert');
      const r = await fightWild(n, this.map, { water });
      await fadeIn(200);
      music(this.map.music);
      this.grace = 4;
      if (r === 'lose') await this.blackout();
      this.aborted = false;
    }
  }

  /** hatch every egg in the basket that is ready; true if any did */
  async hatchEggs(): Promise<boolean> {
    if (G.flash || readyEgg(G.save.eggs) < 0) return false;
    for (let i = readyEgg(G.save.eggs); i >= 0; i = readyEgg(G.save.eggs)) {
      const egg = G.save.eggs.splice(i, 1)[0]!;
      await hatchEgg(egg, this.map.name);
    }
    music(this.map.music);
    await fadeIn(250);
    this.hooks.save();
    this.grace = 4;
    return true;
  }

  /** does a tamer see the player? If so they walk over and battle. */
  async checkSight(): Promise<boolean> {
    const p = this.pl;
    for (const n of this.npcs) {
      const id = n.def.trainer;
      if (!id || !n.def.sight || flag(`t_${id}`) || n.mv) continue;
      const dx = p.x - n.x;
      const dy = p.y - n.y;
      const dist = Math.abs(dx) + Math.abs(dy);
      if (dist === 0 || dist > n.def.sight) continue;
      if (dx * DX[n.dir]! + dy * DY[n.dir]! !== dist) continue;
      let clear = true;
      for (let k = 1; k < dist; k++) if (!this.free(n.x + DX[n.dir]! * k, n.y + DY[n.dir]! * k, true)) clear = false;
      if (!clear) continue;
      sfx('alert');
      n.alert = 700;
      await wait(650);
      for (let k = 1; k < dist; k++) {
        this.startMove(n, n.x + DX[n.dir]!, n.y + DY[n.dir]!, 170);
        await wait(175);
      }
      p.dir = OPP[n.dir]!;
      await this.talkTrainer(n);
      return true;
    }
    return false;
  }

  async talkTrainer(n: NpcRT): Promise<void> {
    const id = n.def.trainer!;
    const t = trainer(id);
    if (flag(`t_${id}`)) {
      await say(t.after, { who: t.name });
      return;
    }
    if (!partyAlive()) {
      await say('Come back when your Nixies can stand up.', { who: t.name });
      return;
    }
    await say(t.intro, { who: t.name });
    await this.trainerBattle(id);
    this.aborted = false;
  }

  // ---------------------------------------------------------------- the A button

  async interact(): Promise<void> {
    const p = this.pl;
    let tx = p.x + DX[p.dir]!;
    let ty = p.y + DY[p.dir]!;
    let n = this.npcAt(tx, ty);
    if (!n && this.tile(tx, ty) === T.COUNTER) {
      tx += DX[p.dir]!;
      ty += DY[p.dir]!;
      n = this.npcAt(tx, ty);
    }
    if (n) {
      if (n.def.nixie === undefined || n.def.nixie < 0) n.dir = OPP[p.dir]!;
      if (n.def.trainer) await this.talkTrainer(n);
      else if (n.def.script) {
        await runScript(this.world(n.def), n.def.script);
        this.aborted = false;
      } else for (const line of (nuzlocke() && n.def.nuzTalk) || n.def.talk || ['...']) await say(line, n.def.name ? { who: n.def.name } : {});
      return;
    }
    tx = p.x + DX[p.dir]!;
    ty = p.y + DY[p.dir]!;
    // a hidden one is found facing it, or standing on it (there is no turning on the spot)
    const pk = this.pickupAt(tx, ty, true) ?? this.pickupAt(p.x, p.y, true);
    if (pk) {
      const it = ITEMS[pk.item]!;
      setFlag(`p_${pk.id}`);
      give(pk.item, pk.n ?? 1);
      sfx('item');
      const what = (pk.n ?? 1) > 1 ? `${pk.n} ${it.name}s` : it.pocket === 'tapes' ? `${it.name}: ${it.desc}` : `a ${it.name}`;
      await say(pk.hidden ? `Something was lying on the ground. You found ${what}!` : `You found ${what}!`);
      this.hooks.save();
      return;
    }
    const sign = this.map.signs.find((s) => s.x === tx && s.y === ty);
    if (sign) {
      await say((nuzlocke() && sign.nuz) || sign.text, { style: 'warm' });
      return;
    }
    const t = this.tile(tx, ty);
    if (t === T.BAMBOO) {
      if (!have('katana')) return void (await say('A thicket of bamboo, too dense to push through. Something sharp would do it.'));
      sfx('slash');
      this.setTile(tx, ty, T.STUMP);
      await wait(150);
      return;
    }
    if (t === T.BOULDER) {
      if (!have('fireworks')) return void (await say('A cracked boulder blocks the way. One good bang would finish it.'));
      await say('You light a firework, tuck it into the crack, and walk away without looking back.');
      sfx('boom');
      this.setTile(tx, ty, this.map.biome === 'cave' || this.map.biome === 'icecave' ? T.CAVE : T.PATH);
      await wait(200);
      return;
    }
    if (INFO[t]?.water && !p.surf) {
      await say(have('flamingo') ? 'Deborah the flamingo is ready. Just walk in.' : 'Deep water. You would need something to float on.');
      return;
    }
    if (t === T.NEST) return void (await say('A basket, a knitted blanket, and two eggs that are definitely looking at you.'));
    // TVs, bookshelves, plants and the like: each one has its own line (src/world/flavor.ts)
    const line = t >= 0 ? flavorAt(this.map.id, tx, ty, t) : null;
    if (line) await say(line);
  }

  async pause(): Promise<void> {
    for (;;) {
      // no Close: B, a tap outside the menu or the Menu button again closes it ("extra" returns -2 - n for Menu)
      // Info holds the Playstyles guide, the Glossary, your Tamer Card and Options, as tabs
      // Eggs only shows while you are carrying some
      const items = ['Nixies', ...(G.save.eggs.length ? ['Eggs'] : []), 'Bag', 'Nixipedia', 'Map', 'Info', 'Save', 'Quit'];
      const i = await choose(items.map((label) => ({ label, disabled: label === 'Nixipedia' && !have('nixipedia') })), { x: W - 4, right: true, y: 4, title: G.save.name, extra: true });
      const pick = items[i] ?? '';
      if (pick === 'Nixies') await partyScreen();
      else if (pick === 'Eggs') await eggScreen();
      else if (pick === 'Bag') await bagScreen();
      else if (pick === 'Nixipedia') await dexScreen();
      else if (pick === 'Map') await worldMap(placeOf(this.map.id));
      else if (pick === 'Info') await infoScreen();
      else if (pick === 'Save') {
        this.hooks.save();
        sfx('save');
        await say('Saved. Your progress is safe on this device, and in the cloud if you are signed in.');
      } else if (pick === 'Quit') {
        if (!(await ask(QUIT_ASK, {}, false))) continue;
        // where you stand goes into the save before it is written (run() only does this once it has finished)
        G.save.x = this.pl.x;
        G.save.y = this.pl.y;
        G.save.dir = this.pl.dir;
        sfx('save');
        // saves, fades out and goes back to the title (main.ts); busy until then, so nothing moves meanwhile
        await this.hooks.quit();
        return;
      } else return;
      if (await this.takePending()) return;
    }
  }

  /** what a menu asked for once it closes: a trip, or the Treadmill set down; true if there was one */
  private async takePending(): Promise<boolean> {
    // the Bag or the Map asked for a trip (scenes/travel.ts): the menu closes and off you go
    const trip = travel.pending;
    if (trip) {
      travel.pending = null;
      await this.trip(trip);
      return true;
    }
    // the Bag asked for the Treadmill: it is set down here once the menus are closed
    if (treadmill.pending) {
      treadmill.pending = false;
      await this.treadmill();
      return true;
    }
    return false;
  }

  /** MENU held with a key item registered in the Bag: use it, as from the Bag (2026-12-10) */
  async quickUse(): Promise<void> {
    const id = registered();
    if (!id) return;
    sfx('select');
    await useItem(id);
    await this.takePending();
  }

  /**
   * The Treadmill (scenes/treadmill.ts): set down where you stand, and you run in place on it until B, which folds
   * it up and puts it back in the Bag. An egg that is ready hatches, and you hop back on.
   */
  async treadmill(): Promise<void> {
    const p = this.pl;
    if (p.surf) {
      sfx('nope');
      await say('Not on the water. It would sink, and so would your cardio.');
      return;
    }
    sfx('select');
    p.dir = 0;
    treadmill.running = true;
    toast('You set the Treadmill down and hop on.', 1400);
    treadmill.t = 0;
    const steps = { n: 0 };
    try {
      for (;;) {
        if ((await runMill(steps)) === 'off') break;
        await this.hatchEggs();
      }
    } finally {
      treadmill.running = false;
      p.frame = 0;
    }
    sfx('back');
    toast('You fold up the Treadmill and put it back in your Bag.', 1800);
    this.hooks.save();
  }

  /** the Quick Retreat or the Teleporter: to where you last rested, or to the front door of a town's Care Club */
  async trip(t: Trip): Promise<void> {
    sfx('jump');
    if ('care' in t) {
      // the spot outside the Care Club's door (Mom's, at home), facing out, as if you had just walked out of it
      const [x, y] = this.arrival(doorOf(t.care), getMap(t.care));
      await this.go(t.care, [x, y, 0]);
    } else {
      // the Quick Retreat: back where you last rested, and everyone fed and fussed over, as at the counter (the dead
      // of a Nuzlocke stay dead: healParty)
      await this.go(t.map, [t.x, t.y, 1]);
      healParty();
      sfx('heal');
      await say('Back where you last rested. Your Nixies have been fed and fussed over.');
      this.hooks.save();
    }
  }

  // ---------------------------------------------------------------- every frame

  update(dt: number, top: boolean): void {
    this.t += dt;
    this.banner.t += dt;
    // the game's own clock: it runs while you walk about, and stands still for talk, menus and battles
    if (top && !this.busy) G.save.time = advance(G.save.time ?? 0, dt);
    const p = this.pl;
    // one tile is one step: the leading foot is out for the first part of it, then the walker passes through standing,
    // and the next tile leads with the other foot
    const stepMover = (o: { px: number; py: number; mv: NpcRT['mv']; frame: number; stepN: number }): boolean => {
      const mv = o.mv;
      if (!mv) return false;
      mv.t += dt;
      const k = Math.min(1, mv.t / mv.dur);
      o.px = mv.fx + (mv.tx - mv.fx) * k;
      o.py = mv.fy + (mv.ty - mv.fy) * k;
      o.frame = k < STRIDE ? (o.stepN & 1 ? 2 : 1) : 0;
      if (k >= 1) {
        o.mv = null;
        o.frame = 0;
        o.stepN++;
        return true;
      }
      return false;
    };
    for (const n of this.npcs) {
      stepMover(n);
      if (n.alert > 0) n.alert -= dt;
      if (this.busy || !top || n.mv) continue;
      n.wait -= dt;
      if (n.wait > 0) continue;
      n.wait = 1200 + Math.random() * 2600;
      if (n.def.wander) {
        const d = Math.floor(Math.random() * 4);
        n.dir = d;
        const tx = n.x + DX[d]!;
        const ty = n.y + DY[d]!;
        if (Math.abs(tx - n.def.x) <= 2 && Math.abs(ty - n.def.y) <= 2 && this.free(tx, ty, true) && !INFO[this.tile(tx, ty)]!.wild) this.startMove(n, tx, ty, 320);
      } else if (n.def.spin) n.dir = Math.floor(Math.random() * 4);
    }
    if (p.mv) {
      const wasJump = p.jump;
      if (stepMover(p)) {
        void wasJump;
        void this.run(() => this.arrived());
      } else if (p.jump) p.jump = Math.sin(Math.min(1, p.mv!.t / p.mv!.dur) * Math.PI) * 7 + 0.01;
    }
    if (p.mv || this.busy || !top) {
      this.menuT = -1;
      return;
    }
    if (this.hooks.idle?.()) return;
    if (this.menuT >= 0) {
      if (Input.held('menu')) {
        this.menuT += dt;
        if (this.menuT >= QUICK_HOLD_MS) {
          this.menuT = -1;
          void this.run(() => this.quickUse());
        }
      } else {
        this.menuT = -1;
        sfx('select');
        void this.run(() => this.pause());
      }
      return;
    }
    if (Input.hit('a')) {
      Input.eat();
      void this.run(() => this.interact());
      return;
    }
    if (Input.hit('menu')) {
      Input.eat();
      // with a key item registered, MENU waits to see whether it is held (QUICK_HOLD_MS) or let go: a press
      // opens the menu as always, a hold uses the item
      if (registered()) {
        this.menuT = 0;
        return;
      }
      sfx('select');
      void this.run(() => this.pause());
      return;
    }
    const tap = Input.tap();
    if (tap && tap.x > W - 30 && tap.y < 14) {
      Input.eatTap();
      void this.run(() => this.pause());
      return;
    }
    const dir = Input.held('down') ? 0 : Input.held('up') ? 1 : Input.held('left') ? 2 : Input.held('right') ? 3 : -1;
    if (dir >= 0) this.tryMove(dir);
  }

  /** outdoors the light follows the clock: warm and low at dawn and dusk, blue at night */
  drawLight(c: Ctx): void {
    const m = this.map;
    if (m.indoor || m.biome === 'cave' || m.biome === 'icecave' || m.dark) return;
    const min = G.save.time ?? 0;
    const band = bandAt(min);
    if (band === 'day') return;
    if (band === 'night') {
      rect(c, 0, 0, W, H, 'rgba(16,24,72,0.42)');
      return;
    }
    // low light deepens toward night and thins toward day: 5 am is darkest of the morning, 9 pm of the evening
    const h = min / 60;
    const k = h < 12 ? (9 - h) / 4 : (h - 17) / 4;
    const a = 0.1 + 0.22 * Math.max(0, Math.min(1, k));
    rect(c, 0, 0, W, H, `rgba(232,112,48,${(a * 0.6).toFixed(3)})`);
    rect(c, 0, 0, W, H, `rgba(48,32,96,${(a * 0.55).toFixed(3)})`);
  }

  /** the time, in the top left corner under the place-name banner */
  drawClock(c: Ctx): void {
    if (this.banner.t < 2600) return;
    const str = clockText(G.save.time ?? 0);
    const w = measure(str, TINY) + 14;
    rect(c, 2, 2, w, 10, 'rgba(24,32,48,0.55)');
    const band = bandAt(G.save.time ?? 0);
    // a sun, a half sun on the horizon, or a moon
    if (band === 'day') {
      rect(c, 4, 5, 4, 4, '#f8d040');
      rect(c, 5, 4, 2, 6, '#f8d040');
      rect(c, 3, 6, 6, 2, '#f8d040');
    } else if (band === 'low') {
      rect(c, 4, 6, 5, 2, '#f89040');
      rect(c, 5, 5, 3, 1, '#f89040');
      rect(c, 3, 8, 7, 1, '#f8d8a0');
    } else {
      rect(c, 4, 4, 4, 6, '#e8e8f8');
      rect(c, 3, 5, 1, 4, '#e8e8f8');
      rect(c, 6, 5, 2, 4, 'rgba(24,32,48,1)');
    }
    tiny(c, str, 12, 4, '#f8f8f8');
  }

  mask(big: boolean): HTMLCanvasElement {
    const i = big ? 1 : 0;
    let c = this.darkMask[i];
    if (c) return c;
    c = makeCanvas(W * 2, H * 2);
    const g = ctxOf(c);
    g.fillStyle = '#080810';
    g.fillRect(0, 0, W * 2, H * 2);
    const r = big ? 78 : 26;
    g.globalCompositeOperation = 'destination-out';
    for (let y = -r - 8; y <= r + 8; y++) {
      for (let x = -r - 8; x <= r + 8; x++) {
        const d = Math.hypot(x, y);
        // a dithered edge instead of a smooth one
        const k = d < r - 6 ? 1 : d < r ? ((x + y) & 1 ? 1 : 0.4) : d < r + 6 ? ((x + y) & 1 ? 0.35 : 0) : 0;
        if (k > 0) {
          g.globalAlpha = k;
          g.fillRect(W + x, H + y, 1, 1);
        }
      }
    }
    this.darkMask[i] = c;
    return c;
  }

  draw(c: Ctx): void {
    const m = this.map;
    const p = this.pl;
    const mw = m.w * TS;
    const mh = m.h * TS;
    const camX = mw <= W ? Math.floor((mw - W) / 2) : Math.max(0, Math.min(mw - W, Math.round(p.px + 8 - W / 2)));
    const camY = mh <= H ? Math.floor((mh - H) / 2) : Math.max(0, Math.min(mh - H, Math.round(p.py + 8 - H / 2)));
    rect(c, 0, 0, W, H, m.indoor ? '#181820' : '#284830');
    const frame = Math.floor(this.t / 520) % 2;
    c.drawImage(this.base[frame]!, -camX, -camY);
    const set = tileset(m.biome);
    const items: { key: number; fn: () => void }[] = [];
    const x0 = Math.max(0, Math.floor(camX / TS));
    const x1 = Math.min(m.w - 1, Math.ceil((camX + W) / TS));
    const y0 = Math.max(0, Math.floor(camY / TS));
    const y1 = Math.min(m.h - 1, Math.ceil((camY + H) / TS) + 1);
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const id = this.tiles[y * m.w + x]!;
        if (!INFO[id]!.tall) continue;
        const f = set[id]!;
        items.push({ key: (y + 1) * TS - 1, fn: () => c.drawImage(f[frame % f.length]!, x * TS - camX, y * TS - 8 - camY) });
      }
    for (const b of m.buildings) {
      const k = BUILDINGS[b.kind]!;
      if ((b.x + k.w) * TS < camX || b.x * TS > camX + W || (b.y + k.h) * TS < camY || b.y * TS > camY + H) continue;
      items.push({ key: (b.y + k.h) * TS - 2, fn: () => c.drawImage(buildingSprite(b.kind), b.x * TS - camX, b.y * TS - camY) });
    }
    for (const pk of m.pickups) {
      if (pk.hidden || flag(`p_${pk.id}`)) continue;
      items.push({ key: (pk.y + 1) * TS - 3, fn: () => c.drawImage(giftSprite(), pk.x * TS - camX, pk.y * TS - camY) });
    }
    for (const n of this.npcs) {
      if (n.px + 32 < camX || n.px - 16 > camX + W || n.py + 32 < camY || n.py - 32 > camY + H) continue;
      items.push({
        key: n.py + TS,
        fn: () => {
          const sx = Math.round(n.px - camX);
          const sy = Math.round(n.py - camY);
          if (n.def.nixie !== undefined) {
            if (n.def.nixie > 0) c.drawImage(nixieIcon(n.def.nixie, false, Math.floor(this.t / 400) % 2), sx - 8, sy - 16);
          } else c.drawImage(charSprite(n.look, n.dir, n.frame), sx, sy - 5 - CH_TOP);
          if (n.alert > 0) c.drawImage(alertSprite(), sx + 2, sy - 20);
        },
      });
    }
    items.push({
      key: p.py + TS + 0.5,
      fn: () => {
        const sx = Math.round(p.px - camX);
        const sy = Math.round(p.py - camY - p.jump);
        if (p.jump) {
          c.globalAlpha = 0.3;
          rect(c, sx + 3, Math.round(p.py - camY) + 13, 10, 3, '#000000');
          c.globalAlpha = 1;
        }
        if (p.surf) c.drawImage(flamingoSprite(), sx - 2, sy + 6 + (frame ? 1 : 0));
        // on the Treadmill: the machine under you, and a quick stride going nowhere
        if (treadmill.running) {
          drawMachine(c, sx, sy, treadmill.t);
          c.drawImage(charSprite(`player${G.save.look}`, p.dir, millFrame(treadmill.t)), sx, sy - 7 - CH_TOP);
          return;
        }
        // riding the flamingo you sit still: no striding arms above the water
        const img = charSprite(`player${G.save.look}`, p.dir, p.surf ? 0 : p.frame);
        if (p.surf) c.drawImage(img, 0, 0, 16, 14 + CH_TOP, sx, sy - 6 - CH_TOP + (frame ? 1 : 0), 16, 14 + CH_TOP);
        else {
          c.drawImage(img, sx, sy - 5 - CH_TOP);
          // wading through tall grass hides your feet
          if (!p.mv && this.tile(p.x, p.y) === T.TALL) c.drawImage(set[T.TALL]![frame]!, 0, 10, 16, 6, sx, sy + 10, 16, 6);
        }
      },
    });
    items.sort((a, b) => a.key - b.key);
    for (const it of items) it.fn();
    this.drawLight(c);
    if (m.dark) c.drawImage(this.mask(have('headlamp') > 0), Math.round(p.px - camX + 8 - W), Math.round(p.py - camY + 6 - H));
    if (this.banner.t < 2600) {
      const k = this.banner.t < 300 ? this.banner.t / 300 : this.banner.t > 2300 ? (2600 - this.banner.t) / 300 : 1;
      const w = measure(this.banner.text) + 16;
      const y = Math.round(-18 + 22 * k);
      box(c, 4, y, w, 17, 'warm');
      ink(c, this.banner.text, 12, y + 4);
    }
    this.drawClock(c);
    // a small menu button for touch and mouse
    rect(c, W - 22, 2, 20, 10, 'rgba(24,32,48,0.55)');
    lit(c, 'MENU'.slice(0, 0), 0, 0);
    for (let i = 0; i < 3; i++) rect(c, W - 17, 4 + i * 3, 10, 1, '#f8f8f8');
  }
}

// ------------------------------------------------------------------ being carried home

/** when your whole party is knocked out, the local Nixies carry you back to the Care Club */
/** a person's hideIf / showIf: one flag, or several joined with "|" (any of them) */
const anyFlag = (keys: string): boolean => keys.split('|').some((k) => flag(k) > 0);

async function carriedHome(map: MapDef): Promise<void> {
  const table = [...(map.wild ?? []), ...(map.waterWild ?? [])];
  const kinds = table.length ? table.map((w) => w.sp) : [10, 13, 16, 110];
  const crew = [0, 1, 2, 3].map((i) => kinds[(i * 3 + 1) % kinds.length]!);
  let x = -70;
  let t = 0;
  const l: Layer = {
    opaque: true,
    update(dt) {
      t += dt;
    },
    draw(c: Ctx) {
      rect(c, 0, 0, W, H, '#181828');
      rect(c, 0, 104, W, 56, '#202838');
      for (let i = 0; i < 12; i++) rect(c, (i * 37 + Math.floor(t / 40)) % W, 110 + ((i * 13) % 40), 2, 1, '#38405c');
      // you, lying down, held up by small worried friends
      const img = charSprite(`player${G.save.look}`, 0, 0);
      const bob = Math.sin(t / 110) * 2;
      c.save();
      c.translate(Math.round(x) + 34, Math.round(70 + bob));
      c.rotate(-Math.PI / 2);
      c.drawImage(img, -8, -10 - CH_TOP);
      c.restore();
      crew.forEach((sp, i) => {
        const hop = Math.abs(Math.sin(t / 130 + i * 1.7)) * 4;
        c.drawImage(nixieIcon(sp, false, Math.floor(t / 180 + i) % 2), Math.round(x) + 2 + i * 15, Math.round(74 - hop));
      });
      lit(c, 'The local Nixies are worried about you.', W / 2, 20, { align: 'center' });
      if (t > 1600) lit(c, 'They are carrying you to a Care Club.', W / 2, 34, { align: 'center' });
    },
  };
  await fadeOut(250);
  push(l);
  music('care');
  await fadeIn(250);
  await tween(4200, (k) => (x = -70 + (W + 80) * k));
  await fadeOut(250);
  pop(l);
}

// ------------------------------------------------------------------ credits

async function credits(): Promise<void> {
  const lines = [
    'NIXIES', 'Play with them All!', '', 'You are the World Champion.', '', 'Every lanyard in the region is off.', 'The Nixies are back in the grass,', 'playing, because they want to.', '', 'Thank you for playing.', '',
    'The Four Good Boys are out there now.', 'Some Nixies only grow up when traded:', 'visit the Friend Desk with a friend,', 'or a certain shady man in Saltlick City.', '',
    '253 Nixies. Go play with them all.', '', 'A game by Joseph Jackman', 'josephjackman.com/games',
  ];
  let y = H;
  const l: Layer = {
    opaque: true,
    draw(c: Ctx) {
      rect(c, 0, 0, W, H, '#181828');
      lines.forEach((ln, i) => {
        const yy = Math.round(y + i * 16);
        if (yy > -12 && yy < H) lit(c, ln, W / 2, yy, { align: 'center', color: i < 2 ? '#f8d040' : '#f8f8f8' });
      });
    },
  };
  await fadeOut(300);
  push(l);
  music('victory');
  await fadeIn(300);
  await tween(15000, (k) => (y = H - k * (H + lines.length * 16)));
  await fadeOut(300);
  pop(l);
  await fadeIn(200);
}
