// How Mom's scooter is ridden (2026-12-07): "hold" (hold B to scoot, the way it always was) or "always" (it is
// always on, and holding B walks). The device's choice, like the volume: title > Settings, kept for every save and
// for FlashGames. Not part of any save.
const KEY = 'nixies.scooter.v1';

export type ScooterMode = 'hold' | 'always';

let mode: ScooterMode | null = null;

/** this device's choice ('hold' until one is made, or when storage cannot be read) */
export function scooterMode(): ScooterMode {
  if (mode) return mode;
  try {
    mode = localStorage.getItem(KEY) === 'always' ? 'always' : 'hold';
  } catch {
    mode = 'hold';
  }
  return mode;
}

export function setScooterMode(m: ScooterMode): void {
  mode = m;
  try {
    localStorage.setItem(KEY, m);
  } catch {
    // (a private window: the choice lasts until the page closes)
  }
}

/** whether the scooter goes fast this step, with B held or not */
export const scooting = (bHeld: boolean): boolean => (scooterMode() === 'always' ? !bHeld : bHeld);
