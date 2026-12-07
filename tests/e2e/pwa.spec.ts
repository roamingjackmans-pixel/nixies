// The installable app: the manifest and service worker load, the game starts with no connection, and a new build is
// picked up when the game is opened again: straight away when the server answers, right after the title when it is
// slow, and never while the player is busy. A FlashGames run under the worker leaves the save alone.
//
// It builds the game four times (each with its own build id) and serves the builds itself, under /games/nixies/ with
// GitHub Pages' "Cache-Control: max-age=600", switching which build is "deployed" as it goes.
import { expect, test, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';

const PORT = Number(process.env.NX_PWA_PORT ?? 4297);
const BASE = '/games/nixies/';
const ORIGIN = `http://localhost:${PORT}`;
const IDS = ['t0000001', 't0000002', 't0000003', 't0000004'] as const;
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
};

test.describe.configure({ mode: 'serial' });

let tmp = '';
let server: Server;
/** the build being served */
let live = '';
/** the connection is down: every request fails */
let down = false;
/** hold back the newest page the service worker asks for when the game opens (a slow connection) */
let slowOpen = 0;

test.beforeAll(async () => {
  test.setTimeout(180_000);
  tmp = mkdtempSync(join(tmpdir(), 'nixies-pwa-'));
  const vite = join(process.cwd(), 'node_modules', 'vite', 'bin', 'vite.js');
  for (const id of IDS) {
    execFileSync(process.execPath, [vite, 'build', '--outDir', join(tmp, id), '--emptyOutDir', '--logLevel', 'warn'], { env: { ...process.env, NX_BUILD: id }, stdio: 'pipe' });
  }
  server = createServer((req, res) => {
    if (down) {
      req.socket.destroy();
      return;
    }
    const url = new URL(req.url ?? '/', ORIGIN);
    // PWA_LOG=1: print every request the game makes, with the build being served
    if (process.env.PWA_LOG) console.log(`[${live}] ${req.url}`);
    if (!url.pathname.startsWith(BASE)) {
      res.writeHead(404).end();
      return;
    }
    const rel = url.pathname.slice(BASE.length) || 'index.html';
    const file = join(tmp, live, rel);
    if (rel.includes('..') || !existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    const send = (): void => {
      res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'max-age=600' });
      res.end(readFileSync(file));
    };
    if (rel === 'index.html' && url.searchParams.has('nx-open') && slowOpen) setTimeout(send, slowOpen);
    else send();
  });
  await new Promise<void>((r) => server.listen(PORT, r));
});

test.afterAll(async () => {
  await new Promise<void>((r) => (server ? server.close(() => r()) : r()));
  if (tmp) rmSync(tmp, { recursive: true, force: true });
});

/** the build of the page showing now (null between pages) */
const pageBuild = (page: Page): Promise<string | null> =>
  page.evaluate(() => document.querySelector('meta[name="nx-build"]')?.getAttribute('content') ?? null).catch(() => null);

/**
 * The build the service worker in charge has (null when none is). It asks only once the registration has settled (no
 * new worker installing or waiting): messages to the old worker while a new one waits to take over hold it up.
 */
const workerBuild = (page: Page): Promise<string | null> =>
  page
    .evaluate(async () => {
      const r = await navigator.serviceWorker.getRegistration();
      const c = navigator.serviceWorker.controller;
      if (!r || r.installing || r.waiting || !c) {
        console.log(`[pwa-state] installing=${r?.installing?.state ?? '-'} waiting=${r?.waiting?.state ?? '-'} active=${r?.active?.state ?? '-'} controller=${c?.state ?? '-'} caches=${(await caches.keys()).join(',')}`);
        return null;
      }
      return new Promise<string | null>((res) => {
        const ch = new MessageChannel();
        const done = (v: string | null): void => {
          ch.port1.close();
          res(v);
        };
        ch.port1.onmessage = (e) => done(typeof e.data === 'string' ? e.data : null);
        setTimeout(() => done(null), 2000);
        c.postMessage('nx-build', [ch.port2]);
      });
    })
    .catch(() => null);

/** every page this tab has started, in order (kept in sessionStorage, which reloads keep) */
const started = (page: Page): Promise<string[]> => page.evaluate(() => JSON.parse(sessionStorage.getItem('pwa-test-started') ?? '[]') as string[]).catch(() => []);

test('the manifest and service worker load, the game starts offline, and new builds are picked up', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  if (process.env.PWA_LOG) page.on('console', (m) => console.log(`[page] ${m.text()}`));
  await page.addInitScript(() => {
    addEventListener('DOMContentLoaded', () => {
      const b = document.querySelector('meta[name="nx-build"]')?.getAttribute('content');
      const list = JSON.parse(sessionStorage.getItem('pwa-test-started') ?? '[]') as string[];
      sessionStorage.setItem('pwa-test-started', JSON.stringify([...list, b]));
    });
  });

  // first visit: the manifest, its icons, and a service worker that takes charge of the page
  live = IDS[0];
  await page.goto(`${ORIGIN}${BASE}`);
  await page.waitForSelector('#screen');
  const href = await page.evaluate(() => (document.querySelector('link[rel="manifest"]') as HTMLLinkElement).href);
  const manifest = await (await page.request.get(href)).json();
  expect(manifest.short_name).toBe('Nixies');
  expect(new URL(manifest.start_url, href).pathname).toBe(BASE);
  for (const icon of manifest.icons) {
    const r = await page.request.get(new URL(icon.src, href).href);
    expect(r.status(), icon.src).toBe(200);
    expect(r.headers()['content-type']).toBe('image/png');
  }
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, undefined, { timeout: 30_000 });
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.scope)).toBe(`${ORIGIN}${BASE}`);
  expect(await workerBuild(page)).toBe(IDS[0]);

  // no connection at all: the copy starts, title and all
  down = true;
  await page.reload();
  await page.waitForSelector('#screen');
  await page.waitForFunction(() => !document.getElementById('boot'));
  expect(await pageBuild(page)).toBe(IDS[0]);
  await page.waitForTimeout(1500);
  down = false;

  // a new build is deployed: opening the game again starts it straight away, though the worker's copy and the
  // browser's cache (max-age=600) both still hold the old page; the worker's copy then catches up by itself
  live = IDS[1];
  await page.reload();
  await page.waitForSelector('#screen');
  expect(await pageBuild(page)).toBe(IDS[1]);
  await expect.poll(() => workerBuild(page), { timeout: 30_000 }).toBe(IDS[1]);

  // a slow connection: the copy starts at once instead of waiting, and the new build follows right after the title
  live = IDS[2];
  slowOpen = 10_000;
  await page.reload();
  await expect.poll(() => pageBuild(page), { timeout: 45_000 }).toBe(IDS[2]);
  const seen = await started(page);
  expect(seen.slice(-2)).toEqual([IDS[1], IDS[2]]);
  slowOpen = 0;

  // busy (typing a name for a new game): a new build waits, then comes in once the title menu is back
  await page.waitForTimeout(1500);
  for (let i = 0; i < 30 && !(await page.locator('.nx-panel input').count()); i++) {
    await page.keyboard.press('z');
    await page.waitForTimeout(300);
  }
  await expect(page.locator('.nx-panel input')).toBeVisible();
  live = IDS[3];
  await page.evaluate(async () => {
    await (await navigator.serviceWorker.getRegistration())?.update();
  });
  await expect.poll(() => workerBuild(page), { timeout: 30_000 }).toBe(IDS[3]);
  await page.waitForTimeout(2500);
  expect(await pageBuild(page)).toBe(IDS[2]);
  await expect(page.locator('.nx-panel input')).toBeVisible();
  await page.locator('.nx-panel input').press('Escape');
  await expect.poll(() => pageBuild(page), { timeout: 30_000 }).toBe(IDS[3]);

  expect(errors).toEqual([]);
});

test('a FlashGames run under the service worker starts and leaves the save alone', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  live = IDS[3];
  // a page of the game first, so the worker is in charge of the run
  await page.goto(`${ORIGIN}${BASE}`);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, undefined, { timeout: 30_000 });
  const kept = JSON.stringify({ v: 1, name: 'Keeper', party: [], pen: [], map: 'home1f', x: 4, y: 4, dir: 0, flags: { starter: 1 }, bag: {}, seen: [], caught: [1, 2, 3], stats: {}, playMs: 3_600_000, updated: 1, started: 1 });
  await page.evaluate((raw) => localStorage.setItem('nixies.save.v1', raw), kept);
  const cfg = Buffer.from(JSON.stringify({ v: 1, date: '2026-12-02', seed: 12345, mods: [], limit: 900, run: 'r_pwa' })).toString('base64url');
  await page.goto(`${ORIGIN}${BASE}?flash=${cfg}`);
  await page.waitForSelector('#screen');
  expect(await pageBuild(page)).toBe(IDS[3]);
  expect(await workerBuild(page)).toBe(IDS[3]);
  await page.waitForTimeout(3000);
  await page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'));
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => localStorage.getItem('nixies.save.v1'))).toBe(kept);
  expect(await page.evaluate(() => !!window.FlashRun?.active)).toBe(true);
  expect(errors).toEqual([]);
});

/** title (no save here): New game, Soullocke, Settings, Sign in; Settings: Sound, Music, Fullscreen, Back */
const TITLE_ROWS = ['New game', 'Soullocke', 'Settings', 'Sign in'];
const SETTING_ROWS = ['Sound', 'Music', 'Fullscreen', 'Scooter'];
/** title > Settings, onto one row of it (A on that row changes it; B goes back to the title) */
async function toSetting(page: Page, row: string): Promise<void> {
  for (let i = 0; i < TITLE_ROWS.indexOf('Settings'); i++) {
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(150);
  }
  await page.keyboard.press('z');
  await page.waitForTimeout(400);
  for (let i = 0; i < SETTING_ROWS.indexOf(row); i++) {
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(150);
  }
}

test('Fullscreen in the title Settings goes in and out of full screen, and the choice comes back on the next start', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  live = IDS[3];
  const full = (): Promise<boolean> => page.evaluate(() => !!document.fullscreenElement).catch(() => false);
  const pick = async (label: string): Promise<void> => {
    await toSetting(page, label);
    await page.keyboard.press('z');
    await page.waitForTimeout(300);
    await page.keyboard.press('x');
    await page.waitForTimeout(300);
  };
  await page.goto(`${ORIGIN}${BASE}`);
  await page.waitForSelector('#screen');
  await page.waitForTimeout(2500);
  // a browser tab starts as it was (not full screen)
  // a key the title menu ignores (B: it cannot be cancelled), as the first key press of the start
  await page.keyboard.press('x');
  await page.waitForTimeout(300);
  expect(await full()).toBe(false);
  await pick('Fullscreen');
  await expect.poll(full).toBe(true);
  expect(JSON.parse((await page.evaluate(() => localStorage.getItem('nixies.fullscreen'))) ?? '{}')).toEqual({ tab: true });
  // next start: full screen again on the first key press (browsers do not allow it before one)
  await page.reload();
  await page.waitForSelector('#screen');
  await page.waitForTimeout(2500);
  expect(await full()).toBe(false);
  await page.keyboard.press('x');
  await expect.poll(full).toBe(true);
  // and off again: remembered as off, so the next start stays a normal tab
  await pick('Fullscreen');
  await expect.poll(full).toBe(false);
  expect(JSON.parse((await page.evaluate(() => localStorage.getItem('nixies.fullscreen'))) ?? '{}')).toEqual({ tab: false });
  await page.reload();
  await page.waitForSelector('#screen');
  await page.waitForTimeout(2500);
  await page.keyboard.press('x');
  await page.waitForTimeout(500);
  expect(await full()).toBe(false);
  expect(errors).toEqual([]);
});

test('Sound and music are set in the title Settings and kept on the device: muted stays muted next time', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  live = IDS[3];
  const stored = (): Promise<{ sound: number; music: number } | null> => page.evaluate(() => JSON.parse(localStorage.getItem('nixies.volume.v1') ?? 'null'));
  await page.goto(`${ORIGIN}${BASE}`);
  await page.waitForSelector('#screen');
  await page.waitForTimeout(2500);
  await page.keyboard.press('x');
  await page.waitForTimeout(300);
  // Sound all the way down (from 7), then Music (from 5)
  await toSetting(page, 'Sound');
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(100);
  }
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(150);
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(100);
  }
  expect(await stored()).toEqual({ sound: 0, music: 0 });
  await page.reload();
  await page.waitForSelector('#screen');
  await page.waitForTimeout(2500);
  // still muted on the next start, before any save is chosen
  expect(await stored()).toEqual({ sound: 0, music: 0 });
  expect(errors).toEqual([]);
});

test('Scooter in the title Settings: always on (B to walk) or hold B, kept on the device', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  live = IDS[3];
  const stored = (): Promise<string | null> => page.evaluate(() => localStorage.getItem('nixies.scooter.v1'));
  await page.goto(`${ORIGIN}${BASE}`);
  await page.waitForSelector('#screen');
  await page.waitForTimeout(2500);
  await page.keyboard.press('x');
  await page.waitForTimeout(300);
  expect(await stored()).toBe(null);
  await toSetting(page, 'Scooter');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(200);
  expect(await stored()).toBe('always');
  if (process.env.SHOTS) await page.locator('#screen').screenshot({ path: `${process.env.SHOTS}/settings-scooter.png` });
  await page.reload();
  await page.waitForSelector('#screen');
  await page.waitForTimeout(2500);
  expect(await stored()).toBe('always');
  // and back: A changes it too
  await page.keyboard.press('x');
  await page.waitForTimeout(300);
  await toSetting(page, 'Scooter');
  await page.keyboard.press('z');
  await page.waitForTimeout(200);
  expect(await stored()).toBe('hold');
  expect(errors).toEqual([]);
});
