// Saving. There are five save slots. Each lives on this device first (localStorage); when you are signed in, all five
// go to the cloud as one bundle a few seconds after anything changes, so you can carry on from another device.
// The Memorial (runs that ended) is kept beside the slots, here and in the same bundle.
import { G, cleanMemorial, loadSave, migrate, stamps, type Memorial, type Save } from '../game/state';
import { Api, ApiError, getToken, setToken, type CloudProfile, type CloudSave, type User } from './api';

export const SLOTS = 5;
/** slot 1 keeps the key the only save had before there were five */
const slotKey = (i: number): string => (i === 0 ? 'nixies.save.v1' : `nixies.save.v1.slot${i + 1}`);
/** the slot played last, for Continue */
const LAST_KEY = 'nixies.save.last';
const none = (): null[] => Array<null>(SLOTS).fill(null);

/**
 * True once a save has been chosen on the title screen. Until then G.save is only a blank placeholder, and writing
 * it (the page is hidden or closed while the title is up) would replace the player's real save with an empty one,
 * here and in the cloud.
 */
let live = false;
export const saveIsLive = (): boolean => live;

/** the slot being played (0 to 4) */
let slot = 0;
/** the cloud's copy of each slot, as last read from or sent to the account */
let cloudSlots: (CloudSave | null)[] = none();
/** for the bundle: the newest copy (this device's or the cloud's) of every slot but the one being played (packed once) */
let others: Promise<(CloudSave | null)[]> = Promise.resolve(none());

export const cloud = {
  user: null as User | null,
  rev: 0,
  /** 'off' not signed in, 'ok' saved, 'saving', 'error' could not reach the server, 'conflict' */
  status: 'off' as 'off' | 'ok' | 'saving' | 'error',
  lastError: '',
};

export function readLocal(i: number): Save | null {
  try {
    const raw = localStorage.getItem(slotKey(i));
    return raw ? migrate(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function readAllLocal(): (Save | null)[] {
  return Array.from({ length: SLOTS }, (_, i) => readLocal(i));
}

/** the slot played last (0 to 4) */
export function lastSlot(): number {
  try {
    const n = Number(localStorage.getItem(LAST_KEY));
    return Number.isInteger(n) && n >= 0 && n < SLOTS ? n : 0;
  } catch {
    return 0;
  }
}

export function writeLocal(): void {
  if (G.flash || !live) return;
  try {
    G.save.updated = Date.now();
    localStorage.setItem(slotKey(slot), JSON.stringify(G.save));
    localStorage.setItem(LAST_KEY, String(slot));
  } catch {
    /* storage full or blocked: the cloud copy still goes out */
  }
}

// ------------------------------------------------------------------ the Memorial

const MEMORIAL_KEY = 'nixies.memorials.v1';
export const MEMORIALS_MAX = 40;
let memorials: Memorial[] | null = null;

/** the newest first, each run once, no more than the list holds */
function tidy(list: (Memorial | null)[]): Memorial[] {
  const seen = new Set<string>();
  const out: Memorial[] = [];
  for (const m of list) {
    if (!m || seen.has(m.id)) continue;
    seen.add(m.id);
    out.push(m);
  }
  return out.sort((a, b) => b.ended - a.ended).slice(0, MEMORIALS_MAX);
}

/** every run that ended, newest first */
export function readMemorials(): Memorial[] {
  if (memorials) return memorials;
  let raw: unknown = null;
  try {
    raw = JSON.parse(localStorage.getItem(MEMORIAL_KEY) ?? '[]');
  } catch {
    /* unreadable: start again */
  }
  return (memorials = tidy(Array.isArray(raw) ? raw.map(cleanMemorial) : []));
}

/** add runs to the Memorial (ones already there are not added twice); true when the list changed */
export function addMemorials(more: unknown): boolean {
  if (!Array.isArray(more) || !more.length) return false;
  const before = readMemorials();
  const next = tidy([...before, ...more.map(cleanMemorial)]);
  if (next.length === before.length && next.every((m, i) => m.id === before[i]!.id)) return false;
  memorials = next;
  try {
    localStorage.setItem(MEMORIAL_KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked: it is still in the cloud bundle while the page is open */
  }
  return true;
}

/** for tests: forget what was read */
export function forgetMemorials(): void {
  memorials = null;
}

/** gzip and base64 (null where the browser cannot: then the save goes as plain text) */
async function gzip(text: string): Promise<string | null> {
  try {
    if (typeof CompressionStream === 'undefined') return null;
    const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
    const buf = new Uint8Array(await new Response(stream).arrayBuffer());
    let bin = '';
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(bin);
  } catch {
    return null;
  }
}

async function gunzip(b64: string): Promise<string> {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(stream).text();
}

/**
 * One save as it goes to the cloud. Gzipped: five full slots (240 Nixies each) are about 70 KB instead of about 370,
 * well under the account server's 400 KB.
 */
async function pack(s: Save): Promise<CloudSave> {
  // the text is taken now, before anything else can change the save
  const json = JSON.stringify(s);
  const z = await gzip(json);
  return { v: 1, ...(z ? { z } : { json }), updated: s.updated, playMs: s.playMs, stamps: Object.keys(s.flags).filter((k) => /^stamp\d$/.test(k)).length, caught: s.caught.length, name: s.name };
}

export async function unpack(c: CloudSave | null): Promise<Save | null> {
  if (!c) return null;
  try {
    const json = typeof c.z === 'string' ? await gunzip(c.z) : c.json;
    return json ? migrate(JSON.parse(json)) : null;
  } catch {
    return null;
  }
}

const isCloudSave = (c: unknown): c is CloudSave =>
  !!c && typeof c === 'object' && (typeof (c as CloudSave).z === 'string' || typeof (c as CloudSave).json === 'string') && typeof (c as CloudSave).updated === 'number';

/** the five slots of what the account keeps: a bundle, or (from before the slots) a single save, which is slot 1 */
export function slotsOf(p: CloudProfile | null | undefined): (CloudSave | null)[] {
  const out: (CloudSave | null)[] = none();
  if (!p || typeof p !== 'object') return out;
  if ('slots' in p && Array.isArray(p.slots)) {
    for (let i = 0; i < SLOTS; i++) {
      const c: unknown = p.slots[i];
      out[i] = isCloudSave(c) ? c : null;
    }
  } else if (isCloudSave(p)) out[0] = p;
  return out;
}

/** the later of two copies of a slot */
export function newer<T extends { updated: number }>(a: T | null | undefined, b: T | null | undefined): T | null {
  if (!a) return b ?? null;
  if (!b) return a;
  return b.updated > a.updated ? b : a;
}

async function bundle(): Promise<CloudProfile> {
  const now = pack(G.save);
  const slots = (await others).slice();
  slots[slot] = await now;
  return { v: 2, slots, current: slot, memorials: readMemorials() };
}

/** the memorials another device put in the cloud are kept here too */
const memorialsIn = (p: CloudProfile | null | undefined): boolean => addMemorials(p && 'memorials' in p ? p.memorials : null);

let timer = 0;
let sending = false;
let again = false;

async function push(keepalive = false): Promise<void> {
  if (!cloud.user || G.flash || !live) return;
  if (sending) {
    again = true;
    return;
  }
  sending = true;
  cloud.status = 'saving';
  try {
    const sent = await bundle();
    const r = await Api.save(sent, cloud.rev, keepalive);
    cloud.rev = r.rev;
    cloudSlots = slotsOf(sent);
    cloud.status = 'ok';
  } catch (e) {
    const a = e as ApiError;
    if (a.status === 409 && typeof a.body.rev === 'number') {
      // another device saved in between: keep the newest copy of every other slot, and send again unless that
      // device has a newer copy of this very slot (this one is being played right now, so it wins if it is newer)
      const theirs = slotsOf(a.body.profile as CloudProfile | undefined);
      memorialsIn(a.body.profile as CloudProfile | undefined);
      cloud.rev = a.body.rev;
      cloudSlots = theirs;
      const mine = await others;
      for (let i = 0; i < SLOTS; i++) if (i !== slot) mine[i] = newer(mine[i], theirs[i]);
      if (!theirs[slot] || theirs[slot]!.updated <= G.save.updated) again = true;
      else cloud.status = 'error';
      cloud.lastError = 'A newer save exists on another device.';
    } else if (a.status === 401) {
      setToken(null);
      cloud.user = null;
      cloud.status = 'off';
    } else {
      cloud.status = 'error';
      cloud.lastError = a.message;
    }
  } finally {
    sending = false;
    if (again) {
      again = false;
      void push();
    }
  }
}

/** save here now, and to the cloud shortly */
export function saveSoon(now = false): void {
  if (G.flash || !live) return;
  writeLocal();
  if (!cloud.user) return;
  window.clearTimeout(timer);
  if (now) void push();
  else timer = window.setTimeout(() => void push(), 2500);
}

/** called when the page is being closed */
export function saveOnExit(): void {
  if (G.flash || !live) return;
  writeLocal();
  if (cloud.user) void push(true);
}

/** slot 5, where a game that finds no free slot in the account goes */
const LAST = SLOTS - 1;
/** the first slot empty on this device and in the account */
const freeSlot = (local: (Save | null)[], theirs: (Save | null)[]): number | undefined =>
  Array.from({ length: SLOTS }, (_, k) => k).find((k) => !local[k] && !theirs[k]);

/** two copies of one game (not two games that happen to share a slot) */
const sameGame = (a: Save, b: Save): boolean => a.seed === b.seed && a.started === b.started && a.id === b.id;

/**
 * Games played on this device before signing in join the account (2026-12-13, owner). A slot the account has free
 * takes this device's save; a copy of the same game keeps the newer of the two, as always; and when the account
 * already has a different game in that slot, this device's moves to a slot free on both, so neither is lost; with
 * none free, it goes to slot 5 (the owner's choice, 2026-12-13: the account's slot 5 is replaced; only one game can
 * take it, any other stays on this device). True when the account is missing something this device has.
 */
async function bringIn(theirs: (Save | null)[]): Promise<boolean> {
  const local = readAllLocal();
  if (live) local[slot] = G.save;
  let changed = false;
  let five = false;
  for (let i = 0; i < SLOTS; i++) {
    const mine = local[i];
    if (!mine) continue;
    const t = theirs[i];
    if (!t || sameGame(mine, t)) {
      if (!t || mine.updated > t.updated) changed = true;
      continue;
    }
    let j = freeSlot(local, theirs);
    if (j === undefined) {
      if (five) continue;
      // slot 5: this game wins over the account's copy there
      j = LAST;
      five = true;
      mine.updated = Date.now();
    }
    try {
      localStorage.setItem(slotKey(j), JSON.stringify(mine));
      if (j !== i) localStorage.removeItem(slotKey(i));
      if (lastSlot() === i) localStorage.setItem(LAST_KEY, String(j));
    } catch {
      continue;
    }
    if (j !== i) local[i] = null;
    local[j] = mine;
    if (live && slot === i) slot = j;
    changed = true;
  }
  return changed;
}

/** for the bundle: the newest copy (this device's or the cloud's) of every slot but the one being played */
function othersFor(i: number): Promise<(CloudSave | null)[]> {
  const theirs = cloudSlots.slice();
  const mine = Array.from({ length: SLOTS }, (_, j) => (j === i ? null : readLocal(j)));
  return Promise.all(mine.map(async (m, j) => (j === i ? null : newer(m ? await pack(m) : null, theirs[j]))));
}

/**
 * Signed in: remember the account and its slots, and send it what this device has that it lacks (from the title, or
 * from the Friend Desk in the middle of a game); returns the account's save in each slot.
 */
export async function useAccount(me: { user: User; rev: number; profile: CloudProfile | null }): Promise<(Save | null)[]> {
  cloud.user = me.user;
  cloud.rev = me.rev;
  cloud.status = 'ok';
  cloudSlots = slotsOf(me.profile);
  // this device's memorials and the account's become one list (sent with the next save)
  memorialsIn(me.profile);
  if (!G.flash) {
    const changed = await bringIn(await Promise.all(cloudSlots.map(unpack)));
    if (live) {
      // a game under way: its bundle now carries the account's other slots too, not only this device's
      others = othersFor(slot);
      if (changed) saveSoon(true);
    } else if (changed) await briefly(sendAll(-1));
  }
  return Promise.all(cloudSlots.map(unpack));
}

/** the cloud's save in each slot as last read or sent (all null when not signed in) */
export async function knownCloudSaves(): Promise<(Save | null)[]> {
  return cloud.user ? Promise.all(cloudSlots.map(unpack)) : none();
}

/** look for an existing session; returns the cloud's save in each slot (all null when there is none) */
export async function resume(): Promise<(Save | null)[]> {
  if (!getToken()) return none();
  try {
    return useAccount(await Api.me());
  } catch (e) {
    const a = e as ApiError;
    if (a.status === 401) setToken(null);
    else cloud.status = 'error';
    return none();
  }
}

export async function signIn(email: string, password: string, create: boolean, name?: string): Promise<(Save | null)[]> {
  const r = create ? await Api.signup(email, password, name) : await Api.login(email, password);
  setToken(r.token);
  return useAccount(await Api.me());
}

export async function signOut(): Promise<void> {
  try {
    await Api.logout();
  } catch {
    /* already gone */
  }
  setToken(null);
  cloud.user = null;
  cloud.status = 'off';
  cloudSlots = none();
}

/**
 * Quit to the title (pause menu): save here, and to the cloud when signed in (waiting for it a few seconds at most),
 * then save nothing more until a save is chosen on the title screen again, as at the start.
 */
export async function leaveGame(): Promise<void> {
  if (G.flash || !live) return;
  writeLocal();
  if (cloud.user) {
    window.clearTimeout(timer);
    const sent = (async (): Promise<void> => {
      // a save already on its way may hold an older copy: let it land, then send this one
      while (sending) await new Promise((r) => setTimeout(r, 100));
      await push();
    })();
    await Promise.race([sent, new Promise((r) => setTimeout(r, 5000))]);
  }
  live = false;
}

/**
 * Not while playing: send every slot's newest copy (this device's or the cloud's) and the Memorial, with slot `drop`
 * emptied. If another device saved in between, its slots are kept and it is sent again.
 */
async function sendAll(drop: number): Promise<void> {
  if (!cloud.user || G.flash) return;
  // a save already on its way would put the slot back: let it land first
  while (sending) await new Promise((r) => setTimeout(r, 100));
  sending = true;
  cloud.status = 'saving';
  try {
    for (let tries = 0; tries < 3; tries++) {
      const local = readAllLocal();
      const slots = await Promise.all(local.map(async (m, j) => (j === drop ? null : newer(m ? await pack(m) : null, cloudSlots[j]))));
      const sent: CloudProfile = { v: 2, slots, current: lastSlot(), memorials: readMemorials() };
      try {
        const r = await Api.save(sent, cloud.rev);
        cloud.rev = r.rev;
        cloudSlots = slotsOf(sent);
        cloud.status = 'ok';
        return;
      } catch (e) {
        const a = e as ApiError;
        if (a.status === 409 && typeof a.body.rev === 'number') {
          cloud.rev = a.body.rev;
          cloudSlots = slotsOf(a.body.profile as CloudProfile | undefined);
          memorialsIn(a.body.profile as CloudProfile | undefined);
          if (drop >= 0) cloudSlots[drop] = null;
          continue;
        }
        if (a.status === 401) {
          setToken(null);
          cloud.user = null;
          cloud.status = 'off';
        } else {
          cloud.status = 'error';
          cloud.lastError = a.message;
        }
        return;
      }
    }
  } finally {
    sending = false;
    // a game started meanwhile asked to be saved: now it can be
    if (again) {
      again = false;
      void push();
    }
  }
}

/** a few seconds for the cloud at most: the game does not wait on a bad connection */
const briefly = (p: Promise<void>): Promise<void> => Promise.race([p, new Promise<void>((r) => setTimeout(r, 5000))]);

/** title screen: empty slot `i` (0 to 4), on this device and in the cloud. It cannot be undone. */
export async function deleteSlot(i: number): Promise<void> {
  if (live || i < 0 || i >= SLOTS) return;
  try {
    localStorage.removeItem(slotKey(i));
  } catch {
    /* storage blocked */
  }
  cloudSlots[i] = null;
  await briefly(sendAll(i));
}

/** title screen: put a run that ended in the Memorial and empty the slot it was in */
export async function retireSlot(i: number, m: Memorial): Promise<void> {
  addMemorials([m]);
  await deleteSlot(i);
}

/**
 * The run being played is over (a Nuzlocke or Soullocke whose whole party fell): it goes to the Memorial, its slot is
 * emptied here and in the cloud, and nothing more is saved until a save is chosen on the title screen again.
 */
export async function retireRun(m: Memorial): Promise<void> {
  if (G.flash || !live) return;
  window.clearTimeout(timer);
  live = false;
  await retireSlot(slot, m);
}

/**
 * Signed in and about to play `s` from slot `i`: make sure the game is the account's (2026-12-13, owner). It stays in
 * slot `i` when the account has that slot free or holds the same game there; when the account has a different game
 * in it, this one moves to a slot free on both, or else to slot 5 (replacing the account's slot 5). Returns the slot
 * to play it in (pass it to `adopt`). A Soullocke save stays where it is (it was the account's from the start).
 */
export async function claimSlot(s: Save, i: number): Promise<number> {
  if (!cloud.user || G.flash || s.soul) return i;
  const theirs = await Promise.all(cloudSlots.map(unpack));
  const t = theirs[i];
  if (!t || sameGame(s, t)) return i;
  const local = readAllLocal();
  const j = freeSlot(local, theirs) ?? LAST;
  try {
    localStorage.setItem(slotKey(j), JSON.stringify(s));
    if (j !== i && local[i] && sameGame(local[i]!, s)) localStorage.removeItem(slotKey(i));
    localStorage.setItem(LAST_KEY, String(j));
  } catch {
    /* storage blocked: it still goes to the account from slot j */
  }
  return j;
}

/** start playing a save, kept in slot `i` (0 to 4) */
export function adopt(s: Save, i: number): void {
  slot = i;
  others = othersFor(i);
  loadSave(s);
  live = true;
  G.onChange = () => saveSoon();
}

export function describeSave(s: Save): string {
  const mins = Math.floor(s.playMs / 60000);
  const st = Object.keys(s.flags).filter((k) => /^stamp\d$/.test(k)).length;
  return `${s.name}: ${st} stamp${st === 1 ? '' : 's'}, ${s.caught.length} Nixies, ${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`;
}

void stamps;
