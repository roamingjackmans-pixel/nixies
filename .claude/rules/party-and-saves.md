---
paths:
  - "src/game/{state,parties}.ts"
  - "src/scenes/{town,menus,overworld}.ts"
  - "src/net/cloud.ts"
  - "tests/**/{parties,family}*"
---

# The party of four, one of each family, saved parties and waking after a loss

Part of CLAUDE.md, split out so it loads only when you work in this area. The owner set these rules: do not change them without asking.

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
