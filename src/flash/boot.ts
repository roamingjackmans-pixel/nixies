// FlashGames mode (?flash=...): see flash/run.ts. flash-run.js is the FlashGames SDK, copied in unchanged.
import './flash-run.js';

export function flashActive(): boolean {
  return !!window.FlashRun?.active;
}

export async function flashBoot(): Promise<void> {
  const { runFlash } = await import('./run');
  await runFlash();
}
