// A speed probe, not a pass/fail test:  $env:PERF = '1'; npx playwright test perf.spec
// Prints how long the page takes to show the title, what one frame costs (logic + drawing) on the title screen, in a
// town and in a battle, and how long one battle turn takes at the default battle speed.
import { expect, test } from '@playwright/test';

test('speed probe', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const t0 = Date.now();
  await page.goto('./');
  await page.waitForSelector('#screen');
  const toCanvas = Date.now() - t0;
  await page.waitForTimeout(1500);

  const frame = (label: string): Promise<string> => page.evaluate(async (label) => {
    const core = await import(/* @vite-ignore */ `${location.pathname}src/engine/core.ts`);
    const t1 = performance.now();
    core.stepFrames(900);
    const logic = (performance.now() - t1) / 900;
    const t2 = performance.now();
    for (let i = 0; i < 400; i++) core.stepFrames(1);
    const both = (performance.now() - t2) / 400;
    return `${label}: logic ${logic.toFixed(3)} ms, logic + draw ${both.toFixed(3)} ms per frame (budget 16.7)`;
  }, label);

  const out: string[] = [`page to canvas: ${toCanvas} ms`];

  // New game: the title menu may not be listening yet on a cold dev server, so ask until the name box shows
  for (let i = 0; i < 60 && !(await page.locator('.nx-panel input').count()); i++) {
    await page.keyboard.press('z');
    await page.waitForTimeout(400);
  }
  await page.locator('.nx-panel input').fill('Probe');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  for (let i = 0; i < 40 && !(await page.evaluate(() => !!(window as unknown as { __nx?: unknown }).__nx)); i++) {
    await page.keyboard.press('z');
    await page.waitForTimeout(250);
  }
  await page.waitForFunction(() => !!(window as unknown as { __nx?: unknown }).__nx, undefined, { timeout: 20_000 });
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const mapLoad = await page.evaluate(async () => {
    const nx = (window as any).__nx;
    nx.auto(true);
    await nx.waitIdle(30_000);
    nx.auto(false);
    for (const who of ['Squirmish', 'Rattlynx', 'Axolumen', 'Barricadillo']) nx.give(who, 20);
    const t = performance.now();
    await nx.warp('saltlick');
    await nx.waitIdle(20_000);
    return Math.round(performance.now() - t);
  });
  out.push(`walking into a city for the first time (fade, build map, tiles): ${mapLoad} ms`);
  out.push(await frame('city'));

  const turns = await page.evaluate(async () => {
    const nx = (window as any).__nx;
    const core = await import(/* @vite-ignore */ `${location.pathname}src/engine/core.ts`);
    const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
    const top = (): any => core.layers[core.layers.length - 1];
    const until = async (fn: () => boolean, ms: number): Promise<boolean> => {
      const t = performance.now();
      while (performance.now() - t < ms) {
        if (fn()) return true;
        await sleep(10);
      }
      return false;
    };
    const t = performance.now();
    void nx.trainer('tamer2');
    // through the intro text to the first hand
    for (let i = 0; i < 200 && top()?.mode !== 'pick'; i++) {
      if (top()?.lines) await nx.tap('a');
      await sleep(40);
    }
    const intro = Math.round(performance.now() - t);
    const each: number[] = [];
    for (let k = 0; k < 5; k++) {
      if (!(await until(() => top()?.mode === 'pick', 30_000))) break;
      const t1 = performance.now();
      await nx.tap('a');
      await until(() => top()?.mode !== 'pick', 2000);
      if (!(await until(() => top()?.mode === 'pick' || !top()?.mode, 40_000))) break;
      each.push(Math.round(performance.now() - t1));
      if (!top()?.mode) break;
    }
    return { intro, each };
  });
  out.push(`tamer battle: ${turns.intro} ms from challenge to the first hand; turns took ${turns.each.join(', ')} ms`);
  out.push(await frame('battle'));
  // the title screen last: stepping it by hand would upset the new-game flow above
  await page.goto('./');
  await page.waitForSelector('#screen');
  await page.waitForTimeout(1500);
  out.push(await frame('title'));
  console.log(`\n${out.join('\n')}\n`);
  expect(errors).toEqual([]);
});
