// Shoallhell accounts (shared by the owner's games): sign in, friends, and the Nixies cloud save (game id `nx`).
// The server URL comes from config.json (written at deploy; empty = this site, which the dev server proxies).
// The session token lives under the same key every game uses, so one sign-in covers them all.

export class ApiError extends Error {
  status: number;
  body: Record<string, unknown>;
  constructor(status: number, body: Record<string, unknown>) {
    super(String(body.error ?? (status === 0 ? 'No connection.' : `Error ${status}`)));
    this.status = status;
    this.body = body;
  }
}

let serverPromise: Promise<string> | null = null;

export function serverBase(): Promise<string> {
  serverPromise ??= fetch(`${import.meta.env.BASE_URL}config.json`, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : {}))
    .then((c: { server?: string }) => (c.server ?? '').replace(/\/$/, ''))
    .catch(() => '');
  return serverPromise;
}

// a second account in the same browser for testing (?slot=2); none where there is no page (unit tests)
const slot = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('slot');
const TOKEN_KEY = slot ? `shoallhell.token.slot${slot}` : 'shoallhell.token';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(t: string | null): void {
  try {
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage blocked */
  }
}

export async function api<T = Record<string, unknown>>(path: string, body?: unknown, method?: string, opts: { keepalive?: boolean } = {}): Promise<T> {
  const base = await serverBase();
  const token = getToken();
  let res: Response;
  const text = body === undefined ? undefined : JSON.stringify(body);
  try {
    res = await fetch(`${base}/games/shoallhell/api${path}`, {
      method: method ?? (body === undefined ? 'GET' : 'POST'),
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: text,
      cache: 'no-store',
      keepalive: !!opts.keepalive && (text?.length ?? 0) < 60000,
    });
  } catch {
    throw new ApiError(0, { error: 'No connection.' });
  }
  let data: Record<string, unknown> = {};
  try {
    data = await res.json();
  } catch {
    /* not JSON */
  }
  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}

export interface User {
  id: string;
  email?: string;
  name: string;
}

export interface Friend {
  id: string;
  name: string;
  code: string;
  online?: boolean;
  game?: string | null;
  lobby?: string | null;
}

export interface FriendsView {
  code: string;
  friends: Friend[];
  incoming: Friend[];
  outgoing: Friend[];
}

/**
 * What goes to the cloud for one save: the whole save, gzipped and base64ed (`z`, as Scaredy Loafs sends its saves; a
 * full save shrinks about five times), or as plain text (`json`: saves from before, and browsers that cannot gzip),
 * with a few plain numbers to compare by.
 */
export interface CloudSave {
  v: 1;
  json?: string;
  z?: string;
  updated: number;
  playMs: number;
  stamps: number;
  caught: number;
  name: string;
}

/**
 * What the account keeps for Nixies: since there are five save slots, all of them in one bundle (v 2). Before that it
 * was a single CloudSave (v 1), which is read as slot 1. A v 2 bundle has no top-level `json`, so a copy of the game
 * from before the slots sees no cloud save rather than the wrong one.
 */
export interface CloudSlots {
  v: 2;
  slots: (CloudSave | null)[];
  /** the slot last played */
  current: number;
  /** runs that ended (Memorial on the title screen); checked by cleanMemorial when read */
  memorials?: unknown[];
}
export type CloudProfile = CloudSave | CloudSlots;

export const Api = {
  signup: (email: string, password: string, name?: string) => api<{ token: string; user: User }>('/signup', { email, password, name }),
  login: (email: string, password: string) => api<{ token: string; user: User }>('/login', { email, password }),
  logout: () => api('/logout', {}),
  forgot: (email: string) => api<{ ok: boolean; sent: boolean }>('/password/forgot', { email }),
  reset: (email: string, code: string, password: string) => api<{ token: string; user: User }>('/password/reset', { email, code, password }),
  friends: () => api<FriendsView>('/friends'),
  addFriend: (code: string) => api<{ ok: boolean; friends: boolean; view: FriendsView }>('/friends/add', { code }),
  acceptFriend: (id: string) => api<{ ok: boolean; view: FriendsView }>('/friends/accept', { id }),
  removeFriend: (id: string) => api<{ ok: boolean; view: FriendsView }>('/friends/remove', { id }),
  me: () => api<{ user: User; profile: CloudProfile | null; rev: number; savedAt?: number }>('/nx/me'),
  save: (profile: CloudProfile, rev: number, keepalive = false) => api<{ rev: number; savedAt?: number }>('/nx/profile', { profile, rev }, 'PUT', { keepalive }),
};
