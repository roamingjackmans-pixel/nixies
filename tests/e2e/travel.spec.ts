// The Quick Retreat and the Teleporter (scenes/travel.ts), used the way a player would: from the Bag, and from the Map.
// SHOTS=<folder> also saves pictures of the Teleporter's map.
import { expect, test, type Page } from '@playwright/test';

type Top = { kind: string; labels?: string[]; text?: string };
const bot = <T,>(page: Page, fn: string): Promise<T> => page.evaluate(`(async (b) => ${fn})(window.__nx)`) as Promise<T>;
const top = (page: Page): Promise<Top> => bot<Top>(page, 'b.top()');
const key = async (page: Page, k: string, ms = 250): Promise<void> => {
  await page.keyboard.press(k);
  await page.waitForTimeout(ms);
};
/** where places sit on the Map (world/habitat.ts REGION: a higher y is further up the screen), for steering its cursor */
const AT: Record<string, [number, number]> = {
  dozewater: [0, 0], route1: [0, 1], pebblebrook: [0, 2], route2: [1, 2], mulchwood: [2, 2], mulchhollow: [3, 2], route3: [3, 3],
  seacave1: [2, 3], portbrine: [3, 4], route4: [4, 4], grumblegulch: [5, 4],
};
/** move the Map's cursor to a place, the long way round if it has to */
const steer = async (page: Page, to: string): Promise<void> => {
  for (let i = 0; i < 12; i++) {
    const at = (await top(page)).text ?? '';
    if (at === to) return;
    const [x, y] = AT[at] ?? [0, 0];
    const [tx, ty] = AT[to]!;
    await key(page, Math.abs(tx - x) >= Math.abs(ty - y) ? (tx > x ? 'ArrowRight' : 'ArrowLeft') : ty > y ? 'ArrowUp' : 'ArrowDown', 300);
  }
};
const shot = async (page: Page, name: string): Promise<void> => {
  if (process.env.SHOTS) await page.locator('#screen').screenshot({ path: `${process.env.SHOTS}/${name}.png` });
};

/** a new game as Joe, the bot ready; the page's errors are collected in the list returned */
async function newGame(page: Page): Promise<string[]> {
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
  return errors;
}

test('Quick Retreat from the Bag, the Teleporter from the Bag and from the Map, and neither in the League', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = await newGame(page);
  const where = (): Promise<string> => bot<string>(page, 'b.G.save.map');

  // last rested in Port Brine's Care Club, been in Pebblebrook's too, and carrying both
  await bot(page, `(() => { b.give('Shrimpact', 20); b.G.save.flags.starter = 1; b.item('retreat'); b.item('teleporter'); b.G.save.home = { map: 'portbrine_care', x: 5, y: 3 }; })()`);
  await bot(page, 'b.warp("pebblebrook_care")');
  await bot(page, 'b.waitIdle()');
  await bot(page, 'b.warp("route3")');
  await bot(page, 'b.waitIdle()');
  expect(await bot(page, 'b.G.save.flags.cc_pebblebrook')).toBe(1);
  // hurt, to see the Quick Retreat heal it
  await bot(page, '(() => { b.G.save.party[0].hp = 1; })()');

  // the Bag's key items (the fourth pocket, one to the left), Quick Retreat first
  const openKeys = async (): Promise<void> => {
    await key(page, 'm', 500);
    expect(await bot(page, 'b.menu("Bag")')).toBe(true);
    await page.waitForTimeout(400);
    await key(page, 'ArrowLeft', 300);
  };
  await openKeys();
  await key(page, 'z', 400);
  for (let i = 0; i < 10 && (await where()) === 'route3'; i++) await key(page, 'z', 400);
  await expect.poll(where, { timeout: 10_000 }).toBe('portbrine_care');
  // (A through "fed and fussed over")
  await expect.poll(async () => (await top(page)).text ?? '', { timeout: 10_000 }).toContain('fussed over');
  for (let i = 0; i < 10 && (await top(page)).kind !== 'world'; i++) await key(page, 'z', 300);
  await bot(page, 'b.waitIdle()');
  expect(await bot(page, '[b.ow.pl.x, b.ow.pl.y]')).toEqual([5, 3]);
  // and healed
  expect(await bot(page, 'b.G.save.party[0].hp > 1')).toBe(true);
  // (in a Care Club now, which counts as having been to it)
  expect(await bot(page, 'b.G.save.flags.cc_portbrine')).toBe(1);

  // the Teleporter from the Bag: the Map opens, only Care Clubs you have been to can be picked
  await bot(page, 'b.warp("route3")');
  await bot(page, 'b.waitIdle()');
  await openKeys();
  await key(page, 'ArrowDown', 300);
  await key(page, 'z', 600);
  await expect.poll(async () => (await top(page)).kind).toBe('map');
  await shot(page, 'teleporter-map');
  // Route 3 itself cannot be picked
  await key(page, 'z', 400);
  expect((await top(page)).kind).toBe('map');
  await steer(page, 'pebblebrook');
  expect((await top(page)).text).toBe('pebblebrook');
  await key(page, 'z', 400);
  await expect.poll(where, { timeout: 10_000 }).toBe('pebblebrook');
  await bot(page, 'b.waitIdle()');
  // standing at the Care Club's front door: one step up goes in
  const door = await bot<[number, number]>(page, '[b.ow.pl.x, b.ow.pl.y]');

  // the pause menu's Map: MENU on Port Brine goes to its front door
  await key(page, 'm', 500);
  expect(await bot(page, 'b.menu("Map")')).toBe(true);
  await expect.poll(async () => (await top(page)).kind).toBe('map');
  await steer(page, 'portbrine');
  expect((await top(page)).text).toBe('portbrine');
  await shot(page, 'teleporter-pause-map');
  await key(page, 'm', 400);
  await expect.poll(where, { timeout: 10_000 }).toBe('portbrine');
  await bot(page, 'b.waitIdle()');
  // (one step up, through the door)
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(600);
  await page.keyboard.up('ArrowUp');
  await expect.poll(where, { timeout: 10_000 }).toBe('portbrine_care');
  expect(door[1]).toBeGreaterThan(0);

  // Dozewater has no Care Club, but the Teleporter goes to the front door of Mom's house there (2026-12-09)
  await bot(page, 'b.waitIdle()');
  await key(page, 'm', 500);
  expect(await bot(page, 'b.menu("Map")')).toBe(true);
  await expect.poll(async () => (await top(page)).kind).toBe('map');
  await steer(page, 'dozewater');
  expect((await top(page)).text).toBe('dozewater');
  await shot(page, 'teleporter-home');
  await key(page, 'm', 400);
  await expect.poll(where, { timeout: 10_000 }).toBe('dozewater');
  await bot(page, 'b.waitIdle()');
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(600);
  await page.keyboard.up('ArrowUp');
  await expect.poll(where, { timeout: 10_000 }).toBe('home1f');

  // not in the League
  await bot(page, 'b.warp("league1")');
  await bot(page, 'b.waitIdle()');
  await bot(page, 'b.ow.npcs.forEach((n) => { if (n.def.trainer) n.def = { ...n.def, sight: 0 }; })');
  await openKeys();
  await key(page, 'z', 400);
  await expect.poll(async () => (await top(page)).text ?? '').toContain('Nobody leaves the League early');
  for (let i = 0; i < 6; i++) await key(page, 'x', 200);
  expect(await where()).toBe('league1');
  expect(errors).toEqual([]);
});

test('a key item registered in the Bag is used by holding MENU, and a press still opens the menu', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await newGame(page);
  const where = (): Promise<string> => bot<string>(page, 'b.G.save.map');
  await bot(page, `(() => { b.give('Shrimpact', 20); b.G.save.flags.starter = 1; b.item('retreat'); b.G.save.home = { map: 'portbrine_care', x: 5, y: 3 }; })()`);
  await bot(page, 'b.warp("route3")');
  await bot(page, 'b.waitIdle()');
  // the Bag's key pocket: MENU on the Quick Retreat registers it
  await key(page, 'm', 500);
  expect(await bot(page, 'b.menu("Bag")')).toBe(true);
  await page.waitForTimeout(400);
  await key(page, 'ArrowLeft', 300);
  await key(page, 'm', 400);
  expect(await bot(page, 'b.G.save.reg')).toBe('retreat');
  await shot(page, 'registered');
  for (let i = 0; i < 6 && (await top(page)).kind !== 'world'; i++) await key(page, 'x', 300);
  await bot(page, 'b.waitIdle()');
  // a press opens the menu as always
  await key(page, 'm', 500);
  expect((await top(page)).labels).toContain('Bag');
  await key(page, 'x', 400);
  await expect.poll(async () => (await top(page)).kind).toBe('world');
  expect(await where()).toBe('route3');
  // held, it uses the Quick Retreat
  await page.keyboard.down('KeyM');
  await page.waitForTimeout(700);
  await page.keyboard.up('KeyM');
  for (let i = 0; i < 10 && (await where()) === 'route3'; i++) await key(page, 'z', 400);
  await expect.poll(where, { timeout: 10_000 }).toBe('portbrine_care');
  for (let i = 0; i < 10 && (await top(page)).kind !== 'world'; i++) await key(page, 'z', 300);
  // MENU on it again unregisters it
  await bot(page, 'b.waitIdle()');
  await key(page, 'm', 500);
  expect(await bot(page, 'b.menu("Bag")')).toBe(true);
  await page.waitForTimeout(400);
  await key(page, 'ArrowLeft', 300);
  await key(page, 'm', 400);
  expect(await bot(page, 'b.G.save.reg')).toBeUndefined();
  expect(errors).toEqual([]);
});
