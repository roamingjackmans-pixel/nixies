---
paths:
  - "src/game/{battle,ai,calc}.ts"
  - "src/scenes/{battle,encounter,progress}.ts"
  - "src/data/moves.ts"
  - "tests/**/{battle,luck,accuracy,combo}*"
---

# Battle rules: damage, defense, luck, the deck, experience and effort

Part of CLAUDE.md, split out so it loads only when you work in this area. The owner set these rules: do not change them without asking.

- Defense and Sp. Def are flat reductions, but a hit always does at least 20% of itself.
- Constitution = how many hits of one attack get full defense; later hits face 40% of it.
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
- Moves of a knocked-out Nixie stay in the deck. Boosts sit on the Nixie that is out and are lost when it leaves.
- Endure (Not Today, Grit Your Teeth, Death Wish; owner, 2026-12-11; Not Today is Quick, Endure only, costs 10% HP): once played, nothing knocks the Nixie out for
  the rest of that turn: not hits, recoil, Thorns, poison or an HP cost (`changeHp` and the Thorns in battle.ts). A foe
  that hits before it is played still can.
- Shuffled deck: draw 4, play 1, the rest are discarded; reshuffle when the deck runs out.
- Effort (2026-12-04): every foe beaten gives its full effort to every Nixie in the party but the dead, out or not,
  knocked out or not, at the level cap or not (`shareEffort` in calc.ts). Experience is still shared as before. Effort
  counts in full in Defense and Sp. Def: `DEF_SCALE` (0.7) lowers only the base and genes part of those two.
