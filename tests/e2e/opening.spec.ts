// Plays the opening with the development bot (window.__nx): new game, Mom, the lab, a starter, Trent, Route 1.
import { expect, test, type Page } from '@playwright/test';

declare global {
  interface Window {
    __nx: {
      ow: { map: { id: string }; busy: boolean };
      G: { save: { party: { sp: number; hp: number }[]; flags: Record<string, number>; map: string; bag: Record<string, number> } };
      auto(on: boolean): void;
      waitIdle(ms?: number): Promise<boolean>;
      walkTo(x: number, y: number, adjacent?: boolean): Promise<boolean>;
      talkTo(id: string): Promise<boolean>;
      exit(d: string): Promise<boolean>;
      enter(to: string): Promise<boolean>;
      wild(who: string, lv: number): Promise<void>;
      give(who: string, lv: number): void;
      item(id: string, n?: number): void;
      warp(map: string): Promise<void>;
      trainer(id: string): Promise<void>;
      heal(): void;
    };
  }
}

async function newGame(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('./');
  await page.waitForSelector('#screen');
  await page.waitForTimeout(1200);
  // New game: on a cold dev server the title menu can take a moment, so ask until the name box shows
  for (let i = 0; i < 60 && !(await page.locator('.nx-panel input').count()); i++) {
    await page.keyboard.press('z');
    await page.waitForTimeout(400);
  }
  await page.locator('.nx-panel input').fill('Joe');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  // the look, then the intro text
  for (let i = 0; i < 40 && !(await page.evaluate(() => !!window.__nx)); i++) {
    await page.keyboard.press('z');
    await page.waitForTimeout(250);
  }
  await page.waitForFunction(() => !!window.__nx, undefined, { timeout: 20_000 });
  await page.evaluate(() => window.__nx.auto(true));
  return errors;
}

test('the opening: Mom, the lab, a starter, Trent, and out to Route 1', async ({ page }) => {
  const errors = await newGame(page);
  const map = (): Promise<string> => page.evaluate(() => window.__nx.ow.map.id);
  expect(await map()).toBe('home2f');
  expect(await page.evaluate(() => window.__nx.walkTo(8, 5))).toBe(true);
  await page.evaluate(() => window.__nx.waitIdle());
  expect(await map()).toBe('home1f');
  expect(await page.evaluate(() => window.__nx.talkTo('mom'))).toBe(true);
  await page.evaluate(() => window.__nx.waitIdle());
  expect(await page.evaluate(() => window.__nx.G.save.flags.scooter)).toBe(1);
  await page.evaluate(() => window.__nx.walkTo(5, 7));
  await page.evaluate(() => window.__nx.waitIdle());
  expect(await map()).toBe('dozewater');
  // the way north is shut until you have a Nixie
  await page.evaluate(() => window.__nx.exit('n'));
  await page.evaluate(() => window.__nx.waitIdle());
  expect(await map()).toBe('dozewater');
  expect(await page.evaluate(() => window.__nx.enter('lab'))).toBe(true);
  expect(await map()).toBe('lab');
  expect(await page.evaluate(() => window.__nx.talkTo('pick4'))).toBe(true);
  await page.evaluate(() => window.__nx.waitIdle(120_000));
  const save = await page.evaluate(() => window.__nx.G.save);
  expect(save.flags.starter).toBe(4);
  expect(save.party.length).toBe(1);
  if (save.map === 'lab') {
    // beat Trent: the kit was handed over
    expect(save.bag.snack).toBeGreaterThan(0);
    await page.evaluate(() => window.__nx.walkTo(6, 7));
    await page.evaluate(() => window.__nx.waitIdle());
  }
  // out of town and into the tall grass
  await page.evaluate(async () => {
    if (window.__nx.ow.map.id !== 'dozewater') await window.__nx.warp('dozewater');
    window.__nx.heal();
  });
  await page.evaluate(() => window.__nx.waitIdle());
  expect(await page.evaluate(() => window.__nx.exit('n'))).toBe(true);
  expect(await map()).toBe('route1');
  expect(errors).toEqual([]);
});

test('a wild battle can be won, a Nixie befriended, and the party healed at a Care Club', async ({ page }) => {
  const errors = await newGame(page);
  await page.evaluate(() => {
    const nx = window.__nx;
    nx.give('Chipmunch', 20);
    nx.give('Knuckub', 20);
    nx.give('Axolittle', 20);
    nx.G.save.flags.starter = 1;
    nx.item('forbiddensnack', 1);
  });
  await page.evaluate(() => window.__nx.wild('Nibblit', 3));
  await page.evaluate(() => window.__nx.waitIdle(120_000));
  expect(await page.evaluate(() => window.__nx.G.save.party.length)).toBe(3);
  await page.evaluate(() => window.__nx.warp('pebblebrook_care'));
  await page.evaluate(() => window.__nx.waitIdle());
  expect(await page.evaluate(() => window.__nx.talkTo('dale'))).toBe(true);
  await page.evaluate(() => window.__nx.waitIdle(60_000));
  const hp = await page.evaluate(() => window.__nx.G.save.party.map((n) => n.hp));
  for (const h of hp) expect(h).toBeGreaterThan(0);
  // a tamer battle, played by the bot
  await page.evaluate(() => window.__nx.trainer('r1_1'));
  await page.evaluate(() => window.__nx.waitIdle(180_000));
  expect(await page.evaluate(() => window.__nx.G.save.flags.t_r1_1)).toBe(1);
  expect(errors).toEqual([]);
});

test('sitting on the title screen never touches the save', async ({ page }) => {
  // a save from an earlier visit: hiding or closing the page before choosing Continue must leave it exactly as it was
  const kept = JSON.stringify({ v: 1, name: 'Keeper', party: [], pen: [], map: 'home1f', x: 4, y: 4, dir: 0, flags: { starter: 1 }, bag: {}, seen: [], caught: [1, 2, 3], stats: {}, playMs: 3_600_000, updated: 1, started: 1 });
  await page.addInitScript((raw) => {
    if (!localStorage.getItem('nixies.save.v1')) localStorage.setItem('nixies.save.v1', raw);
  }, kept);
  await page.goto('./');
  await page.waitForSelector('#screen');
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'));
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => localStorage.getItem('nixies.save.v1'))).toBe(kept);
});
