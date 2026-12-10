// The pause menu's Map (2026-12-06): the Greater Fernwick Area, a cursor you move from place to place with the arrows,
// and for each place the wild Nixies of each light. One you have never seen is a grey dot, one you have seen is its
// shadow, one you have befriended is itself, with its name. So you can tell what is still out there, and when.
// With the Teleporter (2026-12-09) it also takes you places: opened from the Bag, A on a town whose Care Club you
// have been to goes to that Care Club's front door, and Dozewater to Mom's (every other place is greyed out); opened
// from the pause menu, MENU
// on such a town does it. Neither inside the League (scenes/travel.ts).
import { flatSprite, nixieIcon } from '../art/sprites';
import { species } from '../data/species';
import { sfx } from '../engine/audio';
import { pop, push, type Layer } from '../engine/core';
import { H, W, box, ink, lit, panel, rect, text, tiny, type Ctx } from '../engine/gfx';
import { TINY, measure } from '../engine/font';
import { Input } from '../engine/input';
import { hint } from '../engine/ui';
import { BANDS, BAND_NAME, bandAt, type Band } from '../game/clock';
import { G, have } from '../game/state';
import { REGION, areaKinds, areaWilds, type AreaWild } from '../world/habitat';
import { areaName } from '../world/rules';
import { REGION_H, REGION_W, drawPlace, drawRegion, ground, placeAt } from './regionmap';
import { HOME_TOWN, inLeague, teleportable, travel } from './travel';

/** where the map sits on the screen, and the panel beside it */
const MX = 4;
const MY = 18;
const PX = 138;

const KIND_NAME = { town: 'TOWN', route: 'ROUTE', cave: 'CAVE' } as const;

/** how far through a place you are: kinds seen and befriended, of all its kinds in every light */
export function areaProgress(area: string): { kinds: number; seen: number; tamed: number } {
  const kinds = areaKinds(area);
  return {
    kinds: kinds.length,
    seen: kinds.filter((sp) => G.save.seen.includes(sp) || G.save.caught.includes(sp)).length,
    tamed: kinds.filter((sp) => G.save.caught.includes(sp)).length,
  };
}

/** the place nearest the cursor in the direction pressed (dx, dy on screen), or null if there is none that way */
export function stepFrom(area: string, dx: number, dy: number): string | null {
  const [x0, y0] = placeAt(area);
  let best: string | null = null;
  let bestV = Infinity;
  for (const id of Object.keys(REGION)) {
    if (id === area) continue;
    const [x, y] = placeAt(id);
    const along = (x - x0) * dx + (y - y0) * dy;
    if (along <= 0) continue;
    const across = Math.abs((x - x0) * dy - (y - y0) * dx);
    const v = along + across * 2.5;
    if (v < bestV) {
      bestV = v;
      best = id;
    }
  }
  return best;
}

/** the place a tap landed on, if any */
function tapped(x: number, y: number): string | null {
  for (const id of Object.keys(REGION)) {
    const [px, py] = placeAt(id);
    if (Math.abs(MX + px - x) <= 9 && Math.abs(MY + py - y) <= 6) return id;
  }
  return null;
}

/**
 * The pause menu's Map; `here` is the place you are standing in. `teleport`: opened by the Teleporter, to pick a
 * Care Club to go to (only those you have been to can be picked).
 */
export function worldMap(here: string | null, teleport = false): Promise<void> {
  return new Promise((done) => {
    let cur = here && REGION[here] ? here : 'dozewater';
    // the pause menu's Map can teleport too once you have the Teleporter (MENU on a town you can go to)
    const canGo = (): boolean => (teleport || (have('teleporter') > 0 && !inLeague(G.save.map))) && teleportable(cur);
    const go = (): void => {
      travel.pending = { care: cur };
      sfx('select');
      close();
    };
    let t = 0;
    /** the place whose Nixies are open, and which light */
    let open: string | null = null;
    let band: Band = bandAt(G.save.time ?? 0);
    const close = (): void => {
      pop(layer);
      done();
    };
    const look = (area: string): void => {
      cur = area;
      open = area;
      band = bandAt(G.save.time ?? 0);
      sfx('select');
    };
    const layer: Layer & { kind: string; place: () => string; zone: () => string | null; light: () => Band } = {
      opaque: true,
      kind: 'map',
      place: () => cur,
      zone: () => open,
      light: () => band,
      update(dt, top) {
        t += dt;
        if (!top) return;
        const tap = Input.tap();
        if (open) {
          const turn = (d: number): void => {
            band = BANDS[(BANDS.indexOf(band) + d + BANDS.length) % BANDS.length]!;
            sfx('move');
          };
          if (Input.rep('left')) turn(-1);
          else if (Input.rep('right')) turn(1);
          else if (tap && tap.y >= 16 && tap.y < 28) {
            Input.eatTap();
            const k = Math.min(BANDS.length - 1, Math.floor((tap.x - 4) / 78));
            if (k >= 0 && BANDS[k] !== band) {
              band = BANDS[k]!;
              sfx('move');
            }
          } else if (Input.hit('b') || Input.hit('a') || (tap && tap.y >= H - 10)) {
            Input.eat();
            sfx('back');
            open = null;
          }
          return;
        }
        const dirs: [Parameters<typeof Input.rep>[0], number, number][] = [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]];
        for (const [b, dx, dy] of dirs) {
          if (!Input.rep(b)) continue;
          const to = stepFrom(cur, dx, dy);
          if (to) {
            cur = to;
            sfx('move');
          }
          return;
        }
        if (tap) {
          const at = tapped(tap.x, tap.y);
          if (at) {
            Input.eatTap();
            if (at === cur) {
              if (!teleport) look(at);
              else if (canGo()) go();
              else sfx('nope');
            }
            else {
              cur = at;
              sfx('move');
            }
            return;
          }
          if (tap.x >= PX && tap.y >= MY && tap.y < H - 10) {
            Input.eatTap();
            if (teleport) {
              if (canGo()) go();
              else sfx('nope');
            } else look(cur);
            return;
          }
          if (tap.y >= H - 10) {
            Input.eatTap();
            sfx('back');
            return close();
          }
        }
        if (teleport && (Input.hit('a') || Input.hit('menu'))) {
          // the Teleporter: A picks where to go, and only a Care Club you have been to can be picked
          Input.eat();
          if (canGo()) go();
          else sfx('nope');
        } else if (Input.hit('a')) {
          Input.eat();
          look(cur);
        } else if (Input.hit('menu') && canGo()) {
          Input.eat();
          go();
        } else if (Input.hit('b') || Input.hit('menu')) {
          Input.eat();
          sfx('back');
          close();
        }
      },
      draw(c) {
        if (open) drawZone(c, open, band, t);
        else if (teleport) drawTeleport(c, cur, here, t);
        else drawMap(c, cur, here, t, canGo());
      },
    };
    push(layer);
  });
}

/** the Map, opened by the Teleporter: every place but the Care Clubs you have been to greyed out */
function drawTeleport(c: Ctx, cur: string, here: string | null, t: number): void {
  rect(c, 0, 0, W, H, '#283848');
  lit(c, 'TELEPORTER', 6, 3);
  drawRegion(c, MX, MY, { flash: [], here, t, found: false });
  // everything dimmed, then the Care Clubs you can go to drawn again on top, lit
  rect(c, MX, MY, REGION_W, REGION_H, '#283848b0');
  for (const id of Object.keys(REGION)) {
    if (!teleportable(id)) continue;
    const [px, py] = placeAt(id);
    rect(c, MX + px - 12, MY + py - 7, 25, 15, '#f8d040');
    rect(c, MX + px - 11, MY + py - 6, 23, 13, ground(id));
    drawPlace(c, id, MX, MY);
  }
  cursor(c, cur, t);
  box(c, PX, MY, W - PX - 4, 128, 'plain');
  const p = REGION[cur]!;
  tiny(c, KIND_NAME[p.kind], PX + 8, MY + 7, '#808890');
  ink(c, fit(areaName(cur), 84), PX + 8, MY + 15);
  if (teleportable(cur)) {
    tiny(c, 'TO THE FRONT DOOR', PX + 8, MY + 34, '#606878');
    tiny(c, cur === HOME_TOWN ? 'OF MOM\'S HOUSE.' : 'OF ITS CARE CLUB.', PX + 8, MY + 42, '#606878');
    tiny(c, 'A: GO', PX + 8, MY + 114, '#3868b0');
  } else {
    tiny(c, p.kind === 'town' ? 'YOU HAVE NOT BEEN' : 'NO CARE CLUB HERE.', PX + 8, MY + 34, '#a0a0a8');
    if (p.kind === 'town') tiny(c, 'TO A CARE CLUB HERE.', PX + 8, MY + 42, '#a0a0a8');
  }
  hint(c, 'ARROWS: MOVE   A: TELEPORT   B: BACK');
}

/** the cursor: a frame round the place, white and yellow by turns */
function cursor(c: Ctx, cur: string, t: number): void {
  const [cx, cy] = placeAt(cur);
  const col = Math.floor(t / 300) % 2 === 0 ? '#ffffff' : '#f8d040';
  const x = MX + cx - 7;
  const y = MY + cy - 7;
  rect(c, x - 1, y - 1, 17, 17, '#282030');
  rect(c, x, y, 15, 15, col);
  rect(c, x + 2, y + 2, 11, 11, '#282030');
  drawPlace(c, cur, MX, MY);
}

function drawMap(c: Ctx, cur: string, here: string | null, t: number, canGo = false): void {
  rect(c, 0, 0, W, H, '#283848');
  lit(c, 'MAP', 6, 3);
  const now = G.save.time ?? 0;
  tiny(c, BAND_NAME[bandAt(now)].toUpperCase(), W - 6, 5, '#d8e0f0', 'right');
  drawRegion(c, MX, MY, { flash: [], here, t, found: false });
  cursor(c, cur, t);
  box(c, PX, MY, W - PX - 4, 128, 'plain');
  const p = REGION[cur]!;
  tiny(c, KIND_NAME[p.kind], PX + 8, MY + 7, '#808890');
  ink(c, fit(areaName(cur), 84), PX + 8, MY + 15);
  const pr = areaProgress(cur);
  if (!pr.kinds) {
    tiny(c, 'NO WILD NIXIES HERE.', PX + 8, MY + 34, '#606878');
  } else {
    tiny(c, 'WILD NIXIES', PX + 8, MY + 34, '#606878');
    tiny(c, String(pr.kinds), PX + 86, MY + 34, '#283040', 'right');
    tiny(c, 'SEEN', PX + 8, MY + 44, '#606878');
    tiny(c, `${pr.seen}/${pr.kinds}`, PX + 86, MY + 44, '#283040', 'right');
    tiny(c, 'BEFRIENDED', PX + 8, MY + 54, '#606878');
    tiny(c, `${pr.tamed}/${pr.kinds}`, PX + 86, MY + 54, pr.tamed === pr.kinds ? '#20a050' : '#283040', 'right');
    // a dot for each kind: grey unseen, dark seen, its colour once befriended
    const kinds = areaKinds(cur);
    kinds.forEach((sp, k) => {
      const x = PX + 8 + (k % 8) * 10;
      const y = MY + 66 + Math.floor(k / 8) * 10;
      const tamed = G.save.caught.includes(sp);
      const seen = tamed || G.save.seen.includes(sp);
      rect(c, x, y, 7, 7, tamed ? '#20a050' : seen ? '#505868' : '#c8ccd4');
      if (tamed) rect(c, x + 1, y + 1, 5, 5, '#58d080');
    });
    if (pr.tamed === pr.kinds) text(c, '★ ALL FRIENDS', PX + 8, MY + 92, { color: '#c08010' });
    tiny(c, 'A: SEE THEM', PX + 8, MY + 114, '#3868b0');
  }
  hint(c, canGo ? 'ARROWS: MOVE   A: NIXIES   MENU: TELEPORT   B: BACK' : 'ARROWS: MOVE   A: NIXIES   B: BACK');
}

/** the tabs, a slot for each Nixie, and how many you know */
function drawZone(c: Ctx, area: string, band: Band, t: number): void {
  rect(c, 0, 0, W, H, '#3a6ea5');
  for (let y = 0; y < H; y += 8) rect(c, 0, y, W, 1, '#2c5888');
  rect(c, 0, 0, W, 14, '#283848');
  lit(c, fit(areaName(area), 140), 6, 3);
  const pr = areaProgress(area);
  if (pr.kinds) tiny(c, `SEEN ${pr.seen}/${pr.kinds}  FRIENDS ${pr.tamed}/${pr.kinds}`, W - 6, 5, '#d8e0f0', 'right');
  BANDS.forEach((b, k) => {
    const x = 4 + k * 78;
    const on = b === band;
    panel(c, x, 16, 74, 12, on ? '#f8f8f8' : '#5880b0', on ? '#404858' : '#284878');
    tiny(c, BAND_NAME[b].toUpperCase(), x + 37, 19, on ? '#283040' : '#d8e0f0', 'center');
  });
  const list = areaWilds(area)[band];
  if (!list.length) {
    box(c, 20, 56, 200, 40, 'plain');
    ink(c, pr.kinds ? 'Nothing comes out then.' : 'No wild Nixies live here.', 120, 70, { align: 'center' });
  }
  const frame = Math.floor(t / 400) % 2;
  const cave = REGION[area]?.kind === 'cave';
  list.forEach((w, k) => slot(c, w, 4 + (k % 4) * 58, 31 + Math.floor(k / 4) * 54, frame, cave));
  hint(c, '◀▶ TIME OF DAY   B: BACK');
  // the key to the colour beside each Nixie: where you find it
  let kx = W - 4;
  for (const [label, col] of [['WATER', WHERE_COL.water], [cave ? 'CAVE' : 'GRASS', cave ? WHERE_COL.cave : WHERE_COL.grass]] as const) {
    kx -= measure(label, TINY);
    tiny(c, label, kx, H - 7, '#d8e0f0');
    kx -= 8;
    rect(c, kx, H - 7, 5, 5, col);
    kx -= 8;
  }
}

/** the colour beside a Nixie on the Map: where it is found */
export const WHERE_COL = { grass: '#48b048', water: '#3888e8', cave: '#a08868' } as const;

function slot(c: Ctx, w: AreaWild, x: number, y: number, frame: number, cave: boolean): void {
  const tamed = G.save.caught.includes(w.sp);
  const seen = tamed || G.save.seen.includes(w.sp);
  panel(c, x, y, 56, 52, '#f8f8f8', '#404858');
  // where it is found: green in the tall grass, blue on the water, stone in a cave
  const col = w.water ? WHERE_COL.water : cave ? WHERE_COL.cave : WHERE_COL.grass;
  rect(c, x + 3, y + 3, 7, 7, '#404858');
  rect(c, x + 4, y + 4, 5, 5, col);
  if (tamed) c.drawImage(nixieIcon(w.sp, false, frame), x + 12, y + 1);
  else if (seen) c.drawImage(flatSprite(nixieIcon(w.sp), '#485060', `i${w.sp}`), x + 12, y + 1);
  else {
    // never seen: a grey dot where it would be
    rect(c, x + 25, y + 13, 6, 8, '#b8bcc4');
    rect(c, x + 24, y + 14, 8, 6, '#b8bcc4');
  }
  tiny(c, tamed ? fitTiny(species(w.sp).name.toUpperCase(), 52) : '???', x + 28, y + 36, tamed ? '#283040' : '#808890', 'center');
  // (SUPER RARE leaves no room for WATER: the blue square beside it says so)
  const tags = w.extra ? 'SUPER RARE' : [w.rare ? 'RARE' : '', w.water ? 'WATER' : ''].filter(Boolean).join(' ');
  if (tags) tiny(c, tags, x + 28, y + 44, w.extra ? '#c040c0' : w.rare ? '#c03030' : '#3868b0', 'center');
}

/** a place name that fits: shortened with a full stop if it must be */
function fit(s: string, width: number): string {
  if (measure(s) <= width) return s;
  let out = s;
  while (out.length > 1 && measure(`${out}.`) > width) out = out.slice(0, -1);
  return `${out}.`;
}

function fitTiny(s: string, width: number): string {
  if (measure(s, TINY) <= width) return s;
  let out = s;
  while (out.length > 1 && measure(`${out}.`, TINY) > width) out = out.slice(0, -1);
  return `${out}.`;
}
