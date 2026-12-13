# Dawnlight Angler

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/iAm-182/dawnlight-angler/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/iAm-182/dawnlight-angler/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete fishing game for the browser: cast far, read the bite, hold the green band.
Entered in the make.fun bounty [best-fishing-game-20261213-1200](https://make.fun/bounty/best-fishing-game-20261213-1200).

- **Cast** — hold mouse or Space to charge, release to throw. Farther casts reach deeper
  water, where heavier fish live.
- **Bite** — nibbles dip the bobber a little; a real bite slams it under with a splash.
  Hooking a nibble scares the fish away.
- **Fight** — reel to keep line tension in the green band. Surges are telegraphed;
  ease off in the red or the line snaps, and too much slack lets the fish shake free.
- **Days** — dawn to dusk in about three minutes. Species favour phases of the day,
  weather changes bite rates, and ten species from Glass Minnow to the legendary
  Golden Bramblefish fill the catch log.
- **Harbor shop** — sell the day's catch, then buy rods, bait, creels and new spots
  (Misty Pier, Reed Marsh, Deep Ledge). Earn 4,000 lifetime coins to become Harbor Master.

## Run it

Serve `game/` with any static HTTP server and open `index.html` in desktop Chrome.
No network requests: every script and sound is generated or vendored in the repo.

## Hand in

`MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to `out/`
and writes `out/dossier.json` with the kit's `buildDossier`.

## Layout

- `game/src/config.js` — species, spots, rods, bait, fight tuning
- `game/src/world.js` — simulation: casting, bites, fights, days, weather
- `game/src/render.js` — canvas drawing: sky, water, fish, angler, panels
- `game/src/audio.js` — generated WebAudio effects and ambience
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — the game loop and mode routing
