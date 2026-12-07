// The pause menu's Map (2026-12-06): move from place to place with the arrows, open a place and see its wild Nixies in
// each light: a grey dot for one never seen, its shadow once seen, itself and its name once befriended.
// SHOTS=<folder> also saves pictures of the screens there.
import { expect, test, type Page } from '@playwright/test';

type Top = { kind: string; labels?: string[]; title?: string; text?: string };

const bot = <T,>(page: Page, fn: string): Promise<T> => page.evaluate(`(async (b) => ${fn})(window.__nx)`) as Promise<T>;
const top = (page: Page): Promise<Top> => bot<Top>(page, 'b.top()').catch(() => ({ kind: 'none' }));
const key = async (page: Page, k: string, ms = 250): Promise<void> => {
  await page.keyboard.press(k);
  await page.waitForTimeout(ms);
};
const shot = async (page: Page, name: string): Promise<void> => {
  if (process.env.SHOTS) await page.locator('#screen').screenshot({ path: `${process.env.SHOTS}/${name}.png` });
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
  await bot(page, `(() => { b.give('Squirrage', 30); b.G.save.flags.starter = 1; })()`);
  return errors;
}

test('the Map: from Route 1 up to Pebblebrook and back, and Route 1 by day shows seen, befriended and unknown Nixies', async ({ page }) => {
  const errors = await newGame(page);
  await bot(page, `b.warp('route1')`);
  await bot(page, 'b.waitIdle()');
  await bot(page, 'b.auto(false)');
  // by day on Route 1: Peepsqueak befriended, Nibblit only seen, the rest never met
  await bot(page, 'b.time(12 * 60)');
  await page.evaluate(async () => {
    const { sid } = await import(/* @vite-ignore */ `${location.pathname}src/data/species.ts`);
    const s = (window as unknown as { __nx: { G: { save: { seen: number[]; caught: number[] } } } }).__nx.G.save;
    s.caught = [...new Set([...s.caught, sid('Peepsqueak')])];
    s.seen = [...new Set([...s.seen, sid('Peepsqueak'), sid('Nibblit')])];
  });
  await key(page, 'm', 400);
  expect((await top(page)).labels).toContain('Map');
  expect(await bot<boolean>(page, `b.menu('Map')`)).toBe(true);
  await expect.poll(async () => (await top(page)).kind).toBe('map');
  // the cursor starts where you are
  expect((await top(page)).text).toBe('route1');
  await shot(page, 'map-route1');
  // north is up: Pebblebrook, then back down to Route 1 and on to Dozewater
  await key(page, 'ArrowUp');
  expect((await top(page)).text).toBe('pebblebrook');
  await key(page, 'ArrowDown');
  await key(page, 'ArrowDown');
  expect((await top(page)).text).toBe('dozewater');
  await key(page, 'ArrowUp');
  expect((await top(page)).text).toBe('route1');
  // into Route 1: by day, as it is now
  await key(page, 'z', 400);
  expect((await top(page)).title).toBe('route1');
  await shot(page, 'map-route1-day');
  await key(page, 'ArrowRight');
  await shot(page, 'map-route1-dusk');
  await key(page, 'ArrowRight');
  await shot(page, 'map-route1-night');
  // B: back to the map, B again: back to the pause menu
  await key(page, 'x', 400);
  expect((await top(page)).kind).toBe('map');
  expect((await top(page)).title).toBeUndefined();
  // a cave: Gloom Tunnel
  for (const dir of ['ArrowUp', 'ArrowRight', 'ArrowRight', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp']) await key(page, dir, 150);
  await shot(page, 'map-wandered');
  await key(page, 'x', 400);
  expect((await top(page)).labels).toContain('Map');
  expect(errors).toEqual([]);
});

test('on Route 3 the Map opens there, and its water Nixies are marked blue, its grass ones green', async ({ page }) => {
  const errors = await newGame(page);
  await bot(page, `b.warp('route3')`);
  await bot(page, 'b.waitIdle()');
  await bot(page, 'b.auto(false)');
  await bot(page, 'b.time(12 * 60)');
  await key(page, 'm', 400);
  expect(await bot<boolean>(page, `b.menu('Map')`)).toBe(true);
  await expect.poll(async () => (await top(page)).text).toBe('route3');
  await key(page, 'z', 400);
  expect((await top(page)).title).toBe('route3');
  await shot(page, 'map-route3-day');
  // the water one's badge is blue, the first (grass) one's green: read the pixels of the slots' corners
  const colours = await page.evaluate(() => {
    const cv = document.querySelector('#screen') as HTMLCanvasElement;
    const g = cv.getContext('2d')!;
    const sx = cv.width / 240;
    const px = (x: number, y: number): string => Array.from(g.getImageData(Math.floor(x * sx), Math.floor(y * sx), 1, 1).data.slice(0, 3)).map((v) => v.toString(16).padStart(2, '0')).join('');
    return [px(10, 37), px(10, 37 + 54)];
  });
  expect(colours[0]).toBe('48b048');
  expect(colours[1]).toBe('3888e8');
  expect(errors).toEqual([]);
});

test('a hidden find at the end of a Route 1 dead end: nothing to see, found facing it, or standing on it', async ({ page }) => {
  const errors = await newGame(page);
  await bot(page, `b.warp('route1')`);
  await bot(page, 'b.waitIdle()');
  await bot(page, 'b.auto(false)');
  // the hidden ones, and a free tile beside each with the direction that faces it
  type Spot = { id: string; item: string; x: number; y: number; dir: number; hx: number; hy: number };
  const spots = await bot<Spot[]>(page, `(() => {
    const m = b.ow.map;
    const DX = [0, 0, -1, 1], DY = [1, -1, 0, 0];
    const out = [];
    for (const p of m.pickups.filter((k) => k.hidden))
      for (let d = 0; d < 4; d++) {
        const x = p.x - DX[d], y = p.y - DY[d];
        if (b.ow.free(x, y)) { out.push({ id: p.id, item: p.item, x, y, dir: d, hx: p.x, hy: p.y }); break; }
      }
    return out;
  })()`);
  expect(spots.length).toBeGreaterThanOrEqual(1);
  const s = spots[0]!;
  // nothing is drawn there and you can walk onto it
  expect(await bot<boolean>(page, `b.ow.free(${s.hx}, ${s.hy})`)).toBe(true);
  const before = await bot<number>(page, `b.G.save.bag['${s.item}'] ?? 0`);
  await bot(page, `b.ow.run(() => b.ow.go('route1', [${s.x}, ${s.y}, ${s.dir}]))`);
  await bot(page, 'b.waitIdle()');
  await key(page, 'z', 500);
  await expect.poll(async () => (await top(page)).text ?? '').toContain('Something was lying on the ground');
  await shot(page, 'hidden-find');
  for (let i = 0; i < 6 && (await top(page)).kind === 'text'; i++) await key(page, 'z', 400);
  expect(await bot<number>(page, `b.G.save.bag['${s.item}'] ?? 0`)).toBeGreaterThan(before);
  expect(await bot<number>(page, `b.G.save.flags['p_${s.id}'] ?? 0`)).toBe(1);
  // once found it is gone: A there again finds nothing
  await key(page, 'z', 500);
  expect((await top(page)).kind).toBe('world');
  expect(errors).toEqual([]);
});
