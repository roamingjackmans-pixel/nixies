// Starting a battle from the overworld and dealing with how it ended: catching, experience, prize money, a wipe-out.
import { species } from '../data/species';
import { sfx } from '../engine/audio';
import { promptText } from '../engine/dom';
import { ask, say } from '../engine/ui';
import type { BattlerInit, Result } from '../game/battle';
import { addBond, makeNixie, maxHp, nameOf, toBattler } from '../game/calc';
import { soloSession } from '../game/session';
import { count } from '../game/records';
import { G, PARTY_MAX, addNixie, see, setFlag, stat } from '../game/state';
import type { Nixie } from '../game/types';
import { chanceText, markDead, recordArea, wildChance } from '../world/rules';
import { slotMoves, trainer, type TrainerDef } from '../world/trainers';
import type { MapDef } from '../world/types';
import { battleScene } from './battle';
import { awardBattle, checkEvolutions } from './progress';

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

function isDark(map: MapDef): boolean {
  const hr = new Date().getHours();
  return !!map.dark || map.biome === 'cave' || map.biome === 'icecave' || hr >= 19 || hr < 6;
}

/** a wild Nixie. Returns how it ended. */
export async function fightWild(wild: Nixie, map: MapDef, opts: { legend?: boolean; water?: boolean } = {}): Promise<Result> {
  see(wild.sp);
  const sp = species(wild.sp);
  // Nuzlocke: only an area's first Nixie can be befriended; a kind you already have does not count
  const chance = wildChance(map.id, wild.sp, opts.legend);
  const session = soloSession('wild', G.rng.int(1e9), { name: G.save.name, team: myTeam() }, { name: 'Wild', team: [toBattler(wild)], handSize: opts.legend ? 4 : 2, ai: opts.legend ? 'ace' : 'wild' });
  const end = await battleScene({
    session, kind: 'wild', backdrop: opts.water ? 'lake' : map.backdrop, tune: opts.legend ? 'league' : 'battle', foeTitle: '', canCatch: chance === 'free' || chance === 'first', canRun: !opts.legend, canItems: true, dark: isDark(map),
    intro: chance === 'free' ? undefined : chanceText(chance, map.id, wild.sp),
  });
  writeBack(session.state.sides[0].team);
  stat('battles');
  if (chance === 'first') recordArea(map.id, wild.sp, end.result === 'caught' ? 'befriended' : end.result === 'win' ? 'fainted' : 'got away', end.result === 'caught' ? wild.uid : undefined);
  const died = markDead(`fell to a wild ${sp.name} in ${map.name}`);
  // a whole party gone is the end of the run, which says it all (overworld runOver)
  if (end.result !== 'lose') await mourn(died);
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
    if (await ask(`Give ${sp.name} a nickname?`, {}, false)) {
      const nick = await promptText('Nickname', `What should ${sp.name} be called?`, sp.name, 12);
      if (nick && nick !== sp.name) wild.nick = nick;
    }
    const where = addNixie(wild);
    if (where === 'pen') await say(`Your party is full (${PARTY_MAX}), so ${nameOf(wild)} went to the Play Pen. Visit any Care Club to swap it in.`);
    else await say(`${nameOf(wild)} joined your party!`);
    await awardBattle(session.state, 0, false);
  } else if (end.result === 'win') {
    stat('wins');
    await awardBattle(session.state, 0, false);
  }
  if (end.result === 'win' || end.result === 'caught') await checkEvolutions({ dark: isDark(map) });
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
  const end = await battleScene({
    session, kind: 'trainer', backdrop: map.backdrop, tune: t.tune ?? 'battle', foeTitle: title, foeLook: t.look, intro: `${title} wants to battle!`, canCatch: false, canRun: false, canItems: true,
  });
  writeBack(session.state.sides[0].team);
  stat('battles');
  const died = markDead(`fell to ${title} in ${map.name}`);
  if (end.result !== 'lose') await mourn(died);
  if (end.result === 'lose') count('wipeouts');
  if (end.result !== 'win') {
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
  await checkEvolutions({ dark: isDark(map) });
  G.onChange();
  return true;
}

/** pick what jumps out of the grass */
export function rollWild(map: MapDef, water: boolean): Nixie | null {
  const table = water ? map.waterWild : map.wild;
  if (!table?.length) return null;
  const slot = G.rng.weighted(table, (s) => s.w);
  const lv = G.rng.range(slot.lo, slot.hi);
  return makeNixie(slot.sp, lv, G.rng, { map: map.name });
}

/** Nuzlocke: the Nixies that just died, said plainly after the battle */
async function mourn(died: Nixie[]): Promise<void> {
  for (const n of died) await say(`${nameOf(n)} did not get back up. It is gone. Its moves stay in your deck until another Nixie takes its place at a Play Pen.`);
}
