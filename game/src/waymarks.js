// SPDX-License-Identifier: MIT
// waymarks.js — v11 horizon pull: the flat names what it holds.
// Landmarks ahead of the sled carry small in-world distance labels
// (name + metres/kilometres from the sled, computed from the real
// world tables), so the eye is pulled forward across three depths
// instead of resting on a painted backdrop. Two weather signboards
// stand in the pan itself — wind trim and tide fall, read off live
// state — and a salt-market row of stalls, crates and buyers fills
// the mid-pan with inhabited systems density. Labels stay sparse:
// at most THREE, large, spread across depths, none over the HUD ribbon (v12 declutter).
import { project, hazeAt, seeded } from './projection.js';
import { stroke, blob, shape, tent } from './brushSprites.js';
import { BEACONS, RUINS, VILLAGES, TOLLHOUSES, CROSSINGS, WORLD } from './data.js';

// Distance from the sled in metres, formatted the way a runner reads
// it: whole tens of metres close in, one-decimal kilometres far off.
function fmtDist(units) {
  const m = units * WORLD.unitM;
  if (m < 950) return `${Math.round(m / 10) * 10} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

function shortBeacon(name) {
  return name.split('· ')[1] || name;
}

// Candidate waymarks: every named place that can pull the eye north.
// Dark beacons outrank lit ones (they are the run's remaining work),
// tollhouses and ruins outrank villages, crossings come last.
function candidates(state) {
  const out = [];
  for (const b of state.beacons) {
    if (b.crank > 0 && !b.lit) continue; // district label owns it
    out.push({
      x: b.x, y: b.y, pri: b.lit ? 3 : 0,
      label: shortBeacon(b.name),
      sub: b.lit ? 'raised' : 'dark',
    });
  }
  for (const th of TOLLHOUSES) {
    out.push({ x: th.x, y: th.y, pri: 1, label: th.name.replace(' Tollhouse', ''), sub: 'toll' });
  }
  for (const r of RUINS) {
    out.push({ x: r.x, y: r.y, pri: 2, label: r.name, sub: r.found ? 'patched' : 'ruin' });
  }
  for (const v of VILLAGES) {
    out.push({ x: v.x, y: v.y, pri: 4, label: v.name, sub: 'village' });
  }
  for (const c of CROSSINGS) {
    out.push({ x: c.x, y: c.y, pri: 5, label: c.name, sub: 'fork' });
  }
  return out;
}

// One label: dark pill, cream name, amber distance, a thin leader
// tick dropping to the place itself so label and land stay married.
function drawLabel(ctx, x, y, anchorY, text, dist, size, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `800 ${size}px Georgia, serif`;
  const tw = ctx.measureText(text).width;
  ctx.font = `900 ${size}px Georgia, serif`;
  const dw = ctx.measureText(dist).width;
  const pad = size * 0.55;
  const bw = tw + dw + pad * 2 + size * 0.5;
  const bh = size * 1.72;
  const bx = Math.max(6, Math.min(1018 - bw, x - bw / 2));
  const by = y - bh;
  ctx.fillStyle = 'rgba(34,30,24,0.78)';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, bh / 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244,220,170,0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `800 ${size}px Georgia, serif`;
  ctx.fillStyle = '#f4ecd8';
  ctx.fillText(text, bx + pad, by + bh / 2 + 1);
  ctx.font = `900 ${size}px Georgia, serif`;
  ctx.fillStyle = '#ffcf7d';
  ctx.fillText(dist, bx + pad + tw + size * 0.5, by + bh / 2 + 1);
  // leader tick from pill foot to the landmark's ground point
  ctx.strokeStyle = 'rgba(244,236,216,0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, by + bh);
  ctx.lineTo(x, Math.max(by + bh + 4, anchorY - 6));
  ctx.stroke();
  ctx.fillStyle = '#ffcf7d';
  ctx.beginPath();
  ctx.arc(x, Math.max(by + bh + 6, anchorY - 4), 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawWaymarks(ctx, state, w = 1024) {
  const { cam, sled } = state;
  const placed = [];
  const cands = candidates(state)
    .map((c) => {
      const p = project(cam, c.x, c.y, w);
      if (!p) return null;
      const units = Math.hypot(c.x - sled.x, c.y - sled.y);
      return { ...c, p, units };
    })
    .filter((c) => c && c.p.ahead > 170 && c.p.ahead < 2450
      && c.p.x > 64 && c.p.x < w - 64 && c.p.y > 96 && c.p.y < 512)
    .sort((a, b) => (a.pri - b.pri) || (a.p.ahead - b.p.ahead));
  // v12: exactly one label per depth band — near village/toll,
  // mid dark beacon, far dark beacon — a distance stack, not a crowd
  // v19 cover: the scar pair carries the near/mid labels, so the
  // waymarks keep only the far horizon destination (Lastlight) —
  // same total text density as v13, sightline to the horizon clear
  const bands = state.forkNear
    ? [(c) => c.pri === 0 && c.p.ahead >= 1400]
    : [
      (c) => c.p.ahead < 900 && c.pri >= 1 && c.pri <= 4,
      (c) => c.pri === 0 && c.p.ahead >= 900 && c.p.ahead < 1400,
      (c) => c.pri === 0 && c.p.ahead >= 1400,
    ];
  for (const inBand of bands) {
    const c = cands.find((q) => inBand(q)
      && !placed.some((r) => Math.abs(r.p.x - q.p.x) < 225
        && Math.abs(r.p.y - q.p.y) < 80));
    if (c) placed.push(c);
  }
  if (!state.forkNear && placed.length < 3) { // fill if a band is empty
    for (const c of cands) {
      if (placed.length >= 3) break;
      if (placed.includes(c)) continue;
      if (placed.some((q) => Math.abs(q.p.x - c.p.x) < 225
        && Math.abs(q.p.y - c.p.y) < 80)) continue;
      placed.push(c);
    }
  }
  // stagger label heights across the frame so the names stack in
  // depth (near low, far high) instead of lining one horizon row
  placed.sort((a, b) => a.p.x - b.p.x);
  placed.forEach((c, i) => { c.lift = [46, 104, 64][i % 3]; });
  // far labels first so near ones paint over their leader ticks
  placed.sort((a, b) => b.p.ahead - a.p.ahead);
  for (const c of placed) {
    const size = Math.max(16, Math.min(21, 4200 / c.p.ahead + 13));
    const lift = c.lift || 48;
    const alpha = 1 - hazeAt(c.p.ahead) * 0.38;
    drawLabel(ctx, c.p.x, c.p.y - lift, c.p.y,
      `${c.label} · ${c.sub}`, fmtDist(c.units), size, alpha);
  }
}

// A weather signboard planted in the pan: two posts, a plank face,
// painted lines. It stands in the world at a world position, sized
// by depth, so the systems readout is part of the travelled ground.
function signboard(ctx, p, s, head, sub, face, ink, seed) {
  const rnd = seeded(seed);
  const bw = s * 3.1, bh = s * 1.06;
  const bx = p.x - bw / 2, by = p.y - s * 1.9;
  ctx.save();
  ctx.strokeStyle = 'rgba(61,44,24,0.95)';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2, s * 0.11);
  for (const fx of [0.16, 0.84]) {
    ctx.beginPath();
    ctx.moveTo(bx + bw * fx, p.y + 3);
    ctx.lineTo(bx + bw * fx + (fx < 0.5 ? -2 : 2), by + bh * 0.4);
    ctx.stroke();
  }
  shape(ctx, [[bx, by], [bx + bw, by + bh * 0.05],
    [bx + bw, by + bh], [bx, by + bh * 0.95]], [face, face], seed, 22, 0);
  ctx.strokeStyle = 'rgba(61,44,24,0.8)';
  ctx.lineWidth = Math.max(1.4, s * 0.045);
  ctx.strokeRect(bx + 3, by + 3, bw - 6, bh - 6);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ink;
  ctx.font = `900 ${Math.max(11, s * 0.42)}px Georgia, serif`;
  ctx.fillText(head, p.x, by + bh * 0.32);
  ctx.font = `800 ${Math.max(10, s * 0.34)}px Georgia, serif`;
  ctx.fillText(sub, p.x, by + bh * 0.70);
  // wind-scoured paint: pale strokes across the plank face
  for (let i = 0; i < 7; i++) {
    stroke(ctx, bx + rnd() * bw * 0.8, by + rnd() * bh,
      bw * (0.12 + rnd() * 0.2), 0, Math.max(1, s * 0.03),
      'rgba(244,236,216,0.35)', rnd, 0.7);
  }
  ctx.restore();
}

// v12: wind and tide shown by the world, not boards. A pennant pole
// streams with the wind beside the causeway; a notched tide-gauge
// stake stands in the channel with the waterline falling past its
// bands. No text — the sail, scarf and gauge carry the systems.
export function drawWeatherBoards(ctx, state, w = 1024) {
  const { wind, t } = state;
  const rnd = seeded(5150);
  // wind pennant, west of the causeway foreground
  const px = w * 0.372, py = 512;
  stroke(ctx, px, py, 118, -Math.PI / 2 + 0.04, 5, '#5d4326', rnd, 1);
  const len = 52 + wind.strength * 46;
  const pts = [];
  for (let i = 0; i <= 6; i++) {
    const v = i / 6;
    pts.push([px - 4 - v * len, py - 114 + Math.sin(t * 8 - v * 7) * 5 * v + v * 10]);
  }
  shape(ctx, [...pts, ...pts.slice().reverse().map(([x, y]) => [x, y + 15 * (1 - Math.abs(x - px) / (len + 1))])],
    ['#e8b44d', '#d99a35'], 5153, 16, 0);
  // tide gauge stake in the channel, east side: three bands, water
  // line below the top band and falling (foam ring at the waterline)
  const gx = w * 0.795, gy = 486;
  stroke(ctx, gx, gy, 104, -Math.PI / 2, 6, '#4a3a22', rnd, 1);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = ['#b8442e', '#e8b44d', '#2e7386'][i];
    ctx.fillRect(gx - 9, gy - 96 + i * 22, 18, 11);
  }
  ctx.save(); ctx.strokeStyle = 'rgba(240,250,248,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(gx, gy - 30, 30, 6, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

// Salt-market row: awning stalls, crate stacks, salt sacks and
// buyers haggling — the errand economy standing in the mid-pan,
// priced in the open (lens oil, sail-mend, escort) so depth reads
// as people trading, not as a panel.
export function drawSaltMarket(ctx, p, s, t, seed) {
  const rnd = seeded(seed);
  const stalls = [
    { dx: -1.55, awn: '#b8442e', sign: 'OIL 3' },
    { dx: -0.5, awn: '#31556e', sign: 'MEND 5' },
    { dx: 0.55, awn: '#7a6a2e', sign: 'ESCORT 8' },
    { dx: 1.6, awn: '#743126', sign: 'SALT 1' },
  ];
  ctx.save();
  // trampled market ground
  ctx.globalAlpha = 0.30;
  ctx.fillStyle = '#8a6a3c';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + s * 0.10, s * 2.5, s * 0.30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  for (const st of stalls) {
    const x = p.x + st.dx * s;
    const baseY = p.y + Math.abs(st.dx) * s * 0.05;
    // stall counter and posts
    ctx.fillStyle = '#6e5326';
    ctx.fillRect(x - s * 0.42, baseY - s * 0.34, s * 0.84, s * 0.34);
    ctx.strokeStyle = 'rgba(61,44,24,0.95)';
    ctx.lineWidth = Math.max(1.6, s * 0.05);
    for (const fx of [-0.40, 0.40]) {
      ctx.beginPath();
      ctx.moveTo(x + fx * s, baseY);
      ctx.lineTo(x + fx * s * 1.08, baseY - s * 0.92);
      ctx.stroke();
    }
    // striped awning, snapping in the wind
    const flap = Math.sin(t * 5 + st.dx * 4) * s * 0.03;
    for (let i = 0; i < 5; i++) {
      const x0 = x - s * 0.52 + i * s * 0.208;
      shape(ctx, [[x0, baseY - s * 0.92], [x0 + s * 0.208, baseY - s * 0.92],
        [x0 + s * 0.24, baseY - s * 0.66 + flap], [x0 + s * 0.03, baseY - s * 0.66 + flap]],
        [i % 2 ? '#f0e2c2' : st.awn], seed + i * 13 + st.dx * 100, 10, 0);
    }
    // goods on the counter: jars, folded sailcloth, salt sacks
    for (let i = 0; i < 4; i++) {
      blob(ctx, x - s * 0.30 + i * s * 0.20, baseY - s * 0.42,
        s * 0.075, s * 0.10, [['#c98d4a', '#9db4c6', '#e8d9b0', '#b8442e'][i]],
        seed + i * 7, 8, 0);
    }
    blob(ctx, x + s * 0.52, baseY - s * 0.10, s * 0.16, s * 0.13,
      ['#e8dcc0', '#d9c28c'], seed + 31, 10, 0);
    blob(ctx, x - s * 0.55, baseY - s * 0.08, s * 0.14, s * 0.11,
      ['#d9c28c', '#c9b078'], seed + 37, 10, 0);
    // v12: no price boards — goods and haggling carry the economy
    // keeper behind the counter
    blob(ctx, x + s * 0.18, baseY - s * 0.52, s * 0.11, s * 0.20,
      [st.awn], seed + 41, 10, 0.08);
    blob(ctx, x + s * 0.19, baseY - s * 0.78, s * 0.085, s * 0.09,
      ['#c98d64'], seed + 43, 8, 0);
  }
  // buyers in front, one hauling a sack toward a waiting cart
  const buyers = [[-1.05, '#31556e'], [0.05, '#743126'], [1.15, '#4a5a34']];
  for (const [dx, coat] of buyers) {
    const x = p.x + dx * s + Math.sin(t * 1.4 + dx * 6) * s * 0.02;
    const fh = s * 0.62;
    blob(ctx, x, p.y - fh * 0.52, fh * 0.20, fh * 0.34, [coat], seed + dx * 50, 12, 0.10);
    blob(ctx, x + fh * 0.05, p.y - fh * 0.96, fh * 0.15, fh * 0.16, ['#c98d64'], seed + dx * 60, 10, 0);
    stroke(ctx, x, p.y - fh * 0.08, fh * 0.36, Math.PI / 2 - 0.45,
      Math.max(1.6, fh * 0.09), '#3d2c16', rnd, 1);
    stroke(ctx, x, p.y - fh * 0.08, fh * 0.36, Math.PI / 2 + 0.5,
      Math.max(1.6, fh * 0.09), '#3d2c16', rnd, 1);
  }
  blob(ctx, p.x + s * 1.15, p.y - s * 0.52, s * 0.17, s * 0.14,
    ['#e8dcc0'], seed + 71, 10, 0.3);
  // pennant string over the row, market colours against the sky
  ctx.strokeStyle = 'rgba(61,44,24,0.75)';
  ctx.lineWidth = Math.max(1.2, s * 0.03);
  ctx.beginPath();
  ctx.moveTo(p.x - s * 2.15, p.y - s * 1.28);
  ctx.quadraticCurveTo(p.x, p.y - s * 1.02, p.x + s * 2.15, p.y - s * 1.28);
  ctx.stroke();
  const flagCols = ['#b8442e', '#e8b44d', '#31556e', '#7a9a4e', '#f0e2c2'];
  for (let i = 0; i < 11; i++) {
    const v = i / 10;
    const fx = p.x - s * 2.15 + v * s * 4.3;
    const fy = p.y - s * 1.28 + Math.sin(v * Math.PI) * s * 0.24
      + Math.sin(t * 6 - v * 8) * s * 0.02;
    shape(ctx, [[fx, fy], [fx + s * 0.20, fy + s * 0.02],
      [fx + s * 0.10, fy + s * 0.24]], [flagCols[i % 5]], seed + i * 3, 8, 0);
  }
  // tents behind the row: the village the market belongs to
  tent(ctx, p.x - s * 2.35, p.y + s * 0.06, s * 0.72, seed + 83, 0.1);
  tent(ctx, p.x + s * 2.45, p.y + s * 0.08, s * 0.62, seed + 89, 0.1);
  ctx.restore();
}
