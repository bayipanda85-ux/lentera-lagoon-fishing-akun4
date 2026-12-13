# lentera-lagoon-fishing-akun4

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/bayipanda85-ux/lentera-lagoon-fishing-akun4/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/bayipanda85-ux/lentera-lagoon-fishing-akun4/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Lentera Lagoon** — a complete, original dawn fishing game. One dock, one paper
lantern, ten invented lagoon species (Ember Sardine to the legendary Golden
Sailfin), and 210 seconds of fishing day.

## How to play

- **Aim** with the mouse; **hold SPACE / mouse** to charge the cast, release to throw.
  Far casts reach deep water, where the rare, heavy fish live; the shallows bite fast.
- **Strike** the instant the `!` appears — a fast strike is a PERFECT HOOK that stuns the fish.
- **Fight**: hold to reel, ease off when tension runs red or the fish surges, and lean
  with **A/D** against its runs. Snap the line and it is gone; land it and it sells for coins.
- **Shop (B)**: upgrade rod, braided line, paper lantern and woven basket; buy Pink Shrimp,
  Glow Grub or Festival Feast bait (keys 1–4 to equip).
- **Logbook (L)**: every species, best weights, and where the missing ones live.
- **Quests**: land 5 fish, a 6 kg monster, 5 species, 250 coins — paid before last light.
- Combos, wind, nibble telegraphs, ambient fish, day cycle from dawn to dusk,
  synthesized water/cast/bite/reel/fanfare audio (M to mute, P to pause).

## Run it

```sh
cd game && python3 -m http.server 8080   # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in build (dossier)
```

Static files only, no network, no assets — all art is canvas paths and all sound
is WebAudio synthesis (`game/src/art.js`, `game/src/audio.js`, `game/src/species.js`,
`game/src/main.js`).

---
Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards
