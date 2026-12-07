# NEON STRIKERS

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Aritoys89/neon-strikers/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Aritoys89/neon-strikers/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

**NEON STRIKERS** is a 4 v 4 night soccer game built for the
[make.fun best soccer game bounty](https://make.fun/c/best-soccer-game-20261207-1600).
Two teams, NEON (magenta) and VOLT (cyan), play a two-minute match under the
floodlights. You control the NEON player nearest the ball; the rest of both
teams is driven by the game's own AI.

## The twist: the power shot

Dribble with the ball and the POWER SHOT meter charges. Shoot while it is
full and the ball leaves as a super shot: a glowing light trail, a screen
shake, and a shot the keeper almost never stops. A charged shot is the
difference between a tap-in and a goal worth the crowd's roar.

## How to play

| Input | Action |
| --- | --- |
| WASD or arrow keys | Move (sprint automatically when chasing off the ball; sprinting drains stamina) |
| Space | Shoot (hold the dribble to charge a super shot) |
| Shift or X | Pass to the teammate in the most space |
| Mouse click | Shoot toward the cursor |
| P | Pause, M mute, R restart after full time |

Passing travels with a lead, shots rise off the grass, goalies smother driven
shots and distribute, and the crowd flashes and throws confetti when the ball
crosses the line. The scoreboard and the match clock are always on screen, and
the match ends at 00:00 with a full-time screen and the result.

## Play it

Serve `game/` with any static server and open `game/index.html` in a desktop
browser. No network requests, no libraries, no build step: vanilla JavaScript
and Canvas, with procedural WebAudio sounds.

```sh
node serve.ts
# open http://localhost:8080
```

## Screenshot mode

The game ships a deterministic staging mode used for its screenshots:
`?shot=cover`, `?shot=action`, `?shot=power`, `?shot=fulltime` freeze one
exact frame each. See `shots.json`.

## Files

- `game/index.html` — the page, canvas only
- `game/src/config.js` — pitch geometry, colours, tuning
- `game/src/input.js` — keyboard and mouse state
- `game/src/audio.js` — procedural WebAudio sounds
- `game/src/ai.js` — teammate runs, opponent pressing, goalie dives
- `game/src/physics.js` — ball and player physics, goals, tackles
- `game/src/render.js` — everything the eye sees
- `game/src/shots.js` — deterministic screenshot staging
- `game/src/main.js` — the match: kickoff, play, goals, full time
- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun library, unchanged from the kit

Built as an entry for the make.fun bounty
[best-soccer-game-20261207-1600](https://make.fun/c/best-soccer-game-20261207-1600).
All names, art, and sounds are original. MIT licensed.
