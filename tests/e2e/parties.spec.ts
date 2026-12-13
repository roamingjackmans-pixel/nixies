// Saved parties at the Play Pen (src/game/parties.ts): the owner's own example. Party 1, renamed Poison, is Toadstool,
// Rattlynx, Hissyfit and Blightnewt; Party 2, Poi Tri, shares the same Toadstool and Rattlynx with a Fawnd and a
// Chickpea. MENU switches between them, and an empty party is refused.
// SHOTS=<folder> also saves pictures of the screens there.
import { expect, test, type Page } from '@playwright/test';

type Nixie = { sp: number; uid: string; lv: number; hp: number };
type Save = { party: Nixie[]; pen: Nixie[]; parties: { name: string; uids: string[] }[]; active: number };
type Top = { kind: string; labels?: string[]; text?: string };

const bot = <T,>(page: Page, fn: string): Promise<T> => page.evaluate(`(async (b) => ${fn})(window.__nx)`) as Promise<T>;
const top = (page: Page): Promise<Top> => bot<Top>(page, 'b.top()').catch(() => ({ kind: 'none' }));
const key = async (page: Page, k: string, ms = 250): Promise<void> => {
  await page.keyboard.press(k);
  await page.waitForTimeout(ms);
};
const shot = async (page: Page, name: string): Promise<void> => {
  if (process.env.SHOTS) await page.locator('#screen').screenshot({ path: `${process.env.SHOTS}/${name}.png` });
};
/** press A through text boxes (only those) until something else is on top */
const readOn = async (page: Page, until: (t: Top) => boolean | Promise<boolean>, tries = 80): Promise<void> => {
  for (let i = 0; i < tries; i++) {
    const t = await top(page);
    if (await until(t)) return;
    if (t.kind === 'text') await page.keyboard.press('z');
    await page.waitForTimeout(250);
  }
  throw new Error(`still waiting; on top: ${JSON.stringify(await top(page))}`);
};
/** types a name into the game's text box */
const typeName = async (page: Page, name: string): Promise<void> => {
  await page.locator('.nx-panel input').waitFor();
  await page.locator('.nx-panel input').fill(name);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
};

test('two saved parties share Nixies, one is renamed, and MENU switches between them', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('./');
  await page.waitForSelector('#screen');
  await page.waitForTimeout(1200);
  for (let i = 0; i < 60 && !(await page.locator('.nx-panel input').count()); i++) await key(page, 'z', 400);
  await typeName(page, 'Joe');
  const title = <T,>(fn: string): Promise<T> => page.evaluate(`(async (t) => ${fn})(window.__nxTitle)`) as Promise<T>;
  await expect.poll(() => title<string[]>('t.top().labels || []')).toContain('The red cap');
  expect(await title<boolean>('t.pick("The red cap")')).toBe(true);
  await expect.poll(() => title<string>('t.top().kind')).toBe('other');
  await page.waitForTimeout(300);
  await key(page, 'z', 400);
  for (let i = 0; i < 40 && !(await page.evaluate(() => !!(window as unknown as { __nx?: unknown }).__nx)); i++) await key(page, 'z');
  await page.waitForFunction(() => !!(window as unknown as { __nx?: unknown }).__nx, undefined, { timeout: 20_000 });
  await bot(page, 'b.waitIdle()');
  const save = (): Promise<Save> => bot<Save>(page, 'b.G.save');

  // four in the party, two in the pen
  for (const n of ['Toadstool', 'Rattlynx', 'Hissyfit', 'Blightnewt', 'Fawnd', 'Chickpea']) await bot(page, `b.give(${JSON.stringify(n)}, 20)`);
  let s = await save();
  const uid = Object.fromEntries([...s.party, ...s.pen].map((n) => [String(n.sp), n.uid]));
  const [toad, rat, hiss, blight] = s.party.map((n) => n.uid) as [string, string, string, string];
  const [fawn, chick] = s.pen.map((n) => n.uid) as [string, string];
  expect(Object.keys(uid)).toHaveLength(6);
  // Party 1 is the party itself (its own list is brought up to date when you switch away); the other nine are empty
  expect(s.active).toBe(0);
  expect(s.parties.slice(1).map((p) => p.uids.length)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0]);

  await bot(page, 'b.warp("pebblebrook_care")');
  await bot(page, 'b.waitIdle()');
  void bot(page, 'b.talkTo("pen")').catch(() => undefined);
  await readOn(page, (t) => t.kind === 'other');
  await page.waitForTimeout(400);
  await shot(page, 'parties-1-list');

  // Party 1 is the one you walk with: A opens the Play Pen as it always was, with the party's name over it
  await key(page, 'z', 400);
  await key(page, 'ArrowLeft');
  await key(page, 'ArrowUp');
  await shot(page, 'parties-2-active');
  await key(page, 'z', 400);
  await typeName(page, 'Poison');
  expect((await save()).parties[0]!.name).toBe('Poison');
  await key(page, 'x', 400);

  // Party 2: its seats are empty, and every Nixie you have is on the right (your party's too)
  await key(page, 'ArrowDown');
  await key(page, 'z', 400);
  await shot(page, 'parties-3-empty');
  await key(page, 'z', 400);
  await key(page, 'z', 300);
  await key(page, 'z', 300);
  await key(page, 'ArrowDown');
  await key(page, 'ArrowDown');
  await key(page, 'z', 300);
  await key(page, 'z', 300);
  s = await save();
  expect(s.parties[1]!.uids).toEqual([toad, rat, fawn, chick]);
  // nothing moved between the party and the pen: that waits until Party 2 is made active
  expect(s.party.map((n) => n.uid)).toEqual([toad, rat, hiss, blight]);
  await key(page, 'ArrowLeft');
  await key(page, 'ArrowUp');
  await key(page, 'z', 400);
  // a saved party's name has a little menu of its own
  expect(await bot<boolean>(page, 'b.menu("Rename")')).toBe(true);
  await typeName(page, 'Poi Tri');
  await key(page, 'ArrowDown');
  await shot(page, 'parties-4-saved');
  await key(page, 'x', 400);
  await shot(page, 'parties-5-list-two');

  // MENU: Poi Tri comes out of the pen; Hissyfit and Blightnewt go for a nap in it
  await key(page, 'm', 400);
  await readOn(page, (t) => t.kind === 'other');
  s = await save();
  expect(s.active).toBe(1);
  expect(s.party.map((n) => n.uid)).toEqual([toad, rat, fawn, chick]);
  expect(s.pen.map((n) => n.uid).sort()).toEqual([hiss, blight].sort());
  expect(s.parties[0]).toEqual({ name: 'Poison', uids: [toad, rat, hiss, blight] });
  expect(s.parties[1]!.name).toBe('Poi Tri');
  await shot(page, 'parties-6-switched');

  // an empty party is refused, with the reason
  await key(page, 'ArrowDown');
  await key(page, 'm', 400);
  expect((await top(page)).text ?? '').toContain('nobody in it yet');
  await readOn(page, (t) => t.kind === 'other');
  expect((await save()).active).toBe(1);
  // Party 3 is filled from the party you walk with in one go
  await key(page, 'z', 400);
  await key(page, 'ArrowUp');
  await key(page, 'z', 400);
  expect(await bot<boolean>(page, 'b.menu("Fill with your party")')).toBe(true);
  await page.waitForTimeout(300);
  expect((await save()).parties[2]!.uids).toEqual([toad, rat, fawn, chick]);
  await key(page, 'x', 400);

  // and back to Poison
  await key(page, 'ArrowUp');
  await key(page, 'ArrowUp');
  await key(page, 'm', 400);
  await readOn(page, (t) => t.kind === 'other');
  s = await save();
  expect(s.active).toBe(0);
  expect(s.party.map((n) => n.uid)).toEqual([toad, rat, hiss, blight]);
  expect(s.pen.map((n) => n.uid).sort()).toEqual([fawn, chick].sort());
  expect(s.parties[1]).toEqual({ name: 'Poi Tri', uids: [toad, rat, fawn, chick] });

  // out of the Play Pen, and the save keeps all of it
  for (let i = 0; i < 10 && (await top(page)).kind !== 'world'; i++) await key(page, (await top(page)).kind === 'text' ? 'z' : 'x', 300);
  expect(await bot<boolean>(page, 'b.waitIdle()')).toBe(true);
  expect(errors).toEqual([]);
});

test('Dr. Fennimore\'s lab has a Play Pen from the very start: none, then just the starter, no stamps', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('./');
  await page.waitForSelector('#screen');
  await page.waitForTimeout(1200);
  for (let i = 0; i < 60 && !(await page.locator('.nx-panel input').count()); i++) await key(page, 'z', 400);
  await typeName(page, 'Joe');
  const title = <T,>(fn: string): Promise<T> => page.evaluate(`(async (t) => ${fn})(window.__nxTitle)`) as Promise<T>;
  await expect.poll(() => title<string[]>('t.top().labels || []')).toContain('The red cap');
  expect(await title<boolean>('t.pick("The red cap")')).toBe(true);
  await expect.poll(() => title<string>('t.top().kind')).toBe('other');
  await page.waitForTimeout(300);
  await key(page, 'z', 400);
  for (let i = 0; i < 40 && !(await page.evaluate(() => !!(window as unknown as { __nx?: unknown }).__nx)); i++) await key(page, 'z');
  await page.waitForFunction(() => !!(window as unknown as { __nx?: unknown }).__nx, undefined, { timeout: 20_000 });
  await bot(page, 'b.waitIdle()');
  const out = async (): Promise<void> => {
    for (let i = 0; i < 12 && (await top(page)).kind !== 'world'; i++) await key(page, (await top(page)).kind === 'text' ? 'z' : 'x', 300);
    expect(await bot<boolean>(page, 'b.waitIdle()')).toBe(true);
  };

  // no Nixies yet: the Pen Pal says so, and nothing opens
  await bot(page, 'b.warp("lab")');
  await bot(page, 'b.waitIdle()');
  await shot(page, 'lab-room');
  void bot(page, 'b.talkTo("pen")').catch(() => undefined);
  await expect.poll(async () => (await top(page)).text ?? '').toContain('You have no Nixies');
  await out();

  // just the starter, no stamps: the saved parties open, Party 1 is the starter, and back out again
  await bot(page, '(() => { b.give("Chipmunch", 5); b.G.save.flags.starter = 1; })()');
  expect(await bot<number>(page, 'Object.keys(b.G.save.flags).filter((k) => /^stamp/.test(k)).length')).toBe(0);
  void bot(page, 'b.talkTo("pen")').catch(() => undefined);
  await readOn(page, (t) => t.kind === 'other');
  await page.waitForTimeout(400);
  await shot(page, 'lab-pen');
  await key(page, 'z', 400);
  expect((await top(page)).kind).toBe('other');
  await out();
  const s = await bot<Save>(page, 'b.G.save');
  expect(s.party).toHaveLength(1);
  expect(await bot<string>(page, 'b.ow.map.id')).toBe('lab');
  expect(errors).toEqual([]);
});
