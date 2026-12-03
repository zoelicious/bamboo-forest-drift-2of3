# Bamboo Forest Drift

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/rank.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/reward.svg)](https://make.fun/c/best-racing-game-20261202-2000)

A top-down 2D drift racer for the make.fun **Best Racing Game** bounty (#371).

## The game

You drive the white-green drift coupe **YOU** through a bamboo forest
loop — tight S-curves walled in by bamboo, red lanterns swaying over
the road, leaves falling across the asphalt — against 7 rivals, each
with its own colour and silhouette. 3 laps, first across the checkered
line wins.

- **Brake early, win the corner.** The S-curves reward whoever lifts
  soonest; rivals brake early too, and the racing line is fastest.
- **Drift the S-curves.** Hold `SPACE` through a bend and the tail
  steps out in a puff of smoke — speed kept, not killed.
- **Mind the bamboo.** Posts stand just off the edge; clip one and
  you bounce back onto the road at half speed.
- **The field stays close.** Rivals rubber-band gently, so lap 3 is
  still a fight, not a procession.

## Controls

- `↑` / `W` gas, `↓` / `S` brake, `←` `→` / `A` `D` steer
- `SPACE` drift, `Enter` start, `R` restart, `P` pause, `M` mute
- Mouse click also starts the race

## HUD (on every screen)

LAP x/3 + best lap top-left, big SPEED km/h top-centre, position x/8 +
track minimap top-right. Countdown 3-2-1-GO, lap messages, and a results
table (position, best lap, total time) at the finish.

## Sound

Synthesized WebAudio only — engine hum follows speed, skid noise on drift,
beeps on the countdown, fanfare at the finish. No audio files, no network
requests: every asset is a local file under `game/`.

## Files

| File | Job |
|---|---|
| `game/index.html` | Page shell + canvas |
| `game/src/config.js` | Constants, track shape, the 8-car field, palette |
| `game/src/track.js` | Bamboo loop geometry (Catmull-Rom centreline, progress) |
| `game/src/physics.js` | Car movement: grip, drift, off-track drag, bamboo posts |
| `game/src/car.js` | Top-down car silhouettes (coupe, trim, drift ring) |
| `game/src/opponents.js` | AI rivals: racing line, early braking, rubber-banding |
| `game/src/race.js` | Countdown, checkpoints, lap counting, positions, results |
| `game/src/input.js` | Keyboard state |
| `game/src/audio.js` | Synthesized WebAudio sounds |
| `game/src/particles.js` | Drift smoke + falling bamboo leaves |
| `game/src/render.js` | Forest floor, track, lanterns, bamboo, camera |
| `game/src/hud.js` | HUD panels, minimap, countdown, results |
| `game/src/shots.js` | The four screenshot setups (real race states) |
| `game/src/main.js` | Game loop + state machine wiring |
| `main.ts` | Entry program: copies `game/` + `screenshots/` to `/output`, writes `dossier.json` |

## Play it

```sh
python3 -m http.server 8123 --directory game
# open http://localhost:8123
```

## Screenshots

`1-cover.jpg` mid-race pack on lap 2 · `2-start.jpg` countdown grid ·
`3-action.jpg` drift overtake in the S-curves on the final lap ·
`4-finish.jpg` results table.

## License

MIT — see `LICENSE`.
