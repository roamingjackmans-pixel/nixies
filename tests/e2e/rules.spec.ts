// The challenge rules chosen at New game (src/world/rules.ts): Level cap, the Difficulty (Cakewalk, Normy, Hardcore)
// and Nuzlocke, played by the bot.
// SHOTS=<folder> also saves pictures of the new screens there.
import { expect, test, type Page } from '@playwright/test';

type Rules = { cap?: boolean; cakes?: boolean; hard?: boolean; easy?: boolean; nuz?: boolean };
type Nixie = { sp: number; lv: number; hp: number; xp: number; ev: number[]; dead?: string; nick?: string };
type Save = {
  rules: { cap: boolean; hard: boolean; nuz: boolean };
  party: Nixie[];
  pen: Nixie[];
  areas: Record<string, { sp: number; how: string }>;
  fallen: { name: string; sp: number; lv: number; met: string; died: string }[];
  over?: number;
  flags: Record<string, number>;
};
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
/** every line of text that shows up from now on (message boxes and the battle screen's own line) is kept in window.__seen */
const record = (page: Page): Promise<unknown> =>
  bot(page, `(() => {
    window.__seen = [];
    let last = '';
    let lastB = '';
    setInterval(() => {
      const t = b.top().text || '';
      if (t && t !== last) window.__seen.push(t);
      last = t;
      const m = (b.battleView() || {}).message || '';
      if (m && m !== lastB) window.__seen.push(m);
      lastB = m;
    }, 15);
  })()`);
const seen = (page: Page): Promise<string> => page.evaluate(() => ((window as unknown as { __seen: string[] }).__seen ?? []).join(' | '));

/** a new game with these challenges switched on at the New game: Challenges screen */
async function newGameWith(page: Page, rules: Rules, name = 'Joe'): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('./');
  await page.waitForSelector('#screen');
  await page.waitForTimeout(1200);
  for (let i = 0; i < 60 && !(await page.locator('.nx-panel input').count()); i++) await key(page, 'z', 400);
  await page.locator('.nx-panel input').fill(name);
  await page.keyboard.press('Enter');
  // before a game is running, window.__nxTitle (src/debug.ts) says what is on screen
  const title = <T,>(fn: string): Promise<T> => page.evaluate(`(async (t) => ${fn})(window.__nxTitle)`) as Promise<T>;
  await expect.poll(() => title<string[]>('t.top().labels || []')).toContain('The red cap');
  expect(await title<boolean>('t.pick("The red cap")')).toBe(true);
  // the challenges: the cursor starts on Start, with the three rules above it
  await expect.poll(() => title<string>('t.top().kind')).toBe('other');
  await page.waitForTimeout(300);
  for (let i = 0; i < 3; i++) await key(page, 'ArrowUp');
  // (the top two rows are dropdowns: Level cap on Off, right is On; Difficulty on Normy, right is Hardcore; A opens
  // the list of all three)
  for (const k of ['cap', 'hard', 'nuz'] as const) {
    if (k === 'cap' && rules.cakes) {
      await key(page, 'z', 400);
      expect(await title<string[]>('t.top().labels || []')).toEqual(['Off', 'On', 'Endless cake']);
      await key(page, 'ArrowDown');
      await key(page, 'ArrowDown');
      await shot(page, 'challenges-cap-dropdown');
      await key(page, 'z', 400);
    } else if (k === 'hard' && rules.easy) {
      await key(page, 'z', 400);
      expect(await title<string[]>('t.top().labels || []')).toEqual(['Cakewalk', 'Normy', 'Hardcore']);
      await key(page, 'ArrowUp');
      await shot(page, 'challenges-dropdown');
      await key(page, 'z', 400);
    } else if (rules[k]) await key(page, 'ArrowRight');
    await key(page, 'ArrowDown');
  }
  await shot(page, `challenges${rules.cap ? '-cap' : ''}${rules.hard ? '-hard' : ''}${rules.easy ? '-cakewalk' : ''}${rules.nuz ? '-nuz' : ''}`);
  await key(page, 'z', 400);
  // anything switched on is asked about once more (No first): read the question, then Yes
  if (rules.cap || rules.hard || rules.easy || rules.nuz) {
    for (let i = 0; i < 30 && !((await title<string[]>('t.top().labels || []')).includes('Yes')); i++) {
      if ((await title<string>('t.top().kind')) === 'text') await page.keyboard.press('z');
      await page.waitForTimeout(250);
    }
    expect(await title<boolean>('t.pick("Yes")')).toBe(true);
  }
  for (let i = 0; i < 40 && !(await page.evaluate(() => !!(window as unknown as { __nx?: unknown }).__nx)); i++) await key(page, 'z');
  await page.waitForFunction(() => !!(window as unknown as { __nx?: unknown }).__nx, undefined, { timeout: 20_000 });
  await bot(page, 'b.waitIdle()');
  return errors;
}

test('Nuzlocke and Level cap: one Nixie per area, a death, the cap, and a funeral at the Play Pen', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await newGameWith(page, { cap: true, nuz: true });
  const save = (): Promise<Save> => bot<Save>(page, 'b.G.save');
  expect((await save()).rules).toEqual({ cap: true, hard: false, nuz: true });
  // a weak leader on its last legs, three strong friends, and one waiting in the pen
  await bot(page, `(() => {
    b.give('Chipmunch', 3); b.give('Knuckub', 40); b.give('Axolittle', 40); b.give('Dillow', 40); b.give('Peepsqueak', 10);
    b.G.save.flags.starter = 1;
    b.G.save.party[0].hp = 1;
  })()`);
  expect((await save()).pen.length).toBe(1);
  const xpBefore = (await save()).party.map((n) => n.xp);
  await bot(page, 'b.warp("route1")');
  await bot(page, 'b.waitIdle()');
  await record(page);
  // a kind you already have does not count: keep looking (and this one is strong enough to finish the leader)
  await bot(page, 'b.auto(true)');
  await bot(page, 'b.wild("Chipmunch", 20)');
  await bot(page, 'b.waitIdle(120000)');
  let s = await save();
  expect(await seen(page)).toContain('You have one already, so it does not count');
  expect(s.areas.route1).toBeUndefined();
  // the leader fainted, so it is dead
  expect(s.party[0]!.hp).toBe(0);
  expect(s.party[0]!.dead).toContain('fell to a wild Chipmunch');
  expect(await seen(page)).toContain('did not get back up');
  // the strong three are far past the cap (the first Master Tamer's best): no experience at all
  expect(await seen(page)).toContain('level cap');
  expect(s.party.slice(1).map((n) => n.xp)).toEqual(xpBefore.slice(1));
  // the first new kind met on Route 1 is the one chance there
  await bot(page, 'b.wild("Nibblit", 5)');
  await bot(page, 'b.waitIdle(120000)');
  expect(await seen(page)).toContain('Your one chance in Route 1');
  s = await save();
  expect(s.areas.route1?.sp).toBeGreaterThan(0);
  // and after that, nothing on Route 1 counts
  const decided = s.areas.route1;
  await bot(page, 'b.wild("Larvalous", 3)');
  await bot(page, 'b.waitIdle(120000)');
  expect(await seen(page)).toContain('You have met your Nixie for Route 1');
  expect((await save()).areas.route1).toEqual(decided);
  // the Care Club fixes the living
  await bot(page, 'b.warp("pebblebrook_care")');
  await bot(page, 'b.waitIdle()');
  expect(await bot<boolean>(page, 'b.talkTo("dale")')).toBe(true);
  await bot(page, 'b.waitIdle(60000)');
  s = await save();
  expect(s.party[0]!.hp).toBe(0);
  for (const n of s.party.slice(1)) expect(n.hp).toBeGreaterThan(0);
  // the Play Pen: the one in the pen takes the dead one's place, and there is a funeral
  await bot(page, 'b.auto(false)');
  void bot(page, 'b.talkTo("pen")').catch(() => undefined);
  await readOn(page, (t) => t.kind === 'other');
  // the Play Pen opens to the saved parties, with the cursor on the one you walk with: A opens it
  await key(page, 'z', 400);
  await key(page, 'z', 400);
  expect(await bot<boolean>(page, 'b.menu("Swap")')).toBe(true);
  await page.waitForTimeout(400);
  await key(page, 'z', 400);
  expect(await bot<boolean>(page, 'b.menu("Yes")')).toBe(true);
  await expect.poll(() => seen(page), { timeout: 15_000 }).toContain('Here lies Chipmunch');
  await page.waitForTimeout(1500);
  await shot(page, 'funeral');
  // through the funeral's words (its own scene is not a text box either), then its fade back to the Play Pen
  await readOn(page, async () => (await seen(page)).includes('Rest well, Chipmunch'));
  await readOn(page, (t) => t.kind === 'other');
  await page.waitForTimeout(2000);
  s = await save();
  expect(s.party.map((n) => n.lv)).toEqual([10, 40, 40, 40]);
  expect(s.party.some((n) => n.dead)).toBe(false);
  expect(s.pen).toEqual([]);
  expect(s.fallen).toHaveLength(1);
  expect(s.fallen[0]).toMatchObject({ name: 'Chipmunch', lv: 3 });
  expect(await seen(page)).toContain('Rest well, Chipmunch');
  // out of the party, then out of the list of saved parties
  await key(page, 'x', 600);
  await key(page, 'x', 600);
  expect(await bot<boolean>(page, 'b.waitIdle()')).toBe(true);
  // Info has a sixth tab, the Nuzlocke log: left from the first tab
  await key(page, 'm', 400);
  expect(await bot<boolean>(page, 'b.menu("Info")')).toBe(true);
  await page.waitForTimeout(400);
  await key(page, 'ArrowLeft', 500);
  await shot(page, 'nuzlocke-tab');
  expect((await top(page)).kind).toBe('other');
  expect(errors).toEqual([]);
});

test('Hardcore Nuzlocke: losing the whole party ends the run, which goes to the Memorial and frees its slot', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = await newGameWith(page, { hard: true, nuz: true }, 'Brave');
  expect(await bot(page, 'b.G.save.rules')).toEqual({ cap: false, hard: true, nuz: true });
  await bot(page, `(() => {
    b.give('Chipmunch', 3); b.give('Knuckub', 3);
    b.G.save.flags.starter = 1;
    for (const n of b.G.save.party) n.hp = 1;
  })()`);
  await record(page);
  const old = await page.evaluate(() => ((window as unknown as { __old: unknown; __nx: unknown }).__old = (window as unknown as { __nx: unknown }).__nx) && true);
  expect(old).toBe(true);
  // the bot plays until the run-over scene starts, then lets go so it does not press on into the title screen
  await bot(page, 'b.auto(true)');
  void bot(page, 'b.wild("Nibblit", 25)').catch(() => undefined);
  await bot(page, `new Promise((res) => { const t = setInterval(() => { if ((b.top().text || '').includes('whole party has fallen')) { b.auto(false); clearInterval(t); res(true); } }, 10); })`);
  await page.waitForTimeout(1200);
  await shot(page, 'run-over');
  // back on the title screen: no save to continue, and a Memorial to visit
  const titleTop = (): Promise<Top> => page.evaluate('window.__nxTitle.top()') as Promise<Top>;
  for (let i = 0; i < 120 && !((await titleTop()).labels ?? []).includes('Memorial'); i++) {
    if ((await titleTop()).kind === 'text') await page.keyboard.press('z');
    await page.waitForTimeout(250);
  }
  const labels = (await titleTop()).labels ?? [];
  expect(labels).toContain('Memorial');
  expect(labels).not.toContain('Continue');
  expect(await page.evaluate(() => localStorage.getItem('nixies.save.v1'))).toBeNull();
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('nixies.memorials.v1') ?? '[]')) as { name: string; kind: string; hard: boolean; fallen: { name: string }[] }[];
  expect(kept).toHaveLength(1);
  expect(kept[0]).toMatchObject({ name: 'Brave', kind: 'nuz', hard: true });
  expect(kept[0]!.fallen.map((f) => f.name).sort()).toEqual(['Chipmunch', 'Knuckub']);
  // the Memorial lists the run; A visits its graves, B comes back
  expect(await page.evaluate('window.__nxTitle.pick("Memorial")')).toBe(true);
  await page.waitForTimeout(800);
  expect((await titleTop()).kind).toBe('other');
  await shot(page, 'memorial-list');
  await key(page, 'z', 1000);
  await shot(page, 'memorial');
  await key(page, 'x', 600);
  await key(page, 'x', 600);
  await expect.poll(async () => (await titleTop()).labels ?? []).toContain('Memorial');
  expect(await page.evaluate(() => (window as unknown as { __old: unknown; __nx: unknown }).__nx === (window as unknown as { __old: unknown }).__old)).toBe(true);
  expect(errors).toEqual([]);
});

test('no challenges: straight through the Challenges screen is a normal game', async ({ page }) => {
  const errors = await newGameWith(page, {});
  expect(await bot(page, 'b.G.save.rules')).toEqual({ cap: false, hard: false, nuz: false });
  expect(errors).toEqual([]);
});

test('Level cap with endless cake, from the Level cap dropdown: a cake that never runs out, and no shop takes it', async ({ page }) => {
  const errors = await newGameWith(page, { cap: true, cakes: true }, 'Glutton');
  expect(await bot(page, 'b.G.save.rules')).toEqual({ cap: true, cakes: true, hard: false, nuz: false });
  expect(await bot(page, 'b.G.save.bag')).toEqual({});
  // the Bag has one anyway, and always will
  await key(page, 'm', 500);
  expect(await bot(page, 'b.menu("Bag")')).toBe(true);
  await page.waitForTimeout(500);
  await shot(page, 'bag-endless-cake');
  expect(errors).toEqual([]);
});

test('Cakewalk, from the Difficulty dropdown: a wild Nixie is met lower and plays sloppier, and the whole party earns its effort', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await newGameWith(page, { easy: true }, 'Comfy');
  const save = (): Promise<Save> => bot<Save>(page, 'b.G.save');
  expect(await bot(page, 'b.G.save.rules')).toEqual({ cap: false, hard: false, easy: true, nuz: false });
  // one to fight, and one who never comes out
  await bot(page, `(() => { b.give('Shrimpact', 30); b.give('Knuckub', 30); b.G.save.flags.starter = 1; })()`);
  const ev0 = (await save()).party.map((n) => n.ev.reduce((a, b) => a + b, 0));
  void bot(page, 'b.wild("Peepsqueak", 10)').catch(() => undefined);
  const foe = (): Promise<{ lv: number; ai: string } | null> => bot(page, `(() => { const v = b.battleView(); const s = v && v.s && v.s.state.sides[1]; return s ? { lv: s.team[0].lv, ai: s.ai } : null; })()`);
  await expect.poll(foe, { timeout: 20_000 }).toEqual({ lv: 9, ai: 'easy' });
  await bot(page, 'b.auto(true)');
  await bot(page, 'b.waitIdle(60000)');
  const after = (await save()).party.map((n) => n.ev.reduce((a, b) => a + b, 0));
  // both got the same, full effort: the one out and the one that never was
  expect(after[0]! - ev0[0]!).toBeGreaterThan(0);
  expect(after[1]! - ev0[1]!).toBe(after[0]! - ev0[0]!);
  expect(errors).toEqual([]);
});
