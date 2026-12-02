// Boot: set up the screen, input and sound, find a save (this device or the cloud), show the title, then play.
import { pauseAudio, setVolume, unlockAudio } from './engine/audio';
import { push, startLoop } from './engine/core';
import { initScreen } from './engine/gfx';
import { initInput } from './engine/input';
import { initPad, setPadAlways } from './engine/pad';
import { fadeIn, uiOpts } from './engine/ui';
import { G } from './game/state';
import { adopt, resume, saveOnExit, saveSoon } from './net/cloud';
import { linkDesk } from './net/link';
import { Overworld } from './scenes/overworld';
import { titleScreen } from './scenes/title';
import { setRivalStarter } from './world/trainers';
import { hasMap } from './world/maps';

async function boot(): Promise<void> {
  const holder = document.getElementById('game')!;
  initScreen(holder);
  initInput();
  initPad(false);
  document.getElementById('boot')?.remove();
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, unlockAudio, { passive: true });
  document.addEventListener('visibilitychange', () => {
    pauseAudio(document.hidden);
    if (document.hidden) saveOnExit();
  });
  window.addEventListener('pagehide', saveOnExit);
  window.addEventListener('nx-options', () => setPadAlways(G.save.opts.pad));
  startLoop();

  const { flashActive, flashBoot } = await import('./flash/boot');
  if (flashActive()) {
    await flashBoot();
    return;
  }

  // a cloud save, if a session is already open (never wait long for it)
  const cloudSave = await Promise.race([resume(), new Promise<null>((r) => setTimeout(() => r(null), 3500))]);
  for (;;) {
    const save = await titleScreen(cloudSave);
    adopt(save);
    const o = save.opts;
    uiOpts.textSpeed = o.text;
    setVolume(o.sound, o.music);
    setPadAlways(o.pad);
    if (save.flags.starter) setRivalStarter(save.flags.starter);
    const quit = new Promise<void>((res) => {
      const ow = new Overworld({ link: () => linkDesk(), save: () => saveSoon(true), quit: res });
      const id = hasMap(save.map) ? save.map : 'home1f';
      ow.load(id, save.x, save.y, save.dir);
      push(ow);
      if (import.meta.env.DEV) void import('./debug').then((d) => d.installDebug(ow));
    });
    saveSoon();
    await fadeIn(300);
    await quit;
  }
}

void boot();
