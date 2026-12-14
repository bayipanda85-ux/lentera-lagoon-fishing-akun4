# lentera-lagoon-fishing-akun4

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/bayipanda85-ux/lentera-lagoon-fishing-akun4/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/bayipanda85-ux/lentera-lagoon-fishing-akun4/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Lentera Lagoon** — a complete, original dawn-to-dusk fishing game. One dock,
a string of paper lanterns, eleven invented lagoon species (Ember Sardine to the
Lantern Leviathan, a living lantern reef), and 210 seconds of fishing day.

## How to play

- **Aim** with the mouse; **hold click / SPACE** to charge the cast and watch the
  dotted trajectory, release to throw. Cast distance is depth: the Shallows bite
  fast, the Lantern Reef fights fair, the Deep Channel hides monsters. Wind drifts casts.
- **Strike** the instant the red `!` appears — a fast strike is a PERFECT HOOK
  that stuns the fish; striking at a nibble scares it off.
- **Fight**: hold to reel and keep line tension in the green sweet spot, ease off
  when it runs red or the fish surges, lean with **A/D** against its runs.
  Snap the line and it is gone; land it and it sells for coins, combos multiply.
- **Shop (B)**: upgrade bamboo rod, braided line, paper lantern and woven basket;
  buy Pink Shrimp, Glow Grub or Festival Feast bait (keys **1–4** to equip).
- **Logbook (L)**: all 10 species, best weights, and where the missing ones live.
- **Quests**: land 5 fish, a 6 kg monster, log 5 species, earn 250 coins — tracked live in the goal HUD.
- **Lantern Frenzy**: bells ring every ~45 s for a 14-second frenzy — bites come twice as fast,
  rare fish (and the Leviathan) rise, and every sale pays +50%. Catch cards show rarity
  (Common/Rare/Epic/Legendary), perfect hooks hit slow-motion, fish leap at the surface,
  and your best day score persists between days.
- Day cycle dawn → midday → dusk (lanterns and lighthouse light up, rare fish rise),
  ambient patterned fish, seaweed/coral/bubbles/ripples/particles, and fully
  synthesized WebAudio (water, cast, plip, bite bell, reel, fanfare, coins).
  **P** pause, **M** mute.

## Run it

```sh
cd game && python3 -m http.server 8080   # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in build (dossier)
```

Static files only, no network, no assets — all art is canvas paths and all sound
is WebAudio synthesis. Source is split by job: `game/src/species.js` (fish, bait,
quests), `game/src/art.js` (lagoon, dock, fisher, fish), `game/src/audio.js`
(synthesized sound), `game/src/main.js` (game loop, fight, shop, logbook, HUD).

---
Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards
