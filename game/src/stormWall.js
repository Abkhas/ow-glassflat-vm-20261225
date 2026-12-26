// SPDX-License-Identifier: MIT
// stormWall.js — the deadline drawn in the world: a towering ochre
// curtain advancing east across the flat. Beacons it passes go dark
// permanently. It churns, leans, and eats the horizon on one side.
import { stroke, blob, PAL } from './brushSprites.js';
import { seeded } from './projection.js';

export function makeStorm() {
  return { x: 180, speed: 2.05, clock: 390 }; // clock seconds to north road
}

export function stepStorm(storm, beacons, dt) {
  storm.x += storm.speed * dt;
  storm.clock = Math.max(0, storm.clock - dt);
  for (const b of beacons) {
    if (storm.x > b.x && b.lit && !b.held) { b.lit = false; b.darkened = true; }
  }
}

// Draw the wall occupying the west (left) of frame. closeness 0..1:
// how much of the frame it eats. Always towering, never a timer bar.
export function drawStormWall(ctx, w, h, horizon, t, closeness) {
  const wallW = w * (0.07 + closeness * 0.30);
  const rnd = seeded(2026);
  // main curtain: stacked churning bands, darker at the foot
  for (let i = 0; i < 170; i++) {
    const v = rnd();
    const y = horizon - 190 + v * (h - horizon + 210);
    const edge = wallW * (0.72 + 0.38 * Math.sin(v * 7 + t * 0.6) + rnd() * 0.22);
    const tone = v < 0.35 ? PAL.storm : (v < 0.75 ? '#96682a' : PAL.stormDark);
    stroke(ctx, -30, y, edge + 40, (rnd() - 0.5) * 0.16,
      9 + rnd() * 15, tone, rnd, 0.88);
  }
  // rolling billow heads along the top edge
  for (let i = 0; i < 16; i++) {
    const v = i / 16;
    const bx = wallW * (0.25 + v * 0.75) + Math.sin(t * 0.8 + i * 2.4) * 14;
    const by = horizon - 168 + Math.cos(i * 1.9 + t * 0.5) * 26 - v * 30;
    blob(ctx, bx, by, 66 - v * 22, 34 - v * 10,
      ['#b98a44', PAL.storm, '#8a6224'], 500 + i * 19, 22, 0.1);
  }
  // dust sheet spilling east at the foot, over the pan
  for (let i = 0; i < 46; i++) {
    const v = rnd();
    const y = horizon + 26 + v * (h - horizon - 40);
    const len = wallW * (0.35 + rnd() * 0.8) * (0.4 + v);
    stroke(ctx, wallW * 0.55, y, len, -0.04 + (rnd() - 0.5) * 0.1,
      5 + v * 13, i % 3 ? 'rgba(196,152,84,0.5)' : 'rgba(226,196,140,0.5)', rnd, 0.65);
  }
  // hard advancing edge: dark curtain rim + pale dust line, so the
  // wall reads as a moving front eating the flat, not a vignette
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const edgePts = [];
  for (let i = 0; i <= 10; i++) {
    const v = i / 10;
    edgePts.push([wallW * (0.86 + 0.20 * Math.sin(v * 8 + t * 0.6)), horizon - 176 + v * (h - horizon + 182)]);
  }
  ctx.strokeStyle = 'rgba(74,48,18,0.85)'; ctx.lineWidth = 13;
  ctx.beginPath(); edgePts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,217,160,0.8)'; ctx.lineWidth = 3.2;
  ctx.beginPath(); edgePts.forEach(([px, py], i) => (i ? ctx.lineTo(px + 7, py) : ctx.moveTo(px + 7, py))); ctx.stroke();
  ctx.restore();
  // lightning-less dark core strokes for weight
  for (let i = 0; i < 30; i++) {
    const y = horizon - 120 + rnd() * 330;
    stroke(ctx, rnd() * wallW * 0.5, y, wallW * (0.3 + rnd() * 0.4),
      (rnd() - 0.5) * 0.3, 7 + rnd() * 12, 'rgba(96,66,24,0.55)', rnd, 0.7);
  }
}
