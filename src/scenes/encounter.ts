// Starting a battle from the overworld and dealing with how it ended: catching, experience, prize money, a wipe-out.
import { species } from '../data/species';
import { sfx } from '../engine/audio';
import { promptText } from '../engine/dom';
import { ask, say } from '../engine/ui';
import type { BattleState, BattlerInit, Result } from '../game/battle';
import { EASIER } from '../game/ai';
import { addBond, makeNixie, maxHp, nameOf, relevel, toBattler } from '../game/calc';
import { soloSession } from '../game/session';
import { count } from '../game/records';
import { legendArea, linked } from '../game/soul';
import { G, PARTY_MAX, addNixie, penFull, see, setFlag, stat } from '../game/state';
import type { Nixie } from '../game/types';
import { soul } from '../net/soul';
import { PEN_FULL_TEXT, areaOf, chanceText, isDark, isSunny, markDead, recordArea, soulAreaName, soulPeer, whyNot, wildChance, wildTable } from '../world/rules';
import { cakewalk, lowerLevel, slotMoves, trainer, type TrainerDef } from '../world/trainers';
import type { MapDef } from '../world/types';
import { battleScene } from './battle';
import { awardBattle, checkEvolutions } from './progress';
import { soulName, soulTouch } from './soul';

/** the battle screen; a Soullocke's "waiting for your partner" box holds off until it is over */
async function battle(o: Parameters<typeof battleScene>[0]): ReturnType<typeof battleScene> {
  const link = soul.link;
  if (link) link.battle = true;
  try {
    return await battleScene(o);
  } finally {
    if (link) link.battle = false;
  }
}

function myTeam(): BattlerInit[] {
  return G.save.party.map(toBattler);
}

function writeBack(team: { uid: string; hp: number; seen: boolean }[]): void {
  for (const b of team) {
    const n = G.save.party.find((p) => p.uid === b.uid);
    if (!n) continue;
    n.hp = Math.max(0, Math.min(maxHp(n), b.hp));
    if (b.hp <= 0) addBond(n, -3);
  }
}

/** the uid of each of your Nixies knocked out in a battle, once for every time it fell */
function fellIn(st: BattleState): string[] {
  return (st.kos ?? []).filter((k) => k.s === 0).map((k) => st.sides[0].team[k.idx]?.uid ?? '').filter(Boolean);
}

/** a wild Nixie. Returns how it ended. */
export async function fightWild(wild: Nixie, map: MapDef, opts: { legend?: boolean; water?: boolean } = {}): Promise<Result> {
  see(wild.sp);
  const sp = species(wild.sp);
  // Nuzlocke: only an area's first Nixie can be befriended; a kind you already have does not count
  // Soullocke: every Nixie belongs to the area it came from (one of the Four Good Boys is an area of its own), and
  // there is no chance in an area where the partner's Nixie is dead or was never theirs
  const bound = G.save.soul;
  const area = bound && opts.legend ? legendArea(wild.sp) : areaOf(map.id);
  const chance = wildChance(map.id, wild.sp, opts.legend, area);
  // no room in the party or the Play Pen: nothing can be befriended (and a Nuzlocke area's one chance is kept)
  const full = penFull();
  // Cakewalk: met a fifth lower, and sloppier (world/trainers.ts CAKE)
  if (cakewalk()) relevel(wild, lowerLevel(wild.lv));
  const session = soloSession('wild', G.rng.int(1e9), { name: G.save.name, team: myTeam() }, { name: 'Wild', team: [toBattler(wild)], handSize: opts.legend ? 4 : 2, ai: cakewalk() ? EASIER[opts.legend ? 'ace' : 'wild'] : opts.legend ? 'ace' : 'wild' });
  const end = await battle({
    session, kind: 'wild', backdrop: opts.water ? 'lake' : map.backdrop, tune: opts.legend ? 'league' : 'battle', foeTitle: '', canCatch: !full && (chance === 'free' || chance === 'first'), canRun: !opts.legend, canItems: true, dark: isDark(map),
    // a Soullocke only says so for an area's one chance: the rest would be said at nearly every wild Nixie, and
    // the Bag says why there is no befriending
    intro: chance === 'first' || (!bound && (chance === 'dupe' || chance === 'done')) ? chanceText(chance, map.id, wild.sp) : undefined,
    noCatch: full ? PEN_FULL_TEXT : chance === 'free' || chance === 'first' ? undefined : whyNot(chance, map.id),
  });
  writeBack(session.state.sides[0].team);
  stat('battles');
  if (chance === 'first' && !full) recordArea(map.id, wild.sp, end.result === 'caught' ? 'befriended' : end.result === 'win' ? 'fainted' : 'got away', end.result === 'caught' ? wild.uid : undefined);
  const died = markDead(`fell to a wild ${sp.name} in ${map.name}`, fellIn(session.state));
  // the partner hears now, not after the nickname
  soulTouch();
  // a whole party gone is the end of the run, which says it all (overworld runOver)
  if (end.result !== 'lose') await mourn(died);
  if (bound && chance === 'first' && end.result !== 'caught' && end.result !== 'lose') {
    const peer = soulPeer();
    await say(bound.theirs[area] === 'has' ? `That was your one chance in ${map.name}, so the area is lost for you both: ${peer} has to let theirs from here go. You could bring wine.` : `That was your one chance in ${map.name}, so the area is lost for you both. ${peer} gets no chance here either.`);
  }
  if (end.result === 'lose') count('wipeouts');
  if (end.result === 'caught') {
    const b = session.state.sides[1].team[0]!;
    wild.hp = Math.max(1, b.hp);
    wild.ot = G.save.name;
    wild.otId = G.save.id;
    wild.metMap = map.name;
    wild.treat = end.treat;
    const isNew = !G.save.caught.includes(wild.sp);
    stat('caught');
    await say(`${sp.name} is your friend now!${isNew ? ' Its page was added to the Nixipedia.' : ''}`);
    if (bound) {
      // Soullocke: it has its pair's name, which the first of the two players to befriend one here chooses
      wild.area = area;
      await soulName(wild);
    } else if (await ask(`Give ${sp.name} a nickname?`, {}, false)) {
      const nick = await promptText('Nickname', `What should ${sp.name} be called?`, sp.name, 12);
      if (nick && nick !== sp.name) wild.nick = nick;
    }
    const where = addNixie(wild);
    if (bound) {
      // it waits in the Play Pen until its soul partner exists; then the host's party takes it if there is a seat
      const peer = soulPeer();
      const from = soulAreaName(area);
      if (!linked(bound, area)) await say(`${nameOf(wild)} waits in the Play Pen until ${peer} has befriended a Nixie from ${from} too. Souls come in pairs.`);
      else if (G.save.party.length >= PARTY_MAX) await say(`${nameOf(wild)} is soul-bound to ${peer}'s Nixie from ${from}. The party is full, so it went to the Play Pen: swap it in together at any Care Club.`);
      else await say(`${nameOf(wild)} is soul-bound to ${peer}'s Nixie from ${from}.`);
      soulTouch();
    } else if (where === 'pen') await say(`Your party is full (${PARTY_MAX}), so ${nameOf(wild)} went to the Play Pen. Visit any Care Club to swap it in.`);
    else await say(`${nameOf(wild)} joined your party!`);
    await awardBattle(session.state, 0, false);
  } else if (end.result === 'win') {
    stat('wins');
    await awardBattle(session.state, 0, false);
  }
  if (end.result === 'win' || end.result === 'caught') await checkEvolutions({ dark: isDark(map), sunny: isSunny(map) });
  G.onChange();
  return end.result;
}

export function trainerTeam(t: TrainerDef): Nixie[] {
  return t.team.map((s, i) => {
    const n = makeNixie(s.sp, s.lv, G.rng, { iv: t.iv, ev: Math.min(126, Math.round(t.ev / 2)), temp: 20 + (i % 5), moves: slotMoves(s), glitter: 0 });
    return n;
  });
}

/** a tamer. Returns true if the player won. */
export async function fightTrainer(id: string, map: MapDef): Promise<boolean> {
  const t = trainer(id);
  const team = trainerTeam(t);
  for (const n of team) see(n.sp);
  const title = `${t.cls} ${t.name}`;
  const session = soloSession('trainer', G.rng.int(1e9), { name: G.save.name, team: myTeam() }, { name: title, team: team.map(toBattler), handSize: t.hand, ai: t.ai });
  const end = await battle({
    session, kind: 'trainer', backdrop: map.backdrop, tune: t.tune ?? 'battle', foeTitle: title, foeLook: t.look, intro: `${title} wants to battle!`, canCatch: false, canRun: false, canItems: true,
  });
  writeBack(session.state.sides[0].team);
  stat('battles');
  const died = markDead(`fell to ${title} in ${map.name}`, fellIn(session.state));
  soulTouch();
  if (end.result !== 'lose') await mourn(died);
  if (end.result === 'lose') count('wipeouts');
  if (end.result !== 'win') {
    // the Nixies knocked out before the loss still count (no coins, though, and no evolving until the next win)
    await awardBattle(session.state, 0, true);
    G.onChange();
    return false;
  }
  stat('wins');
  setFlag(`t_${id}`);
  await awardBattle(session.state, 0, true);
  await say(t.outro, { who: t.name });
  G.save.money += t.money;
  count('coinsEarned', t.money);
  sfx('coin');
  await say(`You got ${t.money} coins for winning!`);
  await checkEvolutions({ dark: isDark(map), sunny: isSunny(map) });
  G.onChange();
  return true;
}

/** pick what jumps out of the grass */
export function rollWild(map: MapDef, water: boolean): Nixie | null {
  const table = wildTable(map, water);
  if (!table?.length) return null;
  const slot = G.rng.weighted(table, (s) => s.w);
  const lv = G.rng.range(slot.lo, slot.hi);
  return makeNixie(slot.sp, lv, G.rng, { map: map.name });
}

/** Nuzlocke: the Nixies that just died, said plainly after the battle */
async function mourn(died: Nixie[]): Promise<void> {
  const tied = G.save.soul;
  for (const n of died) {
    await say(`${nameOf(n)} did not get back up. It is gone. Its moves stay in your deck until another Nixie takes its place at a Play Pen.`);
    // Soullocke: its partner goes with it (the starter's partner is always there)
    if (tied && linked(tied, n.area)) await say(`Somewhere, ${soulPeer()}'s Nixie from ${soulAreaName(n.area ?? '')} lies down too. You should probably call.`);
  }
}
