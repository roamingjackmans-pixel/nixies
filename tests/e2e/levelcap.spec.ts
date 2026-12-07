// The Level cap rule's message (2026-12-06): a Nixie at the cap is told so once, and not after every battle, until you
// beat the Master Tamer and the cap goes up.
import { expect, test, type Page } from '@playwright/test';

type Top = { kind: string; labels?: string[]; title?: string; text?: string };

const bot = <T,>(page: Page, fn: string): Promise<T> => page.evaluate(`(async (b) => ${fn})(window.__nx)`) as Promise<T>;
const top = (page: Page): Promise<Top> => bot<Top>(page, 'b.top()').catch(() => ({ kind: 'none' }));
const key = async (page: Page, k: string, ms = 250): Promise<void> => {
  await page.keyboard.press(k);
  await page.waitForTimeout(ms);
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
  return errors;
}

/** a wild battle played by the bot; every line of text that came up on the way (caught as each box opens) */
async function fight(page: Page, who: string): Promise<string[]> {
  await page.evaluate(async () => {
    const core = await import(/* @vite-ignore */ `${location.pathname}src/engine/core.ts`);
    const w = window as unknown as { __said: { lines?: string[] }[]; __spy?: boolean };
    w.__said = [];
    if (w.__spy) return;
    w.__spy = true;
    const layers = core.layers as { lines?: string[] }[];
    const push = layers.push.bind(layers);
    layers.push = (...items: { lines?: string[] }[]): number => {
      // (a box's words are put in just after it opens: the box is kept and read at the end)
      for (const l of items) if (l.lines) w.__said.push(l);
      return push(...items);
    };
  });
  await bot(page, 'b.auto(true)');
  void bot(page, `b.wild('${who}', 3)`);
  // until the battle is up, then until the world is back
  await expect.poll(async () => (await top(page)).kind, { timeout: 10_000 }).not.toBe('world');
  await expect.poll(async () => (await top(page)).kind, { timeout: 60_000 }).toBe('world');
  await bot(page, 'b.auto(false)');
  return page.evaluate(() => (window as unknown as { __said: { lines: string[] }[] }).__said.map((l) => l.lines.join(' ')));
}

test('a Nixie at the level cap is told so after one battle, not after every one', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await newGame(page);
  await bot(page, 'b.waitIdle()');
  // the Level cap rule on, and a party that is already at it (Brenda's cap is 10 in Normy)
  await bot(page, `(() => { b.G.save.rules = { ...b.G.save.rules, cap: true }; b.G.save.party = []; b.give('Squirrage', 10); b.G.save.flags.starter = 1; })()`);
  await bot(page, `b.warp('route1')`);
  await bot(page, 'b.waitIdle()');
  const first = await fight(page, 'Peepsqueak');
  expect(first.some((l) => l.includes('at the level cap')), first.join(' | ')).toBe(true);
  const second = await fight(page, 'Nibblit');
  expect(second.some((l) => l.includes('at the level cap')), second.join(' | ')).toBe(false);
  // when the cap goes up (Brenda beaten) it would be told again at the new cap: the flag holds the cap it was told at
  const told = await bot<number>(page, `b.G.save.flags['capTold_' + b.G.save.party[0].uid] ?? 0`);
  expect(told).toBe(10);
  expect(errors).toEqual([]);
});
