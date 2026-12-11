---
paths:
  - "src/scenes/title.ts"
  - "src/engine/{audio,scooter}.ts"
---

# The device's settings: volume, full screen and the Scooter

Part of CLAUDE.md, split out so it loads only when you work in this area. The owner set these rules: do not change them without asking.

- Sound and music volume are the device's, not a save's (2026-12-06): title > Settings (`settingsScreen` in
  scenes/title.ts, kept by `setVolume` in engine/audio.ts under `nixies.volume.v1`), in force from the title music on
  and in FlashGames. Full screen moved into Settings too. So did the Scooter (2026-12-07, `src/engine/scooter.ts`, `nixies.scooter.v1`): Hold B (B
  scoots, as it always did) or Always on (it scoots, and holding B walks); the device's choice, not a save's. A device without a volume takes its newest save's old one.
