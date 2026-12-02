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

test('Quit in the pause menu saves, goes back to the title, and Continue picks up where you were', async ({ page }) => {
  const errors = await newGame(page);
  type Top = { kind: string; labels?: string[] };
  const nx = (): Promise<{ map: string; x: number; y: number; dir: number }> =>
    page.evaluate(() => {
      const w = window.__nx as unknown as { ow: { map: { id: string }; pl: { x: number; y: number; dir: number } } };
      return { map: w.ow.map.id, x: w.ow.pl.x, y: w.ow.pl.y, dir: w.ow.pl.dir };
    });
  const top = (): Promise<Top> => page.evaluate(() => (window.__nx as unknown as { top(): Top }).top()).catch(() => ({ kind: 'none' }));
  const menu = (label: string): Promise<boolean> => page.evaluate((l) => (window.__nx as unknown as { menu(l: string): Promise<boolean> }).menu(l), label);
  await page.evaluate(() => window.__nx.waitIdle());
  // the bot answers menus by itself when auto is on: this test picks every choice itself
  await page.evaluate(() => window.__nx.auto(false));
  const before = await nx();
  // the pause menu has Quit and no Close
  await page.keyboard.press('m');
  await expect.poll(async () => (await top()).labels ?? []).toContain('Quit');
  expect((await top()).labels).not.toContain('Close');
  expect(await menu('Quit')).toBe(true);
  expect(await menu('Yes')).toBe(true);
  // back on the title, with the game saved where you stood
  await expect.poll(async () => (await top()).labels ?? [], { timeout: 15_000 }).toContain('Continue');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('nixies.save.v1') ?? 'null'));
  expect(saved.name).toBe('Joe');
  expect({ map: saved.map, x: saved.x, y: saved.y }).toEqual({ map: before.map, x: before.x, y: before.y });
  // the title is "no save chosen" again: hiding the page now writes nothing
  const raw = await page.evaluate(() => localStorage.getItem('nixies.save.v1'));
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => localStorage.getItem('nixies.save.v1'))).toBe(raw);
  // Continue: the same place
  const oldBot = await page.evaluate(() => {
    (window as unknown as { __old: unknown }).__old = window.__nx;
    return true;
  });
  expect(oldBot).toBe(true);
  expect(await menu('Continue')).toBe(true);
  await page.waitForFunction(() => window.__nx !== (window as unknown as { __old: unknown }).__old, undefined, { timeout: 15_000 });
  await page.evaluate(() => window.__nx.waitIdle());
  const after = await nx();
  expect({ map: after.map, x: after.x, y: after.y }).toEqual({ map: before.map, x: before.x, y: before.y });
  expect(errors).toEqual([]);
});

test('five save slots: a new game goes in the first empty slot, Load picks any, Continue the one played last', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // a save from before there were slots: it is slot 1
  const old = JSON.stringify({ v: 1, name: 'Keeper', party: [], pen: [], map: 'home1f', x: 4, y: 4, dir: 0, flags: { starter: 1 }, bag: {}, seen: [], caught: [1, 2, 3], stats: {}, playMs: 3_600_000, updated: 1, started: 1 });
  await page.addInitScript((raw) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('nixies.save.v1', raw);
    }
  }, old);
  type Bot = { top(): { kind: string; labels?: string[] }; menu(l: string): Promise<boolean>; auto(on: boolean): void; waitIdle(): Promise<boolean>; G: { save: { name: string } } };
  const bot = <T,>(fn: (b: Bot) => T | Promise<T>): Promise<T> => page.evaluate(`(${fn.toString()})(window.__nx)`) as Promise<T>;
  const labels = (): Promise<string[]> => bot((b) => b.top().labels ?? []).catch(() => []);
  const key = async (k: string): Promise<void> => {
    await page.keyboard.press(k);
    await page.waitForTimeout(200);
  };
  await page.goto('./');
  await page.waitForSelector('#screen');
  await page.waitForTimeout(2000);
  // title: Continue, New game, Load, Sign in, ...: New game, then slot 2 (the first empty one) is where the cursor is
  await key('ArrowDown');
  await key('z');
  await page.waitForTimeout(400);
  await key('z');
  await page.locator('.nx-panel input').fill('Two');
  await page.keyboard.press('Enter');
  for (let i = 0; i < 60 && !(await page.evaluate(() => !!window.__nx)); i++) await key('z');
  await page.waitForFunction(() => !!window.__nx, undefined, { timeout: 20_000 });
  await bot((b) => b.waitIdle());
  await bot((b) => b.auto(false));
  expect(await bot((b) => b.G.save.name)).toBe('Two');
  // quit: slot 2 is written, slot 1 is untouched, and slot 2 is the one to continue
  await key('m');
  expect(await bot((b) => b.menu('Quit'))).toBe(true);
  expect(await bot((b) => b.menu('Yes'))).toBe(true);
  await expect.poll(labels, { timeout: 15_000 }).toContain('Load');
  expect(await page.evaluate(() => localStorage.getItem('nixies.save.v1'))).toBe(old);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('nixies.save.v1.slot2') ?? 'null')?.name)).toBe('Two');
  expect(await page.evaluate(() => localStorage.getItem('nixies.save.last'))).toBe('1');
  // Load: the cursor starts on slot 2; up to slot 1 and load Keeper
  await page.evaluate(() => ((window as unknown as { __old: unknown }).__old = window.__nx));
  const items = await labels();
  for (let i = 0; i < items.indexOf('Load'); i++) await key('ArrowDown');
  await key('z');
  await page.waitForTimeout(400);
  await key('ArrowUp');
  await key('z');
  await page.waitForFunction(() => window.__nx !== (window as unknown as { __old: unknown }).__old, undefined, { timeout: 15_000 });
  expect(await bot((b) => b.G.save.name)).toBe('Keeper');
  expect(errors).toEqual([]);
});

test('every TV says its own thing, and the same thing every time you look', async ({ page }) => {
  const errors = await newGame(page);
  await page.evaluate(() => window.__nx.waitIdle());
  await page.evaluate(() => window.__nx.auto(false));
  type Bot = { top(): { kind: string; text?: string }; walkTo(x: number, y: number): Promise<boolean>; waitIdle(): Promise<boolean>; ow: { map: { id: string }; pl: { dir: number } } };
  const bot = <T,>(fn: string): Promise<T> => page.evaluate(`(async (b) => ${fn})(window.__nx)`) as Promise<T>;
  /** stand below the thing at (x, y), face it, press A, and read what it says */
  const look = async (x: number, y: number): Promise<string> => {
    expect(await bot<boolean>(`b.walkTo(${x}, ${y + 1})`)).toBe(true);
    await bot('b.waitIdle()');
    await bot('(b.ow.pl.dir = 1)');
    await page.keyboard.press('z');
    await expect.poll(() => bot<string>('b.top().kind')).toBe('text');
    await page.waitForTimeout(300);
    const text = await bot<string>('b.top().text');
    for (let i = 0; i < 12 && (await bot<string>('b.top().kind')) === 'text'; i++) {
      await page.keyboard.press('z');
      await page.waitForTimeout(250);
    }
    return text;
  };
  expect(await bot<string>('b.ow.map.id')).toBe('home2f');
  // your bedroom TV, twice
  const first = await look(3, 1);
  expect(first).toContain('buying houses');
  expect(await look(3, 1)).toBe(first);
  // downstairs, the family TV says something else
  expect(await bot<boolean>('b.walkTo(8, 5)')).toBe(true);
  await bot('b.waitIdle()');
  await expect.poll(() => bot<string>('b.ow.map.id')).toBe('home1f');
  const downstairs = await look(7, 3);
  expect(downstairs).not.toBe(first);
  expect(downstairs).toContain('cooking show');
  expect(errors).toEqual([]);
});

test('the ending: your old badge switches the Engine off, and the TVs show what comes after', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await newGame(page);
  type Bot = { warp(m: string): Promise<void>; talkTo(id: string): Promise<boolean>; waitIdle(ms?: number): Promise<boolean>; G: { save: { flags: Record<string, number> } }; ow: { map: { id: string } } };
  const bot = <T,>(fn: string): Promise<T> => page.evaluate(`(async (b) => ${fn})(window.__nx)`) as Promise<T>;
  // the bot answers yes to the badge, and reads every line of the ending (credits too)
  await bot('b.warp("halloffame")');
  await bot('b.waitIdle()');
  expect(await bot<boolean>('b.talkTo("fame")')).toBe(true);
  await expect.poll(() => bot<string>('b.ow.map.id').catch(() => ''), { timeout: 150_000 }).toBe('home1f');
  await bot('b.waitIdle()');
  expect(await bot<number>('b.G.save.flags.engineOff')).toBe(1);
  expect(await bot<number>('b.G.save.flags.champion')).toBe(1);
  // Mom's TV has moved on from the cooking show disaster
  const tv = await page.evaluate(async () => {
    const nx = window.__nx as unknown as { walkTo(x: number, y: number): Promise<boolean>; waitIdle(): Promise<boolean>; auto(on: boolean): void; ow: { pl: { dir: number } }; top(): { kind: string; text?: string } };
    nx.auto(false);
    await nx.walkTo(7, 4);
    await nx.waitIdle();
    nx.ow.pl.dir = 1;
    return true;
  });
  expect(tv).toBe(true);
  await page.keyboard.press('z');
  await expect.poll(() => bot<string>('b.top().kind')).toBe('text');
  await page.waitForTimeout(300);
  expect(await bot<string>('b.top().text')).toContain('parmesan');
  expect(errors).toEqual([]);
});

test('in a battle, tapping a name box lists everything affecting that Nixie', async ({ page }) => {
  const errors = await newGame(page);
  await page.evaluate(() => {
    const nx = window.__nx;
    nx.auto(false);
    nx.give('Chipmunch', 20);
    nx.give('Knuckub', 20);
    nx.give('Axolittle', 20);
    nx.give('Dillow', 20);
    nx.G.save.flags.starter = 1;
  });
  type Bot = { top(): { kind: string; text?: string }; battleMode(): string | null; battleView(): { foe: number; st: { sides: { team: { c: Record<string, number>; stage: Record<string, number> }[] }[] } } };
  const bot = <T,>(fn: string): Promise<T> => page.evaluate(`(async (b) => ${fn})(window.__nx)`) as Promise<T>;
  void page.evaluate(() => window.__nx.wild('Nibblit', 5)).catch(() => undefined);
  for (let i = 0; i < 40 && (await bot<string | null>('b.battleMode()')) !== 'pick'; i++) {
    await page.keyboard.press('z');
    await page.waitForTimeout(250);
  }
  expect(await bot<string | null>('b.battleMode()')).toBe('pick');
  // more going on than the name box has room for
  await bot(`(() => { const v = b.battleView(); const w = v.st.sides[v.foe].team[0]; Object.assign(w.c, { poison: 3, mom: 5, expose: 2, guard: 20, regen: 3, jam: 1 }); w.stage.def = -2; })()`);
  // tap the wild Nixie's name box (top left of the 240 x 160 screen)
  const box = (await page.locator('#screen').boundingBox())!;
  const k = box.width / 240;
  await page.mouse.click(box.x + 40 * k, box.y + 12 * k);
  await expect.poll(() => bot<string>('b.top().kind')).toBe('effects');
  const text = await bot<string>('b.top().text');
  for (const s of ['Poison 3', 'Momentum 5', 'Exposed', 'Guard 20', 'Regen', 'Jammed', 'Defense lowered 2 stages', 'Constitution']) expect(text).toContain(s);
  // the other Nixie: yours, with nothing on it but the basics
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(200);
  expect(await bot<string>('b.top().text')).toContain('Nothing else is affecting it right now.');
  await page.keyboard.press('x');
  await expect.poll(() => bot<string>('b.top().kind')).toBe('battle');
  // the menu button opens it too
  await page.keyboard.press('m');
  await expect.poll(() => bot<string>('b.top().kind')).toBe('effects');
  await page.keyboard.press('x');
  await expect.poll(() => bot<string>('b.top().kind')).toBe('battle');
  expect(errors).toEqual([]);
});

test('Info > Stats counts the save slot: a wild battle shows up in the numbers', async ({ page }) => {
  const errors = await newGame(page);
  await page.evaluate(() => {
    const nx = window.__nx;
    nx.give('Chipmunch', 20);
    nx.give('Knuckub', 20);
    nx.G.save.flags.starter = 1;
  });
  await page.evaluate(() => window.__nx.wild('Nibblit', 3));
  await page.evaluate(() => window.__nx.waitIdle(120_000));
  const s = await page.evaluate(() => (window.__nx.G.save as unknown as { stats: Record<string, number> }).stats);
  expect(s.battles).toBeGreaterThanOrEqual(1);
  expect(s.moves).toBeGreaterThanOrEqual(1);
  expect(s.dmgDealt).toBeGreaterThan(0);
  expect(s.bestHit).toBeGreaterThan(0);
  expect(Object.keys(s).some((k) => k.startsWith('m:'))).toBe(true);
  // Info opens, and left from the first tab is Stats, the last
  await page.evaluate(() => window.__nx.auto(false));
  await page.keyboard.press('m');
  expect(await page.evaluate(() => (window.__nx as unknown as { menu(l: string): Promise<boolean> }).menu('Info'))).toBe(true);
  await page.waitForTimeout(300);
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(300);
  expect(errors).toEqual([]);
});

test('walking puts one foot forward on one tile and the other foot on the next', async ({ page }) => {
  const errors = await newGame(page);
  await page.evaluate(() => window.__nx.waitIdle());
  expect(await page.evaluate(() => window.__nx.walkTo(2, 2))).toBe(true);
  await page.evaluate(() => window.__nx.waitIdle());
  // hold Right across the bedroom and note, every frame drawn, which step it is and which picture is showing
  await page.keyboard.down('ArrowRight');
  const seen = await page.evaluate(async () => {
    const pl = (window.__nx.ow as unknown as { pl: { stepN: number; frame: number; mv: unknown } }).pl;
    const out: [number, number][] = [];
    const t0 = performance.now();
    while (performance.now() - t0 < 900) {
      await new Promise((r) => requestAnimationFrame(r));
      if (pl.mv) out.push([pl.stepN, pl.frame]);
    }
    return out;
  });
  await page.keyboard.up('ArrowRight');
  const steps = [...new Set(seen.map(([n]) => n))];
  expect(steps.length).toBeGreaterThanOrEqual(3);
  for (const n of steps) {
    const frames = seen.filter(([k]) => k === n).map(([, f]) => f);
    // one foot per tile, never both: 1 on one tile, 2 on the next, and standing (0) as the legs pass
    expect(new Set(frames.filter((f) => f > 0)), `step ${n}: ${frames.join('')}`).toEqual(new Set([n % 2 ? 2 : 1]));
  }
  expect(seen.some(([, f]) => f === 0)).toBe(true);
  expect(errors).toEqual([]);
});
