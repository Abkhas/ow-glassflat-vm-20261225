// SPDX-License-Identifier: MIT
// data.js — the flat itself: 9 beacons, 3 basins, 18 named crossings,
// 12 buried ruins, 36 salt villages, 48 waystone shrines, 37 named
// mirage pools, the Glintwater tide channel with 6 stilt tollhouses,
// one storm wall. Two terrains: amber glass pan, teal tide. World units are 4 m; the flat runs
// 2400 wide (west storm side to east ridge side) and 3200 deep
// (south start shore to the north road) = 9.6 x 12.8 km, 123 km2.
// Every count the title, sheet, README and HUD quote is computed
// from these tables — landmarks, tasks and priced routes alike.

export const WORLD = { w: 2400, d: 3200, unitM: 4 };
export const WORLD_KM2 = Math.round((WORLD.w * WORLD.unitM / 1000) *
  (WORLD.d * WORLD.unitM / 1000));
export const km = (units) => (units * WORLD.unitM / 1000).toFixed(1);

export const BEACONS = [
  { n: 1, name: 'Beacon 1 · Saltgate', x: 1150, y: 420, lit: true, hue: '#ffb84d' },
  { n: 2, name: 'Beacon 2 · Gullrest', x: 700, y: 820, lit: true, hue: '#ffb84d' },
  { n: 3, name: 'Beacon 3 · Panmouth', x: 1520, y: 900, lit: true, hue: '#ffb84d' },
  { n: 4, name: 'Beacon 4 · Crackle', x: 980, y: 1300, lit: true, hue: '#ffb84d' },
  { n: 5, name: 'Beacon 5 · Vessasmark', x: 1700, y: 1420, lit: true, hue: '#ffb84d' },
  { n: 6, name: 'Beacon 6 · Northroad', x: 1180, y: 1850, lit: false, hue: '#ffb84d' },
  { n: 7, name: 'Beacon 7 · Hazefoot', x: 620, y: 2150, lit: false, hue: '#ffb84d' },
  { n: 8, name: 'Beacon 8 · Ridgeend', x: 1760, y: 2280, lit: false, hue: '#ffb84d' },
  { n: 9, name: 'Beacon 9 · Lastlight', x: 1200, y: 2780, lit: false, hue: '#ffb84d' },
];

// The 9 beacon districts: the ground each beacon owns. Lit, a
// district stands raised heightM metres over the pan as a terraced
// cliff plateau; dark, it lies sunken 12 m down. Raising one is
// permanent and reprices every route whose midpoint crosses it.
export const DISTRICTS = BEACONS.map((b, i) => ({
  n: b.n,
  name: b.name.split('· ')[1] + ' District',
  x: b.x, y: b.y,
  rx: 400 - (i % 3) * 45, ry: 300 - (i % 3) * 34,
  heightM: [34, 29, 38, 32, 41, 42, 36, 45, 48][i],
}));
export function districtAt(x, y) {
  let best = null, bestScore = 1;
  for (const d of DISTRICTS) {
    const score = Math.pow((x - d.x) / d.rx, 2) + Math.pow((y - d.y) / d.ry, 2);
    if (score < bestScore) { bestScore = score; best = d; }
  }
  return best;
}

export const BASINS = [
  { name: 'South Basin', x: 1200, y: 700, rx: 950, ry: 620 },
  { name: 'Middle Basin', x: 1150, y: 1650, rx: 1050, ry: 640 },
  { name: 'North Basin', x: 1200, y: 2550, rx: 950, ry: 600 },
];

// 18 priced crossings: each signpost prices the fast glass pan against
// the slow ridge road before the runner commits.
export const CROSSINGS = [
  'Saltgate Fork', 'Gullrest Cut', 'Panmouth Toll', 'Crackle Split',
  'Vessasmark Bend', 'Northroad Fork', 'Hazefoot Cut', 'Ridgeend Toll',
  'Lastlight Split', 'Caravan Crossing', 'Mirrorpan Fork', 'Dustdevil Cut',
  'Tentfoot Crossing', 'Glintwater Fork', 'Postline Toll', 'Stormshadow Cut',
  'Hullcrack Split', 'Northshore Crossing',
].map((name, i) => ({
  name,
  x: 350 + ((i * 613) % 1750),
  y: 350 + i * 158,
  panTime: '4:10', ridgeTime: '7:45', hullCost: 18,
}));

export const RUINS = [
  'Sunken Bell', 'Glass Chapel', 'Drowned Cart', 'Mirage Pool',
  'Old Tollhouse', 'Salt Orchard', 'Broken Aqueduct', 'Gull Shrine',
  'Buried Tram', 'Mirror Tomb', 'Windmill Foot', 'Cartographers Camp',
].map((name, i) => ({
  name,
  x: 250 + ((i * 797) % 1950),
  y: 300 + ((i * 431) % 2700),
  found: false,
}));

export const RIVAL = { name: 'Vessa', sail: '#c94f3d' };

// The Glintwater tide: a flooded channel cutting east-west across the
// flat between the south and middle basins. Every northbound route
// crosses it — plank causeway (12 salt toll), pan ford (hull cracks),
// or the ridge detour (storm gains). Centreline + half-width in units.
export const TIDE_HALF = 190;
export function tideCenterY(x) { return 1420 + Math.sin(x * 0.0009) * 70; }
export const CAUSEWAY_X = 1180;
export const TIDE_TOLL_SALT = 12;
export const TOLLHOUSES = [
  'Saltgate Tollhouse', 'Reedfoot Tollhouse', 'Glintwater Tollhouse',
  'Causeway Tollhouse', 'Gullbank Tollhouse', 'Northford Tollhouse',
].map((name, i) => {
  const x = [300, 620, 940, CAUSEWAY_X, 1560, 1980][i];
  return { name, x, y: tideCenterY(x) + TIDE_HALF + 40, toll: TIDE_TOLL_SALT };
});

// 36 salt villages: tent clusters that hire the runner. Names are
// place-name compounds; positions are seeded across all 3 basins so
// every horizon has inhabited depth, near and far.
const VILLAGE_A = ['Salt', 'Gull', 'Crackle', 'Mirror', 'Dust', 'Tent',
  'Glint', 'Storm', 'Hull', 'North', 'Amber', 'Wind'];
const VILLAGE_B = ['foot', 'rest', 'mouth', 'haven', 'watch', 'ford'];
export const VILLAGES = Array.from({ length: 36 }, (_, i) => ({
  name: VILLAGE_A[i % 12] + VILLAGE_B[Math.floor(i / 12) % 6] +
    (i >= 24 ? ' Minor' : ''),
  x: 220 + ((i * 677) % 1960),
  y: 260 + ((i * 389) % 2720),
  tents: 3 + (i % 5),
}));

// 48 waystone shrines along the postline and basin spurs: flagged
// posts the runner reads for wind, shrinking to dots at distance.
export const SHRINES = Array.from({ length: 48 }, (_, i) => ({
  name: `Waystone ${i + 1}`,
  x: 1080 + Math.sin(i * 0.55) * 260 + (i % 3 - 1) * 420,
  y: 240 + i * 62,
}));

// 37 named mirage pools: still reflective water off-route, gulls over
// the big ones, hull-cooling stops on a pan run.
const POOL_A = ['Mirror', 'Glint', 'Salt', 'Amber', 'Gull', 'Haze', 'Still'];
export const POOLS = Array.from({ length: 37 }, (_, i) => ({
  name: `${POOL_A[i % 7]} Pool ${Math.floor(i / 7) + 1}`,
  x: 240 + ((i * 823) % 1920),
  y: 320 + ((i * 467) % 2640),
  r: 70 + (i % 5) * 26,
}));

// Every named place the chart can ink and the runner can discover.
export const LANDMARKS = [
  ...BEACONS.map((b) => ({ ...b, kind: 'beacon' })),
  ...CROSSINGS.map((c) => ({ ...c, kind: 'crossing' })),
  ...RUINS.map((r) => ({ ...r, kind: 'ruin' })),
  ...VILLAGES.map((v) => ({ ...v, kind: 'village' })),
  ...SHRINES.map((s) => ({ ...s, kind: 'shrine' })),
  ...POOLS.map((p) => ({ ...p, kind: 'pool' })),
  ...TOLLHOUSES.map((p) => ({ ...p, kind: 'tollhouse' })),
];

// Tasks: 5 errands per village (salt, lens oil, sail-mend, escort,
// storm-watch) + beacon relights + ruin patches + crossing runs.
export const ERRAND_KINDS = ['deliver salt', 'carry lens oil',
  'mend a sail', 'escort the cart', 'keep storm-watch'];
export const TASKS = [
  ...VILLAGES.flatMap((v) => ERRAND_KINDS.map((k) => `${k} at ${v.name}`)),
  ...BEACONS.map((b) => `relight ${b.name} and raise its district`),
  ...RUINS.map((r) => `patch hull at ${r.name}`),
  ...CROSSINGS.map((c) => `run ${c.name} pan or ridge`),
  ...TOLLHOUSES.map((c) => `pay the tide toll at ${c.name}`),
];

// Priced routes: each landmark prices a pan run (fast, hull cost) and
// a ridge run (slow, storm gains) to its 9 nearest neighbours. The
// route count is the unique edge count of that graph, computed here.
// A route whose midpoint crosses a RAISED district reprices on the
// spot: the plateau run is faster than the pan and costs no hull,
// while the same route over sunken ground drags and cracks — so
// every relight permanently rewrites the price of crossing its land.
export function priceRoute(a, b, raised = new Set()) {
  const d = Math.hypot(a.x - b.x, a.y - b.y);
  const mid = districtAt((a.x + b.x) / 2, (a.y + b.y) / 2);
  const onPlateau = mid && raised.has(mid.n);
  return {
    km: km(d),
    district: mid ? mid.n : null,
    panMin: Math.max(1, Math.round(d / (onPlateau ? 104 : 68))),
    hull: onPlateau ? 0 : Math.min(24, Math.round(d / 90)),
    ridgeMin: Math.max(2, Math.round(d / 37)),
  };
}
export const ROUTES = (() => {
  const edges = new Set();
  LANDMARKS.forEach((a, i) => {
    const near = LANDMARKS.map((b, j) => ({ j, d: Math.hypot(a.x - b.x, a.y - b.y) }))
      .filter((e) => e.j !== i).sort((p, q) => p.d - q.d).slice(0, 9);
    for (const e of near) edges.add(i < e.j ? `${i}-${e.j}` : `${e.j}-${i}`);
  });
  return [...edges].map((e) => e.split('-').map(Number));
})();

// Routes each district reprices when raised, and the total across
// all 9 districts — computed from the route graph, never asserted.
export const ROUTES_PER_DISTRICT = DISTRICTS.map((d) =>
  ROUTES.filter(([i, j]) => {
    const mid = districtAt((LANDMARKS[i].x + LANDMARKS[j].x) / 2,
      (LANDMARKS[i].y + LANDMARKS[j].y) / 2);
    return mid && mid.n === d.n;
  }).length);
export const REPRICED_ROUTES = ROUTES_PER_DISTRICT.reduce((s, n) => s + n, 0);

export const COUNTS = {
  beacons: BEACONS.length, basins: BASINS.length,
  districts: DISTRICTS.length, repricedRoutes: REPRICED_ROUTES,
  crossings: CROSSINGS.length, ruins: RUINS.length,
  villages: VILLAGES.length, shrines: SHRINES.length,
  pools: POOLS.length, tollhouses: TOLLHOUSES.length,
  landmarks: LANDMARKS.length,
  tasks: TASKS.length, routes: ROUTES.length, stormWalls: 1,
};
