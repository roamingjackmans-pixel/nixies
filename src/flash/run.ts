// A FlashGames run (?flash=...): no title, no save, no account. A seeded team of four fights tamer after tamer until
// the clock runs out or the team is wiped. Everything random comes from the day's seed, so everyone gets the same run.
import { SPECIES, movesAt, species } from '../data/species';
import { STYLE_IDS } from '../data/styles';
import { music, sfx } from '../engine/audio';
import { overlays, pop, push, wait, type Layer } from '../engine/core';
import { TINY, measure } from '../engine/font';
import { H, W, box, ink, lit, rect, tiny } from '../engine/gfx';
import { para } from '../engine/ui';
import { nixieIcon } from '../art/sprites';
import type { AiLevel, BattlerInit } from '../game/battle';
import { makeNixie, maxHp, toBattler } from '../game/calc';
import { Rng } from '../game/rng';
import { soloSession } from '../game/session';
import { G, newSave } from '../game/state';
import type { Counter, Nixie, StyleId } from '../game/types';
import { battleScene } from '../scenes/battle';
import { bossTeams, formAt, pickTeam } from '../world/trainers';
import { FLASH_MODS } from './mods';

const FR = (): FlashRunApi => window.FlashRun;

function seeded(salt: string): Rng {
  const f = FR().rng(salt);
  const r = new Rng(1);
  r.next = () => f();
  return r;
}

function finals(style?: StyleId): number[] {
  return SPECIES.filter((s) => !s.legendary && s.stage === s.stages && (!style || s.style === style)).map((s) => s.id);
}

function buildTeam(rng: Rng, lv: number): Nixie[] {
  const has = (id: string): boolean => FR().has(id);
  let ids: number[];
  if (has('goodboys')) ids = SPECIES.filter((s) => s.legendary).map((s) => s.id);
  else {
    const style = has('mono') ? rng.pick(STYLE_IDS) : undefined;
    const pool = rng.shuffle(finals(style));
    ids = pool.slice(0, 4);
    if (has('babies')) ids = ids.map((id) => id - (species(id).stage - 1));
  }
  const level = lv + (has('babies') ? 8 : 0) + (has('goodboys') ? -6 : 0);
  return ids.map((id) => makeNixie(id, level, rng, { iv: 20, glitter: 0, ot: 'Flash' }));
}

const BACKS = ['meadow', 'forest', 'beach', 'desert', 'swamp', 'city', 'volcano', 'snow', 'cave', 'league'];
const NAMES = ['Jogger Brad', 'Gym Bro Chad', 'Wine Mom Deb', 'Barista Sage', 'Retiree Herb', 'Hiker Dad Doug', 'Goth Raven', 'Influencer Coco', 'Angler Earl', 'Intern Todd', 'Manager Gary', 'Biker Tiny', 'Miner Dusty', 'Punk Spike', 'Line Cook Sal', 'Crystal Lady Opal'];

export async function runFlash(): Promise<void> {
  const fr = FR();
  G.flash = true;
  G.save = newSave('You');
  G.save.opts.battle = 2;
  const has = (id: string): boolean => fr.has(id);
  const teamRng = seeded('team');
  const foeRng = seeded('foes');
  const baseLv = 32;
  G.save.party = buildTeam(teamRng, baseLv);
  let score = 0;
  let won = 0;
  let kos = 0;
  let over = false;
  const detail = (): string => `${won} tamer${won === 1 ? '' : 's'} beaten, ${kos} knock-out${kos === 1 ? '' : 's'}`;
  const mods = FLASH_MODS.filter((m) => has(m.id));

  // the day's modifiers stay in the top right corner, one to a line, clear of the hand of cards
  const badge: Layer = {
    draw(c) {
      mods.forEach((m, k) => {
        const str = m.name.toUpperCase();
        const w = measure(str, TINY) + 4;
        rect(c, W - w, k * 7, w, 7, 'rgba(16,20,32,0.7)');
        tiny(c, str, W - 2, 1 + k * 7, '#f8d040', 'right');
      });
    },
  };

  // a card between battles: your team, the modifiers, the score
  let card = { title: 'GET READY', sub: '' };
  const lobby: Layer = {
    opaque: true,
    draw(c) {
      rect(c, 0, 0, W, H, '#283848');
      for (let y = 0; y < H; y += 8) rect(c, 0, y, W, 1, '#2c4058');
      lit(c, card.title, W / 2, 8, { align: 'center', color: '#f8d040' });
      if (card.sub) lit(c, card.sub, W / 2, 22, { align: 'center' });
      box(c, 8, 36, W - 16, 44, 'warm');
      G.save.party.forEach((n, i) => {
        c.drawImage(nixieIcon(n.sp), 14 + i * 55, 38);
        tiny(c, species(n.sp).name.toUpperCase().slice(0, 12), 30 + i * 55, 72, '#404858', 'center');
      });
      box(c, 8, 82, W - 16, 66, 'plain');
      let y = 88;
      if (!mods.length) ink(c, 'No modifiers today. Just you and the deck.', 16, y);
      for (const m of mods.slice(0, 3)) {
        ink(c, m.name, 16, y, { color: '#c03030' });
        y = para(c, m.text, 16, y + 11, W - 36, { small: true, max: 2 }) + 3;
      }
    },
  };

  const freeze = (): void => {
    if (over) return;
    over = true;
    const end: Layer = {
      opaque: true,
      update() {
        /* input is ignored once the run is over */
      },
      draw(c) {
        rect(c, 0, 0, W, H, '#181828');
        lit(c, 'TIME!', W / 2, 40, { align: 'center', color: '#f8d040' });
        lit(c, `Score: ${score.toLocaleString('en-US')}`, W / 2, 66, { align: 'center' });
        lit(c, detail(), W / 2, 84, { align: 'center' });
      },
    };
    push(end);
    overlays.push(end);
    music('none');
  };
  fr.onEnd(freeze);

  push(lobby);
  overlays.push(badge);
  music('title');
  await fr.ready();
  await wait(1400);

  for (let n = 1; !over && !fr.isOver(); n++) {
    if (has('shuffle') && n > 1) G.save.party = buildTeam(teamRng, baseLv);
    const lv = baseLv - 6 + n * 2;
    const ai: AiLevel = n <= 2 ? 'basic' : n <= 5 ? 'smart' : 'ace';
    let foeTeam: Nixie[];
    let title: string;
    if (has('bossrush')) {
      const bosses = bossTeams();
      const b = bosses[(n - 1) % bosses.length]!;
      title = `${b.cls} ${b.name}`;
      foeTeam = b.team.map((s) => {
        const base = SPECIES[s.sp - species(s.sp).stage]!;
        const form = formAt(base, lv + 2);
        return makeNixie(form.id, lv + 2, foeRng, { iv: 24, glitter: 0, moves: movesAt(form, lv + 2) });
      });
    } else {
      title = NAMES[(n * 5 + (fr.seed % 16)) % NAMES.length]!;
      const size = has('swarm') ? 4 : Math.min(4, 2 + Math.floor(n / 2));
      foeTeam = pickTeam(foeRng, foeRng.pick(STYLE_IDS), lv - 1, lv + 1, size, 0.25).map((s) => makeNixie(s.sp, s.lv, foeRng, { iv: 15 + Math.min(16, n * 2), glitter: 0 }));
    }
    const mine: BattlerInit[] = G.save.party.map((p) => ({ ...toBattler(p), hp: maxHp(p) }));
    const theirs: BattlerInit[] = foeTeam.map(toBattler);
    if (has('swarm')) for (const b of theirs) b.hp = Math.max(1, Math.round(b.maxHp * 0.6));
    if (has('paper')) for (const b of [...mine, ...theirs]) {
      b.def = 1;
      b.spd = 1;
    }
    const enterAll: Partial<Record<Counter, number>> = {};
    if (has('poison')) enterAll.poison = 5;
    if (has('thorns')) enterAll.thorns = Math.round(lv * 0.9);
    if (has('lucky')) enterAll.focus = 3;
    const enterMine: Partial<Record<Counter, number>> = { ...enterAll };
    if (has('hype')) enterMine.mom = 10;
    if (has('brain')) enterMine.mana = 6;
    card = { title: `TAMER ${n}`, sub: `${title}  (level ${lv})` };
    await wait(n === 1 ? 300 : 900);
    if (over) break;
    // FlashGames runs still show the other tamer's next move, unless it is a No Peeking day
    const session = soloSession('trainer', (fr.seed ^ (n * 7919)) | 0, { name: 'You', team: mine, handSize: has('bighand') ? 6 : has('tinyhand') ? 2 : 4, enter: enterMine }, { name: title, team: theirs, handSize: 4, ai, enter: enterAll }, !has('blind'));
    const end = await battleScene({
      session, kind: 'trainer', backdrop: BACKS[(n - 1) % BACKS.length]!, tune: n % 3 === 0 ? 'tamer' : 'battle', foeTitle: title, foeLook: 'kid', intro: `${title} wants to battle!`, canCatch: false, canRun: false, canItems: false,
      onEvent: (e) => {
        if (over) return;
        if (e.e === 'faint' && e.s === 1) {
          kos++;
          score += 100;
          fr.score(score, detail());
        }
      },
    });
    if (over) break;
    if (end.result !== 'win') {
      card = { title: 'WIPED OUT', sub: `Score: ${score.toLocaleString('en-US')}` };
      over = true;
      fr.over(score, detail(), 'dead');
      music('none');
      break;
    }
    won++;
    const left = session.state.sides[0].team.reduce((a, b) => a + Math.max(0, b.hp), 0);
    score += 300 + 25 * (won - 1) + left * 2;
    fr.score(score, detail());
    sfx('levelUp');
    music('title');
    card = { title: `TAMER ${n} BEATEN`, sub: `Score: ${score.toLocaleString('en-US')}` };
  }
  void pop;
}
