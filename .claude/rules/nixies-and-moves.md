---
paths:
  - "src/data/**"
  - "src/art/**"
  - "src/game/calc.ts"
  - "scripts/apply-tune.mjs"
  - "tests/**/*.sim.ts"
  - "tests/unit/{data,family,glitterbomb,flavor,glossary}*"
  - "docs/balance/**"
  - "docs/stats.md"
---

# Families, moves, playstyles, stat spreads, looks, glittering and the Nixipedia

Part of CLAUDE.md, split out so it loads only when you work in this area. The owner set these rules: do not change them without asking.

- Moves: 554 (2026-12-06). Every family has a move only it can learn (`SIG_OF` in kits.ts, learned after its last
  evolution). Every family has a learnset of its own (`buildLearnsets` in data/learnsets.ts; the old kits A-D are
  gone): no two families of a style learn the same move within about five levels of each other (data.test checks:
  at most two such moves for any pair, under half a move on average; `overlap` sim writes docs/balance/overlap.md
  and the shortfall where a style needs more moves). The strong get the plainer version of a move, the weak the
  stronger; a later attack is never weaker than the one before. Families start with one move of their style and
  basics anybody knows, and learn their style's moves within a few levels.
- Playstyles only, no elemental chart. 47 lines of three forms, 35 of two, 42 single (4 legendary) = 253 (1.1.0
  added 50 families, 5 a style: two of three, one of two, two single, all serious, a real animal crossed with an element
  or a force, `src/data/lines3.ts`; new families only ever go at the end of SPECIES, since a Nixie's id is its place there and saves keep it; the
  number the player sees is its Nixipedia place, `dexNo`).
- Every evolution is a different-looking creature (its own art recipe and usually a different body plan).
- The look of a Nixie (2026-12-03). No hats: nothing worn on a head (a crest, horns, a flame or a mushroom that
  grows there is fine). No two fully grown Nixies look alike, also inside one playstyle: a style is a flavour, never
  a uniform. Every form is doing something (a pose with a feeling in it); very few just stand there. Most are sincere
  creatures you would want on your team: the names and the Nixipedia carry the jokes, not the drawings.
- Fully grown Nixies are deliberately uneven (stat totals 440 to 570). The ten styles must stay within 30% of each
  other in `npm run balance` (docs/balance/report.md).
- Families of one playstyle share a theme, not a stat spread (2026-12-02): within a style some are fast and some are
  not, some lean on Defense and some on Sp. Def, and so on for every stat. Two must never be "the same Nixie with a
  different sprite" (`tests/unit/data.test.ts` checks every pair). A family's stat total is right as it is: change how
  it is spread, not how much there is. The one exception (owner, 2026-12-11): a fully grown form may be cut, every
  stat at once, to bring the best teams into range (`FINAL_TUNE` in data/styles.ts; the young forms keep the family's
  stats). The target, in `teams` (docs/balance/teams.md): each style's best team of four, and its best pair, within
  -15% to +25% of the average; weak pairs (Bulwark + Mystic) are fine. The five extra rares' fully grown forms never
  total under 535 (`EXTRA_FINALS` in data/species.ts scales them up). Resonance numbers all live in `RES` (styles.ts).
- A wild or tamer's Nixie fields its three newest attacks and two newest utility moves (`fieldFive` in
  `data/species.ts`), so the order of a family's learnset (data/learnsets.ts) decides what a tamer's deck looks like.
- Glittering Nixies (2026-12-07): 1 in 800 (`GLITTER_ODDS` in calc.ts, eggs too; a glittering parent still makes it
  8x likelier). The Glitter Bomb (key item, 2026-12-09) makes it 4x for wild Nixies, gifts and eggs (`GLITTER_BOMB`,
  `glitterChance` and `eggOpts` in state.ts): Dr. Fennimore gives it once all 253 are befriended (flag `gotGlitter`). Its colours are its own turned 150 degrees round the wheel, never random. A wild one all but blows up
  in stars as it appears, and any glittering Nixie sent out throws off a few (`glitterBurst` in scenes/battle.ts;
  `__nx.wild(who, lv, true)` calls one up, glitter.spec).
- The Nixipedia's order (2026-12-09, `DEX_SECTIONS` / `DEX_ORDER` in data/species.ts): the starters' three families,
  then every other Nixie by playstyle (`STYLE_IDS` order, by number inside one), then the four legendaries. Only the
  order shown. ◀▶ jump a section; a strip down the list is the section's colour. The number the player sees
  everywhere (the list, an entry, a Nixie's summary) is that place, 001 to 253 (`dexNo` / `dexNoText`, 2026-12-10);
  the id inside the game (`Species.id`, what saves, trades and battles keep) stays its place in SPECIES. Never seen: a grey dot and ???; seen: its shadow and
  ???; befriended: its icon and name. A colour beside each says where it is found (green grass, blue water, stone in a
  cave), with RARE and WATER written under it.
