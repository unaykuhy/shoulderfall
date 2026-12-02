[![Competition](https://img.shields.io/badge/make.fun-competition-6eaa72)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://img.shields.io/badge/Rank-pending-9aa3ad)](https://make.fun/c/best-arcade-game-20261201-2000)
[![Reward](https://img.shields.io/badge/Reward-pending-9aa3ad)](https://make.fun/c/best-arcade-game-20261201-2000)

# SHOULDERFALL

**Hold the line from behind the shoulder.** Warden Ryn defends Plaza Gerbang through ten escalating zombie waves, faces Gatebreaker at wave 5, and must defeat FinalBoss at wave 10. The game runs locally from its own static files and uses original procedural visuals and sound.

## Controls

- **WASD** move; **mouse** aim; **left click** fire
- **Shift** dash; **E** photon bomb
- **1 / 2 / 3** choose Pulse Rifle, Scatter, or Sidearm; **R** reload or restart
- **Esc / P** pause; **M** mute

## Run

Run the local static server with Node.js 22.18 or later, then open the local URL in Chrome. This serves the Three.js module over localhost and works offline:

```sh
node serve.ts
```

Then open `http://localhost:4173`.

## Source outline

The game is split into authored modules under `game/src/`: `main.js` wires the run loop and menus; `config.js` holds the Plaza Gerbang, Warden, weapon, enemy, wave, and combo values; `player.js`, `zombies.js`, `weapons.js`, and `shots.js` run deterministic combat; `world.js`, `render.js`, and `hud.js` build the arena and cockpit; `input.js`, `audio.js`, and `random.js` keep controls, sound, and seeded runs isolated. All runtime assets remain under `game/`.

The focused checks are `node tests/progression.cjs` for waves, bosses, summons, movement, ammo, and seeded values, and `node tests/shots.cjs` for the three weapon paths and judging setups. `node main.ts` emits a deterministic source inventory.

## Competition

Entry owner: [unaykuhy/shoulderfall](https://github.com/unaykuhy/shoulderfall). Competition: [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000). Rank and reward badges remain pending until an entry is judged.
