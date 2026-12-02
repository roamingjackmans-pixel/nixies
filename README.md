# Nixies: Play with them All!

You are thirty-four, recently "restructured", and back in your childhood bedroom in Dozewater. Dr. Fennimore needs a
field assistant the world will not miss for a year. Outside, small round creatures called Nixies are playing in the
tall grass without a care, or a lease. Somewhere out there, the thing you built at your old job is putting little
collars on them.

Plays at **https://josephjackman.com/games/nixies/** on desktop (keyboard or gamepad) and on phones (on-screen buttons).

## How it plays

- **153 Nixies** in 74 families: 27 with three forms, 25 with two, 22 that stand alone, 4 of them legendary. Every
  evolution is a different creature, not a bigger one. Some evolve by level, some with an item, some when they adore
  you, some only at night, and some only when traded to a friend. The Nixipedia hints at how.
- **One deck, four Nixies.** Each Nixie knows five moves. Your party of four pools them into a 20-move deck. Each turn
  you draw four and play one; the Nixie that is out performs it with its own stats. Boosts belong to the Nixie that is
  out and are lost when it leaves; a knocked-out Nixie's moves stay in the deck.
- **Defense is flat.** Defense (or Sp. Def) is subtracted from every hit, but a hit always does at least 20%. 80
  Defense turns a 40 into 8 and a 120 into 40.
- **Constitution** is how many hits of one attack get full defense. After that, defenses drop to 40%. 60 Defense with
  3 Constitution takes 10, 10, 10 from three hits of 50; with 1 Constitution it takes 10, 26, 26.
- **Ten playstyles** instead of elemental types: Flurry (many hits, Momentum), Slugger (one huge hit), Bulwark
  (Defense, Guard, Constitution), Mystic (special attacks, Mana), Venom (Poison ignores defenses), Spiker (Thorns
  punish every hit), Nurturer (healing and draining), Berserker (pays HP, hits harder when hurt), Trickster (Quick
  moves, extra draws, Dodge) and Saboteur (stat drops, Exposed, tripping Constitution). Two of a style on your team
  Resonate; all four Resonate harder.
- **Every zone plays one style.** Its tamers and its Master Tamer lean on it, so a team that is a bad match has to
  change: catch something that isn't, and swap at a Care Club's Play Pen. You always keep four; a Nixie only leaves
  your party when another takes its place.
- **Nobody shows their next move**, computer or friend: watch what their Nixies are building up, and guess. (FlashGames
  runs still show the other tamer's next move, except on No Peeking days.)
- **Seven stats, plus genes, effort and temperament.** HP, Attack, Defense, Sp. Atk, Sp. Def, Speed, Constitution.
  Every Nixie is born with genes (graded D to S), earns effort from what it beats, and has one of 25 Temperaments.
- **Care Clubs** heal your Nixies with treats and playtime, hold the Play Pen (storage and team changes), and have a
  Friend Desk for trading and battling. If your whole team is knocked out, the local Nixies carry you back.
- **Key items instead of field moves:** a katana for bamboo, fireworks for cracked boulders, an inflatable flamingo
  for water, a headlamp for the dark. **Mixtapes** teach moves and never wear out.
- **Eight Master Tamers** (the first will not see you with fewer than four Nixies), **Synergy Solutions LLC**, a rival
  who peaked in high school, and the **World Tamer League**.
- **Accounts** are optional: the game plays offline and saves on the device. Sign in (the same account as the other
  games on the site) to keep the save in the cloud and to trade and battle with friends.
- **Five save slots.** New game asks which slot to start in (the first empty one is picked for you), **Load** on the
  title screen lists all five (who, where, stamps, Nixies, time played), and **Continue** picks up the one played
  last. Signed in, all five travel to the cloud together. **Quit** in the pause menu saves and goes back to the title.
- **Info** in the pause menu has five tabs: **Playstyles**, a **Glossary** of every word the game uses (HP,
  Constitution, Momentum, Poison and the rest, with the real numbers), your **Tamer Card**, **Options**, and **Stats**:
  fun numbers for the whole save slot (biggest hit, longest combo, times fainted, favourite move and more).
- **Install it** on a phone, tablet or computer: **Install app** on the title menu (or in Options) when the browser
  offers it (Chrome, Edge, Android). On iPhone and iPad it explains Share > Add to Home Screen; that copy keeps its own
  save, so sign in first. Installed, it opens with no browser bars, starts with no connection after the first visit,
  and loads the newest version whenever it is opened (switching right after the title if the connection is slow,
  never in the middle of a game; Options > New version when one turns up mid-game).
- **Fullscreen** (title menu and Options) turns full screen on and off where the browser can (not iPhone Safari). The
  installed app goes full screen by itself on the first tap or key; a browser tab does if you left it on last time.
  The choice is kept on the device, not in the save.

## FlashGames mode

Nixies is in the rotation of **FlashGames** (josephjackman.com/games/flashgames/). Opened with `?flash=<code>` it skips
the title, the save and the account: a seeded team of four fights tamer after tamer until the clock runs out or the
team is wiped. Score: 100 per knock-out, 300 per tamer beaten plus 25 for each one before, 2 per HP left after a win.
The modifiers are in `src/flash/mods.ts` (and `public/flash.json`, written from it).

## Run it locally

```powershell
cd C:\dev\Nixies; npm install
npm run dev        # the account server on :3031 (from ..\Shoallhell) + the game on http://localhost:5190/games/nixies/
```

See CLAUDE.md for the layout of the code, the rules that are easy to break, and how it ships.
