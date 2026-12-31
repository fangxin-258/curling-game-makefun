# Northlight Curling Club

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/fangxin-258/curling-game-makefun/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/fangxin-258/curling-game-makefun/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

A complete top-down curling game for the desktop browser, built for the
make.fun "Make the best curling game" bounty. Eight ends against the Aurora
skip, an AI opponent that plans every reply by simulating candidate shots —
line, weight and turn — against the live position.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static file server. The game plays offline; every
file it loads is under `game/`.

- **Aim** — mouse: the skip's broom is your line, the dotted path previews
  where the stone will curl to at the weight shown.
- **Curl** — `Q` / `E` chooses which way the stone bends.
- **Weight** — hold `Space` or the mouse, release to deliver. The meter
  marks guard, draw and take-out weight.
- **Sweep** — hold `S`, `Shift` or the mouse while your stone runs:
  sweeping straightens the line and carries it farther, brush trail and all.
- `H` help · `M` sound · `R` restart.

Rules as played: six stones per team per end, closest stone to the button
counts with every nearer stone adding a point, the scoring team gives up
the hammer, free-guard-zone guards cannot be removed by the first four
stones, and stones crossing a side or back line leave play.

## Layout

- `game/` — the static game (`index.html`, `styles.css`, `src/` modules:
  config, physics, AI, audio, renderer, demo scenes, match flow).
- `screenshots/` — four real renders (`?shot=cover|aim|takeout|score`),
  stored as base64 text (`*.jpg.b64`) because the repository was pushed
  through a text-only channel.
- `main.ts` — hand-in program: copies `game/` to `/output` (or
  `MAKEFUN_OUTPUT_DIR`), materialises the screenshots back into JPEGs
  byte for byte, and writes `dossier.json` with the vendored
  `vendor/makefun-game.ts`.
- `serve.ts` — tiny local static server for development.

MIT licensed; see `LICENSE`.
