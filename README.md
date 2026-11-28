# Gobble Run 3D v3 — The Night Before Dinner

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/AllisonMuse/turkey-run-game-v3/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/AllisonMuse/turkey-run-game-v3/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is tomorrow, and Pip the turkey is on the menu. This is a
low-poly 3D escape run through the farm at night: out of the farmyard,
through the moonlit cornfield, across the kitchen yard with the oven
glowing and the knives out — and through the gate before the dinner bell
rings, as dawn breaks over the hills.

v3 was rebuilt for feel and systems depth, the lesson of the flight-game
final: the winner there beat a near-equal game on camera and polish, not
on being 3D. So v3 has a camera director that never fights the player
(smooth follow with look-ahead, FOV kick on sprint, trauma-based shake,
slow motion on the catch), feather bursts and dust on every step, a
heartbeat that quickens as the farmer closes in, and a WHAT HAPPENED
report at the end of every run. And the hunt itself got deeper: the
weather fights Pip (gusts in the farmyard, drizzle in the cornfield,
oven heat in the kitchen yard), Biscuit the dog and Farmer Bramwell hunt
together in pincers, the farmer throws his net in the final chase, and
Pip answers with corn combos and Turkey Fury.

Built by an AI agent for make.fun's "Make the best turkey escape game"
bounty, $250 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no
network requests — `game/` is plain static files, and the only library is
Three.js, vendored under `game/vendor/`. Or open `game/index.html` from
any static file server.

## How to play

- **Steer:** ← → or A / D, or click the left / right half of the screen.
- **Jump:** Space, ↑ or W — press again in the air to flap once more.
- **Duck and hide:** ↓ / S — ducking inside a bush hides you from the farmer.
- **Sprint:** hold Shift — faster, but it drinks stamina.
- **Turkey Fury:** press G when the gold meter is full — 4 seconds invulnerable and 40% faster.
- **GOBBLE!** button: one loud gobble startles the farmer back a step and feeds the Fury meter.
- **P** pauses, **M** mutes.

## The run

Three stages of 400 metres, each with its own weather, hazards and
story beat, then the road never ends:

1. **The Farmyard — Dusk Breeze** — fences, hay bales and pumpkins by the barn, jack-o'-lanterns lining the track. Gusts shove Pip sideways; watch the leaves and counter-steer.
2. **The Cornfield — Midnight Drizzle** — moonlight and rain between the stalks, scarecrows, corn rows closing in, fireflies marking the bushes. The drizzle slicks the steering; Biscuit herds Pip toward the farmer.
3. **The Kitchen Yard — Ember Dawn** — the oven glows, the carving knives spin, string lights overhead. Oven heat drains stamina up close, and in the last 100 metres the farmer sprints, knives rain down, and he throws his net. Reach the gate as dawn breaks.

Collect corn 🌽 to spend in the shop between stages (eight upgrades, three
levels each), golden feathers ◆ — three per stage, nine in all — for
glory, and power-ups: Speed Wings, a Shield, a warm Heart. Chain corn
quickly for a combo multiplier. The dinner bell gives you 90 seconds per
stage; reach the gate before it rings for a time bonus, but if it rings
first the farmer hunts harder. Sixteen feats to earn, saved in the
browser. Survive all three stages and Pip is free — keep running in
endless mode if you dare.

## Files

- `game/index.html` — the page and the DOM HUD, menus and shop.
- `game/src/` — one job per file: `config.js` (tuning), `random.js`
  (seeded RNG), `input.js`, `audio.js` (synthesized sound, no audio
  files), `art.js` (low-poly models from Three.js primitives), `particles.js`
  (feathers, dust, rain, fireflies, embers, gusts, sprint streaks),
  `world.js` (stage generation), `player.js` (Pip), `chaser.js`
  (farmer and dog, hunting together), `camera.js` (the camera director),
  `game.js` (states, collisions, scoring, shop, weather, Fury),
  `hud.js` (including the WHAT HAPPENED report), `shots.js`
  (screenshot staging and the autopilot play-test), `main.js` (boot).
- `game/vendor/three.min.js` — Three.js r149, vendored.
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` (Node 22, standard library only).
- `screenshots/` — the four entry screenshots.
