# GLASSFLAT RUNNER

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![make.fun rank](https://make.fun/badge/best-open-world-game-20261224-0000/Abkhas/ow-glassflat-vm-20261225/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![make.fun reward](https://make.fun/badge/best-open-world-game-20261224-0000/Abkhas/ow-glassflat-vm-20261225/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

Sail a wind-sled across a vast salt-glass desert to relight 9 storm
beacons before a sandstorm wall crosses the flat. The Glintwater
tide — a wide teal flooded channel with green reed banks, stilt
tollhouses and ferry rafts poling salt crates — cuts the flat in
two, and every northbound route must cross it. Three priced ways
over: the plank causeway in 2:40 for a 12-salt toll (dry hull),
the pan ford in 4:10 cracking your hull by 18%, or the ridge road
in 7:45 while the storm gains — and if Beacon 6 falls, the north
road is lost. Vessa, the rival runner, is racing the same beacon
line and her lit beacons turn red.

The flat is 123 km² (9.6 x 12.8 km) holding 166 named landmarks —
9 beacons, 18 priced crossings, 12 buried ruins, 36 salt villages,
48 waystone shrines, 37 named mirage pools and 6 tide tollhouses —
joined by 870 priced routes (every landmark prices a fast pan run
against a slow ridge run to its 9 nearest neighbours) and 225
tasks: 5 errands at every village (deliver salt, carry lens oil,
mend a sail, escort the cart, keep storm-watch), beacon relights,
ruin hull-patches, crossing runs and tide tolls. Wading the tide
drags the runners to a crawl; the causeway is fast only once the
12-salt toll is paid from your salt purse. Sail near a landmark to discover it; the etched chart inks the
whole route graph. Read gusts before they hit (dust devils, flag
lines, sail luff), and haul the lens crank at each dark beacon while
its light column rises and the next dark beacon glints on the
horizon, distance-tagged in kilometres. One storm crossing is about
12 minutes and ages as it runs — dawn crossing with the tide risen
and spray off the runners, day on the pan, dusk relights under an
indigo sky, then the storm-darkened grade: win by holding 7 or
more of the 9 beacons lit when the wall passes, and the north road
holds; fewer, and the storm took the flat. Lit beacons throw light
columns, the next dark beacon glints, and the tide rises (surge
foam, whitecaps, water washing over the causeway deck) as the
storm clock falls. At 0% hull you are stranded and must walk to a beacon.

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
- `game/src/glassPan.js` — pan vs ridge vs tide terrain, crack plates, fork
- `game/src/tideChannel.js` — Glintwater tide band, reed banks, plank causeway + toll gate, stilt tollhouses, ferry rafts
- `game/src/beacons.js` — relighting, crank, grade
- `game/src/stormWall.js` — the advancing storm curtain deadline
- `game/src/rivalSled.js` — Vessa racing the beacon line
- `game/src/etchedChart.js` — the map that matches the world
- `game/src/renderWorld.js` — dawn/day/dusk/storm phases, ranges, beacon columns, scene composition
- `game/src/hud.js` — slim strip, bare counts, task pill, priced decision ribbon (~15% chrome)
- `game/src/main.js` — state, input, game loop
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes the dossier)

MIT licensed; see LICENSE.
