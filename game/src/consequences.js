// SPDX-License-Identifier: MIT
// consequences.js — batch-3: route choices shown feeding back into
// the world, not asserted in a panel. Cover: the raised district as
// stepped strata with a lit market on top and a +42 m arrow, the
// drowned low road under a bright waterline, lit ridge beacons, and
// the storm front's advancing edge on the east horizon. Night shot:
// on-foot sealing — the runner hauls the lens crank beside the
// beacon while seal-light pours down and strata rise under it, the
// storm wall advancing behind. All acting in-world; no new counts.
import { seeded } from './projection.js';
import { stroke, blob, shape, PAL } from './brushSprites.js';

function litHouse(ctx, x, y, s, seed) {
  shape(ctx, [[x - s, y], [x - s, y - s * 0.72], [x, y - s * 1.18], [x + s, y - s * 0.72], [x + s, y]],
    ['#4a3a28', '#5d4832'], seed, 10, 0);
  ctx.save(); ctx.fillStyle = '#ffd98a';
  ctx.fillRect(x - s * 0.52, y - s * 0.55, s * 0.34, s * 0.4);
  ctx.fillRect(x + s * 0.18, y - s * 0.55, s * 0.34, s * 0.4);
  ctx.restore();
}

function marketStall(ctx, x, y, s, col, seed) {
  // striped awning over a lit stall: the market the ramp opens
  shape(ctx, [[x - s, y - s * 0.95], [x + s, y - s * 0.95], [x + s * 0.8, y - s * 0.55], [x - s * 0.8, y - s * 0.55]],
    [col, '#f4ecd8'], seed, 12, 0);
  ctx.save(); ctx.fillStyle = '#3d2c1c'; ctx.fillRect(x - s * 0.78, y - s * 0.55, s * 1.56, s * 0.55);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(x - s * 0.55, y - s * 0.42, s * 0.3, s * 0.3);
  ctx.fillRect(x + s * 0.22, y - s * 0.42, s * 0.3, s * 0.3);
  ctx.restore();
}

// Raised-district proof east of the causeway, left of the route
// board: four strata steps climbing to a green top where the market
// stands lit, a switchback path cut into the face, and one vertical
// +42 m arrow measuring the lift against the drowned pan.
export function drawRaisedProof(ctx, state, w, h, t) {
  if (!state.forkNear) return;
  const rnd = seeded(20261234);
  const x0 = w * 0.623, x1 = w * 0.717, top = 246, base = 458;
  const bands = ['#6d8a4a', '#a8895a', '#8a653c', '#6e4f30', '#54402a'];
  // stepped strata silhouette, each step narrower and higher
  for (let i = 4; i >= 0; i--) {
    const v = i / 4;
    const sx = x0 + (x1 - x0) * v * 0.34;
    const sy = base - (base - top) * v;
    const ex = x1 - (x1 - x0) * v * 0.10;
    shape(ctx, [[sx, base], [sx + 6, sy + 10], [sx + 20, sy], [ex - 8, sy + 4], [ex, base]],
      [bands[i], bands[Math.min(4, i + 1)]], 20261235 + i, 26, 0);
    ctx.save(); ctx.strokeStyle = 'rgba(46,32,16,0.55)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(sx + 14, sy + 3); ctx.lineTo(ex - 6, sy + 6); ctx.stroke(); ctx.restore();
  }
  // switchback path zig-zagging up the face: the ramp, travelled
  ctx.save(); ctx.strokeStyle = 'rgba(255,207,125,0.95)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  const pts = [[x0 + 8, base - 6], [x1 - 18, base - 42], [x0 + 26, base - 78], [x1 - 24, base - 112], [x0 + 44, top + 16]];
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.stroke(); ctx.restore();
  // lit market + houses on the green top: what the climb buys
  marketStall(ctx, x0 + 40, top + 10, 21, '#b8442e', 20261240);
  marketStall(ctx, x0 + 82, top + 8, 18, '#31556e', 20261241);
  litHouse(ctx, x1 - 14, top + 10, 15, 20261242);
  // two lit ridge beacons flanking the top: the ridge road's payoff
  for (const bx of [x0 + 6, x1 - 2]) {
    stroke(ctx, bx, top + 6, 30, -Math.PI / 2, 3.4, '#3d2c1c', rnd, 1);
    const g = ctx.createRadialGradient(bx, top - 26, 1, bx, top - 26, 20);
    g.addColorStop(0, 'rgba(255,220,150,0.95)'); g.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, top - 26, 20, 0, Math.PI * 2); ctx.fill();
    blob(ctx, bx, top - 26, 4.6, 4.6, ['#ffe9b8', '#ffb84d'], bx, 10, 0);
  }
  // +42 m measure: one amber arrow from pan level to the green top
  const ax = x1 - 8;
  ctx.save(); ctx.strokeStyle = '#ffb84d'; ctx.fillStyle = '#ffb84d'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, base); ctx.lineTo(ax, top + 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax - 8, top + 18); ctx.lineTo(ax, top); ctx.lineTo(ax + 8, top + 18); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(ax - 9, base); ctx.lineTo(ax + 9, base); ctx.stroke();
  ctx.font = '900 21px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const label = '+42 m';
  const tw = ctx.measureText(label).width + 16;
  ctx.fillStyle = 'rgba(24,32,44,0.88)';
  ctx.beginPath(); ctx.roundRect(x0 + 52 - tw / 2, top + 38, tw, 30, 8); ctx.fill();
  ctx.fillStyle = '#ffd98a'; ctx.fillText(label, x0 + 52, top + 54);
  ctx.restore();
}

// Drowned low road west: the ford's consequence under the tide —
// a dark road strip below a bright waterline, marker posts poking
// through, so "road drowns" is seen, not just priced.
export function drawDrownedRoad(ctx, state, w, h, t) {
  if (!state.forkNear) return;
  const rnd = seeded(20261243);
  const y = 318;
  ctx.save();
  // submerged road, darker than the water around it
  ctx.globalAlpha = 0.55; ctx.fillStyle = '#274b52';
  ctx.beginPath();
  ctx.moveTo(96, y + 34); ctx.lineTo(348, y - 18); ctx.lineTo(392, y + 2); ctx.lineTo(150, y + 62);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  // bright waterline rim where the road goes under
  ctx.strokeStyle = 'rgba(234,250,250,0.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(96, y + 34); ctx.lineTo(348, y - 18); ctx.stroke();
  // marker posts standing out of the water along the drowned road
  for (let i = 0; i < 5; i++) {
    const v = i / 4;
    const px = 130 + v * 220, py = y + 26 - v * 44;
    stroke(ctx, px, py + 18, 44 - v * 12, -Math.PI / 2 + 0.08, 4.2, '#3d2c1c', rnd, 1);
    shape(ctx, [[px, py - 14 + v * 10], [px + 20 - v * 6, py - 9 + v * 10], [px, py - 3 + v * 10]],
      ['#4db6c4'], 20261244 + i, 6, 0);
  }
  ctx.restore();
}

// Storm front on the east horizon: a dark ochre curtain with a
// toothed advancing edge eating the sky behind the minimap and
// above the route board — the deadline as weather, not a timer.
export function drawEastStormEdge(ctx, state, w, h, t) {
  if (!state.forkNear) return;
  const rnd = seeded(20261245);
  ctx.save();
  // curtain body, hard diagonal edge from top-right to mid-east
  const edge = [];
  for (let i = 0; i <= 8; i++) {
    const v = i / 8;
    edge.push([w - 158 + v * 78 + Math.sin(v * 9 + t * 0.7) * 11, 52 + v * 196]);
  }
  ctx.fillStyle = 'rgba(122,84,36,0.88)';
  ctx.beginPath(); ctx.moveTo(w + 4, 40);
  edge.forEach(([px, py]) => ctx.lineTo(px, py));
  ctx.lineTo(w + 4, 262); ctx.closePath(); ctx.fill();
  // billow heads rolling along the edge
  for (let i = 0; i < edge.length; i++) {
    const [px, py] = edge[i];
    blob(ctx, px + 16, py, 42 - i * 2, 24 - i, ['#96682a', PAL.storm, '#8a6224'], 20261246 + i, 18, 0.15);
  }
  // pale dust rim on the advancing edge itself
  ctx.strokeStyle = 'rgba(240,217,160,0.85)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); edge.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke();
  // dust teeth spilling west at the foot
  for (let i = 0; i < 22; i++) {
    const v = rnd();
    stroke(ctx, w - 104 + v * 52, 208 + v * 48, 30 + rnd() * 52, Math.PI + (rnd() - 0.5) * 0.2,
      4 + rnd() * 6, 'rgba(196,152,84,0.55)', rnd, 0.7);
  }
  ctx.restore();
}

// Night sealing, on foot: beacon tower large right-of-centre, the
// runner hauling its lens crank with both hands, seal-light pouring
// from the lamp onto strata steps rising in the foreground, lit
// houses already standing on the raised top step. The storm wall
// (drawn by stormWall.js, closeness raised for this shot) advances
// behind; one label names it.
export function drawNightSealing(ctx, state, w, h, t) {
  if (!state.onFoot) return;
  const rnd = seeded(20261247);
  // rising strata steps across the foreground, highest at the tower
  const steps = [
    [330, 594, 1024, 594, '#54402a'], [400, 556, 1024, 548, '#6e4f30'],
    [478, 522, 1024, 512, '#8a653c'], [566, 492, 1024, 480, '#a8895a'],
    [664, 466, 1024, 456, '#5d7a42'],
  ];
  for (const [x0, y0, x1, y1, col] of steps) {
    shape(ctx, [[x0, y0], [x0 + 26, y0 - 14], [x1, y1 - 10], [x1, y1 + 44], [x0 + 40, y0 + 40]],
      [col], x0, 30, 0);
    ctx.save(); ctx.strokeStyle = 'rgba(20,16,24,0.65)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x0 + 24, y0 - 13); ctx.lineTo(x1, y1 - 9); ctx.stroke(); ctx.restore();
  }
  // lit houses on the raised top step: ground already won
  litHouse(ctx, 880, 460, 22, 20261248);
  litHouse(ctx, 944, 456, 19, 20261249);
  marketStall(ctx, 818, 464, 22, '#b8442e', 20261250);
  // beacon tower, large, lamp burning at the seal point
  const tx = 716, tbase = 486, ttop = 238;
  shape(ctx, [[tx - 34, tbase], [tx - 20, ttop + 40], [tx - 12, ttop], [tx + 12, ttop], [tx + 20, ttop + 40], [tx + 34, tbase]],
    ['#3a3448', '#4a4258', '#2e2a3c'], 20261251, 44, 0);
  ctx.save(); ctx.fillStyle = '#ffd98a';
  for (let i = 0; i < 5; i++) ctx.fillRect(tx - 4, ttop + 52 + i * 38, 8, 12);
  ctx.restore();
  const pulse = 0.8 + Math.sin(t * 2.2) * 0.2;
  const g = ctx.createRadialGradient(tx, ttop - 8, 2, tx, ttop - 8, 92);
  g.addColorStop(0, `rgba(255,224,160,${0.95 * pulse})`);
  g.addColorStop(0.35, 'rgba(255,184,77,0.45)');
  g.addColorStop(1, 'rgba(255,184,77,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tx, ttop - 8, 92, 0, Math.PI * 2); ctx.fill();
  blob(ctx, tx, ttop - 8, 13, 13, ['#ffe9b8', '#ffb84d'], 20261252, 14, 0);
  // seal-light pouring: a falling stream of amber droplets from the
  // lamp arcing onto the rising steps, splash where it lands
  for (let i = 0; i < 64; i++) {
    const v = (i / 64 + (t * 0.14) % (1 / 64)) % 1;
    const px = tx - 6 - Math.sin(v * Math.PI) * 118 - v * 42;
    const py = ttop + v * v * (492 - ttop);
    stroke(ctx, px, py, 9 + v * 15, Math.PI / 2 + 0.35, 2.4 + v * 2.6,
      i % 3 ? 'rgba(255,207,125,0.92)' : 'rgba(255,184,77,0.9)', rnd, 0.95);
  }
  for (let i = 0; i < 26; i++) {
    stroke(ctx, 596 + rnd() * 90, 492 - rnd() * 16, 12 + rnd() * 26,
      -0.7 + rnd() * 0.9, 2.4 + rnd() * 2.6, 'rgba(255,220,150,0.9)', rnd, 0.95);
  }
  // crank wheel at the tower foot, rope to the runner's hands
  const cx = 648, cy = 452;
  ctx.save(); ctx.strokeStyle = '#e8d9b0'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    const a = t * 0.9 + i * Math.PI / 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34); ctx.stroke();
  }
  ctx.restore();
  // runner on foot, large, leaning into the haul
  const fx = 548, fy = 566;
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = '#232a36'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(fx - 4, fy - 74); ctx.lineTo(fx - 38, fy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 8, fy - 74); ctx.lineTo(fx + 34, fy - 4); ctx.stroke();
  ctx.restore();
  shape(ctx, [[fx - 30, fy - 66], [fx - 34, fy - 128], [fx - 12, fy - 152], [fx + 20, fy - 150],
    [fx + 30, fy - 104], [fx + 24, fy - 62], [fx, fy - 52]],
    [PAL.coat, '#743126', '#9a4636'], 20261253, 40, Math.PI / 2 - 0.25);
  ctx.save(); ctx.strokeStyle = PAL.coat; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx + 14, fy - 132); ctx.lineTo(cx - 26, cy + 12); ctx.stroke();
  ctx.strokeStyle = '#743126';
  ctx.beginPath(); ctx.moveTo(fx + 6, fy - 118); ctx.lineTo(cx - 30, cy + 26); ctx.stroke();
  ctx.restore();
  blob(ctx, fx + 4, fy - 168, 17, 18, ['#c98d64', '#b57a52'], 20261254, 12, Math.PI / 2);
  shape(ctx, [[fx - 16, fy - 160], [fx - 12, fy - 188], [fx + 12, fy - 192], [fx + 24, fy - 172], [fx + 18, fy - 156], [fx - 4, fy - 152]],
    ['#5d3327', '#743126'], 20261255, 18, 0.3);
  // scarf streaming toward the storm
  const scarfTop = [], scarfBot = [];
  for (let i = 0; i <= 10; i++) {
    const v = i / 10;
    const sx = fx - 6 - v * 92, sy = fy - 152 + Math.sin(t * 6 - v * 7) * 6 - v * 10;
    scarfTop.push([sx, sy - (6 - v * 3)]); scarfBot.unshift([sx, sy + (6 - v * 3)]);
  }
  shape(ctx, [...scarfTop, ...scarfBot], [PAL.scarf, '#c98a2c'], 20261256, 20, 0);
  // one label: the advancing wall behind her
  ctx.save();
  ctx.font = '900 20px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const label = 'STORM WALL →';
  const tw = ctx.measureText(label).width + 24;
  ctx.fillStyle = 'rgba(24,20,28,0.82)';
  ctx.beginPath(); ctx.roundRect(196 - tw / 2, 292, tw, 34, 10); ctx.fill();
  ctx.fillStyle = '#f0b26a'; ctx.fillText(label, 196, 310);
  ctx.restore();
}
