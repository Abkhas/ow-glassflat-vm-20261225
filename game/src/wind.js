// SPDX-License-Identifier: MIT
// wind.js — wind and gusts: visible before they hit. Dust devils, flag
// lines and sail luff announce a gust; running with the wind is fast,
// beating into it is slow, so reading wind changes the priced route.
import { stroke } from './brushSprites.js';
import { seeded } from './projection.js';

export function makeWind() {
  return { dir: 0.35, strength: 0.82, gust: 0.4, t: 0 };
}

export function stepWind(wind, dt) {
  wind.t += dt;
  wind.dir = 0.35 + Math.sin(wind.t * 0.11) * 0.45;
  wind.gust = 0.45 + 0.4 * Math.sin(wind.t * 0.53) + 0.25 * Math.sin(wind.t * 1.7);
  wind.strength = 0.72 + wind.gust * 0.38;
}

// Dust devil: a leaning spiral column of pale strokes at screen (x, baseY).
export function dustDevil(ctx, x, baseY, h, t, seed) {
  const rnd = seeded(seed);
  for (let i = 0; i < 26; i++) {
    const v = i / 34;
    const sway = Math.sin(t * 2.2 + v * 9 + seed) * h * 0.10 * v;
    const w = h * (0.035 + v * 0.10);
    stroke(ctx, x + sway - w / 2, baseY - v * h, w, (rnd() - 0.5) * 0.4,
      Math.max(1.4, h * 0.026), i % 3 ? 'rgba(226,204,158,0.55)' : 'rgba(198,168,112,0.5)', rnd, 0.65);
  }
}

// Gust streaks racing across the pan surface.
export function gustStreaks(ctx, w, horizon, t, strength) {
  const rnd = seeded(991);
  ctx.save();
  for (let i = 0; i < 42; i++) {
    const lane = rnd();
    const y = horizon + 30 + lane * lane * 380;
    const speed = 130 + lane * 260;
    const x = ((rnd() * 1400 + t * speed * strength) % 1250) - 120;
    const len = 26 + lane * 90;
    stroke(ctx, x, y, len, -0.05, Math.max(1.2, 1 + lane * 2.6),
      'rgba(250,242,220,0.55)', rnd, 0.5 + lane * 0.4);
  }
  ctx.restore();
}
