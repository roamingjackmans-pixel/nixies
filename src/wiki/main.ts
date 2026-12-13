// The Nixies wiki (wiki/index.html, served at /games/nixies/wiki/): one page, with hash links (#/nixie/ocelattle)
// so every page has an address and the back button works. Every fact comes from src/wiki/data.ts, which reads the
// game's own data; every sprite is drawn by the game's own art code. Nothing here reads or writes a save or an account.
import './wiki.css';
import { nixieIcon, nixieSprite } from '../art/sprites';
import { MAIN, rasterText, measure } from '../engine/font';
import {
  BANDS, BAND_HOURS, BAND_NAME, DEX_SECTIONS, GROUPS, ITEMS, KIND_NAME, MOVES, POCKETS, SPECIES, STAT_FULL, STAT_KEYS, STAT_LABEL, STYLES, STYLE_IDS,
  TAMER_KINDS, addictNote, beats, capOf, dexNoText, dexRows, eggInfo, effortText, evoLong, evoText, evolvesWith, family, familyOnly, fieldedBy,
  isStarter, itemSource, learnList, learnersOf, mapPlace, meetings, moveRow, moveRows, neighbours, nextSort, nixieBySlug, nixieSlug, placeById,
  placeLevels, placeMaps, placeWilds, places, rateText, sameEveryLight, sexText, slotMoves, sortRows, species, statRange, tamerById, tamerIn,
  tamers, tapeFor, tapesFor, TOP_STAT, movesAt,
  type Band, type DexRow, type Kind, type MoveRow, type Sort, type Species, type StyleId, type Tamer, type TamerKind, type WildEntry,
} from './data';
import type { BreedGroup, ItemDef } from '../game/types';
import { getMap } from '../world/maps';
import { GLITTER_ODDS } from '../game/calc';

// ------------------------------------------------------------------ building the page

type Kid = Node | string | number | null | undefined | false | Kid[];
type Attrs = Record<string, string | number | boolean | ((e: Event) => void) | undefined>;

/** an element: h('a', { href: '#/' }, 'Home') */
function h(tag: string, attrs?: Attrs | null, ...kids: Kid[]): HTMLElement {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === false) continue;
      if (typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'class') el.className = String(v);
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  add(el, kids);
  return el;
}
function add(el: Node, kids: Kid[]): void {
  for (const k of kids) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) add(el, k);
    else el.appendChild(typeof k === 'string' || typeof k === 'number' ? document.createTextNode(String(k)) : k);
  }
}
const link = (href: string, ...kids: Kid[]): HTMLElement => h('a', { href }, ...kids);

/** text in the game's pixel font, `scale` screen pixels to a font pixel; the words stay readable to search and screen readers */
const pixCache = new Map<string, HTMLCanvasElement>();
function pix(text: string, scale = 2, color = '#f8d040', shadow = '#283848'): HTMLElement {
  const key = `${scale}|${color}|${text}`;
  let src = pixCache.get(key);
  if (!src) {
    src = document.createElement('canvas');
    src.width = measure(text, MAIN) + 1;
    src.height = 10;
    const g = src.getContext('2d')!;
    g.fillStyle = shadow;
    rasterText(text, MAIN, (x, y) => g.fillRect(x + 1, y + 1, 1, 1));
    g.fillStyle = color;
    rasterText(text, MAIN, (x, y) => g.fillRect(x, y, 1, 1));
    pixCache.set(key, src);
  }
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  c.getContext('2d')!.drawImage(src, 0, 0);
  c.className = 'pix';
  c.style.width = `${src.width * scale}px`;
  c.style.height = `${src.height * scale}px`;
  c.setAttribute('aria-hidden', 'true');
  return h('span', { class: 'pixw' }, c, h('span', { class: 'sr' }, text));
}
const H1 = (text: string): HTMLElement => h('h1', { class: 'pixh' }, pix(text, innerWidth < 500 ? 2 : 3));
const H2 = (text: string): HTMLElement => h('h2', { class: 'pixh' }, pix(text, 2));

// ------------------------------------------------------------------ sprites, drawn when they come into view

const drawLater = new Map<Element, () => void>();
const queue: (() => void)[] = [];
let pumping = false;
function pump(): void {
  const t = performance.now();
  while (queue.length && performance.now() - t < 12) queue.shift()!();
  if (queue.length) requestAnimationFrame(pump);
  else pumping = false;
}
const seen = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      const draw = drawLater.get(e.target);
      drawLater.delete(e.target);
      if (draw) queue.push(draw);
    }
    if (queue.length && !pumping) {
      pumping = true;
      requestAnimationFrame(pump);
    }
  },
  { rootMargin: '400px 0px' },
);

interface SpriteOpt {
  icon?: boolean;
  glitter?: boolean;
  back?: boolean;
  /** screen pixels per sprite pixel */
  scale?: number;
}
/** the big sprites on a Nixie's page breathe, as they do in a battle: the game's two frames, half a second each */
let breathing = 0;
function breathe(): void {
  if (breathing) return;
  breathing = window.setInterval(() => {
    const live = document.querySelectorAll<HTMLCanvasElement>('canvas.breathe[data-drawn]');
    if (!live.length) {
      clearInterval(breathing);
      breathing = 0;
      return;
    }
    if (document.hidden) return;
    const frame = Math.floor(performance.now() / 500) % 2;
    for (const c of live) {
      const src = nixieSprite(Number(c.dataset.sp), { glitter: c.dataset.glitter === '1', back: c.dataset.back === '1', frame });
      const g = c.getContext('2d')!;
      g.clearRect(0, 0, c.width, c.height);
      g.drawImage(src, 0, 0);
    }
  }, 250);
}

/** a Nixie's sprite (64 px) or icon (32 px), drawn by the game's art code the first time it scrolls into view */
function sprite(sp: number, o: SpriteOpt & { breathe?: boolean } = {}): HTMLCanvasElement {
  const size = o.icon ? 32 : 64;
  const scale = o.scale ?? (o.icon ? 1 : 2);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  c.className = 'spr';
  c.style.width = c.style.height = `${size * scale}px`;
  c.setAttribute('role', 'img');
  c.setAttribute('aria-label', `${species(sp).name}${o.glitter ? ' (glittering)' : ''}${o.back ? ' from behind' : ''}`);
  drawLater.set(c, () => {
    const src = o.icon ? nixieIcon(sp, !!o.glitter) : nixieSprite(sp, { glitter: o.glitter, back: o.back });
    c.width = src.width;
    c.height = src.height;
    c.getContext('2d')!.drawImage(src, 0, 0);
    c.dataset.drawn = '1';
    if (o.breathe) breathe();
  });
  if (o.breathe) {
    c.classList.add('breathe');
    Object.assign(c.dataset, { sp: String(sp), glitter: o.glitter ? '1' : '0', back: o.back ? '1' : '0' });
  }
  seen.observe(c);
  return c;
}

// ------------------------------------------------------------------ work that can wait a frame

/**
 * The slow parts of a page (where a Nixie lives needs every map in the game built: a few dozen milliseconds the first
 * time, more on a slow phone) are filled in just after the page is first shown, so its name and sprites come first.
 * The page's main element gets data-ready once they are in.
 */
const deferred: (() => void)[] = [];
function later(fn: () => void): void {
  deferred.push(fn);
}
function runLater(): void {
  const page = mainEl.dataset.page;
  const go = (): void => {
    if (mainEl.dataset.page !== page) return;
    for (const fn of deferred.splice(0)) fn();
    mainEl.dataset.ready = '1';
  };
  if (!deferred.length) return go();
  requestAnimationFrame(() => setTimeout(go, 0));
}

/** once the first page is up, everything the other pages and the search need is worked out while nothing is happening */
function warmUp(): void {
  const idle = (fn: () => void): void => void ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 300));
  idle(() => {
    meetings(1);
    idle(() => {
      tamers();
      itemSource('snack');
      idle(() => void searchIndex());
    });
  });
}

// ------------------------------------------------------------------ small pieces used everywhere

const nixieHref = (s: Species): string => `#/nixie/${encodeURIComponent(nixieSlug(s))}`;
const nixieLink = (sp: number): HTMLElement => link(nixieHref(species(sp)), species(sp).name);
const moveLink = (id: string): HTMLElement => link(`#/move/${id}`, MOVES[id]?.name ?? id);
const placeLink = (id: string): HTMLElement => link(`#/place/${id}`, placeById(id)?.name ?? getMap(id).name);
const itemLink = (id: string): HTMLElement => link(`#/item/${id}`, itemName(id));
const tamerLink = (id: string): HTMLElement => link(`#/tamer/${id}`, tamerById(id)?.t.name ?? id);
const itemName = (id: string): string => {
  const it = ITEMS[id];
  if (!it) return id;
  return it.move ? `${it.name}: ${MOVES[it.move]!.name}` : it.name;
};

function styleChip(st: StyleId | 'any'): HTMLElement {
  if (st === 'any') return h('span', { class: 'chip', style: 'background:#58708c' }, 'Any');
  const d = STYLES[st];
  return h('a', { class: 'chip', href: `#/style/${st}`, style: `background:${d.color[0]};border-color:${d.color[1]}` }, d.name);
}
const kindChip = (k: Kind): HTMLElement => h('span', { class: `chip k-${k}`, title: KIND_NAME[k] }, k);
const pct = (v: number): string => (v >= 0.995 ? '100%' : v < 0.01 ? `${(v * 100).toFixed(1)}%` : `${Math.round(v * 100)}%`);
const levels = (lo: number, hi: number): string => (lo === hi ? `Lv ${lo}` : `Lv ${lo}-${hi}`);
const accText = (r: MoveRow): string => (r.kind === 'UTL' && r.acc === 100 ? '-' : r.acc > 100 ? 'Sure' : `${r.acc}%`);

/** a Nixie's icon and name, linked, for tables */
function who(sp: number, ...more: Kid[]): HTMLElement {
  return h('td', null, h('span', { class: 'who' }, link(nixieHref(species(sp)), sprite(sp, { icon: true })), nixieLink(sp), more));
}

// ------------------------------------------------------------------ sortable tables

export interface Col<T> {
  key: string;
  label: string;
  title?: string;
  num?: boolean;
  /** sortable by this value */
  get?: (r: T) => number | string;
  cell: (r: T) => Kid;
  cls?: string;
}

/** remembered while the page is open, so the back button comes back to the table as it was */
const sorts = new Map<string, Sort | null>();

/**
 * A table whose headers sort it: a click sorts ascending, a second descending, a third goes back to the table's own
 * order. `rows` is a function so filters can change what is in it (call the returned `refresh`).
 */
function sortable<T>(id: string, rows: () => T[], cols: Col<T>[], o: { sticky?: boolean; section?: (prev: T | undefined, r: T) => HTMLElement | null; rowHref?: (r: T) => string } = {}): { el: HTMLElement; refresh: () => void } {
  const thead = h('thead');
  const tbody = h('tbody');
  const wrap = h('div', { class: `tw${o.sticky ? ' sticky1' : ''}` }, h('table', { 'data-table': id }, thead, tbody));
  const ths = cols.map((c) =>
    h('th', {
      class: [c.num ? 'n' : '', c.get ? 'sort' : ''].filter(Boolean).join(' '), title: c.title, 'data-key': c.key, scope: 'col',
      tabindex: c.get ? 0 : undefined,
      onclick: c.get ? () => { sorts.set(id, nextSort(sorts.get(id) ?? null, c.key)); refresh(); } : undefined,
      onkeydown: c.get ? (e: Event) => { if ((e as KeyboardEvent).key === 'Enter') { sorts.set(id, nextSort(sorts.get(id) ?? null, c.key)); refresh(); } } : undefined,
    }, c.label),
  );
  thead.appendChild(h('tr', null, ths));
  const refresh = (): void => {
    const sort = sorts.get(id) ?? null;
    ths.forEach((th, i) => {
      th.classList.toggle('asc', sort?.key === cols[i]!.key && sort.dir === 'asc');
      th.classList.toggle('desc', sort?.key === cols[i]!.key && sort.dir === 'desc');
      th.setAttribute('aria-sort', sort?.key === cols[i]!.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none');
    });
    const list = sortRows(rows(), sort, (r, key) => cols.find((c) => c.key === key)!.get!(r));
    const frag = document.createDocumentFragment();
    let prev: T | undefined;
    for (const r of list) {
      if (!sort && o.section) {
        const sec = o.section(prev, r);
        if (sec) frag.appendChild(sec);
      }
      const tr = h('tr', null, cols.map((c) => {
        const v = c.cell(r);
        return v instanceof HTMLElement && v.tagName === 'TD' ? v : h('td', { class: [c.num ? 'n' : '', c.cls ?? ''].join(' ').trim() || undefined }, v);
      }));
      frag.appendChild(tr);
      prev = r;
    }
    tbody.replaceChildren(frag);
  };
  refresh();
  return { el: wrap, refresh };
}

function seg<V extends string>(options: [V, string][], cur: V, pick: (v: V) => void): HTMLElement {
  const box = h('div', { class: 'seg', role: 'group' });
  for (const [v, label] of options) {
    box.appendChild(h('button', {
      class: v === cur ? 'on' : undefined, type: 'button', 'aria-pressed': String(v === cur), 'data-v': v,
      onclick: () => {
        for (const b of box.querySelectorAll('button')) {
          b.classList.toggle('on', b.dataset.v === v);
          b.setAttribute('aria-pressed', String(b.dataset.v === v));
        }
        pick(v);
      },
    }, label));
  }
  return box;
}

function styleSelect(cur: string, pick: (v: string) => void, withAny = false): HTMLElement {
  const s = h('select', { 'aria-label': 'Playstyle', onchange: (e: Event) => pick((e.target as HTMLSelectElement).value) },
    h('option', { value: '' }, 'Every playstyle'),
    withAny ? h('option', { value: 'any' }, 'Any style (anyone learns)') : null,
    STYLE_IDS.map((st) => h('option', { value: st }, STYLES[st].name)));
  (s as HTMLSelectElement).value = cur;
  return s;
}

/** filters the tables remember while the page is open */
const filters = { dexText: '', dexStyle: '', moveText: '', moveStyle: '', moveKind: 'all' as 'all' | Kind, itemPocket: 'all' };

// ------------------------------------------------------------------ the pages

interface Page {
  title: string;
  nav: string;
  body: Kid;
}

/** the Nixie list */
function dexPage(): Page {
  const all = dexRows();
  const statCol = (k: (typeof STAT_KEYS)[number] | 'total' | 'con'): Col<DexRow> => ({
    key: k, label: STAT_LABEL[k], title: k === 'total' ? 'Base stat total' : k === 'con' ? 'Constitution' : STAT_FULL[k], num: true,
    get: (r) => r[k], cell: (r) => (k === 'total' ? h('b', null, r[k]) : r[k]),
  });
  const secOf = new Map(DEX_SECTIONS.flatMap((d) => d.ids.map((id) => [id, d])));
  const t = sortable<DexRow>('dex', () => {
    const q = filters.dexText.trim().toLowerCase();
    return all.filter((r) => (!q || r.name.toLowerCase().includes(q) || String(r.no).padStart(3, '0').includes(q)) && (!filters.dexStyle || r.style === filters.dexStyle));
  }, [
    { key: 'no', label: 'No.', num: true, get: (r) => r.no, cell: (r) => h('span', { class: 'no' }, dexNoText(r.id)) },
    { key: 'name', label: 'Nixie', get: (r) => r.name, cell: (r) => who(r.id) },
    { key: 'style', label: 'Style', get: (r) => STYLES[r.style].name, cell: (r) => styleChip(r.style) },
    statCol('hp'), statCol('atk'), statCol('def'), statCol('spa'), statCol('spd'), statCol('spe'), statCol('total'), statCol('con'),
  ], {
    sticky: true,
    section: (prev, r) => {
      const d = secOf.get(r.id)!;
      if (prev && secOf.get(prev.id) === d) return null;
      return h('tr', { class: 'secrow' }, h('td', { colspan: 12, style: `border-left-color:${d.color}` }, d.name));
    },
  });
  const count = h('span', { class: 'count' });
  const recount = (): void => {
    t.refresh();
    count.textContent = `${t.el.querySelectorAll('tbody tr:not(.secrow)').length} of ${all.length}`;
  };
  recount();
  const search = h('input', { type: 'search', placeholder: 'Find a Nixie by name or number', 'aria-label': 'Find a Nixie', value: filters.dexText, oninput: (e: Event) => { filters.dexText = (e.target as HTMLInputElement).value; recount(); } });
  return {
    title: 'Nixies', nav: 'dex',
    body: [
      H1('All 253 Nixies'),
      h('p', { class: 'sub' }, 'In Nixipedia order, the same numbers the game shows. Click a column to sort it (again to flip it, a third time for Nixipedia order). Click a Nixie for everything about it.'),
      h('div', { class: 'toolbar' }, search, styleSelect(filters.dexStyle, (v) => { filters.dexStyle = v; recount(); }), count),
      t.el,
    ],
  };
}

/** a Nixie's page */
function nixiePage(s: Species): Page {
  const fam = family(s);
  const rowIdx = dexRows().findIndex((r) => r.id === s.id);
  const rows = dexRows();
  const prev = rows[rowIdx - 1];
  const next = rows[rowIdx + 1];
  const st = STYLES[s.style];

  // ---- sprites: front, glittering, and a button to turn them round
  const frames = h('div', { class: 'showcase' });
  const scale = innerWidth < 500 ? 2 : 3;
  let back = false;
  const drawFrames = (): void => {
    frames.replaceChildren(
      h('div', { class: 'frame' }, sprite(s.id, { scale, back, breathe: true }), h('div', { class: 'cap' }, back ? 'Normal, from behind' : 'Normal')),
      h('div', { class: 'frame gl' }, sprite(s.id, { scale, glitter: true, back, breathe: true }), h('div', { class: 'cap' }, back ? 'Glittering, from behind' : `Glittering (1 in ${GLITTER_ODDS})`)),
    );
  };
  drawFrames();
  const turn = h('button', { class: 'toggle', type: 'button', onclick: () => { back = !back; turn.classList.toggle('on', back); turn.textContent = back ? 'Show the front' : 'Turn it round'; drawFrames(); } }, 'Turn it round');

  // ---- the facts
  const egg = eggInfo(s);
  const own = learnList(s).filter((x) => familyOnly(x.move));
  const facts: [string, Kid][] = [
    ['Playstyle', [styleChip(s.style), ' ', h('span', { class: 'muted' }, st.blurb)]],
    ['Strong against', beats(s.style).map((o, i) => [i ? ' ' : '', styleChip(o)])],
    ['Weak against', st.beatenBy.map((o, i) => [i ? ' ' : '', styleChip(o)])],
    ['Kind', `The ${s.kind} Nixie`],
    ['Family', s.stages === 1 ? 'Does not evolve' : `Stage ${s.stage} of ${s.stages}`],
    ['Evolves', s.evo ? [h('b', null, evoText(s.evo)), ' into ', nixieLink(s.evo.to), '.', s.evo.how === 'level' ? null : [' ', h('span', { class: 'muted' }, evoLong(s.evo))]] : s.stages > 1 ? 'Fully grown.' : 'Never.'],
    ['Base total', [h('b', null, s.base.reduce((a, b) => a + b, 0)), h('span', { class: 'muted' }, ` (Constitution ${s.con})`)]],
    ['Egg group', link(`#/group/${s.group}`, GROUPS[s.group].name)],
    ['Sex', sexText(s)],
    ['Eggs', egg ? `Hatches after ${egg.steps} steps, from an egg laid by a female of its family.` : s.group === 'unique' ? 'Cannot be bred.' : ['Hatches as ', nixieLink(fam[0]!.id), '.']],
    ['Befriending', rateText(s.rate)],
    ['Beating it gives', `${effortText(s)} effort`],
    ['Its own move', own.length ? own.map((x, i) => [i ? ', ' : '', moveLink(x.move), x.lv ? ` (level ${x.lv})` : '']) : 'None'],
  ];
  if (s.legendary) facts.splice(1, 0, ['Legendary', 'One of the Four Good Boys: one of a kind, neither sex.']);

  // ---- the family
  const chain = h('div', { class: 'chain' });
  fam.forEach((f, i) => {
    if (i) chain.appendChild(h('div', { class: 'arrow' }, evoText(fam[i - 1]!.evo!)));
    chain.appendChild(h('a', { class: `evo${f.id === s.id ? ' me' : ''}`, href: nixieHref(f) }, sprite(f.id, { scale: 1 }), h('b', null, f.name), h('span', { class: 'no' }, `#${dexNoText(f.id)}`)));
  });

  // ---- where: worked out from every map in the game, so it comes a moment after the rest (see later())
  const whereBox = h('div', null, h('p', { class: 'muted' }, 'Looking around the world...'));
  const byBox = h('div');
  later(() => {
    const meet = meetings(s.id);
    const howName: Record<string, string> = { wild: 'Tall grass', water: 'On the water', gift: 'A gift', legend: 'Waits for you', soul: 'Soullocke town grass' };
    const cave = (p: string): boolean => placeById(p)?.kind === 'cave';
    const whereRows = meet.map((m) => h('tr', null,
      h('td', null, placeLink(m.place)),
      h('td', null, m.how === 'wild' && cave(m.place) ? 'Cave floor' : howName[m.how], m.extra ? [' ', h('span', { class: 'tag extra' }, 'SUPER RARE')] : m.rare ? [' ', h('span', { class: 'tag rare' }, 'Rare')] : null),
      h('td', { class: 'n' }, levels(m.lo, m.hi)),
      BANDS.map((b) => h('td', { class: 'n' }, m.how === 'gift' || m.how === 'legend' ? 'Any time' : m.share[b] !== undefined ? pct(m.share[b]!) : h('span', { class: 'muted' }, '-'))),
    ));
    const giftNote = isStarter(s) && s.stage === 1 ? h('p', { class: 'note' }, 'A starter: Dr. Fennimore offers it in his lab at the start, and gives you the other two once you are Champion.') : null;
    const legendNote = s.legendary ? h('p', { class: 'note' }, 'It waits in that spot once you are Champion. Talk to it to battle it at level 60.') : null;
    const where: Kid = meet.length
      ? [h('div', { class: 'tw' }, h('table', { 'data-table': 'where' }, h('thead', null, h('tr', null, h('th', null, 'Place'), h('th', null, 'How'), h('th', { class: 'n' }, 'Levels'), BANDS.map((b) => h('th', { class: 'n', title: BAND_HOURS[b] }, BAND_NAME[b])))), h('tbody', null, whereRows))),
        meet.some((m) => m.how === 'wild' || m.how === 'water' || m.how === 'soul') && h('p', { class: 'note' }, 'Each share is of that place\'s wild Nixies in that light (the grass and the water each count on their own). Day is 9 AM to 5 PM, dawn and dusk 5 to 9, night 9 PM to 5 AM on the game\'s clock.'), giftNote, legendNote]
      : [h('p', null, s.stage > 1 ? ['Not met in the wild. Grow one up from ', nixieLink(s.id - 1), s.stage === 3 ? [' (or catch a ', nixieLink(s.id - 2), ')'] : null, '.'] : 'Not met in the wild.')];
    const by = fieldedBy(s.id);
    whereBox.replaceChildren();
    add(whereBox, [where]);
    if (by.length) byBox.replaceChildren(h('h3', null, 'Tamers who use it'), h('p', null, by.map((t, i) => [i ? ', ' : '', tamerLink(t.id), h('span', { class: 'muted' }, ` (${t.t.cls}, Lv ${t.t.team.filter((x) => x.sp === s.id).map((x) => x.lv).join('/')})`)])));
    if (meet.length) {
      lvInput.value = String(Math.min(...meet.map((m) => m.lo)));
      drawAt();
    }
  });

  // ---- stats
  const top = TOP_STAT;
  const statGrid = h('div', { class: 'stats' },
    h('span'), h('span'), h('span'), h('span', { class: 'hd' }, 'At level 50'), h('span', { class: 'hd lv100' }, 'At level 100'),
    STAT_KEYS.map((k, i) => {
      const v = s.base[i]!;
      const col = v < 40 ? '#e04848' : v < 60 ? '#f08838' : v < 80 ? '#f8d040' : v < 100 ? '#78c850' : v < 120 ? '#38b8a0' : '#58a0f8';
      const [lo50, hi50] = statRange(s, i, 50);
      const [lo100, hi100] = statRange(s, i, 100);
      return [h('span', { class: 'lab', title: STAT_FULL[k] }, STAT_LABEL[k]), h('span', { class: 'val' }, v),
        h('div', { class: 'bar' }, h('i', { style: `width:${Math.max(3, (v / top) * 100)}%;background:${col}` })),
        h('span', { class: 'rng' }, `${lo50}-${hi50}`), h('span', { class: 'rng lv100' }, `${lo100}-${hi100}`)];
    }),
  );

  // ---- moves
  const moveCols = (lvCol: boolean): Col<{ lv: number; move: string }>[] => [
    ...(lvCol ? [{ key: 'lv', label: 'Lv', num: true, get: (r: { lv: number }) => r.lv, cell: (r: { lv: number }) => (r.lv ? r.lv : h('span', { class: 'muted', title: 'Knows it when met' }, 'Start')) }] : []),
    ...moveColumns<{ lv: number; move: string }>((r) => moveRow(MOVES[r.move]!)),
  ];
  const learn = sortable(`learn${s.id}`, () => learnList(s), moveCols(true));
  // what a wild one (or a tamer's) brings at a level: the game's own pick of five
  const atBox = h('div', { class: 'atlv' });
  const lvInput = h('input', { type: 'number', min: 1, max: 100, value: s.stage > 1 ? fam[s.stage - 2]!.evo?.lv ?? 30 : 5, 'aria-label': 'Level', style: 'width:64px;padding:3px 6px;border-radius:6px;border:2px solid var(--line);background:var(--panel)', oninput: () => drawAt() }) as HTMLInputElement;
  const drawAt = (): void => {
    const lv = Math.max(1, Math.min(100, Math.round(Number(lvInput.value) || 1)));
    atBox.replaceChildren(...movesAt(s, lv).map((m) => h('span', null, kindChip(moveRow(MOVES[m]!).kind), ' ', moveLink(m))));
  };
  drawAt();
  const tapes = tapesFor(s).map((it) => ({ lv: 0, move: it.move!, tape: it.id }));
  const tapeTable = sortable(`tapes${s.id}`, () => tapes, [
    { key: 'tape', label: 'Mixtape', get: (r) => r.tape, cell: (r) => itemLink(r.tape) },
    ...moveColumns<{ lv: number; move: string; tape: string }>((r) => moveRow(MOVES[r.move]!)).filter((c) => c.key !== 'learners'),
  ]);

  return {
    title: s.name, nav: 'dex',
    body: [
      h('div', { class: 'prevnext' },
        prev ? h('a', { href: nixieHref(species(prev.id)), 'data-dir': 'prev' }, '← ', sprite(prev.id, { icon: true }), `#${dexNoText(prev.id)} ${prev.name}`) : h('span'),
        next ? h('a', { href: nixieHref(species(next.id)), 'data-dir': 'next' }, `${next.name} #${dexNoText(next.id)} `, sprite(next.id, { icon: true }), ' →') : h('span')),
      h('div', { class: 'head' }, pix(`#${dexNoText(s.id)}`, 2, '#c8d8e8'), H1(s.name), styleChip(s.style)),
      h('div', { class: 'grid2' },
        h('div', null, frames, h('div', { style: 'margin:8px 0' }, turn), h('blockquote', null, s.dex)),
        h('div', { class: 'panel' }, h('dl', { class: 'facts' }, facts.map(([k, v]) => [h('dt', null, k), h('dd', null, v)])))),
      H2('Family'), chain,
      H2('Where to find it'), whereBox, byBox,
      H2('Base stats'),
      h('div', { class: 'panel' }, statGrid, h('p', { class: 'note' }, 'The ranges run from no genes, no effort and a temperament against the stat, to perfect genes, full effort (252) and a temperament for it.')),
      H2('Moves it learns'),
      h('p', { class: 'sub' }, `Every form of the family learns the same moves. "Start" moves are the ones it knows when you meet it. In battle it brings five: its three newest attacks and two newest utilities.`),
      learn.el,
      h('div', { class: 'panel', style: 'margin-top:10px' }, h('div', { class: 'toolbar', style: 'margin:0 0 6px' }, h('b', null, 'A wild or tamer\'s one at level'), lvInput, h('span', { class: 'muted' }, 'brings:')), atBox),
      tapes.length ? [H2('Mixtapes it can learn'), h('p', { class: 'sub' }, `Any ${st.name} Nixie can learn its style's tapes, and every Nixie can learn the ones for any style.`), tapeTable.el] : null,
    ],
  };
}

/** the columns every move table shares */
function moveColumns<T>(row: (r: T) => MoveRow): Col<T>[] {
  return [
    { key: 'name', label: 'Move', get: (r) => row(r).name, cell: (r) => h('b', null, moveLink(row(r).id)) },
    { key: 'kind', label: 'Kind', get: (r) => row(r).kind, cell: (r) => kindChip(row(r).kind) },
    { key: 'style', label: 'Style', get: (r) => (row(r).style === 'any' ? 'Any' : STYLES[row(r).style as StyleId].name), cell: (r) => styleChip(row(r).style) },
    { key: 'pow', label: 'Dmg', title: 'Damage per hit: % of the attacking stat', num: true, get: (r) => row(r).pow, cell: (r) => (row(r).pow ? row(r).pow : '-') },
    { key: 'hits', label: 'Hits', num: true, get: (r) => row(r).hits, cell: (r) => (row(r).hits ? row(r).hits : '-') },
    { key: 'total', label: 'Total', title: 'Damage per hit x hits', num: true, get: (r) => row(r).total, cell: (r) => (row(r).total ? h('b', null, row(r).total) : '-') },
    { key: 'acc', label: 'Acc', title: 'Chance it lands', num: true, get: (r) => row(r).acc, cell: (r) => accText(row(r)) },
    { key: 'effect', label: 'What it does', cls: 'wrap', cell: (r) => row(r).more || (row(r).kind === 'UTL' ? row(r).text : h('span', { class: 'muted' }, 'A plain attack.')) },
  ];
}

/** every move */
function movesPage(): Page {
  const all = moveRows();
  const cols: Col<MoveRow>[] = [
    ...moveColumns<MoveRow>((r) => r).filter((c) => c.key !== 'effect'),
    { key: 'crit', label: 'Crit', title: 'Chance each hit is a critical hit', num: true, get: (r) => r.crit, cell: (r) => (r.kind === 'UTL' ? '-' : `${r.crit}%`) },
    { key: 'prio', label: 'Prio', title: 'Goes first (+) or last (-)', num: true, get: (r) => r.prio, cell: (r) => (r.prio ? (r.prio > 0 ? `+${r.prio}` : r.prio) : '') },
    { key: 'tier', label: 'Tier', title: '1 early game to 4 late game', num: true, get: (r) => r.tier, cell: (r) => r.tier },
    { key: 'learners', label: 'Nixies', title: 'How many Nixies learn it by growing up', num: true, get: (r) => r.learners, cell: (r) => r.learners || '' },
    { key: 'effect', label: 'What it does', cls: 'wrap', cell: (r) => r.more || (r.kind === 'UTL' ? r.text : h('span', { class: 'muted' }, 'A plain attack.')) },
  ];
  const t = sortable<MoveRow>('moves', () => {
    const q = filters.moveText.trim().toLowerCase();
    return all.filter((r) => (filters.moveKind === 'all' || r.kind === filters.moveKind) && (!filters.moveStyle || r.style === filters.moveStyle) && (!q || r.name.toLowerCase().includes(q) || r.text.toLowerCase().includes(q)));
  }, cols, { sticky: false });
  const count = h('span', { class: 'count' });
  const recount = (): void => {
    t.refresh();
    count.textContent = `${t.el.querySelectorAll('tbody tr').length} of ${all.length} moves`;
  };
  recount();
  return {
    title: 'Moves', nav: 'moves',
    body: [
      H1('Every move'),
      h('p', { class: 'sub' }, 'Damage is a share of the attacking stat (Attack for PHY, Sp. Atk for SPC) per hit; Total is damage per hit times hits. Click a column to sort it.'),
      h('div', { class: 'toolbar' },
        h('input', { type: 'search', placeholder: 'Find a move or an effect', 'aria-label': 'Find a move', value: filters.moveText, oninput: (e: Event) => { filters.moveText = (e.target as HTMLInputElement).value; recount(); } }),
        seg<'all' | Kind>([['all', 'All'], ['PHY', 'PHY'], ['SPC', 'SPC'], ['UTL', 'UTL']], filters.moveKind, (v) => { filters.moveKind = v; recount(); }),
        styleSelect(filters.moveStyle, (v) => { filters.moveStyle = v; recount(); }, true), count),
      t.el,
    ],
  };
}

/** a move's page */
function movePage(id: string): Page {
  const m = MOVES[id]!;
  const r = moveRow(m);
  const tape = tapeFor(id);
  const src = tape ? itemSource(tape.id) : null;
  const facts: [string, Kid][] = [
    ['Kind', [kindChip(r.kind), ' ', KIND_NAME[r.kind]]],
    ['Playstyle', r.style === 'any' ? 'Any: every Nixie can learn it' : styleChip(r.style)],
  ];
  if (r.kind !== 'UTL') {
    facts.push(['Damage per hit', `${r.pow}% of ${m.stat === 'def' ? 'Defense' : m.stat === 'spe' ? 'Speed' : m.stat === 'hp' ? 'max HP' : m.stat === 'thorns' ? 'Thorns' : r.kind === 'PHY' ? 'Attack' : 'Sp. Atk'}`]);
    facts.push(['Hits', m.growHits ? `${r.hits}, and one more each time it is played` : r.hits]);
    facts.push(['Total', h('b', null, `${r.total}%`)]);
    facts.push(['Critical hits', m.crit === 0 ? 'Never' : `${r.crit}% each hit`]);
  }
  facts.push(['Accuracy', m.sure ? 'Never misses' : `${m.acc ?? 100}%`]);
  if (m.prio) facts.push(['Priority', m.prio > 0 ? `+${m.prio}: goes first` : `${m.prio}: goes last`]);
  if (m.cost) facts.push(['Costs', `${m.cost}% of max HP`]);
  if (m.quick) facts.push(['Quick', 'Play one more move this turn']);
  if (m.exhaust) facts.push(['Once', 'Gone from the deck for the rest of the battle']);
  facts.push(['Tier', `${m.tier} of 4 (${['', 'early game', 'mid game', 'late game', 'end game'][m.tier]})`]);
  if (tape) facts.push(['Mixtape', [itemLink(tape.id), src?.shop ? ` sold by the ${src.shop.who} from ${src.shop.stamps} stamp${src.shop.stamps === 1 ? '' : 's'}${tape.price ? ` for $${tape.price}` : ''}` : '', src?.found.length ? [src.shop ? '; ' : ' ', 'found on ', src.found.map((f, i) => [i ? ', ' : '', placeLink(f.place)])] : '']]);

  const learners = learnersOf(id);
  const t = sortable(`learners${id}`, () => learners, [
    { key: 'no', label: 'No.', num: true, get: (x) => rowsNo(x.sp), cell: (x) => h('span', { class: 'no' }, dexNoText(x.sp)) },
    { key: 'name', label: 'Nixie', get: (x) => species(x.sp).name, cell: (x) => who(x.sp) },
    { key: 'style', label: 'Style', get: (x) => species(x.sp).style, cell: (x) => styleChip(species(x.sp).style) },
    { key: 'lv', label: 'Level', num: true, get: (x) => x.lv, cell: (x) => (x.lv ? x.lv : h('span', { class: 'muted', title: 'Knows it when met' }, 'Start')) },
  ], { sticky: true });
  return {
    title: m.name, nav: 'moves',
    body: [
      h('div', { class: 'head' }, H1(m.name), kindChip(r.kind), styleChip(r.style)),
      h('blockquote', null, r.text || 'Does nothing at all. Bold.'),
      h('div', { class: 'panel' }, h('dl', { class: 'facts' }, facts.map(([k, v]) => [h('dt', null, k), h('dd', null, v)]))),
      H2('Nixies that learn it'),
      learners.length ? [h('p', { class: 'sub' }, `${learners.length} Nixies learn it by growing up.${tape ? ` With the mixtape, ${r.style === 'any' ? 'every Nixie' : `every ${STYLES[r.style as StyleId].name} Nixie`} can.` : ''}`), t.el]
        : h('p', null, tape ? `No Nixie learns it by growing up: only from its mixtape, which ${r.style === 'any' ? 'every Nixie' : `every ${STYLES[r.style as StyleId].name} Nixie`} can learn.` : 'No Nixie learns it by growing up.'),
    ],
  };
}
const dexNo = new Map(dexRows().map((r) => [r.id, r.no]));
const rowsNo = (sp: number): number => dexNo.get(sp) ?? sp;

/** the region map, each place a link */
function regionMap(here?: string): HTMLElement {
  const ps = places();
  const maxX = Math.max(...ps.map((p) => p.x));
  const maxY = Math.max(...ps.map((p) => p.y));
  const grid = h('div', { class: 'region', style: `grid-template-columns:repeat(${maxX + 1},minmax(0,1fr))` });
  for (const p of ps) {
    grid.appendChild(h('a', { class: `${p.kind}${p.id === here ? ' here' : ''}`, href: `#/place/${p.id}`, style: `grid-column:${p.x + 1};grid-row:${maxY - p.y + 1}`, title: p.name }, p.name));
  }
  return grid;
}

/** every place */
function placesPage(): Page {
  const kinds: Record<string, string> = { town: 'Town', route: 'Route', cave: 'Cave' };
  const t = sortable('places', () => places().map((p, i) => ({ ...p, i, lv: placeLevels(p.id), kinds: new Set(BANDS.flatMap((b) => placeWilds(p.id)[b].map((e) => e.sp))).size, tamers: tamers().filter((x) => x.place === p.id && x.kind !== 'addict').length })), [
    { key: 'name', label: 'Place', get: (p) => p.i, cell: (p) => h('b', null, placeLink(p.id)) },
    { key: 'kind', label: 'Kind', get: (p) => p.kind, cell: (p) => kinds[p.kind] },
    { key: 'lv', label: 'Wild levels', num: true, get: (p) => p.lv?.[0] ?? 0, cell: (p) => (p.lv ? levels(p.lv[0], p.lv[1]) : '') },
    { key: 'kinds', label: 'Wild kinds', num: true, get: (p) => p.kinds, cell: (p) => p.kinds || '' },
    { key: 'tamers', label: 'Tamers', num: true, get: (p) => p.tamers, cell: (p) => p.tamers || '' },
  ]);
  return {
    title: 'Places', nav: 'places',
    body: [
      H1('The Greater Fernwick Area'),
      h('p', { class: 'sub' }, 'Every town, route and cave, in the order you travel. North is up. Click a place for its wild Nixies by the light, its tamers and its gift bags.'),
      h('div', { class: 'grid2' }, h('div', { class: 'panel' }, regionMap()), t.el),
    ],
  };
}

function wildTable(rows: WildEntry[]): HTMLElement {
  return h('div', { class: 'tw' }, h('table', { 'data-table': 'wild' },
    h('thead', null, h('tr', null, h('th', null, 'Nixie'), h('th', { class: 'n' }, 'Chance'), h('th', { class: 'n' }, 'Levels'))),
    h('tbody', null, rows.map((e) => h('tr', { class: e.water ? 'water' : undefined, style: `--st:${STYLES[species(e.sp).style].color[0]}`, title: STYLES[species(e.sp).style].name }, who(e.sp, e.water ? h('span', { class: 'tag water', title: 'Met paddling on the water' }, 'Water') : null, e.extra ? h('span', { class: 'tag extra', title: 'Met only here, in this light' }, 'SUPER RARE') : e.rare ? h('span', { class: 'tag rare' }, 'Rare') : null),
      h('td', { class: 'n' }, h('b', null, pct(e.share))), h('td', { class: 'n' }, levels(e.lo, e.hi)))))));
}

/** the wild tables of a place, one per light (or one for all, when they are the same) */
function wildByLight(w: Record<Band, WildEntry[]>): Kid {
  if (sameEveryLight(w)) return [h('h3', null, 'Any time of day'), wildTable(w.day)];
  return h('div', { class: 'cards wild' }, BANDS.map((b) => h('div', null, h('h3', null, BAND_NAME[b], h('span', { class: 'muted', style: 'font-weight:400;font-size:13px' }, ` (${BAND_HOURS[b]})`)), w[b].length ? wildTable(w[b]) : h('p', { class: 'muted' }, 'Nothing comes out.'))));
}

/** a place's page */
function placePage(id: string): Page {
  const p = placeById(id)!;
  const w = placeWilds(id);
  const soul = placeWilds(id, true);
  const anyWild = BANDS.some((b) => w[b].length);
  const anySoul = BANDS.some((b) => soul[b].length);
  const here = tamers().filter((t) => t.place === id);
  const maps = placeMaps(id);
  const bags = maps.flatMap((m) => getMap(m).pickups.map((pk) => ({ ...pk, mapName: getMap(m).name, own: m === id })));
  const special = SPECIES.filter((s) => meetings(s.id).some((m) => m.place === id && (m.how === 'gift' || m.how === 'legend')));
  const lv = placeLevels(id);
  const kinds: Record<string, string> = { town: 'Town', route: 'Route', cave: 'Cave' };
  return {
    title: p.name, nav: 'places',
    body: [
      h('div', { class: 'head' }, H1(p.name), h('span', { class: 'tag' }, kinds[p.kind]), lv ? h('span', { class: 'muted' }, `Wild Nixies ${levels(lv[0], lv[1])}`) : null),
      h('p', null, 'Leads to: ', neighbours(id).map((n, i) => [i ? ', ' : '', placeLink(n)])),
      special.length ? [H2(special.some((s) => s.legendary) ? 'Waiting here' : 'Gifts here'), h('div', { class: 'icons' }, special.map((s) => h('a', { href: nixieHref(s) }, sprite(s.id, { scale: 1 }), s.name)))] : null,
      anyWild ? [H2('Wild Nixies'), h('p', { class: 'sub' }, 'Grass (or a cave floor) and water are separate: each table adds up to 100% for the grass and 100% for the water. The rare one of each light is much rarer than the rest.'), wildByLight(w)] : (p.kind === 'town' ? h('p', { class: 'muted' }, 'No wild Nixies in town.') : null),
      anySoul ? [H2('Soullocke only: town grass'), h('p', { class: 'sub' }, 'In a Soullocke this town has a patch of tall grass of its own, an area of its own for both players.'), wildByLight(soul)] : null,
      here.length ? [H2('Tamers'), tamerTable(`tamers_${id}`, here, true)] : null,
      bags.length ? [H2('Gift bags'), h('div', { class: 'tw' }, h('table', null,
        h('thead', null, h('tr', null, h('th', null, 'Item'), h('th', { class: 'n' }, 'How many'), h('th', null, 'Where'))),
        h('tbody', null, bags.map((b) => h('tr', null, h('td', null, itemLink(b.item)), h('td', { class: 'n' }, b.n ?? 1), h('td', null, b.mapName, b.hidden ? [' ', h('span', { class: 'tag', title: 'Not drawn: face the spot and press A' }, 'Hidden')] : null))))))] : null,
      H2('On the map'), h('div', { class: 'panel' }, regionMap(id)),
    ],
  };
}

function teamIcons(t: Tamer['t']): HTMLElement {
  return h('div', { class: 'team' }, t.team.map((x) => h('a', { href: nixieHref(species(x.sp)), title: `${species(x.sp).name}, level ${x.lv}` }, sprite(x.sp, { icon: true }), `Lv${x.lv}`)));
}

function tamerTable(id: string, list: Tamer[], showKind = false): HTMLElement {
  return sortable(id, () => list, [
    { key: 'name', label: 'Tamer', get: (t) => t.t.name, cell: (t) => h('b', null, tamerLink(t.id)) },
    { key: 'cls', label: showKind ? 'Who' : 'Class', get: (t) => t.t.cls, cell: (t) => t.t.cls },
    { key: 'where', label: 'Where', get: (t) => t.mapName, cell: (t) => (t.place ? [placeLink(t.place), t.map !== t.place ? h('span', { class: 'muted' }, ` (${t.mapName})`) : null] : '') },
    { key: 'top', label: 'Best Lv', num: true, get: (t) => Math.max(...t.t.team.map((x) => x.lv)), cell: (t) => (t.kind === 'addict' ? h('span', { title: 'Your best level minus 2' }, 'Yours-2') : Math.max(...t.t.team.map((x) => x.lv))) },
    { key: 'team', label: 'Team', cell: (t) => teamIcons(t.t) },
    { key: 'money', label: 'Pays', num: true, get: (t) => t.t.money, cell: (t) => (t.kind === 'addict' ? '' : `$${t.t.money}`) },
  ]).el;
}

/** every tamer */
function tamersPage(): Page {
  const all = tamers();
  return {
    title: 'Tamers', nav: 'tamers',
    body: [
      H1('Every tamer'),
      h('p', { class: 'sub' }, 'Levels are as written (Normy). Each tamer\'s page has the Cakewalk and Hardcore teams too.'),
      (Object.keys(TAMER_KINDS) as TamerKind[]).map((k) => {
        const list = all.filter((t) => t.kind === k);
        return list.length ? [H2(TAMER_KINDS[k]), tamerTable(`tamers_${k}`, list)] : null;
      }),
    ],
  };
}

const AI_NAME: Record<string, string> = { random: 'Plays at random', easy: 'Plays sloppily', basic: 'Plays simply', smart: 'Plays well', ace: 'Plays to win' };

/** a tamer's page */
function tamerPage(id: string): Page {
  const tm = tamerById(id)!;
  const t = tm.t;
  const addictInfo = addictNote(id);
  const cap = capOf(id);
  let diff: 0 | 1 | 2 = 1;
  const teamBox = h('div');
  const drawTeam = (): void => {
    const d = diff === 1 ? t : tamerIn(id, diff);
    teamBox.replaceChildren(h('div', { class: 'tw' }, h('table', { 'data-table': 'team' },
      h('thead', null, h('tr', null, h('th', null, 'Nixie'), h('th', null, 'Style'), h('th', { class: 'n' }, 'Level'), h('th', null, 'Moves'))),
      h('tbody', null, d.team.map((x) => h('tr', null, who(x.sp), h('td', null, styleChip(species(x.sp).style)), h('td', { class: 'n' }, addictInfo ? 'Yours-2' : x.lv), h('td', { class: 'wrap' }, slotMoves(x).map((m, i) => [i ? ', ' : '', moveLink(m)]))))))),
    h('p', { class: 'note' }, `${AI_NAME[d.ai] ?? d.ai}. Genes ${d.iv} of 31, effort ${d.ev}.`));
  };
  drawTeam();
  const quotes: [string, string][] = [['Before', t.intro], ['Beaten', t.outro], ['Afterwards', t.after]];
  return {
    title: t.name, nav: 'tamers',
    body: [
      h('div', { class: 'head' }, H1(t.name), h('span', { class: 'tag' }, t.cls)),
      h('p', null, tm.place ? ['Found in ', placeLink(tm.place), tm.map !== tm.place ? ` (${tm.mapName})` : ''] : null, addictInfo ? '' : `. Pays $${t.money}.`),
      cap ? h('p', null, h('b', null, 'Level cap: '), `while this tamer is next, your Nixies stop at level ${cap[0]} (Cakewalk), ${cap[1]} (Normy) or ${cap[2]} (Hardcore) with the Level cap on.`) : null,
      addictInfo ? h('p', null, 'A Fighting Addict, by the hall\'s door: the hall\'s first fight, and again every time you talk to him, until the hall\'s Master Tamer falls (then he only wallows). His four are always ', styleChip(addictInfo.style), ' Nixies, at your strongest living Nixie\'s level minus 2, but never more than two under the hall\'s Master Tamer\'s best (four in Hardcore); he pays half what one of the hall\'s tamers does.') : null,
      id === 'rival1' ? h('p', { class: 'note' }, 'His last Nixie is the starter that beats yours: Bulwark against Flurry, Mystic against Bulwark, Flurry against Mystic.') : null,
      id.startsWith('rival') && id !== 'rival1' ? h('p', { class: 'note' }, 'Trent brings the styles that beat the styles that beat this part of the world, and never a family he has fielded before.') : null,
      H2('Team'),
      addictInfo ? null : h('div', { class: 'toolbar' }, seg<'0' | '1' | '2'>([['0', 'Cakewalk'], ['1', 'Normy'], ['2', 'Hardcore']], '1', (v) => { diff = Number(v) as 0 | 1 | 2; drawTeam(); })),
      teamBox,
      H2('What they say'),
      h('div', { class: 'panel' }, h('dl', { class: 'facts' }, quotes.map(([k, v]) => [h('dt', null, k), h('dd', { class: 'say' }, v)]),
        addictInfo?.wallow.length ? [h('dt', null, 'Once it is over'), h('dd', { class: 'say' }, addictInfo.wallow.join(' '))] : null)),
    ],
  };
}

/** the ten playstyles */
function stylesPage(): Page {
  return {
    title: 'Playstyles', nav: 'styles',
    body: [
      H1('The ten playstyles'),
      h('p', { class: 'sub' }, 'Nixies have playstyles instead of elements: how they fight. Two of a style in your party of four gives a Resonance bonus, four a bigger one.'),
      H2('Who beats whom'),
      h('p', { class: 'sub' }, 'Read across: the style on the left beats the styles marked in its row.'),
      h('div', { class: 'tw' }, h('table', { class: 'chart', 'data-table': 'chart' },
        h('thead', null, h('tr', null, h('th', null, 'Beats \u2192'), STYLE_IDS.map((o) => h('th', { class: 'c' }, styleChip(o))))),
        h('tbody', null, STYLE_IDS.map((st) => h('tr', null, h('th', { scope: 'row' }, styleChip(st)),
          STYLE_IDS.map((o) => h('td', { class: 'c', title: beats(st).includes(o) ? `${STYLES[st].name} beats ${STYLES[o].name}` : undefined }, beats(st).includes(o) ? h('b', { class: 'yes' }, '\u2714') : ''))))))),
      H2('The styles'),
      h('div', { class: 'cards' }, STYLE_IDS.map((st) => {
        const d = STYLES[st];
        const n = SPECIES.filter((s) => s.style === st).length;
        return h('div', { class: 'panel', style: `border-color:${d.color[1]}` },
          h('div', { class: 'head' }, styleChip(st), h('span', { class: 'muted' }, `${n} Nixies`)),
          h('p', null, d.blurb),
          h('p', null, h('b', null, 'Two: '), d.two), h('p', null, h('b', null, 'Four: '), d.four),
          h('p', null, h('b', null, 'Beaten by: '), d.beatenBy.map((o, i) => [i ? ' ' : '', styleChip(o)])),
          h('p', null, h('b', null, 'Beats: '), beats(st).map((o, i) => [i ? ' ' : '', styleChip(o)])),
          link(`#/style/${st}`, `All ${d.name} Nixies and moves →`));
      })),
    ],
  };
}

function stylePage(st: StyleId): Page {
  const d = STYLES[st];
  const members = dexRows().filter((r) => r.style === st);
  const moves = moveRows().filter((r) => r.style === st);
  const mt = sortable(`stylemoves${st}`, () => moves, moveColumns<MoveRow>((r) => r));
  return {
    title: d.name, nav: 'styles',
    body: [
      h('div', { class: 'head' }, H1(d.name), styleChip(st)),
      h('blockquote', null, d.blurb),
      h('div', { class: 'panel' }, h('dl', { class: 'facts' },
        h('dt', null, 'Two in a party'), h('dd', null, d.two),
        h('dt', null, 'Four in a party'), h('dd', null, d.four),
        h('dt', null, 'Beaten by'), h('dd', null, d.beatenBy.map((o, i) => [i ? ' ' : '', styleChip(o)]), h('div', { class: 'muted' }, d.counter)),
        h('dt', null, 'Beats'), h('dd', null, beats(st).map((o, i) => [i ? ' ' : '', styleChip(o)])))),
      H2(`${members.length} ${d.name} Nixies`),
      h('div', { class: 'icons' }, members.map((r) => h('a', { href: nixieHref(species(r.id)) }, sprite(r.id, { icon: true, scale: 2 }), r.name))),
      H2(`${d.name} moves`), mt.el,
    ],
  };
}

/** every item */
function itemsPage(): Page {
  const pockets = Object.keys(POCKETS) as ItemDef['pocket'][];
  const body: Kid[] = [H1('Items'), h('p', { class: 'sub' }, 'Shops stock more as you collect stamps; every town\'s shop sells the same. Gift bags lie at the ends of dead ends on routes and in caves.')];
  for (const p of pockets) {
    const list = Object.values(ITEMS).filter((it) => it.pocket === p);
    body.push(H2(POCKETS[p]), sortable(`items_${p}`, () => list, [
      { key: 'name', label: 'Item', get: (it) => itemName(it.id), cell: (it) => h('b', null, itemLink(it.id)) },
      ...(p === 'tapes' ? [{ key: 'move', label: 'Teaches', get: (it: ItemDef) => MOVES[it.move!]!.name, cell: (it: ItemDef) => [moveLink(it.move!), ' ', styleChip(MOVES[it.move!]!.style)] }] : []),
      { key: 'price', label: 'Price', num: true, get: (it) => it.price ?? 0, cell: (it) => (it.price ? `$${it.price}` : it.sell ? h('span', { class: 'muted' }, `sells $${it.sell}`) : '') },
      { key: 'where', label: 'Where', get: (it) => whereText(it.id), cell: (it) => whereText(it.id) },
      ...(p === 'tapes' ? [] : [{ key: 'desc', label: 'What it does', cls: 'wrap', cell: (it: ItemDef) => it.desc }]),
    ]).el);
  }
  return { title: 'Items', nav: 'items', body };
}

function whereText(id: string): string {
  const s = itemSource(id);
  const bits: string[] = [];
  if (s.shop) bits.push(`${s.shop.who}${s.shop.stamps ? `, ${s.shop.stamps}+ stamps` : ''}`);
  if (s.found.length) bits.push(`gift bags (${new Set(s.found.map((f) => f.place)).size} place${new Set(s.found.map((f) => f.place)).size > 1 ? 's' : ''})`);
  // not sold and in no gift bag: somebody in the story hands it over
  return bits.join('; ') || 'Given in the story';
}

function itemPage(id: string): Page {
  const it = ITEMS[id]!;
  const src = itemSource(id);
  const evo = evolvesWith(id);
  const facts: [string, Kid][] = [['Pocket', POCKETS[it.pocket]]];
  if (it.price) facts.push(['Price', `$${it.price}`]);
  if (it.sell) facts.push(['Sells for', `$${it.sell}`]);
  else if (it.price) facts.push(['Sells for', `$${Math.floor(it.price / 2)}`]);
  if (!src.shop && !src.found.length) facts.push(['Where', 'Not sold, and in no gift bag: somebody hands it to you in the story.']);
  if (src.shop) facts.push(['Sold by', `${src.shop.who}${src.shop.stamps ? `, once you have ${src.shop.stamps} stamp${src.shop.stamps > 1 ? 's' : ''}` : ', from the start'}`]);
  if (it.treat) facts.push(['Befriending', it.treat >= 255 ? 'Never refused' : `x${it.treat}`]);
  const move = it.move ? MOVES[it.move]! : null;
  return {
    title: itemName(id), nav: 'items',
    body: [
      h('div', { class: 'head' }, H1(it.name), move ? [h('span', { class: 'muted' }, 'teaches '), moveLink(move.id), styleChip(move.style)] : null),
      h('blockquote', null, it.desc),
      h('div', { class: 'panel' }, h('dl', { class: 'facts' }, facts.map(([k, v]) => [h('dt', null, k), h('dd', null, v)]))),
      move ? h('p', null, 'Teaches ', moveLink(move.id), ` to ${move.style === 'any' ? 'any Nixie' : `any ${STYLES[move.style as StyleId].name} Nixie`}. Never used up.`) : null,
      evo.length ? [H2('Makes these grow up'), h('div', { class: 'icons' }, evo.map((s) => h('a', { href: nixieHref(s) }, sprite(s.id, { scale: 1 }), s.name, h('span', { class: 'muted' }, ` → ${species(s.evo!.to).name}`))))] : null,
      src.found.length ? [H2('Gift bags'), h('div', { class: 'tw' }, h('table', null,
        h('thead', null, h('tr', null, h('th', null, 'Place'), h('th', null, 'Map'), h('th', { class: 'n' }, 'How many'), h('th', null, ''))),
        h('tbody', null, src.found.map((f) => h('tr', null, h('td', null, placeLink(f.place)), h('td', null, f.mapName), h('td', { class: 'n' }, f.n), h('td', null, f.hidden ? h('span', { class: 'tag' }, 'Hidden') : null))))))] : null,
    ],
  };
}

/** the egg groups */
function groupsPage(): Page {
  const groups = Object.keys(GROUPS) as BreedGroup[];
  return {
    title: 'Egg groups', nav: 'groups',
    body: [
      H1('Egg groups'),
      h('p', { class: 'sub' }, 'Two Nixies of one group, a female and a male, left with the Nanny at the Daycare make eggs. The egg hatches as the first form of the mother\'s family. No eggs in a Nuzlocke.'),
      h('div', { class: 'cards' }, groups.map((g) => {
        const fams = SPECIES.filter((s) => s.group === g && s.stage === 1);
        return h('div', { class: 'panel' }, h('h3', { style: 'margin-top:0' }, link(`#/group/${g}`, GROUPS[g].name), h('span', { class: 'muted', style: 'font-weight:400' }, ` ${fams.length} families`)),
          h('p', { class: 'muted' }, GROUPS[g].blurb),
          h('div', { class: 'team' }, fams.map((s) => h('a', { href: nixieHref(s), title: s.name }, sprite(s.id, { icon: true })))));
      })),
    ],
  };
}

function groupPage(g: BreedGroup): Page {
  const fams = SPECIES.filter((s) => s.group === g && s.stage === 1);
  const t = sortable(`group${g}`, () => fams, [
    { key: 'name', label: 'Family', get: (s) => s.name, cell: (s) => who(s.id) },
    { key: 'forms', label: 'Grows into', cell: (s) => family(s).slice(1).map((f, i) => [i ? ', ' : '', nixieLink(f.id)]) },
    { key: 'style', label: 'Style', get: (s) => s.style, cell: (s) => styleChip(s.style) },
    { key: 'sex', label: 'Female', num: true, get: (s) => s.female ?? -1, cell: (s) => (s.female === null ? '-' : `${Math.round(s.female * 100)}%`) },
    { key: 'steps', label: 'Hatch steps', num: true, get: (s) => eggInfo(s)?.steps ?? 0, cell: (s) => eggInfo(s)?.steps ?? '-' },
  ]);
  return {
    title: GROUPS[g].name, nav: 'groups',
    body: [H1(GROUPS[g].name), h('blockquote', null, GROUPS[g].blurb), g === 'unique' ? h('p', null, 'The Four Good Boys: one of a kind, neither female nor male, and never bred.') : null, H2(`${fams.length} families`), t.el],
  };
}

function notFound(): Page {
  return { title: 'Not found', nav: '', body: [H1('Nothing here'), h('p', null, 'That page wandered off into the tall grass. ', link('#/', 'Back to the Nixies'), '.')] };
}

// ------------------------------------------------------------------ finding anything

interface Hit {
  label: string;
  what: string;
  href: string;
  sp?: number;
}
let index: Hit[] | null = null;
function searchIndex(): Hit[] {
  return (index ??= [
    ...dexRows().map((r) => ({ label: r.name, what: `#${dexNoText(r.id)}`, href: nixieHref(species(r.id)), sp: r.id })),
    ...moveRows().map((r) => ({ label: r.name, what: 'Move', href: `#/move/${r.id}` })),
    ...places().map((p) => ({ label: p.name, what: 'Place', href: `#/place/${p.id}` })),
    ...tamers().map((t) => ({ label: t.t.name, what: t.t.cls, href: `#/tamer/${t.id}` })),
    ...Object.values(ITEMS).map((it) => ({ label: itemName(it.id), what: 'Item', href: `#/item/${it.id}` })),
    ...STYLE_IDS.map((st) => ({ label: STYLES[st].name, what: 'Playstyle', href: `#/style/${st}` })),
    ...(Object.keys(GROUPS) as BreedGroup[]).map((g) => ({ label: GROUPS[g].name, what: 'Egg group', href: `#/group/${g}` })),
  ]);
}
function find(q: string): Hit[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  const all = searchIndex();
  const num = /^#?\d{1,3}$/.test(s) ? `#${s.replace('#', '').padStart(3, '0')}` : '';
  const starts = all.filter((x) => x.label.toLowerCase().startsWith(s) || (num && x.what === num));
  const has = all.filter((x) => !starts.includes(x) && x.label.toLowerCase().includes(s));
  return [...starts, ...has].slice(0, 12);
}

function searchBox(): HTMLElement {
  const input = h('input', { type: 'search', placeholder: 'Search Nixies, moves, places...', 'aria-label': 'Search the wiki', autocomplete: 'off' }) as HTMLInputElement;
  const list = h('div', { class: 'results', role: 'listbox', hidden: true, onmousedown: (e: Event) => e.preventDefault() });
  let hits: Hit[] = [];
  let sel = 0;
  const show = (): void => {
    hits = find(input.value);
    sel = 0;
    list.hidden = !hits.length;
    list.replaceChildren(...hits.map((x, i) => h('a', { href: x.href, class: i === sel ? 'sel' : undefined, role: 'option', onclick: () => close() }, x.sp ? sprite(x.sp, { icon: true }) : null, x.label, h('span', { class: 'what' }, x.what))));
  };
  const close = (): void => {
    list.hidden = true;
    input.value = '';
    input.blur();
  };
  input.addEventListener('input', show);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      sel = (sel + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % Math.max(1, hits.length);
      list.querySelectorAll('a').forEach((a, i) => a.classList.toggle('sel', i === sel));
    } else if (e.key === 'Enter' && hits[sel]) {
      location.hash = hits[sel]!.href;
      close();
    } else if (e.key === 'Escape') close();
  });
  input.addEventListener('blur', () => setTimeout(() => (list.hidden = true), 150));
  return h('div', { class: 'search' }, input, list);
}

// ------------------------------------------------------------------ the frame and the router

const NAV: [string, string, string][] = [['dex', '#/', 'Nixies'], ['moves', '#/moves', 'Moves'], ['places', '#/places', 'Places'], ['tamers', '#/tamers', 'Tamers'], ['styles', '#/styles', 'Playstyles'], ['items', '#/items', 'Items'], ['groups', '#/groups', 'Egg groups']];

function route(hash: string): Page {
  const parts = hash.replace(/^#\/?/, '').split('/').map((p) => decodeURIComponent(p));
  const [what = '', id = ''] = parts;
  switch (what) {
    case '': return dexPage();
    case 'nixie': {
      const s = nixieBySlug(id) ?? (/^\d+$/.test(id) ? dexRows().find((r) => r.no === Number(id)) && species(dexRows().find((r) => r.no === Number(id))!.id) : undefined);
      return s ? nixiePage(s) : notFound();
    }
    case 'moves': return movesPage();
    case 'move': return MOVES[id] ? movePage(id) : notFound();
    case 'places': return placesPage();
    case 'place':
    case 'route': return placeById(id) ? placePage(id) : notFound();
    case 'tamers': return tamersPage();
    case 'tamer': return tamerById(id) ? tamerPage(id) : notFound();
    case 'styles': return stylesPage();
    case 'style': return (STYLE_IDS as string[]).includes(id) ? stylePage(id as StyleId) : notFound();
    case 'items': return itemsPage();
    case 'item': return ITEMS[id] ? itemPage(id) : notFound();
    case 'groups': return groupsPage();
    case 'group': return id in GROUPS ? groupPage(id as BreedGroup) : notFound();
    default: return notFound();
  }
}

const scrolls = new Map<string, number>();
let shown = '';
let mainEl: HTMLElement;
let navEl: HTMLElement;

function render(): void {
  const t0 = performance.now();
  const hash = location.hash || '#/';
  if (shown) scrolls.set(shown, scrollY);
  shown = hash;
  // the sprites of the page going away are not drawn
  drawLater.clear();
  queue.length = 0;
  seen.disconnect();
  deferred.length = 0;
  delete mainEl.dataset.ready;
  let page: Page;
  try {
    page = route(hash);
  } catch (err) {
    console.error(err);
    page = notFound();
  }
  mainEl.replaceChildren();
  add(mainEl, [page.body]);
  document.title = `${page.title} - Nixies Wiki`;
  for (const a of navEl.querySelectorAll('a')) a.classList.toggle('on', a.dataset.nav === page.nav);
  scrollTo(0, scrolls.get(hash) ?? 0);
  mainEl.dataset.page = hash;
  mainEl.dataset.ms = String(Math.round(performance.now() - t0));
  runLater();
}

function start(): void {
  const root = document.getElementById('wiki')!;
  navEl = h('nav', { class: 'main', 'aria-label': 'Wiki sections' }, NAV.map(([id, href, label]) => h('a', { href, 'data-nav': id }, label)));
  mainEl = h('main', { id: 'page' });
  root.replaceChildren(
    h('header', { class: 'top' }, h('div', { class: 'topin' },
      h('a', { class: 'logo', href: '#/', 'aria-label': 'Nixies Wiki home' }, pix('NIXIES', 3), pix('WIKI', 2, '#c8d8e8')),
      navEl, searchBox(), h('a', { class: 'play', href: '../' }, 'Play Nixies →'))),
    mainEl,
    h('footer', null, `Nixies: Play with them All! version ${__GAME_VERSION__}. Every fact and every sprite on this page comes straight from the game's own code.`),
  );
  history.scrollRestoration = 'manual';
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest('input, select, textarea')) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const a = document.querySelector<HTMLAnchorElement>(`.prevnext a[data-dir="${e.key === 'ArrowLeft' ? 'prev' : 'next'}"]`);
    if (a) location.hash = a.getAttribute('href')!;
  });
  // the table headers stay in sight under the bar along the top
  const bar = root.querySelector<HTMLElement>('header.top')!;
  const barHeight = (): void => document.documentElement.style.setProperty('--hh', `${getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight : 0}px`);
  new ResizeObserver(barHeight).observe(bar);
  barHeight();
  addEventListener('hashchange', render);
  render();
  warmUp();
}

start();
