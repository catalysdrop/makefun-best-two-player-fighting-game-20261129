# Ember & Gale — Rooftop Rumble

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/catalysdrop/makefun-best-two-player-fighting-game-20261129/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/catalysdrop/makefun-best-two-player-fighting-game-20261129/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An entry for [Make the best two-player fighting game](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) on make.fun.

**Ember & Gale — Rooftop Rumble** is a complete two-player fighting game
that runs from its own files in a desktop browser, no network needed. Two
original fighters — Ember, the rooftop flame, and Gale, the night wind —
duel on a neon rooftop at dusk under string lights, first to 2 rounds.

- Two fighters on one screen, health bars, a 60-second round timer, round
  pips, and a round that ends with a winner (K.O., time, or draw replay).
- Moves with distinct reach and recovery: fast punch, long kick, and a
  per-fighter special — Ember's travelling Fireball, Gale's lunging
  Whirlwind. Blocking stops damage (1 chip), hits carry hitstun,
  knockback, hitstop freeze frames, sparks, and screen shake; a K.O.
  plays in slow motion.
- Keyboard for both players on one keyboard (P1: A/D/W/S + F/G/H;
  P2: arrows + ,/./), mouse for the menu buttons and rematch, and
  synthesised WebAudio sound effects (no audio files).
- The fight rules are a fixed-step simulation, so the staged screenshots
  (`?shot=start|play|end&seed=1`) replay the same fight every time.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. Or open `game/index.html` directly.

## Files

| File | Job |
| --- | --- |
| `main.ts` | Entry program: copies game/ + screenshots/, writes dossier.json |
| `game/index.html` | The page that loads the game, offline |
| `game/src/config.js` | Tuning, palette, move data, controls |
| `game/src/random.js` | Seeded RNG for the autopilot and screenshots |
| `game/src/audio.js` | Synthesised WebAudio sound effects |
| `game/src/input.js` | Keyboard + mouse input |
| `game/src/fighter.js` | One fighter: state machine and moves |
| `game/src/world.js` | The match: rounds, timer, hits, projectiles, particles |
| `game/src/render.js` | Canvas drawing: stage, fighters, HUD, banners |
| `game/src/shots.js` | Staged screenshot scenes (real rules, autopilot) |
| `game/src/main.js` | Boot, fixed-step loop, screens |
| `serve.ts` | Tiny static server for local play |

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
