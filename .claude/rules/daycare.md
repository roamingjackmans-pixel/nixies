---
paths:
  - "src/game/breed.ts"
  - "src/data/breeding.ts"
  - "src/scenes/{daycare,town}.ts"
  - "tests/**/{breed,daycare}*"
---

# The Daycare: breeding, eggs, hatching, the Nanny, and none in a Nuzlocke

Part of CLAUDE.md, split out so it loads only when you work in this area. The owner set these rules: do not change them without asking.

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
- Hatching (2026-12-09, `hatchEgg` in scenes/daycare.ts): the baby is shown with its name and sex, its genes graded D to S, its
  temperament's stats marked + (red) and - (blue), none for a neutral one (never the
  numbers), then Keep it / Let it go (B keeps; letting go asks again, No first): one let go counts as hatched and is
  in the Nixipedia, but never reaches the party or the pen. The nickname comes after.
- `src/game/breed.ts` — the Daycare's rules: pure and seeded like the battle rules (who can breed, what a baby gets,
  eggs over steps). `src/data/breeding.ts` — the egg groups and sex ratios. `src/scenes/daycare.ts` — the Nanny's
  desk, the eggs you carry (pause menu > Eggs) and the hatching scene. `Save.daycare` and `Save.eggs` hold it all.
