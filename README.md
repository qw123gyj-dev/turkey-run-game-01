[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/qw123gyj-dev/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/qw123gyj-dev/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
# Gobble Run — A Turkey's Thanksgiving Escape

Thanksgiving is coming, the oven is already lit, and you are the turkey. **Gobble Run** is a 2D canvas escape game: outrun the farmer across the farmyard, slip through the barn, and dodge the carving knives in the kitchen — 1,200 metres to freedom.

The farmer chases, searches haystacks when you hide, and corners you when you dawdle. Fences, rolling pumpkins, hay bales, barrels, a glowing oven and swinging carving knives stand between you and the kitchen door. Grab corn and feed for score, snatch the rare golden feather, and don't let him catch you three times.

## How to run

No build step, no network — plain static files. Serve `game/` with any static server and open `game/index.html`:

```sh
node serve.ts
# then open http://localhost:8080
```

Or serve `game/` with `python3 -m http.server` or any static host and open `index.html`.

## Controls

- **Left / Right** (or **A / D**) — slow down / sprint
- **Space / Up / W** — jump; press again mid-air to flap
- **Down / S** near a haystack or bush — hide (hold to stay hidden)
- **P / Esc** — pause, **M** — mute, **R / Enter** — restart
- Mouse: click the on-screen buttons on the title and end screens

## The run

- **Farmyard (0–400m)** — fences, pumpkins, hay bales, corn to grab
- **The Barn (400–900m)** — darker, faster, barrels and bales
- **The Kitchen (900–1200m)** — the oven is lit, the carving knives swing
- Reach **1,200m** and you escape. Get caught 3 times and it's dinner.
- Hiding buys time: the farmer searches the haystack, gives up, and trudges off — but dive in too late and he spots you.

## Sound

All sounds are synthesized live with WebAudio (gobbles, flaps, pickup chirps, the "he sees you!" alarm). No audio files, no external assets.

## Structure

- `game/index.html` — the page, one canvas
- `game/src/config.js` — tuning, stages, palette, seeded random
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/turkey.js` — the turkey: physics, hiding, drawing
- `game/src/farmer.js` — the farmer: chase, search, lunge, drawing
- `game/src/hazards.js` — obstacles, pickups, hide spots, spawning, drawing
- `game/src/world.js` — the run: rules, scoring, stages, catching
- `game/src/render.js` — backgrounds, HUD, title / pause / end screens
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=start|play|kitchen|end`)
- `game/src/main.js` — frame loop and screen state machine
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `shots.json` — the four screenshot scenes and their seeds

## Entry

This is an entry for the [make.fun turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01?ref=z3g1zh14) — built as an original game for that competition.

## License

MIT — see [LICENSE](LICENSE).
