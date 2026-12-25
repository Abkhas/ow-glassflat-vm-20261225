# GLASSFLAT RUNNER

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![make.fun rank](https://make.fun/badge/best-open-world-game-20261224-0000/Abkhas/ow-glassflat-vm-20261225/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![make.fun reward](https://make.fun/badge/best-open-world-game-20261224-0000/Abkhas/ow-glassflat-vm-20261225/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

Sail a wind-sled across a vast salt-glass desert and raise its land.
The crossing is read as a journey through depth: your sled fills the
near foreground, the plank causeway converges under its runners to a
single vanishing point — Vessa's red sail small on the deck ahead,
the priced ramp, ford and ridge painted on the ground itself — and
the beacon districts stand hazed and small on the horizon, paler the
farther they lie, with one named destination labelled in the
distance. The HUD stays out of the way: hold counter, storm clock,
hull, and the three priced ways over.
Every one of the 9 storm beacons anchors a district of the flat:
dark, the district lies sunken 12 m down as a grey cracked basin
that drags your runners and cracks your hull; haul the lens crank
and the ground itself climbs with the light column — strata cliff
face growing, green flooding out from the tower, salt rock shedding
off the rim — until the district stands raised for good as a
terraced plateau up to +48 m over the pan, its ramp switchbacks cut
into the cliff and every priced route across it repriced fast and
hull-safe (35–68 routes per district, 483 of 870 in all). Abandon
the crank and the land sinks back. Vessa, the rival runner, races
the same causeway ahead of you under a red sail — 120 m up the deck
with her own clock to Lastlight — raising the same districts
red-rimmed, and if Beacon 6 stays sunken the north road is lost.

The flat is 123 km² (9.6 x 12.8 km) holding 166 named landmarks —
9 beacons, 18 priced crossings, 12 buried ruins, 36 salt villages,
48 waystone shrines, 37 named mirage pools and 6 tide tollhouses —
joined by 870 priced routes (every landmark prices a fast pan run
against a slow ridge run to its 9 nearest neighbours, and a raised
district rewrites the price of every route crossing it) and 225
tasks: 5 errands at every village (deliver salt, carry lens oil,
mend a sail, escort the cart, keep storm-watch), beacon relights
that raise districts, ruin hull-patches, crossing runs and tide
tolls. The Glintwater tide cuts the flat in two, and the priced
choice at every fork is height: climb the ramp in 2:40 for 12 salt
onto the +42 m plateau, ford the sunken basin in 4:10 cracking your
hull by 18%, or take the ridge road in 7:45 while the storm gains.
Sail near a landmark to discover it; the etched chart inks raised
districts green with their heights and sunken ones hatched at
−12 m. Read gusts before they hit (dust devils, flag lines, sail
luff), and haul the lens crank at each dark beacon while its
district rises under you and the next dark beacon glints on the
horizon. One storm crossing is about 12 minutes and ages as it runs
— dawn with a district rising, day on the pan, dusk relights under
an indigo sky, then the storm-darkened grade: win by holding 7 or
more of the 9 districts raised when the wall passes, and the north
road holds; fewer, and the storm took the flat. Raised ground is
fast and hull-safe, sunken ground drags and cracks, and the tide
rises as the storm clock falls. At 0% hull you are stranded and
must walk to a beacon.

## Play

Serve `game/` with any static server and open `index.html` in desktop
Chrome. No network, no build step, no library.

- WASD / arrows — steer and trim the sail (Shift trims too)
- E — hold beside a dark beacon to haul the lens crank
- M — etched-glass chart (ink only where you have sailed)
- P — pause; R — new crossing after the grade; 0 — mute

## Layout

- `game/src/data.js` — 166 landmarks, 225 tasks, 870 priced routes, 9 beacon districts, counts computed from tables
- `game/src/projection.js` — oblique perspective, haze, scale falloff
- `game/src/brushSprites.js` — painterly brushwork, towers, tents, carts
- `game/src/sail.js` — sled physics and the runner hauling the rope
- `game/src/wind.js` — wind, gusts, dust devils made visible
- `game/src/glassPan.js` — pan vs ridge vs tide terrain, crack plates, fork
- `game/src/tideChannel.js` — Glintwater tide band, reed banks, plank causeway + toll gate, stilt tollhouses, ferry rafts
- `game/src/beacons.js` — relighting raises the district, crank, grade
- `game/src/uplift.js` — raised cliff plateaus, sunken basins, ramp switchbacks, height labels
- `game/src/stormWall.js` — the advancing storm curtain deadline
- `game/src/rivalSled.js` — Vessa racing the beacon line
- `game/src/etchedChart.js` — the map that matches the world
- `game/src/renderWorld.js` — dawn/day/dusk/storm phases, ranges, beacon columns, scene composition
- `game/src/hud.js` — slim strip, bare counts, task pill, priced decision ribbon (~15% chrome)
- `game/src/main.js` — state, input, game loop
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes the dossier)

MIT licensed; see LICENSE.
