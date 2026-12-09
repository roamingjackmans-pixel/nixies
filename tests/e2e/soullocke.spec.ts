// Soullocke (src/game/soul.ts): two players, each in their own browser, host and join a run from the title screen,
// and play it tied together: Nixies pair up by area, a death is shared, a lost chance costs both the area, the host
// swaps for both at the Play Pen, the run is found again from the save alone, and it ends for both at once.
// Needs the account server on :3031 (npm run dev starts it; the test is skipped when it is not there).
// SHOTS=<folder> also saves pictures of the new screens there.
import { expect, test, type BrowserContext, type Page } from '@playwright/test';

const API = 'http://localhost:3031/games/shoallhell/api';

async function account(tag: string): Promise<string | null> {
  try {
    const r = await fetch(`${API}/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `nx-soul-${tag}-${Date.now()}@example.test`, password: `pw-${Math.random().toString(36).slice(2)}-Aa1`, name: tag }),
    });
    if (!r.ok) return null;
    return ((await r.json()) as { token: string }).token;
  } catch {
    return null;
  }
}

type Nixie = { sp: number; lv: number; hp: number; xp: number; dead?: string; area?: string; nick?: string };
type Save = {
  name: string;
  rules: { cap: boolean; hard: boolean; nuz: boolean; xp2?: boolean };
  party: Nixie[];
  pen: Nixie[];
  fallen: { name: string; died: string; area?: string }[];
  soul?: { id: string; host: boolean; partner: { name: string } | null; theirs: Record<string, string>; called: Record<string, string>; gone: Record<string, number>; over?: number };
};
type Link = { up: boolean; online: boolean; inRoom: boolean; code: string; peer: string; myPen: boolean; theirPen: boolean; waiting: boolean } | null;
type Top = { kind: string; labels?: string[]; text?: string };
type Memorial = { name: string; kind: string; partner?: string; fallen: unknown[] };

const bot = <T,>(page: Page, fn: string): Promise<T> => page.evaluate(`(async (b) => ${fn})(window.__nx)`) as Promise<T>;
const title = <T,>(page: Page, fn: string): Promise<T> => page.evaluate(`(async (t) => ${fn})(window.__nxTitle)`) as Promise<T>;
const top = (page: Page): Promise<Top> => bot<Top>(page, 'b.top()').catch(() => ({ kind: 'none' }));
const save = (page: Page): Promise<Save> => bot<Save>(page, 'b.G.save');
const link = (page: Page): Promise<Link> => bot<Link>(page, 'b.soul()');
/** look again often: the default waits a second between looks once the first few have missed */
const soon = <T,>(fn: () => Promise<T> | T, timeout = 20_000) => expect.poll(fn, { timeout, intervals: [40, 80, 120] });
/** a moment for a screen to settle that only a picture needs */
const pose = (page: Page, ms: number): Promise<void> => (process.env.SHOTS ? page.waitForTimeout(ms) : Promise.resolve());
const both = <T,>(pages: Page[], fn: (p: Page) => Promise<T>): Promise<T[]> => Promise.all(pages.map(fn));
const key = async (page: Page, k: string, ms = 250): Promise<void> => {
  await page.keyboard.press(k);
  await page.waitForTimeout(ms);
};
const shot = async (page: Page, name: string): Promise<void> => {
  if (process.env.SHOTS) await page.locator('#screen').screenshot({ path: `${process.env.SHOTS}/${name}.png` });
};
/** every line of text that shows up from now on is kept in window.__seen */
const record = (page: Page): Promise<unknown> =>
  bot(page, `(() => {
    window.__seen = window.__seen || [];
    let last = '';
    clearInterval(window.__seenTimer);
    window.__seenTimer = setInterval(() => {
      const t = window.__nx.top().text || '';
      if (t && t !== last) window.__seen.push(t);
      last = t;
    }, 15);
  })()`);
const seen = (page: Page): Promise<string> => page.evaluate(() => ((window as unknown as { __seen: string[] }).__seen ?? []).join(' | '));
/** press A through text boxes (only those) until `until` */
const readOn = async (page: Page, until: () => Promise<boolean>, tries = 160): Promise<void> => {
  for (let i = 0; i < tries; i++) {
    if (await until()) return;
    if ((await top(page)).kind === 'text') await page.keyboard.press('z');
    await page.waitForTimeout(110);
  }
  throw new Error(`still waiting; on top: ${JSON.stringify(await top(page))}; seen: ${(await seen(page)).slice(-300)}`);
};
/** the same on the title screen, where window.__nxTitle says what is on top */
const titleOn = async (page: Page, until: () => Promise<boolean>, tries = 160): Promise<void> => {
  for (let i = 0; i < tries; i++) {
    if (await until()) return;
    if ((await title<string>(page, 't.top().kind')) === 'text') await page.keyboard.press('z');
    await page.waitForTimeout(110);
  }
  throw new Error(`still waiting on the title; on top: ${JSON.stringify(await title(page, 't.top()'))}`);
};
const labels = (page: Page): Promise<string[]> => title<string[]>(page, 't.top().labels || []');
const playing = (page: Page): Promise<boolean> => page.evaluate(() => !!(window as unknown as { __nx?: { soul(): { up: boolean } | null } }).__nx?.soul()?.up);
/**
 * In the game with nothing going on. Each game gets its own bot a moment after it starts, and until then
 * window.__nx is still the one from the game before, which is never idle again: so after Continue this is what
 * says the new game is the one being asked (waitIdle on the old bot only runs out its twenty seconds).
 */
const idle = (page: Page, timeout = 30_000): Promise<void> => soon(() => bot<boolean>(page, 'b.idle()').catch(() => false), timeout).toBe(true);

/** open the game signed in, and go as far as Soullocke > Host or Join > a slot > a name and a look */
async function soulStart(ctx: BrowserContext, token: string, name: string, side: 'Host' | 'Join', errors: string[]): Promise<Page> {
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${String(e)}`));
  await page.addInitScript((t) => localStorage.setItem('shoallhell.token', t), token);
  await page.goto('./');
  await page.waitForSelector('#screen');
  await soon(() => labels(page).catch(() => []), 40_000).toContain('Soullocke');
  expect(await title<boolean>(page, 't.pick("Soullocke")')).toBe(true);
  // what a Soullocke is, read through to the question
  await titleOn(page, async () => (await labels(page)).includes(`${side} a Soullocke`));
  if (side === 'Host') await shot(page, 'soul-1-host-or-join');
  expect(await title<boolean>(page, `t.pick("${side} a")`)).toBe(true);
  // the slots: the cursor is on the first free one
  await soon(() => title<string>(page, 't.top().kind')).toBe('other');
  await page.waitForTimeout(400);
  if (side === 'Host') await shot(page, 'soul-2-slots');
  await key(page, 'z', 300);
  await page.locator('.nx-panel input').fill(name);
  await page.keyboard.press('Enter');
  await soon(() => labels(page)).toContain('The red cap');
  expect(await title<boolean>(page, 't.pick("The red cap")')).toBe(true);
  return page;
}

test('a Soullocke: host and join, shared deaths, a shared swap, finding each other again, and one ending for both', async ({ browser }) => {
  test.setTimeout(420_000);
  const [ta, tb] = await Promise.all([account('Ann'), account('Bob')]);
  test.skip(!ta || !tb, 'the account server is not running on :3031');
  const errors: string[] = [];
  const ca = await browser.newContext();
  const cb = await browser.newContext();

  // ---- Ann hosts: Level cap and Hardcore off, Double XP on (the cursor starts on Start, under the three)
  // (Bob is finding his way to the join screen meanwhile)
  const hosting = async (): Promise<Page> => {
    const a = await soulStart(ca, ta!, 'Ann', 'Host', errors);
    await soon(() => title<string>(a, 't.top().kind')).toBe('other');
    await a.waitForTimeout(400);
    await key(a, 'ArrowUp');
    await key(a, 'ArrowRight');
    await shot(a, 'soul-3-challenges');
    await key(a, 'ArrowDown');
    await key(a, 'z', 300);
    await titleOn(a, async () => (await labels(a)).includes('Yes'));
    expect(await title<boolean>(a, 't.pick("Yes")')).toBe(true);
    await a.waitForFunction(() => !!(window as unknown as { __nxRoom?: string }).__nxRoom, undefined, { timeout: 30_000, polling: 50 });
    return a;
  };
  const joining = async (): Promise<Page> => {
    const b = await soulStart(cb, tb!, 'Bob', 'Join', errors);
    await soon(() => title<string>(b, 't.top().kind'), 30_000).toBe('other');
    await b.waitForTimeout(400);
    return b;
  };
  const [a, b] = await Promise.all([hosting(), joining()]);
  const code = await a.evaluate(() => (window as unknown as { __nxRoom: string }).__nxRoom);
  expect(code).toMatch(/^\d{4,6}$/);
  await pose(a, 500);
  await shot(a, 'soul-4-invite');

  // ---- Bob joins with the code, is shown Ann's challenges, and says yes
  await pose(b, 400);
  await shot(b, 'soul-5-join');
  await key(b, 'z', 300);
  await b.locator('.nx-panel input').fill(code);
  await b.keyboard.press('Enter');
  await titleOn(b, async () => (await labels(b)).includes('Yes'));
  expect(await title<string>(b, 't.top().kind')).toBe('menu');
  await shot(b, 'soul-6-offer');
  expect(await title<boolean>(b, 't.pick("Yes")')).toBe(true);
  // both read the opening and are in the game, linked
  await both([a, b], async (p) => {
    await titleOn(p, () => playing(p), 400);
    await idle(p);
    await record(p);
  });
  let sa = await save(a);
  let sb = await save(b);
  expect(sa.soul).toMatchObject({ host: true, partner: { name: 'Bob' } });
  expect(sb.soul).toMatchObject({ host: false, partner: { name: 'Ann' } });
  expect(sb.soul!.id).toBe(sa.soul!.id);
  // the host's challenges are the joined player's too
  expect(sa.rules).toEqual({ cap: false, hard: false, nuz: true, xp2: true });
  expect(sb.rules).toEqual({ cap: false, hard: false, nuz: true, xp2: true });

  // ---- only in a Soullocke: a small patch of tall grass in the first two towns, with the Nixies of Route 1 in it
  for (const [town, x, y] of [['dozewater', 14, 6], ['pebblebrook', 17, 22]] as const) {
    await bot(a, `b.ow.run(() => b.ow.go("${town}", [${x}, ${y}, 1]))`);
    await idle(a);
    const patch = await bot<{ tall: number; plain: number; wild: number }>(a, `(() => {
      const m = b.ow.map;
      const tall = m.soul.grass.filter((i) => b.ow.tile(i % m.w, Math.floor(i / m.w)) === 1).length;
      return { tall, plain: [...m.tiles].filter((t) => t === 1).length, wild: m.soul.wild.length };
    })()`);
    // Route 1's kinds: five in each of the three lights, but for the super-rare, met only on Route 1 itself
    expect(patch).toEqual({ tall: 12, plain: 0, wild: 13 });
    await shot(a, `soul-6b-grass-${town}`);
  }
  // (and the list of areas has the two towns: Menu > Info, and left from the first tab is the last, Nuzlocke)
  if (process.env.SHOTS) {
    await key(a, 'm', 400);
    await bot(a, 'b.menu("Info")');
    await a.waitForTimeout(500);
    await key(a, 'ArrowLeft', 400);
    await shot(a, 'soul-6c-areas');
    for (let i = 0; i < 6 && (await top(a)).kind !== 'world'; i++) await key(a, 'x', 300);
    await idle(a);
  }

  // ---- pairing: the starters are soul partners; anything else waits in the pen for the other player's
  await bot(a, `(() => { b.give('Shrimpact', 30, 'starter'); b.G.save.flags.starter = 1; })()`);
  await bot(b, `(() => { b.give('Jellybeam', 30, 'starter'); b.G.save.flags.starter = 1; })()`);
  // Ann befriends one on Route 1. She is the first of the two there, so she has to name the pair: there is no
  // Cancel, Escape does nothing, and neither does an empty name
  void bot(a, `b.befriend('Knuckub', 30, 'route1')`).catch(() => undefined);
  const naming = (p: Page) => p.locator('.nx-panel input');
  await naming(a).waitFor({ timeout: 30_000 });
  expect(await a.locator('.nx-panel button', { hasText: 'Cancel' }).count()).toBe(0);
  await a.waitForTimeout(100);
  await naming(a).press('Escape');
  await naming(a).press('Enter');
  await a.waitForTimeout(200);
  expect(await naming(a).isVisible()).toBe(true);
  await shot(a, 'soul-6d-name-the-pair');
  await naming(a).fill('Bub');
  await naming(a).press('Enter');
  await idle(a);
  // (Bob's game has heard of it and of its name, and it is still in the pen)
  await soon(async () => (await save(b)).soul!.theirs.route1).toBe('has');
  await soon(async () => (await save(b)).soul!.called.route1).toBe('Bub');
  sa = await save(a);
  expect(sa.party.map((n) => n.area)).toEqual(['starter']);
  expect(sa.pen.map((n) => [n.area, n.nick])).toEqual([['route1', 'Bub']]);
  // nobody is renamed in a Soullocke: Menu > Nixies > a Nixie > Give a nickname only says so
  await key(a, 'm', 300);
  expect(await bot<boolean>(a, 'b.menu("Nixies")')).toBe(true);
  await soon(async () => (await top(a)).kind).toBe('other');
  await key(a, 'z', 300);
  expect(await bot<boolean>(a, 'b.menu("Give a nickname")')).toBe(true);
  await soon(async () => (await top(a)).text ?? '').toContain('it is for keeps');
  await shot(a, 'soul-6e-no-renaming');
  for (let i = 0; i < 12 && (await top(a)).kind !== 'world'; i++) await key(a, (await top(a)).kind === 'text' ? 'z' : 'x', 250);
  await idle(a);
  for (const p of [a, b]) await bot(p, 'b.auto(true)');
  // Bob's from Route 1 is Bub from the moment it is his: he is told, not asked
  expect(await bot<boolean>(b, `b.befriend('Dillow', 30, 'route1')`)).toBe(true);
  await both([a, b], (p) => soon(async () => (await save(p)).party.map((n) => n.area)).toEqual(['starter', 'route1']));
  expect((await save(b)).party[1]!.nick).toBe('Bub');
  expect(await seen(b)).toContain('Ann named their Nixie from Route 1 first, so your Dillow is called Bub too');
  expect(await seen(a)).toContain('joins your party');
  // on Route 2 Bob is first. A name another pair has will not do; his second try does, and Ann's gets it unasked
  void bot(b, `b.befriend('Hisskid', 30, 'route2')`).catch(() => undefined);
  await naming(b).waitFor({ timeout: 30_000 });
  await naming(b).fill('bub');
  await naming(b).press('Enter');
  await soon(() => seen(b)).toContain('Another pair is called bub already');
  await naming(b).waitFor({ timeout: 30_000 });
  await naming(b).fill('Zed');
  await naming(b).press('Enter');
  await idle(b);
  await soon(async () => (await save(a)).soul!.called.route2).toBe('Zed');
  expect(await bot<boolean>(a, `b.befriend('Axolittle', 30, 'route2')`)).toBe(true);
  await both([a, b], (p) => soon(async () => (await save(p)).party.map((n) => [n.area, n.nick]).slice(1)).toEqual([['route1', 'Bub'], ['route2', 'Zed']]));
  // two more pairs fill the parties, and a fifth pair waits in both pens
  await bot(b, `(() => { b.give('Larvalous', 30, 'route3'); b.give('Nibblit', 30, 'route4'); })()`);
  await bot(a, `(() => { b.give('Peepsqueak', 30, 'route3'); b.give('Chipmunch', 30, 'route4'); })()`);
  const four = ['starter', 'route1', 'route2', 'route3'];
  await both([a, b], (p) => soon(async () => (await save(p)).party.map((n) => n.area).sort(), 30_000).toEqual([...four].sort()));
  for (const p of [a, b]) expect((await save(p)).pen.map((n) => n.area)).toEqual(['route4']);

  // ---- an area lost for both: Bob's one chance in the sea cave fainted, so Ann's Nixie from there is let go
  await bot(a, `b.give('Dozerman', 30, 'seacave1')`);
  await bot(b, `(() => { b.G.save.areas.seacave1 = { sp: 5, how: 'fainted' }; b.touch(); })()`);
  await soon(async () => (await save(a)).pen.map((n) => n.area)).toEqual(['route4']);
  expect((await save(a)).soul!.gone).toEqual({ seacave1: 1 });
  expect(await seen(a)).toContain('lost for you both');

  // ---- a shared death: Ann's Nixie from Route 1 dies, and Bob's goes with it
  await idle(a);
  const dead = (await save(a)).party.findIndex((n) => n.area === 'route1');
  await bot(a, `b.fell(${dead}, 'fell to a test')`);
  await soon(async () => (await save(b)).party.find((n) => n.area === 'route1')?.dead ?? '').toBe("died with Ann's Bub, its soul partner");
  await soon(() => seen(b)).toContain('drops where it stands');
  expect((await save(b)).party.find((n) => n.area === 'route1')!.hp).toBe(0);

  // ---- the Play Pen, together: Ann swaps the dead one for the pair from Route 4, and Bob's party does the same
  await both([a, b], async (p) => {
    await idle(p);
    await bot(p, 'b.auto(false)');
    await bot(p, 'b.warp("pebblebrook_care")');
    await idle(p);
  });
  const toPen = async (p: Page): Promise<void> => {
    void bot(p, 'b.talkTo("pen")').catch(() => undefined);
    await readOn(p, async () => !!(await link(p))?.myPen && (await top(p)).kind === 'other');
  };
  if (process.env.SHOTS) {
    // (for the picture of Ann at the Play Pen with Bob still on his way)
    await toPen(a);
    await shot(a, 'soul-7-pen-waiting');
    await toPen(b);
  } else await both([a, b], toPen);
  await both([a, b], (p) => soon(async () => !!(await link(p))?.theirPen).toBe(true));
  await a.waitForTimeout(500);
  // the host's Play Pen opens to the saved parties: A opens the one Ann walks with
  await key(a, 'z', 400);
  // Ann picks up the one in the pen, then the dead one in the party
  await key(a, 'z', 400);
  const at = (await save(a)).party.findIndex((n) => !!n.dead);
  for (let i = 0; i < at; i++) await key(a, 'ArrowDown', 250);
  await shot(a, 'soul-8-pen-host');
  await shot(b, 'soul-9-pen-watching');
  await key(a, 'z', 400);
  expect(await bot<boolean>(a, 'b.menu("Yes")')).toBe(true);
  await both([a, b], async (p) => {
    await readOn(p, async () => (await seen(p)).includes('Rest well'));
    await readOn(p, async () => (await top(p)).kind === 'other');
  });
  const swapped = ['route2', 'route3', 'route4', 'starter'];
  await both([a, b], (p) => soon(async () => { const v = await save(p); return v.pen.length ? [] : v.party.map((n) => n.area).sort(); }).toEqual(swapped));
  sa = await save(a);
  sb = await save(b);
  expect(sa.party.map((n) => n.area).sort()).toEqual(['route2', 'route3', 'route4', 'starter']);
  expect(sb.party.map((n) => n.area).sort()).toEqual(['route2', 'route3', 'route4', 'starter']);
  expect(sa.party.map((n) => n.area)).toEqual(sb.party.map((n) => n.area));
  for (const s of [sa, sb]) {
    expect(s.party.some((n) => n.dead)).toBe(false);
    expect(s.pen).toEqual([]);
    expect(s.fallen.map((f) => f.area)).toEqual(['route1']);
  }
  // Ann leaves the Play Pen, which closes Bob's
  for (let i = 0; i < 30 && (await top(a)).kind !== 'world'; i++) await key(a, (await top(a)).kind === 'text' ? 'z' : 'x', 250);
  await both([a, b], (p) => readOn(p, async () => (await top(p)).kind === 'world'));
  await idle(a);

  // ---- a bad line: either connection dropping stops both games, and they find each other again by themselves
  for (const p of [b, a]) {
    await bot(p, 'b.drop()');
    await expect.poll(async () => (await link(p))?.up, { timeout: 5_000, intervals: [30] }).toBe(false);
    await both([a, b], (q) => soon(async () => { const l = await link(q); return !!l?.up && !l.waiting; }, 30_000).toBe(true));
  }
  // and what happens next still reaches the other side
  await bot(a, `b.give('Hangryhound', 30, 'route5')`);
  await soon(async () => (await save(b)).soul!.theirs.route5).toBe('has');
  await bot(b, `b.give('Corgiggle', 30, 'route5')`);
  await soon(async () => (await save(a)).soul!.theirs.route5).toBe('has');
  // (the parties were full, so the new pair is in both pens; the host's party would take it if a seat were free)
  for (const p of [a, b]) {
    await idle(p);
    expect((await save(p)).pen.map((n) => n.area)).toEqual(['route5']);
  }

  // ---- only together: Ann quits, Bob's game stops under the waiting box; Ann carries on from her save and they
  // find each other with no code (they became friends when they linked)
  await key(a, 'm', 300);
  expect(await bot<boolean>(a, 'b.menu("Quit")')).toBe(true);
  expect(await bot<boolean>(a, 'b.menu("Yes")')).toBe(true);
  await soon(async () => !!(await link(b))?.waiting).toBe(true);
  await pose(b, 600);
  await shot(b, 'soul-10-waiting');
  await soon(() => labels(a)).toContain('Continue');
  expect(await labels(a)).toContain('Soullocke');
  expect(await title<boolean>(a, 't.pick("Continue")')).toBe(true);
  await soon(() => playing(a), 40_000).toBe(true);
  await soon(async () => { const l = await link(b); return !!l?.up && !l.waiting; }).toBe(true);
  await idle(a);
  expect((await save(a)).party.map((n) => n.area)).toEqual(sa.party.map((n) => n.area));
  // the other way: Ann quits again, and this time Bob saves and quits from the waiting box (Menu, twice). Later
  // each picks Continue, and Bob's game looks for Ann's room by itself
  await key(a, 'm', 300);
  expect(await bot<boolean>(a, 'b.menu("Quit")')).toBe(true);
  expect(await bot<boolean>(a, 'b.menu("Yes")')).toBe(true);
  await soon(async () => !!(await link(b))?.waiting).toBe(true);
  await key(b, 'm', 400);
  await key(b, 'm', 400);
  await both([a, b], (p) => soon(() => labels(p)).toContain('Continue'));
  expect(await title<boolean>(b, 't.pick("Continue")')).toBe(true);
  await pose(b, 2500);
  await shot(b, 'soul-10b-looking');
  expect(await title<boolean>(a, 't.pick("Continue")')).toBe(true);
  await both([a, b], async (p) => {
    await soon(() => playing(p), 40_000).toBe(true);
    await idle(p);
    await record(p);
    expect((await link(p))!.waiting).toBe(false);
  });
  expect((await save(b)).party.map((n) => n.area)).toEqual(sb.party.map((n) => n.area));

  // ---- one ending: Bob's whole party falls, and the run is over for both. Both slots are emptied, and the run is
  // in each player's Memorial
  await bot(b, `(() => { for (let i = 0; i < 4; i++) b.fell(i, 'fell to a test'); void b.ow.run(() => b.ow.blackout()); })()`);
  await soon(async () => `${await seen(a)} ${await seen(b)}`, 30_000).toContain('whole party has fallen');
  await pose(b, 1200);
  await shot(b, 'soul-11-run-over');
  await both([a, b], (p) => readOn(p, async () => (await labels(p)).includes('Memorial'), 400));
  for (const [p, who, peer] of [[a, 'Ann', 'Bob'], [b, 'Bob', 'Ann']] as const) {
    expect(await labels(p)).not.toContain('Continue');
    const stored = await p.evaluate(() => ({ slot: localStorage.getItem('nixies.save.v1'), list: JSON.parse(localStorage.getItem('nixies.memorials.v1') ?? '[]') as Memorial[] }));
    expect(stored.slot).toBeNull();
    expect(stored.list).toHaveLength(1);
    expect(stored.list[0]).toMatchObject({ name: who, kind: 'soul', partner: peer });
    // the one laid to rest at the Play Pen, and the four in the party at the end
    expect(stored.list[0]!.fallen.length).toBe(5);
  }
  expect(`${await seen(a)}`).toContain("Bob's whole party has fallen");
  expect(await title<boolean>(a, 't.pick("Memorial")')).toBe(true);
  await a.waitForTimeout(500);
  await shot(a, 'soul-12-memorial-list');
  await key(a, 'z', 700);
  await shot(a, 'soul-13-memorial');

  // ---- another run, with no code this time: they are friends now, so Ann invites Bob from her invite screen
  // (out of the Memorial first: B until the title's own menu is back)
  for (let i = 0; i < 20 && !(await labels(a)).includes('Soullocke'); i++) await key(a, 'x', 300);
  const again = async (p: Page, name: string, side: 'Host' | 'Join'): Promise<void> => {
    await soon(() => labels(p), 15_000).toContain('Soullocke');
    expect(await title<boolean>(p, 't.pick("Soullocke")')).toBe(true);
    await titleOn(p, async () => (await labels(p)).includes(`${side} a Soullocke`));
    expect(await title<boolean>(p, `t.pick("${side} a")`)).toBe(true);
    await soon(() => title<string>(p, 't.top().kind')).toBe('other');
    await p.waitForTimeout(400);
    await key(p, 'z', 300);
    await p.locator('.nx-panel input').fill(name);
    await p.keyboard.press('Enter');
    await soon(() => labels(p)).toContain('The red cap');
    expect(await title<boolean>(p, 't.pick("The red cap")')).toBe(true);
    await soon(() => title<string>(p, 't.top().kind'), 30_000).toBe('other');
    await p.waitForTimeout(400);
    // (for Ann, no challenges this time: straight through Start)
    if (side === 'Host') await key(p, 'z', 300);
  };
  await Promise.all([again(a, 'Ann2', 'Host'), again(b, 'Bob2', 'Join')]);
  // Ann's list shows Bob the moment he is on his join screen; A on his row invites him (too early is only a "nope")
  let invited = false;
  const onBob = (): Promise<string> => title<string>(b, 't.top().kind');
  await pose(a, 1500);
  await shot(a, 'soul-14-invite-friends');
  for (let i = 0; i < 50 && !invited; i++) {
    await key(a, 'z', 100);
    // the invitation is a question on Bob's screen: read it, and there is Yes and No
    for (let k = 0; k < 8 && (await onBob()) === 'other'; k++) await b.waitForTimeout(80);
    for (let k = 0; k < 6 && (await onBob()) === 'text'; k++) await key(b, 'z', 300);
    invited = (await labels(b)).includes('Yes');
  }
  expect(invited).toBe(true);
  await shot(b, 'soul-15-invited');
  expect(await title<boolean>(b, 't.pick("Yes")')).toBe(true);
  // then Ann's challenges, as before
  await soon(() => title<string>(b, 't.top().kind'), 10_000).not.toBe('menu');
  await titleOn(b, async () => (await labels(b)).includes('Yes'));
  expect(await title<boolean>(b, 't.pick("Yes")')).toBe(true);
  // (through the opening again, until the new saves are the ones being played)
  await Promise.all(([[a, 'Ann2'], [b, 'Bob2']] as const).map(([p, name]) => titleOn(p, async () => (await playing(p)) && (await bot<string>(p, 'b.G.save.name')) === name, 400)));
  const ra = await save(a);
  const rb = await save(b);
  expect(ra.name).toBe('Ann2');
  expect(rb.soul).toMatchObject({ host: false, id: ra.soul!.id, partner: { name: 'Ann2' } });
  expect(ra.soul!.id).not.toBe(sa.soul!.id);
  expect(ra.rules).toEqual({ cap: false, hard: false, nuz: true });
  expect(rb.rules).toEqual({ cap: false, hard: false, nuz: true });
  expect(errors).toEqual([]);
});
