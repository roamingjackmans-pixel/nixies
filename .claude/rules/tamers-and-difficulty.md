---
paths:
  - "src/world/{trainers,story,maps,rules}.ts"
  - "src/scenes/{town,progress}.ts"
  - "src/game/ai.ts"
  - "tests/**/{difficulty,addict,league,levelcap,cakes}*"
---

# Tamers and difficulty: League teams, Trent, Fighting Addicts, level caps, Cakewalk/Normy/Hardcore

Part of CLAUDE.md, split out so it loads only when you work in this area. The owner set these rules: do not change them without asking.

- The League's teams (2026-12-09). At the door (`leagueDoor`) you pick three of your saved parties, each ready to go
  out (`pickLeagueTeams` in scenes/town.ts; `Save.league`, version 11); fewer than three ready and you are sent to
  a Play Pen. An Attendant in every League room, the Champion's too (`leagueSwitch`), swaps you to any of those
  three, and only those. A team swapped out keeps its wounds (`makeActive(s, k, false)`), so swapping heals nobody.
  A Soullocke skips all of it: its team is the two players'. The League's first room has the ninth Fighting Addict,
  Gordo: never locked, never wallowing, a style nobody in the League fields (`leagueFreeStyle`), paid like half a
  Route 9 tamer.
- Trent (2026-12-09): the first fight (the lab) is the starter that beats yours (`setRivalStarter`). Every later
  one is four Nixies of the styles that beat the styles that beat the zone he is met in (`rivalStyles`, from each
  style's `beatenBy` in data/styles.ts, which says the same as its `counter` text: keep the two in step), the most
  named style his strongest, families that evolve, and never one he has fielded before (`rivalTeam`).
- Fighting Addicts (2026-12-09): one just right of the door of every Master Tamer's hall (2026-12-12, owner; Carl, Dennis, Lyle, Barry,
  Rodney, Clint, Wendell, Ziggy; class Fighting Addict, bright orange and loud: looks `addict1`-`addict8`, the
  `flashy` extra in art/chars.ts). He is the hall's first fight, before its two tamers (2026-12-12), and then every time you
  talk to him, until the hall's Master Tamer is beaten: then he only wallows and questions the meaning of life
  (owner, 2026-12-09; `ADDICTS[].wallow`). His four are the hall's playstyle (the same families every time, grown to his level), all at your
  strongest living party Nixie's level minus 2, never under 1 and never above two levels under his hall's Master
  Tamer's strongest in the save's difficulty, four under in Hardcore (2026-12-13, owner; Gordo stops as far under the Champion's); he pays half what one of the
  hall's tamers does. `addict` in world/trainers.ts (made fresh on every call; `trainer()` never keeps or hardens
  a copy), the `addict` script in world/story.ts.
- Brock Sterling's strongest is one level under Phyllis's (47): his team is 44/44/45/46 (2026-12-10, owner).
- Level cap is a dropdown of three (2026-12-08): Off, On and Endless cake (`Rules.cap` + `Rules.cakes`): the Bag
  has a Birthday Cake that never runs out (`endless` in game/state.ts: `have` says 999, `take` and `give` do
  nothing, the Bag shows x∞), and no shop sells or buys it. In any other game cakes are counted and sold as before.
- Difficulty is a dropdown of three (2026-12-04): Cakewalk (`Rules.easy`), Normy (neither) and Hardcore
  (`Rules.hard`, which wins should a save have both). Cakewalk: every foe, wild or a tamer's, lower (`lowerLevel`),
  one notch sloppier (`EASIER` in game/ai.ts; wild Nixies get `'easy'`), and worth experience as if five levels
  higher (`CAKE` and `soften` in world/trainers.ts, `relevel` for wild ones in `fightWild`).
- The Level caps (2026-12-04), Cakewalk / Normy / Hardcore: Brenda 9/10/11, Coach Kyle 16/19/21, Marguerite
  23/27/30, Dusty 30/35/38, Fern 36/41/45, Phyllis 42/47/51, Rex 47/52/57, Vesper 52/58/63, the World Tamer League
  (the Champion's best, for all five fights) 60/67/75. They are `CAPS` in world/trainers.ts. Levels are written for
  Normy (world/maps.ts, trainers.ts): each Master Tamer and the Champion exactly at their cap, the zone's wild Nixies
  and tamers below, the League Four just under the Champion. Cakewalk and Hardcore move every level along the line
  through `CAPS` (`levelIn`): Cakewalk all foes, Hardcore the bosses (route tamers get `HARD.route` levels).
  `tests/unit/difficulty.test.ts` checks every cap. Change a written level and keep each boss on its cap. A Nixie at
  the cap is told so after one battle, then not again until the cap goes up (2026-12-06: the flag `capTold_<uid>`
  holds the cap it was told at; `awardBattle` in scenes/progress.ts).
