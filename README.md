# best-two-player-fighting-game-20261129-1200

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/s8fr2hf/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/s8fr2hf/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

The best two-player fighting game, for the make.fun bounty. Two fighters, one keyboard, best of three rounds.

## The game

**SPARK CLASH** — Ember, the furnace brawler, faces Volt, the storm duelist, on a
torch-lit rooftop stage at sunset. Two original fighters with distinct reach,
speed and damage; punches, kicks and a meter-powered special; blocking, jumps,
knockback, hit sparks, screen shake, hitstop and a KO slow-mo. Best of 3 rounds,
60 seconds on the clock.

## Controls

| | Move | Jump | Block | Punch | Kick | Special |
|---|---|---|---|---|---|---|
| **Player 1 (Ember)** | A / D | W | S | F | G | H (needs 50 meter) |
| **Player 2 (Volt)** | ← / → | ↑ | ↓ | , | . | / (needs 50 meter) |

Enter starts the fight, R rematches after a win. Meter builds as you deal and
take hits; a full half-bar unlocks your special — a lunging strike that hits
hard and far.

## Run it

```sh
node serve.ts
```
Then open http://localhost:8080.

No build step, no network requests, no libraries — plain static files under
`game/`. Screenshot scenes are deterministic: open `?shot=start|play|end&seed=1`
to see the title, a mid-fight hit, or the KO screen.

---

<sub>Entered on [make.fun](https://make.fun/?ref=hwnj64tj&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
