// Saving. The save always lives on this device first (localStorage); when you are signed in a copy goes to the
// cloud a few seconds after anything changes, so you can carry on from another device.
import { G, loadSave, migrate, stamps, type Save } from '../game/state';
import { Api, ApiError, getToken, setToken, type CloudSave, type User } from './api';

const LOCAL_KEY = 'nixies.save.v1';

/**
 * True once a save has been chosen on the title screen. Until then G.save is only a blank placeholder, and writing
 * it (the page is hidden or closed while the title is up) would replace the player's real save with an empty one,
 * here and in the cloud.
 */
let live = false;
export const saveIsLive = (): boolean => live;

export const cloud = {
  user: null as User | null,
  rev: 0,
  /** 'off' not signed in, 'ok' saved, 'saving', 'error' could not reach the server, 'conflict' */
  status: 'off' as 'off' | 'ok' | 'saving' | 'error',
  lastError: '',
};

export function readLocal(): Save | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? migrate(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function writeLocal(): void {
  if (G.flash || !live) return;
  try {
    G.save.updated = Date.now();
    localStorage.setItem(LOCAL_KEY, JSON.stringify(G.save));
  } catch {
    /* storage full or blocked: the cloud copy still goes out */
  }
}

export function clearLocal(): void {
  try {
    localStorage.removeItem(LOCAL_KEY);
  } catch {
    /* nothing to clear */
  }
}

function pack(s: Save): CloudSave {
  return { v: 1, json: JSON.stringify(s), updated: s.updated, playMs: s.playMs, stamps: Object.keys(s.flags).filter((k) => /^stamp\d$/.test(k)).length, caught: s.caught.length, name: s.name };
}

export function unpack(c: CloudSave | null): Save | null {
  if (!c?.json) return null;
  try {
    return migrate(JSON.parse(c.json));
  } catch {
    return null;
  }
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
    const r = await Api.save(pack(G.save), cloud.rev, keepalive);
    cloud.rev = r.rev;
    cloud.status = 'ok';
  } catch (e) {
    const a = e as ApiError;
    if (a.status === 409 && typeof a.body.rev === 'number') {
      // another device saved in between: this one is being played right now, so it wins if it is newer
      const theirs = a.body.profile as CloudSave | undefined;
      cloud.rev = a.body.rev;
      if (!theirs || theirs.updated <= G.save.updated) again = true;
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

/** look for an existing session; returns the cloud save if there is one */
export async function resume(): Promise<Save | null> {
  if (!getToken()) return null;
  try {
    const r = await Api.me();
    cloud.user = r.user;
    cloud.rev = r.rev;
    cloud.status = 'ok';
    return unpack(r.profile);
  } catch (e) {
    const a = e as ApiError;
    if (a.status === 401) setToken(null);
    else cloud.status = 'error';
    return null;
  }
}

export async function signIn(email: string, password: string, create: boolean, name?: string): Promise<Save | null> {
  const r = create ? await Api.signup(email, password, name) : await Api.login(email, password);
  setToken(r.token);
  const me = await Api.me();
  cloud.user = me.user;
  cloud.rev = me.rev;
  cloud.status = 'ok';
  return unpack(me.profile);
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

/** start playing a save */
export function adopt(s: Save): void {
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
