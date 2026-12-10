// The Daycare, played through the Nanny's desk: leave a pair, hand over gear, walk, collect the egg, and hatch it.
// SHOTS=<folder> also saves pictures of the new screens there.
import { expect, test, type Page } from '@playwright/test';

type Nixie = { sp: number; lv: number; sex?: string; iv: number[]; moves: string[]; ot: string; bond: number };
type Egg = { n: Nixie; left: number; total: number };
type Save = {
  party: Nixie[];
  pen: Nixie[];
  eggs: Egg[];
  daycare: { pair: Nixie[]; steps: number; shelf: Egg[]; gear: string[]; fav: string };
  bag: Record<string, number>;
  stats: Record<string, number>;
  caught: number[];
};
type Top = { kind: string; labels?: string[]; title?: string; text?: string };

const bot = <T,>(page: Page, fn: string): Promise<T> => page.evaluate(`(async (b) => ${fn})(window.__nx)`) as Promise<T>;
const top = (page: Page): Promise<Top> => bot<Top>(page, 'b.top()').catch(() => ({ kind: 'none' }));
const save = (page: Page): Promise<Save> => bot<Save>(page, 'JSON.parse(JSON.stringify(b.G.save))');
const key = async (page: Page, k: string, ms = 250): Promise<void> => {
  await page.keyboard.press(k);
  await page.waitForTimeout(ms);
};
const shot = async (page: Page, name: string): Promise<void> => {
  if (process.env.SHOTS) await page.locator('#screen').screenshot({ path: `${process.env.SHOTS}/${name}.png` });
};
/** press A through text boxes (only those) until something else is on top */
const readOn = async (page: Page, until: (t: Top) => boolean, tries = 80): Promise<void> => {
  for (let i = 0; i < tries; i++) {
    const t = await top(page);
    if (until(t)) return;
    if (t.kind === 'text') await page.keyboard.press('z');
    await page.waitForTimeout(250);
  }
  throw new Error(`still waiting; on top: ${JSON.stringify(await top(page))}`);
};
/** the desk is a screen of its own (not a menu, not text) */
const atDesk = (t: Top): boolean => t.kind === 'other';
const pick = async (page: Page, label: string): Promise<void> => {
  expect(await bot<boolean>(page, `b.menu(${JSON.stringify(label)}, 8000)`), `menu choice ${label}`).toBe(true);
  await page.waitForTimeout(300);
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
  for (let i = 0; i < 60 && !(await page.locator('.nx-panel input').count()); i++) await key(page, 'z', 400);
  await page.locator('.nx-panel input').fill('Tess');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  for (let i = 0; i < 60 && !(await page.evaluate(() => !!(window as unknown as { __nx?: unknown }).__nx)); i++) await key(page, 'z');
  await page.waitForFunction(() => !!(window as unknown as { __nx?: unknown }).__nx, undefined, { timeout: 20_000 });
  return errors;
}

test('the Daycare: a pair is left, gear handed over, an egg laid, collected and hatched', async ({ page }) => {
  const errors = await newGame(page);
  // four in the party and two in the Play Pen; the first two are a Fuzzball mother and father
  await bot(page, `(() => {
    for (const [n, lv] of [['Squirrage', 50], ['Hamageddon', 45], ['Knuckub', 20], ['Axolittle', 20], ['Dillow', 12], ['Peepsqueak', 9]]) b.give(n, lv);
    const s = b.G.save;
    s.party[0].sex = 'f';
    s.party[1].sex = 'm';
    s.party[1].iv = [31, 31, 31, 31, 31, 31];
    s.flags.starter = 1;
    b.item('spittingimage');
    b.item('eggcozy');
  })()`);
  await bot(page, `b.warp('portbrine_care')`);
  await bot(page, 'b.waitIdle()');

  // to the Nanny, past her welcome, and leave the mother (a party member: someone from the pen takes her place)
  void bot(page, `b.talkTo('nanny')`);
  await readOn(page, atDesk);
  await shot(page, 'daycare-empty');
  // (Collect eggs is top left; Leave a Nixie beside it)
  await key(page, 'ArrowRight');
  await key(page, 'z');
  await pick(page, 'Squirrage');
  expect((await top(page)).title).toContain('place');
  await pick(page, 'Dillow');
  await readOn(page, atDesk);
  let s = await save(page);
  expect(s.daycare.pair).toHaveLength(1);
  expect(s.party).toHaveLength(4);
  expect(s.pen).toHaveLength(1);
  // and the father
  await key(page, 'z');
  await shot(page, 'daycare-friend');
  await pick(page, 'Hamageddon');
  await pick(page, 'Peepsqueak');
  await readOn(page, atDesk);
  await shot(page, 'daycare-pair');
  s = await save(page);
  expect(s.daycare.pair.map((n) => n.sex)).toEqual(['f', 'm']);
  expect(s.party).toHaveLength(4);
  expect(s.pen).toHaveLength(0);

  // gear: the Spitting Image asks whose looks the baby should get; the Egg Cozy just goes on the shelf
  await key(page, 'ArrowDown');
  await key(page, 'z');
  await pick(page, 'Hand over gear');
  await pick(page, 'Spitting Image');
  await pick(page, 'The father');
  await readOn(page, (t) => t.kind === 'menu');
  await pick(page, 'Hand over gear');
  await pick(page, 'Egg Cozy');
  await readOn(page, (t) => t.kind === 'menu');
  await pick(page, 'Back');
  await readOn(page, atDesk);
  await shot(page, 'daycare-gear');
  s = await save(page);
  expect([...s.daycare.gear].sort()).toEqual(['eggcozy', 'spittingimage']);
  expect(s.daycare.fav).toBe('m');
  expect(s.bag.spittingimage).toBeUndefined();
  await key(page, 'x');
  await bot(page, 'b.waitIdle()');

  // a long walk (counted, not walked): one step short of an egg, then the last step on foot
  await bot(page, 'b.steps(499)');
  expect((await save(page)).daycare.shelf).toHaveLength(0);
  expect(await bot<boolean>(page, 'b.walkTo(5, 5)')).toBe(true);
  await bot(page, 'b.waitIdle()');
  s = await save(page);
  expect(s.daycare.shelf).toHaveLength(1);
  const egg = s.daycare.shelf[0]!;
  // its mother's first form at level 1, with three of its father's perfect genes
  expect(egg.n.sp).toBe(1);
  expect(egg.n.lv).toBe(1);
  expect(egg.n.iv.filter((v) => v === 31).length).toBeGreaterThanOrEqual(3);
  expect(egg.n.moves).toHaveLength(5);

  // collect it; the pause menu now has Eggs
  void bot(page, `b.talkTo('nanny')`);
  await readOn(page, atDesk);
  await key(page, 'z');
  await readOn(page, atDesk);
  await key(page, 'x');
  await bot(page, 'b.waitIdle()');
  s = await save(page);
  expect(s.eggs).toHaveLength(1);
  expect(s.daycare.shelf).toHaveLength(0);
  await bot(page, `b.tap('menu')`);
  await page.waitForTimeout(300);
  expect((await top(page)).labels).toContain('Eggs');
  await pick(page, 'Eggs');
  await shot(page, 'eggs');
  await key(page, 'x');
  await key(page, 'x');
  await bot(page, 'b.waitIdle()');

  // with the Egg Cozy every step counts double: half its steps, then one on foot, and it hatches
  await bot(page, `b.steps(Math.ceil(b.G.save.eggs[0].left / 2) - 1)`);
  expect((await save(page)).eggs[0]!.left).toBeGreaterThan(0);
  // (the bot presses A through the show. The walk is waited for to its end: it has a step left after the egg has
  // hatched, and when it was left walking it and the talkTo below fought over the player; if the talkTo lost, it
  // talked to an empty tile and the desk never came up)
  await bot(page, 'b.auto(true)');
  expect(await bot<boolean>(page, 'b.walkTo(5, 3)')).toBe(true);
  await bot(page, 'b.waitIdle()');
  await bot(page, 'b.auto(false)');
  s = await save(page);
  expect(s.eggs).toHaveLength(0);
  expect(s.stats.eggsHatched).toBe(1);
  expect(s.caught).toContain(1);
  // the party was full, so the baby is in the Play Pen
  expect(s.party).toHaveLength(4);
  const baby = s.pen.find((n) => n.sp === 1)!;
  expect(baby.lv).toBe(1);
  expect(baby.ot).toBe('Tess');
  expect(['f', 'm']).toContain(baby.sex);

  // take both parents back: they go where there is room (the pen), and the desk is empty again
  void bot(page, `b.talkTo('nanny')`);
  await readOn(page, atDesk);
  await key(page, 'ArrowDown');
  await key(page, 'z');
  await pick(page, 'Both of them');
  await readOn(page, atDesk);
  s = await save(page);
  expect(s.daycare.pair).toHaveLength(0);
  expect(s.pen).toHaveLength(3);
  await key(page, 'x');
  await bot(page, 'b.waitIdle()');
  expect(errors).toEqual([]);
});

test('a Nuzlocke has no Daycare, and a lone tamer with no pen cannot empty the party', async ({ page }) => {
  const errors = await newGame(page);
  await bot(page, `(() => { b.give('Chipmunch', 10); b.give('Nibblit', 10); b.G.save.flags.starter = 1; })()`);
  await bot(page, `b.warp('portbrine_care')`);
  await bot(page, 'b.waitIdle()');
  // nobody in the Play Pen: a party member cannot be left, because nobody can take its place
  void bot(page, `b.talkTo('nanny')`);
  await readOn(page, atDesk);
  await key(page, 'ArrowRight');
  await key(page, 'z');
  await pick(page, 'Chipmunch');
  await readOn(page, atDesk);
  let s = await save(page);
  expect(s.daycare.pair).toHaveLength(0);
  expect(s.party).toHaveLength(2);
  await key(page, 'x');
  await bot(page, 'b.waitIdle()');
  // the Nuzlocke rule: one Nixie an area, so no eggs and no trades. Walk in again as a Nuzlocke, and neither the
  // Nanny nor anyone at the Friend Desk is in; her corner is the plain Care Club's (a table, and no basket)
  type Room = { who: string[]; table: boolean; nest: boolean };
  const room = (): Promise<Room> => bot<Room>(page, `(() => {
    const T = { TABLE: 19, NEST: 51 };
    const tiles = [];
    for (let y = 0; y < b.ow.map.h; y++) for (let x = 0; x < b.ow.map.w; x++) tiles.push(b.ow.tile(x, y));
    return { who: b.ow.npcs.map((n) => n.def.id).sort(), table: b.ow.tile(2, 4) === T.TABLE, nest: tiles.includes(T.NEST) };
  })()`);
  expect(await room()).toEqual({ who: ['dale', 'jerry', 'judge', 'link', 'nanny', 'pen'], table: false, nest: true });
  await bot(page, `(() => { b.G.save.rules.nuz = true; })()`);
  await bot(page, `b.warp('portbrine_care')`);
  await bot(page, 'b.waitIdle()');
  expect(await room()).toEqual({ who: ['dale', 'jerry', 'judge', 'pen'], table: true, nest: false });
  expect(await bot<boolean>(page, `b.talkTo('nanny')`)).toBe(false);
  expect(await bot<boolean>(page, `b.talkTo('link')`)).toBe(false);
  s = await save(page);
  expect(s.daycare.pair).toHaveLength(0);
  expect(errors).toEqual([]);
});

test('a Champion gets the Nanny\'s Glittery Bed once, a key item; the Milkman\'s Note goes to her as gear', async ({ page }) => {
  const errors = await newGame(page);
  await bot(page, `(() => {
    for (const [n, lv] of [['Squirrage', 50], ['Hamageddon', 45], ['Knuckub', 20], ['Axolittle', 20]]) b.give(n, lv);
    const s = b.G.save;
    s.flags.starter = 1;
    s.flags.champion = 1;
  })()`);
  await bot(page, `b.warp('portbrine_care')`);
  await bot(page, 'b.waitIdle()');
  void bot(page, `b.talkTo('nanny')`);
  await readOn(page, atDesk);
  let s = await save(page);
  expect(s.bag.glitterybed).toBe(1);
  expect(await bot(page, 'b.G.save.flags.gotBed')).toBe(1);
  // the Note (sold at her desk: breed.test) is gear; the bed is not, and is never offered
  await bot(page, `b.item('milkmansnote')`);
  await key(page, 'ArrowDown');
  await key(page, 'ArrowRight');
  await key(page, 'z');
  await pick(page, 'Hand over gear');
  expect((await top(page)).labels).not.toContain('Glittery Bed');
  await pick(page, 'Milkman\'s Note');
  await readOn(page, (t) => !!t.labels?.includes('Hand over gear'));
  await pick(page, 'Back');
  await readOn(page, atDesk);
  s = await save(page);
  expect(s.daycare.gear).toEqual(['milkmansnote']);
  // and only once
  await key(page, 'x');
  await bot(page, 'b.waitIdle()');
  const talk = bot(page, `b.talkTo('nanny')`).catch(() => undefined);
  await readOn(page, atDesk);
  expect((await save(page)).bag.glitterybed).toBe(1);
  await key(page, 'x');
  await talk;
  await bot(page, 'b.waitIdle()');
  // in the Bag's key items (the fourth pocket, one to the left)
  await key(page, 'm', 500);
  expect(await bot(page, 'b.menu("Bag")')).toBe(true);
  await page.waitForTimeout(400);
  await key(page, 'ArrowLeft', 400);
  await shot(page, 'bag-bed');
  expect(errors).toEqual([]);
});
