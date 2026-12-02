// Installing Nixies as an app on a phone, tablet or computer, as Dungeon Joe does (its src/ui/install.ts).
// Chrome and Edge (Android, Windows, Mac) offer their own install box once: it is caught as soon as this module loads
// (main.ts imports it before anything else) and opened from the title menu or Options. Safari on iPhone and iPad has no
// install box, so there the same option explains Share > Add to Home Screen. Neither shows in the installed app.

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** what the player reads (font glyphs checked in tests/unit/pwa.test.ts) */
export const INSTALL_TEXT = {
  label: 'Install app',
  value: 'Install',
  howValue: 'How?',
  ios:
    'Tap Share (the square with the arrow, under the ... button on newer iPhones), then Add to Home Screen. Nixies moves onto your home screen, rent free. ' +
    'That copy keeps its own save, so sign in first and your save comes along.',
  done: 'Installed! Nixies has its own icon now, and opens with no browser bars in the way.',
};

let offer: InstallPrompt | null = null;
let justInstalled = false;
const listeners = new Set<() => void>();
const changed = (): void => {
  for (const f of [...listeners]) {
    try {
      f();
    } catch (e) {
      console.error(e);
    }
  }
};

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    offer = e as InstallPrompt;
    changed();
  });
  window.addEventListener('appinstalled', () => {
    offer = null;
    justInstalled = true;
    changed();
  });
}

/** a promise that resolves the next time the install state changes (the title menu redraws then) */
export function installChanged(): Promise<void> {
  return new Promise((res) => {
    const f = (): void => {
      listeners.delete(f);
      res();
    };
    listeners.add(f);
  });
}

/** how the page was opened, worked out once: going full screen later changes what display-mode says */
function openedInstalled(): boolean {
  if ((navigator as Navigator & { standalone?: boolean }).standalone) return true;
  const mm = (q: string): boolean => !!window.matchMedia && window.matchMedia(q).matches;
  // a browser tab put into full screen also matches display-mode: fullscreen
  return mm('(display-mode: standalone)') || mm('(display-mode: minimal-ui)') || (mm('(display-mode: fullscreen)') && !document.fullscreenElement);
}
const startedInstalled = typeof window !== 'undefined' && openedInstalled();

/** Running as the installed app (or it was just installed). */
export function isInstalledApp(): boolean {
  return justInstalled || startedInstalled;
}

/** iPhone, iPod or iPad (iPads say they are Macs, but Macs have no touch screen) */
export function isIos(): boolean {
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

/** 'prompt' the browser's install box is ready, 'ios' show the Add to Home Screen steps, null nothing to offer */
export function installOffer(): 'prompt' | 'ios' | null {
  if (typeof window === 'undefined' || isInstalledApp()) return null;
  if (offer) return 'prompt';
  return isIos() ? 'ios' : null;
}

/** Open the browser's install box: 'accepted', 'dismissed', or 'none' (it was not there to open). */
export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'none'> {
  const p = offer;
  if (!p) return 'none';
  // the box opens once: after this the option disappears (Chrome offers it again on a later visit)
  offer = null;
  try {
    await p.prompt();
    const { outcome } = await p.userChoice;
    if (outcome === 'accepted') justInstalled = true;
    return outcome;
  } catch (e) {
    console.warn(e);
    return 'none';
  } finally {
    changed();
  }
}
