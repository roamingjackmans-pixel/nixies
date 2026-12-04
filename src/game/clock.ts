// The game's own clock (1.1.0). It is kept in the save (Save.time, minutes past midnight), never read off the
// device: one game day is 48 minutes of walking about (a game minute every two seconds), and it stands still in
// battles, menus and while anyone is talking. Jerry Timemaster at any Care Club moves it on to the next dawn, day,
// dusk or night. Pure: nothing here looks at the real time.

/** the three kinds of light: low light at dawn (5 to 9 am) and dusk (5 to 9 pm), day between, night after */
export type Band = 'day' | 'low' | 'night';
export const BANDS: readonly Band[] = ['day', 'low', 'night'];

export const DAY_MINUTES = 24 * 60;
/** real milliseconds per game minute: 1440 of them make 48 real minutes */
export const MS_PER_MINUTE = 2000;
/** where a new game starts: two in the afternoon, as the story says */
export const START_TIME = 14 * 60;

/** what time Jerry can move the clock on to, in the order he offers them */
export const REST_TO: readonly { name: string; at: number }[] = [
  { name: 'Dawn', at: 5 * 60 },
  { name: 'Day', at: 9 * 60 },
  { name: 'Dusk', at: 17 * 60 },
  { name: 'Night', at: 21 * 60 },
];

const wrap = (min: number): number => ((min % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;

/** the light at a time of day */
export function bandAt(min: number): Band {
  const h = Math.floor(wrap(min) / 60);
  if (h >= 9 && h < 17) return 'day';
  if ((h >= 5 && h < 9) || (h >= 17 && h < 21)) return 'low';
  return 'night';
}

/** the clock after `ms` of walking about */
export function advance(min: number, ms: number): number {
  return wrap(min + ms / MS_PER_MINUTE);
}

/** how many game minutes from `from` until the clock next reads `to` (a whole day if it reads it now) */
export function until(from: number, to: number): number {
  const d = wrap(to - from);
  return d === 0 ? DAY_MINUTES : d;
}

/** "2:05 PM" */
export function clockText(min: number): string {
  const m = Math.floor(wrap(min));
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, '0');
  return `${h % 12 === 0 ? 12 : h % 12}:${mm} ${h < 12 ? 'AM' : 'PM'}`;
}

/** what a band is called on screen and in the Nixipedia */
export const BAND_NAME: Record<Band, string> = { day: 'Day', low: 'Dawn and dusk', night: 'Night' };
/** the hours of a band, in words */
export const BAND_HOURS: Record<Band, string> = { day: '9 AM to 5 PM', low: '5 to 9, morning and evening', night: '9 PM to 5 AM' };

/** a set of bands in words: "by day", "at dawn and dusk", "at night", "by day and at night"; any time for all three */
export function whenText(bands: readonly Band[]): string {
  const have = BANDS.filter((b) => bands.includes(b));
  if (have.length === 3 || !have.length) return 'at any time';
  const word: Record<Band, string> = { day: 'by day', low: 'at dawn and dusk', night: 'at night' };
  return have.map((b) => word[b]).join(have.length === 2 ? ' and ' : ', ');
}
