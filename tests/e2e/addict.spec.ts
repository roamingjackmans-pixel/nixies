// The Fighting Addict in a Master Tamer's hall (world/trainers.ts addict, world/story.ts addict): he waits until the
// hall's two tamers are beaten, then fights at your strongest Nixie's level minus two, again and again, for coins.
// SHOTS=<folder> also saves a picture of him in the hall.
import { expect, test, type Page } from '@playwright/test';

const bot = <T,>(page: Page, fn: string): Promise<T> => page.evaluate(`(async (b) => ${fn})(window.__nx)`) as Promise<T>;
const key = async (page: Page, k: string, ms = 250): Promise<void> => {
  await page.keyboard.press(k);
  await page.waitForTimeout(ms);
};

test('Fighting Addict Carl: not before the two hall tamers, then at your level minus two (never above Brenda), over and over, until Brenda falls', async ({ page }) => {
  test.setTimeout(240_000);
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
  // every line said, as it comes up
  await page.evaluate(() => {
    const w = window as unknown as { __seen: string[]; __nx: { top(): { text?: string } } };
    w.__seen = [];
    setInterval(() => {
      const t = w.__nx.top().text;
      if (t && w.__seen[w.__seen.length - 1] !== t) w.__seen.push(t);
    }, 40);
  });
  const seen = (): Promise<string[]> => page.evaluate(() => (window as unknown as { __seen: string[] }).__seen);

  // a team of four at 30, the starter chosen, and off to Pebblebrook's hall
  await bot(page, `(() => { for (const n of ['Shrimpact', 'Haymoose', 'Hippowham', 'Unbearable']) b.give(n, 30); b.G.save.flags.starter = 1; })()`);
  await bot(page, 'b.warp("pebblebrook_hall")');
  await bot(page, 'b.waitIdle()');
  if (process.env.SHOTS) await page.locator('#screen').screenshot({ path: `${process.env.SHOTS}/addict-hall.png` });

  // before the hall's two tamers are beaten: house rules (they look the other way for this, or they would stop you
  // on the way to him, as they should)
  await bot(page, 'b.ow.npcs.forEach((n) => { if (n.def.trainer) n.def = { ...n.def, sight: 0 }; })');
  await bot(page, 'b.auto(true)');
  expect(await bot(page, 'b.talkTo("addict1")')).toBe(true);
  await bot(page, 'b.waitIdle()');
  expect(await seen()).toContainEqual(expect.stringContaining("House rules"));
  expect(await bot(page, 'b.battleView()')).toBeFalsy();

  // both beaten: he fights, at 30 - 2, and again
  await bot(page, '(() => { b.flag("t_g1_1"); b.flag("t_g1_2"); })()');
  // the levels of his team, caught in the page whenever a battle is on screen (it is not on top every moment)
  await page.evaluate(() => {
    const w = window as unknown as { __foe: number[] | null; __nx: { battleView(): { s?: { state: { sides: { team: { lv: number }[] }[] } } } | null } };
    w.__foe = null;
    setInterval(() => {
      const s = w.__nx.battleView()?.s?.state.sides[1];
      if (s) w.__foe = s.team.map((t) => t.lv);
    }, 30);
  });
  const foe = (): Promise<number[] | null> => page.evaluate(() => (window as unknown as { __foe: number[] | null }).__foe);
  const gains: number[] = [];
  for (let round = 0; round < 2; round++) {
    await bot(page, 'b.auto(false)');
    await bot(page, 'b.heal()');
    await page.evaluate(() => void ((window as unknown as { __foe: null }).__foe = null));
    const best = await bot<number>(page, 'Math.max(...b.G.save.party.map((n) => n.lv))');
    const money = await bot<number>(page, 'b.G.save.money');
    // the bot plays it (well), his opening line included
    await bot(page, 'b.auto(true, true)');
    // from the hall's door each time (a lost fight wakes you at home)
    await bot(page, 'b.warp("pebblebrook_hall")');
    await bot(page, 'b.waitIdle()');
    void bot(page, 'b.talkTo("addict1")').catch(() => undefined);
    // (your level minus two, but never above Brenda's strongest: 10 in Normy)
    await expect.poll(foe, { timeout: 30_000 }).toEqual(Array(4).fill(Math.min(best - 2, 10)));
    if (process.env.SHOTS && !round) await page.locator('#screen').screenshot({ path: `${process.env.SHOTS}/addict-battle.png` });
    await bot(page, 'b.waitIdle(90000)');
    await expect.poll(() => bot(page, 'b.battleView()'), { timeout: 60_000 }).toBeFalsy();
    await bot(page, 'b.waitIdle()');
    gains.push((await bot<number>(page, 'b.G.save.money')) - money);
  }
  expect((await seen()).some((t) => t.includes('Fighting Addict Carl'))).toBe(true);
  // a win pays the same every time (a loss costs coins instead)
  const won = gains.filter((g) => g > 0);
  expect(won.length).toBeGreaterThan(0);
  expect(new Set(won).size).toBe(1);

  // Brenda beaten: no more fights, only questions
  await bot(page, 'b.flag("stamp1")');
  await bot(page, 'b.warp("pebblebrook_hall")');
  await bot(page, 'b.waitIdle()');
  const money = await bot<number>(page, 'b.G.save.money');
  expect(await bot(page, 'b.talkTo("addict1")')).toBe(true);
  await bot(page, 'b.waitIdle()');
  expect(await seen()).toContainEqual(expect.stringContaining('Brenda lost'));
  expect(await bot<number>(page, 'b.G.save.money')).toBe(money);
  await bot(page, 'b.auto(false)');
  expect(errors).toEqual([]);
});
