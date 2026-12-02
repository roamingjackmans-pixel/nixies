// Full screen. The installed app starts full screen and Fullscreen (title menu, Options) turns it on and off, in the
// app and in a browser tab alike. Browsers only go full screen on a tap or key press, so a start that wants it waits
// for the first one. The choice is remembered on this device, apart from the save (it never touches G.save), one for
// the installed app (on unless turned off; not on iPhone and iPad, whose home screen app already has no browser bars)
// and one for a browser tab (off unless turned on). Not used in FlashGames runs.
//
// The manifest says "standalone", not "fullscreen": an app Android opens in fullscreen display mode cannot be taken
// out of it by the page, so Fullscreen: Off would do nothing there.

type Doc = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};
type El = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };

/** what the player reads (font glyphs checked in tests/unit/pwa.test.ts) */
export const FULLSCREEN_TEXT = { label: 'Fullscreen', on: 'On', off: 'Off' };

const KEY = 'nixies.fullscreen';
let mode: 'app' | 'tab' = 'tab';
let ios = false;

const doc = (): Doc => document as Doc;

/** this browser can put a page in full screen (iPhone Safari cannot) */
export function fullscreenSupported(): boolean {
  return typeof document !== 'undefined' && !!(document.fullscreenEnabled || doc().webkitFullscreenEnabled);
}

export function isFullscreen(): boolean {
  return typeof document !== 'undefined' && !!(document.fullscreenElement || doc().webkitFullscreenElement);
}

function stored(): Partial<Record<'app' | 'tab', boolean>> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as unknown;
    return v && typeof v === 'object' ? (v as Partial<Record<'app' | 'tab', boolean>>) : {};
  } catch {
    return {};
  }
}

function remember(on: boolean): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...stored(), [mode]: on }));
  } catch {
    // storage blocked: the choice lasts until the page closes
  }
}

/** full screen is what this device wants at start */
function wanted(): boolean {
  return stored()[mode] ?? (mode === 'app' && !ios);
}

/** go in or out of full screen; resolves true if that is where the page is now */
async function setFullscreen(on: boolean): Promise<boolean> {
  try {
    if (on && !isFullscreen()) {
      const el = document.documentElement as El;
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
      else await el.webkitRequestFullscreen?.();
    } else if (!on && isFullscreen()) {
      if (document.exitFullscreen) await document.exitFullscreen();
      else await doc().webkitExitFullscreen?.();
    }
  } catch (e) {
    console.warn('Fullscreen:', e);
  }
  return isFullscreen() === on;
}

/** Fullscreen picked on the title menu or in Options: switch, and remember it for the next start. */
export function toggleFullscreen(): void {
  const on = !isFullscreen();
  remember(on);
  void setFullscreen(on);
}

/** a promise that resolves the next time the page goes in or out of full screen (the title menu redraws then) */
export function fullscreenChanged(): Promise<void> {
  return new Promise((res) => {
    const done = (): void => {
      document.removeEventListener('fullscreenchange', done);
      document.removeEventListener('webkitfullscreenchange', done);
      res();
    };
    document.addEventListener('fullscreenchange', done);
    document.addEventListener('webkitfullscreenchange', done);
  });
}

/**
 * At start: remember whether this is the installed app, and if this device wants full screen, go there on the first
 * tap or key press (trying again on the next one if the browser said no).
 */
export function startFullscreen(installed: boolean, isIos: boolean): void {
  mode = installed ? 'app' : 'tab';
  ios = isIos;
  if (!fullscreenSupported() || !wanted()) return;
  const events = ['pointerup', 'keydown', 'touchend'] as const;
  const stop = (): void => {
    for (const ev of events) window.removeEventListener(ev, go, true);
  };
  let asking = false;
  const go = (e: Event): void => {
    if (asking || (e instanceof KeyboardEvent && e.key === 'Escape')) return;
    // turned off meanwhile, or already there
    if (!wanted() || isFullscreen()) return stop();
    asking = true;
    void setFullscreen(true).then((ok) => {
      asking = false;
      if (ok) stop();
    });
  };
  for (const ev of events) window.addEventListener(ev, go, true);
}
