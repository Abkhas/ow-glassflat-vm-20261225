// SPDX-License-Identifier: MIT
// renderWorld.js — v19 horizon-hero composition: dithered sky bands,
// five parallax ranges, the route ahead converging past Vessa to the
// Lastlight tower on the horizon, the permanent scar pair flanking
// it (raised-for-good terrace west, sunken drained basin east), hero
// small near-left so the sightline down the road stays open.
import { project, hazeAt, mixHex, seeded } from './projection.js';
import { stroke, blob, shape, beaconTower, tent, cart, markerPost, ruinArch, gulls, PAL } from './brushSprites.js';
import { drawGround, drawFork, drawPools } from './glassPan.js';
import { drawStormWall } from './stormWall.js';
import { dustDevil, gustStreaks } from './wind.js';
import { drawSled } from './sail.js';
import { drawRivalAt } from './rivalSled.js';
import { RUINS, VILLAGES, SHRINES, TOLLHOUSES, tideCenterY, TIDE_HALF, km, districtAt } from './data.js';
import { drawTide, drawTollhouse, drawFerry } from './tideChannel.js';
import { drawDistricts, drawDistrictLabels, drawForeCliff, liftPx } from './uplift.js';
import { drawWaymarks, drawWeatherBoards, drawSaltMarket } from './waymarks.js';

const PHASES = {
  dawn:  { bands: ['#7d86b8', '#c99a9e', '#e8b48c', '#f6cf96', '#fbe3ae'], sunY: 64, sun: '#fff0c8', tint: 'rgba(246,180,120,0.10)' },
  day:   { bands: ['#6f97b4', '#8fadc2', '#bcc0aa', '#e3d3a4', '#f2dfae'], sunY: 96, sun: '#fff3d0', tint: 'rgba(0,0,0,0)' },
  dusk:  { bands: ['#2e3560', '#5c4a72', '#9c5a5e', '#d97c4c', '#eda45e'], sunY: 30, sun: '#ff9a4d', tint: 'rgba(52,40,96,0.30)' },
  storm: { bands: ['#4c5258', '#6a6558', '#8a7a58', '#a8895a', '#bfa06a'], sunY: 120, sun: '#e8d9b0', tint: 'rgba(60,52,36,0.22)' },
};
function drawSky(ctx, w, horizon, t, phase = 'day') {
  const P = PHASES[phase] || PHASES.day;
  const bands = P.bands.map((c, i) => [c, [0, 0.34, 0.62, 0.84, 1][i]]);
  for (let i = 0; i < bands.length - 1; i++) {
    const y0 = bands[i][1] * horizon, y1 = bands[i + 1][1] * horizon;
    ctx.fillStyle = bands[i][0];
    ctx.fillRect(0, y0, w, y1 - y0 + 2);
    // dithered brush banding at the seam
    const rnd = seeded(100 + i);
    for (let j = 0; j < 60; j++) {
      stroke(ctx, rnd() * w, y1 - 4 + rnd() * 8, 40 + rnd() * 90, 0,
        3.4, bands[i + 1][0], rnd, 0.5);
    }
  }
  // low sun west, long light
  const sx = w * 0.80, sy = horizon - P.sunY;
  const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, 190);
  g.addColorStop(0, 'rgba(255,232,180,0.98)');
  g.addColorStop(0.18, 'rgba(255,214,140,0.75)');
  g.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(sx, sy, 190, 0, Math.PI * 2); ctx.fill();
  blob(ctx, sx, sy, 30, 30, [P.sun, '#ffe3a0'], 55, 20, 0);
  // high cloud strokes
  const rnd = seeded(300);
  for (let i = 0; i < 26; i++) {
    const cx = ((rnd() * 1300 + t * (4 + rnd() * 6)) % 1200) - 90;
    const cy = 24 + rnd() * 110;
    stroke(ctx, cx, cy, 70 + rnd() * 150, -0.03, 5 + rnd() * 7,
      i % 3 ? 'rgba(244,238,222,0.55)' : 'rgba(190,200,208,0.5)', rnd, 0.7);
  }
}

function drawRanges(ctx, w, horizon, cam) {
  // five layered ranges, paler/bluer/lower-contrast with distance
  const layers = [
    { base: horizon - 58, amp: 54, color: '#a7b8c6', seed: 11, par: 6 },
    { base: horizon - 40, amp: 66, color: '#93a7b8', seed: 23, par: 12 },
    { base: horizon - 24, amp: 58, color: '#7f95a9', seed: 37, par: 22 },
    { base: horizon - 10, amp: 46, color: '#6d8296', seed: 49, par: 36 },
    { base: horizon + 2, amp: 34, color: '#5d7182', seed: 61, par: 54 },
  ];
  for (const L of layers) {
    const rnd = seeded(L.seed);
    const peaks = [];
    for (let x = -60; x <= w + 60; x += 46) {
      const n = Math.sin(x * 0.008 + L.seed) * 0.55 + Math.sin(x * 0.021 + L.seed * 2) * 0.45;
      peaks.push({ x: x - (cam.x % 400) / 400 * L.par, y: L.base - (n * 0.5 + 0.5) * L.amp });
    }
    // fill silhouette with horizontal brush bands
    for (let band = 0; band < 3; band++) {
      const v = band / 3;
      ctx.save(); ctx.globalAlpha = 0.92;
      ctx.fillStyle = mixHex(L.color, '#e8d9b0', v * 0.22);
      ctx.beginPath();
      peaks.forEach((p, i) => {
        const y = p.y + v * (horizon + 14 - p.y);
        if (i === 0) ctx.moveTo(p.x, y); else ctx.lineTo(p.x, y);
      });
      ctx.lineTo(w + 60, horizon + 16); ctx.lineTo(-60, horizon + 16);
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
    // broken ridge-line strokes
    for (let i = 0; i < peaks.length - 1; i++) {
      const p = peaks[i], q = peaks[i + 1];
      stroke(ctx, p.x, p.y, Math.hypot(q.x - p.x, q.y - p.y),
        Math.atan2(q.y - p.y, q.x - p.x), 4.5, mixHex(L.color, '#f4ecd8', 0.35), rnd, 0.8);
    }
  }
}


// Twin runner tracks + salt plume: the ground the sled has already
// crossed, projected from the real trail so the world reads as
// travelled, narrowing to the vanishing area behind the hero.
function drawWake(ctx, state, w, h) {
  const { cam, trail } = state;
  if (trail && trail.length > 1) {
    const pts = trail.map((p) => project(cam, p.x, p.y, w)).filter(Boolean);
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const side of [-1, 1]) {
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const wa = Math.max(1, 13 * a.scale) * side, wb = Math.max(1, 13 * b.scale) * side;
        ctx.strokeStyle = 'rgba(255,248,226,0.75)';
        ctx.lineWidth = Math.max(1.2, 4.2 * a.scale);
        ctx.beginPath(); ctx.moveTo(a.x + wa, a.y); ctx.lineTo(b.x + wb, b.y); ctx.stroke();
        ctx.strokeStyle = 'rgba(96,66,34,0.55)';
        ctx.lineWidth = Math.max(1, 2.2 * a.scale);
        ctx.beginPath(); ctx.moveTo(a.x + wa * 1.35, a.y + 2); ctx.lineTo(b.x + wb * 1.35, b.y + 2); ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawPlume(ctx, state, w, h) {
  // salt plume boiling off the runners, sweeping back past camera
  const rnd = seeded(90909);
  const hx = state.heroX, hy = state.heroY, hs = state.heroScale / 100;
  for (let i = 0; i < 70; i++) {
    const v = rnd();
    const fx = hx - 40 * hs - v * 210, fy = hy - 4 - rnd() * rnd() * 66 * hs + v * 26;
    stroke(ctx, fx, fy, (16 + rnd() * 46) * (1 - v * 0.4), Math.PI + (rnd() - 0.5) * 0.35,
      Math.max(1.6, (2 + rnd() * 4) * hs), i % 3 ? 'rgba(247,240,220,0.85)' : 'rgba(227,211,168,0.8)', rnd, 0.9);
  }
  // speed streaks at frame edges: near ground rushing past
  for (let i = 0; i < 26; i++) {
    const left = i % 2 === 0;
    const fx = left ? rnd() * 150 : w - rnd() * 150;
    const fy = h - 24 - rnd() * 130;
    stroke(ctx, fx, fy, 60 + rnd() * 130, Math.PI + (rnd() - 0.5) * 0.14,
      2 + rnd() * 3.4, 'rgba(244,236,216,0.34)', rnd, 0.85);
  }
}

// Foreground parallax: huge dark reed clumps + a leaning waypost at
// the frame edges, cropped by the camera — the near plane that makes
// the midground read as distance travelled at speed.
function drawForeground(ctx, state, w, h, t) {
  const rnd = seeded(31337);
  for (const [bx, flip] of [[6, 1], [w - 4, -1]]) {
    for (let i = 0; i < 34; i++) {
      const x0 = bx + flip * rnd() * 92;
      const hh = 90 + rnd() * 190;
      const lean = flip * (0.22 + rnd() * 0.3) + Math.sin(t * 2 + i) * 0.02;
      stroke(ctx, x0, h + 6, hh, -Math.PI / 2 + lean, 3.4 + rnd() * 5.2,
        i % 3 ? 'rgba(52,64,38,0.92)' : 'rgba(74,84,44,0.9)', rnd, 0.96);
      if (i % 4 === 0) // seed head
        blob(ctx, x0 + Math.sin(lean) * hh, h + 6 - Math.cos(lean) * hh, 5, 13,
          ['rgba(122,96,52,0.95)'], 600 + i, 8, lean);
    }
  }
  // leaning waypost cropped at right edge, banner snapping west
  const px = w - 58, py = h + 4;
  ctx.save(); ctx.strokeStyle = 'rgba(61,44,24,0.97)'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 26, py - 252); ctx.stroke(); ctx.restore();
  const bw = [];
  for (let i = 0; i <= 8; i++) {
    const v = i / 8;
    bw.push([px - 26 - v * 118, py - 246 + Math.sin(t * 7 - v * 6) * 7 * v + v * 16]);
  }
  shape(ctx, [...bw, ...bw.slice().reverse().map(([x, y]) => [x, y + 30])],
    ['#b8442e', '#9a3826'], 717, 26, 0);
}

// v12 traversal depth: a plank causeway converging from the near
// foreground to the horizon vanishing point, edge posts shrinking
// with distance, and the three priced routes painted on the ground
// itself — amber ramp up the causeway, teal ford through the tide
// channel west, pale ridge east — so the choice is read off the
// travelled world, not a panel.
function drawCauseway(ctx, state, w, h, t) {
  const horizon = state.cam.horizon;
  const vx = w * 0.505, vy = horizon + 26;
  const bl = w * 0.44, br = w * 0.665, by = h + 6;
  const rnd = seeded(20261226);
  // route ribbons on the ground, under the causeway deck
  const ribbon = (pts, col, wid) => {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < pts.length - 1; i++) {
      const v = i / (pts.length - 1);
      ctx.strokeStyle = col; ctx.globalAlpha = 0.55 - v * 0.3;
      ctx.lineWidth = wid * (1 - v * 0.82);
      ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]);
      ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke();
    }
    ctx.restore();
  };
  ribbon([[w*0.36,h-30],[w*0.33,470],[w*0.30,392],[w*0.33,318],[w*0.40,262],[vx-14,vy+6]], '#2e8a9a', 26);
  ribbon([[w*0.72,h-36],[w*0.78,462],[w*0.80,384],[w*0.74,312],[w*0.63,258],[vx+16,vy+6]], '#c9d4dc', 22);
  // causeway deck trapezoid
  shape(ctx, [[bl, by], [br, by], [vx + 22, vy], [vx - 22, vy]],
    ['#8a653c', '#75522f', '#96703f'], 20261227, 60, 0);
  // longitudinal plank strips converging, alternating tones
  for (let i = 0; i < 5; i++) {
    const f0 = i / 5, f1 = (i + 1) / 5;
    ctx.save(); ctx.globalAlpha = i % 2 ? 0.16 : 0.05;
    ctx.fillStyle = i % 2 ? '#5d4326' : '#f0d9a0';
    ctx.beginPath();
    ctx.moveTo(bl + (br - bl) * f0, by); ctx.lineTo(bl + (br - bl) * f1, by);
    ctx.lineTo(vx + 22 - 44 * (1 - f1), vy); ctx.lineTo(vx + 22 - 44 * (1 - f0), vy);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // edge rails: two converging lines the eye rides to the horizon
  ctx.save(); ctx.lineCap = 'round';
  for (const [xb, xv] of [[bl, vx - 22], [br, vx + 22]]) {
    ctx.strokeStyle = 'rgba(61,44,24,0.9)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(xb, by); ctx.lineTo(xv, vy); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,217,160,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(xb + 4, by); ctx.lineTo(xv + 2, vy); ctx.stroke();
  }
  ctx.restore();
  // plank seams, spacing compressing to the vanishing point
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 1; i <= 16; i++) {
    const v = Math.pow(i / 16, 1.65);
    const y = by + (vy - by) * v;
    const lx = bl + (vx - 22 - bl) * v, rx = br + (vx + 22 - br) * v;
    ctx.strokeStyle = 'rgba(61,44,24,0.65)';
    ctx.lineWidth = Math.max(1, 5 * (1 - v));
    ctx.beginPath(); ctx.moveTo(lx, y); ctx.lineTo(rx, y); ctx.stroke();
  }
  // amber centre dashes: the ramp route, painted on the deck
  for (let i = 0; i < 9; i++) {
    const v0 = Math.pow(i / 9, 1.5), v1 = Math.pow((i + 0.55) / 9, 1.5);
    ctx.strokeStyle = 'rgba(255,207,125,0.9)';
    ctx.lineWidth = Math.max(1.2, 9 * (1 - v0));
    ctx.beginPath();
    ctx.moveTo((bl + br) / 2 + (vx - (bl + br) / 2) * v0, by + (vy - by) * v0);
    ctx.lineTo((bl + br) / 2 + (vx - (bl + br) / 2) * v1, by + (vy - by) * v1);
    ctx.stroke();
  }
  ctx.restore();
  // edge posts with pennants, shrinking into the distance
  for (let i = 0; i < 7; i++) {
    const v = Math.pow(i / 6, 1.45);
    const y = (h - 60) + (vy + 8 - (h - 60)) * v;
    const lx = bl - 14 + (vx - 34 - (bl - 14)) * v;
    const rx = br + 14 + (vx + 34 - (br + 14)) * v;
    const ph = 92 * (1 - v * 0.88);
    for (const x of [lx, rx]) {
      stroke(ctx, x, y, ph, -Math.PI / 2, Math.max(1.4, 6 * (1 - v)), '#5d4326', rnd, 1);
      const fl = ph * 0.55;
      shape(ctx, [[x, y - ph], [x - fl, y - ph + ph * 0.10 + Math.sin(t * 7 + i) * 2],
        [x, y - ph + ph * 0.24]], [i % 2 ? '#b8442e' : '#e8b44d'], 20261228 + i, 8, 0);
    }
  }
}

// v12 horizon stack: named-scale landmarks silhouetted on the horizon
// — salt arch, obelisk, cistern dome — hazed blue-grey so the flat
// reads as a world crossed toward things, not a backdrop.
function drawHorizonStack(ctx, state, w, t) {
  const hy = state.cam.horizon + 20;
  ctx.save();
  ctx.fillStyle = 'rgba(82,100,120,0.72)';
  // salt arch west
  ctx.beginPath();
  ctx.moveTo(w * 0.248, hy); ctx.lineTo(w * 0.248, hy - 68);
  ctx.quadraticCurveTo(w * 0.295, hy - 100, w * 0.342, hy - 68);
  ctx.lineTo(w * 0.342, hy); ctx.lineTo(w * 0.320, hy);
  ctx.lineTo(w * 0.320, hy - 52);
  ctx.quadraticCurveTo(w * 0.295, hy - 76, w * 0.270, hy - 52);
  ctx.lineTo(w * 0.270, hy); ctx.closePath(); ctx.fill();
  // obelisk east of the vanishing point
  ctx.beginPath();
  ctx.moveTo(w * 0.668, hy); ctx.lineTo(w * 0.674, hy - 112);
  ctx.lineTo(w * 0.680, hy - 124); ctx.lineTo(w * 0.686, hy - 112);
  ctx.lineTo(w * 0.692, hy); ctx.closePath(); ctx.fill();
  // cistern dome far east
  ctx.beginPath();
  ctx.moveTo(w * 0.795, hy);
  ctx.quadraticCurveTo(w * 0.825, hy - 46, w * 0.855, hy);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(w * 0.822, hy - 52, 5, 12);
  ctx.restore();
  // v19: Lastlight itself on the horizon at the route's vanishing
  // point — slender far tower, light column, the destination the
  // whole road (and Vessa's race) is aimed at
  const lx = w * 0.558;
  const lg = ctx.createLinearGradient(0, hy - 190, 0, hy - 96);
  lg.addColorStop(0, 'rgba(255,184,77,0)');
  lg.addColorStop(1, 'rgba(255,184,77,0.65)');
  ctx.fillStyle = lg;
  ctx.fillRect(lx - 4, hy - 224, 8, 128);
  ctx.fillStyle = 'rgba(62,72,88,0.88)';
  ctx.beginPath();
  ctx.moveTo(lx - 13, hy); ctx.lineTo(lx - 6, hy - 128);
  ctx.lineTo(lx + 6, hy - 128); ctx.lineTo(lx + 13, hy);
  ctx.closePath(); ctx.fill();
  blob(ctx, lx, hy - 132, 11, 11, ['#ffd98a', '#ffb84d'], 1919, 16, 0);
}

// v19 PERMANENT CONSEQUENCE, in-world: the scar pair flanking the
// route ahead. West, Crackle district stands raised for good —
// terraced green top, strata cliff face, the old ford's posts
// drowned at its foot: the land never goes back down. East,
// Ridgeend lies sunken and drained — grey cracked basin floor, dead
// reeds, a cracked wreck: what staying dark costs. Before/after on
// the world itself, either side of the road being crossed.
function drawScarPair(ctx, state, w, h, t) {
  if (!state.forkNear) return;
  const rnd = seeded(20261231);
  // WEST: raised terrace (Crackle +32 m, lit for good)
  shape(ctx, [[24, 300], [150, 272], [330, 266], [438, 292], [430, 344],
    [300, 372], [120, 378], [30, 352]],
    ['#7d9a52', '#688544', '#8fae60'], 20261232, 70, 0);
  // strata cliff face under the green lip
  for (let i = 0; i < 5; i++) {
    const y0 = 330 + i * 11;
    shape(ctx, [[36 + i * 8, y0], [428 - i * 6, y0 - 8],
      [424 - i * 6, y0 + 8], [44 + i * 8, y0 + 13]],
      [['#a97c4c', '#96683c', '#b98d58', '#8a5f36', '#7d5530'][i]], 20261233 + i, 40, 0);
  }
  // switchback ramp cut into the cliff, pale against strata
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(244,230,196,0.85)'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(70, 384); ctx.lineTo(210, 356); ctx.lineTo(120, 338);
  ctx.lineTo(300, 316); ctx.lineTo(220, 298); ctx.lineTo(380, 282);
  ctx.stroke(); ctx.restore();
  // vertical strata streaks so the cliff face reads as height
  for (let i = 0; i < 30; i++) {
    const px = 56 + rnd() * 360, py = 336 + rnd() * 40;
    stroke(ctx, px, py, 22 + rnd() * 26, Math.PI / 2 + (rnd() - 0.5) * 0.2,
      2.4, i % 2 ? 'rgba(70,48,26,0.55)' : 'rgba(240,220,180,0.5)', rnd, 0.9);
  }
  // tents + green flooding the raised top: held, inhabited ground
  for (const [tx, ty, ts] of [[150, 292, 26], [230, 284, 30], [320, 288, 24], [390, 300, 20]])
    tent(ctx, tx, ty, ts, tx * 3, 0.15);
  // drowned ford posts at the cliff foot: the old crossing, gone
  for (let i = 0; i < 6; i++) {
    const px = 90 + i * 52, py = 398 + (i % 2) * 10;
    stroke(ctx, px, py, 30 - (i % 3) * 6, -Math.PI / 2 + 0.16, 5, '#4a3820', rnd, 1);
    stroke(ctx, px - 12, py - 24 + (i % 3) * 6, 24, 0.12, 4, '#5d4326', rnd, 1);
  }
  // EAST: sunken drained basin (Ridgeend −12 m, still dark)
  shape(ctx, [[692, 336], [820, 316], [990, 324], [1018, 368],
    [960, 428], [770, 438], [700, 392]],
    ['#8d8574', '#7a7260', '#9a927e'], 20261240, 70, 0);
  // cracked basin floor: dark fissures radiating, never healed
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const cx = 730 + rnd() * 260, cy = 322 + rnd() * 96;
    ctx.strokeStyle = 'rgba(44,38,28,0.75)';
    ctx.lineWidth = 1.6 + rnd() * 2.2;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + (rnd() - 0.5) * 90, cy + (rnd() - 0.5) * 34);
    ctx.lineTo(cx + (rnd() - 0.5) * 140, cy + (rnd() - 0.5) * 48);
    ctx.stroke();
  }
  ctx.restore();
  // sunken rim shadow + brine pools left in the drained floor
  shape(ctx, [[700, 344], [824, 324], [984, 332], [1006, 360],
    [900, 348], [760, 356], [706, 362]],
    ['rgba(58,50,38,0.55)'], 20261243, 30, 0);
  for (const [px, py, pw] of [[790, 392, 64], [930, 376, 48], [852, 420, 56]])
    blob(ctx, px, py, pw, 9, ['#5f8a94', '#4d7682'], px, 18, 0);
  // dead reeds + a cracked wreck sled: the ford's price, shown
  for (let i = 0; i < 26; i++) {
    const px = 716 + rnd() * 282, py = 356 + rnd() * 76;
    stroke(ctx, px, py, 26 + rnd() * 34, -Math.PI / 2 + (rnd() - 0.5) * 0.7,
      2.6, 'rgba(96,84,58,0.9)', rnd, 0.95);
  }
  ctx.save(); ctx.translate(884, 404); ctx.rotate(0.14);
  shape(ctx, [[-52, 0], [48, -6], [60, 8], [-40, 12]],
    ['#6e4f2c', '#5d4326'], 20261241, 24, 0);
  stroke(ctx, -6, -4, 58, -Math.PI / 2 + 0.5, 5, '#4a3820', rnd, 1);
  shape(ctx, [[-6, -56], [30, -18], [-2, -14]], ['#a89a80', '#94876c'], 20261242, 18, 0);
  ctx.restore();
}

// v19 scar labels: exact metres + what was lost, married to the land
// by a leader tick — two pills replacing v13's near/mid waymarks, so
// cover text density is unchanged.
function drawScarLabels(ctx, state, w) {
  if (!state.forkNear) return;
  const pill = (cx, cy, text, accent, anchorX, anchorY) => {
    ctx.save();
    ctx.font = '800 16px Georgia, serif';
    const tw = ctx.measureText(text).width;
    const bw = tw + 30, bh = 30;
    const bx = Math.max(6, Math.min(w - 6 - bw, cx - bw / 2));
    ctx.fillStyle = 'rgba(34,30,24,0.82)';
    ctx.beginPath(); ctx.roundRect(bx, cy - bh / 2, bw, bh, bh / 2); ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f4ecd8';
    ctx.fillText(text, bx + bw / 2, cy + 1);
    ctx.strokeStyle = 'rgba(244,236,216,0.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(anchorX, cy + bh / 2);
    ctx.lineTo(anchorX, anchorY); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(anchorX, anchorY, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  pill(198, 248, 'CRACKLE +32 m FOR GOOD · ford gone', '#9fc46a', 198, 288);
  pill(852, 248, 'RIDGEEND −12 m SUNKEN · hull −18%', '#d98a6a', 852, 312);
}

// v19 traversal proof: one travelled track line from the hero's
// runners, curving onto the causeway, through Vessa's position and
// on as a dashed route to the Lastlight tower on the horizon —
// motion and distance across districts, painted on the ground.
function drawTrackToHorizon(ctx, state, w, h) {
  if (!state.forkNear) return;
  const pts = [
    [state.heroX + 30, state.heroY - 6], [380, 596], [508, 540],
    [566, 468], [592, 408], [566, 338], [534, 276], [524, 232],
  ];
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const side of [-1, 1]) { // twin runner grooves
    for (let i = 0; i < pts.length - 1; i++) {
      const v = i / (pts.length - 1);
      const off = (26 * (1 - v) + 3) * side;
      ctx.strokeStyle = 'rgba(255,244,214,0.75)';
      ctx.lineWidth = 5 * (1 - v) + 1.2;
      ctx.beginPath();
      ctx.moveTo(pts[i][0] + off, pts[i][1]);
      ctx.lineTo(pts[i + 1][0] + off * 0.8, pts[i + 1][1]);
      ctx.stroke();
    }
  }
  // dashed amber route continuing past Vessa to the horizon tower
  for (let i = 3; i < pts.length - 1; i++) {
    const v = i / (pts.length - 1);
    ctx.strokeStyle = 'rgba(255,207,125,0.95)';
    ctx.lineWidth = 8 * (1 - v) + 2;
    ctx.setLineDash([16 * (1 - v) + 5, 11 * (1 - v) + 4]);
    ctx.beginPath();
    ctx.moveTo(pts[i][0], pts[i][1]);
    ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

// v13 rival in the travelled world: Vessa's red-sailed sled ON the
// causeway ahead of the hero, mid-distance, salt plume trailing —
// the race is seen on the road being crossed, not told in a panel.
// Her wake twin tracks run back down the deck toward the camera.
function drawVessaAhead(ctx, state, w, h, t) {
  if (!state.forkNear) return;
  const vx = w * 0.578, vy = h * 0.632, s = 94;
  const rnd = seeded(20261229);
  // twin runner tracks from her sled back toward the hero
  ctx.save(); ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.strokeStyle = 'rgba(255,248,226,0.65)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(vx + side * 16, vy + 4);
    ctx.quadraticCurveTo(vx + side * 34 - 30, vy + 92, vx + side * 62 - 96, h + 4);
    ctx.stroke();
  }
  ctx.restore();
  // salt plume off her runners
  for (let i = 0; i < 34; i++) {
    const v = rnd();
    stroke(ctx, vx - 26 - v * 86, vy - 2 - rnd() * rnd() * 30 + v * 12,
      10 + rnd() * 26, Math.PI + (rnd() - 0.5) * 0.3,
      1.4 + rnd() * 2.4, 'rgba(247,240,220,0.8)', rnd, 0.9);
  }
  drawRivalAt(ctx, vx, vy, s, t);
  // red pennant snapping above her sail: she is the one to catch
  const px = vx + 6, py = vy - s * 1.28;
  stroke(ctx, px, vy - s * 0.55, s * 0.78, -Math.PI / 2, 3, '#5d4326', rnd, 1);
  shape(ctx, [[px, py], [px - 44, py + 7 + Math.sin(t * 8) * 2.5], [px, py + 17]],
    ['#b8442e', '#9a3826'], 20261230, 10, 0);
}

export function renderWorld(ctx, state, w = 1024, h = 640) {
  const { cam, sled, beacons, storm, rival, wind, t, fork, heroScale, stormClose } = state;
  drawSky(ctx, w, cam.horizon, t, state.phase);
  drawRanges(ctx, w, cam.horizon, cam);
  drawHorizonStack(ctx, state, w, t);
  drawGround(ctx, cam, w, h);
  drawPools(ctx, cam, w, t);
  drawTide(ctx, cam, w, t, state.tideLevel || 0);
  // beacon districts: raised cliff plateaus and sunken basins, the
  // permanent height every relight adds to the flat
  drawDistricts(ctx, cam, w, t, beacons, state.phase);
  drawScarPair(ctx, state, w, h, t);
  drawCauseway(ctx, state, w, h, t);
  drawTrackToHorizon(ctx, state, w, h);
  if (fork) drawFork(ctx, cam, fork, t);
  gustStreaks(ctx, w, cam.horizon, t, wind.strength);
  drawWake(ctx, state, w, h);

  // collect world entities, painter-sort far to near
  const ents = [];
  const add = (wx, wy, draw) => {
    const p = project(cam, wx, wy, w);
    if (p && p.ahead < 2300 && p.x > -220 && p.x < w + 220) ents.push({ p, draw });
  };
  for (const b of beacons) {
    add(b.x, b.y, (p) => {
      if (p.ahead < 120) return;
      // the tower stands on its district top: raised plateau or
      // sunken basin floor, never on the flat pan between them
      p = { ...p, y: p.y - liftPx(b, p.ahead) };
      const bh = Math.min(215, 88000 / p.ahead, Math.max(64, p.y - 104));
      if (bh < 7) return;
      beaconTower(ctx, p.x, p.y, bh, {
        lit: b.lit, dark: !b.lit, haze: hazeAt(p.ahead),
        seed: b.n * 131, glint: state.glintBeacon === b.n,
      });
      if (b.lit && bh > 30) { // light column: held ground made visible
        const g = ctx.createLinearGradient(0, p.y - bh * 2.6, 0, p.y - bh);
        g.addColorStop(0, 'rgba(255,184,77,0)');
        g.addColorStop(1, 'rgba(255,184,77,0.55)');
        ctx.fillStyle = g;
        ctx.fillRect(p.x - bh * 0.07, p.y - bh * 2.6, bh * 0.14, bh * 1.6);
        blob(ctx, p.x, p.y - bh, bh * 0.16, bh * 0.16, ['#ffd98a', '#ffb84d'], b.n * 31, 16, 0);
      }
      if (!b.lit && b.crank > 0 && bh > 30) { // column rising as you crank
        const g = ctx.createLinearGradient(0, p.y - bh * (1 + b.crank * 1.6), 0, p.y - bh);
        g.addColorStop(0, 'rgba(255,184,77,0)');
        g.addColorStop(1, 'rgba(255,184,77,0.75)');
        ctx.fillStyle = g;
        ctx.fillRect(p.x - bh * 0.09, p.y - bh * (1 + b.crank * 1.6), bh * 0.18, bh * b.crank * 1.6);
        blob(ctx, p.x, p.y - bh, bh * 0.20, bh * 0.20, ['#ffd98a', '#ffb84d'], b.n * 37, 16, 0);
      }
      if (!b.lit && !b.crank && state.glintBeacon === b.n && bh > 30) { // dark target glints
        ctx.save(); ctx.strokeStyle = 'rgba(244,236,216,0.9)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y - bh, bh * 0.30 + Math.sin(t * 3) * 3, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      // village tents at the tower foot
      if (bh > 70) {
        tent(ctx, p.x - bh * 0.34, p.y + 4, bh * 0.20, b.n * 71, hazeAt(p.ahead));
        tent(ctx, p.x + bh * 0.36, p.y + 6, bh * 0.16, b.n * 73, hazeAt(p.ahead));
      }
      if (b.crank > 0 && !b.lit) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,184,77,0.8)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(p.x, p.y - bh * 0.5, bh * 0.22, -Math.PI / 2, -Math.PI / 2 + b.crank * Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    });
  }
  for (const r of RUINS) {
    add(r.x, r.y, (p) => {
      const s = Math.min(120, 34000 / p.ahead);
      if (s > 9) ruinArch(ctx, p.x, p.y, s, r.x, hazeAt(p.ahead));
    });
  }
  // 48 waystone shrines diminishing to flagged dots with distance
  SHRINES.forEach((sh, i) => {
    add(sh.x, sh.y, (p) => {
      if (districtAt(sh.x, sh.y)) return;
      const s = Math.min(96, 30000 / p.ahead);
      if (s > 4) markerPost(ctx, p.x, p.y, s, 900 + i * 17, hazeAt(p.ahead));
    });
  });
  // three-cart caravan deep in frame, scale figures
  for (let i = 0; i < 3; i++) {
    add(state.caravan.x + i * 95, state.caravan.y + i * 26, (p) => {
      const s = Math.min(60, 22000 / p.ahead);
      if (s > 8) cart(ctx, p.x, p.y, s, 1200 + i * 29, hazeAt(p.ahead));
    });
  }
  // rival sled at scale
  add(rival.x, rival.y, (p) => {
    const s = Math.min(82, 28000 / p.ahead);
    if (s > 14) {
      drawRivalAt(ctx, p.x, p.y, s, t);
      if (s > 64) {
        ctx.save(); ctx.textAlign = 'center';
        ctx.font = '800 17px Georgia, serif'; ctx.fillStyle = 'rgba(110,44,32,0.95)';
        ctx.fillText(`Vessa · ${km(Math.hypot(rival.x - sled.x, rival.y - sled.y))} km`, p.x, p.y + 20); ctx.restore();
      }
    }
  });
  // 36 salt villages: tent clusters at every depth, name + distance
  // tag on the near ones, hazed silhouettes on the horizon ones
  for (const v of VILLAGES) {
    add(v.x, v.y, (p) => {
      if (districtAt(v.x, v.y)) return;
      const s = Math.min(48, 19000 / p.ahead);
      if (s < 7) return;
      if (Math.abs(v.y - tideCenterY(v.x)) < TIDE_HALF + 30) return;
      const hz = hazeAt(p.ahead);
      // grounding shadow
      ctx.save(); ctx.globalAlpha = 0.20 * (1 - hz); ctx.fillStyle = '#5a4a30';
      ctx.beginPath(); ctx.ellipse(p.x + s * 0.5, p.y + 4, s * 1.5, Math.max(2, s * 0.09), 0, 0, Math.PI * 2);
      ctx.fill(); ctx.restore();
      for (let i = 0; i < v.tents; i++) {
        tent(ctx, p.x + (i - (v.tents - 1) / 2) * s * 0.78, p.y + 3 + (i % 2) * 3,
          s * (0.72 + (i % 3) * 0.16), v.x + i * 7, hz);
      }
      markerPost(ctx, p.x - s * 0.2, p.y + 4, s * 1.25, v.x + 6, hz);
      // villagers at work: hauling salt sacks between the tents
      if (s > 34) {
        for (const [fx, coat] of [[-0.9, '#743126'], [1.05, '#31556e']]) {
          const wx = p.x + fx * s, wy = p.y + 5;
          const fh = s * 0.52;
          ctx.save(); ctx.globalAlpha = 1 - hz * 0.7;
          blob(ctx, wx, wy - fh * 0.55, fh * 0.20, fh * 0.34, [coat], v.x + fx * 10, 12, 0.12);
          blob(ctx, wx + fh * 0.05, wy - fh * 0.98, fh * 0.15, fh * 0.16, ['#c98d64'], v.x + fx * 20, 10, 0);
          stroke(ctx, wx, wy - fh * 0.1, fh * 0.34, Math.PI / 2 - 0.5, Math.max(1.6, fh * 0.09), '#3d2c16', seeded(v.x), 1);
          stroke(ctx, wx, wy - fh * 0.1, fh * 0.34, Math.PI / 2 + 0.55, Math.max(1.6, fh * 0.09), '#3d2c16', seeded(v.x + 3), 1);
          ctx.restore();
        }
      }
      if (s > 74 && p.x > 130 && p.x < 900) {
        ctx.save(); ctx.textAlign = 'center';
        ctx.font = '800 15px Georgia, serif'; ctx.fillStyle = 'rgba(52,40,24,0.92)';
        ctx.fillText(`${v.name} · ${km(Math.hypot(v.x - sled.x, v.y - sled.y))} km`,
          p.x, p.y + 22);
        ctx.restore();
      }
    });
  }
  // 6 stilt tollhouses on the far tide bank, keeper hailing
  for (const th of TOLLHOUSES) {
    add(th.x, th.y, (p) => {
      if (districtAt(th.x, th.y)) return;
      const s = Math.min(86, 30000 / p.ahead);
      if (s < 12 || p.ahead < 150) return;
      drawTollhouse(ctx, p.x, p.y, s, th.x, hazeAt(p.ahead), t);
      if (s > 84 && p.x > 160 && p.x < 880) {
        ctx.save(); ctx.textAlign = 'center';
        ctx.font = '800 16px Georgia, serif'; ctx.fillStyle = 'rgba(24,58,68,0.95)';
        ctx.fillText(`${th.name} \u00b7 ${km(Math.hypot(th.x - sled.x, th.y - sled.y))} km`,
          p.x, p.y + 24);
        ctx.restore();
      }
    });
  }
  // ferry raft poling the tide with salt crates + passenger sled
  if (state.ferry) {
    add(state.ferry.x, state.ferry.y, (p) => {
      const s = Math.min(122, 38000 / p.ahead);
      if (s > 20) drawFerry(ctx, p.x, p.y, s, 777, hazeAt(p.ahead), t);
    });
  }
  // dust devils announcing gusts
  for (const d of state.devils) {
    add(d.x, d.y, (p) => {
      const hh = Math.min(230, 76000 / p.ahead);
      if (hh > 26) dustDevil(ctx, p.x, p.y, hh, t, d.seed);
    });
  }
  // signpost at the fork with priced boards
  if (fork) {
    add(fork.x + 60, fork.y + 30, (p) => {
      const s = Math.min(82, 26000 / p.ahead);
      if (s < 30) return;
      const rnd = seeded(2027);
      stroke(ctx, p.x, p.y, s, -Math.PI / 2, Math.max(2.4, s * 0.045), '#5d4326', rnd, 1);
      shape(ctx, [[p.x-s*0.78,p.y-s*0.98],[p.x+s*0.08,p.y-s*0.94],[p.x+s*0.08,p.y-s*0.74],[p.x-s*0.78,p.y-s*0.78]], ['#e8d9b0', '#d9c28c'], 31, 14, -0.04);
      shape(ctx, [[p.x-s*0.08,p.y-s*0.74],[p.x+s*0.78,p.y-s*0.78],[p.x+s*0.78,p.y-s*0.58],[p.x-s*0.08,p.y-s*0.54]], ['#9db4c6', '#8299ad'], 37, 14, 0.04);
      // boards stay blank in-world: the HUD ribbon prices the fork
    });
  }
  // salt-market row on the north tide bank: stalls, prices, buyers
  add(1420, 1700, (p) => {
    const s = Math.min(64, 26000 / p.ahead);
    if (s > 16) drawSaltMarket(ctx, p, s, t, 20261225);
  });
  ents.sort((a, b) => b.p.ahead - a.p.ahead);
  for (const e of ents) e.draw(e.p);
  drawDistrictLabels(ctx, cam, w, beacons, state.phase);

  // storm wall over the west, in front of ranges, behind hero
  drawStormWall(ctx, w, h, cam.horizon, t, stormClose);
  { const P = PHASES[state.phase] || PHASES.day;
    if (P.tint !== 'rgba(0,0,0,0)') { ctx.fillStyle = P.tint; ctx.fillRect(0, 0, w, h); } }
  // v11 horizon pull: distance-labelled landmarks + weather boards
  // standing in the pan, crisp over the storm wash
  drawVessaAhead(ctx, state, w, h, t);
  drawWaymarks(ctx, state, w);
  drawScarLabels(ctx, state, w);
  gulls(ctx, w * 0.62, 118, 11, t, 424);
  // foreground cracked slabs framing the bottom corners: the near
  // plane, dark and large, so the midground reads as distance
  for (const [fx, fw, seed] of [[-40, 330, 501], [w - 250, 300, 503]]) {
    const rnd = seeded(seed);
    for (let i = 0; i < 26; i++) {
      stroke(ctx, fx + rnd() * fw, h - 8 - rnd() * 66, 60 + rnd() * 130,
        (rnd() - 0.5) * 0.16, 9 + rnd() * 13,
        i % 3 ? 'rgba(146,112,66,0.75)' : 'rgba(104,78,46,0.80)', rnd, 0.9);
    }
  }
  if (state.spray) { // tide spray off the runners, mid-crossing
    const rnd = seeded(60606);
    for (let i = 0; i < 90; i++) {
      const fx = state.heroX - 150 + rnd() * 300;
      const fy = state.heroY - rnd() * rnd() * 92;
      stroke(ctx, fx, fy, 12 + rnd() * 34, -0.5 + rnd() * 0.7,
        2 + rnd() * 3.4, i % 3 ? 'rgba(230,248,248,0.85)' : 'rgba(159,216,220,0.8)', rnd, 0.9);
    }
    for (let i = 0; i < 26; i++) // foam wake trailing south
      stroke(ctx, state.heroX - 190 + rnd() * 380, state.heroY + 4 + rnd() * 26,
        30 + rnd() * 70, (rnd() - 0.5) * 0.2, 3 + rnd() * 4, 'rgba(244,250,246,0.75)', rnd, 0.9);
  }
  // foreground cliff face under the hero when climbing a ramp or
  // standing on a plateau lip: the near plane that proves height
  if (state.foreCliff) drawForeCliff(ctx, w, h, t, state.foreCliff);
  drawForeground(ctx, state, w, h, t);
  drawPlume(ctx, state, w, h);
  // hero sled large foreground
  if (!sled.stranded) {
    drawSled(ctx, state.heroX, state.heroY, heroScale, {
      t, heel: sled.heel, trim: sled.trim, hull: sled.hull, seed: 7, speed: sled.speed,
    });
    if (state.spray) { // spray over the runners, in front, unmissable
      const rnd = seeded(70707);
      for (let i = 0; i < 70; i++) {
        const fx = state.heroX - 170 + rnd() * 340;
        const fy = state.heroY - 6 - rnd() * rnd() * 110;
        stroke(ctx, fx, fy, 14 + rnd() * 38, -0.6 + rnd() * 0.9,
          2.4 + rnd() * 3.6, i % 3 ? 'rgba(234,250,250,0.95)' : 'rgba(120,200,210,0.9)', rnd, 0.95);
      }
    }
  } else {
    // stranded: runner on foot beside the cracked sled
    drawSled(ctx, state.heroX - 90, state.heroY, heroScale * 0.82, {
      t, heel: 0.16, trim: 0.15, hull: 0, seed: 7,
    });
    blob(ctx, state.heroX + 120, state.heroY - 66, 20, 52, [PAL.coat, '#743126'], 77, 26, Math.PI / 2);
    blob(ctx, state.heroX + 122, state.heroY - 132, 15, 16, ['#c98d64'], 79, 12, 0);
    for (let i = 0; i < 10; i++) {
      stroke(ctx, state.heroX + 112, state.heroY - 118 + i * 2, 52, Math.PI - 0.2 + Math.sin(t * 6 - i) * 0.1,
        5, PAL.scarf, seeded(80 + i), 0.97);
    }
  }
  drawWeatherBoards(ctx, state, w);
}
