// The wiki (wiki/index.html, src/wiki/main.ts): sorting the Nixie list, a Nixie's page, a place's page, a move's
// page, the back button, and a phone-sized screen. It never touches a save: the game's storage stays empty.
import { expect, test, type Page } from '@playwright/test';

/** the numbers in one column of the Nixie list, top to bottom */
async function column(page: Page, key: string): Promise<number[]> {
  const idx = await page.locator(`table[data-table="dex"] th`).evaluateAll((ths, k) => ths.findIndex((th) => (th as HTMLElement).dataset.key === k), key);
  return page.locator('table[data-table="dex"] tbody tr:not(.secrow)').evaluateAll((trs, i) => trs.map((tr) => Number((tr.children[i] as HTMLElement).textContent!.replace(/\D/g, ''))), idx);
}

test('the Nixie list sorts by a stat: up, down, then back to Nixipedia order', async ({ page }) => {
  await page.goto('wiki/');
  const rows = page.locator('table[data-table="dex"] tbody tr:not(.secrow)');
  await expect(rows).toHaveCount(253);
  const dexOrder = await column(page, 'no');
  expect(dexOrder).toEqual(Array.from({ length: 253 }, (_, i) => i + 1));

  const atk = page.locator('th[data-key="atk"]');
  await atk.click();
  await expect(atk).toHaveClass(/asc/);
  const up = await column(page, 'atk');
  expect(up).toEqual([...up].sort((a, b) => a - b));
  // sorted, the playstyle strips are gone
  await expect(page.locator('tr.secrow')).toHaveCount(0);

  await atk.click();
  await expect(atk).toHaveClass(/desc/);
  const down = await column(page, 'atk');
  expect(down).toEqual([...up].sort((a, b) => b - a));

  await atk.click();
  await expect(atk).not.toHaveClass(/asc|desc/);
  expect(await column(page, 'no')).toEqual(dexOrder);
  await expect(page.locator('tr.secrow').first()).toBeVisible();

  // the name filter
  await page.getByLabel('Find a Nixie').fill('ocel');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Ocelattle');
});

test('a Nixie\'s page: sprites, family, where, stats and moves, and the back button', async ({ page }) => {
  await page.goto('wiki/');
  await page.locator('table[data-table="dex"] a', { hasText: /^Axolittle$/ }).click();
  await expect(page).toHaveURL(/#\/nixie\/axolittle$/);
  await expect(page).toHaveTitle(/Axolittle/);
  // its sprite and its glittering one, drawn by the game's art code
  const frames = page.locator('.frame canvas.spr');
  await expect(frames).toHaveCount(2);
  await expect(frames.first()).toHaveAttribute('data-drawn', '1');
  await expect(frames.nth(1)).toHaveAttribute('data-drawn', '1');
  const differ = await frames.evaluateAll((cs) => (cs[0] as HTMLCanvasElement).toDataURL() !== (cs[1] as HTMLCanvasElement).toDataURL());
  expect(differ).toBe(true);
  await expect(page.locator('dl.facts')).toContainText('Level 16');
  await expect(page.locator('dl.facts')).toContainText('50% female');
  await expect(page.locator('table[data-table="where"]')).toContainText('Dozewater');
  await expect(page.locator('.stats .val')).toHaveCount(6);
  await expect(page.locator('table[data-table^="learn"] tbody tr').first()).toContainText('Start');

  // turned round
  await page.getByRole('button', { name: 'Turn it round' }).click();
  await expect(page.locator('.frame .cap').first()).toHaveText(/from behind/);

  // the next form, then back
  await page.locator('.chain a', { hasText: 'Axolumen' }).click();
  await expect(page).toHaveURL(/#\/nixie\/axolumen$/);
  await expect(page.locator('.evo.me')).toContainText('Axolumen');
  await page.goBack();
  await expect(page).toHaveURL(/#\/nixie\/axolittle$/);
  await page.goBack();
  await expect(page.locator('table[data-table="dex"]')).toBeVisible();

  // nothing was saved
  expect(await page.evaluate(() => Object.keys(localStorage).length)).toBe(0);
});

test('a place\'s page lists its wild Nixies for each light, and a Nixie leads back to it', async ({ page }) => {
  await page.goto('wiki/#/place/route1');
  await expect(page).toHaveTitle(/Route 1/);
  const tables = page.locator('table[data-table="wild"]');
  await expect(tables).toHaveCount(3);
  await expect(page.locator('h3', { hasText: 'Night' })).toBeVisible();
  await expect(page.getByText('SUPER RARE')).toBeVisible();
  // the shares of each light add up to 100%
  for (let i = 0; i < 3; i++) {
    const shares = await tables.nth(i).locator('tbody tr:not(.water) td:nth-child(2)').allTextContents();
    const sum = shares.reduce((a, t) => a + parseFloat(t), 0);
    expect(Math.abs(sum - 100)).toBeLessThan(3);
  }
  await tables.first().locator('tbody a').nth(1).click();
  await expect(page).toHaveURL(/#\/nixie\//);
  await expect(page.locator('table[data-table="where"] a', { hasText: 'Route 1' })).toBeVisible();
  await page.locator('table[data-table="where"] a', { hasText: 'Route 1' }).click();
  await expect(page).toHaveURL(/#\/place\/route1$/);
});

test('a move\'s page: its rules text and every Nixie that learns it; the moves table filters and sorts', async ({ page }) => {
  await page.goto('wiki/#/nixie/axolittle');
  await page.locator('table[data-table^="learn"] a', { hasText: 'Grand Theory' }).click();
  await expect(page).toHaveURL(/#\/move\/\w+$/);
  await expect(page.locator('blockquote')).toContainText('Spends all Mana');
  const learners = page.locator('table[data-table^="learners"] tbody tr');
  await expect(learners.first()).toBeVisible();
  await expect(page.locator('table[data-table^="learners"]')).toContainText('Axolittle');

  await page.goto('wiki/#/moves');
  const rows = page.locator('table[data-table="moves"] tbody tr');
  const all = await rows.count();
  await page.locator('.seg button', { hasText: 'UTL' }).click();
  const utl = await rows.count();
  expect(utl).toBeGreaterThan(0);
  expect(utl).toBeLessThan(all);
  await expect(rows.first().locator('.chip.k-UTL')).toBeVisible();
  await page.locator('.seg button', { hasText: 'PHY' }).click();
  await page.locator('th[data-key="total"]').click();
  await page.locator('th[data-key="total"]').click();
  const totals = await rows.evaluateAll((trs) => trs.map((tr) => Number(tr.querySelector('td:nth-child(6)')!.textContent) || 0));
  expect(totals).toEqual([...totals].sort((a, b) => b - a));
});

test('tamers, playstyles, items and egg groups open, and search finds anything', async ({ page }) => {
  await page.goto('wiki/#/tamer/tamer1');
  await expect(page.locator('table[data-table="team"] tbody tr')).toHaveCount(4);
  const lv = page.locator('table[data-table="team"] tbody tr td:nth-child(3)');
  await expect(lv.last()).toHaveText('10');
  await page.locator('.seg button', { hasText: 'Hardcore' }).click();
  await expect(lv.last()).toHaveText('11');
  for (const [hash, text] of [['styles', 'Flurry'], ['items', 'Juice Box'], ['groups', 'Fuzzballs'], ['tamers', 'Brenda'], ['places', 'Route 1']]) {
    await page.goto(`wiki/#/${hash}`);
    await expect(page.locator('main')).toContainText(text);
  }
  await page.getByLabel('Search the wiki').fill('ocela');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/nixie\/ocelattle$/);
  await page.goto('wiki/#/nixie/nobody');
  await expect(page.locator('main')).toContainText('Nothing here');
});

test('on a phone the pages fit the screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const hash of ['', '#/nixie/ocelattle', '#/place/route3', '#/moves', '#/tamer/champion']) {
    await page.goto(`wiki/${hash}`);
    await expect(page.locator('main h1')).toBeVisible();
    // only the tables scroll sideways, never the page
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide, hash).toBeLessThanOrEqual(390);
  }
});

test('every page of the wiki opens, with no errors and nothing left blank', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('wiki/');
  // every link the wiki's own pages lead to, found by following them from the section pages
  const hrefs: string[] = await page.evaluate(async () => {
    const seen = new Set<string>();
    for (const h of ['#/', '#/moves', '#/places', '#/tamers', '#/styles', '#/items', '#/groups']) {
      location.hash = h;
      await new Promise((r) => setTimeout(r, 30));
      for (const a of document.querySelectorAll<HTMLAnchorElement>('main a[href^="#/"]')) seen.add(a.getAttribute('href')!);
    }
    return [...seen];
  });
  expect(hrefs.length).toBeGreaterThan(700);
  const bad = await page.evaluate(async (list) => {
    const out: string[] = [];
    for (const h of list) {
      location.hash = h;
      const main = document.getElementById('page')!;
      for (let i = 0; i < 100 && !(main.dataset.page === h && main.dataset.ready); i++) await new Promise((r) => setTimeout(r, 5));
      const text = main.innerText;
      if (main.dataset.page !== h) out.push(`${h}: did not open`);
      else if (/Nothing here/.test(text)) out.push(`${h}: not found`);
      else if (/\bundefined\b|\bNaN\b|\[object /.test(text)) out.push(`${h}: ${text.match(/.{0,40}(undefined|NaN|\[object ).{0,20}/)?.[0]}`);
    }
    return out;
  }, hrefs);
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});
