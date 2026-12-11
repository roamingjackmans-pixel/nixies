---
paths:
  - "src/world/**"
  - "src/scenes/{overworld,worldmap,regionmap}.ts"
  - "src/game/clock.ts"
  - "src/main.ts"
  - "tests/**/{world,habitat,roads,clock,worldmap,playtime}*"
---

# The world: day and night, wild Nixies by the light, maze routes, roadblocks and the maps

Part of CLAUDE.md, split out so it loads only when you work in this area. The owner set these rules: do not change them without asking.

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
- `src/world/habitat.ts` — where each kind of Nixie lives (read from the maps' own wild tables) and `REGION`, the
  grid the region map is drawn on. `src/scenes/regionmap.ts` draws it. The Nixipedia entry has two pages, About and
  Where; Where flashes the places a Nixie can be met, and says nothing until you have befriended one.
- The pause menu's Map (2026-12-06, `src/scenes/worldmap.ts`): the arrows move between places (`stepFrom`), A opens
  a place's wild Nixies by light (`areaWilds` in habitat.ts).
