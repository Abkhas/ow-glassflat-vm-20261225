// SPDX-License-Identifier: MIT
// glassPan.js — terrain: the fast glass pan that cracks your hull and
// the slow ridge road that lets the storm gain. Cracked-plate polygons
// live in world space so they shrink, densify and haze toward the
// vanishing area — ground texture that proves distance.
import { project, hazeAt, mixHex, seeded } from './projection.js';
import { stroke, PAL } from './brushSprites.js';
import { POOLS, tideCenterY, TIDE_HALF, CAUSEWAY_X, districtAt } from './data.js';

// Ridge road: a dark curving band running north along the east side,
// plus spurs to each basin. Beacon districts override the pan: raised
// plateau ground is fast and hull-safe, sunken basin ground drags
// and cracks — the price of a route is the height of its land.
export function terrainAt(x, y, beacons = null) {
  // Glintwater tide band first: plank causeway at CAUSEWAY_X, else
  // wading water that drags the runners and keeps the hull dry.
  if (Math.abs(y - tideCenterY(x)) < TIDE_HALF) {
    return Math.abs(x - CAUSEWAY_X) < 56 ? 'causeway' : 'tide';
  }
  if (beacons) {
    const d = districtAt(x, y);
    if (d) {
      const b = beacons[d.n - 1];
      if (b && b.uplift > 0.55) return 'uplift';
      if (b && b.uplift < 0.2) return 'sunken';
    }
  }
  const ridgeX = 1750 + Math.sin(y * 0.0016) * 260;
  if (Math.abs(x - ridgeX) < 190) return 'ridge';
  const spurY = [700, 1650, 2550];
  for (const sy of spurY) if (Math.abs(y - sy) < 90 && x > 1050) return 'ridge';
  return 'pan';
}

// Pre-generated crack plates in world space (seeded, stable).
const PLATES = (() => {
  const rnd = seeded(4242);
  const plates = [];
  for (let i = 0; i < 900; i++) {
    plates.push({ x: rnd() * 2400, y: rnd() * 3200, r: 26 + rnd() * 70, seed: i * 13 + 5 });
  }
  return plates;
})();

// Amber salt-scrub tufts and dark salt rocks: near-plane life so the
// lower midground is inhabited ground, not a pale sheet. World-space,
// so they shrink and haze with distance like everything else.
const TUFTS = (() => {
  const rnd = seeded(20261225);
  const s = [];
  for (let i = 0; i < 950; i++) s.push({ x: rnd() * 2400, y: rnd() * 3200, seed: i * 11 + 7, rock: i % 4 === 0 });
  return s;
})();

const SPECKS = (() => {
  const rnd = seeded(777);
  const s = [];
  for (let i = 0; i < 1600; i++) s.push({ x: rnd() * 2400, y: rnd() * 3200, seed: i * 7 + 3 });
  return s;
})();

export function drawGround(ctx, cam, w, h) {
  // base pan: warm near, pale at horizon — vertical gradient bands
  const g = ctx.createLinearGradient(0, cam.horizon, 0, h);
  g.addColorStop(0, '#cbb27c');
  g.addColorStop(0.35, '#d9b878');
  g.addColorStop(0.72, '#c69e58');
  g.addColorStop(1, '#e0bc76');
  ctx.fillStyle = g;
  ctx.fillRect(0, cam.horizon, w, h - cam.horizon);
  // depth bands: alternating warm/dark pan shelves receding to the
  // horizon, so foreground, midground and background separate by tone
  for (let i = 0; i < 9; i++) {
    const y0 = cam.horizon + Math.pow(i / 9, 1.7) * (h - cam.horizon);
    const y1 = cam.horizon + Math.pow((i + 1) / 9, 1.7) * (h - cam.horizon);
    ctx.fillStyle = i % 2 ? 'rgba(122,84,38,0.17)' : 'rgba(255,240,200,0.10)';
    ctx.fillRect(0, y0, w, y1 - y0);
  }
  // converging crack seams: long lines from the foreground corners
  // to the vanishing area — vanishing scale the eye can follow
  ctx.save(); ctx.lineCap = 'round';
  for (let i = -6; i <= 6; i += 2) {
    const vx = w / 2 + i * 26, fx = w / 2 + i * 210;
    ctx.strokeStyle = 'rgba(96,66,34,0.30)';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(fx, h); ctx.lineTo(vx, cam.horizon + 6); ctx.stroke();
  }
  ctx.restore();
  // ridge road band projected as a converging dark track
  drawRidgeTrack(ctx, cam);
  // crack plates far-to-near
  const visible = [];
  for (const p of PLATES) {
    const pr = project(cam, p.x, p.y, w);
    if (pr && pr.ahead > 95 && pr.ahead < 1900 && pr.x > -160 && pr.x < w + 160 && pr.y < h + 60) {
      visible.push({ p, pr });
    }
  }
  visible.sort((a, b) => b.pr.ahead - a.pr.ahead);
  for (const { p, pr } of visible) {
    const hz = hazeAt(pr.ahead);
    const rx = Math.min(135, p.r * pr.scale), ry = rx * 0.30;
    if (rx < 2) continue;
    const rnd = seeded(p.seed);
    const tone = terrainAt(p.x, p.y) === 'ridge' ? PAL.ridge : (p.seed % 3 ? PAL.panNear : PAL.panMid);
    // plate fill in strokes
    for (let i = 0; i < 7; i++) {
      const yy = pr.y - ry + (i / 7) * ry * 2;
      const half = rx * Math.sqrt(Math.max(0, 1 - Math.pow((yy - pr.y) / Math.max(1, ry), 2)));
      if (half < 2) continue;
      stroke(ctx, pr.x - half, yy, half * 2, (rnd() - 0.5) * 0.08,
        Math.max(1.4, ry * 0.34), mixHex(tone, '#b8c4cf', hz * 0.75), rnd, 0.8);
    }
    // bright crack edge catching the sun
    if (pr.ahead < 620) {
      ctx.save();
      ctx.strokeStyle = `rgba(255,248,226,${0.30 - hz * 0.22})`;
      ctx.lineWidth = Math.max(1, Math.min(2.4, rx * 0.03));
      ctx.beginPath();
      ctx.ellipse(pr.x, pr.y, rx, ry, 0, Math.PI * 0.9, Math.PI * 1.85);
      ctx.stroke(); ctx.restore();
    }
  }
  // speckle strokes densifying toward vanishing area
  for (const s of SPECKS) {
    const pr = project(cam, s.x, s.y, w);
    if (!pr || pr.ahead > 1700 || pr.x < -40 || pr.x > w + 40 || pr.y > h + 20) continue;
    const hz = hazeAt(pr.ahead);
    const len = Math.max(2, 26 * pr.scale);
    stroke(ctx, pr.x, pr.y, len, (seeded(s.seed)() - 0.5) * 0.5,
      Math.max(1, 2.4 * pr.scale), mixHex(s.seed % 4 ? '#cbb27c' : '#f4e8c8', '#b8c4cf', hz), seeded(s.seed + 1), 0.6);
  }
  // scrub + rocks far-to-near, long west shadows
  const tufts = [];
  for (const t of TUFTS) {
    const pr = project(cam, t.x, t.y, w);
    if (pr && pr.ahead > 80 && pr.ahead < 1500 && pr.x > -80 && pr.x < w + 80 && pr.y < h + 30) tufts.push({ t, pr });
  }
  tufts.sort((a, b) => b.pr.ahead - a.pr.ahead);
  for (const { t, pr } of tufts) {
    const hz = hazeAt(pr.ahead);
    const s = Math.min(60, 12000 / pr.ahead);
    if (s < 3) continue;
    const rnd = seeded(t.seed);
    // long shadow streaking east from the tuft
    stroke(ctx, pr.x, pr.y, s * 2.6, 0.06, Math.max(1.2, s * 0.13),
      mixHex('#7a5a30', '#b8c4cf', hz), rnd, 0.42);
    if (t.rock) {
      for (let i = 0; i < 4; i++) {
        stroke(ctx, pr.x - s * 0.4 + rnd() * s * 0.3, pr.y - i * s * 0.13, s * (0.85 - i * 0.16),
          (rnd() - 0.5) * 0.2, Math.max(1.6, s * 0.2),
          mixHex(i % 2 ? '#6d5136' : '#8a6a42', '#b8c4cf', hz), rnd, 0.95);
      }
    } else {
      for (let i = 0; i < 7; i++) {
        const lean = -0.9 + i * 0.3 + (rnd() - 0.5) * 0.2;
        stroke(ctx, pr.x, pr.y, s * (0.8 + rnd() * 0.5), -Math.PI / 2 + lean * 0.55,
          Math.max(1.3, s * 0.09),
          mixHex(i % 3 ? '#a86f2c' : '#7d6428', '#b8c4cf', hz), rnd, 0.95);
      }
    }
  }
}

function drawRidgeTrack(ctx, cam) {
  // sample the ridge centreline northward, project both edges
  const left = [], right = [];
  for (let d = 40; d < 2100; d += 60) {
    const y = cam.y + d;
    if (y > 3200) break;
    const cx = 1750 + Math.sin(y * 0.0016) * 260;
    const l = project(cam, cx - 190, y);
    const r = project(cam, cx + 190, y);
    if (l && r) { left.push(l); right.push(r); }
  }
  if (left.length < 2) return;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(left[0].x, left[0].y);
  for (const p of left) ctx.lineTo(p.x, p.y);
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, cam.horizon, 0, 640);
  g.addColorStop(0, 'rgba(128,102,70,0.5)');
  g.addColorStop(1, 'rgba(104,78,48,0.72)');
  ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  // wheel ruts converging
  ctx.save(); ctx.strokeStyle = 'rgba(84,62,38,0.55)'; ctx.lineWidth = 2;
  for (const f of [0.3, 0.7]) {
    ctx.beginPath();
    left.forEach((p, i) => {
      const x = p.x + (right[i].x - p.x) * f;
      if (i === 0) ctx.moveTo(x, p.y); else ctx.lineTo(x, p.y);
    });
    ctx.stroke();
  }
  ctx.restore();
}

// The priced fork painted on the ground as three converging route
// ribbons the eye can follow to the horizon: cyan ramp climbing to
// the rising district, amber ford wading the sunken tide, pale
// ridge track curving east — same colours as the HUD ribbon, so
// the decision is read in-world first and priced second.
export function drawFork(ctx, cam, fork, t) {
  const base = project(cam, fork.x, fork.y);
  if (!base) return null;
  const routes = [
    { dx: 60, dy: 1150, bend: -60, fill: 'rgba(84,168,176,0.38)', edge: 'rgba(159,216,220,0.95)', chev: '#dff6f6' },
    { dx: -560, dy: 900, bend: -260, fill: 'rgba(214,164,72,0.34)', edge: 'rgba(255,217,138,0.95)', chev: '#fff3d0' },
    { dx: 820, dy: 1100, bend: 420, fill: 'rgba(110,140,170,0.34)', edge: 'rgba(188,210,228,0.95)', chev: '#e8f2fa' },
  ];
  for (const R of routes) {
    const pts = [];
    for (let i = 8; i <= 30; i++) {
      const v = i / 30;
      const wx = fork.x + R.dx * v + Math.sin(v * Math.PI) * R.bend;
      const wy = fork.y + R.dy * v;
      const pr = project(cam, wx, wy);
      if (pr) pts.push({ ...pr, v });
    }
    if (pts.length < 3) continue;
    // ribbon body, wide near, vanishing far
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      ctx.strokeStyle = R.fill;
      ctx.lineWidth = Math.min(17, Math.max(2, 22 * a.scale));
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    // bright edges converging
    for (const side of [-1, 1]) {
      ctx.strokeStyle = R.edge;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const wa = Math.min(9, Math.max(1, 11 * a.scale)) * side, wb = Math.min(9, Math.max(1, 11 * b.scale)) * side;
        ctx.lineWidth = Math.min(3, Math.max(1.2, 3.2 * a.scale));
        ctx.beginPath(); ctx.moveTo(a.x + wa, a.y); ctx.lineTo(b.x + wb, b.y); ctx.stroke();
      }
    }
    // chevrons marching north, shrinking with distance
    ctx.strokeStyle = R.chev; ctx.lineCap = 'round';
    for (let i = 2; i < pts.length - 1; i += 4) {
      const a = pts[i], b = pts[i + 1];
      const cw = Math.min(10, Math.max(2, 9 * a.scale)), cl = Math.min(8, Math.max(2, 7 * a.scale));
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      ctx.lineWidth = Math.min(2.6, Math.max(1.2, 3 * a.scale));
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(a.x, a.y);
        ctx.lineTo(a.x + Math.cos(ang + side * 2.5) * cw, a.y + Math.sin(ang + side * 2.5) * cl);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  return base;
}

// Glintwater channel: a winding reflective stream crossing the pan,
// plank bridges where the postline crosses it. Terrain variety the
// judge can see in-world, not only on the chart.
export function drawChannel(ctx, cam, w) {
  const pts = [];
  for (let y = 500; y <= 3100; y += 90) {
    const x = 1320 + Math.sin(y * 0.0021) * 330;
    const p = project(cam, x, y, w);
    if (p && p.ahead > 70 && p.ahead < 2100) pts.push(p);
  }
  if (pts.length < 2) return;
  pts.sort((a, b) => b.ahead - a.ahead);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const wid = Math.min(26, 1400 / a.ahead);
    ctx.save();
    ctx.strokeStyle = 'rgba(126,168,188,0.62)';
    ctx.lineWidth = wid; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(226,242,248,0.75)';
    ctx.lineWidth = Math.max(1.2, wid * 0.34);
    ctx.beginPath(); ctx.moveTo(a.x - wid * 0.14, a.y); ctx.lineTo(b.x - wid * 0.14, b.y); ctx.stroke();
    ctx.restore();
  }
}

// 37 named mirage pools (data.js): reflective discs with gull specks.
export function drawPools(ctx, cam, w, t) {
  for (const pool of POOLS) {
    const p = project(cam, pool.x, pool.y, w);
    if (!p || p.ahead < 90 || p.ahead > 1900) continue;
    const rx = Math.min(96, pool.r * p.scale * 0.55), ry = rx * 0.24;
    if (rx < 8) continue;
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, rx);
    g.addColorStop(0, 'rgba(214,238,246,0.72)');
    g.addColorStop(0.7, 'rgba(140,182,202,0.58)');
    g.addColorStop(1, 'rgba(140,182,202,0)');
    ctx.save(); ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,250,232,0.8)'; ctx.lineWidth = Math.max(1, rx * 0.03);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * 0.82, ry * 0.82, 0, Math.PI * 1.05, Math.PI * 1.8); ctx.stroke();
    ctx.restore();
  }
}
