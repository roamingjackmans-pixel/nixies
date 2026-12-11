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
  /** the old tight labyrinth (corridors two wide that wander): Mulchwood. Numbered routes are roomier (2026-12-06) */
  tight?: boolean;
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

// ------------------------------------------------------------------ routes as labyrinths (2026-12-04)
// The owner's rule: the road between two towns is something you work your way through, narrow and planned. A route is
// a maze of corridors between walls two tiles thick, cut into sections that join at one gap each. Most of its tamers
// stand in a nook beside such a gap, backs to the wall, so nobody gets by unseen; and at least two sections open with
// a patch of tall grass that fills the corridor. The water route (Route 6) is still a lake.
// 2026-12-06: the numbered routes have corridors three wide that wander less and loop more; Mulchwood keeps the tight
// maze of corridors two wide. The end of every dead end holds an item, now and then one hidden on the ground.

/** cells of the maze: a cell is an S x S room; between two cells is a wall 2 thick, or a gap S wide */
interface Cell {
  i: number;
  j: number;
  /** open toward: 0 next across (+i), 1 next along (+j), 2 back across (-i), 3 back along (-j) */
  open: boolean[];
  section: number;
  clearing?: number;
  grass?: boolean;
}

/** a person's facing (0 down, 1 up, 2 left, 3 right) as a step */
const DX = [0, 0, -1, 1];
const DY = [1, -1, 0, 0];

/** what lies at the end of a dead end, by stage of the journey (zones 1-3, 4-6, 7-9): [item, how many] */
const LOOT: { open: [string, number?][]; hidden: [string, number?][] }[] = [
  {
    open: [['juicebox'], ['juicebox'], ['snack', 2], ['goodsnack'], ['antacid'], ['loosechange'], ['juicebox', 2]],
    hidden: [['smoothie'], ['goodsnack', 2], ['shinyrock'], ['chewtoy'], ['freesample']],
  },
  {
    open: [['smoothie'], ['smoothie'], ['goodsnack', 2], ['fancysnack'], ['antacid', 2], ['shinyrock'], ['midnightsnack'], ['comfortfood']],
    hidden: [['proteinshake'], ['smellingsalts'], ['fancysnack', 2], ['giftcard'], ['chewtoy'], ['theusual']],
  },
  {
    open: [['proteinshake'], ['smoothie', 2], ['fancysnack', 2], ['smellingsalts'], ['shinyrock', 2], ['comfortfood', 2]],
    hidden: [['brunch'], ['espresso'], ['giftcard'], ['birthdaycake'], ['gummyhp'], ['gummyspe']],
  },
];

function genMazeRoute(s: RouteSpec): MapDef {
  /** how wide a corridor is, and the pitch from one cell to the next (a wall two thick between) */
  const S = s.tight ? 2 : 3;
  const P = S + 2;
  const C = Math.max(3, Math.floor(((s.wid ?? 24) - 4) / P));
  const wid = C * P + 4;
  // 30% longer than the open fields they were
  const R = Math.max(9, Math.round((s.len * 1.3) / P));
  const len = R * P + 1;
  const v = s.orient === 'v';
  const w = v ? wid : len;
  const h = v ? len : wid;
  const m = emptyMap(s.id, s.name, w, h, s.biome, T.GRASS);
  const rng = new Rng(hash(s.id) ^ 0x3a2e);
  m.music = s.music ?? 'route';
  m.zone = s.zone ?? 0;
  m.wild = s.wild;
  m.waterWild = s.waterWild;
  m.dark = s.dark;
  m.backdrop = s.backdrop ?? s.biome;
  const ground = s.biome === 'cave' || s.biome === 'icecave' ? T.CAVE : s.biome === 'desert' || s.biome === 'beach' ? T.SAND : s.biome === 'snow' ? T.SNOW : T.GRASS;
  const solidT = s.biome === 'cave' || s.biome === 'icecave' ? T.WALL : s.biome === 'desert' ? T.ROCK : T.TREE;
  const X = (a: number, c: number): number => (v ? c : a);
  const Y = (a: number, c: number): number => (v ? len - 1 - a : c);
  const put = (a: number, c: number, t: number): void => setTile(m, X(a, c), Y(a, c), t);
  const get = (a: number, c: number): number => tileAt(m, X(a, c), Y(a, c));
  // walls everywhere, a few rocks among the trees
  for (let a = 0; a < len; a++) for (let c = 0; c < wid; c++) put(a, c, solidT === T.TREE && rng.chance(0.12) ? T.ROCK : solidT);
  const dig = (a: number, c: number, t: number = ground): void => {
    if (a >= 0 && a < len && c >= 2 && c < wid - 2) put(a, c, t);
  };
  // a cell's two columns across and two rows along
  const ca = (j: number): number => P * j + 1;
  const cc = (i: number): number => P * i + 3;
  const cells: Cell[][] = [];
  for (let i = 0; i < C; i++) {
    cells.push([]);
    for (let j = 0; j < R; j++) cells[i]!.push({ i, j, open: [false, false, false, false], section: 0 });
  }
  const cell = (i: number, j: number): Cell | undefined => cells[i]?.[j];
  const DI = [1, 0, -1, 0];
  const DJ = [0, 1, 0, -1];
  const link = (a: Cell, d: number): void => {
    const b = cell(a.i + DI[d]!, a.j + DJ[d]!);
    if (!b) return;
    a.open[d] = true;
    b.open[(d + 2) % 4] = true;
  };

  // ---- sections, and what holds each gap between two of them
  const list = s.trainers ?? [];
  const special = list.filter((t) => !/_\d+$/.test(t));
  const plain = list.filter((t) => /_\d+$/.test(t));
  let mand = Math.min(list.length, Math.max(special.length, Math.ceil(list.length * 0.6)));
  const gapsWanted = mand + (s.barrier ? 1 : 0);
  const K = Math.max(3, Math.min(Math.floor(R / 2), gapsWanted + 1));
  mand = Math.min(mand, K - 1 - (s.barrier ? 1 : 0));
  const bounds: number[] = [];
  for (let k = 0; k <= K; k++) bounds.push(Math.round((k * R) / K));
  const secOf = (j: number): number => {
    for (let k = 0; k < K; k++) if (j < bounds[k + 1]!) return k;
    return K - 1;
  };
  for (const col of cells) for (const c of col) c.section = secOf(c.j);

  // ---- a maze in each section: a random tree of corridors that wanders across more than along, then a few loops
  const startI = rng.int(C);
  let entry = startI;
  const gapCols: number[] = [];
  for (let k = 0; k < K; k++) {
    const j0 = bounds[k]!;
    const j1 = bounds[k + 1]!;
    const seen = new Set<Cell>();
    const stack: Cell[] = [cell(entry, j0)!];
    seen.add(stack[0]!);
    while (stack.length) {
      const cur = stack[stack.length - 1]!;
      const opts: [number, number][] = [];
      for (let d = 0; d < 4; d++) {
        const n = cell(cur.i + DI[d]!, cur.j + DJ[d]!);
        if (!n || n.j < j0 || n.j >= j1 || seen.has(n)) continue;
        // the tight maze wanders across; the roomy one heads on more often than not
        opts.push([d, d % 2 === 0 ? (s.tight ? 1.6 : 1) : s.tight ? 1 : 1.5]);
      }
      if (!opts.length) {
        stack.pop();
        continue;
      }
      const d = rng.weighted(opts, (o) => o[1])[0];
      const n = cell(cur.i + DI[d]!, cur.j + DJ[d]!)!;
      link(cur, d);
      seen.add(n);
      stack.push(n);
    }
    // a loop here and there, so a wrong turn is not always a long walk back
    for (let j = j0; j < j1; j++)
      for (let i = 0; i < C; i++) {
        const c = cell(i, j)!;
        if (i + 1 < C && !c.open[0] && rng.chance(s.tight ? 0.1 : 0.22)) link(c, 0);
        if (j + 1 < j1 && !c.open[1] && rng.chance(s.tight ? 0.08 : 0.18)) link(c, 1);
      }
    if (k < K - 1) {
      // the one gap to the next section
      const out = rng.int(C);
      link(cell(out, j1 - 1)!, 1);
      gapCols.push(out);
      entry = out;
    }
  }
  const endI = rng.int(C);

  // ---- clearings: four cells opened into one room, for ponds, grass and doors
  let nClear = 0;
  const clearAt = (i: number, j: number): boolean => {
    if (i < 0 || j < 0 || i + 1 >= C || j + 1 >= R) return false;
    const block = [cell(i, j)!, cell(i + 1, j)!, cell(i, j + 1)!, cell(i + 1, j + 1)!];
    if (block.some((c) => c.clearing !== undefined || c.section !== block[0]!.section)) return false;
    nClear++;
    for (const c of block) c.clearing = nClear;
    link(block[0]!, 0);
    link(block[0]!, 1);
    link(block[3]!, 2);
    link(block[3]!, 3);
    return true;
  };
  const clearings = new Map<number, [number, number]>();
  const wantClear = (s.doors?.length ?? 0) + (s.water ?? 0) + Math.round(K / 2);
  for (const d of s.doors ?? []) {
    const j = Math.max(0, Math.min(R - 2, Math.round(R * d.at)));
    for (let t = 0; t < 30; t++) {
      const i = rng.int(C - 1);
      const jj = Math.max(0, Math.min(R - 2, j + rng.range(-2, 2)));
      if (clearAt(i, jj)) {
        clearings.set(nClear, [i, jj]);
        break;
      }
    }
  }
  for (let t = 0; t < 60 && nClear < wantClear; t++) {
    const i = rng.int(C - 1);
    const j = rng.int(R - 1);
    if (clearAt(i, j)) clearings.set(nClear, [i, j]);
  }

  // ---- carve it all
  for (const col of cells)
    for (const c of col) {
      for (let x = 0; x < S; x++) for (let y = 0; y < S; y++) dig(ca(c.j) + y, cc(c.i) + x);
      if (c.open[0]) for (let x = S; x < P; x++) for (let y = 0; y < S; y++) dig(ca(c.j) + y, cc(c.i) + x);
      if (c.open[1]) for (let x = 0; x < S; x++) for (let y = S; y < P; y++) dig(ca(c.j) + y, cc(c.i) + x);
    }
  /** a clearing: two cells and the wall between, each way */
  const Q = 2 * S + 2;
  for (const [i, j] of clearings.values()) for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) dig(ca(j) + y, cc(i) + x);
  // in and out at the two ends: two wide, as the towns' gates are
  for (let x = 0; x < 2; x++) {
    dig(0, cc(startI) + x);
    for (let a = ca(R - 1) + S; a < len; a++) dig(a, cc(endI) + x);
  }
  const startC = cc(startI);
  const endC = cc(endI);
  if (v) {
    m.gates.s = startC;
    m.gates.n = endC;
  } else {
    m.gates.w = startC;
    m.gates.e = endC;
  }

  // ---- what stands in each gap: the barrier, a tamer, or nothing
  const gaps = gapCols.map((i, k) => ({ i, j: bounds[k + 1]! - 1, k }));
  const barrierGap = s.barrier ? gaps.reduce((best, g) => (Math.abs(g.j / R - s.barrier!.at) < Math.abs(best.j / R - s.barrier!.at) ? g : best), gaps[0]!) : null;
  if (s.barrier && barrierGap) for (let x = 0; x < S; x++) dig(ca(barrierGap.j) + S, cc(barrierGap.i) + x, s.barrier.tile);
  const taken = new Set<number>();
  const claim = (a: number, c: number): boolean => {
    const key = a * wid + c;
    if (taken.has(key)) return false;
    taken.add(key);
    return true;
  };
  const tamerGaps = gaps.filter((g) => g !== barrierGap);
  // spread the tamers over the gaps, the route's own people first and the rival (or Synergy) at the far end
  const pickGaps: typeof gaps = [];
  for (let n = 0; n < mand; n++) pickGaps.push(tamerGaps[Math.round(((n + 0.5) * tamerGaps.length) / mand - 0.5)]!);
  const mandList = [...plain.slice(0, mand - special.length), ...special].slice(0, mand);
  const optional = list.filter((t) => !mandList.includes(t));
  const placeTamer = (tid: string, a: number, cLane: number, side: number, sight: number): boolean => {
    // side -1: the nook is in the wall before the lanes (smaller c), facing across them; 1: after
    const tc = side < 0 ? cLane - 1 : cLane + S;
    if (tc < 2 || tc >= wid - 2 || !claim(a, tc)) return false;
    dig(a, tc);
    const dir = v ? (side < 0 ? 3 : 2) : side < 0 ? 0 : 1;
    m.npcs.push({ id: tid, x: X(a, tc), y: Y(a, tc), dir, look: 'kid', trainer: tid, sight });
    return true;
  };
  mandList.forEach((tid, n) => {
    const g = pickGaps[n];
    if (!g) return;
    // in the wall beside the gap's first row: whoever comes through has to cross the line it looks along
    const a = ca(g.j) + S;
    const side = rng.chance(0.5) ? -1 : 1;
    if (!placeTamer(tid, a, cc(g.i), side, S)) placeTamer(tid, a, cc(g.i), -side, S);
  });
  // the rest stand in corridors that run straight, with a nook beside them
  const straight = cells.flat().filter((c) => c.clearing === undefined && c.j > 0 && c.j < R - 1 && ((c.open[0] && c.open[2] && !c.open[1] && !c.open[3]) || (c.open[1] && c.open[3] && !c.open[0] && !c.open[2])));
  rng.shuffle(straight);
  for (const tid of optional) {
    let placed = false;
    for (const c of straight) {
      if (placed) break;
      if (c.open[1]) placed = placeTamer(tid, ca(c.j), cc(c.i), rng.chance(0.5) ? -1 : 1, S);
      else {
        // a corridor across: the nook is in the wall along, before or after it
        const side = rng.chance(0.5) ? -1 : 1;
        const a = side < 0 ? ca(c.j) - 1 : ca(c.j) + S;
        if (!claim(a, cc(c.i))) continue;
        dig(a, cc(c.i));
        m.npcs.push({ id: tid, x: X(a, cc(c.i)), y: Y(a, cc(c.i)), dir: v ? (side < 0 ? 1 : 0) : side < 0 ? 3 : 2, look: 'kid', trainer: tid, sight: S });
        placed = true;
      }
      if (placed) straight.splice(straight.indexOf(c), 1);
    }
  }

  // ---- tall grass: whole corridors you have to wade through, and patches you may
  const grass = s.grass ?? 0.6;
  const fillCell = (c: Cell, withGapBelow: boolean): void => {
    for (let x = 0; x < S; x++) {
      for (let y = 0; y < S; y++) if (get(ca(c.j) + y, cc(c.i) + x) === ground) put(ca(c.j) + y, cc(c.i) + x, T.TALL);
      if (withGapBelow && get(ca(c.j) - 1, cc(c.i) + x) === ground) put(ca(c.j) - 1, cc(c.i) + x, T.TALL);
    }
    c.grass = true;
  };
  /** grass the whole width of the gap between two linked cells */
  const fillGap = (c: Cell, d: number): void => {
    for (let x = 0; x < S; x++)
      for (let y = 0; y < 2; y++) {
        const a = d === 1 ? ca(c.j) + S + y : d === 3 ? ca(c.j) - 2 + y : ca(c.j) + x;
        const col = d === 0 ? cc(c.i) + S + y : d === 2 ? cc(c.i) - 2 + y : cc(c.i) + x;
        if (get(a, col) === ground) put(a, col, T.TALL);
      }
  };
  /** a run of grass: this cell and on along the corridor for up to n cells, the gaps between them too */
  const fillRun = (c: Cell, n: number, withGapBelow: boolean): void => {
    fillCell(c, withGapBelow);
    let cur = c;
    for (let k = 1; k < n; k++) {
      const ways = [0, 1, 2, 3].filter((d) => {
        const nb = cell(cur.i + DI[d]!, cur.j + DJ[d]!);
        return cur.open[d] && nb && !nb.grass && nb.clearing === undefined && nb.section === c.section && nb.j > 0;
      });
      if (!ways.length) break;
      const d = rng.pick(ways);
      fillGap(cur, d);
      cur = cell(cur.i + DI[d]!, cur.j + DJ[d]!)!;
      fillCell(cur, false);
    }
  };
  // the first cell of a section is the only way on: grass from there on along the corridor cannot be walked round
  const firsts = gaps.map((g) => cell(g.i, g.j + 1)!).filter((c) => c.clearing === undefined);
  rng.shuffle(firsts);
  const mustGrass = Math.min(firsts.length, Math.max(2, Math.round(firsts.length * Math.min(1, grass))));
  for (const c of firsts.slice(0, mustGrass)) fillRun(c, rng.range(2, 4), true);
  for (const c of cells.flat()) if (!c.grass && c.clearing === undefined && c.j > 0 && rng.chance(0.1 * grass)) fillRun(c, rng.range(2, 4), false);

  // ---- clearings: a door, a pond, or a meadow of grass
  const doors = [...(s.doors ?? [])];
  let ponds = s.water ?? 0;
  for (const [id, [i, j]] of clearings) {
    const a0 = ca(j);
    const c0 = cc(i);
    const d = id <= (s.doors?.length ?? 0) ? doors.shift() : undefined;
    if (d) {
      const kind = d.kind ?? 'cavedoor';
      const k = BUILDINGS[kind];
      const bw = k?.w ?? 2;
      const bh = k?.h ?? 2;
      // in the middle of the far side of the clearing, door toward the near side
      const xs = [X(a0, c0), X(a0 + Q - 1, c0 + Q - 1)];
      const ys = [Y(a0, c0), Y(a0 + Q - 1, c0 + Q - 1)];
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      const bx = minX + Math.max(1, Math.floor((Q - bw) / 2));
      const by = minY;
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) setTile(m, bx + x, by + y, ground);
      m.buildings.push({ kind, x: bx, y: by, to: d.to, script: d.script });
      continue;
    }
    if (ponds > 0) {
      ponds--;
      for (let y = Q / 2 - 1; y <= Q / 2; y++) for (let x = 1; x < Q - 1; x++) put(a0 + y, c0 + x, T.WATER);
      continue;
    }
    if (rng.chance(Math.min(0.9, grass))) for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) if (get(a0 + y, c0 + x) === ground && rng.chance(0.85)) put(a0 + y, c0 + x, T.TALL);
  }

  // ---- ledges: one-way hops back toward the start, through a wall between two cells (only on north-south routes)
  if (v) {
    const walls = cells.flat().filter((c) => c.j + 1 < R && !c.open[1] && c.clearing === undefined);
    rng.shuffle(walls);
    const cols = Array.from({ length: S }, (_, x) => x);
    const ledgeOk = (c: Cell): boolean => cols.every((x) => !taken.has((ca(c.j) + S + 1) * wid + cc(c.i) + x) && !taken.has((ca(c.j) + S) * wid + cc(c.i) + x));
    for (const c of walls.filter(ledgeOk).slice(0, s.ledges ?? 0))
      for (const x of cols) {
        put(ca(c.j) + S + 1, cc(c.i) + x, T.LEDGE);
        put(ca(c.j) + S, cc(c.i) + x, get(ca(c.j), cc(c.i) + x) === T.TALL ? T.TALL : ground);
      }
  }

  // ---- the way through, for the people and gift bags placed below
  const startX = X(0, startC);
  const startY = Y(0, startC);
  const isPath = new Uint8Array(len * wid);
  {
    const through: number[] = [T.BAMBOO, T.BOULDER, T.TALL];
    const prev = new Int32Array(m.w * m.h).fill(-1);
    const q = [startY * m.w + startX];
    prev[q[0]!] = q[0]!;
    const goal = Y(len - 1, endC) * m.w + X(len - 1, endC);
    for (let h2 = 0; h2 < q.length; h2++) {
      const p = q[h2]!;
      if (p === goal) break;
      const px = p % m.w;
      const py = Math.floor(p / m.w);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]) {
        const nx = px + dx;
        const ny = py + dy;
        if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
        const k2 = ny * m.w + nx;
        if (prev[k2] !== -1) continue;
        const t = tileAt(m, nx, ny);
        if ((INFO[t]!.solid || INFO[t]!.water || INFO[t]!.ledge) && !through.includes(t)) continue;
        prev[k2] = p;
        q.push(k2);
      }
    }
    for (let p = goal; prev[p] !== -1 && prev[p] !== p; p = prev[p]!) {
      const x = p % m.w;
      const y = Math.floor(p / m.w);
      const a = v ? len - 1 - y : x;
      const c = v ? x : y;
      isPath[a * wid + c] = 1;
    }
  }
  const nearPath = (aa: number, c: number, d: number): boolean => {
    for (let i = -d; i <= d; i++)
      for (let j = -d; j <= d; j++) {
        const pa = aa + i;
        const pc = c + j;
        if (pa >= 0 && pa < len && pc >= 0 && pc < wid && isPath[pa * wid + pc]) return true;
      }
    return false;
  };
  const open = reach(m, startX, startY, [T.BAMBOO, T.BOULDER, T.WATER]);
  const free = (aa: number, c: number): boolean => {
    const t = get(aa, c);
    return (t === ground || t === T.FLOWER) && !isPath[aa * wid + c] && !!open[Y(aa, c) * m.w + X(aa, c)] && !m.npcs.some((n) => n.x === X(aa, c) && n.y === Y(aa, c));
  };
  // a few flowers on open ground
  for (let i = 0; i < (len * wid) / 90; i++) {
    const fa = rng.range(1, len - 2);
    const fc = rng.range(2, wid - 3);
    if (ground === T.GRASS && get(fa, fc) === T.GRASS && !isPath[fa * wid + fc]) put(fa, fc, T.FLOWER);
  }
  // nobody stands right beside a tamer (a tamer in a nook has one way to be reached) or where a tamer looks
  const keepClear = new Set<number>();
  for (const n of m.npcs) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]) keepClear.add((n.y + dy) * m.w + n.x + dx);
    for (let k = 1; k <= (n.sight ?? 0); k++) keepClear.add((n.y + DY[n.dir]! * k) * m.w + n.x + DX[n.dir]! * k);
  }
  const clearOf = (aa: number, c: number): boolean => !keepClear.has(Y(aa, c) * m.w + X(aa, c));
  // people who just stand around, beside the way through
  (s.npcs ?? []).forEach((n, i) => {
    for (let tries = 0; tries < 300; tries++) {
      const pa = Math.max(2, Math.min(len - 3, Math.round(((i + 0.5) / (s.npcs!.length + 0.5)) * len) + rng.range(-6, 6)));
      const pc = rng.range(2, wid - 3);
      if (!free(pa, pc) || !clearOf(pa, pc) || !nearPath(pa, pc, tries < 200 ? 2 : 6) || !claim(pa, pc)) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]) keepClear.add((Y(pa, pc) + dy) * m.w + X(pa, pc) + dx);
      m.npcs.push({ ...n, x: X(pa, pc), y: Y(pa, pc) });
      return;
    }
  });
  // the far end of every dead end holds a gift bag (2026-12-06): the route's own first, then finds from the zone's list;
  // and every other dead end hides something more in a corner, on the ground, found by facing it and pressing A
  const startCell = cell(startI, 0)!;
  const endCell = cell(endI, R - 1)!;
  const deadEnds = cells.flat().filter((c) => c !== startCell && c !== endCell && c.clearing === undefined && c.open.filter(Boolean).length === 1);
  deadEnds.sort((p, q2) => p.j - q2.j || p.i - q2.i);
  const loot = LOOT[Math.max(0, Math.min(LOOT.length - 1, Math.floor(((s.zone ?? 1) - 1) / 3)))]!;
  const own = (s.pickups ?? []).map(([item, n], i) => ({ id: `${s.id}_p${i}`, item, n }));
  const spotOk = (pa: number, pc: number): boolean => {
    const t = get(pa, pc);
    return (t === ground || t === T.FLOWER || t === T.TALL) && !!open[Y(pa, pc) * m.w + X(pa, pc)] && clearOf(pa, pc) && !m.npcs.some((n) => n.x === X(pa, pc) && n.y === Y(pa, pc));
  };
  let found = 0;
  let hid = 0;
  for (const c of deadEnds) {
    // the side opposite the way in, in the middle of it
    const back = (c.open.findIndex(Boolean) + 2) % 4;
    const mid = Math.floor(S / 2);
    const y = back === 1 ? S - 1 : back === 3 ? 0 : mid;
    const x = back === 0 ? S - 1 : back === 2 ? 0 : mid;
    const pa = ca(c.j) + y;
    const pc = cc(c.i) + x;
    if (!spotOk(pa, pc) || !claim(pa, pc)) continue;
    const mine = own.shift();
    const [item, n] = mine ? [mine.item, mine.n] : rng.pick(loot.open);
    m.pickups.push({ id: mine?.id ?? `${s.id}_d${found++}`, x: X(pa, pc), y: Y(pa, pc), item, ...(n && n > 1 ? { n } : {}) });
    if (!rng.chance(0.5)) continue;
    // in a corner of the far side: nothing to see there
    const corner = rng.chance(0.5) ? 0 : S - 1;
    const ha = ca(c.j) + (back === 1 || back === 3 ? y : corner);
    const hc = cc(c.i) + (back === 0 || back === 2 ? x : corner);
    if (!spotOk(ha, hc) || !claim(ha, hc)) continue;
    const [hItem, hn] = rng.pick(loot.hidden);
    m.pickups.push({ id: `${s.id}_h${hid++}`, x: X(ha, hc), y: Y(ha, hc), item: hItem, ...(hn && hn > 1 ? { n: hn } : {}), hidden: true });
  }
  // every route hides at least one: the first dead-end corner that is free
  for (const c of hid ? [] : deadEnds) {
    const back = (c.open.findIndex(Boolean) + 2) % 4;
    const far = back === 1 || back === 0 ? S - 1 : 0;
    const spots: [number, number][] = [];
    for (const corner of [0, S - 1]) spots.push(back === 1 || back === 3 ? [ca(c.j) + far, cc(c.i) + corner] : [ca(c.j) + corner, cc(c.i) + far]);
    const at = spots.find(([ha, hc]) => spotOk(ha, hc) && claim(ha, hc));
    if (!at) continue;
    const [hItem, hn] = rng.pick(loot.hidden);
    m.pickups.push({ id: `${s.id}_h${hid++}`, x: X(at[0], at[1]), y: Y(at[0], at[1]), item: hItem, ...(hn && hn > 1 ? { n: hn } : {}), hidden: true });
    break;
  }
  // more of the route's own than there are dead ends: somewhere quiet off the way through
  for (const p of own) {
    for (let tries = 0; tries < 400; tries++) {
      const pa = rng.range(2, len - 3);
      const pc = rng.range(2, wid - 3);
      if (!free(pa, pc) || !clearOf(pa, pc) || !claim(pa, pc)) continue;
      m.pickups.push({ id: p.id, x: X(pa, pc), y: Y(pa, pc), item: p.item, n: p.n });
      break;
    }
  }
  if (s.sign) {
    // in the wall beside the way in (whichever side is wall: the first cell may open sideways)
    const sc = [startC - 1, startC + S, startC - 2, startC + S + 1].find((x) => x >= 2 && x < wid - 2 && get(1, x) === solidT) ?? startC - 1;
    put(1, sc, T.SIGN);
    m.signs.push({ x: X(1, sc), y: Y(1, sc), text: s.sign });
  }
  return m;
}

export function genRoute(s: RouteSpec): MapDef {
  // every road between two towns is a labyrinth now; only the lake (Route 6) is laid out the old way
  if (!s.lake) return genMazeRoute(s);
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
  if (s.lake) {
    // the lake (2026-12-10): a tamer stands on a little sandbar off a dry stretch of the bridge, looking across it.
    // Its sandbar, the tiles it looks over and the ones round it are its own: nobody else stands there.
    list.forEach((tid, i) => {
      const want = Math.round(((i + 1) / (list.length + 1)) * (len - 10)) + 5;
      for (let tries = 0; tries < 200; tries++) {
        // near its share of the way first, then anywhere along it
        const pa = tries < 80 ? Math.max(3, Math.min(len - 4, want + rng.range(-4, 4))) : rng.range(3, len - 4);
        const row: number[] = [];
        for (let cc = 2; cc < wid - 2; cc++) if (isPath[pa * wid + cc]) row.push(cc);
        if (!row.length || row.length > 3 || row.some((cc) => get(pa, cc) !== T.BRIDGE)) continue;
        const left = rng.chance(0.5);
        const dist = rng.range(2, 3);
        const tc = left ? row[0]! - dist : row[row.length - 1]! + dist;
        if (tc < 3 || tc >= wid - 3) continue;
        const lo = Math.min(tc, row[0]!);
        const hi = Math.max(tc, row[row.length - 1]!);
        // its own: the tiles it looks over, and the bar it stands on with the tiles round it
        const mine: number[] = [];
        for (let cc = lo; cc <= hi; cc++) mine.push(pa * wid + cc);
        for (let da = -1; da <= 1; da++) for (let dc = -1; dc <= 1; dc++) mine.push((pa + da) * wid + tc + dc);
        // the bar must be off the path (no bridge between the tamer and the stretch it watches), and nobody's
        let ok = mine.every((k) => !taken.has(k));
        for (let cc = lo; cc <= hi && ok; cc++) if (!row.includes(cc) && isPath[pa * wid + cc]) ok = false;
        if (!ok) continue;
        for (let cc = lo; cc <= hi; cc++) if (!row.includes(cc)) put(pa, cc, T.SAND);
        for (const k of mine) taken.add(k);
        m.npcs.push({ id: tid, x: X(pa, tc), y: Y(pa, tc), dir: v ? (left ? 3 : 2) : left ? 0 : 1, look: 'kid', trainer: tid, sight: dist + row.length });
        return;
      }
    });
  } else list.forEach((tid, i) => {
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
