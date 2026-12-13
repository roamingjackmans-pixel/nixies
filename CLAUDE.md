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
They live in `.claude/rules/`, one file per area. Each loads by itself when you open a file in its area. When you plan,
discuss or balance something in an area before opening its code, read its rules file first.
- `battle.md`: damage, defense, luck, the deck, experience and effort
- `nixies-and-moves.md`: families, moves, playstyles, stat spreads, looks, glittering, the Nixipedia
- `party-and-saves.md`: the party of four, one of each family, saved parties, waking after a loss
- `daycare.md`: breeding, eggs, hatching, the Nanny, none in a Nuzlocke
- `world.md`: day and night, wild Nixies by the light, maze routes, roadblocks, the maps
- `items-and-travel.md`: Treadmill, Quick Retreat, Teleporter, registered key items
- `tamers-and-difficulty.md`: League teams, Trent, Fighting Addicts, level caps, Cakewalk/Normy/Hardcore
- `soullocke.md`: Soullocke's binding rules, its files, the end of a run and the Memorial
- `title-and-settings.md`: the device's volume, full screen and Scooter
- `testing-bot.md`: the `window.__nx` player bot and what makes e2e tests flaky

## Where things are
- `src/game/battle.ts` — the battle rules: pure, deterministic, plain-JSON state, returns events. Never looks at a
  move's id. `ai.ts` picks computer moves by trying each on a copy. `calc.ts` — stats, XP, evolving.
- `src/data/` — `moves.ts` (moves are data; `describe()` writes the rules text from the same fields), `learnsets.ts`
  (each family's own learnset), `kits.ts` (`SIG_OF`), `lines1.ts` / `lines2.ts` / `lines3.ts` (the 124 families: stats, dex text, art recipes), `styles.ts` (playstyles,
  Resonance text, and `STYLE_TUNE`, the per-style stat multipliers used for balancing), `items.ts`.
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
- `src/wiki/` — the wiki at `/games/nixies/wiki/` (`wiki/index.html`, a second page in the Vite build, 2026-12-13):
  `data.ts` reads every fact from `src/data` and `src/world` (never written out by hand; `tests/unit/wiki.test.ts`),
  `main.ts` draws the page (hash links like `#/nixie/ocelattle`; sprites from `src/art`). It never touches a save; the
  service worker does not keep it. A change to what a Nixie, move, map or tamer is shows up there by itself.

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
npx vitest run --config vitest.sim.config.ts teams      # each style's best four, and every two-and-two of the best two,
                                                        #   each team picked for its own combo, three runs averaged, on every core -> docs/balance/teams.md (about 8 min)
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
