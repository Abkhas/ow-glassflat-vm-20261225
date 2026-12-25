# GLASSFLAT RUNNER

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![make.fun rank](https://make.fun/badge/best-open-world-game-20261224-0000/Abkhas/ow-glassflat-vm-20261225/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![make.fun reward](https://make.fun/badge/best-open-world-game-20261224-0000/Abkhas/ow-glassflat-vm-20261225/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

Sail a wind-sled across a vast salt-glass desert to relight 9 storm
beacons before a sandstorm wall crosses the flat. Every crossing is a
priced choice: the fast glass pan in 4:10 cracks your hull by 18%, or
the slow ridge road in 7:45 lets the storm gain — and if Beacon 6
falls, the north road is lost. Vessa, the rival runner, is racing the
same beacon line and her lit beacons turn red.

The flat is 123 km² (9.6 x 12.8 km) holding 160 named landmarks —
9 beacons, 18 priced crossings, 12 buried ruins, 36 salt villages,
48 waystone shrines and 37 named mirage pools — joined by 839 priced
routes (every landmark prices a fast pan run against a slow ridge
run to its 9 nearest neighbours) and 219 tasks: 5 errands at every
village (deliver salt, carry lens oil, mend a sail, escort the cart,
keep storm-watch), beacon relights, ruin hull-patches and crossing
runs. Sail near a landmark to discover it; the etched chart inks the
whole route graph. Read gusts before they hit (dust devils, flag
lines, sail luff), and haul the lens crank at each dark beacon while
its light column rises and the next dark beacon glints on the
horizon, distance-tagged in kilometres. One storm crossing is about
12 minutes; win by holding 7 or more of the 9 beacons lit when the
wall passes. At 0% hull you are stranded and must walk to a beacon.

## Play

Serve `game/` with any static server and open `index.html` in desktop
Chrome. No network, no build step, no library.

- WASD / arrows — steer and trim the sail (Shift trims too)
- E — hold beside a dark beacon to haul the lens crank
- M — etched-glass chart (ink only where you have sailed)
- P — pause; R — new crossing after the grade; 0 — mute

## Layout

- `game/src/data.js` — 160 landmarks, 219 tasks, 839 priced routes, counts computed from tables
- `game/src/projection.js` — oblique perspective, haze, scale falloff
- `game/src/brushSprites.js` — painterly brushwork, towers, tents, carts
- `game/src/sail.js` — sled physics and the runner hauling the rope
- `game/src/wind.js` — wind, gusts, dust devils made visible
- `game/src/glassPan.js` — pan vs ridge terrain, crack plates, fork
- `game/src/beacons.js` — relighting, crank, grade
- `game/src/stormWall.js` — the advancing storm curtain deadline
- `game/src/rivalSled.js` — Vessa racing the beacon line
- `game/src/etchedChart.js` — the map that matches the world
- `game/src/renderWorld.js` — sky, ranges, horizon, scene composition
- `game/src/hud.js` — slim bar, task ribbon, priced decision ribbon
- `game/src/main.js` — state, input, game loop
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes the dossier)

MIT licensed; see LICENSE.
