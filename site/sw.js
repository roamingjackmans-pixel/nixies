// The service worker. This file is a template: the build (vite.config.ts, pwaPlugin) writes it out as sw.js with
// BUILD (this build's id) and FILES (every file of the build) filled in. It is plain JavaScript, not bundled.
//
// - Installing keeps a copy of the whole build (about half a megabyte), so the game starts with no connection after
//   the first visit. The copy of the page is taken straight from the server and only if it is this build's.
// - Opening the game asks the server for the newest page first (past every cache in between), so a new build is what
//   starts. With no answer within NAV_WAIT_MS (no signal, a crawling one) it starts this build's copy instead.
// - The scripts in assets/ (their names change with their contents) come from the copy. The other files (manifest,
//   icons, config.json, flash.json) come from the server when it answers, from the copy when it does not.
// - A new build's worker takes over straight away. The page (src/net/update.ts) then decides when to switch to it:
//   on the title screen before a save is chosen, never in the middle of a game.
/* global self, caches, clients */
const BUILD = "mxm37j4e";
const FILES = ["assets/boot-DO7BNMec.js","assets/esm-CgSOKSAs.js","assets/habitat-Dcy73Xss.js","assets/main-4i3uPVye.js","assets/run-cGTfpapl.js","config.json","flash.json","icon-192.png","icon-512.png","icon-maskable.png","manifest.webmanifest"];
const PREFIX = 'nixies-';
const CACHE = PREFIX + BUILD;
const NAV_WAIT_MS = 2500;
const FILE_WAIT_MS = 4000;
/** the folder this worker serves: /games/nixies/ */
const SCOPE = new URL('./', self.location.href);
const INDEX = new URL('index.html', SCOPE).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // a cache in between can still hand out the last build's page for a few minutes after a deploy: then this
      // install fails, the worker already running stays, and the browser tries again on a later visit
      const page = await fetch(`${INDEX}?nx-build=${BUILD}`, { cache: 'no-store' });
      if (!page.ok || !(await page.clone().text()).includes(BUILD)) throw new Error(`index.html is not build ${BUILD} yet`);
      await cache.put(INDEX, page);
      await Promise.all(
        FILES.map(async (f) => {
          const url = new URL(f, SCOPE).href;
          const res = await fetch(url, { cache: f.startsWith('assets/') ? 'default' : 'no-cache' });
          if (!res.ok) throw new Error(`${f}: ${res.status}`);
          await cache.put(url, res);
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // keep this build and the newest one before it (a page still running that build may yet load one of its
      // later scripts, such as the Friend Desk's), drop the rest
      const others = (await caches.keys()).filter((k) => k.startsWith(PREFIX) && k !== CACHE).sort().reverse();
      await Promise.all(others.slice(1).map((k) => caches.delete(k)));
      await clients.claim();
    })(),
  );
});

// the page asks which build this worker has (src/net/update.ts)
self.addEventListener('message', (event) => {
  const port = event.ports[0];
  if (event.data !== 'nx-build' || !port) return;
  port.postMessage(BUILD);
  port.close();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  const path = url.pathname.slice(SCOPE.pathname.length);
  if (req.mode === 'navigate') {
    if (path === '' || path === 'index.html') event.respondWith(openPage());
    return;
  }
  if (path.startsWith('assets/')) event.respondWith(fromCopy(req));
  else if (FILES.includes(path)) event.respondWith(fresh(req, FILE_WAIT_MS));
});

/** the newest page from the server (an address no cache has seen), or this build's copy if it is slow or away */
function openPage() {
  const net = fetch(`${INDEX}?nx-open=${Date.now()}`, { cache: 'no-store' }).then(okOrThrow);
  return firstOf(net, caches.open(CACHE).then((c) => c.match(INDEX)), NAV_WAIT_MS);
}

/** a built script: from the copy (this build's or the one before), else from the server */
async function fromCopy(req) {
  return (await caches.match(req)) || fetch(req);
}

/** a file that keeps its name between builds: the server's if it answers in time, else the copy */
function fresh(req, wait) {
  const net = fetch(req).then(okOrThrow);
  return firstOf(net, caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true })), wait);
}

function okOrThrow(res) {
  if (!res.ok) throw new Error(`${res.url}: ${res.status}`);
  return res;
}

/** the network's answer if it comes within `wait` ms; otherwise the copy (or, with no copy, whatever the network does) */
function firstOf(net, copy, wait) {
  return new Promise((resolve, reject) => {
    let done = false;
    const useCopy = async () => {
      const c = await copy.catch(() => undefined);
      if (c && !done) {
        done = true;
        resolve(c);
      }
      return !!c;
    };
    const timer = setTimeout(() => void useCopy(), wait);
    net.then(
      (res) => {
        clearTimeout(timer);
        if (!done) {
          done = true;
          resolve(res);
        }
      },
      async (err) => {
        clearTimeout(timer);
        if (!(await useCopy()) && !done) {
          done = true;
          reject(err);
        }
      },
    );
  });
}
