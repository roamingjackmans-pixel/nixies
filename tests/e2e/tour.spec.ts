// The world tour: the bot visits every map, talks to everyone (which means fighting every tamer), walks through
// every door and stairway and off every edge. It fails on a script error or on anything the bot cannot get out of.
// Slow, so it only runs when asked:  $env:TOUR = '1'; npx playwright test tour
// PARTS=6 PART=1..6 runs one sixth of the maps, so several can run side by side.
import { expect, test } from '@playwright/test';

interface Report {
  done: boolean;
  at: string;
  stuck: string[];
  notes: string[];
  battles: number;
}

test('world tour', async ({ page }) => {
  test.setTimeout(150 * 60_000); // the labyrinth roads made the whole tour about 1.4 hours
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
  await page.locator('.nx-panel input').fill('Tour');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  for (let i = 0; i < 40 && !(await page.evaluate(() => !!(window as unknown as { __nx?: unknown }).__nx)); i++) {
    await page.keyboard.press('z');
    await page.waitForTimeout(250);
  }
  await page.waitForFunction(() => !!(window as unknown as { __nx?: unknown }).__nx, undefined, { timeout: 20_000 });
  const part = Number(process.env.PART ?? 0);
  const parts = Number(process.env.PARTS ?? 4);
  await page.evaluate(([part, parts, clear]) => {
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const nx = (window as any).__nx;
    const rep: Report = { done: false, at: '', stuck: [], notes: [], battles: 0 };
    (window as any).__tour = rep;
    const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
    const settle = async (label: string): Promise<boolean> => {
      rep.at = label;
      if (await nx.waitIdle(60_000)) return true;
      // a shop or a menu that the A button never leaves: back out of it
      nx.auto(false);
      for (let i = 0; i < 60 && !nx.idle(); i++) {
        await nx.tap(i % 5 === 4 ? 'a' : 'b');
        await sleep(80);
      }
      nx.auto(true, true);
      if (await nx.waitIdle(30_000)) return true;
      rep.stuck.push(`${label}: ${JSON.stringify(nx.top())}`);
      return false;
    };
    const back = async (id: string): Promise<boolean> => {
      if (nx.ow.map.id === id && nx.idle()) return true;
      await nx.warp(id);
      const ok = await settle(`back to ${id}`);
      if (clear) nx.clear();
      return ok;
    };
    void (async () => {
      for (const who of ['Squirrage', 'Armadillord', 'Axolunar', 'Jaguarattle']) nx.give(who, 95);
      for (const it of ['katana', 'fireworks', 'flamingo', 'headlamp', 'scooter', 'leaguepass']) nx.item(it);
      // the second pass also opens the story gates: a starter, the Synergy tower cleared, all eight stamps
      if (clear) {
        nx.flag('starter', 1);
        nx.flag('t_syn_ceo');
        for (let k = 1; k <= 8; k++) nx.flag(`stamp${k}`);
      }
      nx.turbo(10);
      nx.auto(true, true);
      await settle('start');
      let ids: string[] = nx.allMapIds();
      if (part) ids = ids.filter((_id: string, i: number) => i % parts! === part - 1);
      for (const id of ids) {
        await nx.warp(id);
        if (!(await settle(`warp ${id}`))) break;
        const m = nx.ow.map;
        if (m.id !== id) rep.notes.push(`warp ${id} landed in ${m.id}`);
        // the first pass leaves bamboo and boulders standing (what a new player meets); CLEAR=1 removes them
        if (clear) nx.clear();
        let ok = true;
        for (const n of [...m.npcs] as { id: string; trainer?: string; script?: string }[]) {
          // the Friend Desk opens the sign-in panel; friends.spec.ts covers it
          if (n.script === 'link') continue;
          // the Nanny's desk would have the bot hand its own team over; daycare.spec.ts covers it
          if (n.script === 'daycare') continue;
          if (!(await back(id))) { ok = false; break; }
          nx.heal();
          if (!nx.ow.npcs.some((x: any) => x.def.id === n.id)) continue;
          // a shop or a desk keeps the conversation open for as long as you keep buying: give it a while, then back out
          const talked = await Promise.race([nx.talkTo(n.id), sleep(n.trainer ? 120_000 : 6_000).then(() => 'slow')]);
          if (talked === 'slow') {
            nx.auto(false);
            for (let i = 0; i < 80 && !nx.idle(); i++) {
              await nx.tap(i % 5 === 4 ? 'a' : 'b');
              await sleep(80);
            }
            nx.auto(true, true);
          }
          if (!talked) {
            rep.notes.push(`cannot reach ${id}/${n.id}`);
            if (!nx.idle() && !(await settle(`reach ${id}/${n.id}`))) { ok = false; break; }
            continue;
          }
          if (n.trainer) rep.battles++;
          if (!(await settle(`talk ${id}/${n.id}`))) { ok = false; break; }
        }
        if (!ok) break;
        for (const d of ['n', 's', 'e', 'w'] as const) {
          if (!m.edges[d]) continue;
          if (!(await back(id))) { ok = false; break; }
          nx.heal();
          const went = await nx.exit(d);
          if (!(await settle(`exit ${id} ${d}`))) { ok = false; break; }
          if (!went || nx.ow.map.id === id) rep.notes.push(`edge ${id} ${d} -> ${m.edges[d]} not passable right now`);
          else if (nx.ow.map.id !== m.edges[d]) rep.notes.push(`edge ${id} ${d} led to ${nx.ow.map.id}, not ${m.edges[d]}`);
        }
        if (!ok) break;
        for (const b of m.buildings as { to?: string }[]) {
          if (!b.to) continue;
          if (!(await back(id))) { ok = false; break; }
          await nx.enter(b.to);
          if (!(await settle(`enter ${id} -> ${b.to}`))) { ok = false; break; }
          if (nx.ow.map.id !== b.to) rep.notes.push(`door ${id} -> ${b.to} did not open (in ${nx.ow.map.id})`);
        }
        if (!ok) break;
        for (const w of m.warps as { x: number; y: number; to: string }[]) {
          if (!(await back(id))) { ok = false; break; }
          const got = await nx.walkTo(w.x, w.y);
          if (!(await settle(`warp ${id} (${w.x},${w.y}) -> ${w.to}`))) { ok = false; break; }
          if (!got) rep.notes.push(`warp ${id} (${w.x},${w.y}) -> ${w.to} cannot be reached`);
          else if (nx.ow.map.id !== w.to) rep.notes.push(`warp ${id} (${w.x},${w.y}) -> ${w.to} left us in ${nx.ow.map.id}`);
        }
        if (!ok) break;
      }
      rep.done = true;
    })();
  }, [part, parts, process.env.CLEAR ? 1 : 0]);
  let last = '';
  await expect.poll(async () => {
    const r = await page.evaluate(() => (window as unknown as { __tour: Report }).__tour);
    if (r.at !== last) {
      last = r.at;
      console.log(r.at);
    }
    return r.done || errors.length > 0;
  }, { timeout: 145 * 60_000, intervals: [2000] }).toBe(true);
  const r = await page.evaluate(() => (window as unknown as { __tour: Report }).__tour);
  console.log(`tamer battles: ${r.battles}\nnotes:\n${r.notes.join('\n')}`);
  expect(errors).toEqual([]);
  expect(r.stuck).toEqual([]);
});
