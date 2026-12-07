// What happens to your Nixies after a battle: experience, levels, new moves (five at most, so one must go),
// effort points, and evolving.
import { flatSprite, nixieSprite } from '../art/sprites';
import { MOVES, describe } from '../data/moves';
import { species } from '../data/species';
import { STYLES } from '../data/styles';
import { currentTune, music, sfx, type TuneId } from '../engine/audio';
import { Input, pop, push, tween, wait, type Layer } from '../engine/core';
import { H, W, box, ink, lit, rect, tiny, type Ctx } from '../engine/gfx';
import { ask, choose, fadeIn, fadeLevel, fadeOut, para, say } from '../engine/ui';
import type { BattleState } from '../game/battle';
import { addBond, allStats, evolve, evolvesInto, gainXp, nameOf, shareEffort, teach, xpGain, xpShares, type EvoContext } from '../game/calc';
import { CAKE, cakewalk } from '../world/trainers';
import { count } from '../game/records';
import { capSetter, levelCap, xpTimes } from '../world/rules';
import { G, flag, registerCaught, setFlag, stat } from '../game/state';
import { STAT_SHORT, STATS, type Nixie } from '../game/types';

/** offer a new move: the player picks one of the five to replace, or keeps things as they are */
export async function learnMove(n: Nixie, moveId: string, free = false): Promise<boolean> {
  const m = MOVES[moveId];
  if (!m || n.moves.includes(moveId)) return false;
  await say(`${nameOf(n)} can learn ${m.name}! But a Nixie only keeps five moves, so one would have to go.`);
  for (;;) {
    const items = [...n.moves.map((id) => ({ label: MOVES[id]!.name })), { label: `Don't learn ${m.name}`, color: '#3868b0' }];
    const i = await choose(items, {
      x: 2, y: 2, w: 118, cancel: 5, title: 'Replace which?',
      under: (c, cur) => {
        rect(c, 0, 0, W, H, '#283040');
        box(c, 122, 2, 116, 76, 'warm');
        ink(c, 'NEW', 128, 8, { color: '#c03030' });
        ink(c, m.name, 128, 20);
        para(c, describe(m), 128, 33, 104, { small: true, max: 6 });
        box(c, 2, 96, W - 4, 62, 'plain');
        const old = cur < 5 ? MOVES[n.moves[cur]!] : null;
        if (old) {
          ink(c, old.name, 10, 102, { color: '#3868b0' });
          para(c, describe(old), 10, 115, W - 22, { small: true, max: 5 });
        } else para(c, `${nameOf(n)} will keep the moves it has.${free ? '' : ' (The Move Tutor in Mulch Hollow can teach it later.)'}`, 10, 104, W - 22);
      },
    });
    if (i >= 5 || i < 0) {
      if (await ask(`Give up on learning ${m.name}?`)) {
        n.seenMoves ??= [];
        if (!n.seenMoves.includes(moveId)) n.seenMoves.push(moveId);
        await say(`${nameOf(n)} did not learn ${m.name}.`);
        return false;
      }
      continue;
    }
    const old = MOVES[n.moves[i]!]!;
    teach(n, i, moveId);
    sfx('item');
    await say(`1, 2, and... poof! ${nameOf(n)} forgot ${old.name} and learned ${m.name}!`);
    return true;
  }
}

/** the evolution show; B stops it */
export async function evolutionScene(n: Nixie, to: number): Promise<boolean> {
  const from = species(n.sp);
  const next = species(to);
  const a = nixieSprite(n.sp, { glitter: n.glitter });
  const b = nixieSprite(to, { glitter: n.glitter });
  const wa = flatSprite(a, '#ffffff', `ev${n.sp}${n.glitter ? 'g' : ''}`);
  const wb = flatSprite(b, '#ffffff', `ev${to}${n.glitter ? 'g' : ''}`);
  let phase = 0; // 0 intro, 1 flashing, 2 done, 3 cancelled
  let t = 0;
  let show = 0;
  let white = 0;
  let cancelled = false;
  const stars: [number, number, number][] = [];
  const l: Layer = {
    opaque: true,
    update(dt, top) {
      t += dt;
      if (phase === 1) {
        if (top && Input.hit('b')) cancelled = true;
        const k = Math.min(1, t / 3600);
        const period = 360 - 300 * k;
        show = Math.floor(t / period) % 2;
        if (Math.random() < 0.3) stars.push([60 + Math.random() * 120, 30 + Math.random() * 80, 0]);
      }
      for (const s of stars) s[2] += dt;
    },
    draw(c: Ctx) {
      rect(c, 0, 0, W, H, '#181828');
      for (let i = 0; i < 9; i++) rect(c, 0, 40 + i * 9 + ((t / 30 + i * 7) % 9), W, 1, i % 2 ? '#202038' : '#282848');
      for (const s of stars) if (s[2] < 500) rect(c, Math.round(s[0]), Math.round(s[1] - s[2] / 25), 1, 1, '#fff8b0');
      const img = phase === 0 ? a : phase === 2 ? b : phase === 3 ? a : show ? wb : wa;
      c.drawImage(img, 88, 28);
      if (white > 0) {
        c.globalAlpha = white;
        rect(c, 0, 0, W, H, '#ffffff');
        c.globalAlpha = 1;
      }
    },
  };
  // Afterwards the screen goes back the way it was. After a battle it is already dark, and the map fades in by
  // itself when the battle is over. From the Bag, a Care Club, the Shady Trader or a trade it was showing something,
  // and nothing else would bring it back: the screen stayed black.
  const wasDark = fadeLevel() >= 1;
  const tune = currentTune();
  const leave = async (): Promise<void> => {
    await fadeOut(200);
    pop(l);
    if (wasDark) return;
    if (tune) music(tune as TuneId);
    await fadeIn(200);
  };
  await fadeOut(200);
  push(l);
  music('none');
  await fadeIn(200);
  await say(`What? ${nameOf(n)} is changing!`, { auto: 1100 });
  phase = 1;
  t = 0;
  sfx('evolve');
  while (t < 3800 && !cancelled) await wait(50);
  if (cancelled) {
    phase = 3;
    await say(`Huh? ${nameOf(n)} stopped changing. (It will try again another time.)`);
    await leave();
    return false;
  }
  await tween(250, (k) => (white = k));
  phase = 2;
  const hadNick = !!n.nick;
  const learn = evolve(n, to);
  registerCaught(to);
  stat('evolved');
  await tween(350, (k) => (white = 1 - k));
  white = 0;
  sfx('caught');
  music('victory');
  await say(`Congratulations! Your ${hadNick ? nameOf(n) : from.name} grew into ${next.name}, the ${next.kind} Nixie!`);
  for (const m of learn) await learnMove(n, m);
  await leave();
  return true;
}

/** evolve anything in the party that is ready (called after battles, level-ups, items, trades) */
export async function checkEvolutions(ctx: EvoContext, only?: Nixie): Promise<void> {
  for (const n of only ? [only] : [...G.save.party]) {
    const to = evolvesInto(n, ctx);
    if (to) await evolutionScene(n, to);
  }
}

class GainBox implements Layer {
  constructor(public n: Nixie, public lv: number, public gains: number[], public totals: number[]) {}
  draw(c: Ctx): void {
    box(c, 132, 20, 104, 86, 'plain');
    ink(c, `Level ${this.lv}`, 140, 26, { color: '#c03030' });
    STATS.forEach((s, i) => {
      ink(c, STAT_SHORT[s], 140, 40 + i * 10);
      tiny(c, `+${this.gains[i]}`, 196, 42 + i * 10, '#38a058', 'right');
      ink(c, String(this.totals[i]), 228, 40 + i * 10, { align: 'right' });
    });
  }
}

/**
 * Give out experience and effort for every Nixie the player knocked out (or caught), won or lost: each one counts
 * for whoever was standing when it fell (`xpShares`). Handles level-ups and new moves.
 */
export async function awardBattle(state: BattleState, me: number, trainer: boolean): Promise<void> {
  const mine = state.sides[me]!;
  // effort: everyone in the party but the dead earns the full effort of every foe beaten, out or not, knocked out or
  // not, and at the level cap too (calc.ts shareEffort)
  shareEffort(G.save.party, state, me);
  // Cakewalk: every Nixie beaten is worth as much experience as one five levels higher (world/trainers.ts CAKE)
  const up = cakewalk() ? CAKE.xp : 0;
  const shares = xpShares(state, me);
  if (!shares.size) return;
  // the Level cap rule: nobody grows past the next Master Tamer's strongest Nixie (src/world/rules.ts)
  const cap = levelCap();
  const capped: string[] = [];
  for (const [i, foes] of shares) {
    const b = mine.team[i]!;
    const n = G.save.party.find((p) => p.uid === b.uid);
    // (a Nuzlocke's dead earn nothing, even from a Nixie they knocked out before they fell)
    if (!n || n.dead) continue;
    if (cap !== null && n.lv >= cap) {
      // said once for each Nixie at each cap: not again until you beat the Master Tamer and the cap goes up (2026-12-06)
      if (flag(`capTold_${n.uid}`) !== cap) {
        capped.push(nameOf(n));
        setFlag(`capTold_${n.uid}`, cap);
      }
      continue;
    }
    let total = 0;
    for (const { foe: f, out } of foes) {
      const fs = species(f.sp);
      total += xpGain(fs, f.lv + up, n.lv, trainer, out);
    }
    addBond(n, foes.some((f) => f.out) ? 3 : 1);
    // the Double XP rule (src/world/rules.ts)
    total *= xpTimes();
    const ups = gainXp(n, total, cap ?? undefined);
    count('levelUps', ups.length);
    await say(`${nameOf(n)} gained ${total} experience${ups.length ? '!' : '.'}`, { auto: ups.length ? 500 : 420 });
    for (const u of ups) {
      sfx('levelUp');
      addBond(n, 2);
      // the stat box is shown for the last level reached, with the totals as they are now
      const last = u.lv === n.lv;
      const gbox = new GainBox(n, u.lv, u.gains, allStats(n));
      if (last) push(gbox);
      await say(`${nameOf(n)} grew to level ${u.lv}!`);
      if (last) pop(gbox);
      for (const m of u.moves) await learnMove(n, m);
    }
  }
  if (capped.length) {
    const who = capped.length === 1 ? `${capped[0]} is` : `${capped.slice(0, -1).join(', ')} and ${capped[capped.length - 1]} are`;
    await say(`${who} at the level cap (${cap}): no more growing until you beat ${capSetter()}.`, { auto: 900 });
  }
}

/** a few words of thanks from the style, shown when a full team resonates (used on the tamer card) */
export function resonanceText(party: Nixie[]): string[] {
  const count: Record<string, number> = {};
  for (const n of party) count[species(n.sp).style] = (count[species(n.sp).style] ?? 0) + 1;
  const out: string[] = [];
  for (const [k, v] of Object.entries(count)) {
    const st = STYLES[k as keyof typeof STYLES];
    if (v >= 4) out.push(`${st.name} x4: ${st.two} ${st.four}`);
    else if (v >= 2) out.push(`${st.name} x${v}: ${st.two}`);
  }
  return out;
}

export { lit };
