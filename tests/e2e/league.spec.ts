// The World Tamer League's teams (scenes/town.ts pickLeagueTeams, leagueSwitch): three saved teams picked at the
// door, the attendants swap between only those, and the League's own Fighting Addict in its first room.
// SHOTS=<folder> also saves pictures of the picker and the switcher.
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
/** A through text boxes until something else is up */
const readOn = async (page: Page): Promise<void> => {
  for (let i = 0; i < 20 && (await top(page)).kind === 'text'; i++) await key(page, 'z', 250);
};

test('the League: pick three teams at the door, swap between only those, and warm up on Gordo', async ({ page }) => {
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

  // six Nixies at 66, eight stamps, and three teams saved: 1 the party, 2 and 3 sharing some of it
  await bot(page, `(() => {
    for (let i = 0; i < 6; i++) b.give(['Shrimpact', 'Knuckub', 'Dillow', 'Peepsqueak', 'Chickpea', 'Hisskid'][i], 66);
    const s = b.G.save;
    s.flags.starter = 1;
    for (let n = 1; n <= 8; n++) s.flags['stamp' + n] = 1;
    const u = [...s.party, ...s.pen].map((n) => n.uid);
    s.parties[1].uids = [u[0], u[1], u[4], u[5]];
    s.parties[2].uids = [u[2], u[3], u[4], u[5]];
  })()`);
  await bot(page, 'b.warp("plateau")');
  await bot(page, 'b.waitIdle()');
  // to the League's door, and in
  const door = await bot<[number, number]>(page, '(() => { const a = b.ow.arrival("league1", b.ow.map); return [a[0], a[1]]; })()');
  expect(await bot(page, `b.walkTo(${door[0]}, ${door[1]})`)).toBe(true);
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(500);
  await page.keyboard.up('ArrowUp');
  for (let i = 0; i < 20 && !((await top(page)).labels ?? []).includes('Yes'); i++) await key(page, 'z', 300);
  expect(await bot(page, 'b.menu("Yes")')).toBe(true);
  await page.waitForTimeout(400);
  await readOn(page);
  // the picker: 1, 2 and 3, then MENU
  expect((await top(page)).kind).toBe('other');
  await key(page, 'z', 300);
  await key(page, 'ArrowDown', 200);
  await key(page, 'z', 300);
  await key(page, 'ArrowDown', 200);
  await key(page, 'z', 300);
  await shot(page, 'league-pick');
  await key(page, 'm', 400);
  await expect.poll(() => bot(page, 'b.G.save.map'), { timeout: 10_000 }).toBe('league1');
  await bot(page, 'b.waitIdle()');
  expect(await bot(page, 'b.G.save.league')).toEqual([0, 1, 2]);

  // the attendant: swap to team 3; the team going out keeps its wounds
  await bot(page, '(() => { b.G.save.party[0].hp = 3; })()');
  const hurt = await bot<string>(page, 'b.G.save.party[0].uid');
  void bot(page, 'b.talkTo("attendant1")').catch(() => undefined);
  for (let i = 0; i < 20 && (await top(page)).kind !== 'other'; i++) await key(page, 'z', 300);
  await key(page, 'ArrowDown', 200);
  await key(page, 'ArrowDown', 200);
  await shot(page, 'league-switch');
  // team 4 is not one of the three: no
  await key(page, 'ArrowDown', 200);
  await key(page, 'z', 400);
  expect((await top(page)).text ?? '').toContain('Only the three teams');
  await readOn(page);
  await key(page, 'ArrowUp', 200);
  await key(page, 'z', 400);
  await readOn(page);
  await bot(page, 'b.waitIdle()');
  expect(await bot(page, 'b.G.save.active')).toBe(2);
  expect(await bot(page, `b.G.save.pen.find((n) => n.uid === ${JSON.stringify(hurt)}).hp`)).toBe(3);

  // Gordo: your best minus two, all of one style nobody in the League fields
  await page.evaluate(() => {
    const w = window as unknown as { __foe: number[] | null; __nx: { battleView(): { s?: { state: { sides: { team: { lv: number }[] }[] } } } | null } };
    w.__foe = null;
    setInterval(() => {
      const s = w.__nx.battleView()?.s?.state.sides[1];
      if (s) w.__foe = s.team.map((t) => t.lv);
    }, 30);
  });
  await bot(page, 'b.heal()');
  await bot(page, 'b.auto(true, true)');
  void bot(page, 'b.talkTo("addict9")').catch(() => undefined);
  await expect.poll(() => page.evaluate(() => (window as unknown as { __foe: number[] | null }).__foe), { timeout: 30_000 }).toEqual([64, 64, 64, 64]);
  await bot(page, 'b.waitIdle(90000)');
  await bot(page, 'b.auto(false)');
  expect(errors).toEqual([]);
});
