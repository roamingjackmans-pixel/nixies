// The Treadmill (scenes/treadmill.ts), the way a player gets and uses it: from the Snack Chef in Port Brine, then from
// the Bag. Running counts as steps at four times the scooter's pace: an egg is laid and one carried hatches.
// SHOTS=<folder> also saves a picture of it.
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

test('the Snack Chef gives the Treadmill; running on it lays an egg and hatches one, four times as fast as scooting', async ({ page }) => {
  test.setTimeout(180_000);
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

  // a Shrimpact to walk with; a Dillow mother and father at the Daycare; one egg in the basket, 150 steps from hatching
  await bot(page, `(() => {
    b.give('Shrimpact', 20);
    b.give('Dillow', 12);
    b.give('Dillow', 12);
    const s = b.G.save;
    s.flags.starter = 1;
    // (the second Dillow went to the Play Pen: one of each family)
    const pair = [s.party.splice(1, 1)[0], s.pen.splice(0, 1)[0]];
    pair[0].sex = 'f';
    pair[1].sex = 'm';
    s.daycare.pair = pair;
    s.daycare.steps = 0;
    const n = JSON.parse(JSON.stringify(pair[0]));
    n.uid = 'egg-test';
    n.lv = 1;
    n.temp = 4; // Stubborn: + Defense, - Attack, marked on the genes card
    s.eggs.push({ n, left: 150, total: 150 });
  })()`);
  expect(await bot(page, 'b.G.save.party.length')).toBe(1);

  // the house beside Port Brine's Care Club: the Snack Chef hands it over
  await bot(page, `b.warp('pt_house2')`);
  await bot(page, 'b.waitIdle()');
  void bot(page, `b.talkTo('a')`);
  await expect.poll(async () => (await top(page)).text ?? '', { timeout: 10_000 }).toContain('treadmill');
  for (let i = 0; i < 12 && (await top(page)).kind !== 'world'; i++) await key(page, 'z', 400);
  expect(await bot(page, 'b.G.save.bag.treadmill')).toBe(1);
  // after that he only looks at how much your Nixies like you
  void bot(page, `b.talkTo('a')`);
  await expect.poll(async () => (await top(page)).kind, { timeout: 10_000 }).not.toBe('world');
  expect((await top(page)).text ?? '').not.toContain('treadmill');
  for (let i = 0; i < 6 && (await top(page)).kind !== 'world'; i++) await key(page, 'x', 400);
  expect((await top(page)).kind).toBe('world');
  expect(await bot(page, 'b.G.save.bag.treadmill')).toBe(1);

  // out into Port Brine, then the Bag's key items (one pocket to the left): the Treadmill is the only one
  await bot(page, `b.warp('portbrine')`);
  await bot(page, 'b.waitIdle()');
  await key(page, 'm', 500);
  expect(await bot(page, 'b.menu("Bag")')).toBe(true);
  await page.waitForTimeout(400);
  await key(page, 'ArrowLeft', 300);
  const steps0 = await bot<number>(page, 'b.G.save.steps');
  const at = await bot<number[]>(page, '[b.ow.pl.x, b.ow.pl.y]');
  await key(page, 'z', 400);
  await expect.poll(async () => (await top(page)).kind, { timeout: 5_000 }).toBe('treadmill');
  expect(await bot(page, 'b.G.save.map')).toBe('portbrine');

  // four times the scooter's pace: a scooter step is 105 ms, so about 38 steps a second
  const t0 = await bot<number>(page, 'b.G.save.steps');
  await page.waitForTimeout(2000);
  const ran = (await bot<number>(page, 'b.G.save.steps')) - t0;
  expect(ran).toBeGreaterThan(45);
  expect(ran).toBeLessThan(100);
  await shot(page, 'treadmill');

  // the carried egg is ready within a few seconds: it hatches (no nickname), and you hop back on
  await expect.poll(async () => (await top(page)).kind, { timeout: 15_000 }).not.toBe('treadmill');
  // the baby and its genes, once it is out
  await expect.poll(async () => (await top(page)).text ?? '', { timeout: 10_000 }).toContain('hatched into');
  await shot(page, 'hatched');
  // after its genes: let it go right there (and yes, for good), so it never reaches the party or the Play Pen
  for (let i = 0; i < 30 && (await top(page)).kind !== 'treadmill'; i++) {
    const tp = await top(page);
    if (tp.labels?.includes('Let it go')) {
      await key(page, 'ArrowDown', 200);
      await key(page, 'z', 400);
    } else if (tp.labels?.[0] === 'No') {
      // "Let it go for good?" (No first)
      await key(page, 'ArrowDown', 200);
      await key(page, 'z', 400);
    } else await key(page, tp.kind === 'menu' ? 'x' : 'z', 400);
  }
  expect((await top(page)).kind).toBe('treadmill');
  expect(await bot(page, 'b.G.save.eggs.length')).toBe(0);
  expect(await bot(page, 'b.G.save.stats.eggsHatched')).toBe(1);
  expect(await bot(page, 'b.G.save.party.length + b.G.save.pen.length')).toBe(1);

  // the Daycare's pair lays an egg after 500 steps
  await expect.poll(() => bot<number>(page, 'b.G.save.daycare.shelf.length'), { timeout: 30_000 }).toBe(1);

  // A does nothing; B and you hop off, right where you stood, and it is back in the Bag
  await key(page, 'z', 400);
  expect((await top(page)).kind).toBe('treadmill');
  await key(page, 'x', 500);
  expect((await top(page)).kind).toBe('world');
  expect(await bot(page, '[b.ow.pl.x, b.ow.pl.y]')).toEqual(at);
  expect(await bot<number>(page, 'b.G.save.steps')).toBeGreaterThan(steps0 + 500);
  expect(await bot(page, 'b.G.save.bag.treadmill')).toBe(1);
  expect(errors).toEqual([]);
});
