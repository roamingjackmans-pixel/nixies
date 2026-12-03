// Two players at the Friend Desk: they open a room, trade a Nixie each way, and battle.
// Needs the account server on :3031 (npm run dev starts it; the test is skipped when it is not there).
import { expect, test, type BrowserContext, type Page } from '@playwright/test';

const API = 'http://localhost:3031/games/shoallhell/api';

async function account(tag: string): Promise<string | null> {
  try {
    const r = await fetch(`${API}/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `nx-${tag}-${Date.now()}@example.test`, password: `pw-${Math.random().toString(36).slice(2)}-Aa1`, name: tag }),
    });
    if (!r.ok) return null;
    return ((await r.json()) as { token: string }).token;
  } catch {
    return null;
  }
}

interface Bot {
  G: { save: { party: { sp: number; hp: number; uid: string }[]; stats: Record<string, number> } };
  ow: { map: { id: string } };
  auto(on: boolean): void;
  give(who: string, lv: number): void;
  warp(map: string): Promise<void>;
  waitIdle(ms?: number): Promise<boolean>;
  talkTo(id: string): Promise<boolean>;
  menu(label: string, ms?: number): Promise<boolean>;
  waitMenu(label: string, ms?: number): Promise<boolean>;
  top(): { kind: string; labels?: string[]; title?: string };
}
const bot = (page: Page) => ({
  run: <T>(fn: (nx: Bot) => T | Promise<T>): Promise<T> => page.evaluate(fn as never, undefined).catch((e) => {
    throw e;
  }) as Promise<T>,
});

async function start(ctx: BrowserContext, token: string, name: string, team: string[]): Promise<Page> {
  const page = await ctx.newPage();
  await page.addInitScript((t) => localStorage.setItem('shoallhell.token', t), token);
  await page.goto('./');
  await page.waitForSelector('#screen');
  await page.waitForTimeout(1800);
  // New game: on a cold dev server the title menu can take a moment, so ask until the name box shows
  for (let i = 0; i < 60 && !(await page.locator('.nx-panel input').count()); i++) {
    await page.keyboard.press('z');
    await page.waitForTimeout(400);
  }
  await page.locator('.nx-panel input').fill(name);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  for (let i = 0; i < 40 && !(await page.evaluate(() => !!(window as unknown as { __nx?: unknown }).__nx)); i++) {
    await page.keyboard.press('z');
    await page.waitForTimeout(250);
  }
  await page.evaluate(async (names) => {
    const nx = (window as unknown as { __nx: Bot }).__nx;
    for (const n of names) nx.give(n, 30);
    await nx.warp('mulchhollow_care');
    await nx.waitIdle();
  }, team);
  return page;
}

test('two friends trade a Nixie and then battle', async ({ browser }) => {
  const [ta, tb] = await Promise.all([account('Ann'), account('Bob')]);
  test.skip(!ta || !tb, 'the account server is not running on :3031');
  const ca = await browser.newContext();
  const cb = await browser.newContext();
  const a = await start(ca, ta!, 'Ann', ['Shrimpact', 'Dillow', 'Axolittle', 'Peepsqueak']);
  const b = await start(cb, tb!, 'Bob', ['Jellybeam', 'Knuckub', 'Hisskid', 'Larvalous']);
  const errors: string[] = [];
  for (const p of [a, b]) p.on('pageerror', (e) => errors.push(String(e)));
  const nx = <T>(page: Page, fn: (nx: Bot) => T | Promise<T>): Promise<T> => page.evaluate(`(${fn.toString()})(window.__nx)`) as Promise<T>;

  // Ann opens a room
  nx(a, (x) => x.talkTo('link')).catch(() => undefined);
  expect(await nx(a, (x) => x.menu('Open a room'))).toBe(true);
  await a.waitForFunction(() => !!(window as unknown as { __nxRoom?: string }).__nxRoom, undefined, { timeout: 20_000 });
  const code = await a.evaluate(() => (window as unknown as { __nxRoom: string }).__nxRoom);
  expect(code).toMatch(/^\d{4,6}$/);

  // Bob joins with the code
  nx(b, (x) => x.talkTo('link')).catch(() => undefined);
  expect(await nx(b, (x) => x.menu('Join with a code'))).toBe(true);
  await b.locator('.nx-panel input').fill(code);
  await b.keyboard.press('Enter');

  // a trade: each offers the first Nixie in their party (both of these only evolve when traded)
  expect(await nx(a, (x) => x.menu('Trade Nixies'))).toBe(true);
  const firstA = await nx(a, (x) => x.G.save.party[0]!.sp);
  const firstB = await nx(b, (x) => x.G.save.party[0]!.sp);
  expect(await nx(a, (x) => x.menu('Shrimpact'))).toBe(true);
  expect(await nx(b, (x) => x.menu('Jellybeam'))).toBe(true);
  expect(await nx(a, (x) => x.menu('Yes'))).toBe(true);
  expect(await nx(b, (x) => x.menu('Yes'))).toBe(true);
  // both got the other's Nixie, and both evolved from the trade (the evolution show takes a while). Bob has nothing
  // to choose until the battle, so his bot presses A for him. Ann's must not: the room's menu comes back by itself
  // with the cursor on "Trade Nixies", and a bot pressing A has offered her next Nixie before anyone can stop it.
  // She reads on to that menu instead (A through text, and only text).
  await nx(b, (x) => x.auto(true));
  expect(await nx(a, (x) => x.waitMenu('Trade Nixies', 60_000))).toBe(true);
  expect(await nx(a, (x) => x.G.save.party[0]!.sp)).toBe(firstB + 1);
  await expect.poll(() => nx(b, (x) => x.G.save.party[0]!.sp), { timeout: 60_000, intervals: [100] }).toBe(firstA + 1);
  expect(await nx(a, (x) => x.G.save.party.length)).toBe(4);
  expect(await nx(b, (x) => x.G.save.party.length)).toBe(4);
  expect(await nx(a, (x) => x.G.save.stats.trades)).toBe(1);

  // a battle, played by both bots
  expect(await nx(a, (x) => x.menu('Battle (everyone'))).toBe(true);
  await nx(a, (x) => x.auto(true));
  await expect.poll(async () => (await nx(a, (x) => x.G.save.stats.friendBattles ?? 0)) + (await nx(b, (x) => x.G.save.stats.friendBattles ?? 0)), { timeout: 200_000, intervals: [1000] }).toBe(2);
  const wins = (await nx(a, (x) => x.G.save.stats.friendWins ?? 0)) + (await nx(b, (x) => x.G.save.stats.friendWins ?? 0));
  expect(wins).toBe(1);
  // nobody's real team was hurt
  for (const p of [a, b]) for (const hp of await nx(p, (x) => x.G.save.party.map((n) => n.hp))) expect(hp).toBeGreaterThan(0);
  // (the bots are still pressing A, so from here on Ann is trading again: nothing after this may count on the room)
  expect(errors).toEqual([]);
  void bot;
});
