// The Nixipedia's order (starters, each playstyle, legendaries; ◀▶ jump a section) and Dr. Fennimore's Glitter Bomb
// for befriending every kind (2026-12-09). SHOTS=<folder> saves pictures of the list.
import { expect, test, type Page } from '@playwright/test';

type Top = { kind: string; labels?: string[]; text?: string };
const bot = <T,>(page: Page, fn: string): Promise<T> => page.evaluate(`(async (b) => ${fn})(window.__nx)`) as Promise<T>;
const top = (page: Page): Promise<Top> => bot<Top>(page, 'b.top()');
const key = async (page: Page, k: string, ms = 250): Promise<void> => {
  await page.keyboard.press(k);
  await page.waitForTimeout(ms);
};
const shot = async (page: Page, name: string): Promise<void> => {
  if (process.env.SHOTS) await page.locator('#screen').screenshot({ path: `${process.env.SHOTS}/${name}.png` });
};

test('the Nixipedia in sections, and the Glitter Bomb for all of them', async ({ page }) => {
  test.setTimeout(120_000);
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

  // every kind seen and befriended, the Nixipedia and a starter in hand
  await bot(page, `(() => { b.give('Shrimpact', 20); Object.assign(b.G.save.flags, { starter: 1, gotdex: 1, gotStarters: 1, champion: 1 }); b.item('nixipedia'); const all = Array.from({ length: 253 }, (_, i) => i + 1); b.G.save.seen = all.slice(); b.G.save.caught = all.slice(); })()`);

  // the list: starters first; ▶ goes a section on, ◀ from the start of one goes back, so ◀ from the top is the legendaries
  await key(page, 'm', 500);
  expect(await bot(page, 'b.menu("Nixipedia")')).toBe(true);
  await page.waitForTimeout(500);
  await shot(page, 'dex-starters');
  await key(page, 'ArrowRight', 300);
  await shot(page, 'dex-style');
  await key(page, 'ArrowLeft', 300);
  await key(page, 'ArrowLeft', 300);
  await shot(page, 'dex-legendaries');
  for (let i = 0; i < 4 && (await top(page)).kind !== 'world'; i++) await key(page, 'x', 300);
  await expect.poll(async () => (await top(page)).kind).toBe('world');

  // Dr. Fennimore hands over the Glitter Bomb, once
  await bot(page, 'b.warp("lab")');
  await bot(page, 'b.waitIdle()');
  void bot(page, 'b.talkTo("prof")');
  await expect.poll(async () => (await top(page)).text ?? '', { timeout: 15_000 }).toContain('two hundred and fifty-three');
  for (let i = 0; i < 20 && (await top(page)).kind !== 'world'; i++) await key(page, 'z', 300);
  expect(await bot(page, 'b.G.save.bag.glitterbomb')).toBe(1);
  expect(await bot(page, 'b.G.save.flags.gotGlitter')).toBe(1);
  expect(errors).toEqual([]);
});
