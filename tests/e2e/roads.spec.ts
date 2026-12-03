// Two rules of the road: a save opened with everyone knocked out starts at the place you last rested, and the road on
// from a Master Tamer's town is shut until you have their stamp. SHOTS=<folder> also saves pictures of the closed and
// open roads there.
import { expect, test, type Page } from '@playwright/test';

type Save = { map: string; x: number; y: number; money: number; party: { hp: number }[]; flags: Record<string, number>; home: { map: string } };
type Top = { kind: string; labels?: string[]; text?: string };

const bot = <T,>(page: Page, fn: string): Promise<T> => page.evaluate(`(async (b) => ${fn})(window.__nx)`) as Promise<T>;
const top = (page: Page): Promise<Top> => bot<Top>(page, 'b.top()').catch(() => ({ kind: 'none' }));
const save = (page: Page): Promise<Save> => bot<Save>(page, 'JSON.parse(JSON.stringify(b.G.save))');
const stored = (page: Page): Promise<Save> => page.evaluate(() => JSON.parse(localStorage.getItem('nixies.save.v1') ?? 'null'));
/** with SHOTS set: stand just inside a town's gate, facing out, and save a picture */
const shot = async (page: Page, name: string, d: 'n' | 'e'): Promise<void> => {
  if (!process.env.SHOTS) return;
  await bot(page, `(async () => {
    const m = b.ow.map;
    const g = m.gates.${d};
    await b.walkTo(...(${JSON.stringify(d)} === 'n' ? [g, 4] : [m.w - 5, g]));
    b.ow.pl.dir = ${d === 'n' ? 1 : 3};
  })()`);
  await page.waitForTimeout(3000);
  await page.locator('#screen').screenshot({ path: `${process.env.SHOTS}/${name}.png` });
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
  await page.locator('.nx-panel input').fill('Tess');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  for (let i = 0; i < 60 && !(await page.evaluate(() => !!(window as unknown as { __nx?: unknown }).__nx)); i++) {
    await page.keyboard.press('z');
    await page.waitForTimeout(250);
  }
  await page.waitForFunction(() => !!(window as unknown as { __nx?: unknown }).__nx, undefined, { timeout: 20_000 });
  await bot(page, 'b.waitIdle()');
  await bot(page, `(() => {
    for (const [n, lv] of [['Squirrage', 40], ['Dillow', 20]]) b.give(n, lv);
    b.G.save.flags.starter = 1;
    b.G.save.money = 1000;
  })()`);
  return errors;
}

test('a save left with every Nixie knocked out opens where you last rested, with everyone fed', async ({ page }) => {
  const errors = await newGame(page);
  await bot(page, 'b.auto(false)');
  // out on Route 1, the whole party down, as if a battle had just been lost: then the game is closed
  await bot(page, `b.warp('route1')`);
  await bot(page, 'b.waitIdle()');
  await bot(page, 'void b.G.save.party.forEach((n) => (n.hp = 0))');
  await page.keyboard.press('m');
  expect(await bot<boolean>(page, `b.menu('Quit')`)).toBe(true);
  expect(await bot<boolean>(page, `b.menu('Yes')`)).toBe(true);
  await expect.poll(async () => (await top(page)).labels ?? [], { timeout: 15_000 }).toContain('Continue');
  const left = await stored(page);
  expect(left.map).toBe('route1');
  expect(left.party.every((n) => n.hp === 0)).toBe(true);

  // Continue: not Route 1 with nobody able to fight, but home, fed, a few coins lighter, and told so
  await page.evaluate(() => {
    (window as unknown as { __old: unknown }).__old = (window as unknown as { __nx: unknown }).__nx;
  });
  expect(await bot<boolean>(page, `b.menu('Continue')`)).toBe(true);
  await page.waitForFunction(() => (window as unknown as { __nx: unknown }).__nx !== (window as unknown as { __old: unknown }).__old, undefined, { timeout: 15_000 });
  await expect.poll(async () => (await top(page)).text ?? '', { timeout: 15_000 }).toContain('You wake up at');
  const woke = await save(page);
  expect(woke.map).toBe(left.home.map);
  expect(woke.party.every((n) => n.hp > 0)).toBe(true);
  expect(woke.money).toBe(920);
  await page.keyboard.press('z');
  await bot(page, 'b.waitIdle()');
  await expect.poll(async () => (await stored(page)).map).toBe(left.home.map);
  expect((await stored(page)).party.every((n) => n.hp > 0)).toBe(true);
  expect(errors).toEqual([]);
});

test('the road north of Mulch Hollow is shut until Coach Kyle is beaten', async ({ page }) => {
  const errors = await newGame(page);
  // the bot reads text by itself when auto is on: this test reads what the marshal says
  await bot(page, 'b.auto(false)');
  const people = (): Promise<string[]> => bot<string[]>(page, 'b.ow.npcs.map((n) => n.def.id)');
  await bot(page, `b.warp('mulchhollow')`);
  await bot(page, 'b.waitIdle()');
  expect(await people()).toEqual(expect.arrayContaining(['road2a', 'road2b']));
  expect(await people()).not.toContain('road2c');
  await shot(page, 'road2-shut', 'n');
  // no way through: the two marshals fill the road, and they say why
  expect(await bot<boolean>(page, `b.exit('n')`)).toBe(false);
  expect(await bot<string>(page, 'b.ow.map.id')).toBe('mulchhollow');
  void bot(page, `b.talkTo('road2a')`);
  await expect.poll(async () => (await top(page)).text ?? '', { timeout: 20_000 }).toContain('Coach Kyle');
  for (let i = 0; i < 20 && (await top(page)).kind !== 'world'; i++) {
    await page.keyboard.press('z');
    await page.waitForTimeout(250);
  }
  await bot(page, 'b.waitIdle()');

  // with the stamp they are out of the road (one stays beside it), and the way north is open
  await bot(page, `(() => { b.G.save.flags.stamp2 = 1; })()`);
  await bot(page, `b.warp('mulchhollow')`);
  await bot(page, 'b.waitIdle()');
  expect(await people()).toContain('road2c');
  expect(await people()).not.toContain('road2a');
  await shot(page, 'road2-open', 'n');
  if (process.env.SHOTS) {
    // an east road, too
    await bot(page, `b.warp('cinderhaven')`);
    await bot(page, 'b.waitIdle()');
    await shot(page, 'road7-shut', 'e');
    await bot(page, `b.warp('mulchhollow')`);
    await bot(page, 'b.waitIdle()');
  }
  expect(await bot<boolean>(page, `b.exit('n')`)).toBe(true);
  expect(await bot<string>(page, 'b.ow.map.id')).toBe('route3');
  expect((await save(page)).flags.past2).toBeUndefined();

  // a save that was already beyond the road without the stamp keeps it open, so it can walk back and earn it
  await bot(page, `(() => { delete b.G.save.flags.stamp2; })()`);
  await bot(page, `b.warp('route3')`);
  await bot(page, 'b.waitIdle()');
  expect((await save(page)).flags.past2).toBe(1);
  expect(await bot<boolean>(page, `b.exit('s')`)).toBe(true);
  expect(await bot<string>(page, 'b.ow.map.id')).toBe('mulchhollow');
  expect(await people()).not.toContain('road2a');
  expect(errors).toEqual([]);
});
