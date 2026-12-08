// Time played counts every moment a save is open (src/main.ts, `playClock`): with the pause menu up too, not only
// while walking about, and the game's own clock still stands still there.
import { expect, test, type Page } from '@playwright/test';

type Top = { kind: string; labels?: string[] };
const bot = <T,>(page: Page, fn: string): Promise<T> => page.evaluate(`(async (b) => ${fn})(window.__nx)`) as Promise<T>;
const key = async (page: Page, k: string, ms = 250): Promise<void> => {
  await page.keyboard.press(k);
  await page.waitForTimeout(ms);
};

test('time played runs in the pause menu, the game clock does not', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('./');
  await page.waitForSelector('#screen');
  await page.waitForTimeout(1200);
  for (let i = 0; i < 60 && !(await page.locator('.nx-panel input').count()); i++) await key(page, 'z', 400);
  await page.locator('.nx-panel input').fill('Joe');
  await page.keyboard.press('Enter');
  const title = <T,>(fn: string): Promise<T> => page.evaluate(`(async (t) => ${fn})(window.__nxTitle)`) as Promise<T>;
  await expect.poll(() => title<string[]>('t.top().labels || []')).toContain('The red cap');
  expect(await title<boolean>('t.pick("The red cap")')).toBe(true);
  await page.waitForTimeout(300);
  await key(page, 'z', 400);
  for (let i = 0; i < 40 && !(await page.evaluate(() => !!(window as unknown as { __nx?: unknown }).__nx)); i++) await key(page, 'z');
  await page.waitForFunction(() => !!(window as unknown as { __nx?: unknown }).__nx, undefined, { timeout: 20_000 });
  await bot(page, 'b.waitIdle()');

  // the pause menu
  await key(page, 'm', 500);
  expect((await bot<Top>(page, 'b.top()')).kind).toBe('menu');
  const before = await bot<{ ms: number; time: number }>(page, '({ ms: b.G.save.playMs, time: b.G.save.time })');
  await page.waitForTimeout(2000);
  const after = await bot<{ ms: number; time: number }>(page, '({ ms: b.G.save.playMs, time: b.G.save.time })');
  expect((await bot<Top>(page, 'b.top()')).kind).toBe('menu');
  expect(after.ms - before.ms).toBeGreaterThan(1500);
  expect(after.time).toBe(before.time);
  expect(errors).toEqual([]);
});
