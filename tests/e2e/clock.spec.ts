// Day and night (1.1.0): the game's own clock, resting with Jerry Timemaster at a Care Club, and Nixies that only come
// out in one light. SHOTS=<folder> also saves pictures of the new screens there.
import { expect, test, type Page } from '@playwright/test';

type Top = { kind: string; labels?: string[]; title?: string; text?: string };

const bot = <T,>(page: Page, fn: string): Promise<T> => page.evaluate(`(async (b) => ${fn})(window.__nx)`) as Promise<T>;
const top = (page: Page): Promise<Top> => bot<Top>(page, 'b.top()').catch(() => ({ kind: 'none' }));
const key = async (page: Page, k: string, ms = 250): Promise<void> => {
  await page.keyboard.press(k);
  await page.waitForTimeout(ms);
};
const shot = async (page: Page, name: string): Promise<void> => {
  if (process.env.SHOTS) await page.locator('#screen').screenshot({ path: `${process.env.SHOTS}/${name}.png` });
};
/** press A through text boxes (only those) until something else is on top */
const readOn = async (page: Page, until: (t: Top) => boolean, tries = 80): Promise<void> => {
  for (let i = 0; i < tries; i++) {
    const t = await top(page);
    if (until(t)) return;
    if (t.kind === 'text') await page.keyboard.press('z');
    await page.waitForTimeout(250);
  }
  throw new Error(`still waiting; on top: ${JSON.stringify(await top(page))}`);
};

async function newGame(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('./');
  await page.waitForSelector('#screen');
  await page.waitForTimeout(1200);
  for (let i = 0; i < 60 && !(await page.locator('.nx-panel input').count()); i++) await key(page, 'z', 400);
  await page.locator('.nx-panel input').fill('Tess');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  for (let i = 0; i < 60 && !(await page.evaluate(() => !!(window as unknown as { __nx?: unknown }).__nx)); i++) await key(page, 'z');
  await page.waitForFunction(() => !!(window as unknown as { __nx?: unknown }).__nx, undefined, { timeout: 20_000 });
  await bot(page, `(() => { b.give('Squirrage', 30); b.G.save.flags.starter = 1; })()`);
  return errors;
}

test('Jerry Timemaster rests you until night, and the clock only runs while you walk about', async ({ page }) => {
  const errors = await newGame(page);
  // a new game starts at two in the afternoon
  const start = await bot<number>(page, 'b.time()');
  expect(start).toBeGreaterThanOrEqual(14 * 60);
  expect(start).toBeLessThan(14 * 60 + 30);
  await bot(page, `b.warp('pebblebrook_care')`);
  await bot(page, 'b.waitIdle()');
  await bot(page, 'b.time(14 * 60)');
  void bot(page, `b.talkTo('jerry')`);
  await readOn(page, (t) => t.kind === 'menu');
  const menu = await top(page);
  expect(menu.labels).toEqual(['Dawn (5:00 AM)', 'Day (9:00 AM)', 'Dusk (5:00 PM)', 'Night (9:00 PM)', 'Not now']);
  await shot(page, 'jerry-menu');
  // while his menu is up the clock stands still
  const held = await bot<number>(page, 'b.time()');
  await page.waitForTimeout(1500);
  expect(await bot<number>(page, 'b.time()')).toBe(held);
  expect(await bot<boolean>(page, `b.menu('Night', 4000)`)).toBe(true);
  // the screen goes dark, the clock moves on, Jerry says his piece
  await readOn(page, (t) => t.kind === 'text');
  expect((await top(page)).text).toContain('9:00 PM');
  await readOn(page, (t) => t.kind === 'world');
  const night = await bot<number>(page, 'b.time()');
  expect(night).toBeGreaterThanOrEqual(21 * 60);
  expect(night).toBeLessThan(21 * 60 + 5);
  // and walking about, it runs: a game minute every two seconds
  await page.waitForTimeout(4200);
  expect(await bot<number>(page, 'b.time()')).toBeGreaterThan(night + 1.5);
  // it is in the save
  await shot(page, 'care-club-at-night');
  expect(errors).toEqual([]);
});

test('Shadekit only comes out at night on Route 1, and Peepsqueak only by day; each light has its one rare kind', async ({ page }) => {
  const errors = await newGame(page);
  await bot(page, `b.warp('route1')`);
  await bot(page, 'b.waitIdle()');
  await bot(page, 'b.time(22 * 60)');
  const night = await bot<string[]>(page, 'b.roll(600)');
  await shot(page, 'route1-at-night');
  await bot(page, 'b.time(12 * 60)');
  const day = await bot<string[]>(page, 'b.roll(600)');
  await bot(page, 'b.time(18 * 60)');
  const dusk = await bot<string[]>(page, 'b.roll(600)');
  expect(new Set(night)).toEqual(new Set(['Bookwurm', 'Hisskid', 'Rascoon', 'Shadekit', 'Omenling']));
  expect(new Set(day)).toEqual(new Set(['Peepsqueak', 'Nibblit', 'Chickpea', 'Gustlet', 'Knuckub']));
  expect(new Set(dusk)).toEqual(new Set(['Larvalous', 'Sheepish', 'Lumicygnet', 'Dewcalf', 'Glimkit']));
  // the rare one: about one in thirty, against about one in four for each of the others
  const share = (list: string[], name: string): number => list.filter((n) => n === name).length / list.length;
  expect(share(night, 'Omenling')).toBeLessThan(0.08);
  expect(share(night, 'Shadekit')).toBeGreaterThan(0.15);
  expect(share(day, 'Knuckub')).toBeLessThan(0.08);
  expect(errors).toEqual([]);
});

test('a save from before the roads became labyrinths never opens inside a wall', async ({ page }) => {
  const errors = await newGame(page);
  // standing where Jerry's clock is now, and where a tree is now on Route 1
  for (const [map, x, y] of [['pebblebrook_care', 1, 5], ['pebblebrook_care', 1, 6], ['route1', 0, 10], ['route1', 2, 20]] as const) {
    await bot(page, `b.ow.run(() => b.ow.go('${map}', [${x}, ${y}, 1]))`);
    await bot(page, 'b.waitIdle()');
    const where = await bot<{ x: number; y: number; free: boolean }>(page, '({ x: b.ow.pl.x, y: b.ow.pl.y, free: b.ow.free(b.ow.pl.x, b.ow.pl.y) })');
    expect(where.free, `${map} ${x},${y} -> ${where.x},${where.y}`).toBe(true);
    expect(Math.abs(where.x - x) + Math.abs(where.y - y), map).toBeLessThan(8);
  }
  expect(errors).toEqual([]);
});
