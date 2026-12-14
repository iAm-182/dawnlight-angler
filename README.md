# Dawnlight Angler

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/iAm-182/dawnlight-angler/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/iAm-182/dawnlight-angler/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete fishing game for the browser: cast far, read the bite, hold the green band.
Entered in the make.fun bounty [best-fishing-game-20261213-1200](https://make.fun/bounty/best-fishing-game-20261213-1200).

- **Cast** — aim left and right with the mouse or A/D, hold to charge, release to throw.
  The water shows its depth bands and the fish holding each one; every spot's bands sit
  at different ranges, so where you land matters as much as how far.
- **Bite** — watch the fish swim in under the surface, coloured by species. Nibbles dip
  the bobber a little; a real bite slams it under with a splash and expanding rings.
  Hooking a nibble scares the fish away.
- **Fight** — every species fights its own way, each with a readable tell: pike surge,
  eels and catfish dive, koi and darters zigzag. Reel to keep tension in the green band —
  the line itself changes colour with tension — and chain catches for streak bonuses.
- **Days and quests** — dawn to nightfall in about three minutes. Species favour phases
  of the day (the Lantern Goby rises only after dark), weather changes bite rates, three
  harbor quests rotate daily, and sixteen species from Glass Minnow to the legendary
  Golden Bramblefish fill the catch log.
- **Harbor shop** — sell the day's catch, then buy rods, bait, creels and new spots
  (Misty Pier, Reed Marsh, Deep Ledge, and the lantern-lit Sunken Wreck). Earn 4,000
  lifetime coins to become Harbor Master.

## Run it

Serve `game/` with any static HTTP server and open `index.html` in desktop Chrome.
No network requests: every script and sound is generated or vendored in the repo.

## Hand in

`MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to `out/`
and writes `out/dossier.json` with the kit's `buildDossier`.

## Layout

- `game/src/config.js` — species body plans, spots, rods, bait, fight tuning
- `game/src/quests.js` — daily quest dealing, progress and rewards
- `game/src/world.js` — simulation: aimed casts, bites, pattern fights, days, weather
- `game/src/render.js` — scene composition: dock, angler, line, particles
- `game/src/render-sky.js` — sky, sun and moon, birds, harbor silhouette
- `game/src/render-water.js` — water, depth bands, underwater fish, spot scenery
- `game/src/render-fish.js` — species-distinct fish bodies
- `game/src/render-panels.js` — HUD, quest strip, catch log, tension meter, shop
- `game/src/audio.js` — generated WebAudio effects and ambience
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — the game loop and mode routing
