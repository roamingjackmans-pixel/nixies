import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

// Served at josephjackman.com/games/nixies/ (published by the games repo from this repo's `ready` branch).
const BASE = '/games/nixies/';
// Accounts, friends, cloud saves and the trade / battle relay are Shoallhell's server (shared accounts, game id `nx`).
// In development it runs on port 3031 (scripts/dev.mjs starts it when C:\dev\Shoallhell is there).
const SERVER = process.env.SHOALLHELL_SERVER || 'http://localhost:3031';

/** "1.0.12 (68c4b39)": package.json major.minor, commit count, commit. GAME_VERSION overrides it. */
function gameVersion(): string {
  if (process.env.GAME_VERSION) return process.env.GAME_VERSION;
  const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };
  const [major = '1', minor = '0'] = pkg.version.split('.');
  try {
    const git = (...args: string[]): string => execFileSync('git', args, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    // the last number counts the commits since package.json was moved to this version: 1.1.0 first, then 1.1.1...
    const since = git('log', '-1', '--format=%H', '-S', `"version": "${pkg.version}"`, '--', 'package.json');
    const n = since ? git('rev-list', '--count', `${since}..HEAD`) : git('rev-list', '--count', 'HEAD');
    return `${major}.${minor}.${n} (${git('rev-parse', '--short', 'HEAD')})`;
  } catch {
    return pkg.version;
  }
}

/**
 * This build's id: when it was built, in base 36 (eight characters until 2059, so ids sort in build order). The page
 * carries it (__BUILD_ID__, and a <meta name="nx-build"> in index.html) and so does sw.js; src/net/update.ts compares
 * them to tell an old page from a new one. NX_BUILD overrides it (the e2e test builds use their own).
 */
const BUILD_ID = process.env.NX_BUILD || Date.now().toString(36);

/** every file under `dir`, as paths relative to it with forward slashes */
function filesIn(dir: string): string[] {
  const out: string[] = [];
  const walk = (d: string): void => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else out.push(relative(dir, p).split('\\').join('/'));
    }
  };
  walk(dir);
  return out;
}

/**
 * Installing on a phone and playing offline: the build gets sw.js (src/net/sw.js with this build's id and file list
 * filled in) and index.html gets the build id. The dev server has no service worker (src/net/update.ts skips it).
 */
function pwaPlugin(): Plugin {
  let publicDir = '';
  return {
    name: 'nixies-pwa',
    enforce: 'post',
    configResolved(c) {
      publicDir = c.publicDir;
    },
    transformIndexHtml: () => [{ tag: 'meta', attrs: { name: 'nx-build', content: BUILD_ID }, injectTo: 'head' }],
    generateBundle(_opts, bundle) {
      const files = new Set<string>();
      for (const f of Object.keys(bundle)) files.add(f);
      if (publicDir) for (const f of filesIn(publicDir)) files.add(f);
      // the page is kept on its own (it must be this build's); source maps are not published
      // (the wiki's page and its own script are not the game's: the worker never serves the page, so neither is kept)
      const list = [...files].filter((f) => f !== 'index.html' && f !== 'sw.js' && !f.startsWith('wiki/') && !/^assets\/wiki-/.test(f) && !f.endsWith('.map')).sort();
      const template = readFileSync(new URL('./src/net/sw.js', import.meta.url), 'utf8');
      const source = template.replace('__NX_BUILD__', () => JSON.stringify(BUILD_ID)).replace('__NX_FILES__', () => JSON.stringify(list));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  base: BASE,
  plugins: [pwaPlugin()],
  define: { __GAME_VERSION__: JSON.stringify(gameVersion()), __BUILD_ID__: JSON.stringify(BUILD_ID) },
  build: {
    target: 'es2022', outDir: 'dist', sourcemap: true, chunkSizeWarningLimit: 4000, assetsInlineLimit: 0,
    // two pages: the game, and the wiki (wiki/index.html, /games/nixies/wiki/), which shares the game's data and art
    rolldownOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), wiki: resolve(import.meta.dirname, 'wiki/index.html') } },
  },
  server: {
    port: 5190,
    strictPort: true,
    proxy: {
      '/games/shoallhell/api': { target: SERVER, changeOrigin: true },
      '/games/shoallhell/socket.io': { target: SERVER, ws: true, changeOrigin: true },
    },
  },
  preview: { port: 4190 },
});
