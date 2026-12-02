// Saving. There are five save slots. Each lives on this device first (localStorage); when you are signed in, all five
// go to the cloud as one bundle a few seconds after anything changes, so you can carry on from another device.
import { G, loadSave, migrate, stamps, type Save } from '../game/state';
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
  return { v: 2, slots, current: slot };
}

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

/** signed in: remember the account and its slots; returns the cloud's save in each slot */
export async function useAccount(me: { user: User; rev: number; profile: CloudProfile | null }): Promise<(Save | null)[]> {
  cloud.user = me.user;
  cloud.rev = me.rev;
  cloud.status = 'ok';
  cloudSlots = slotsOf(me.profile);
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

/** start playing a save, kept in slot `i` (0 to 4) */
export function adopt(s: Save, i: number): void {
  slot = i;
  const theirs = cloudSlots.slice();
  const mine = Array.from({ length: SLOTS }, (_, j) => (j === i ? null : readLocal(j)));
  others = Promise.all(mine.map(async (m, j) => (j === i ? null : newer(m ? await pack(m) : null, theirs[j]))));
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
