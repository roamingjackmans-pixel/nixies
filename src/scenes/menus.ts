// The pause menu and its screens: your Nixies, a Nixie's summary, the bag, the Nixipedia, your tamer card, options.
import { nixieIcon, nixieSprite } from '../art/sprites';
import { ITEMS, ITEM_LIST, QUICK_USE, TEMPERAMENTS, itemLabel, tapeFits } from '../data/items';
import { MOVES, describe } from '../data/moves';
import { GROUPS } from '../data/breeding';
import { DEX_ORDER, DEX_SECTIONS, SPECIES, dexNoText, dexSection, species } from '../data/species';
import { GLOSSARY } from '../data/glossary';
import { STYLES, STYLE_IDS } from '../data/styles';
import { sfx } from '../engine/audio';
import { FULLSCREEN_TEXT, fullscreenSupported, isFullscreen, toggleFullscreen } from '../engine/fullscreen';
import { promptText } from '../engine/dom';
import { H, W, bar, box, hpColor, ink, lit, panel, rect, text, tiny, type Ctx } from '../engine/gfx';
import { TINY, measure } from '../engine/font';
import { ask, choose, hint, para, pickScreen, say, TAPPED, toast, uiOpts } from '../engine/ui';
import { EV_MAX, addBond, allStats, evolvesInto, gainXp, maxHp, nameOf, xpFor } from '../game/calc';
import { STAT_COLUMNS, count, favouriteMove, grouped, statValue } from '../game/records';
import { G, PARTY_MAX, dexCounts, endless, flag, give, have, setFlag, stamps, take } from '../game/state';
import { STAT_NAMES, STATS, type Nixie } from '../game/types';
import { INSTALL_TEXT, installOffer, promptInstall } from '../net/install';
import { UPDATE_TEXT, switchNow, updateWaiting } from '../net/update';
import { REGION, growsFrom, habitats, placeOf, type Habitat } from '../world/habitat';
import { quickRetreat, teleporterHere, travel } from './travel';
import { treadmill } from './treadmill';
import { worldMap } from './worldmap';
import { trainer } from '../world/trainers';
import { areaName, bandNow, levelCap, lightHere, nuzlocke, wildAreas, soulPeer, xpTimes } from '../world/rules';
import { whenText } from '../game/clock';
import { checkEvolutions, evolutionScene, learnMove, resonanceText } from './progress';
import { drawRegion } from './regionmap';
import { SEX_COLOR, SEX_WORD, drawSex } from './sexmark';
import { SOUL_TEXT } from './soul';

const BG = '#3a6ea5';
const BG2 = '#2c5888';

function backdrop(c: Ctx, title: string): void {
  rect(c, 0, 0, W, H, BG);
  for (let y = 0; y < H; y += 8) rect(c, 0, y, W, 1, BG2);
  rect(c, 0, 0, W, 14, '#283848');
  lit(c, title, 6, 3);
}

function styleTag(c: Ctx, x: number, y: number, style: keyof typeof STYLES): number {
  const st = STYLES[style];
  const w = measure(st.name) + 8;
  panel(c, x, y, w, 11, st.color[0], st.color[1]);
  text(c, st.name, x + 4, y + 2, { color: '#ffffff', shadow: st.color[1] });
  return w;
}

// ------------------------------------------------------------------ a Nixie's summary

const GRADE = (iv: number): string => (iv >= 30 ? 'S' : iv >= 24 ? 'A' : iv >= 16 ? 'B' : iv >= 8 ? 'C' : 'D');

/** the summary pages for a list of Nixies; up/down changes Nixie, left/right changes page */
export async function summary(list: Nixie[], start = 0): Promise<void> {
  let who = start;
  let page = 0;
  let moveCur = 0;
  for (;;) {
    const n = list[who]!;
    const sp = species(n.sp);
    const st = allStats(n);
    const r = await pickScreen({
      count: page === 2 ? 5 : 1,
      start: page === 2 ? moveCur : 0,
      lr: true,
      extra: true,
      draw(c, cur, t) {
        backdrop(c, ['INFO', 'STATS', 'MOVES', 'NIXIPEDIA'][page]!);
        for (let i = 0; i < 4; i++) rect(c, 180 + i * 12, 5, 8, 4, i === page ? '#f8d040' : '#58708c');
        box(c, 2, 16, 76, 96, 'warm');
        c.drawImage(nixieSprite(n.sp, { glitter: n.glitter, frame: Math.floor(t / 500) % 2 }), 8, 18);
        ink(c, nameOf(n), 40, 84, { align: 'center' });
        tiny(c, `LV ${n.lv}`, 40, 96, '#606878', 'center');
        drawSex(c, n.sex, 62, 93);
        styleTag(c, 40 - Math.floor((measure(STYLES[sp.style].name) + 8) / 2), 100, sp.style);
        const f = n.hp / st[0]!;
        box(c, 2, 114, 76, 32, 'plain');
        tiny(c, 'HP', 8, 121, '#c88020');
        bar(c, 20, 120, 52, 5, f, hpColor(f));
        tiny(c, `${n.hp}/${st[0]}`, 72, 129, '#404858', 'right');
        tiny(c, n.glitter ? 'GLITTER' : `NO. ${dexNoText(sp.id)}`, 8, 137, n.glitter ? '#c89010' : '#606878');
        box(c, 80, 16, 158, 130, 'plain');
        const x = 88;
        let y = 23;
        if (page === 0) {
          const tp = TEMPERAMENTS[n.temp] ?? TEMPERAMENTS[20]!;
          ink(c, `${sp.name}, the ${sp.kind} Nixie`.slice(0, 26), x, y);
          y += 13;
          ink(c, `Temperament: ${tp.name}`, x, y);
          y += 11;
          tiny(c, tp.up === tp.down ? 'NO STAT IS FAVOURED' : `+10% ${STAT_NAMES[STATS[tp.up]!].toUpperCase()}   -10% ${STAT_NAMES[STATS[tp.down]!].toUpperCase()}`, x, y, '#3868b0');
          y += 10;
          ink(c, `Tamer: ${n.ot || '???'}`, x, y);
          y += 12;
          tiny(c, `MET AT LEVEL ${n.metLv}${n.metMap ? `, ${n.metMap.toUpperCase()}` : ''}`.slice(0, 36), x, y, '#606878');
          y += 10;
          ink(c, 'Bond', x, y);
          for (let i = 0; i < 5; i++) text(c, '♥', x + 30 + i * 9, y, { color: n.bond >= (i + 1) * 50 - 10 ? '#e84868' : '#c8c8d0' });
          y += 13;
          ink(c, 'Constitution', x, y);
          for (let i = 0; i < sp.con; i++) {
            rect(c, x + 74 + i * 7, y + 1, 5, 6, '#404858');
            rect(c, x + 75 + i * 7, y + 2, 3, 4, '#f8d040');
          }
          y += 12;
          tiny(c, `KEEPS FULL DEFENSE FOR ${sp.con} HIT${sp.con === 1 ? '' : 'S'} OF AN ATTACK`, x, y, '#606878');
          y += 10;
          if (n.lv < 100) {
            const a = xpFor(n.lv);
            const b2 = xpFor(n.lv + 1);
            tiny(c, `NEXT LEVEL IN ${b2 - n.xp} XP`, x, y, '#606878');
            bar(c, x, y + 7, 140, 3, (n.xp - a) / (b2 - a), '#48a0e8');
          }
          // who it could have eggs with at the Daycare
          if (n.sex) tiny(c, `${SEX_WORD[n.sex].toUpperCase()}   EGG GROUP: ${GROUPS[sp.group].name.toUpperCase()}`, x, 135, SEX_COLOR[n.sex]);
          else tiny(c, 'ONE OF A KIND. IT CANNOT BE BRED.', x, 135, '#806040');
        } else if (page === 1) {
          tiny(c, 'STAT', x, y, '#606878');
          tiny(c, 'EFFORT', x + 78, y, '#606878');
          tiny(c, 'GENES', x + 124, y, '#606878');
          y += 9;
          const tp = TEMPERAMENTS[n.temp] ?? TEMPERAMENTS[20]!;
          STATS.forEach((s, i) => {
            const col = tp.up !== tp.down && i === tp.up ? '#c03030' : tp.up !== tp.down && i === tp.down ? '#3868b0' : '#484850';
            ink(c, STAT_NAMES[s], x, y, { color: col });
            ink(c, String(st[i]), x + 70, y, { align: 'right' });
            bar(c, x + 78, y + 3, 40, 4, (n.ev[i] ?? 0) / EV_MAX, '#58b868', '#c8d0d8');
            ink(c, GRADE(n.iv[i] ?? 0), x + 130, y, { color: (n.iv[i] ?? 0) >= 24 ? '#c89010' : '#606878' });
            y += 13;
          });
          ink(c, 'Constitution', x, y);
          ink(c, String(sp.con), x + 70 + 20, y, { align: 'right' });
          y += 14;
          para(c, 'Effort grows from the Nixies it beats. Genes are how it was born: S is the best, D the worst.', x, y, 144, { small: true });
        } else if (page === 2) {
          n.moves.forEach((id, i) => {
            const m = MOVES[id]!;
            if (i === cur) text(c, '▶', x - 4, y + 1, { color: '#e04848' });
            ink(c, m.name, x + 4, y);
            tiny(c, m.cat === 'phys' ? 'PHY' : m.cat === 'spec' ? 'SPC' : 'UTL', x + 144, y + 2, m.cat === 'phys' ? '#d86838' : m.cat === 'spec' ? '#6878e0' : '#48a068', 'right');
            // how often it lands, when that is not always
            if (!m.sure && (m.acc ?? 100) < 100) tiny(c, `${m.acc}%`, x + 128, y + 2, (m.acc ?? 100) < 70 ? '#c03030' : '#c07818', 'right');
            y += 12;
          });
          rect(c, x - 4, y + 1, 150, 1, '#c8d0d8');
          para(c, describe(MOVES[n.moves[cur]!]!), x - 2, y + 5, 148, { small: true, max: 8 });
        } else {
          y = para(c, sp.dex, x - 2, y, 148, { max: 7, lineH: 11 });
          rect(c, x - 4, y + 2, 150, 1, '#c8d0d8');
          ink(c, 'Growing up', x - 2, y + 6, { color: '#3868b0' });
          para(c, sp.hint, x - 2, y + 18, 148, { small: true, max: 4 });
        }
        hint(c, list.length > 1 ? '◀▶ PAGE   MENU: NEXT NIXIE   B: BACK' : '◀▶ PAGE   B: BACK');
      },
    });
    if (r === -1) return;
    if (r === -10) page = (page + 3) % 4;
    else if (r === -11) page = (page + 1) % 4;
    else if (r <= -2) who = (who + 1) % list.length;
    else if (page === 2) moveCur = r;
  }
}

// ------------------------------------------------------------------ your Nixies

function drawSlot(c: Ctx, n: Nixie | undefined, i: number, sel: boolean, t: number, mark = false): void {
  const y = 16 + i * 34;
  panel(c, 4, y, 232, 32, sel ? '#f8f8f8' : mark ? '#f8e8a0' : '#d0dcec', sel ? '#e04848' : '#283848');
  if (!n) {
    tiny(c, 'EMPTY', 120, y + 13, '#8898a8', 'center');
    return;
  }
  const sp = species(n.sp);
  c.drawImage(nixieIcon(n.sp, n.glitter, sel ? Math.floor(t / 300) % 2 : 0), 6, y);
  drawSex(c, n.sex, ink(c, nameOf(n), 42, y + 5) + 3, y + 5);
  tiny(c, `LV ${n.lv}`, 42, y + 18, '#606878');
  styleTag(c, 70, y + 17, sp.style);
  const mh = maxHp(n);
  const f = n.hp / mh;
  tiny(c, 'HP', 138, y + 8, '#c88020');
  bar(c, 150, y + 7, 72, 5, f, hpColor(f));
  tiny(c, n.hp > 0 ? `${n.hp}/${mh}` : 'KNOCKED OUT', 222, y + 17, n.hp > 0 ? '#404858' : '#c03030', 'right');
}

/** pick one of your party; returns its index or -1. `ok` greys out the ones that cannot be chosen */
export function pickParty(title: string, ok: (n: Nixie) => boolean = () => true, start = 0): Promise<number> {
  const p = G.save.party;
  return pickScreen({
    count: p.length,
    start,
    rect: (i) => [4, 16 + i * 34, 232, 32],
    draw(c, cur, t) {
      backdrop(c, title);
      for (let i = 0; i < PARTY_MAX; i++) drawSlot(c, p[i], i, i === cur, t);
      p.forEach((n, i) => {
        if (!ok(n)) {
          c.globalAlpha = 0.5;
          rect(c, 5, 17 + i * 34, 230, 30, '#283848');
          c.globalAlpha = 1;
        }
      });
      hint(c, 'A: CHOOSE   B: BACK');
    },
  });
}

export async function partyScreen(): Promise<void> {
  let cur = 0;
  for (;;) {
    const p = G.save.party;
    if (!p.length) {
      await say('You have no Nixies yet.');
      return;
    }
    // a saved party with a name of its own shows it (src/game/parties.ts)
    const named = G.save.parties?.[G.save.active]?.name;
    cur = await pickParty(named ? named.toUpperCase() : 'YOUR NIXIES', () => true, cur);
    if (cur < 0) return;
    const n = p[cur]!;
    const act = await choose(['Summary', cur === 0 ? 'Send to the back' : 'Put first', 'Give a nickname', 'Back'], { x: W - 4, right: true, y: 30 });
    if (act === 0) await summary(p, cur);
    else if (act === 1) {
      p.splice(cur, 1);
      if (cur === 0) p.push(n);
      else p.unshift(n);
      cur = cur === 0 ? p.length - 1 : 0;
      sfx('select');
    } else if (act === 2 && G.save.soul) {
      // Soullocke: a pair shares its name, so that the Play Pen shows who belongs with whom
      await say(SOUL_TEXT.noRename(nameOf(n)));
    } else if (act === 2) {
      const name = await promptText('Nickname', `What should ${species(n.sp).name} be called? (Leave its own name to remove a nickname.)`, nameOf(n), 12);
      if (name !== null) {
        if (name === species(n.sp).name) delete n.nick;
        else n.nick = name;
      }
    }
  }
}

// ------------------------------------------------------------------ using things

/** use an item from the bag on a Nixie; returns true if it was used up (or a mixtape was played) */
export async function useItem(id: string): Promise<boolean> {
  const it = ITEMS[id]!;
  // the two that take you somewhere: the trip is taken once the menus are closed (scenes/travel.ts)
  if (id === 'retreat') {
    await quickRetreat();
    return false;
  }
  if (id === 'teleporter') {
    if (await teleporterHere()) await worldMap(placeOf(G.save.map), true);
    return false;
  }
  // the Treadmill is set down once the menus are closed (scenes/treadmill.ts)
  if (id === 'treadmill') {
    treadmill.pending = true;
    return false;
  }
  if (it.pocket === 'key') {
    await say(it.desc);
    return false;
  }
  if (it.treat) {
    await say('Snacks are for wild Nixies. Offer one in a battle.');
    return false;
  }
  if (it.sell && !it.heal) {
    await say('It might be worth something at a shop.');
    return false;
  }
  if (it.gear) {
    await say('Breeder gear. Hand it to the Nanny at a Daycare desk: every Care Club from Port Brine on has one.');
    return false;
  }
  const cap = levelCap();
  const ok = (n: Nixie): boolean => {
    // Nuzlocke: nothing helps the dead
    if (n.dead) return false;
    if (it.revive) return n.hp <= 0;
    if (it.heal) return n.hp > 0 && n.hp < maxHp(n);
    if (it.move) return tapeFits(it.move, species(n.sp).style) && !n.moves.includes(it.move);
    if (it.ev !== undefined) return (n.ev[it.ev] ?? 0) < EV_MAX && n.ev.reduce((a, b) => a + b, 0) < 510;
    // the Level cap rule holds for cake too
    if (it.levelUp) return n.lv < Math.min(100, cap ?? 100);
    if (it.evoItem) return evolvesInto(n, { item: id }) !== null;
    if (it.bond) return n.bond < 255;
    if (it.cure) return false;
    return true;
  };
  if (it.cure) {
    await say('Poison only lasts as long as a battle. Use it during one.');
    return false;
  }
  if (!G.save.party.some(ok)) {
    await say(it.move ? `None of your Nixies can learn ${MOVES[it.move]!.name}. A mixtape suits its own playstyle.` : it.evoItem ? 'None of your Nixies react to it.' : 'It would have no effect on any of your Nixies.');
    return false;
  }
  const i = await pickParty(`USE ${it.name.toUpperCase()}`, ok);
  if (i < 0) return false;
  const n = G.save.party[i]!;
  if (!ok(n)) {
    await say('It would have no effect.');
    return false;
  }
  if (it.move) {
    await learnMove(n, it.move, true);
    return false; // mixtapes are never used up
  }
  if (it.revive) {
    n.hp = Math.max(1, Math.round((maxHp(n) * it.revive) / 100));
    sfx('heal');
    await say(`${nameOf(n)} is back on its feet!`);
  } else if (it.heal) {
    const before = n.hp;
    n.hp = Math.min(maxHp(n), n.hp + it.heal);
    sfx('heal');
    await say(`${nameOf(n)} recovered ${n.hp - before} HP.`);
  } else if (it.ev !== undefined) {
    const total = n.ev.reduce((a, b) => a + b, 0);
    const before = maxHp(n);
    n.ev[it.ev] = Math.min(EV_MAX, (n.ev[it.ev] ?? 0) + Math.min(10, 510 - total));
    if (it.ev === 0 && n.hp > 0) n.hp += maxHp(n) - before;
    sfx('buff');
    await say(`${nameOf(n)}'s ${STAT_NAMES[STATS[it.ev]!]} effort went up!`);
  } else if (it.levelUp) {
    // one level (two with the Double XP rule), and never past the level cap
    const ups = gainXp(n, xpFor(Math.min(n.lv + xpTimes(), levelCap() ?? 100)) - n.xp);
    sfx('levelUp');
    await say(`${nameOf(n)} grew to level ${n.lv}!`);
    for (const u of ups) for (const m of u.moves) await learnMove(n, m);
    take(id);
    await checkEvolutions(lightHere(), n);
    return true;
  } else if (it.evoItem) {
    const to = evolvesInto(n, { item: id });
    if (to) {
      // stopped with B, it keeps the item: "it will try again another time" has to be true
      if (await evolutionScene(n, to)) take(id);
      return true;
    }
  } else if (it.bond) {
    addBond(n, it.bond);
    sfx('heal');
    await say(`${nameOf(n)} played with it for an hour. It likes you more now.`);
    take(id);
    await checkEvolutions(lightHere(), n);
    return true;
  }
  take(id);
  return true;
}

const POCKETS: ['items' | 'treats' | 'tapes' | 'key', string][] = [['items', 'ITEMS'], ['treats', 'SNACKS'], ['tapes', 'MIXTAPES'], ['key', 'KEY ITEMS']];

/** what the Bag's pickScreen returns for MENU: register the key item under the cursor */
const REGISTER = -20;

export async function bagScreen(): Promise<void> {
  let pocket = 0;
  const cur = [0, 0, 0, 0];
  for (;;) {
    const list = ITEM_LIST.filter((it) => it.pocket === POCKETS[pocket]![0] && have(it.id) > 0);
    const r = await pickScreen({
      count: list.length,
      start: cur[pocket],
      lr: true,
      rect: (i) => {
        const top = Math.max(0, Math.min(list.length - 7, cur[pocket]! - 3));
        return [4, 30 + (i - top) * 12, 150, 12];
      },
      onMove: (i) => (cur[pocket] = i),
      draw(c, i) {
        backdrop(c, 'BAG');
        POCKETS.forEach(([, label], k) => {
          const x = 60 + k * 45;
          panel(c, x, 2, 44, 11, k === pocket ? '#f8d040' : '#58708c');
          tiny(c, label, x + 22, 5, k === pocket ? '#283848' : '#c8d8e8', 'center');
        });
        box(c, 2, 16, 156, 100, 'plain');
        box(c, 160, 16, 78, 100, 'warm');
        if (!list.length) tiny(c, 'NOTHING HERE YET', 80, 60, '#8898a8', 'center');
        const top = Math.max(0, Math.min(list.length - 7, i - 3));
        for (let k = 0; k < 7; k++) {
          const it = list[top + k];
          if (!it) break;
          const y = 24 + k * 12;
          if (top + k === i) text(c, '▶', 8, y + 1, { color: '#e04848' });
          ink(c, itemLabel(it.id).slice(0, 22), 16, y);
          if (it.pocket !== 'key' && it.pocket !== 'tapes') ink(c, endless(it.id) ? 'x∞' : `x${have(it.id)}`, 152, y, { align: 'right' });
          // the registered key item: holding MENU uses it
          if (G.save.reg === it.id) tiny(c, '★ HOLD MENU', 152, y + 2, '#3868b0', 'right');
        }
        const it = list[i];
        if (it) {
          ink(c, it.name, 166, 22, { color: '#3868b0' });
          para(c, it.move ? `${it.desc} ${describe(MOVES[it.move]!)}` : it.desc, 166, 35, 68, { small: true, max: 11 });
        }
        box(c, 2, 118, 236, 30, 'plain');
        ink(c, `Coins: ${G.save.money}`, 10, 127);
        hint(c, it && QUICK_USE.includes(it.id) ? (G.save.reg === it.id ? 'A: USE   MENU: UNREGISTER   B: BACK' : 'A: USE   MENU: REGISTER   B: BACK') : '◀▶ POCKET   A: USE   B: BACK');
      },
      menuCode: REGISTER,
    });
    if (r === -1) return;
    if (r === REGISTER) {
      // MENU on a key item that can be registered: holding MENU out walking will use it (or no longer will)
      const it = list[cur[pocket]!];
      if (!it || !QUICK_USE.includes(it.id)) {
        sfx('nope');
        if (it?.pocket === 'key') toast('Only the Quick Retreat, the Teleporter and the Treadmill can be registered.', 1800);
      } else if (G.save.reg === it.id) {
        delete G.save.reg;
        toast(`${it.name} unregistered.`, 1400);
      } else {
        G.save.reg = it.id;
        sfx('select');
        toast(`${it.name} registered. Hold MENU to use it.`, 1800);
      }
    } else if (r === -10) pocket = (pocket + 3) % 4;
    else if (r === -11) pocket = (pocket + 1) % 4;
    else if (r >= 0 && list[r]) {
      cur[pocket] = r;
      if (await useItem(list[r]!.id)) count('itemsUsed');
      // off somewhere: every menu closes first
      if (travel.pending || treadmill.pending) return;
    }
  }
}

// ------------------------------------------------------------------ the Nixipedia

/** which page of an entry is open (0 about it, 1 where it lives); kept as you flip through entries */
let dexPage = 0;
const DEX_PAGES = ['ABOUT', 'WHERE'];
/** the two page tabs in the title bar, for taps */
const DEX_TABS: [number, number, number, number][] = [[150, 0, 44, 14], [194, 0, 46, 14]];

/** what the Where page says about how a Nixie is met at the place picked */
export const WHERE_TEXT = {
  unknown: 'Where it lives is a mystery. Befriend one and the Nixipedia will mark the map.',
  nowhere: 'Not found in the wild.',
  wild: 'IN THE TALL GRASS',
  cave: 'ANYWHERE IN THE CAVE',
  water: 'OUT ON THE WATER',
  gift: 'A GIFT FROM DR. FENNIMORE',
  legend: 'ONCE YOU ARE CHAMPION',
};

function dexAbout(c: Ctx, id: number, caught: boolean, t: number): void {
  const sp = species(id);
  box(c, 2, 16, 76, 76, 'warm');
  c.drawImage(nixieSprite(id, { frame: Math.floor(t / 500) % 2 }), 8, 20);
  box(c, 80, 16, 158, 76, 'plain');
  ink(c, sp.name, 88, 22);
  styleTag(c, 232 - measure(STYLES[sp.style].name) - 8, 20, sp.style);
  tiny(c, `THE ${sp.kind.toUpperCase()} NIXIE`, 88, 35, '#606878');
  if (caught) {
    // base stats: a bar and the number, so two Nixies of one playstyle can be told apart at a glance
    const best = Math.max(...sp.base);
    STATS.forEach((s, i) => {
      const y = 45 + i * 7;
      const v = sp.base[i]!;
      tiny(c, STAT_NAMES[s].toUpperCase().slice(0, 7), 88, y, '#606878');
      bar(c, 122, y, 50, 4, v / 180, v === best ? '#e8a020' : '#48a0e8', '#d8e0e8');
      tiny(c, String(v), 188, y, v === best ? '#b87010' : '#404858', 'right');
    });
    tiny(c, `TOTAL ${sp.base.reduce((a, b) => a + b, 0)}`, 196, 45, '#404858');
    tiny(c, `CON ${sp.con}`, 196, 53, '#c89010');
    // the Daycare: who it can have eggs with, and how many in a hundred are female
    tiny(c, GROUPS[sp.group].name.toUpperCase(), 196, 63, '#a03868');
    if (sp.female !== null) {
      tiny(c, `♀ ${Math.round(sp.female * 100)}%`, 196, 71, SEX_COLOR.f);
      tiny(c, `♂ ${Math.round((1 - sp.female) * 100)}%`, 196, 79, SEX_COLOR.m);
    }
  } else tiny(c, 'BEFRIEND ONE TO LEARN MORE', 88, 64, '#8898a8');
  box(c, 2, 94, 236, 54, 'plain');
  if (caught) {
    const y = para(c, sp.dex, 10, 100, 220, { small: true, max: 4 });
    para(c, sp.hint, 10, y + 2, 220, { small: true, max: 3, color: '#3868b0' });
  } else para(c, 'You have seen this Nixie but never made friends with one.', 10, 102, 220);
}

/** the Where page: the region map with the places it lives flashing, and the list of them (once you have befriended one) */
function dexWhere(c: Ctx, id: number, caught: boolean, homes: Habitat[], cur: number, here: string | null, t: number): void {
  const sp = species(id);
  box(c, 2, 16, 134, 132, 'plain');
  const picked = homes[cur];
  drawRegion(c, 4, 18, { flash: homes.map((h) => h.area), pick: picked?.area, here, t });
  box(c, 138, 16, 100, 132, 'warm');
  c.drawImage(nixieIcon(id, false, Math.floor(t / 400) % 2), 140, 17);
  tiny(c, `NO. ${dexNoText(id)}`, 176, 24, '#806040');
  tiny(c, !caught ? '? PLACES' : !homes.length ? 'NOT WILD' : `${homes.length} PLACE${homes.length === 1 ? '' : 'S'}`, 176, 33, '#806040');
  ink(c, sp.name, 144, 50);
  rect(c, 143, 62, 90, 1, '#e0c898');
  if (!caught) {
    para(c, WHERE_TEXT.unknown, 144, 68, 88, { small: true });
    return;
  }
  if (!homes.length) {
    const from = growsFrom(id);
    para(c, from ? `${WHERE_TEXT.nowhere} It grows from ${species(from).name}.` : WHERE_TEXT.nowhere, 144, 68, 88, { small: true });
    return;
  }
  // seven rows fit; the list follows the cursor past that
  const top = Math.max(0, Math.min(homes.length - 7, cur - 3));
  for (let k = 0; k < 7; k++) {
    const h = homes[top + k];
    if (!h) break;
    const y = 67 + k * 8;
    const sel = top + k === cur;
    if (sel) tiny(c, '▶', 142, y, '#e04848');
    tiny(c, h.name.toUpperCase(), 148, y, sel ? '#c03030' : '#283040');
    // out right now, by the game's clock: a little sun (or moon) beside the place
    if ((h.how === 'wild' || h.how === 'water') && h.when.includes(bandNow())) rect(c, 144, y + 5, 2, 2, '#e8a020');
    tiny(c, h.lo === h.hi ? `L${h.lo}` : `L${h.lo}-${h.hi}`, 234, y, h.how === 'water' ? '#3070c8' : '#806040', 'right');
  }
  if (picked) {
    rect(c, 143, 126, 90, 1, '#e0c898');
    const cave = REGION[picked.area]?.kind === 'cave';
    // where, and when: by day, at dawn and dusk, at night (the game's clock)
    const how = picked.how === 'wild' ? (cave ? WHERE_TEXT.cave : WHERE_TEXT.wild) : WHERE_TEXT[picked.how];
    const when = picked.how === 'wild' || picked.how === 'water' ? `, ${whenText(picked.when).toUpperCase()}` : '';
    para(c, `${how}${when}`, 144, 129, 88, { small: true, max: 3, color: picked.how === 'water' ? '#3070c8' : '#806040' });
  }
}

async function dexEntry(id: number): Promise<number> {
  const caught = G.save.caught.includes(id);
  // where it lives is unknown until you have befriended one
  const homes = caught ? habitats(id) : [];
  const here = placeOf(G.save.map);
  let cur = 0;
  for (;;) {
    const where = dexPage === 1;
    const r = await pickScreen({
      count: where ? Math.max(1, homes.length) : 1,
      start: where ? cur : 0,
      lr: true,
      taps: DEX_TABS,
      onMove: (i) => (cur = i),
      draw(c, i, t) {
        backdrop(c, `NIXIPEDIA  NO. ${dexNoText(id)}`);
        DEX_PAGES.forEach((label, k) => {
          const [x, , w] = DEX_TABS[k]!;
          panel(c, x, 2, w - 2, 11, k === dexPage ? '#f8d040' : '#58708c');
          tiny(c, label, x + (w - 2) / 2, 5, k === dexPage ? '#283848' : '#c8d8e8', 'center');
        });
        if (where) dexWhere(c, id, caught, homes, i, here, t);
        else dexAbout(c, id, caught, t);
        hint(c, where ? '◀▶ NEXT   A: ABOUT IT   B: BACK' : '◀▶ NEXT   A: WHERE IT LIVES   B: BACK');
      },
    });
    if (r <= TAPPED) dexPage = TAPPED - r;
    else if (r >= 0) dexPage = 1 - dexPage;
    else return r;
  }
}

/** a colour light enough that dark writing reads better on it than white */
function lightColor(hex: string): boolean {
  const v = parseInt(hex.slice(1, 7), 16);
  return 0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255) > 150;
}

export async function dexScreen(): Promise<void> {
  // the list runs in the Nixipedia's order (DEX_ORDER): starters, each playstyle, legendaries; ◀▶ jump a section
  const N = DEX_ORDER.length;
  let cur = 0;
  const seen = (id: number): boolean => G.save.seen.includes(id);
  const firstOf = DEX_SECTIONS.map((d) => DEX_ORDER.indexOf(d.ids[0]!));
  for (;;) {
    const r = await pickScreen({
      count: N,
      start: cur,
      lr: true,
      onMove: (i) => (cur = i),
      rect: (i) => {
        const top = Math.max(0, Math.min(N - 10, cur - 4));
        return [4, 20 + (i - top) * 12, 130, 12];
      },
      draw(c, i, t) {
        const d = dexCounts();
        backdrop(c, `NIXIPEDIA   SEEN ${d.seen}   FRIENDS ${d.caught}/${SPECIES.length}`);
        box(c, 2, 16, 136, 132, 'plain');
        const top = Math.max(0, Math.min(N - 10, i - 4));
        for (let k = 0; k < 10; k++) {
          const id = DEX_ORDER[top + k];
          if (id === undefined) break;
          const sp = species(id);
          const y = 23 + k * 12;
          // a strip in the section's colour down the left, so the sections show as you scroll
          rect(c, 6, y - 1, 2, 12, dexSection(id).color);
          if (top + k === i) text(c, '▶', 9, y + 1, { color: '#e04848' });
          tiny(c, dexNoText(sp.id), 16, y + 2, '#606878');
          ink(c, seen(sp.id) ? sp.name : '----------', 32, y, seen(sp.id) ? {} : { color: '#a8b0b8', shadow: null });
          if (G.save.caught.includes(sp.id)) text(c, '♥', 124, y, { color: '#e84868' });
        }
        box(c, 140, 16, 98, 132, 'warm');
        const sp = species(DEX_ORDER[i]!);
        if (seen(sp.id)) {
          c.drawImage(nixieSprite(sp.id, { frame: Math.floor(t / 500) % 2 }), 157, 30);
          ink(c, sp.name, 189, 100, { align: 'center' });
          styleTag(c, 189 - Math.floor((measure(STYLES[sp.style].name) + 8) / 2), 114, sp.style);
        } else {
          // one you have not met gives nothing away, not even its outline: a big question mark where it would be
          c.save();
          c.translate(187, 40);
          c.scale(4, 4);
          text(c, '?', 0, 0, { color: '#b8a888', shadow: '#e0d4b8', align: 'center' });
          c.restore();
          ink(c, '?????', 189, 100, { align: 'center' });
        }
        const sec = dexSection(sp.id);
        rect(c, 150, 133, 78, 9, sec.color);
        tiny(c, sec.name, 189, 135, lightColor(sec.color) ? '#283848' : '#ffffff', 'center');
        hint(c, '◀▶ SECTION   A: READ   B: BACK');
      },
    });
    if (r === -10 || r === -11) {
      // to the start of this section (or the one before, from its start), or of the next
      const k = DEX_SECTIONS.indexOf(dexSection(DEX_ORDER[cur]!));
      const to = r === -11 ? (k + 1) % firstOf.length : cur > firstOf[k]! ? k : (k - 1 + firstOf.length) % firstOf.length;
      cur = firstOf[to]!;
      sfx('move');
      continue;
    }
    if (r < 0) return;
    cur = r;
    let id = DEX_ORDER[r]!;
    if (!seen(id)) {
      sfx('nope');
      continue;
    }
    for (;;) {
      const k = await dexEntry(id);
      if (k === -10 || k === -11) {
        // step to the next one you have seen, in the Nixipedia's order
        let at = DEX_ORDER.indexOf(id);
        for (let g = 0; g < N; g++) {
          at = (at + (k === -11 ? 1 : N - 1)) % N;
          if (seen(DEX_ORDER[at]!)) break;
        }
        id = DEX_ORDER[at]!;
        cur = at;
      } else break;
    }
  }
}

// ------------------------------------------------------------------ Info: playstyles, glossary, tamer card, options

export const TABS = ['PLAYSTYLES', 'GLOSSARY', 'TAMER CARD', 'OPTIONS', 'STATS'];
/** a Nuzlocke save has a sixth tab (what became of each area's Nixie), so the names are shorter */
export const NUZ_TABS = ['STYLES', 'GLOSSARY', 'CARD', 'OPTIONS', 'STATS', 'NUZLOCKE'];
const tabNames = (): string[] => (nuzlocke() ? NUZ_TABS : TABS);
const tabW = (): number => W / tabNames().length;
/** the tab bar, for taps */
const tabTaps = (): [number, number, number, number][] => tabNames().map((_, k) => [k * tabW(), 0, tabW(), 14]);
/** what the menu button returns on a tab: the next tab */
const NEXT_TAB = -99;

/** the page behind every tab: the striped background and the row of tabs, with this one picked */
function tabPage(c: Ctx, cur: number): void {
  rect(c, 0, 0, W, H, BG);
  for (let y = 0; y < H; y += 8) rect(c, 0, y, W, 1, BG2);
  rect(c, 0, 0, W, 14, '#283848');
  const w = tabW();
  tabNames().forEach((label, k) => {
    const x = k * w;
    if (k === cur) rect(c, x + 1, 2, w - 2, 12, BG);
    else if (k > 0 && k !== cur + 1) rect(c, x, 4, 1, 7, '#465868');
    tiny(c, label, x + w / 2, 6, k === cur ? '#ffffff' : '#8898b0', 'center');
  });
}

type TabGo = number | 'back';

/** what a tab's pickScreen result means: another tab, back out of Info, or null (a pick on the tab itself) */
function tabMove(r: number, cur: number, sides = true): TabGo | null {
  if (r === -1) return 'back';
  if (r <= TAPPED) return TAPPED - r;
  const n = tabNames().length;
  if (r === NEXT_TAB) return (cur + 1) % n;
  if (sides && r === -10) return (cur + n - 1) % n;
  if (sides && r === -11) return (cur + 1) % n;
  return null;
}

/**
 * Info, from the pause menu: Playstyles, Glossary, Tamer Card and Options, as tabs. Left and right (or the menu
 * button, or a tap on a tab) move between them; on Options, left and right change a setting, so it is the menu
 * button or a tap there.
 */
export async function infoScreen(start = 0): Promise<void> {
  const tabs = [stylesTab, glossaryTab, cardTab, optionsTab, statsTab, ...(nuzlocke() ? [nuzTab] : [])];
  let tab = start;
  for (;;) {
    const go = await tabs[tab]!();
    if (go === 'back') return;
    tab = go;
  }
}

/** where the cursor was on each tab, for coming back to it */
let styleAt = 0;
let wordAt = 0;

/** the ten playstyles: what each does, what two and four of a kind give you, and what beats it */
async function stylesTab(): Promise<TabGo> {
  const mine = (id: string): number => G.save.party.filter((n) => species(n.sp).style === id).length;
  for (;;) {
    const r = await pickScreen({
      count: STYLE_IDS.length,
      start: styleAt,
      lr: true,
      menuCode: NEXT_TAB,
      taps: tabTaps(),
      onMove: (i) => (styleAt = i),
      rect: (i) => [4, 20 + i * 12, 82, 12],
      draw(c, i) {
        tabPage(c, 0);
        box(c, 2, 16, 86, 132, 'plain');
        STYLE_IDS.forEach((id, k) => {
          const y = 22 + k * 12;
          if (k === i) text(c, '▶', 7, y + 1, { color: '#e04848' });
          const st = STYLES[id];
          rect(c, 16, y + 1, 5, 7, st.color[0]);
          ink(c, st.name, 25, y);
          const n = mine(id);
          if (n) tiny(c, `x${n}`, 82, y + 2, n >= 2 ? '#c03030' : '#8890a0', 'right');
        });
        const st = STYLES[STYLE_IDS[i]!]!;
        box(c, 90, 16, 148, 132, 'warm');
        styleTag(c, 96, 21, st.id);
        let y = para(c, st.blurb, 96, 35, 136, { small: true });
        const part = (head: string, body: string, col: string): void => {
          y += 3;
          tiny(c, head, 96, y, col);
          y = para(c, body, 96, y + 7, 136, { small: true });
        };
        part('TWO IN YOUR PARTY', st.two, '#2868b0');
        part('ALL FOUR', st.four, '#2868b0');
        part('WHAT BEATS IT', st.counter, '#c03030');
        hint(c, '◀▶ TABS   B: BACK');
      },
    });
    const go = tabMove(r, 0);
    if (go !== null) return go;
  }
}

/** rows of the glossary list shown at once */
const WORD_ROWS = 10;
/** the first row shown, keeping the picked word near the middle */
const firstWord = (i: number): number => Math.max(0, Math.min(GLOSSARY.length - WORD_ROWS, i - Math.floor(WORD_ROWS / 2)));

/** what the words in the game mean: HP, Constitution, Momentum, Poison and the rest (src/data/glossary.ts) */
async function glossaryTab(): Promise<TabGo> {
  for (;;) {
    const r = await pickScreen({
      count: GLOSSARY.length,
      start: wordAt,
      lr: true,
      menuCode: NEXT_TAB,
      taps: tabTaps(),
      onMove: (i) => (wordAt = i),
      rect: (i) => {
        const row = i - firstWord(wordAt);
        return row >= 0 && row < WORD_ROWS ? [4, 20 + row * 12, 82, 12] : [0, -100, 0, 0];
      },
      draw(c, i) {
        tabPage(c, 1);
        box(c, 2, 16, 86, 132, 'plain');
        const first = firstWord(i);
        for (let row = 0; row < WORD_ROWS; row++) {
          const k = first + row;
          const e = GLOSSARY[k];
          if (!e) break;
          const y = 22 + row * 12;
          if (k === i) text(c, '▶', 7, y + 1, { color: '#e04848' });
          ink(c, e.word, 16, y, k === i ? { color: '#c03030' } : {});
        }
        if (first > 0) text(c, '▲', 78, 19, { color: '#3868b0' });
        if (first + WORD_ROWS < GLOSSARY.length) text(c, '▼', 78, 139, { color: '#3868b0' });
        const e = GLOSSARY[i]!;
        box(c, 90, 16, 148, 132, 'warm');
        ink(c, e.word, 96, 22, { color: '#3868b0' });
        para(c, e.text, 96, 36, 136, { small: true });
        hint(c, `${i + 1}/${GLOSSARY.length}   ◀▶ TABS   B: BACK`);
      },
    });
    const go = tabMove(r, 1);
    if (go !== null) return go;
  }
}

/** which stamp slot (1 to 8) on the Tamer Card is at this point, or 0 (they are drawn at x = 16 + 26 (i - 1), y = 85, 22 x 22) */
function stampAt(x: number, y: number): number {
  if (y < 85 || y >= 85 + 22) return 0;
  const i = Math.floor((x - 16) / 26);
  return i >= 0 && i < 8 && x - 16 - i * 26 < 22 ? i + 1 : 0;
}
/** the label in the Tamer Card's top right corner ("TAMER LOYALTY CARD", or who a Soullocke is bound to) */
const cardLabel = (): string => (G.save.soul ? `SOUL-BOUND TO ${soulPeer().toUpperCase()}` : 'TAMER LOYALTY CARD');
/** is this point on that label? (it is drawn right-aligned at x = 224, y = 28; a little room around it for fingers) */
function onCardLabel(x: number, y: number): boolean {
  return y >= 23 && y < 36 && x >= 224 - measure(cardLabel(), TINY) - 3 && x < 228;
}
/** the item that raises a Nixie one level, which the card's label hands out */
const SECRET_ITEM = 'birthdaycake';
/** taps in a row on the label for the cakes, and on a stamp for its Master Tamer's rematch */
const CAKE_TAPS = 5;
const REMATCH_TAPS = 8;

/** a secret on the Tamer Card: stamp n's Master Tamer can be fought again (their stamp, and what came with it, stay) */
function rematch(n: number): void {
  const t = trainer(`tamer${n}`);
  if (!flag(`t_tamer${n}`)) {
    sfx('nope');
    toast(`${t.name} hasn't even met you yet.`, 2000);
    return;
  }
  setFlag(`t_tamer${n}`, 0);
  sfx('stamp');
  G.onChange();
  toast(`${t.name} wants a rematch. Stretch first.`, 2400);
}

/** your Tamer Loyalty Card: name, coins, time, Nixipedia, wins, stamps and what is Resonating */
async function cardTab(): Promise<TabGo> {
  const s = G.save;
  const mins = Math.floor(s.playMs / 60000);
  const res = resonanceText(s.party);
  // Two secrets, neither in FlashGames mode, each a number of taps in a row on one spot (a tap anywhere else starts
  // the count again). Five on the label in the top right corner give 99 Birthday Cakes (five more, 99 more). Eight on
  // a stamp (earned or not) let that stamp's Master Tamer be fought again.
  let spot = 0; // what the taps so far were on: -1 the label, 1 to 8 a stamp, 0 nothing
  let taps = 0;
  const onTap = (x: number, y: number): void => {
    const here = G.flash ? 0 : onCardLabel(x, y) ? -1 : stampAt(x, y);
    if (here !== spot) {
      spot = here;
      taps = 0;
    }
    if (!here) return;
    taps++;
    if (here < 0 && taps >= CAKE_TAPS) {
      taps = 0;
      give(SECRET_ITEM, 99);
      sfx('coin');
      G.onChange();
      toast('99 Birthday Cakes. Lick responsibly.', 2400);
    } else if (here > 0 && taps >= REMATCH_TAPS) {
      taps = 0;
      rematch(here);
    }
  };
  for (;;) {
    const r = await pickScreen({
      count: 1,
      lr: true,
      menuCode: NEXT_TAB,
      taps: tabTaps(),
      onTap,
      draw(c) {
        tabPage(c, 2);
        box(c, 6, 18, 228, 128, 'warm');
        ink(c, s.name, 16, 26);
        tiny(c, cardLabel(), 224, 28, '#a08060', 'right');
        // the challenge rules this game was started with (they never change)
        const cap = levelCap();
        // (a Soullocke can have four things to say here, so it says them shortly)
        const rules = s.soul
          ? [s.rules?.cap ? (cap ? `CAP ${cap}` : 'CAP') : '', s.rules?.hard ? 'HARDCORE' : s.rules?.easy ? 'CAKEWALK' : '', s.rules?.xp2 ? 'DOUBLE XP' : '', 'SOULLOCKE'].filter(Boolean).join('  ')
          : [s.rules?.cap ? (cap ? `LEVEL CAP ${cap}` : 'LEVEL CAP') : '', s.rules?.hard ? 'HARDCORE' : s.rules?.easy ? 'CAKEWALK' : '', s.rules?.nuz ? 'NUZLOCKE' : ''].filter(Boolean).join('  ');
        if (rules) tiny(c, rules, 224, 39, '#c03030', 'right');
        // and the two that change what the others mean, on a line of their own
        const more = [s.rules?.cap && s.rules.cakes ? 'ENDLESS CAKE' : '', s.rules?.nodeath ? 'NO DEATHS' : ''].filter(Boolean).join('  ');
        if (more) tiny(c, more, 224, 46, '#c03030', 'right');
        tiny(c, `MEMBER NO. ${s.id}`, 16, 39, '#606878');
        ink(c, `Coins: ${s.money}`, 16, 50);
        ink(c, `Played: ${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`, 16, 62);
        const d = dexCounts();
        ink(c, `Nixipedia: ${d.caught} of ${SPECIES.length}`, 120, 50);
        ink(c, `Battles won: ${s.stats.wins ?? 0}`, 120, 62);
        tiny(c, 'STAMPS (8 = ENTRY TO THE WORLD TAMER LEAGUE)', 16, 77, '#606878');
        for (let i = 1; i <= 8; i++) {
          const x = 16 + (i - 1) * 26;
          const got = !!s.flags[`stamp${i}`];
          panel(c, x, 85, 22, 22, got ? '#f8d040' : '#e8dcc0', '#806030');
          if (got) text(c, '★', x + 8, 93, { color: '#c03030' });
          else tiny(c, String(i), x + 11, 94, '#b0a080', 'center');
        }
        tiny(c, 'RESONANCE (TWO OR FOUR OF A PLAYSTYLE)', 16, 112, '#606878');
        if (!res.length) tiny(c, 'NONE. EVERY NIXIE ON YOUR TEAM HAS A DIFFERENT STYLE.', 16, 120, '#8898a8');
        let y = 120;
        for (const line of res) y = para(c, line, 16, y, 210, { small: true, max: 2, color: '#3868b0' });
        hint(c, `STAMPS: ${stamps()}   ◀▶ TABS   B: BACK`);
      },
    });
    const go = tabMove(r, 2);
    if (go !== null) return go;
  }
}

/** text and battle speed, on-screen buttons, full screen, and Install app / New version when offered */
async function optionsTab(): Promise<TabGo> {
  const o = G.save.opts;
  const settings: [string, () => string, (d: number) => void][] = [
    ['Text speed', () => ['Slow', 'Normal', 'Fast', 'Instant'][o.text]!, (d) => (o.text = (o.text + d + 4) % 4)],
    ['Battle speed', () => ['Relaxed', 'Normal', 'Fast', 'Very fast'][o.battle]!, (d) => (o.battle = (o.battle + d + 4) % 4)],
    ['On-screen buttons', () => (o.pad ? 'Always' : 'Touch only'), () => (o.pad = !o.pad)],
  ];
  // kept on this device, not in the save (src/engine/fullscreen.ts); not offered where the browser cannot do it
  if (fullscreenSupported()) settings.push([FULLSCREEN_TEXT.label, () => (isFullscreen() ? FULLSCREEN_TEXT.on : FULLSCREEN_TEXT.off), () => toggleFullscreen()]);
  let cur = 0;
  for (;;) {
    // Install app (when the browser offers it, or the steps on an iPhone or iPad) and New version (when one is
    // ready): rows that do something when picked rather than change a setting
    const offer = installOffer();
    const actions: [string, () => string, () => Promise<void>][] = [];
    if (offer)
      actions.push([INSTALL_TEXT.label, () => (offer === 'ios' ? INSTALL_TEXT.howValue : INSTALL_TEXT.value), async () => {
        if (offer === 'ios') await say(INSTALL_TEXT.ios);
        else if ((await promptInstall()) === 'accepted') {
          sfx('save');
          await say(INSTALL_TEXT.done);
        }
      }]);
    if (updateWaiting())
      actions.push([UPDATE_TEXT.label, () => UPDATE_TEXT.value, async () => {
        if (await ask(UPDATE_TEXT.ask)) switchNow();
      }]);
    const rows = [...settings, ...actions].map(([label, val]) => [label, val] as const);
    // up to eight rows fit in the box
    const step = Math.min(18, Math.floor(112 / rows.length));
    cur = Math.min(cur, rows.length - 1);
    const r = await pickScreen({
      count: rows.length,
      start: cur,
      lr: true,
      menuCode: NEXT_TAB,
      taps: tabTaps(),
      onMove: (i) => (cur = i),
      rect: (i) => [10, 26 + i * step, 220, step - 2],
      draw(c, i) {
        tabPage(c, 3);
        box(c, 6, 18, 228, 128, 'plain');
        rows.forEach(([label, val], k) => {
          const y = 30 + k * step;
          if (k === i) text(c, '▶', 14, y + 1, { color: '#e04848' });
          ink(c, label, 24, y);
          ink(c, k < settings.length ? `◀ ${val()} ▶` : `${val()} ▶`, 222, y, { align: 'right', color: '#3868b0' });
        });
        hint(c, i < settings.length ? '◀▶ CHANGE   MENU: TABS   B: BACK' : 'A: OK   MENU: TABS   B: BACK');
      },
    });
    // left and right change the setting here, so only the menu button, a tap on a tab, or B leave this tab
    const go = tabMove(r, 3, false);
    if (go !== null) {
      G.onChange();
      return go;
    }
    if (cur >= settings.length) {
      await actions[cur - settings.length]![2]();
      continue;
    }
    if (r === -10) settings[cur]![2](-1);
    else if (r === -11 || r >= 0) settings[cur]![2](1);
    uiOpts.textSpeed = o.text;
    sfx('move');
    window.dispatchEvent(new Event('nx-options'));
  }
}

/**
 * Fun numbers for this whole save slot, not per Nixie: battles, knockouts, the biggest hit, damage both ways, coins,
 * steps, and the move you play most (src/game/records.ts counts them).
 */
async function statsTab(): Promise<TabGo> {
  for (;;) {
    const r = await pickScreen({
      count: 1,
      lr: true,
      menuCode: NEXT_TAB,
      taps: tabTaps(),
      draw(c) {
        tabPage(c, 4);
        box(c, 2, 16, 236, 132, 'warm');
        STAT_COLUMNS.forEach((col, k) => {
          const x = 10 + k * 116;
          col.forEach(([label, key], row) => {
            const y = 20 + row * 8;
            const v = statValue(key);
            tiny(c, label, x, y, '#806040');
            tiny(c, grouped(v), x + 106, y, v ? '#283040' : '#b0a080', 'right');
          });
        });
        rect(c, 10, 138, 220, 1, '#e0c898');
        const fav = favouriteMove();
        const name = fav ? MOVES[fav.id]!.name.toUpperCase() : '';
        tiny(c, fav ? `FAVOURITE MOVE: ${name} (${grouped(fav.n)} TIME${fav.n === 1 ? '' : 'S'})` : 'FAVOURITE MOVE: NONE YET. GO AND PLAY ONE.', 120, 141, '#3868b0', 'center');
        hint(c, `${G.save.name.toUpperCase()}   ◀▶ TABS   B: BACK`);
      },
    });
    const go = tabMove(r, 4);
    if (go !== null) return go;
  }
}

/**
 * Nuzlocke saves only: every area with wild Nixies, in the order you travel, and what became of the first Nixie you
 * met there: befriended (and whether it has since died), fainted, or got away.
 */
async function nuzTab(): Promise<TabGo> {
  const s = G.save;
  const areas = wildAreas(!!s.soul);
  for (;;) {
    const r = await pickScreen({
      count: 1,
      lr: true,
      menuCode: NEXT_TAB,
      taps: tabTaps(),
      draw(c) {
        tabPage(c, 5);
        box(c, 2, 16, 236, 132, 'warm');
        tiny(c, 'AREA', 10, 20, '#a08060');
        tiny(c, 'FIRST NIXIE MET', 98, 20, '#a08060');
        tiny(c, 'WHAT HAPPENED', 230, 20, '#a08060', 'right');
        areas.forEach((a, k) => {
          // (a Soullocke has two more areas, the towns with tall grass: a little closer together, to fit)
          const y = 28 + k * (areas.length > 15 ? 7 : 8);
          const name = areaName(a);
          const got = s.areas[a];
          tiny(c, name.toUpperCase(), 10, y, '#283040');
          if (!got) {
            // Soullocke: the partner's chance here was lost, so there is none for you
            const closed = !!s.soul && (s.soul.theirs[a] === 'dead' || s.soul.theirs[a] === 'lost');
            tiny(c, '-', 98, y, '#b0a080');
            tiny(c, closed ? 'LOST FOR BOTH' : 'NOT YET', 230, y, closed ? '#c03030' : '#b0a080', 'right');
            return;
          }
          tiny(c, species(got.sp).name.toUpperCase(), 98, y, '#283040');
          // by the Nixie itself, which may have grown into something else since
          const died = got.how === 'befriended' && !!got.uid && (s.fallen.some((f) => f.uid === got.uid) || [...s.party, ...s.pen].some((n) => n.dead && n.uid === got.uid));
          // Soullocke: let go because the partner's chance here was lost, or still waiting for the partner's
          const gone = got.how === 'befriended' && !died && !!s.soul?.gone[a];
          const waits = got.how === 'befriended' && !died && !gone && !!s.soul && s.soul.theirs[a] !== 'has';
          const [what, col] = died ? ['BEFRIENDED, DIED', '#806040'] : gone ? ['LET GO', '#7080a0'] : waits ? ['BEFRIENDED, WAITING', '#3868b0'] : got.how === 'befriended' ? ['BEFRIENDED', '#2c8a40'] : got.how === 'fainted' ? ['FAINTED', '#c03030'] : ['GOT AWAY', '#7080a0'];
          tiny(c, what, 230, y, col, 'right');
        });
        const alive = [...s.party, ...s.pen].filter((n) => !n.dead).length;
        hint(c, `FALLEN: ${s.fallen.length + [...s.party, ...s.pen].filter((n) => n.dead).length}   STILL GOING: ${alive}   ◀▶ TABS   B: BACK`);
      },
    });
    const go = tabMove(r, 5);
    if (go !== null) return go;
  }
}
