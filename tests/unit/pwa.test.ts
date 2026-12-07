// Installing on a phone and playing offline: the manifest, the page's install tags, the service worker template,
// and the words the install and update options show.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hasGlyph, measure } from '../../src/engine/font';
import { FULLSCREEN_TEXT } from '../../src/engine/fullscreen';
import { INSTALL_TEXT } from '../../src/net/install';
import { UPDATE_TEXT, isNewerBuild } from '../../src/net/update';

/** width and height from a PNG's header */
function pngSize(file: string): string {
  const b = readFileSync(file);
  return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`;
}

describe('installing', () => {
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'));

  it('the manifest opens the game with no browser bars, from its own folder', () => {
    expect(manifest.short_name).toBe('Nixies');
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
    expect(manifest.id).toBe('./');
    // not "fullscreen": Android keeps such an app full screen and the page could not turn it off
    // (src/engine/fullscreen.ts puts the installed app in full screen itself)
    expect(manifest.display).toBe('standalone');
  });

  it('every icon is there, at the size the manifest says, with a 512 px one and a maskable one', () => {
    for (const icon of manifest.icons) {
      const file = `public/${icon.src}`;
      expect(existsSync(file), file).toBe(true);
      expect(pngSize(file), file).toBe(icon.sizes);
    }
    expect(manifest.icons.some((i: { sizes: string }) => i.sizes === '512x512')).toBe(true);
    expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true);
  });

  it('the page links the manifest and has the iPhone and iPad home screen tags', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain('<link rel="manifest" href="manifest.webmanifest"');
    expect(html).toContain('name="apple-mobile-web-app-capable" content="yes"');
    expect(html).toContain('rel="apple-touch-icon"');
    expect(html).toContain('viewport-fit=cover');
  });

  it('the install, update, fullscreen and quit texts use only letters the pixel font has', async () => {
    const { QUIT_ASK } = await import('../../src/scenes/overworld');
    const { SETTINGS_TEXT } = await import('../../src/scenes/title');
    for (const s of [...Object.values(INSTALL_TEXT), ...Object.values(UPDATE_TEXT), ...Object.values(FULLSCREEN_TEXT), ...Object.values(SETTINGS_TEXT), QUIT_ASK]) for (const ch of s) expect(hasGlyph(ch), `"${ch}" in "${s}"`).toBe(true);
  });

  it('the title menu is wide enough for its longest row', () => {
    // title.ts: w 100, label at +16, the On/Off value right-aligned at w - 8
    for (const s of ['Continue', 'New game', 'Settings', 'Sign out', INSTALL_TEXT.label]) expect(16 + measure(s) + 8, s).toBeLessThanOrEqual(100);
  });
});

describe('the service worker', () => {
  const template = readFileSync('src/net/sw.js', 'utf8');

  it('has one place each for the build id and the file list, and is a plain script once they are filled in', () => {
    expect(template.split('__NX_BUILD__').length).toBe(2);
    expect(template.split('__NX_FILES__').length).toBe(2);
    const filled = template.replace('__NX_BUILD__', '"abc"').replace('__NX_FILES__', '["assets/x.js"]');
    // compiles as a classic script (no import or export): every browser can run it
    expect(() => new Function(filled)).not.toThrow();
  });

  it('build ids compare in build order', () => {
    const a = (1_764_000_000_000).toString(36);
    const b = (1_764_000_000_001).toString(36);
    expect(isNewerBuild(b, a)).toBe(true);
    expect(isNewerBuild(a, b)).toBe(false);
    expect(isNewerBuild(a, a)).toBe(false);
    expect(isNewerBuild('100000000', 'zzzzzzzz')).toBe(true);
  });
});
