# Emberfall Vale

![Bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)
![Rank](https://make.fun/badge/best-survival-game-20261130-2200/kansudo/best-survival-game-20261130-2200/rank.svg)
![Reward](https://make.fun/badge/best-survival-game-20261130-2200/kansudo/best-survival-game-20261130-2200/reward.svg)

[Bounty page](https://make.fun/bounty/best-survival-game-20261130-2200)

**Emberfall Vale** is an original top-down survival game that plays offline in a desktop browser from static files. You are a ranger of the vale: gather wood, stone, berries and fibre by day, craft a torch, raise a campfire and a branch fence, and keep the fire lit — because wolves hunt after dusk, and firelight is the only thing they will not cross.

## How to play

- **WASD / arrows** — move. **Mouse** — click and hold a tree, rock, berry bush or grass tuft to gather it; click a wolf to scare it off.
- **E** — eat a berry (+26 hunger, +6 health). **T** — craft an Ember Torch (2 wood + 1 fibre): light that repels wolves for 60 seconds.
- **C** — build a campfire (5 wood + 3 stone): warm light that heals you and holds wolves at bay. **B** — build a branch fence (4 wood) that blocks wolves.
- **K** — recipes. **P** — pause. **M** — sound on/off. **R** — restart.
- Hunger drains faster at night; an empty belly eats your health. Survive **3 nights** to win.

## What is in the game

- A day/night cycle with dusk and dawn, a moon, stars and firelight that cuts through the dark.
- Health and hunger bars, a four-slot pack (wood, stone, berry, fibre), and a recipe panel that shows what you can afford.
- Gathering that leads to crafting that answers a danger: torches, campfires and fences against the night wolves.
- Weather: drifting clouds and rain. Rabbits hop by day; wolves howl and hunt by night.
- All art is drawn on canvas and all sounds are synthesized with WebAudio — no external assets, no network requests.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.
- `game/index.html` — the page. `game/src/` — one job per file: `config.js` (tuning), `random.js` (seeded RNG), `world.js` (terrain, time, weather), `player.js` (movement, hunger, health), `creatures.js` (wolves, rabbits), `craft.js` (recipes), `input.js` (keyboard and mouse), `audio.js` (synthesized sounds), `render.js` (all drawing and HUD), `shots.js` (deterministic screenshot presets), `main.js` (game loop).
- `screenshots/` — real renders of the game (1280×760): day cover, night at the campfire, building at dusk, and the recipe panel.
- `serve.ts` — local static server for play-testing (`node serve.ts`, then open http://localhost:8080).

## License

MIT — see `LICENSE`.
