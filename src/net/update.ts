// Playing offline and getting new builds, for the installed app and for tabs left open.
//
// The build's service worker (src/net/sw.js) keeps a copy of the game and starts the newest page from the server
// whenever the game is opened with a connection, so a new build is normally what starts. When the server is slow or
// away the copy starts instead, and a new build that turns up meanwhile is switched to here: the page reloads, but
// only while the title menu is waiting for the player and no save has been chosen yet, so nothing can be lost. Once
// a game is going the new build waits for the next time Nixies is opened, or for Options > New version, which saves
// first. Nothing here runs in FlashGames runs (main.ts does not start it there) or on the dev server.
//
// An installed app is seldom opened afresh: the phone brings back the page it already has. So the worker is also
// asked to look for a new build whenever the game comes back to the screen (at most once a minute) and every 15
// minutes while it is showing (Dungeon Joe's D469, the same problem).
/** what the player reads (font glyphs checked in tests/unit/pwa.test.ts) */
export const UPDATE_TEXT = {
  label: 'New version',
  value: 'Restart',
  ask: 'A new version of Nixies is ready. Save and restart to get it?',
};

const RESUME_GAP_MS = 60_000;
const CHECK_MS = 15 * 60_000;
/** the build this tab last reloaded for: if the page is still older after that, no second automatic reload */
const TRIED_KEY = 'nixies.updateTried';

export interface UpdateHooks {
  /** a save has been chosen: a game is going (saveIsLive in src/net/cloud.ts) */
  playing: () => boolean;
  /** save now, the page is about to go (saveOnExit in src/net/cloud.ts) */
  save: () => void;
}

let hooks: UpdateHooks = { playing: () => true, save: () => undefined };
let titleIdle = false;
/** the newer build the worker has, while this page is still an older one */
let waiting: string | null = null;
let reg: ServiceWorkerRegistration | null = null;
let lastCheck = 0;

/** Build ids sort in build order (vite.config.ts): is `a` a later build than `b`? */
export function isNewerBuild(a: string, b: string): boolean {
  return a.length !== b.length ? a.length > b.length : a > b;
}

/** A newer build is ready and this page is not it yet. */
export const updateWaiting = (): boolean => waiting !== null;

/** The title menu is waiting for the player (true) or has been answered (false). Switching builds happens only then. */
export function setTitleIdle(idle: boolean): void {
  titleIdle = idle;
  if (idle) maybeSwitch();
}

/** Save and load the new build now (Options > New version). */
export function switchNow(): void {
  hooks.save();
  location.reload();
}

function triedAlready(build: string): boolean {
  try {
    return sessionStorage.getItem(TRIED_KEY) === build;
  } catch {
    return false;
  }
}

function maybeSwitch(): void {
  if (!waiting || !titleIdle || hooks.playing() || triedAlready(waiting)) return;
  try {
    sessionStorage.setItem(TRIED_KEY, waiting);
  } catch {
    // storage blocked: the loop guard is lost, the switch still happens
  }
  location.reload();
}

/** the build of the worker in charge of this page, or null (none, or no answer) */
function workerBuild(): Promise<string | null> {
  const c = navigator.serviceWorker.controller;
  if (!c) return Promise.resolve(null);
  return new Promise((res) => {
    const ch = new MessageChannel();
    const t = window.setTimeout(() => {
      ch.port1.close();
      res(null);
    }, 3000);
    ch.port1.onmessage = (e: MessageEvent) => {
      window.clearTimeout(t);
      ch.port1.close();
      res(typeof e.data === 'string' ? e.data : null);
    };
    c.postMessage('nx-build', [ch.port2]);
  });
}

async function compare(): Promise<void> {
  // Asking the worker in charge while a newer one is installing or waiting holds the newer one up (in Chrome it stays
  // waiting, skipWaiting or not, for as long as the page keeps asking). So ask only when none is: when the newer one
  // takes over, controllerchange asks again.
  const r = reg ?? (await navigator.serviceWorker.getRegistration().catch(() => undefined));
  if (r?.installing || r?.waiting) return;
  const b = await workerBuild();
  // a page newer than its worker came straight from the server (the worker catches up by itself)
  if (!b || !isNewerBuild(b, __BUILD_ID__)) return;
  waiting = b;
  maybeSwitch();
}

function check(): void {
  lastCheck = performance.now();
  void reg?.update().catch(() => undefined);
}

/** Register the service worker and watch for new builds (the normal game only, not FlashGames runs). */
export function startUpdates(h: UpdateHooks): void {
  hooks = h;
  if (import.meta.env.DEV || !window.isSecureContext || !('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  const base = import.meta.env.BASE_URL;
  const returning = !!sw.controller;
  sw.addEventListener('controllerchange', () => void compare());
  sw.register(`${base}sw.js`, { scope: base, updateViaCache: 'none' })
    .then((r) => {
      reg = r;
      // the copy may already be a newer build than this page (it took over before this script ran)
      void compare();
      if (returning) check();
    })
    .catch((e: unknown) => console.warn('No offline copy this time:', e));
  window.setInterval(() => {
    if (document.visibilityState === 'visible') check();
  }, CHECK_MS);
  // an installed app brought back from memory, or a tab switched back to
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && performance.now() - lastCheck > RESUME_GAP_MS) check();
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) check();
  });
}
