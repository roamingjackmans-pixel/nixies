// Items used from the Bag. An evolution item once left the screen black for good after the evolution (and an
// evolution stopped with B used the item up anyway).
import { expect, test, type Page } from '@playwright/test';

type Top = { kind: string; labels?: string[]; title?: string; text?: string };

const bot = <T,>(page: Page, fn: string): Promise<T> => page.evaluate(`(async (b) => ${fn})(window.__nx)`) as Promise<T>;
const top = (page: Page): Promise<Top> => bot<Top>(page, 'b.top()').catch(() => ({ kind: 'none' }));
const fade = (page: Page): Promise<number> => bot<number>(page, 'b.fade()');
const first = (page: Page): Promise<string> => bot<string>(page, 'b.species(b.G.save.party[0].sp).name');
const have = (page: Page, id: string): Promise<number> => bot<number>(page, `b.G.save.bag[${JSON.stringify(id)}] ?? 0`);
const key = async (page: Page, k: string, ms = 300): Promise<void> => {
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
  for (let i = 0; i < 60 && !(await page.locator('.nx-panel input').count()); i++) {
    await page.keyboard.press('z');
    await page.waitForTimeout(400);
  }
  await page.locator('.nx-panel input').fill('Joe');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  for (let i = 0; i < 40 && !(await page.evaluate(() => !!(window as unknown as { __nx?: unknown }).__nx)); i++) {
    await page.keyboard.press('z');
    await page.waitForTimeout(250);
  }
  await bot(page, 'b.waitIdle()');
  return errors;
}

/** pause menu > Bag > the first item > the first Nixie in the party */
async function useFirstItem(page: Page): Promise<void> {
  await key(page, 'm', 500);
  expect((await top(page)).labels?.[1]).toBe('Bag');
  await key(page, 'ArrowDown');
  await key(page, 'z', 600);
  await key(page, 'z', 600);
  await key(page, 'z', 600);
}

/** the evolution has started */
async function changing(page: Page): Promise<void> {
  await page.waitForFunction(() => (window as unknown as { __nx: { top(): { text?: string } } }).__nx.top().text?.includes('is changing'), undefined, { timeout: 10_000 });
}

/** wait for the evolution's last line (the flashing in between looks like any other screen to the bot), then press
 A through text until the Bag is back */
async function readOn(page: Page, last: string): Promise<void> {
  await page.waitForFunction((w) => !!(window as unknown as { __nx: { top(): { text?: string } } }).__nx.top().text?.includes(w), last, { timeout: 15_000 });
  for (let i = 0; i < 60; i++) {
    const t = await top(page);
    if (t.kind === 'other' && (await fade(page)) === 0) return;
    if (t.kind === 'text') await page.keyboard.press('z');
    await page.waitForTimeout(300);
  }
  throw new Error(`still waiting; on top ${JSON.stringify(await top(page))}, faded ${await fade(page)}`);
}

test('an evolution item from the Bag: the screen comes back afterwards, and stopping it keeps the item', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await newGame(page);
  await bot(page, `(b.give('Urchild', 20), b.item('blueprints', 2))`);
  expect(await first(page)).toBe('Urchild');

  // stopped with B while it flashes: still an Urchild, the Blueprints kept, and the Bag back on screen
  await useFirstItem(page);
  await changing(page);
  await page.waitForTimeout(2000);
  await key(page, 'x');
  await readOn(page, 'stopped changing');
  expect(await first(page)).toBe('Urchild');
  expect(await have(page, 'blueprints')).toBe(2);

  // all the way: an Urchitect, one Blueprints used, and the Bag back on screen (it used to stay black)
  await key(page, 'z', 600);
  await key(page, 'z', 600);
  await changing(page);
  await readOn(page, 'Congratulations');
  expect(await first(page)).toBe('Urchitect');
  expect(await have(page, 'blueprints')).toBe(1);
  expect(await fade(page)).toBe(0);

  // and out of the Bag and the menu to the map, where you can walk again
  await key(page, 'x');
  await key(page, 'x');
  expect((await top(page)).kind).toBe('world');
  expect(errors).toEqual([]);
});
