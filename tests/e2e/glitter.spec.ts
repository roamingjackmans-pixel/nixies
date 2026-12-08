// A glittering wild Nixie all but blows up in stars as it appears (BattleView.glitterBurst in src/scenes/battle.ts),
// then says so. SHOTS=<folder> saves a picture every tenth of a second through the burst.
import { expect, test, type Page } from '@playwright/test';

type Top = { kind: string; text?: string };
const bot = <T,>(page: Page, fn: string): Promise<T> => page.evaluate(`(async (b) => ${fn})(window.__nx)`) as Promise<T>;
const key = async (page: Page, k: string, ms = 250): Promise<void> => {
  await page.keyboard.press(k);
  await page.waitForTimeout(ms);
};

test('a glittering wild Nixie bursts into stars, then says it glitters', async ({ page }) => {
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
  await bot(page, 'b.give("Ocelattle", 8)');

  // every line the battle shows, as it goes (the glitter line is up for under a second)
  await page.evaluate(() => {
    const w = window as unknown as { __nx: { top(): Top }; __seen: string[] };
    w.__seen = [];
    setInterval(() => w.__seen.push(w.__nx.top().text ?? ''), 50);
  });
  // (the battle is still waiting for a move when the test ends)
  void bot(page, 'b.wild("Ocelattle", 5, true)').catch(() => undefined);
  if (process.env.SHOTS) {
    await page.waitForTimeout(150);
    for (let i = 0; i < 16; i++) {
      await page.locator('#screen').screenshot({ path: `${process.env.SHOTS}/glitter-${String(i).padStart(2, '0')}.png` });
      await page.waitForTimeout(100);
    }
  }
  await expect.poll(() => page.evaluate(() => (window as unknown as { __seen: string[] }).__seen.join('|')), { timeout: 15_000 }).toContain('It glitters!');
  expect(errors).toEqual([]);
});
