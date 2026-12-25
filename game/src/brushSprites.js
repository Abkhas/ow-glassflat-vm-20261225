// SPDX-License-Identifier: MIT
// brushSprites.js — painterly brushwork: every form is a cluster of
// jittered, tapered strokes with broken edges. No flat shapes, no black
// outlines. One limited palette: ochre, salt-white, slate-blue, amber.
import { seeded, mixHex, HAZE } from './projection.js';

export const PAL = {
  skyTop: '#7fa3bd', skyMid: '#c9c2a8', skyLow: '#ecd9ae',
  rangeFar: '#93a7b8', rangeMid: '#7d8fa3', rangeNear: '#6b7c8c',
  panNear: '#dfc084', panMid: '#cda96a', ridge: '#8a683f',
  ochre: '#c98a3d', storm: '#a8742f', stormDark: '#7d551f',
  slate: '#46586a', slateDark: '#2e3d4c', salt: '#f4ecd8',
  amber: '#ffb84d', sail: '#f2e3c2', sailShade: '#d9bd8a',
  coat: '#8a3b2e', scarf: '#e0a83c', wood: '#6e4f30',
};

// One tapered brush stroke from (x,y) along angle, broken into segments.
export function stroke(ctx, x, y, len, ang, wid, color, rnd, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  const segs = 5;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1.15) / segs;
    const w0 = wid * Math.sin(Math.PI * Math.min(1, t0 * 1.15)) * (0.75 + rnd() * 0.5);
    const w1 = wid * Math.sin(Math.PI * Math.min(1, t1 * 1.15)) * (0.75 + rnd() * 0.5);
    const jx = (rnd() - 0.5) * wid * 0.7, jy = (rnd() - 0.5) * wid * 0.7;
    const ax = x + Math.cos(ang) * len * t0 + jx, ay = y + Math.sin(ang) * len * t0 + jy;
    const bx = x + Math.cos(ang) * len * t1 + jx, by = y + Math.sin(ang) * len * t1 + jy;
    const px = Math.cos(ang + Math.PI / 2), py = Math.sin(ang + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(ax + px * w0 / 2, ay + py * w0 / 2);
    ctx.lineTo(bx + px * w1 / 2, by + py * w1 / 2);
    ctx.lineTo(bx - px * w1 / 2, by - py * w1 / 2);
    ctx.lineTo(ax - px * w0 / 2, ay - py * w0 / 2);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// Fill a blob silhouette: solid base first so the form reads, then
// short clipped brush strokes for broken colour. Never loose shards.
export function blob(ctx, cx, cy, rx, ry, colors, seed, n = 46, angBase = 0) {
  const rnd = seeded(seed);
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = colors[0];
  ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 0.92;
    const x = cx + Math.cos(a) * rx * r;
    const y = cy + Math.sin(a) * ry * r;
    stroke(ctx, x, y, Math.min(48, Math.max(4, rx * (0.22 + rnd() * 0.34))), angBase + (rnd() - 0.5) * 0.4,
      Math.max(1.6, ry * 0.30), colors[i % colors.length], rnd, 0.75);
  }
  ctx.restore();
  // broken edge: a few short strokes just outside the silhouette
  for (let i = 0; i < Math.min(10, n / 4); i++) {
    const a = rnd() * Math.PI * 2;
    stroke(ctx, cx + Math.cos(a) * rx * 0.94, cy + Math.sin(a) * ry * 0.94,
      Math.max(3, rx * 0.16), a + Math.PI / 2 + (rnd() - 0.5) * 0.5,
      Math.max(1.4, ry * 0.16), colors[i % colors.length], rnd, 0.55);
  }
}

// Fill a polygon silhouette, then texture it with clipped strokes.
export function shape(ctx, pts, colors, seed, n = 40, angBase = 0) {
  const rnd = seeded(seed);
  ctx.save();
  ctx.beginPath();
  pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
  ctx.closePath(); ctx.clip();
  ctx.fillStyle = colors[0];
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let i = 0; i < n; i++) {
    const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
    stroke(ctx, x, y, Math.min(54, Math.max(5, (x1 - x0) * (0.16 + rnd() * 0.26))),
      angBase + (rnd() - 0.5) * 0.45, Math.max(1.8, (y1 - y0) * 0.055),
      colors[i % colors.length], rnd, 0.7);
  }
  ctx.restore();
}

// A beacon tower at screen (x, baseY), height h px. Distinct silhouettes
// by index; lit towers carry an amber lens and a light column.
export function beaconTower(ctx, x, baseY, h, opts) {
  const { lit, dark, haze, seed, glint } = opts;
  const rnd = seeded(seed);
  const w = h * 0.46;
  const body = mixHex(dark ? '#5d4a36' : '#7d5f3d', HAZE, haze);
  const body2 = mixHex(dark ? '#4a3a2a' : '#96754c', HAZE, haze);
  const roof = mixHex('#5d4a33', HAZE, haze);
  // soft long shadow, one light direction (sun low west)
  ctx.save(); ctx.globalAlpha = 0.20 * (1 - haze);
  ctx.fillStyle = '#5a4a30';
  ctx.beginPath(); ctx.ellipse(x + w * 1.5, baseY + h * 0.015, w * 1.9, Math.max(2, h * 0.035), 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // tapered stone body silhouette with stone courses
  shape(ctx, [[x-w*0.52,baseY],[x-w*0.34,baseY-h*0.84],[x+w*0.34,baseY-h*0.84],[x+w*0.52,baseY]],
    [body, body2], seed + 3, 46, 0);
  ctx.save(); ctx.strokeStyle = 'rgba(70,54,36,0.35)'; ctx.lineWidth = Math.max(1, h*0.008);
  for (let i = 1; i < 7; i++) {
    const v = i / 7, bw = w * (0.52 - v * 0.18);
    ctx.beginPath(); ctx.moveTo(x - bw, baseY - h * 0.84 * v);
    ctx.lineTo(x + bw, baseY - h * 0.84 * v); ctx.stroke();
  }
  ctx.restore();
  // sunlit west face
  shape(ctx, [[x-w*0.52,baseY],[x-w*0.34,baseY-h*0.84],[x-w*0.05,baseY-h*0.84],[x-w*0.10,baseY]],
    [mixHex('#b08e5a', HAZE, haze), body2], seed + 5, 26, Math.PI / 2);
  // gallery + lens room
  blob(ctx, x, baseY - h * 0.86, w * 0.52, h * 0.045, [roof, body], seed + 99, 10, 0);
  const lensY = baseY - h * 0.94;
  if (lit) {
    const g = ctx.createRadialGradient(x, lensY, 1, x, lensY, h * 0.34);
    g.addColorStop(0, 'rgba(255,196,92,0.95)');
    g.addColorStop(0.35, 'rgba(255,168,64,0.38)');
    g.addColorStop(1, 'rgba(255,168,64,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, lensY, h * 0.34, 0, Math.PI * 2); ctx.fill();
    // light column rising
    ctx.save(); ctx.globalAlpha = 0.30 * (1 - haze * 0.6);
    const lg = ctx.createLinearGradient(0, lensY, 0, lensY - h * 1.15);
    lg.addColorStop(0, 'rgba(255,190,90,0.85)'); lg.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.16, lensY); ctx.lineTo(x + w * 0.16, lensY);
    ctx.lineTo(x + w * 0.55, lensY - h * 1.15); ctx.lineTo(x - w * 0.55, lensY - h * 1.15);
    ctx.closePath(); ctx.fill(); ctx.restore();
    blob(ctx, x, lensY, w * 0.20, h * 0.045, ['#ffd98a', PAL.amber], seed + 7, 8, 0);
  } else {
    blob(ctx, x, lensY, w * 0.20, h * 0.045, [mixHex('#33302c', HAZE, haze)], seed + 7, 8, 0);
    if (glint) {
      ctx.save(); ctx.strokeStyle = 'rgba(255,240,200,0.95)'; ctx.lineWidth = Math.max(1.4, h * 0.012);
      const r = h * 0.09;
      ctx.beginPath();
      ctx.moveTo(x - r, lensY); ctx.lineTo(x + r, lensY);
      ctx.moveTo(x, lensY - r); ctx.lineTo(x, lensY + r);
      ctx.stroke(); ctx.restore();
    }
  }
  // pointed cap
  for (let i = 0; i < 7; i++) {
    stroke(ctx, x - w * 0.24 + i * w * 0.07, baseY - h * 0.985, h * 0.10,
      -Math.PI / 2 + (i - 3) * 0.16, Math.max(2, h * 0.035), roof, rnd, 0.9);
  }
  // door slit + tiny window lights
  if (h > 80 && h < 300) {
    blob(ctx, x, baseY - h * 0.06, w * 0.09, h * 0.055, ['#2c241b'], seed + 31, 6, Math.PI / 2);
    if (lit) blob(ctx, x + w * 0.16, baseY - h * 0.42, w * 0.07, h * 0.03, ['#ffcf7d'], seed + 41, 4, 0);
  }
}

// Small scale figures: tents, caravan carts, posts, ruins, gulls.
export function tent(ctx, x, baseY, s, seed, haze = 0) {
  const c1 = mixHex('#cbb489', HAZE, haze);
  shape(ctx, [[x-s*0.62,baseY],[x,baseY-s*0.72],[x+s*0.62,baseY]],
    [c1, mixHex('#a98f5f', HAZE, haze)], seed, 18, -0.35);
  shape(ctx, [[x-s*0.14,baseY],[x+s*0.05,baseY-s*0.42],[x+s*0.24,baseY]],
    [mixHex('#4a3a28', HAZE, haze)], seed + 3, 6, Math.PI / 2);
  stroke(ctx, x, baseY - s * 0.62, s * 0.34, -Math.PI / 2 + 0.25, Math.max(1.5, s * 0.05), mixHex('#e0a83c', HAZE, haze), seeded(seed + 5), 0.95);
}

export function cart(ctx, x, baseY, s, seed, haze = 0) {
  shape(ctx, [[x-s*0.62,baseY-s*0.18],[x-s*0.52,baseY-s*0.66],[x+s*0.52,baseY-s*0.66],[x+s*0.62,baseY-s*0.18]],
    [mixHex('#d8c49a', HAZE, haze), mixHex('#b39b6d', HAZE, haze)], seed, 16, 0);
  blob(ctx, x - s * 0.44, baseY - s * 0.10, s * 0.13, s * 0.13, [mixHex('#5d4a33', HAZE, haze)], seed + 2, 6, 0);
  blob(ctx, x + s * 0.44, baseY - s * 0.10, s * 0.13, s * 0.13, [mixHex('#5d4a33', HAZE, haze)], seed + 4, 6, 0);
}

export function markerPost(ctx, x, baseY, s, seed, haze = 0) {
  const rnd = seeded(seed);
  stroke(ctx, x, baseY, s, -Math.PI / 2, Math.max(1.6, s * 0.09), mixHex('#6e4f30', HAZE, haze), rnd, 0.95);
  // flag ribbon streaming east — wind made visible
  for (let i = 0; i < 4; i++) {
    stroke(ctx, x, baseY - s + i * s * 0.05, s * (0.55 - i * 0.08), -0.18 + i * 0.13,
      Math.max(1.4, s * 0.07), mixHex(i % 2 ? '#e0a83c' : '#c94f3d', HAZE, haze), rnd, 0.95);
  }
}

export function ruinArch(ctx, x, baseY, s, seed, haze = 0) {
  blob(ctx, x - s * 0.42, baseY - s * 0.4, s * 0.17, s * 0.42, [mixHex('#8d7c62', HAZE, haze)], seed, 12, Math.PI / 2);
  blob(ctx, x + s * 0.42, baseY - s * 0.34, s * 0.17, s * 0.36, [mixHex('#7c6c54', HAZE, haze)], seed + 2, 12, Math.PI / 2);
  blob(ctx, x, baseY - s * 0.82, s * 0.58, s * 0.13, [mixHex('#99866a', HAZE, haze)], seed + 4, 10, 0.06);
  blob(ctx, x + s * 0.75, baseY - s * 0.08, s * 0.3, s * 0.1, [mixHex('#a08a68', HAZE, haze)], seed + 6, 8, 0);
}

export function gulls(ctx, cx, cy, s, t, seed) {
  const rnd = seeded(seed);
  ctx.save(); ctx.strokeStyle = 'rgba(70,84,98,0.85)'; ctx.lineWidth = Math.max(1.3, s * 0.09); ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const gx = cx + (rnd() - 0.5) * s * 9 + Math.sin(t * 0.7 + i * 2.1) * s * 0.5;
    const gy = cy + (rnd() - 0.5) * s * 2.2 + Math.cos(t * 0.9 + i) * s * 0.22;
    const flap = Math.sin(t * 6 + i * 1.7) * s * 0.32;
    ctx.beginPath();
    ctx.moveTo(gx - s, gy + flap);
    ctx.quadraticCurveTo(gx - s * 0.3, gy - s * 0.28, gx, gy);
    ctx.quadraticCurveTo(gx + s * 0.3, gy - s * 0.28, gx + s, gy + flap);
    ctx.stroke();
  }
  ctx.restore();
}
