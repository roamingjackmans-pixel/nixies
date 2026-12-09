// Soullocke: a Nuzlocke two friends play together, each on their own save, with the two runs tied to each other.
// These are its rules as pure code (the link between the two games is src/net/soul.ts, the screens src/scenes/soul.ts).
//
// Every Nixie belongs to the area it came from (Nixie.area: an area as in a Nuzlocke, or 'starter', a gift, one of
// the Four Good Boys). The two players' Nixies from the same area are soul partners:
// - A Nixie can only be in the party while its soul partner is alive in the other save. Until the partner has
//   befriended one in that area, it waits in the Play Pen.
// - When a Nixie dies, its soul partner dies (on the other side as soon as they are out of a battle).
// - When one player's one chance in an area is lost (it fainted or got away), the area is lost for both: the other
//   player's Nixie from there is let go, or they get no chance there if they have not been yet.
// - Both field the same team, area for area. The host's party says which areas; the joined player's party follows.
// - If either whole party falls, the run is over for both.
// - With No deaths (Rules.nodeath) nobody dies: a Nixie that faints in a battle knocks out its soul partner instead
//   (on the other side as soon as they are out of a battle; a party knocked out that way wakes at its last Care
//   Club). Each side counts its faints by area (Soul.kos); the other knocks out its Nixie from that area whenever
//   the count is past what it has felt (Soul.felt), so a faint is never felt twice and never bounces back.
// - One of each family (2026-12-09): the host's party may not hold two Nixies of one family on either side. Each
//   side tells the other the family of its Nixie from every area (SoulState.lines, kept as Soul.lines).
// - Soul partners share one name. Whoever befriends a Nixie in an area first names it (there is no skipping), and
//   the other player's from that area gets the same name without being asked. Nobody is renamed afterwards.
//
// Each side tells the other what it has (stateOf); the other side applies it to its own save (take, then reconcile).
// Nothing here is an event that can be missed: the same state can be sent and applied any number of times.
import { maxHp, nameOf } from './calc';
import { PARTY_MAX, familyOf, kin, type Fallen, type Save } from './state';
import type { Nixie } from './types';

/** what became of one side's Nixie for an area: alive, dead, or no Nixie (it fainted, got away, or was let go) */
export type Mark = 'has' | 'dead' | 'lost';
export type Marks = Record<string, Mark>;

/** the area of the Nixie Dr. Fennimore gives you: both players always get one, so it never waits for its partner */
export const STARTER = 'starter';
/** the areas of the other two starters, given once you are Champion (in the order they are handed over) */
export const giftArea = (n: number): string => `gift${n}`;
/** the area of one of the Four Good Boys */
export const legendArea = (sp: number): string => `legend${sp}`;

/** the part of a save that makes it one half of a Soullocke (Save.soul) */
export interface Soul {
  /** the run both saves belong to */
  id: string;
  /** this save's side: the host opens the room and decides the Play Pen swaps */
  host: boolean;
  /** the partner's account and tamer name (null until the two have linked for the first time) */
  partner: { id: string; name: string } | null;
  /** the partner's Nixies by area, as last heard */
  theirs: Marks;
  /** the names of the partner's Nixies that died, by area (for the gravestones of yours) */
  names: Record<string, string>;
  /** the name each pair of soul partners shares, by area: chosen by whoever got a Nixie from there first */
  called: Record<string, string>;
  /** areas whose Nixie you let go because the partner's chance there was lost */
  gone: Record<string, number>;
  /** the host's party by area, as last heard (the joined player's party follows it) */
  party: string[];
  /** 1: your party fell and the partner has not heard yet. 2: both know, and the run is over */
  over?: number;
  /** No deaths: how many times this save's Nixie from each area fainted in a battle */
  kos: Record<string, number>;
  /** No deaths: the partner's count of faints by area, as last heard */
  theirKos: Record<string, number>;
  /** No deaths: how many of the partner's faints from each area have knocked out this save's Nixie from there */
  felt: Record<string, number>;
  /** the family (evolution line) of the partner's living Nixie from each area, as last heard */
  lines: Record<string, number>;
}

/** what one side tells the other */
export interface SoulState {
  marks: Marks;
  names: Record<string, string>;
  /** the pairs' shared names, by area, as this side knows them */
  called: Record<string, string>;
  /** the areas of the Nixies in the party, in order */
  party: string[];
  over: number;
  /** No deaths: this side's faints by area (Soul.kos) */
  kos: Record<string, number>;
  /** the family of this side's living Nixie from each area */
  lines: Record<string, number>;
}

export function newSoul(host: boolean, id: string): Soul {
  return { id, host, partner: null, theirs: {}, names: {}, called: {}, gone: {}, party: [], kos: {}, theirKos: {}, felt: {}, lines: {} };
}

const MARKS: readonly string[] = ['has', 'dead', 'lost'];
const cleanKey = (k: unknown): string => (typeof k === 'string' && /^[a-z0-9_]{1,24}$/i.test(k) ? k : '');
/** a count by area (Soul.kos), with anything this game could not have written dropped */
const cleanCounts = (raw: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw && typeof raw === 'object' ? raw : {}).slice(0, 80)) if (cleanKey(k) && Number.isInteger(v) && (v as number) > 0) out[k] = Math.min(1e6, v as number);
  return out;
};
/** families by area: whole numbers from 0 (the first line is a family too) */
const cleanLines = (raw: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw && typeof raw === 'object' ? raw : {}).slice(0, 80)) if (cleanKey(k) && Number.isInteger(v) && (v as number) >= 0 && (v as number) < 1000) out[k] = v as number;
  return out;
};
const cleanName = (v: unknown): string => String(v ?? '').replace(/[^\x20-\x7e]/g, '').trim().slice(0, 12);

/** a soul block read from a save file or sent by the other game: only what this game could have written */
export function cleanSoul(raw: unknown): Soul | undefined {
  const r = raw as Partial<Soul> | null;
  if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !r.id) return undefined;
  const p = r.partner as { id?: unknown; name?: unknown } | null | undefined;
  const st = cleanState({ marks: r.theirs, names: r.names, called: r.called, party: r.party, over: 0, kos: {}, lines: r.lines });
  const gone: Record<string, number> = {};
  for (const k of Object.keys(r.gone ?? {}).slice(0, 80)) if (cleanKey(k)) gone[k] = 1;
  const out: Soul = {
    id: r.id.slice(0, 24), host: !!r.host,
    partner: p && typeof p.id === 'string' && p.id ? { id: p.id.slice(0, 64), name: cleanName(p.name) || 'Partner' } : null,
    theirs: st.marks, names: st.names, called: st.called, gone, party: st.party,
    kos: cleanCounts(r.kos), theirKos: cleanCounts(r.theirKos), felt: cleanCounts(r.felt), lines: st.lines,
  };
  if (r.over === 1 || r.over === 2) out.over = r.over;
  return out;
}

/** what the other game sent, with anything this game could not have written dropped */
export function cleanState(raw: unknown): SoulState {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<SoulState>;
  const marks: Marks = {};
  for (const [k, v] of Object.entries(r.marks ?? {}).slice(0, 80)) if (cleanKey(k) && MARKS.includes(v as string)) marks[k] = v as Mark;
  const names: Record<string, string> = {};
  for (const [k, v] of Object.entries(r.names ?? {}).slice(0, 80)) if (cleanKey(k) && cleanName(v)) names[k] = cleanName(v);
  const called: Record<string, string> = {};
  for (const [k, v] of Object.entries(r.called ?? {}).slice(0, 80)) if (cleanKey(k) && cleanName(v)) called[k] = cleanName(v);
  const party = (Array.isArray(r.party) ? r.party : []).map(cleanKey).filter(Boolean).slice(0, PARTY_MAX);
  const over = r.over === 1 || r.over === 2 ? r.over : 0;
  return { marks, names, called, party, over, kos: cleanCounts(r.kos), lines: cleanLines(r.lines) };
}

/** what this save has, to tell the partner: every area's Nixie (alive or dead), every chance lost, and the party */
export function stateOf(s: Save): SoulState {
  const marks: Marks = {};
  const names: Record<string, string> = {};
  const lines: Record<string, number> = {};
  for (const n of [...s.party, ...s.pen]) {
    if (!n.area) continue;
    marks[n.area] = n.dead ? 'dead' : 'has';
    if (!n.dead) lines[n.area] = familyOf(n);
    if (n.dead) names[n.area] = cleanName(nameOf(n));
  }
  for (const f of s.fallen) {
    if (!f.area) continue;
    marks[f.area] = 'dead';
    names[f.area] = cleanName(f.name);
  }
  for (const [a, o] of Object.entries(s.areas)) if (o.how !== 'befriended' && !marks[a]) marks[a] = 'lost';
  for (const a of Object.keys(s.soul?.gone ?? {})) if (!marks[a]) marks[a] = 'lost';
  return { marks, names, called: { ...(s.soul?.called ?? {}) }, party: s.party.map((n) => n.area ?? '').filter(Boolean), over: s.soul?.over ?? 0, kos: { ...(s.soul?.kos ?? {}) }, lines };
}

/**
 * Remember what the partner just said. A Nixie that was dead or gone stays so whatever is heard later (an older copy
 * of their save, say). Returns true when anything is new.
 */
export function take(s: Save, raw: unknown): boolean {
  const soul = s.soul;
  if (!soul) return false;
  const st = cleanState(raw);
  const before = JSON.stringify([soul.theirs, soul.names, soul.party, soul.called, soul.theirKos]);
  for (const [k, v] of Object.entries(st.marks)) if (soul.theirs[k] !== 'dead' && soul.theirs[k] !== 'lost') soul.theirs[k] = v;
  for (const [k, v] of Object.entries(st.names)) soul.names[k] = v;
  // a pair's name is whoever chose first; if both chose before either heard, the host's stands
  for (const [k, v] of Object.entries(st.called)) if (!soul.called[k] || !soul.host) soul.called[k] = v;
  if (!soul.host) soul.party = st.party;
  // a count of faints only ever goes up (an older copy of their save says less)
  for (const [k, v] of Object.entries(st.kos)) soul.theirKos[k] = Math.max(soul.theirKos[k] ?? 0, v);
  // (families never change: a Nixie keeps its line when it evolves, so what was heard stays true)
  Object.assign(soul.lines, st.lines);
  return before !== JSON.stringify([soul.theirs, soul.names, soul.party, soul.called, soul.theirKos]);
}

/** another pair already has this name (a name is how you tell the pairs apart in the Play Pen) */
export function nameTaken(soul: Soul, area: string, name: string): boolean {
  const want = name.trim().toLowerCase();
  return Object.entries(soul.called).some(([a, v]) => a !== area && v.toLowerCase() === want);
}

/**
 * Give every Nixie of this save its pair's name (Save.soul.called). A Nixie that has a name where its pair has
 * none yet gives the pair that name: so does a save from before pairs shared names. `heard`: the partner's names
 * have just been taken in, so a pair with no name on either side takes the host's Nixie's own kind as its name.
 * Returns the Nixies whose name changed, with what they were called.
 */
export function shareNames(s: Save, heard = false): { n: Nixie; was: string }[] {
  const soul = s.soul;
  if (!soul) return [];
  const out: { n: Nixie; was: string }[] = [];
  for (const n of [...s.party, ...s.pen]) {
    if (!n.area) continue;
    const name = soul.called[n.area];
    if (name) {
      if (n.nick === name) continue;
      const was = nameOf(n);
      n.nick = name;
      if (was !== name) out.push({ n, was });
    } else if (n.nick && cleanName(n.nick)) soul.called[n.area] = cleanName(n.nick);
    else if (heard && soul.host && soul.theirs[n.area]) soul.called[n.area] = n.nick = cleanName(nameOf(n));
  }
  return out;
}

/** the partner's Nixie from this area is gone (dead, or never theirs): yours is too, or you get no chance there */
export function shut(soul: Soul, area: string): boolean {
  return soul.theirs[area] === 'dead' || soul.theirs[area] === 'lost';
}

/**
 * The other area among `areas` whose Nixie on the partner's side is of one family with their Nixie from `area`, as
 * last heard (undefined when there is none, or nothing has been heard).
 */
export function theirKin(soul: Soul, areas: readonly string[], area: string): string | undefined {
  const f = soul.lines[area];
  if (f === undefined) return undefined;
  return areas.find((a) => a && a !== area && soul.lines[a] === f);
}

/** the host's party can take n into an empty seat: its soul partner lives, and neither side has its family in the party */
function seatable(s: Save, soul: Soul, n: Nixie): boolean {
  if (n.dead || !linked(soul, n.area) || kin(s.party, n)) return false;
  return !theirKin(soul, [...s.party.map((m) => m.area ?? ''), n.area!], n.area!);
}

/** this area's Nixie has a living soul partner, so it may be in the party */
export function linked(soul: Soul, area: string | undefined): boolean {
  if (!area) return false;
  if (area === STARTER) return !shut(soul, area);
  return soul.theirs[area] === 'has';
}

/** what reconcile did, for the game to tell the player */
export type Effect =
  /** its soul partner died, so it did (`fallen` when it was in the pen: it was laid to rest then and there) */
  | { t: 'died'; n: Nixie; fallen?: Fallen }
  /** No deaths: its soul partner fainted, so it did */
  | { t: 'fainted'; n: Nixie }
  /** the partner's chance in its area was lost, so it was let go */
  | { t: 'gone'; n: Nixie }
  /** it left the pen for an empty seat in the party */
  | { t: 'joined'; n: Nixie }
  /** it took `out`'s seat in the party (`fallen` when `out` was dead and was laid to rest) */
  | { t: 'swapped'; n: Nixie; out: Nixie; fallen?: Fallen };

/**
 * Bring this save in line with what the partner last said (Save.soul.theirs, .party): shared deaths, Nixies let go,
 * and the team. `rest` makes the gravestone of a Nixie that is laid to rest. Changes the save; returns what happened.
 */
export function reconcile(s: Save, rest: (n: Nixie) => Fallen): Effect[] {
  const soul = s.soul;
  if (!soul) return [];
  const out: Effect[] = [];
  const peer = soul.partner?.name ?? 'your partner';
  const bury = (n: Nixie): Fallen => {
    const f = rest(n);
    s.fallen.push(f);
    return f;
  };
  // No deaths: a faint on their side knocks out this side's Nixie from that area, if it is in the party and on
  // its feet. Every faint heard is felt once, whoever has a Nixie from there now.
  for (const [a, k] of Object.entries(soul.theirKos)) {
    if (k <= (soul.felt[a] ?? 0)) continue;
    soul.felt[a] = k;
    const n = s.party.find((x) => x.area === a);
    if (!n || n.hp <= 0 || n.dead) continue;
    n.hp = 0;
    out.push({ t: 'fainted', n });
  }
  // shared deaths
  for (const n of [...s.party, ...s.pen]) {
    if (!n.area || n.dead || soul.theirs[n.area] !== 'dead') continue;
    // (who it went with comes first: a gravestone's line is short)
    n.dead = `died with ${peer}'s ${soul.names[n.area] ?? 'Nixie'}, its soul partner`;
    n.hp = 0;
    const i = s.pen.indexOf(n);
    if (i < 0) out.push({ t: 'died', n });
    else {
      // nobody in the pen is waiting for a seat it can never have: it is laid to rest now
      s.pen.splice(i, 1);
      out.push({ t: 'died', n, fallen: bury(n) });
    }
  }
  // an area lost on their side is lost on this one
  for (const n of [...s.party, ...s.pen]) {
    if (!n.area || n.dead || soul.theirs[n.area] !== 'lost') continue;
    const list = s.pen.includes(n) ? s.pen : s.party;
    list.splice(list.indexOf(n), 1);
    soul.gone[n.area] = 1;
    out.push({ t: 'gone', n });
  }
  if (soul.host) {
    // the host's party fills its empty seats from the pen, with Nixies whose soul partners are alive
    while (s.party.length < PARTY_MAX) {
      const i = s.pen.findIndex((n) => seatable(s, soul, n));
      if (i < 0) break;
      const n = s.pen.splice(i, 1)[0]!;
      s.party.push(n);
      out.push({ t: 'joined', n });
    }
    return out;
  }
  // the joined player's party follows the host's, area for area (nothing to follow until the host has a Nixie)
  const want = soul.party;
  if (!want.length) return out;
  const ins = want.filter((a) => !s.party.some((n) => n.area === a)).map((a) => s.pen.find((n) => n.area === a)).filter((n): n is Nixie => !!n);
  const outs = s.party.filter((n) => !!n.area && !want.includes(n.area));
  for (const leaving of outs) {
    const seat = s.party.indexOf(leaving);
    const coming = ins.shift();
    // a Nixie only leaves the party when another takes its place
    if (!coming) break;
    s.pen.splice(s.pen.indexOf(coming), 1);
    s.party[seat] = coming;
    let fallen: Fallen | undefined;
    if (leaving.dead) fallen = bury(leaving);
    else {
      leaving.hp = maxHp(leaving);
      s.pen.push(leaving);
    }
    out.push({ t: 'swapped', n: coming, out: leaving, ...(fallen ? { fallen } : {}) });
  }
  for (const coming of ins) {
    if (s.party.length >= PARTY_MAX) break;
    s.pen.splice(s.pen.indexOf(coming), 1);
    s.party.push(coming);
    out.push({ t: 'joined', n: coming });
  }
  return out;
}

/** would reconcile change anything? (a cheap look before running it, and its messages, on the overworld) */
export function unsettled(s: Save): boolean {
  const soul = s.soul;
  if (!soul) return false;
  for (const n of [...s.party, ...s.pen]) if (n.area && !n.dead && shut(soul, n.area)) return true;
  for (const [a, k] of Object.entries(soul.theirKos)) if (k > (soul.felt[a] ?? 0)) return true;
  if (soul.host) return s.party.length < PARTY_MAX && s.pen.some((n) => seatable(s, soul, n));
  const want = soul.party;
  if (!want.length) return false;
  // (a Nixie the host does not field stays where it is until one of the host's can take its seat)
  return want.some((a) => !s.party.some((n) => n.area === a) && s.pen.some((n) => n.area === a));
}
