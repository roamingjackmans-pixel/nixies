---
paths:
  - "src/data/items.ts"
  - "src/scenes/{treadmill,travel,overworld,menus}.ts"
  - "tests/**/{items,treadmill,travel}*"
---

# Key items and getting about: Treadmill, Quick Retreat, Teleporter, registered items

Part of CLAUDE.md, split out so it loads only when you work in this area. The owner set these rules: do not change them without asking.

- The Treadmill (2026-12-09, `src/scenes/treadmill.ts`): a key item from the Snack Chef in Port Brine (the house
  beside the Care Club, script `snackChef`; after that he only checks bond). From the Bag it is set down where you
  stand (not on water) and you run in place at four times the scooter's pace (`STRIDE_MS`, 105 / 4 ms a step):
  every stride is a step (`Save.steps`, the Daycare's egg and the eggs you carry), nothing else (no grass, tamers or
  doors); the clock runs. An egg that is ready hatches and you hop back on; only B hops off, folding it back into
  the Bag.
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
