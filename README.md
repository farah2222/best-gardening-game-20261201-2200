# Bloomstead 🌻

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/farah2222/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/farah2222/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Bloomstead** is a complete, original gardening game that runs entirely in your
browser — no network, no installs, no accounts. Plant seeds in your beds, water
them with the can, shoo away aphids, and harvest through four changing seasons.
Sell your crops, buy new seeds and upgrades, and grow from a single sunny bed
into a garden worth bragging about.

## The garden

- **6 original crops** — Sunpetal, Ember Carrot, Skyberry, Moonmelon, Golden
  Pumpkin and Whisper Herb — each with its own growth time, water need, price
  and favourite season.
- **Real growth stages** — seed → sprout → growing → mature → glowing
  harvestable, each drawn distinctly on the canvas.
- **Watering can in hand** — a drawn can follows your cursor; the can holds a
  limited amount of water and refills at the pond.
- **Seasons & calendar** — Spring, Summer, Autumn and Winter cycle every 7
  days, changing the palette, growth speed and which crop thrives. The season
  strip and day counter are always on screen.
- **Weather & day/night** — rain waters every plot for free; the sun arcs
  across the sky and the garden dims into evening.
- **Pests** — aphids and snails slow your crops; click them to shoo them, or
  buy the Scarecrow to keep them away.
- **Economy & progression** — sell harvests for coins, buy seeds, unlock new
  crops as you level up, and spend coins on upgrades: an extra bed, a
  sprinkler, a scarecrow, rich compost and a bigger can.
- **Goals** — a rotating list of garden goals pays coins and XP.
- **Juice** — particles on every plant, water and harvest, squash-and-stretch
  sprouts, floating +coin text, and fully synthesized WebAudio blips and a
  gentle background pad (M to mute).

## How to play

| Action | How |
| --- | --- |
| Plant | Pick a seed (click, or keys 1–6), then click an empty plot |
| Water | Pick the watering can (W), then click a planted plot |
| Harvest | Click a glowing, ready crop |
| Shoo a pest | Click the aphid or snail |
| Refill the can | Click the pond (bottom-right of the garden) |
| Buy seeds | Shift-click a seed in the shop (or double-click) |
| Pause / mute / restart | P · M · R |
| Water hovered plot | Space |

Crops only grow overnight when they have had enough water. Rain waters
everything for free. Each season's favourite crop grows an extra step a day.

## How to run

Serve the `game/` folder with any static server and open `index.html`:

```sh
cd game
python3 -m http.server 8080
# open http://localhost:8080
```

Or `npx serve game`. The game makes zero network requests — every script,
style and sound is a local file or synthesized in code.

## Layout

- `game/index.html` — page shell and interface
- `game/styles.css` — garden interface styles
- `game/js/crops.js` — crop, season and quest definitions
- `game/js/state.js` — game state, economy, day cycle, screenshot scenes
- `game/js/render.js` — Canvas 2D drawing: beds, crops, pests, pond, weather
- `game/js/audio.js` — synthesized WebAudio sounds and background pad
- `game/js/ui.js` — DOM interface: shop, basket, goals, upgrades, calendar
- `game/js/main.js` — game loop, input, screens
- `main.ts` — hand-in program (writes `game/`, `screenshots/`, `dossier.json`)
- `screenshots/` — real renders of the game

## License

MIT — see [LICENSE](LICENSE).
