// SPDX-License-Identifier: MIT
// data.js — the flat itself: 9 beacons, 3 basins, 18 named crossings,
// 12 buried ruins, one storm wall. World units are sled-lengths; the
// flat runs 2400 wide (west storm side to east ridge side) and 3200
// deep (south start shore to the north road). Every count the title,
// sheet, README and HUD quote comes from these tables.

export const WORLD = { w: 2400, d: 3200 };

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

export const COUNTS = { beacons: 9, basins: 3, crossings: 18, ruins: 12, stormWalls: 1 };
