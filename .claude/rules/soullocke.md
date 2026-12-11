---
paths:
  - "src/**/soul*.ts"
  - "src/world/rules.ts"
  - "src/scenes/funeral.ts"
  - "src/net/cloud.ts"
  - "tests/**/{soullocke,memorial,rules}*"
---

# Soullocke and the end of a run: the owner's binding answers, its files, the Memorial

Part of CLAUDE.md, split out so it loads only when you work in this area. The owner set these rules: do not change them without asking.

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
- A run that ends (Nuzlocke or Soullocke) goes to the title screen's Memorial and its save slot is emptied; the Load
  screen can delete a slot (2026-12-02).
- Soullocke is three files named soul.ts: `src/game/soul.ts` (the rules, pure: each side tells the other what it
  has with `stateOf`, and applies what it hears with `take` and `reconcile`; there are no events to miss),
  `src/net/soul.ts` (`SoulLink`: the room on the relay, the hello that agrees which run this is, reconnecting) and
  `src/scenes/soul.ts` (the title's screens, the waiting box on the engine's `gate` layer, `settle` and the Play
  Pen for two). `Save.soul` marks the save, `Nixie.area` is what pairs two Nixies. No server change was needed.
- `src/net/cloud.ts` also keeps the Memorial (`nixies.memorials.v1` and `memorials` in the cloud bundle) and
  empties slots (`deleteSlot`, `retireRun`). `src/scenes/funeral.ts` draws funerals, the run's end and the Memorial.
