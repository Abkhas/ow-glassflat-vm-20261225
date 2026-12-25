// SPDX-License-Identifier: MIT
// tideChannel.js — the second terrain: the Glintwater tide, a wide
// teal flooded channel with green reed banks cutting east-west across
// the glass flat. The sled route must cross it to reach Beacon 6.
// Three priced ways over, all shown in-world: the plank causeway to
// the stilt tollhouse (fast, dry, 12 salt toll), wading the pan ford
// (fast, cracks the hull), or the ridge road detour (slow, storm
// gains). Ferry rafts pole the channel with salt crates; reed-cutters
// work the banks. Depth is shown, not counted.
import { project, hazeAt, mixHex, seeded } from './projection.js';
import { stroke, blob, shape, PAL } from './brushSprites.js';
import { tideCenterY, TIDE_HALF, CAUSEWAY_X, TOLLHOUSES } from './data.js';

// Reed clumps seeded along both banks, world-space so they shrink
// and haze with distance like every other landmark.
const REEDS = (() => {
  const rnd = seeded(20261226);
  const s = [];
  for (let i = 0; i < 520; i++) {
    const x = 60 + rnd() * 2280;
    const bank = i % 2 ? 1 : -1;
    const y = tideCenterY(x) + bank * (TIDE_HALF + rnd() * 70 - 18);
    s.push({ x, y, seed: i * 17 + 3, tall: 0.7 + rnd() * 0.7 });
  }
  return s;
})();

// The water band itself: projected polygon between the two banks,
// saturated teal against the amber pan, sun glitter, current streaks,
// white foam where the tide laps the reed banks.
export function drawTide(ctx, cam, w, t, level = 0) {
  const near = [], far = [];
  for (let x = -200; x <= 2600; x += 90) {
    const cy = tideCenterY(x);
    const pn = project(cam, x, cy - TIDE_HALF, w);
    const pf = project(cam, x, cy + TIDE_HALF, w);
    if (pn && pf && pn.ahead < 2600) { near.push(pn); far.push(pf); }
  }
  if (near.length < 2) return;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(far[0].x, far[0].y);
  for (const p of far) ctx.lineTo(p.x, p.y);
  for (let i = near.length - 1; i >= 0; i--) ctx.lineTo(near[i].x, near[i].y);
  ctx.closePath();
  const yTop = Math.min(...far.map((p) => p.y));
  const yBot = Math.max(...near.map((p) => p.y));
  const g = ctx.createLinearGradient(0, yTop, 0, Math.max(yTop + 8, yBot));
  g.addColorStop(0, '#7fb2b4');
  g.addColorStop(0.35, '#3f8a96');
  g.addColorStop(0.75, '#2e7386');
  g.addColorStop(1, '#4b98a4');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  // current streaks + sun glitter, denser near the camera bank
  const rnd = seeded(9182);
  for (let i = 0; i < 240; i++) {
    const x = rnd() * w;
    const y = yTop + Math.pow(rnd(), 1.5) * (yBot - yTop);
    const len = 14 + rnd() * 54 * ((y - yTop) / Math.max(1, yBot - yTop) + 0.25);
    stroke(ctx, x, y, len, (rnd() - 0.5) * 0.10,
      1.4 + rnd() * 2.6,
      i % 4 ? 'rgba(214,242,244,0.55)' : 'rgba(255,240,196,0.75)', rnd, 0.8);
  }
  // darker deep-water brush bands so the channel has body, not a stripe
  for (let i = 0; i < 46; i++) {
    const x = rnd() * w;
    const y = yTop + rnd() * (yBot - yTop);
    stroke(ctx, x, y, 60 + rnd() * 130, (rnd() - 0.5) * 0.06,
      4 + rnd() * 7, 'rgba(24,84,98,0.40)', rnd, 0.7);
  }
  ctx.restore();
  // foam lines lapping both banks
  for (const bank of [near, far]) {
    ctx.save(); ctx.lineCap = 'round';
    for (let i = 0; i < bank.length - 1; i++) {
      const a = bank[i], b = bank[i + 1];
      ctx.strokeStyle = 'rgba(244,250,246,0.85)';
      ctx.lineWidth = Math.max(1.2, Math.min(4.5, 900 / a.ahead));
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.restore();
  }
  if (level > 0.05) { // rising tide: surge foam climbing both banks
    const rnd = seeded(777001);
    for (const bank of [near, far]) {
      for (let i = 0; i < bank.length - 1; i++) {
        const a = bank[i];
        const surge = level * Math.min(46, 9000 / a.ahead);
        ctx.save(); ctx.strokeStyle = 'rgba(244,250,246,0.9)';
        ctx.lineWidth = Math.max(1.6, Math.min(6, 1400 / a.ahead));
        ctx.beginPath();
        ctx.moveTo(a.x - 26, a.y + (bank === near ? surge : -surge * 0.4));
        ctx.lineTo(a.x + 26 + rnd() * 30, a.y + (bank === near ? surge : -surge * 0.4) + (rnd() - 0.5) * 5);
        ctx.stroke(); ctx.restore();
      }
    }
    // whitecaps across the channel, denser as the tide rises
    const yT = Math.min(...far.map((p) => p.y)), yB = Math.max(...near.map((p) => p.y));
    for (let i = 0; i < 220 * level; i++) {
      const x = rnd() * w, y = yT + Math.pow(rnd(), 1.3) * (yB - yT);
      stroke(ctx, x, y, 16 + rnd() * 40, (rnd() - 0.5) * 0.14,
        2 + rnd() * 3, 'rgba(244,250,246,0.85)', rnd, 0.9);
    }
  }
  drawCauseway(ctx, cam, w, level);
  drawReeds(ctx, cam, w, t);
}

// Plank causeway: a timber deck on posts crossing the tide at
// CAUSEWAY_X to the tollhouse — the priced route drawn on the water.
function drawCauseway(ctx, cam, w, level = 0) {
  const pts = [];
  for (let d = -TIDE_HALF - 46; d <= TIDE_HALF + 90; d += 30) {
    const y = tideCenterY(CAUSEWAY_X) + d;
    const l = project(cam, CAUSEWAY_X - 23, y, w);
    const r = project(cam, CAUSEWAY_X + 23, y, w);
    if (l && r && l.ahead > 30 && l.ahead < 2400) pts.push({ l, r, d });
  }
  if (pts.length < 2) return;
  pts.sort((a, b) => b.l.ahead - a.l.ahead);
  // deck
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0].l.x, pts[0].l.y);
  for (const p of pts) ctx.lineTo(p.l.x, p.l.y);
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].r.x, pts[i].r.y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(122,90,56,0.96)';
  ctx.fill();
  ctx.restore();
  // plank seams + posts with reflections, far to near
  for (const p of pts) {
    const wid = Math.abs(p.r.x - p.l.x);
    if (wid < 3) continue;
    ctx.save();
    ctx.strokeStyle = 'rgba(70,50,28,0.75)';
    ctx.lineWidth = Math.max(1, Math.min(3, wid * 0.03));
    ctx.beginPath(); ctx.moveTo(p.l.x, p.l.y); ctx.lineTo(p.r.x, p.r.y); ctx.stroke();
    // edge rails
    ctx.strokeStyle = 'rgba(93,67,38,0.9)';
    ctx.beginPath(); ctx.moveTo(p.l.x, p.l.y - wid * 0.05); ctx.lineTo(p.l.x, p.l.y + 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.r.x, p.r.y - wid * 0.05); ctx.lineTo(p.r.x, p.r.y + 2); ctx.stroke();
    ctx.restore();
  }
  if (level > 0.4) { // risen tide washing over the deck planks
    const rnd = seeded(31337);
    for (const p of pts) {
      const wid = Math.abs(p.r.x - p.l.x);
      if (wid < 26 || rnd() > level) continue;
      ctx.save(); ctx.strokeStyle = 'rgba(230,248,248,0.85)';
      ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, wid * 0.045);
      ctx.beginPath();
      ctx.moveTo(p.l.x - wid * 0.06, p.l.y + 2);
      ctx.lineTo(p.l.x + wid * (0.3 + rnd() * 0.6), p.l.y - wid * 0.02);
      ctx.stroke(); ctx.restore();
    }
  }
  // toll gate arch at the south end: two posts + hanging salt sacks
  const gy = tideCenterY(CAUSEWAY_X) - TIDE_HALF - 8;
  const gl = project(cam, CAUSEWAY_X - 42, gy, w);
  const gr = project(cam, CAUSEWAY_X + 42, gy, w);
  if (gl && gr && gl.ahead > 60 && gl.ahead < 1500) {
    const gh = Math.min(86, 26000 / gl.ahead);
    if (gh > 26) {
      const rnd = seeded(5150);
      stroke(ctx, gl.x, gl.y, gh, -Math.PI / 2, Math.max(2, gh * 0.05), '#5d4326', rnd, 1);
      stroke(ctx, gr.x, gr.y, gh, -Math.PI / 2, Math.max(2, gh * 0.05), '#5d4326', rnd, 1);
      stroke(ctx, gl.x, gl.y - gh, gr.x - gl.x, 0, Math.max(2, gh * 0.045), '#6e4f30', rnd, 1);
      // banner board with the toll, readable in-world
      const bw = Math.min(gr.x - gl.x, 330), bh = gh * 0.30;
      const bcx = (gl.x + gr.x) / 2;
      shape(ctx, [[bcx - bw / 2, gl.y - gh + 2], [bcx + bw / 2, gl.y - gh + 2],
        [bcx + bw / 2, gl.y - gh + bh], [bcx - bw / 2, gl.y - gh + bh]],
        ['#2e7386', '#25616f'], 5151, 16, 0);
      ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#f4ecd8';
      ctx.font = `900 ${Math.max(10, bh * 0.52)}px Georgia, serif`;
      ctx.fillText('TIDE TOLL · 12 SALT', bcx, gl.y - gh + bh * 0.68);
      ctx.restore();
      // hanging salt sacks
      for (const f of [0.22, 0.78]) {
        const sx = bcx - bw / 2 + bw * f;
        blob(ctx, sx, gl.y - gh + bh + gh * 0.10, gh * 0.055, gh * 0.075,
          ['#e8dcc0', '#d9c8a0'], 5152 + f * 10, 8, 0);
      }
    }
  }
}

function drawReeds(ctx, cam, w, t) {
  const vis = [];
  for (const r of REEDS) {
    const p = project(cam, r.x, r.y, w);
    if (p && p.ahead > 55 && p.ahead < 1700 && p.x > -70 && p.x < w + 70) vis.push({ r, p });
  }
  vis.sort((a, b) => b.p.ahead - a.p.ahead);
  for (const { r, p } of vis) {
    const hz = hazeAt(p.ahead);
    const s = Math.min(56, 11000 / p.ahead) * r.tall;
    if (s < 4) continue;
    const rnd = seeded(r.seed);
    const sway = Math.sin(t * 1.6 + r.seed) * 0.05;
    for (let i = 0; i < 6; i++) {
      const lean = -0.34 + i * 0.14 + sway;
      stroke(ctx, p.x + (rnd() - 0.5) * s * 0.5, p.y, s * (0.75 + rnd() * 0.5),
        -Math.PI / 2 + lean, Math.max(1.2, s * 0.055),
        mixHex(i % 3 ? '#4d7a3a' : '#6d9448', '#b8c4cf', hz), rnd, 0.96);
    }
    // cattail heads
    if (s > 22) {
      blob(ctx, p.x + s * 0.1, p.y - s * 0.92, s * 0.05, s * 0.13,
        [mixHex('#7a4a26', '#b8c4cf', hz)], r.seed + 1, 6, 0.15);
    }
  }
}

// Stilt tollhouse on the far bank: raised hut, thatch roof, keeper
// with a salt ledger, crates and a moored ferry raft beside it.
export function drawTollhouse(ctx, x, y, s, seed, haze, t) {
  const rnd = seeded(seed);
  ctx.save(); ctx.globalAlpha = 1 - haze * 0.55;
  // stilts into the water + reflection
  for (const f of [-0.42, -0.14, 0.14, 0.42]) {
    stroke(ctx, x + f * s, y, s * 0.34, -Math.PI / 2, Math.max(1.6, s * 0.035), '#5d4326', rnd, 1);
    stroke(ctx, x + f * s, y + 2, s * 0.20, Math.PI / 2, Math.max(1.2, s * 0.028),
      'rgba(46,115,134,0.55)', rnd, 0.8);
  }
  // deck + hut walls
  shape(ctx, [[x - s * 0.62, y - s * 0.34], [x + s * 0.62, y - s * 0.34],
    [x + s * 0.56, y - s * 0.26], [x - s * 0.56, y - s * 0.26]],
    ['#8a653c', '#75522f'], seed + 2, 18, 0);
  shape(ctx, [[x - s * 0.46, y - s * 0.34], [x + s * 0.46, y - s * 0.34],
    [x + s * 0.42, y - s * 0.82], [x - s * 0.42, y - s * 0.82]],
    ['#c9a86a', '#b8945a', '#d9bc82'], seed + 3, 30, Math.PI / 2);
  // thatch roof, big silhouette
  shape(ctx, [[x - s * 0.68, y - s * 0.80], [x, y - s * 1.28], [x + s * 0.68, y - s * 0.80],
    [x + s * 0.44, y - s * 0.74], [x - s * 0.44, y - s * 0.74]],
    ['#7d6428', '#97803a', '#6d5522'], seed + 4, 34, 0.2);
  // lit window + door
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(x - s * 0.30, y - s * 0.68, s * 0.20, s * 0.20);
  ctx.fillStyle = '#4a3418';
  ctx.fillRect(x + s * 0.10, y - s * 0.66, s * 0.20, s * 0.32);
  // keeper on the deck with ledger, arm raised to hail the sled
  const kx = x + s * 0.52, ky = y - s * 0.30, kh = s * 0.46;
  blob(ctx, kx, ky - kh * 0.52, kh * 0.20, kh * 0.34, ['#2e5e6e'], seed + 5, 12, 0.1);
  blob(ctx, kx, ky - kh * 0.96, kh * 0.15, kh * 0.16, ['#c98d64'], seed + 6, 10, 0);
  stroke(ctx, kx, ky - kh * 0.72, kh * 0.52, -Math.PI / 2 - 0.7 + Math.sin(t * 2.4) * 0.12,
    Math.max(1.6, kh * 0.09), '#2e5e6e', rnd, 1);
  // salt crates stacked on the deck
  for (let i = 0; i < 3; i++) {
    shape(ctx, [[x - s * 0.58 + i * s * 0.17, y - s * 0.34],
      [x - s * 0.42 + i * s * 0.17, y - s * 0.34],
      [x - s * 0.42 + i * s * 0.17, y - s * 0.48 - (i === 1 ? s * 0.10 : 0)],
      [x - s * 0.58 + i * s * 0.17, y - s * 0.48 - (i === 1 ? s * 0.10 : 0)]],
      ['#a37c4c', '#8a653c'], seed + 7 + i, 12, 0);
  }
  ctx.restore();
}

// Ferry raft mid-channel: log deck, keeper poling, salt crates, a
// passenger sled lashed aboard — the toll system acting in-world.
export function drawFerry(ctx, x, y, s, seed, haze, t) {
  const rnd = seeded(seed);
  ctx.save(); ctx.globalAlpha = 1 - haze * 0.5;
  const bob = Math.sin(t * 1.8 + seed) * s * 0.02;
  // wake
  for (let i = 0; i < 7; i++) {
    stroke(ctx, x - s * 0.7 - i * s * 0.12, y + bob + (rnd() - 0.5) * s * 0.08,
      s * (0.24 - i * 0.02), 0.05, Math.max(1.2, s * 0.03),
      'rgba(226,246,248,0.7)', rnd, 0.8);
  }
  // log deck
  shape(ctx, [[x - s * 0.78, y + bob], [x + s * 0.82, y + bob - s * 0.05],
    [x + s * 0.70, y + bob - s * 0.16], [x - s * 0.66, y + bob - s * 0.13]],
    ['#8a653c', '#75522f', '#9a7444'], seed + 2, 26, 0);
  for (let i = 0; i < 5; i++) {
    stroke(ctx, x - s * 0.62 + i * s * 0.30, y + bob - s * 0.02, s * 0.13,
      -Math.PI / 2 + 0.25, Math.max(1.2, s * 0.028), '#5d4326', rnd, 0.9);
  }
  // passenger sled lashed aboard, sail furled
  shape(ctx, [[x - s * 0.44, y + bob - s * 0.16], [x + s * 0.10, y + bob - s * 0.18],
    [x + s * 0.02, y + bob - s * 0.34], [x - s * 0.36, y + bob - s * 0.32]],
    ['#9a7444', '#7d5c38'], seed + 3, 18, 0);
  stroke(ctx, x - s * 0.18, y + bob - s * 0.30, s * 0.52, -Math.PI / 2 + 0.10,
    Math.max(1.6, s * 0.035), '#5d4326', rnd, 1);
  shape(ctx, [[x - s * 0.20, y + bob - s * 0.80], [x - s * 0.02, y + bob - s * 0.34],
    [x - s * 0.34, y + bob - s * 0.34]],
    [PAL.sail, PAL.sailShade], seed + 4, 20, 0.3);
  // salt crates
  shape(ctx, [[x + s * 0.24, y + bob - s * 0.16], [x + s * 0.52, y + bob - s * 0.17],
    [x + s * 0.52, y + bob - s * 0.40], [x + s * 0.24, y + bob - s * 0.39]],
    ['#a37c4c', '#8a653c'], seed + 5, 14, 0);
  blob(ctx, x + s * 0.38, y + bob - s * 0.46, s * 0.11, s * 0.08,
    ['#e8dcc0', '#d9c8a0'], seed + 6, 10, 0);
  // keeper poling at the stern
  const kx = x + s * 0.64, ky = y + bob - s * 0.14, kh = s * 0.62;
  blob(ctx, kx, ky - kh * 0.52, kh * 0.20, kh * 0.34, ['#743126'], seed + 7, 12, 0.12);
  blob(ctx, kx, ky - kh * 0.96, kh * 0.15, kh * 0.16, ['#c98d64'], seed + 8, 10, 0);
  stroke(ctx, kx + kh * 0.10, ky - kh * 0.78, kh * 1.15,
    Math.PI / 2 - 0.38 + Math.sin(t * 1.8 + seed) * 0.08,
    Math.max(1.6, kh * 0.055), '#5d4326', rnd, 1);
  ctx.restore();
}

export { TOLLHOUSES };
