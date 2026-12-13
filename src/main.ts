// Boot: set up the screen, input and sound, find a save (this device or the cloud), show the title, then play.
// first, so the browser's one install offer is caught however early it comes
import { isInstalledApp, isIos } from './net/install';
import { hasVolume, pauseAudio, setVolume, unlockAudio } from './engine/audio';
import { startFullscreen } from './engine/fullscreen';
import { overlays, pop, push, startLoop, type Layer } from './engine/core';
import { initScreen } from './engine/gfx';
import { initInput } from './engine/input';
import { initPad, setPadAlways } from './engine/pad';
import { fadeIn, fadeOut, uiOpts } from './engine/ui';
import { G, type Save } from './game/state';
import { adopt, claimSlot, knownCloudSaves, leaveGame, readAllLocal, resume, retireRun, saveIsLive, saveOnExit, saveSoon } from './net/cloud';
import { linkDesk } from './net/link';
import { startUpdates } from './net/update';
import { Overworld } from './scenes/overworld';
import { soulIdle, startSoul, stopSoul } from './scenes/soul';
import { titleScreen } from './scenes/title';
import { setRivalStarter } from './world/trainers';
import { hasMap } from './world/maps';

async function boot(): Promise<void> {
  const holder = document.getElementById('game')!;
  initScreen(holder);
  initInput();
  initPad(false);
  if (import.meta.env.DEV) void import('./debug').then((d) => d.installTitleDebug());
  document.getElementById('boot')?.remove();
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, unlockAudio, { passive: true });
  document.addEventListener('visibilitychange', () => {
    pauseAudio(document.hidden);
    if (document.hidden) saveOnExit();
  });
  window.addEventListener('pagehide', saveOnExit);
  // the volume is this device's (title > Settings); a device that has none yet takes it from its newest save, where it
  // used to be kept, so a game that was muted stays muted
  if (!hasVolume()) {
    const newest = readAllLocal().reduce<Save | null>((a, b) => (b && (!a || b.updated > a.updated) ? b : a), null);
    if (newest?.opts && typeof newest.opts.sound === 'number') setVolume(newest.opts.sound, newest.opts.music);
  }
  window.addEventListener('nx-options', () => setPadAlways(G.save.opts.pad));
  startLoop();

  const { flashActive, flashBoot } = await import('./flash/boot');
  if (flashActive()) {
    await flashBoot();
    return;
  }
  // the offline copy and new builds (src/net/update.ts): not in FlashGames runs, which must never reload mid-run
  startUpdates({ playing: saveIsLive, save: saveOnExit });
  // the installed app goes full screen on the first tap or key (src/engine/fullscreen.ts)
  startFullscreen(isInstalledApp(), isIos());

  // a cloud save, if a session is already open (never wait long for it)
  let cloudSaves = await Promise.race([resume(), new Promise<(Save | null)[]>((r) => setTimeout(() => r([]), 3500))]);
  for (;;) {
    const picked = await titleScreen(cloudSaves);
    const save = picked.save;
    // signed in: the game being played is always one of the account's (a free slot, or slot 5: net/cloud.ts)
    const slot = await claimSlot(save, picked.slot);
    adopt(save, slot);
    const o = save.opts;
    uiOpts.textSpeed = o.text;
    setPadAlways(o.pad);
    if (save.flags.starter) setRivalStarter(save.flags.starter);
    let left!: () => void;
    const quit = new Promise<void>((res) => (left = res));
    // pause menu > Quit: save, fade out, and back to the title
    const toTitle = async (): Promise<void> => {
      await leaveGame();
      await fadeOut(400);
      left();
    };
    const ow: Overworld = new Overworld({
      link: () => linkDesk(),
      save: () => saveSoon(true),
      quit: toTitle,
      // a Nuzlocke or Soullocke run ended: into the Memorial, and its slot is free again
      retire: async (m) => {
        await retireRun(m);
        await fadeOut(400);
        left();
      },
      // Soullocke: what the partner's game said is applied whenever nothing else is going on
      idle: () => soulIdle(ow),
    });
    const id = hasMap(save.map) ? save.map : 'home1f';
    // (a save left with every Nixie knocked out starts at the Care Club instead: Overworld.begin)
    const opening = ow.begin(id, save.x, save.y, save.dir);
    push(ow);
    // time played: every frame the save is open, in battles, menus, talk and the Soullocke waiting box too (an overlay
    // is updated whatever is on top). A hidden page gets no frames, so it does not count.
    const playClock: Layer = { update: (dt) => void (saveIsLive() && (G.save.playMs += dt)), draw: () => undefined };
    overlays.push(playClock);
    // Soullocke: from here on the game only runs while the partner's does
    startSoul(ow, toTitle);
    if (import.meta.env.DEV) void import('./debug').then((d) => d.installDebug(ow));
    saveSoon();
    await fadeIn(300);
    void opening();
    await quit;
    overlays.splice(overlays.indexOf(playClock), 1);
    stopSoul();
    pop(ow);
    // the cloud's slots as they stand now (the one just played was sent on the way out)
    cloudSaves = await knownCloudSaves();
  }
}

void boot();
