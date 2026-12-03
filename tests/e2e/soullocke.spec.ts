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

type Nixie = { sp: number; lv: number; hp: number; xp: number; dead?: string; area?: string };
type Save = {
  name: string;
  rules: { cap: boolean; hard: boolean; nuz: boolean; xp2?: boolean };
  party: Nixie[];
  pen: Nixie[];
  fallen: { name: string; died: string; area?: string }[];
  soul?: { id: string; host: boolean; partner: { name: string } | null; theirs: Record<string, string>; gone: Record<string, number>; over?: number };
};
type Link = { up: boolean; online: boolean; inRoom: boolean; code: string; peer: string; myPen: boolean; theirPen: boolean; waiting: boolean } | null;
type Top = { kind: string; labels?: string[]; text?: string };
type Memorial = { name: string; kind: string; partner?: string; fallen: unknown[] };

const bot = <T,>(page: Page, fn: string): Promise<T> => page.evaluate(`(async (b) => ${fn})(window.__nx)`) as Promise<T>;
const title = <T,>(page: Page, fn: string): Promise<T> => page.evaluate(`(async (t) => ${fn})(window.__nxTitle)`) as Promise<T>;
const top = (page: Page): Promise<Top> => bot<Top>(page, 'b.top()').catch(() => ({ kind: 'none' }));
const save = (page: Page): Promise<Save> => bot<Save>(page, 'b.G.save');
const link = (page: Page): Promise<Link> => bot<Link>(page, 'b.soul()');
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
    await page.waitForTimeout(200);
  }
  throw new Error(`still waiting; on top: ${JSON.stringify(await top(page))}; seen: ${(await seen(page)).slice(-300)}`);
};
/** the same on the title screen, where window.__nxTitle says what is on top */
const titleOn = async (page: Page, until: () => Promise<boolean>, tries = 160): Promise<void> => {
  for (let i = 0; i < tries; i++) {
    if (await until()) return;
    if ((await title<string>(page, 't.top().kind')) === 'text') await page.keyboard.press('z');
    await page.waitForTimeout(200);
  }
  throw new Error(`still waiting on the title; on top: ${JSON.stringify(await title(page, 't.top()'))}`);
};
const labels = (page: Page): Promise<string[]> => title<string[]>(page, 't.top().labels || []');
const playing = (page: Page): Promise<boolean> => page.evaluate(() => !!(window as unknown as { __nx?: { soul(): { up: boolean } | null } }).__nx?.soul()?.up);

/** open the game signed in, and go as far as Soullocke > Host or Join > a slot > a name and a look */
async function soulStart(ctx: BrowserContext, token: string, name: string, side: 'Host' | 'Join', errors: string[]): Promise<Page> {
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${String(e)}`));
  await page.addInitScript((t) => localStorage.setItem('shoallhell.token', t), token);
  await page.goto('./');
  await page.waitForSelector('#screen');
  await expect.poll(() => labels(page), { timeout: 40_000 }).toContain('Soullocke');
  expect(await title<boolean>(page, 't.pick("Soullocke")')).toBe(true);
  // what a Soullocke is, read through to the question
  await titleOn(page, async () => (await labels(page)).includes(`${side} a Soullocke`));
  if (side === 'Host') await shot(page, 'soul-1-host-or-join');
  expect(await title<boolean>(page, `t.pick("${side} a")`)).toBe(true);
  // the slots: the cursor is on the first free one
  await expect.poll(() => title<string>(page, 't.top().kind')).toBe('other');
  await page.waitForTimeout(400);
  if (side === 'Host') await shot(page, 'soul-2-slots');
  await key(page, 'z', 400);
  await page.locator('.nx-panel input').fill(name);
  await page.keyboard.press('Enter');
  await expect.poll(() => labels(page)).toContain('The red cap');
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
  const a = await soulStart(ca, ta!, 'Ann', 'Host', errors);
  await expect.poll(() => title<string>(a, 't.top().kind')).toBe('other');
  await a.waitForTimeout(400);
  await key(a, 'ArrowUp');
  await key(a, 'ArrowRight');
  await shot(a, 'soul-3-challenges');
  await key(a, 'ArrowDown');
  await key(a, 'z', 400);
  await titleOn(a, async () => (await labels(a)).includes('Yes'));
  expect(await title<boolean>(a, 't.pick("Yes")')).toBe(true);
  await a.waitForFunction(() => !!(window as unknown as { __nxRoom?: string }).__nxRoom, undefined, { timeout: 30_000 });
  const code = await a.evaluate(() => (window as unknown as { __nxRoom: string }).__nxRoom);
  expect(code).toMatch(/^\d{4,6}$/);
  await a.waitForTimeout(500);
  await shot(a, 'soul-4-invite');

  // ---- Bob joins with the code, is shown Ann's challenges, and says yes
  const b = await soulStart(cb, tb!, 'Bob', 'Join', errors);
  await expect.poll(() => title<string>(b, 't.top().kind'), { timeout: 30_000 }).toBe('other');
  await b.waitForTimeout(800);
  await shot(b, 'soul-5-join');
  await key(b, 'z', 400);
  await b.locator('.nx-panel input').fill(code);
  await b.keyboard.press('Enter');
  await titleOn(b, async () => (await labels(b)).includes('Yes'));
  expect(await title<string>(b, 't.top().kind')).toBe('menu');
  await shot(b, 'soul-6-offer');
  expect(await title<boolean>(b, 't.pick("Yes")')).toBe(true);
  // both read the opening and are in the game, linked
  for (const p of [a, b]) await titleOn(p, () => playing(p), 300);
  for (const p of [a, b]) {
    await bot(p, 'b.waitIdle()');
    await record(p);
  }
  let sa = await save(a);
  let sb = await save(b);
  expect(sa.soul).toMatchObject({ host: true, partner: { name: 'Bob' } });
  expect(sb.soul).toMatchObject({ host: false, partner: { name: 'Ann' } });
  expect(sb.soul!.id).toBe(sa.soul!.id);
  // the host's challenges are the joined player's too
  expect(sa.rules).toEqual({ cap: false, hard: false, nuz: true, xp2: true });
  expect(sb.rules).toEqual({ cap: false, hard: false, nuz: true, xp2: true });

  // ---- pairing: the starters are soul partners; anything else waits in the pen for the other player's
  await bot(a, `(() => { b.give('Shrimpact', 30, 'starter'); b.G.save.flags.starter = 1; })()`);
  await bot(b, `(() => { b.give('Jellybeam', 30, 'starter'); b.G.save.flags.starter = 1; })()`);
  expect(await bot<string>(a, `b.give('Knuckub', 30, 'route1')`)).toBe('pen');
  await a.waitForTimeout(1500);
  sa = await save(a);
  expect(sa.party.map((n) => n.area)).toEqual(['starter']);
  expect(sa.pen.map((n) => n.area)).toEqual(['route1']);
  for (const p of [a, b]) await bot(p, 'b.auto(true)');
  expect(await bot<string>(b, `b.give('Dillow', 30, 'route1')`)).toBe('pen');
  await expect.poll(async () => (await save(a)).party.map((n) => n.area), { timeout: 20_000 }).toEqual(['starter', 'route1']);
  await expect.poll(async () => (await save(b)).party.map((n) => n.area), { timeout: 20_000 }).toEqual(['starter', 'route1']);
  expect(await seen(a)).toContain('joins your party');
  // two more pairs fill the parties, and a fifth pair waits in both pens
  await bot(b, `(() => { b.give('Hisskid', 30, 'route2'); b.give('Larvalous', 30, 'route3'); b.give('Nibblit', 30, 'route4'); })()`);
  await bot(a, `(() => { b.give('Axolittle', 30, 'route2'); b.give('Peepsqueak', 30, 'route3'); b.give('Chipmunch', 30, 'route4'); })()`);
  const four = ['starter', 'route1', 'route2', 'route3'];
  await expect.poll(async () => (await save(a)).party.map((n) => n.area).sort(), { timeout: 30_000 }).toEqual([...four].sort());
  await expect.poll(async () => (await save(b)).party.map((n) => n.area).sort(), { timeout: 30_000 }).toEqual([...four].sort());
  for (const p of [a, b]) expect((await save(p)).pen.map((n) => n.area)).toEqual(['route4']);

  // ---- an area lost for both: Bob's one chance in the sea cave fainted, so Ann's Nixie from there is let go
  await bot(a, `b.give('Dozerman', 30, 'seacave1')`);
  await bot(b, `(() => { b.G.save.areas.seacave1 = { sp: 5, how: 'fainted' }; b.touch(); })()`);
  await expect.poll(async () => (await save(a)).pen.map((n) => n.area), { timeout: 20_000 }).toEqual(['route4']);
  expect((await save(a)).soul!.gone).toEqual({ seacave1: 1 });
  expect(await seen(a)).toContain('lost for you both');

  // ---- a shared death: Ann's Nixie from Route 1 dies, and Bob's goes with it
  await bot(a, 'b.waitIdle()');
  const dead = (await save(a)).party.findIndex((n) => n.area === 'route1');
  await bot(a, `b.fell(${dead}, 'fell to a test')`);
  await expect.poll(async () => (await save(b)).party.find((n) => n.area === 'route1')?.dead ?? '', { timeout: 20_000 }).toBe("died with Ann's Knuckub, its soul partner");
  await expect.poll(() => seen(b), { timeout: 20_000 }).toContain('drops where it stands');
  expect((await save(b)).party.find((n) => n.area === 'route1')!.hp).toBe(0);

  // ---- the Play Pen, together: Ann swaps the dead one for the pair from Route 4, and Bob's party does the same
  for (const p of [a, b]) {
    await bot(p, 'b.waitIdle(30000)');
    await bot(p, 'b.auto(false)');
    await bot(p, 'b.warp("pebblebrook_care")');
    await bot(p, 'b.waitIdle()');
  }
  void bot(a, 'b.talkTo("pen")').catch(() => undefined);
  await readOn(a, async () => !!(await link(a))?.myPen && (await top(a)).kind === 'other');
  await shot(a, 'soul-7-pen-waiting');
  void bot(b, 'b.talkTo("pen")').catch(() => undefined);
  await readOn(b, async () => !!(await link(b))?.myPen && !!(await link(b))?.theirPen && (await top(b)).kind === 'other');
  await expect.poll(async () => !!(await link(a))?.theirPen, { timeout: 15_000 }).toBe(true);
  await a.waitForTimeout(800);
  // Ann picks up the one in the pen, then the dead one in the party
  await key(a, 'z', 500);
  const at = (await save(a)).party.findIndex((n) => !!n.dead);
  for (let i = 0; i < at; i++) await key(a, 'ArrowDown', 300);
  await shot(a, 'soul-8-pen-host');
  await shot(b, 'soul-9-pen-watching');
  await key(a, 'z', 500);
  expect(await bot<boolean>(a, 'b.menu("Yes")')).toBe(true);
  for (const p of [a, b]) await readOn(p, async () => (await seen(p)).includes('Rest well'));
  for (const p of [a, b]) await readOn(p, async () => (await top(p)).kind === 'other');
  await a.waitForTimeout(1500);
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
  await key(a, 'x', 600);
  expect(await bot<boolean>(a, 'b.waitIdle()')).toBe(true);
  await readOn(b, async () => (await top(b)).kind === 'world');

  // ---- a bad line: either connection dropping stops both games, and they find each other again by themselves
  for (const p of [b, a]) {
    await bot(p, 'b.drop()');
    await expect.poll(async () => (await link(p))?.up, { timeout: 5_000, intervals: [50] }).toBe(false);
    for (const q of [a, b]) await expect.poll(async () => { const l = await link(q); return !!l?.up && !l.waiting; }, { timeout: 30_000 }).toBe(true);
  }
  // and what happens next still reaches the other side
  await bot(a, `b.give('Hangryhound', 30, 'route5')`);
  await expect.poll(async () => (await save(b)).soul!.theirs.route5, { timeout: 15_000 }).toBe('has');
  await bot(b, `b.give('Corgiggle', 30, 'route5')`);
  await expect.poll(async () => (await save(a)).soul!.theirs.route5, { timeout: 15_000 }).toBe('has');
  // (the parties were full, so the new pair is in both pens; the host's party would take it if a seat were free)
  for (const p of [a, b]) {
    await bot(p, 'b.waitIdle()');
    expect((await save(p)).pen.map((n) => n.area)).toEqual(['route5']);
  }

  // ---- only together: Ann quits, Bob's game stops under the waiting box; Ann carries on from her save and they
  // find each other with no code (they became friends when they linked)
  await key(a, 'm', 400);
  expect(await bot<boolean>(a, 'b.menu("Quit")')).toBe(true);
  expect(await bot<boolean>(a, 'b.menu("Yes")')).toBe(true);
  await expect.poll(async () => !!(await link(b))?.waiting, { timeout: 20_000 }).toBe(true);
  await b.waitForTimeout(600);
  await shot(b, 'soul-10-waiting');
  await expect.poll(() => labels(a), { timeout: 20_000 }).toContain('Continue');
  expect(await labels(a)).toContain('Soullocke');
  expect(await title<boolean>(a, 't.pick("Continue")')).toBe(true);
  await expect.poll(() => playing(a), { timeout: 40_000 }).toBe(true);
  await expect.poll(async () => { const l = await link(b); return !!l?.up && !l.waiting; }, { timeout: 20_000 }).toBe(true);
  await bot(a, 'b.waitIdle()');
  expect((await save(a)).party.map((n) => n.area)).toEqual(sa.party.map((n) => n.area));
  // the other way: Ann quits again, and this time Bob saves and quits from the waiting box (Menu, twice). Later
  // each picks Continue, and Bob's game looks for Ann's room by itself
  await key(a, 'm', 400);
  expect(await bot<boolean>(a, 'b.menu("Quit")')).toBe(true);
  expect(await bot<boolean>(a, 'b.menu("Yes")')).toBe(true);
  await expect.poll(async () => !!(await link(b))?.waiting, { timeout: 20_000 }).toBe(true);
  await key(b, 'm', 500);
  await key(b, 'm', 500);
  for (const p of [a, b]) await expect.poll(() => labels(p), { timeout: 20_000 }).toContain('Continue');
  expect(await title<boolean>(b, 't.pick("Continue")')).toBe(true);
  await b.waitForTimeout(2500);
  await shot(b, 'soul-10b-looking');
  expect(await title<boolean>(a, 't.pick("Continue")')).toBe(true);
  for (const p of [a, b]) await expect.poll(() => playing(p), { timeout: 40_000 }).toBe(true);
  for (const p of [a, b]) {
    await bot(p, 'b.waitIdle()');
    await record(p);
    expect((await link(p))!.waiting).toBe(false);
  }
  expect((await save(b)).party.map((n) => n.area)).toEqual(sb.party.map((n) => n.area));

  // ---- one ending: Bob's whole party falls, and the run is over for both. Both slots are emptied, and the run is
  // in each player's Memorial
  await bot(b, `(() => { for (let i = 0; i < 4; i++) b.fell(i, 'fell to a test'); void b.ow.run(() => b.ow.blackout()); })()`);
  await expect.poll(async () => `${await seen(a)} ${await seen(b)}`, { timeout: 30_000 }).toContain('whole party has fallen');
  await b.waitForTimeout(1200);
  await shot(b, 'soul-11-run-over');
  for (const p of [a, b]) await readOn(p, async () => (await labels(p)).includes('Memorial'), 300);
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
  await a.waitForTimeout(800);
  await shot(a, 'soul-12-memorial-list');
  await key(a, 'z', 1200);
  await shot(a, 'soul-13-memorial');

  // ---- another run, with no code this time: they are friends now, so Ann invites Bob from her invite screen
  await key(a, 'x', 600);
  await key(a, 'x', 600);
  const again = async (p: Page, name: string, side: 'Host' | 'Join'): Promise<void> => {
    await expect.poll(() => labels(p), { timeout: 15_000 }).toContain('Soullocke');
    expect(await title<boolean>(p, 't.pick("Soullocke")')).toBe(true);
    await titleOn(p, async () => (await labels(p)).includes(`${side} a Soullocke`));
    expect(await title<boolean>(p, `t.pick("${side} a")`)).toBe(true);
    await expect.poll(() => title<string>(p, 't.top().kind')).toBe('other');
    await p.waitForTimeout(400);
    await key(p, 'z', 400);
    await p.locator('.nx-panel input').fill(name);
    await p.keyboard.press('Enter');
    await expect.poll(() => labels(p)).toContain('The red cap');
    expect(await title<boolean>(p, 't.pick("The red cap")')).toBe(true);
    await expect.poll(() => title<string>(p, 't.top().kind'), { timeout: 30_000 }).toBe('other');
    await p.waitForTimeout(400);
  };
  await again(a, 'Ann2', 'Host');
  // no challenges this time: straight through Start
  await key(a, 'z', 400);
  await again(b, 'Bob2', 'Join');
  // Ann's list shows Bob once he is on his join screen; A on his row invites him (too early is only a "nope")
  let invited = false;
  for (let i = 0; i < 12 && !invited; i++) {
    await a.waitForTimeout(2500);
    if (i === 3) await shot(a, 'soul-14-invite-friends');
    await key(a, 'z', 600);
    // the invitation is a question on Bob's screen: read it, and there is Yes and No
    for (let k = 0; k < 6 && (await title<string>(b, 't.top().kind')) === 'text'; k++) await key(b, 'z', 400);
    invited = (await labels(b)).includes('Yes');
  }
  expect(invited).toBe(true);
  await shot(b, 'soul-15-invited');
  expect(await title<boolean>(b, 't.pick("Yes")')).toBe(true);
  // then Ann's challenges, as before
  await expect.poll(() => title<string>(b, 't.top().kind'), { timeout: 10_000 }).not.toBe('menu');
  await titleOn(b, async () => (await labels(b)).includes('Yes'));
  expect(await title<boolean>(b, 't.pick("Yes")')).toBe(true);
  // (through the opening again, until the new saves are the ones being played)
  for (const [p, name] of [[a, 'Ann2'], [b, 'Bob2']] as const) await titleOn(p, async () => (await playing(p)) && (await bot<string>(p, 'b.G.save.name')) === name, 300);
  const ra = await save(a);
  const rb = await save(b);
  expect(ra.name).toBe('Ann2');
  expect(rb.soul).toMatchObject({ host: false, id: ra.soul!.id, partner: { name: 'Ann2' } });
  expect(ra.soul!.id).not.toBe(sa.soul!.id);
  expect(ra.rules).toEqual({ cap: false, hard: false, nuz: true });
  expect(rb.rules).toEqual({ cap: false, hard: false, nuz: true });
  expect(errors).toEqual([]);
});
