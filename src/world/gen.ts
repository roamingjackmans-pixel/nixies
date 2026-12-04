// Map builders. Routes, forests and caves are grown from a seed and a short description, so the world can be big
// without hand-placing every tree; towns are laid out from a list of buildings; rooms come from small text
// templates. Everything is deterministic: the same description always gives the same map.
import { BUILDINGS, INFO, T } from '../art/tiles';
import { Rng, hash } from '../game/rng';
import { emptyMap, setTile, tileAt, type MapDef, type NpcDef, type WildSlot } from './types';
import type { TuneId } from '../engine/audio';

export const walkable = (t: number): boolean => t >= 0 && !INFO[t]!.solid && !INFO[t]!.water;

/** every tile you can reach on foot from (sx, sy); `through` lists extra tiles to treat as open */
export function reach(m: MapDef, sx: number, sy: number, through: number[] = []): Uint8Array {
  const seen = new Uint8Array(m.w * m.h);
  const blocked = new Uint8Array(m.w * m.h);
  for (const b of m.buildings) {
    const k = BUILDINGS[b.kind];
    if (!k) continue;
    for (let y = 0; y < k.h; y++) for (let x = 0; x < k.w; x++) if (b.x + x >= 0 && b.y + y >= 0 && b.x + x < m.w && b.y + y < m.h) blocked[(b.y + y) * m.w + b.x + x] = 1;
  }
  const open = (x: number, y: number): boolean => {
    const t = tileAt(m, x, y);
    if (t < 0 || blocked[y * m.w + x]) return false;
    return walkable(t) || through.includes(t);
  };
  if (!open(sx, sy)) return seen;
  const q = [sx, sy];
  seen[sy * m.w + sx] = 1;
  while (q.length) {
    const y = q.pop()!;
    const x = q.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || seen[ny * m.w + nx]) continue;
      if (!open(nx, ny)) continue;
      // a ledge can only be entered from above
      if (INFO[tileAt(m, nx, ny)]!.ledge && dy !== 1) continue;
      seen[ny * m.w + nx] = 1;
      q.push(nx, ny);
    }
  }
  return seen;
}

// ------------------------------------------------------------------ routes

export interface RouteSpec {
  id: string;
  name: string;
  /** v: you travel from the south edge to the north edge; h: from west to east */
  orient: 'v' | 'h';
  len: number;
  wid?: number;
  biome: string;
  /** 0..1: how much tall grass */
  grass?: number;
  /** how many ponds */
  water?: number;
  trees?: number;
  ledges?: number;
  /** a row of obstacles across the way, at this fraction of the route, cleared with a key item */
  barrier?: { at: number; tile: number };
  /** the whole route is water with islands: needs the flamingo */
  lake?: boolean;
  trainers?: string[];
  pickups?: [string, number?][];
  wild?: WildSlot[];
  waterWild?: WildSlot[];
  music?: TuneId;
  zone?: number;
  dark?: boolean;
  sign?: string;
  /** a cave mouth or hut beside the path: { at, to, kind } */
  doors?: { at: number; to?: string; kind?: string; script?: string }[];
  /** extra people standing about: they are put on free ground near the path */
  npcs?: Omit<NpcDef, 'x' | 'y'>[];
  backdrop?: string;
}

export function genRoute(s: RouteSpec): MapDef {
  const wid = s.wid ?? 24;
  const len = s.len;
  const v = s.orient === 'v';
  const w = v ? wid : len;
  const h = v ? len : wid;
  const m = emptyMap(s.id, s.name, w, h, s.biome, T.GRASS);
  const rng = new Rng(hash(s.id) ^ 0x5eed);
  m.music = s.music ?? 'route';
  m.zone = s.zone ?? 0;
  m.wild = s.wild;
  m.waterWild = s.waterWild;
  m.dark = s.dark;
  m.backdrop = s.backdrop ?? s.biome;
  const ground = s.biome === 'cave' || s.biome === 'icecave' ? T.CAVE : s.biome === 'desert' || s.biome === 'beach' ? T.SAND : s.biome === 'snow' ? T.SNOW : T.GRASS;
  const pathT = s.biome === 'snow' ? T.PATH : s.biome === 'city' ? T.PAVE : T.PATH;
  const solidT = s.biome === 'cave' || s.biome === 'icecave' ? T.WALL : s.biome === 'desert' ? T.ROCK : T.TREE;
  m.tiles.fill(ground);
  // a = distance along the route from the start, c = position across it
  const X = (a: number, c: number): number => (v ? c : a);
  const Y = (a: number, c: number): number => (v ? len - 1 - a : c);
  const put = (a: number, c: number, t: number): void => setTile(m, X(a, c), Y(a, c), t);
  const get = (a: number, c: number): number => tileAt(m, X(a, c), Y(a, c));
  const isPath = new Uint8Array(len * wid);
  const markPath = (a: number, c: number): void => {
    if (a < 0 || a >= len || c < 0 || c >= wid) return;
    isPath[a * wid + c] = 1;
    put(a, c, s.lake ? T.BRIDGE : pathT);
  };
  // border
  for (let a = 0; a < len; a++) for (let c = 0; c < wid; c++) if (c < 2 || c >= wid - 2) put(a, c, solidT);
  if (s.lake) for (let a = 0; a < len; a++) for (let c = 2; c < wid - 2; c++) put(a, c, T.WATER);
  // the winding path, two tiles wide
  const barrierA = s.barrier ? Math.round(len * s.barrier.at) : -99;
  let c = Math.floor(wid / 2) - 1;
  const startC = c;
  let a = 0;
  const pathCells: [number, number][] = [];
  while (a < len) {
    const run = rng.range(4, 8);
    for (let i = 0; i < run && a < len; i++, a++) {
      markPath(a, c);
      markPath(a, c + 1);
      pathCells.push([a, c]);
    }
    if (a >= len - 3 || Math.abs(a - barrierA) < 4 || a < 4) continue;
    const target = rng.range(4, wid - 6);
    const step = target > c ? 1 : -1;
    while (c !== target) {
      c += step;
      markPath(a, c);
      markPath(a, c + 1);
      markPath(a - 1, c);
      markPath(a - 1, c + 1);
    }
  }
  const endC = c;
  if (v) {
    m.gates.s = startC;
    m.gates.n = endC;
  } else {
    m.gates.w = startC;
    m.gates.e = endC;
  }
  const nearPath = (aa: number, cc: number, d: number): boolean => {
    for (let i = -d; i <= d; i++)
      for (let j = -d; j <= d; j++) {
        const pa = aa + i;
        const pc = cc + j;
        if (pa >= 0 && pa < len && pc >= 0 && pc < wid && isPath[pa * wid + pc]) return true;
      }
    return false;
  };
  if (s.lake) {
    // islands along the way, and the bridge is broken into stretches of open water you paddle across
    for (let i = 0; i < len / 7; i++) {
      const ia = rng.range(3, len - 4);
      const ic = rng.range(4, wid - 5);
      const r = rng.range(2, 3);
      for (let da = -r; da <= r; da++) for (let dc = -r; dc <= r; dc++) if (da * da + dc * dc <= r * r + 1 && ic + dc > 1 && ic + dc < wid - 2 && ia + da >= 0 && ia + da < len) put(ia + da, ic + dc, isPath[(ia + da) * wid + ic + dc] ? T.BRIDGE : rng.chance(0.25) ? T.TALL : T.SAND);
    }
    for (let aa = 6; aa < len - 6; aa++) if (Math.floor(aa / 6) % 2 === 1) for (let cc = 2; cc < wid - 2; cc++) if (isPath[aa * wid + cc]) put(aa, cc, T.WATER);
    for (let aa = 0; aa < 3; aa++) for (let cc = startC - 2; cc <= startC + 3; cc++) if (!isPath[aa * wid + cc]) put(aa, cc, T.SAND);
    for (let aa = len - 3; aa < len; aa++) for (let cc = endC - 2; cc <= endC + 3; cc++) if (!isPath[aa * wid + cc]) put(aa, cc, T.SAND);
  } else {
    // clumps of trees and rocks off the path
    const clumps = Math.round(((s.trees ?? 1) * len * wid) / 70);
    for (let i = 0; i < clumps; i++) {
      const ca = rng.range(1, len - 2);
      const cc = rng.range(2, wid - 3);
      const n = rng.range(1, 4);
      for (let k = 0; k < n; k++) {
        const pa = ca + rng.range(-1, 1);
        const pc = cc + rng.range(-1, 1);
        if (pa < 0 || pa >= len || pc < 2 || pc >= wid - 2 || nearPath(pa, pc, 1)) continue;
        put(pa, pc, rng.chance(0.2) && solidT === T.TREE ? T.ROCK : solidT);
      }
    }
    // ponds
    for (let i = 0; i < (s.water ?? 0); i++) {
      const ca = rng.range(5, len - 6);
      const cc = rng.range(5, wid - 6);
      if (nearPath(ca, cc, 4)) continue;
      const r = rng.range(2, 3);
      for (let da = -r; da <= r; da++) for (let dc = -r; dc <= r; dc++) if (da * da + dc * dc <= r * r && !nearPath(ca + da, cc + dc, 1)) put(ca + da, cc + dc, T.WATER);
    }
    // belts of tall grass across the route
    const belts = Math.round((s.grass ?? 0.5) * (len / 7));
    for (let i = 0; i < belts; i++) {
      const ba = Math.round(((i + 0.5) / belts) * (len - 8)) + 3 + rng.range(-1, 1);
      if (Math.abs(ba - barrierA) < 3) continue;
      const tall = rng.range(3, 4);
      const coverPath = rng.chance(0.55);
      const from = rng.range(2, Math.floor(wid / 2) - 2);
      const to = rng.range(Math.floor(wid / 2) + 1, wid - 3);
      for (let da = 0; da < tall; da++)
        for (let cc = from; cc <= to; cc++) {
          const pa = ba + da;
          if (pa < 1 || pa >= len - 1) continue;
          const t = get(pa, cc);
          if (t !== ground && !(coverPath && isPath[pa * wid + cc])) continue;
          if (rng.chance(0.08)) continue;
          put(pa, cc, T.TALL);
        }
    }
    // flowers
    for (let i = 0; i < (len * wid) / 60; i++) {
      const fa = rng.range(1, len - 2);
      const fc = rng.range(2, wid - 3);
      if (get(fa, fc) === T.GRASS) put(fa, fc, T.FLOWER);
    }
    if (s.biome === 'desert') for (let i = 0; i < len / 4; i++) {
      const fa = rng.range(1, len - 2);
      const fc = rng.range(2, wid - 3);
      if (get(fa, fc) === ground && !nearPath(fa, fc, 1)) put(fa, fc, T.CACTUS);
    }
  }
  // ledges you can hop down (only where "down" is back toward the start)
  if (v) for (let i = 0; i < (s.ledges ?? 0); i++) {
    const la = rng.range(6, len - 7);
    const lc = rng.range(3, wid - 9);
    const n = rng.range(4, 6);
    let ok = true;
    for (let k = 0; k < n; k++) if (get(la, lc + k) !== ground || isPath[la * wid + lc + k]) ok = false;
    if (ok) for (let k = 0; k < n; k++) put(la, lc + k, T.LEDGE);
  }
  // the barrier: a wall across with the gate tile on the path
  if (s.barrier) {
    for (let cc = 2; cc < wid - 2; cc++) {
      const onPath = isPath[barrierA * wid + cc];
      put(barrierA, cc, onPath ? s.barrier.tile : solidT);
      if (!onPath && get(barrierA + 1, cc) === T.TALL) put(barrierA + 1, cc, ground);
    }
  }
  const startX = X(0, startC);
  const startY = Y(0, startC);
  const through = [T.BAMBOO, T.BOULDER, T.WATER];
  let open = reach(m, startX, startY, through);
  const free = (aa: number, cc: number): boolean => {
    const t = get(aa, cc);
    return (t === ground || t === T.FLOWER) && !isPath[aa * wid + cc] && !!open[Y(aa, cc) * m.w + X(aa, cc)];
  };
  const taken = new Set<number>();
  const claim = (aa: number, cc: number): boolean => {
    const k = aa * wid + cc;
    if (taken.has(k)) return false;
    taken.add(k);
    return true;
  };
  // doors beside the path
  for (const d of s.doors ?? []) {
    const kind = d.kind ?? 'cavedoor';
    const k = BUILDINGS[kind];
    const bw = k?.w ?? 2;
    const bh = k?.h ?? 2;
    const da = Math.round(len * d.at);
    // find a spot: clear a pad next to the path and put the building there with its door facing the path
    let best: [number, number] | null = null;
    for (let tries = 0; tries < 60 && !best; tries++) {
      const pa = Math.max(4, Math.min(len - 6, da + rng.range(-3, 3)));
      const pc = pathCells.find((p) => p[0] === pa)?.[1];
      if (pc === undefined) continue;
      const bx = X(pa, pc) + (v ? (pc > wid / 2 ? -bw - 1 : 3) : -Math.floor(bw / 2));
      const by = Y(pa, pc) + (v ? -bh + 1 : -bh - 1);
      if (bx < 2 || by < 1 || bx + bw > m.w - 2 || by + bh > m.h - 2) continue;
      let clash = false;
      for (const o of m.buildings) if (Math.abs(o.x - bx) < 7 && Math.abs(o.y - by) < 6) clash = true;
      if (!clash) best = [bx, by];
    }
    if (!best) continue;
    const [bx, by] = best;
    for (let y = -1; y <= bh + 1; y++) for (let x = -1; x <= bw; x++) {
      const tx = bx + x;
      const ty = by + y;
      if (tx < 2 || ty < 1 || tx >= m.w - 2 || ty >= m.h - 1) continue;
      const cur = tileAt(m, tx, ty);
      if (cur !== pathT && cur !== T.BRIDGE) setTile(m, tx, ty, y >= bh ? pathT : ground);
    }
    m.buildings.push({ kind, x: bx, y: by, to: d.to, script: d.script });
  }
  open = reach(m, startX, startY, through);
  // tamers stand beside the path looking across it
  const list = s.trainers ?? [];
  list.forEach((tid, i) => {
    const want = Math.round(((i + 1) / (list.length + 1)) * (len - 10)) + 5;
    for (let tries = 0; tries < 80; tries++) {
      const pa = Math.max(3, Math.min(len - 4, want + rng.range(-3, 3)));
      if (Math.abs(pa - barrierA) < 2) continue;
      const row: number[] = [];
      for (let cc = 2; cc < wid - 2; cc++) if (isPath[pa * wid + cc]) row.push(cc);
      if (!row.length || row.length > 4) continue;
      const left = rng.chance(0.5);
      const dist = rng.range(2, 3);
      const tc = left ? row[0]! - dist : row[row.length - 1]! + dist;
      if (tc < 2 || tc >= wid - 2) continue;
      // the line of sight to the path must be clear ground
      let clear = true;
      for (let cc = Math.min(tc, row[0]!); cc <= Math.max(tc, row[row.length - 1]!); cc++) {
        const t = get(pa, cc);
        if (INFO[t]!.solid || INFO[t]!.water || INFO[t]!.ledge) clear = false;
      }
      if (!clear || !open[Y(pa, tc) * m.w + X(pa, tc)] || !claim(pa, tc)) continue;
      if (get(pa, tc) === T.TALL) put(pa, tc, ground);
      // facing: toward the path
      const dir = v ? (left ? 3 : 2) : left ? 0 : 1;
      m.npcs.push({ id: tid, x: X(pa, tc), y: Y(pa, tc), dir, look: 'kid', trainer: tid, sight: dist + row.length });
      return;
    }
  });
  // people who just stand around
  (s.npcs ?? []).forEach((n, i) => {
    for (let tries = 0; tries < 120; tries++) {
      const pa = Math.max(2, Math.min(len - 3, Math.round(((i + 0.5) / (s.npcs!.length + 0.5)) * len) + rng.range(-4, 4)));
      const pc = rng.range(3, wid - 4);
      if (!free(pa, pc) || !nearPath(pa, pc, 2) || !claim(pa, pc)) continue;
      m.npcs.push({ ...n, x: X(pa, pc), y: Y(pa, pc) });
      return;
    }
  });
  // gift bags tucked away from the path
  (s.pickups ?? []).forEach(([item, n], i) => {
    for (let tries = 0; tries < 200; tries++) {
      const pa = rng.range(2, len - 3);
      const pc = rng.range(2, wid - 3);
      if (!free(pa, pc) || nearPath(pa, pc, tries < 120 ? 2 : 0) || !claim(pa, pc)) continue;
      m.pickups.push({ id: `${s.id}_p${i}`, x: X(pa, pc), y: Y(pa, pc), item, n });
      return;
    }
  });
  if (s.sign) {
    for (let aa = 2; aa < 8; aa++) {
      const cc = pathCells.find((p) => p[0] === aa)?.[1];
      if (cc === undefined) continue;
      if (get(aa, cc - 1) === ground && claim(aa, cc - 1)) {
        put(aa, cc - 1, T.SIGN);
        m.signs.push({ x: X(aa, cc - 1), y: Y(aa, cc - 1), text: s.sign });
        break;
      }
    }
  }
  return m;
}

// ------------------------------------------------------------------ caves

export interface CaveSpec {
  id: string;
  name: string;
  w: number;
  h: number;
  biome?: string;
  /** openings on the edges: position along that edge (0..1) */
  gates?: { n?: number; s?: number; e?: number; w?: number };
  /** stairs or holes to other maps, placed in the far corners in order */
  links?: { to: string; tx: number; ty: number; tile?: number }[];
  trainers?: string[];
  pickups?: [string, number?][];
  wild?: WildSlot[];
  music?: TuneId;
  zone?: number;
  dark?: boolean;
  npcs?: Omit<NpcDef, 'x' | 'y'>[];
  /** pools of lava (volcano) or water */
  pools?: number;
  poolTile?: number;
  backdrop?: string;
  /** boulders that need fireworks across the main way */
  boulders?: boolean;
}

export function genCave(s: CaveSpec): MapDef {
  const m = emptyMap(s.id, s.name, s.w, s.h, s.biome ?? 'cave', T.WALL);
  const rng = new Rng(hash(s.id) ^ 0xcafe);
  m.music = s.music ?? 'cave';
  m.zone = s.zone ?? 0;
  m.wild = s.wild;
  m.caveWild = true;
  m.dark = s.dark;
  m.backdrop = s.backdrop ?? m.biome;
  const { w, h } = s;
  const floor = new Uint8Array(w * h);
  // random fill, then smooth into caverns
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) floor[y * w + x] = rng.chance(0.56) ? 1 : 0;
  for (let it = 0; it < 4; it++) {
    const next = floor.slice();
    for (let y = 2; y < h - 2; y++)
      for (let x = 2; x < w - 2; x++) {
        let n = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) n += floor[(y + dy) * w + x + dx]!;
        next[y * w + x] = n >= 5 ? 1 : 0;
      }
    floor.set(next);
  }
  const dig = (x: number, y: number, r = 1): void => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 1 && ny >= 1 && nx < w - 1 && ny < h - 1) floor[ny * w + nx] = 1;
    }
  };
  // the points that must connect
  const pts: [number, number][] = [];
  const g = s.gates ?? {};
  if (g.s !== undefined) {
    const x = Math.round(g.s * (w - 8)) + 4;
    m.gates.s = x;
    for (let y = h - 6; y < h; y++) for (let dx = 0; dx < 2; dx++) floor[y * w + x + dx] = 1;
    pts.push([x, h - 6]);
  }
  if (g.n !== undefined) {
    const x = Math.round(g.n * (w - 8)) + 4;
    m.gates.n = x;
    for (let y = 0; y < 6; y++) for (let dx = 0; dx < 2; dx++) floor[y * w + x + dx] = 1;
    pts.push([x, 5]);
  }
  if (g.w !== undefined) {
    const y = Math.round(g.w * (h - 8)) + 4;
    m.gates.w = y;
    for (let x = 0; x < 6; x++) for (let dy = 0; dy < 2; dy++) floor[(y + dy) * w + x] = 1;
    pts.push([5, y]);
  }
  if (g.e !== undefined) {
    const y = Math.round(g.e * (h - 8)) + 4;
    m.gates.e = y;
    for (let x = w - 6; x < w; x++) for (let dy = 0; dy < 2; dy++) floor[(y + dy) * w + x] = 1;
    pts.push([w - 6, y]);
  }
  const corners: [number, number][] = [[w - 6, 5], [5, h - 6], [5, 5], [w - 6, h - 6], [Math.floor(w / 2), Math.floor(h / 2)]];
  const linkSpots: [number, number][] = [];
  (s.links ?? []).forEach((_l, i) => {
    // take the corner farthest from the first point
    const base = pts[0] ?? [Math.floor(w / 2), h - 6];
    const pick = corners.filter((c) => !linkSpots.some((p) => p[0] === c[0] && p[1] === c[1])).sort((p, q) => Math.hypot(q[0] - base[0], q[1] - base[1]) - Math.hypot(p[0] - base[0], p[1] - base[1]))[i === 0 ? 0 : 1] ?? corners[i]!;
    linkSpots.push(pick);
    pts.push(pick);
  });
  if (pts.length < 2) pts.push([Math.floor(w / 2), Math.floor(h / 2)]);
  // winding corridors between consecutive points, plus one loop back
  const connect = (p: [number, number], q: [number, number]): void => {
    let [x, y] = p;
    let guard = 0;
    while ((x !== q[0] || y !== q[1]) && guard++ < 2000) {
      dig(x, y, 1);
      const dx = Math.sign(q[0] - x);
      const dy = Math.sign(q[1] - y);
      if (rng.chance(0.25)) {
        // wander sideways a little
        if (rng.chance(0.5)) x = Math.max(3, Math.min(w - 4, x + rng.range(-1, 1)));
        else y = Math.max(3, Math.min(h - 4, y + rng.range(-1, 1)));
      } else if (dx !== 0 && (dy === 0 || rng.chance(0.5))) x += dx;
      else y += dy;
    }
    dig(q[0], q[1], 1);
  };
  for (let i = 0; i + 1 < pts.length; i++) connect(pts[i]!, pts[i + 1]!);
  if (pts.length > 2) connect(pts[pts.length - 1]!, pts[0]!);
  for (let i = 0; i < w * h; i++) m.tiles[i] = floor[i] ? T.CAVE : T.WALL;
  const start = pts[0]!;
  let open = reach(m, start[0], start[1]);
  // anything not connected to the start becomes rock again
  for (let i = 0; i < w * h; i++) if (m.tiles[i] === T.CAVE && !open[i]) m.tiles[i] = T.WALL;
  // links
  (s.links ?? []).forEach((l, i) => {
    const [x, y] = linkSpots[i]!;
    setTile(m, x, y, l.tile ?? T.STAIRS);
    m.warps.push({ x, y, to: l.to, tx: l.tx, ty: l.ty });
  });
  // pools
  for (let i = 0; i < (s.pools ?? 0); i++) {
    const px = rng.range(5, w - 6);
    const py = rng.range(5, h - 6);
    const r = rng.range(1, 2);
    const cells: number[] = [];
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + 1 && tileAt(m, px + dx, py + dy) === T.CAVE) cells.push((py + dy) * w + px + dx);
    const before = cells.map((c) => m.tiles[c]!);
    for (const c of cells) m.tiles[c] = s.poolTile ?? T.WATER;
    // never cut the cave in two
    const o2 = reach(m, start[0], start[1]);
    let broke = false;
    for (const p of pts) if (!o2[p[1] * w + p[0]] && tileAt(m, p[0], p[1]) !== (s.poolTile ?? T.WATER)) broke = true;
    for (let k = 0; k < w * h && !broke; k++) if (open[k] && m.tiles[k] === T.CAVE && !o2[k]) broke = true;
    if (broke) cells.forEach((c, k) => (m.tiles[c] = before[k]!));
  }
  open = reach(m, start[0], start[1]);
  const spots: [number, number][] = [];
  for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) if (open[y * w + x] && m.tiles[y * w + x] === T.CAVE) spots.push([x, y]);
  rng.shuffle(spots);
  const far = (x: number, y: number, d: number): boolean => {
    for (const p of pts) if (Math.abs(p[0] - x) + Math.abs(p[1] - y) < d) return false;
    for (const n of m.npcs) if (Math.abs(n.x - x) + Math.abs(n.y - y) < 5) return false;
    for (const p of m.pickups) if (Math.abs(p.x - x) + Math.abs(p.y - y) < 3) return false;
    return true;
  };
  // rocks for texture (only where they cannot block a corridor: all eight neighbours open)
  let rocks = Math.floor((w * h) / 90);
  for (const [x, y] of spots) {
    if (rocks <= 0) break;
    let n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (tileAt(m, x + dx, y + dy) === T.CAVE) n++;
    if (n === 9 && far(x, y, 4)) {
      setTile(m, x, y, T.ROCK);
      rocks--;
    }
  }
  open = reach(m, start[0], start[1]);
  for (const tid of s.trainers ?? []) {
    const p = spots.find(([x, y]) => open[y * w + x] && tileAt(m, x, y) === T.CAVE && far(x, y, 6));
    if (!p) break;
    // face the longest open run
    let best = 0;
    let dir = 0;
    ([[0, 1], [0, -1], [-1, 0], [1, 0]] as [number, number][]).forEach(([dx, dy], d) => {
      let n = 0;
      while (n < 5 && tileAt(m, p[0] + dx * (n + 1), p[1] + dy * (n + 1)) === T.CAVE) n++;
      if (n > best) {
        best = n;
        dir = d;
      }
    });
    m.npcs.push({ id: tid, x: p[0], y: p[1], dir, look: 'kid', trainer: tid, sight: Math.max(2, Math.min(4, best)) });
  }
  for (const n of s.npcs ?? []) {
    const p = spots.find(([x, y]) => open[y * w + x] && tileAt(m, x, y) === T.CAVE && far(x, y, 4));
    if (p) m.npcs.push({ ...n, x: p[0], y: p[1] });
  }
  (s.pickups ?? []).forEach(([item, n], i) => {
    const p = spots.find(([x, y]) => open[y * w + x] && tileAt(m, x, y) === T.CAVE && far(x, y, 5));
    if (p) m.pickups.push({ id: `${s.id}_p${i}`, x: p[0], y: p[1], item, n });
  });
  if (s.boulders) {
    // plug a pinch point on the way between the first two points with boulders
    const [p, q] = [pts[0]!, pts[1]!];
    const mx = Math.round((p[0] + q[0]) / 2);
    const my = Math.round((p[1] + q[1]) / 2);
    let done = false;
    for (let r = 0; r < 8 && !done; r++)
      for (const [x, y] of spots) {
        if (done || Math.abs(x - mx) + Math.abs(y - my) > r + 2) continue;
        const save = m.tiles[y * w + x]!;
        if (save !== T.CAVE || m.npcs.some((n) => n.x === x && n.y === y) || m.pickups.some((pk) => pk.x === x && pk.y === y)) continue;
        setTile(m, x, y, T.BOULDER);
        const o2 = reach(m, p[0], p[1]);
        if (!o2[q[1] * w + q[0]]) {
          // this tile alone cuts the path: the boulder stays, and it must be passable with fireworks
          done = true;
        } else setTile(m, x, y, save);
      }
  }
  return m;
}

// ------------------------------------------------------------------ towns

export interface TownSpec {
  id: string;
  name: string;
  biome: string;
  w?: number;
  h?: number;
  /** buildings in order; the first ones get the best spots on the main street */
  buildings: { kind: string; to?: string; script?: string; sign?: string; signNuz?: string }[];
  exits: { n?: boolean; s?: boolean; e?: boolean; w?: boolean };
  npcs?: Omit<NpcDef, 'x' | 'y'>[];
  music?: TuneId;
  zone?: number;
  sign?: string;
  pickups?: [string, number?][];
  /** a pond in a corner */
  pond?: boolean;
  /** Soullocke only (MapDef.soul): a patch of tall grass, [x, y, w, h], and the wild Nixies in it */
  soulGrass?: { at: [number, number, number, number]; wild: WildSlot[] };
}

export function genTown(s: TownSpec): MapDef {
  const w = s.w ?? 34;
  const h = s.h ?? 28;
  const m = emptyMap(s.id, s.name, w, h, s.biome, T.GRASS);
  const rng = new Rng(hash(s.id) ^ 0x7077);
  m.music = s.music ?? 'town';
  m.zone = s.zone ?? 0;
  const ground = s.biome === 'desert' || s.biome === 'beach' ? T.SAND : s.biome === 'snow' ? T.SNOW : T.GRASS;
  const road = s.biome === 'city' ? T.PAVE : T.PATH;
  const solidT = s.biome === 'desert' ? T.ROCK : T.TREE;
  m.tiles.fill(ground);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) setTile(m, x, y, solidT);
  const cx = Math.floor(w / 2) - 1;
  const upY = 10;
  const lowY = 19;
  const hline = (y: number, x0: number, x1: number): void => {
    for (let x = x0; x <= x1; x++) {
      setTile(m, x, y, road);
      setTile(m, x, y + 1, road);
    }
  };
  const vline = (x: number, y0: number, y1: number): void => {
    for (let y = y0; y <= y1; y++) {
      setTile(m, x, y, road);
      setTile(m, x + 1, y, road);
    }
  };
  hline(upY, s.exits.w ? 0 : 4, s.exits.e ? w - 1 : w - 5);
  hline(lowY, 4, w - 5);
  vline(cx, s.exits.n ? 0 : upY, s.exits.s ? h - 1 : lowY + 1);
  vline(4, upY, lowY + 1);
  vline(w - 6, upY, lowY + 1);
  if (s.exits.n) m.gates.n = cx;
  if (s.exits.s) m.gates.s = cx;
  if (s.exits.w) m.gates.w = upY;
  if (s.exits.e) m.gates.e = upY;
  // building slots: along the top of each street, left and right of the middle road
  const rows = [upY, lowY];
  const cursor: Record<string, number> = { '0L': cx - 2, '0R': cx + 4, '1L': cx - 2, '1R': cx + 4 };
  s.buildings.forEach((b, i) => {
    const k = BUILDINGS[b.kind] ?? BUILDINGS.house!;
    const order = ['0L', '0R', '1L', '1R'];
    for (let t = 0; t < 4; t++) {
      const slot = order[(i + t) % 4]!;
      const row = rows[Number(slot[0])]!;
      const left = slot[1] === 'L';
      let x = left ? cursor[slot]! - k.w : cursor[slot]!;
      const y = row - k.h;
      if (x < 3 || x + k.w > w - 3 || y < 3) continue;
      // keep clear of the side roads
      if (left && x <= 6 && x + k.w > 4) x = 7 > cursor[slot]! - k.w ? x : x;
      if (left) cursor[slot] = x - 2;
      else cursor[slot] = x + k.w + 2;
      for (let yy = 0; yy < k.h; yy++) for (let xx = 0; xx < k.w; xx++) setTile(m, x + xx, y + yy, ground);
      m.buildings.push({ kind: b.kind, x, y, to: b.to, script: b.script });
      if (b.sign) {
        const sx = x + k.door + (k.door + 1 < k.w ? 1 : -1);
        if (tileAt(m, sx, row) === road) {
          // signs stand on the verge, not the road
        }
        const sy = row - 1;
        void sy;
        m.signs.push({ x: x + k.door, y: y + k.h - 1, text: b.sign, ...(b.signNuz ? { nuz: b.signNuz } : {}) });
      }
      return;
    }
  });
  // trees, flowers and fences on the free ground
  const blocked = (x: number, y: number): boolean => m.buildings.some((b) => {
    const k = BUILDINGS[b.kind]!;
    return x >= b.x - 1 && x <= b.x + k.w && y >= b.y - 1 && y <= b.y + k.h;
  });
  for (let i = 0; i < (w * h) / 22; i++) {
    const x = rng.range(3, w - 4);
    const y = rng.range(3, h - 4);
    if (tileAt(m, x, y) !== ground || blocked(x, y)) continue;
    let nearRoad = false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]) if (tileAt(m, x + dx, y + dy) === road) nearRoad = true;
    if (nearRoad) {
      if (rng.chance(0.3) && ground === T.GRASS) setTile(m, x, y, T.FLOWER);
      continue;
    }
    setTile(m, x, y, rng.chance(0.5) ? solidT : ground === T.GRASS ? T.FLOWER : ground);
  }
  if (s.pond) for (let y = h - 7; y < h - 3; y++) for (let x = w - 12; x < w - 7; x++) if (tileAt(m, x, y) !== road && !blocked(x, y) && y > lowY + 2) setTile(m, x, y, T.WATER);
  if (s.sign) {
    const sx = cx - 1;
    const sy = s.exits.s ? lowY + 3 : upY - 1;
    if (!blocked(sx, sy)) {
      setTile(m, sx, sy, T.SIGN);
      m.signs.push({ x: sx, y: sy, text: s.sign });
    }
  }
  const start: [number, number] = [cx, upY];
  const open = reach(m, start[0], start[1]);
  const spots: [number, number][] = [];
  for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
    if (!open[y * w + x]) continue;
    const t = tileAt(m, x, y);
    if (t !== road && t !== ground) continue;
    // not in a doorway or the middle of a gate
    if (m.buildings.some((b) => x === b.x + BUILDINGS[b.kind]!.door && y >= b.y + BUILDINGS[b.kind]!.h && y <= b.y + BUILDINGS[b.kind]!.h + 1)) continue;
    if ((x === cx || x === cx + 1) && (y < upY || y > lowY + 1)) continue;
    spots.push([x, y]);
  }
  rng.shuffle(spots);
  const used: [number, number][] = [];
  const takeSpot = (onRoad: boolean): [number, number] | undefined => {
    const i = spots.findIndex(([x, y]) => (tileAt(m, x, y) === road) === onRoad && !used.some((u) => Math.abs(u[0] - x) + Math.abs(u[1] - y) < 4));
    if (i < 0) return undefined;
    const p = spots.splice(i, 1)[0]!;
    used.push(p);
    return p;
  };
  for (const n of s.npcs ?? []) {
    const p = takeSpot(!n.wander) ?? takeSpot(true) ?? takeSpot(false);
    if (p) m.npcs.push({ ...n, x: p[0], y: p[1] });
  }
  (s.pickups ?? []).forEach(([item, n], i) => {
    const p = takeSpot(false);
    if (p) m.pickups.push({ id: `${s.id}_p${i}`, x: p[0], y: p[1], item, n });
  });
  if (s.soulGrass) {
    // only ever on open lawn (tests/unit/world.test.ts holds every patch to that)
    const [gx, gy, gw, gh] = s.soulGrass.at;
    const grass: number[] = [];
    for (let y = gy; y < gy + gh; y++) for (let x = gx; x < gx + gw; x++) if (tileAt(m, x, y) === T.GRASS || tileAt(m, x, y) === T.FLOWER) grass.push(y * w + x);
    m.soul = { grass, wild: s.soulGrass.wild };
  }
  return m;
}

// ------------------------------------------------------------------ rooms

const ROOM_KEY: Record<string, number> = {
  '#': T.IWALL, '.': -1, W: T.WINDOW, C: T.COUNTER, T: T.TABLE, r: T.RUG, M: T.MAT, B: T.BED, P: T.PLANT, S: T.SHELF, V: T.TV, G: T.PEN, H: T.HEALER,
  c: T.CHAIR, D: T.DESK, X: T.MACHINE, U: T.STATUE, t: T.TILE, s: T.STAIRS, K: T.CRATE, o: T.STOOL, L: T.LAMP, p: T.PODIUM, k: T.CARPET, ' ': T.VOID, f: T.FLOOR, O: T.HOLE, b: T.BLOCK, w: T.WATER, N: T.NEST, Q: T.CLOCK,
};

export interface RoomSpec {
  id: string;
  name: string;
  rows: string[];
  /** the room as it is in a Nuzlocke (MapDef.nuz): the same size, with other furniture */
  nuzRows?: string[];
  biome?: string;
  /** where the exit mat leads */
  exit?: { to: string; x: number; y: number };
  npcs?: NpcDef[];
  music?: TuneId;
  zone?: number;
  /** stairs and other links: char position -> destination */
  links?: { x: number; y: number; to: string; tx: number; ty: number }[];
  pickups?: [string, number, number, number?][];
  backdrop?: string;
}

export function genRoom(s: RoomSpec): MapDef {
  const h = s.rows.length;
  const w = Math.max(...s.rows.map((r) => r.length));
  const biome = s.biome ?? 'indoor';
  const base = biome === 'office' ? T.TILE : biome === 'league' ? T.CARPET : biome === 'cave' ? T.CAVE : T.FLOOR;
  const m = emptyMap(s.id, s.name, w, h, biome, T.VOID);
  m.indoor = true;
  m.music = s.music ?? 'town';
  m.zone = s.zone ?? 0;
  m.backdrop = s.backdrop ?? 'indoor';
  for (let y = 0; y < h; y++) {
    const row = s.rows[y]!.padEnd(w, ' ');
    for (let x = 0; x < w; x++) {
      const k = ROOM_KEY[row[x]!];
      setTile(m, x, y, k === undefined || k === -1 ? base : k);
      if (row[x] === 'M' && s.exit) m.warps.push({ x, y, to: s.exit.to, tx: s.exit.x, ty: s.exit.y, dir: 0 });
    }
  }
  if (s.nuzRows) {
    m.nuz = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = ROOM_KEY[s.nuzRows[y]!.padEnd(w, ' ')[x]!];
      const t = k === undefined || k === -1 ? base : k;
      if (t !== tileAt(m, x, y)) m.nuz.push([y * w + x, t]);
    }
  }
  for (const l of s.links ?? []) m.warps.push({ x: l.x, y: l.y, to: l.to, tx: l.tx, ty: l.ty });
  m.npcs = (s.npcs ?? []).map((n) => ({ ...n }));
  (s.pickups ?? []).forEach(([item, x, y, n], i) => m.pickups.push({ id: `${s.id}_p${i}`, x, y, item, n }));
  return m;
}
