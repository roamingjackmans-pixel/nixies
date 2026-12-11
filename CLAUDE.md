# CLAUDE.md — Nixies: Play with them All!

A creature-collecting RPG in a GBA-era look (README.md). 253 Nixies in 124 family lines, ten playstyles instead of
elemental types, eight Master Tamers and a World Tamer League. Your four Nixies pool their moves (five each) into one
20-move deck: each turn you draw four and play one, and the Nixie that is out performs it. Browser game: Vite +
TypeScript, one 240 x 160 canvas, no framework, all art and sound made in code. Hosted at
`https://josephjackman.com/games/nixies/` (the games repo publishes this repo's `ready` branch). Accounts, cloud saves,
trading and friend battles go through the shared Shoallhell server (game id `nx`).

## How we work
- The owner works on Windows 11 + PowerShell 5.1: commands you give them are exact PowerShell (chain with `;`).
- Browser tests (owner's rule, 2026-12-07): run only the specs, or the single tests (`-g`), that the change could
  affect, never the whole `npm run test:e2e` (about 15 minutes) by habit. A battle screen change runs the battle
  tests, a Play Pen change the Play Pen ones, and so on: well under a minute. Typecheck and `npm test` still run
  in full (seconds).
- Project path `C:\dev\Nixies`. The account server is `C:\dev\Shoallhell` (`server/index.js`: `/nx/me`, `/nx/profile`,
  and the room relay). The games site is `C:\dev\GamesSite` (card, clip recipe `deploy/previews/recipes/nixies.mjs`).
- Tone: funny, adult, cheeky PG-13 (innuendo and mild swearing at most; nothing explicit).
- Names are plays on words: a trait plus a creature (Ocelattle = ocelot + rattle). Ocelattle is the owner's drawing.

## The rules the owner set (do not change without asking)
- Defense and Sp. Def are flat reductions, but a hit always does at least 20% of itself.
- Constitution = how many hits of one attack get full defense; later hits face 40% of it.
- Party is always four once you have four; a Nixie only leaves the party when another takes its place.
- One of each family (2026-12-09): no team holds two Nixies of one evolution line (a Dillow and a Dillamo, or two
  Dillows): the party you walk with, every saved party, the League's three, a Soullocke's on both sides. "Four once
  you have four" counts families (`seatsNeeded`). The dead of a Nuzlocke are not counted. `familyOf`, `kin`,
  `kinText`, `fillParty` and `whyPen` in game/state.ts: a Nixie caught, hatched, given or taken back from the
  Daycare goes to the Play Pen if its family is in the party (and says so); a traded one of a family the party has
  goes to the pen and the strongest of a family the party lacks takes its seat. The Play Pen's swaps and a saved
  party's seats (`setSeat` returns why not) refuse, with the reason, but a family member may take its own seat.
  Soullocke: each side sends the family of its Nixie from every area (`SoulState.lines`, kept as `Soul.lines`);
  `theirKin` stops the host fielding areas that give the partner two of one family. Saves from before (version 11)
  had the second of a family moved to the pen and the seat filled (`oneOfEach`; not a Soullocke).
- Experience comes from every Nixie you knock out, however the battle ends (2026-12-03): each one counts for your
  Nixies standing when it fell (full for those that had been out, 60% for the rest), so beating a tamer's first Nixie
  and losing to the second still pays. It is handed out after the battle (`xpShares` in calc.ts reads
  `BattleState.kos`); a lost battle pays no coins and evolves nobody until the next win. The dead in a Nuzlocke earn
  nothing.
- Luck (1.1.0). Every hit rolls 90% to 105% of its damage before defense (100 into 50 Defense: 40 to 55). One hit in
  twenty is a critical hit, 1.5x after defense (`Move.crit` changes the chance, Focus adds to it, Braced stops it).
  A move can miss: one roll for the whole move (`Move.acc`). Since 2026-12-06 moves miss at every stage, not only the
  strongest: 50 to 95%, the chancier one of two alike hitting or poisoning harder (Sneeze 90%; Cough Poison 5 always,
  Hay Fever Poison 8 half the time). Cards and the party's move list show the chance when it is under 100. In a battle the strip over
  the cards has boxes for the highlighted move (2026-12-07): DMG. (its power %, blue special, red-orange physical,
  green and 0 for utility), ACC. (the chance it lands now, always neutral), HITS, and a wide box with the rest
  (`moreText` in moves.ts). There is no deck count. Accuracy
  is the attacker's own stage: moves only raise your own, lower the foe's, or lower your own. No evasion, nothing
  that makes a Nixie hard to hit. Every roll from the battle's seed; the AI thinks on a `calm` copy (averages, no
  rolls; an effect on the foe from a move that may miss counts for its chance: `calmFx`). A move's rules text says its
  accuracy and crit chance when they are not the usual.
- Day and night (1.1.0). The game's own clock is in the save (`Save.time`, src/game/clock.ts), never the device's:
  48 real minutes a day, running only while you walk about (not in battles, menus or talk). Low light 5-9 am and
  5-9 pm, day 9 am-5 pm, night 9 pm-5 am. Jerry Timemaster (bottom left of every Care Club, with his clock) rests
  you to Dawn 5 am, Day 9 am, Dusk 5 pm or Night 9 pm. Night evolutions and Midnight Snack use the game clock.
  Time played is not that clock (2026-12-07): it counts every frame a save is open, battles, menus and talk included
  (`playClock` in main.ts, an overlay); a hidden page gets no frames and does not count.
- Wild Nixies by the light (2026-12-04): every area has only four or five kinds in each light, the water counted
  in, and one of them (the last in each list) much rarer than the rest. `wilds()` and the area lists at the top of
  world/maps.ts; a cave of two floors is one area with the same kinds. Every family's first form must be met.
  The weights (2026-12-09): a common 30, the rare 7 (75% more than the old 4). One area in every three (travel
  order, so five) has an extra rare at 1.2 (30% of the old rare), marked "!" in its list, in one light: a
  three-form family whose last form totals 535 or more, met only there (no other table, not a Soullocke's town grass, no
  gift) and only as its first form (Gustlet Route 1,
  Glowray Route 3, Polliwart Route 5 water, Fawnd Route 8, Lumicygnet Victory Road). A late one must evolve by bond
  or late enough for its levels (world.test: no wild Nixie over 8 levels past its evolution). The Map tags it SUPER
  RARE; habitat.test checks all of it.
- Moves: 554 (2026-12-06). Every family has a move only it can learn (`SIG_OF` in kits.ts, learned after its last
  evolution). Every family has a learnset of its own (`buildLearnsets` in data/learnsets.ts; the old kits A-D are
  gone): no two families of a style learn the same move within about five levels of each other (data.test checks:
  at most two such moves for any pair, under half a move on average; `overlap` sim writes docs/balance/overlap.md
  and the shortfall where a style needs more moves). The strong get the plainer version of a move, the weak the
  stronger; a later attack is never weaker than the one before. Families start with one move of their style and
  basics anybody knows, and learn their style's moves within a few levels.
- Moves of a knocked-out Nixie stay in the deck. Boosts sit on the Nixie that is out and are lost when it leaves.
- Shuffled deck: draw 4, play 1, the rest are discarded; reshuffle when the deck runs out.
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
  it is spread, not how much there is.
- The Daycare (2026-12-02). Every family is in exactly one of ten egg groups; two Nixies breed when they share a
  group and one is female, the other male. Sexes are 50/50 except the families listed in `data/breeding.ts` (70/30
  or 90/10). The four legendaries are in the group Unique, have no sex and cannot be bred. The baby is always its
  mother's kind in its first form. Each parent passes on one gene (IV); each move a parent knows right now has an
  even chance of passing, but only moves the mother's family could learn. There are no held items: breeder gear is
  handed to the Nanny (her desk: Collect eggs top left, where the cursor starts; eggs hatch 2x, eggs come 2x, two or three genes from each parent, three or five from the one
  you pick, or none from either with the Milkman's Note, 2026-12-10; one gene plan at a time). The Glittery Bed
  (2026-12-10) is her gift the first time you are at her desk as Champion (flag `gotBed`): a key item, so you can see
  you have it, and like the Glitter Bomb it works from the Bag: a glittering egg is three times as likely (`GLITTER_BED`
  in calc.ts, through `eggOpts`; eggs only, on top of the Bomb and glittering parents: two glittering parents with both
  is 96%). It was gear for a day; `migrate` moves one the Nanny held back to the Bag. `gearLine` shortens the names
  when all she holds won't fit. The Nanny is in every Care Club from the third (Port Brine) on; the first Care Club has no Friend Desk.
- A Nuzlocke (and so a Soullocke) has no Nanny and nobody at the Friend Desk (2026-12-03): one Nixie an area means
  no eggs and no trades. They are not in the room at all (`NpcDef.notNuz`), the Nanny's corner is the plain Care
  Club's again (`MapDef.nuz`, laid over the tiles by `Overworld.load` like the Soullocke grass), and a sign or a
  person who mentions either says something else (`SignDef.nuz`, `NpcDef.nuzTalk`; `tests/unit/breed.test.ts`
  checks that they do). Trade-only evolutions are then the shady trader's in Saltlick City.
- The roads between towns are labyrinths (2026-12-04), like a forest you work your way through: corridors between
  walls two thick, cut into sections that join at one gap each (`genMazeRoute` in world/gen.ts; the lake of Route 6
  stays open water). Most of a route's tamers stand in a nook beside a gap, backs to the wall, so nobody gets past
  unseen, and at least two patches of tall grass fill the corridor where you have to go; `tests/unit/world.test.ts`
  checks both on every route. Routes are about 30% longer than the open fields were. Since 2026-12-06 the numbered
  routes have corridors three wide that wander less and loop more; Mulchwood (`RouteSpec.tight`) keeps the tight maze
  two wide. The way in and out stays two wide, as the towns' gates are. The far end of every dead end holds a gift bag
  (the route's own `pickups` first, then the zone's `LOOT`), and every other dead end hides one more in a corner
  (`Pickup.hidden`: not drawn, does not block, found facing it or standing on it with A). Every person and every gift
  must be reachable with everybody else standing where they stand (world.test checks): nobody stands beside a tamer
  or in its line of sight.
- No road onward before its Master Tamer (2026-12-02). Brenda's katana cuts the bamboo on Route 2 and Fern's flamingo
  crosses the lake; on the other six roads two people stand in the town's gate until you have that stamp, then one
  waits beside the road and says why they moved (`ROADBLOCKS` in `world/maps.ts`). A new town with a Master Tamer
  needs one or the other.
- Saved parties (2026-12-07): the Play Pen opens to ten saved parties (`Save.parties`, a name and up to four uids
  each; `PARTIES`). A opens one, MENU makes it the party you walk with, and only at a Play Pen. The party you walk
  with is always one of the ten (`Save.active`): its Nixies are `Save.party` itself, and its stored uids are only
  brought up to date when you switch away (`tidyParties`). A Nixie can be in several. A party is refused (with the
  reason, `whyNotActive`) when it has fewer than four (or fewer than every living Nixie you have, when that is under
  four), or one of its Nixies is at the Daycare or dead; a Nixie that leaves the save (traded, let go, laid to rest)
  drops out of every saved party. Switching lays the party's dead to rest. Soullocke: only the host has them, a party
  with a Nixie waiting for its soul partner stays in, and the partner's save follows by area (`reconcile`).
  Names up to 12 letters; "Party n" for none. A saved party's name opens Rename / Fill with your party / Empty it;
  the pause menu's party screen shows the name. The rules are pure, in `src/game/parties.ts`; the screens are
  `playPen` (the list), `editActive` (the old swaps) and `editSaved` in `src/scenes/town.ts`.
- A save opened with every Nixie in the party knocked out starts where you last rested, fed, as after any lost
  battle (2026-12-02; `Overworld.begin`). In a Nuzlocke the run is over.
- The League's teams (2026-12-09). At the door (`leagueDoor`) you pick three of your saved parties, each ready to go
  out (`pickLeagueTeams` in scenes/town.ts; `Save.league`, version 11); fewer than three ready and you are sent to
  a Play Pen. An Attendant in every League room, the Champion's too (`leagueSwitch`), swaps you to any of those
  three, and only those. A team swapped out keeps its wounds (`makeActive(s, k, false)`), so swapping heals nobody.
  A Soullocke skips all of it: its team is the two players'. The League's first room has the ninth Fighting Addict,
  Gordo: never locked, never wallowing, a style nobody in the League fields (`leagueFreeStyle`), paid like half a
  Route 9 tamer.
- The Treadmill (2026-12-09, `src/scenes/treadmill.ts`): a key item from the Snack Chef in Port Brine (the house
  beside the Care Club, script `snackChef`; after that he only checks bond). From the Bag it is set down where you
  stand (not on water) and you run in place at four times the scooter's pace (`STRIDE_MS`, 105 / 4 ms a step):
  every stride is a step (`Save.steps`, the Daycare's egg and the eggs you carry), nothing else (no grass, tamers or
  doors); the clock runs. An egg that is ready hatches and you hop back on; only B hops off, folding it back into
  the Bag.
- Hatching (2026-12-09, `hatchEgg` in scenes/daycare.ts): the baby is shown with its name and sex, its genes graded D to S, its
  temperament's stats marked + (red) and - (blue), none for a neutral one (never the
  numbers), then Keep it / Let it go (B keeps; letting go asks again, No first): one let go counts as hatched and is
  in the Nixipedia, but never reaches the party or the pen. The nickname comes after.
- Getting about (2026-12-09, `src/scenes/travel.ts`). The Quick Retreat (key item, Dusty's gift with the fourth stamp)
  takes you from the Bag to where you last rested (`Save.home`) and heals the party (2026-12-09). The Teleporter (Rex's, the seventh) opens the Map
  with every place greyed out but the Care Clubs you have been to (`cc_<town>` flags, set as you walk into one) and
  Dozewater, always lit (`HOME_TOWN`); A takes you to that Care Club's front door, or Mom's (`doorOf`). Once you have it, the pause menu's Map does the same with MENU on such a
  town. Neither works inside the League (`inLeague`: its rooms, the Champion's and the Hall of Fame). A menu only
  asks for a trip (`travel.pending`); `Overworld.pause` takes it once the menus are closed. Saves from before (version
  10) got both items if past those stamps, and every stamped town's Care Club counted as visited.
- A registered key item (2026-12-10): MENU in the Bag on the Quick Retreat, the Teleporter or the Treadmill (`QUICK_USE`
  in data/items.ts) registers it (`Save.reg`, version 13; MENU again unregisters), marked ★ HOLD MENU. Out walking,
  holding MENU (`QUICK_HOLD_MS`, 400 ms) uses it as the Bag would (`Overworld.quickUse`); a shorter press opens the
  menu as always. With nothing registered MENU opens the menu on the press, as before.
- Trent (2026-12-09): the first fight (the lab) is the starter that beats yours (`setRivalStarter`). Every later
  one is four Nixies of the styles that beat the styles that beat the zone he is met in (`rivalStyles`, from each
  style's `beatenBy` in data/styles.ts, which says the same as its `counter` text: keep the two in step), the most
  named style his strongest, families that evolve, and never one he has fielded before (`rivalTeam`).
- Fighting Addicts (2026-12-09): one in the back left corner of every Master Tamer's hall (Carl, Dennis, Lyle, Barry,
  Rodney, Clint, Wendell, Ziggy; class Fighting Addict, bright orange and loud: looks `addict1`-`addict8`, the
  `flashy` extra in art/chars.ts). He fights only once the hall's two tamers are beaten, and then every time you
  talk to him, until the hall's Master Tamer is beaten: then he only wallows and questions the meaning of life
  (owner, 2026-12-09; `ADDICTS[].wallow`). His four are the hall's playstyle (the same families every time, grown to his level), all at your
  strongest living party Nixie's level minus 2, never under 1 and never above his hall's Master Tamer's strongest
  in the save's difficulty (2026-12-09; Gordo stops at the Champion's); he pays half what one of the
  hall's tamers does. `addict` in world/trainers.ts (made fresh on every call; `trainer()` never keeps or hardens
  a copy), the `addict` script in world/story.ts.
- Brock Sterling's strongest is one level under Phyllis's (47): his team is 44/44/45/46 (2026-12-10, owner).
- Soullocke (2026-12-02): a Nuzlocke two friends play together, each on their own save (title screen > Soullocke >
  Host or Join > a free slot or their Soullocke save). The owner's answers, all binding:
  - The host sets Level cap, the Difficulty and Double XP for both; the joined player is shown them and says yes or no.
    There is no Nuzlocke toggle: it always is one. Both must be signed in.
  - You only play while the partner is playing: otherwise the game stops under a "Waiting for" box and carries on by
    itself (a battle under way is finished first). After the first link the two are account friends and find each
    other from their saves alone; the 4-digit room code is the fallback.
  - Nixies are paired by the area they came from. A new one waits in the Play Pen until the partner has one from
    there. A death kills the partner's (as soon as they are out of battle). A lost chance loses the area for both
    (the other's Nixie from there is let go). Either whole party falling ends the run for both.
  - Both field the same four areas. Both stand at a Play Pen (any Care Club); the host swaps, the joined player
    watches. Only the team and the deaths are shared: levels, items, money and the story are each player's own.
  - Only in a Soullocke, Dozewater and Pebblebrook each have a small patch of tall grass with Route 1's Nixies
    (2026-12-03): each town is an area of its own. The patch is `MapDef.soul` (`soulGrass` on the town), laid over
    the map's tiles by `Overworld.load`; the map itself has no tall grass and no `wild`, so nothing else sees it.
  - A wild Nixie's opening line ("Your one chance in...") is only said for an area's one chance (2026-12-03). The
    other reasons there is no befriending are said in the Bag's line in the battle (`whyNot` in world/rules.ts),
    not at every wild Nixie. A plain Nuzlocke still says them all.
  - Soul partners share one name (2026-12-04): whoever of the two gets a Nixie from an area first must name it (no
    Cancel, no empty name, not a name another pair has), and the other's from that area gets the name without being
    asked. Nobody is renamed in a Soullocke. Same for the starters, the Champion's gifts and the Good Boys. The names
    are `Soul.called` (by area, synced in `SoulState.called`; if both named one before hearing, the host's stands);
    `soulName` (scenes/soul.ts) asks, `shareNames` (game/soul.ts) applies the partner's. Older runs keep the
    nicknames they had as their pairs' names.
  - No deaths (2026-12-08, `Rules.nodeath`, a Soullocke only; the host sets it): a Nixie that faints only faints,
    but its soul partner is knocked out too (as soon as they are out of battle; only if it is in the party). Every
    other Soullocke rule holds, except that a party that falls wakes at its last Care Club, as in a plain game, and
    nothing is laid to rest. `deadly()` (world/rules.ts) is what a death or a run's end checks; `nuzlocke()` stays
    true. Each side counts its faints by area from the battle's own `kos` (`Soul.kos`, sent as `SoulState.kos`);
    the other knocks out its Nixie from there whenever the count passes `Soul.felt`, so a faint is felt once and a
    Nixie knocked out that way never counts back. Revives work in battle.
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
- Effort (2026-12-04): every foe beaten gives its full effort to every Nixie in the party but the dead, out or not,
  knocked out or not, at the level cap or not (`shareEffort` in calc.ts). Experience is still shared as before. Effort
  counts in full in Defense and Sp. Def: `DEF_SCALE` (0.7) lowers only the base and genes part of those two.
- A run that ends (Nuzlocke or Soullocke) goes to the title screen's Memorial and its save slot is emptied; the Load
  screen can delete a slot (2026-12-02).

## Where things are
- A wild or tamer's Nixie fields its three newest attacks and two newest utility moves (`fieldFive` in
  `data/species.ts`), so the order of a family's learnset (data/learnsets.ts) decides what a tamer's deck looks like.
- Glittering Nixies (2026-12-07): 1 in 800 (`GLITTER_ODDS` in calc.ts, eggs too; a glittering parent still makes it
  8x likelier). The Glitter Bomb (key item, 2026-12-09) makes it 4x for wild Nixies, gifts and eggs (`GLITTER_BOMB`,
  `glitterChance` and `eggOpts` in state.ts): Dr. Fennimore gives it once all 253 are befriended (flag `gotGlitter`). Its colours are its own turned 150 degrees round the wheel, never random. A wild one all but blows up
  in stars as it appears, and any glittering Nixie sent out throws off a few (`glitterBurst` in scenes/battle.ts;
  `__nx.wild(who, lv, true)` calls one up, glitter.spec).
- `src/game/battle.ts` — the battle rules: pure, deterministic, plain-JSON state, returns events. Never looks at a
  move's id. `ai.ts` picks computer moves by trying each on a copy. `calc.ts` — stats, XP, evolving.
- `src/data/` — `moves.ts` (moves are data; `describe()` writes the rules text from the same fields), `learnsets.ts`
  (each family's own learnset), `kits.ts` (`SIG_OF`), `lines1.ts` / `lines2.ts` / `lines3.ts` (the 124 families: stats, dex text, art recipes), `styles.ts` (playstyles,
  Resonance text, and `STYLE_TUNE`, the per-style stat multipliers used for balancing), `items.ts`.
- `src/game/breed.ts` — the Daycare's rules: pure and seeded like the battle rules (who can breed, what a baby gets,
  eggs over steps). `src/data/breeding.ts` — the egg groups and sex ratios. `src/scenes/daycare.ts` — the Nanny's
  desk, the eggs you carry (pause menu > Eggs) and the hatching scene. `Save.daycare` and `Save.eggs` hold it all.
- Soullocke is three files named soul.ts: `src/game/soul.ts` (the rules, pure: each side tells the other what it
  has with `stateOf`, and applies what it hears with `take` and `reconcile`; there are no events to miss),
  `src/net/soul.ts` (`SoulLink`: the room on the relay, the hello that agrees which run this is, reconnecting) and
  `src/scenes/soul.ts` (the title's screens, the waiting box on the engine's `gate` layer, `settle` and the Play
  Pen for two). `Save.soul` marks the save, `Nixie.area` is what pairs two Nixies. No server change was needed.
- `src/net/cloud.ts` also keeps the Memorial (`nixies.memorials.v1` and `memorials` in the cloud bundle) and
  empties slots (`deleteSlot`, `retireRun`). `src/scenes/funeral.ts` draws funerals, the run's end and the Memorial.
- `src/world/habitat.ts` — where each kind of Nixie lives (read from the maps' own wild tables) and `REGION`, the
  grid the region map is drawn on. `src/scenes/regionmap.ts` draws it. The Nixipedia entry has two pages, About and
  Where; Where flashes the places a Nixie can be met, and says nothing until you have befriended one.
- The pause menu's Map (2026-12-06, `src/scenes/worldmap.ts`): the arrows move between places (`stepFrom`), A opens
  a place's wild Nixies by light (`areaWilds` in habitat.ts).
- The Nixipedia's order (2026-12-09, `DEX_SECTIONS` / `DEX_ORDER` in data/species.ts): the starters' three families,
  then every other Nixie by playstyle (`STYLE_IDS` order, by number inside one), then the four legendaries. Only the
  order shown. ◀▶ jump a section; a strip down the list is the section's colour. The number the player sees
  everywhere (the list, an entry, a Nixie's summary) is that place, 001 to 253 (`dexNo` / `dexNoText`, 2026-12-10);
  the id inside the game (`Species.id`, what saves, trades and battles keep) stays its place in SPECIES. Never seen: a grey dot and ???; seen: its shadow and
  ???; befriended: its icon and name. A colour beside each says where it is found (green grass, blue water, stone in a
  cave), with RARE and WATER written under it.
- Sound and music volume are the device's, not a save's (2026-12-06): title > Settings (`settingsScreen` in
  scenes/title.ts, kept by `setVolume` in engine/audio.ts under `nixies.volume.v1`), in force from the title music on
  and in FlashGames. Full screen moved into Settings too. So did the Scooter (2026-12-07, `src/engine/scooter.ts`, `nixies.scooter.v1`): Hold B (B
  scoots, as it always did) or Always on (it scoots, and holding B walks); the device's choice, not a save's. A device without a volume takes its newest save's old one.
- `src/art/` — `raster.ts` (pixel rasterizer), `nixieparts.ts` + `nixieart.ts` (Nixies drawn from recipes),
  `tiles.ts`, `chars.ts`, `sprites.ts` (canvas cache). The young forms share the bodies in `nixieart.ts` and say what
  they are doing with the recipe's `pose` (the tables above each body: `PUP`, `ARMS`, `BIRD`, `QUAD`, `SQUAT`, ...).
  Every fully grown form has a body of its own, drawn for that one Nixie, in `src/art/finals/` (`kit.ts` holds the
  shared helpers; the recipe's `plan` is the body's name). Each body must also draw the back view (`k.back`) and the
  half-size icon (`k.small`: leave the tiny details out). The hundred of 1.1.0 have a body of their own for every
  form, young ones too: `src/art/finals/n_<style>.ts`, with `nkit.ts` for their shared bits (bolts, webbed feet, teeth).
- `src/world/` — `gen.ts` (route / cave / town / room builders), `maps.ts` (the whole world), `trainers.ts`,
  `story.ts` (scripts; they talk to the overworld only through the `World` handle).
- `src/scenes/` — `overworld.ts`, `battle.ts` (the battle screen), `encounter.ts`, `progress.ts` (XP, learning,
  evolving), `menus.ts`, `town.ts` (Care Club, Play Pen, shops), `title.ts`.
- `src/net/` — `api.ts`, `cloud.ts` (local save first, cloud copy when signed in), `link.ts` (Friend Desk: trade and
  battle over the room relay; the host's browser runs the battle).
- `src/flash/` — FlashGames mode (`?flash=`): `mods.ts` is the modifier list, `public/flash.json` is written from it.
- `src/debug.ts` — dev-only `window.__nx` with a player bot (walkTo, talkTo, auto); the e2e tests use it. Each game
  gets its own bot a moment after it starts, and the old one stays on `window` until then: a test that quits and
  picks Continue must wait for the new one (`idle` in soullocke.spec), or `waitIdle()` just runs out its 20 seconds.
  Two more things about the bot, each of which made a test fail now and then (2026-12-03):
  - `auto(true)` presses A on whatever is up, a menu included. Use it only where the first row of every menu that
    can come up is what you want. A menu that comes back by itself (the Friend Desk's room after a trade, with the
    cursor on "Trade Nixies") is answered before `auto(false)` can arrive: read on to it with `waitMenu(label)` or
    `menu(label)` instead, which press A through text and nothing else.
  - Wait for a walk before the next one (`await b.walkTo(..)`, not `void`), also when a scene interrupts it: it
    goes on afterwards. `waitIdle()` is true between two of its steps. Only the newest walk moves the player now
    (an older one gives up with false), and `talkTo` resolves when the talk is over, so start it with `void` and
    watch `top()` for what it opens.

## Rules that are easy to break
- No `Math.random()` in `src/game`, `src/data` or `src/world`: use the seeded `Rng` (battles replay identically on
  both ends of a friend battle; FlashGames days are the same for everyone).
- Nothing is saved until a save has been chosen on the title screen (`live` in `net/cloud.ts`): before that `G.save`
  is a blank placeholder, and writing it once wiped real saves when the page was hidden on the title.
- A move learned later must not be weaker than the one it replaces: the auto-tuner's `BOUNDS` hold each style's
  ladder in order. Balance young forms with `GROWTH_TUNE` (data/styles.ts), not by inflating an early move.
- A Nixie's sex comes from its uid (`sexFor` in `calc.ts`), not from the random stream: `makeNixie` must go on using
  exactly the random numbers it always did, or battles, sims and FlashGames days all shift. Eggs roll theirs.
- Nixies now live in four places: the party, the Play Pen, the Daycare pair, and eggs (`everyNixie` in `state.ts`).
  Saved parties only point at them by uid, so a Nixie object can be replaced (a trade, a Soullocke reconcile) as long
  as its uid stays; a uid found nowhere is dropped by `tidyParties`.
  Anything that walks "every Nixie in the save" (like `migrate`) must use it.
- The Play Pen holds 500 (`PEN_MAX`, 2026-12-06). A full save is about 140 KB on the device and five of them about
  147 KB gzipped in the cloud, under half the server's 400,000 (`tests/unit/cloudslots.test.ts`). With the party and
  the pen full no wild Nixie can be befriended (`penFull`; a Nuzlocke area's chance is kept).
- `BattleState` and `Save` stay plain JSON. Change the save shape -> bump `SAVE_VERSION` and extend `migrate()`.
- The page saves whenever it is hidden or closed, in the middle of anything: between a lost battle and waking up, for
  one. Whatever a script leaves half done must make sense when the save is opened again (`Overworld.begin`).
- A person's `hideIf` / `showIf` is one flag or several joined with `|`. The people closing a road hide on
  `stamp<n>|past<n>`: `past<n>` is set for a save already beyond that road without the stamp (older saves), so it
  can walk back to the hall. Never strand a save on the far side of a new roadblock.
- Text must use characters the pixel font has (`engine/font.ts`); tests check every name, line and sign.
- A new town, route or cave needs a cell in `REGION` (world/habitat.ts), next to the places it joins:
  `tests/unit/habitat.test.ts` checks the map against the world's edges.
- Changing how stats are spread inside a style moves the balance by level even when the style's averages stay put
  (extremes count for more against flat defenses): rerun `balance`, `bands` and `counters` afterwards.
- Every map must stay walkable: `tests/unit/world.test.ts` builds all of them and checks exits, doors, people,
  gift bags, and that every family of Nixies can be found.
- FlashGames mode must never read or write the save or the account (`G.flash`), and `flash.json` ids stay stable.
- Soullocke: whatever puts a Nixie into a save must give it its `area` (`areaOf(map)`, `STARTER`, `giftArea`,
  `legendArea`) and then its pair's name (`soulName`, or `World.name` from a script), and whatever changes a
  party, a death or an area's outcome must call `soulTouch()` so the partner hears. A partner's dead or lost mark
  never goes back (`take`). The joined player's party is only ever changed by `reconcile`, never by a menu.
  Nixies must not leave a Soullocke save any other way (no trades, no letting go).
- The engine's `gate` layer (core.ts) is drawn over everything and takes all input while the layers under it get
  none: only the Soullocke waiting box uses it. It is never raised over a battle (`SoulLink.battle`).
- A save whose run ended has `over` set and is swept into the Memorial by the title screen; nothing may write a
  slot after `retireRun` (it turns `live` off).
- No external images, fonts or audio files. Everything is drawn or synthesized in code.

## Commands
```powershell
npm run dev                 # Shoallhell server :3031 (from ..\Shoallhell, if present) + Vite :5190; open /games/nixies/
npm run dev:client          # Vite only (launch config "nixies-dev"): plays offline, accounts unavailable
npm run typecheck; npm test # unit tests: battle rules, data, every map
npm run test:e2e            # Playwright: the bot plays the opening, a catch, a Care Club visit, a tamer battle;
                            #   friends.spec and soullocke.spec (two browsers) need the account server on :3031
npm run build               # dist/
npm run balance             # playstyle round-robin at level 50 -> docs/balance/report.md
npm run stats               # every Nixie's base stats -> docs/stats.md (rerun after changing stats or their tuning:
                            #   a unit test fails while it is out of date)
npx vitest run --config vitest.sim.config.ts bands      # the same at levels 6 to 50 -> docs/balance/bands.md
npx vitest run --config vitest.sim.config.ts pacing     # your level when you reach each Master Tamer
npx vitest run --config vitest.sim.config.ts counters   # every style, a two-pair team and a no-synergy team against
                                                        #   every boss -> docs/balance/counters.md (set boss levels from it)
npx vitest run --config vitest.sim.config.ts autotune   # suggests attack powers that even the styles out;
node scripts/apply-tune.mjs                             #   ...and this writes them into src/data/moves.ts
npx vitest run --config vitest.sim.config.ts combo      # the most damage by the end of turn 2 (and on turn 1 alone),
                                                        #   every playstyle's team of four -> docs/balance/combos.md
npx vitest run --config vitest.sim.config.ts accuracy   # every move that can miss, 20 plays each, and how far 20 plays
                                                        #   stray at each accuracy -> docs/balance/accuracy.md
$env:TOUR = '1'; npx playwright test tour.spec          # the bot visits every map, person, door and tamer (slow;
                                                        #   PARTS=12 PART=n for a slice, CLEAR=1 to cut bamboo and boulders)
$env:PERF = '1'; npx playwright test perf.spec          # prints frame cost, map load time and how long a battle turn takes
npm run sheets              # contact sheets of all 253 Nixies -> sheets/ (look at them after touching the art)
$env:PICK = 'Koalmdown,Slothario'; $env:BACK = '1'; npx vitest run --config vitest.sim.config.ts pick
                            # a close look at a few (front, back, icon) -> sheets/pick.png; PICK=finals is all grown forms
npx vitest run --config vitest.sim.config.ts walk        # the people's walk cycle -> sheets/walk.png (WALK_LOOKS=all)
npx vitest run --config vitest.sim.config.ts flashjson   # rewrite public/flash.json from src/flash/mods.ts
npx vitest run --config vitest.sim.config.ts icons       # rewrite the app icons
```

## Shipping
Push `main` -> `.github/workflows/ready.yml` checks, builds and force-pushes `site/` to the `ready` branch -> the games
repo picks it up within 10 minutes, or right away with `gh workflow run deploy.yml -R roamingjackmans-pixel/games`.
Server changes ship from `C:\dev\Shoallhell` with `fly deploy`.
