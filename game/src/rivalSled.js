// SPDX-License-Identifier: MIT
// rivalSled.js — Vessa, the named rival racing the same beacon line.
// Visible at scale in-world, her lit beacons change colour; the loss is
// concrete: she takes Beacon 6 and the north road closes.
import { drawSled } from './sail.js';

export function makeRival() {
  return { x: 1420, y: 1180, heading: -0.2, speed: 62, target: 5, name: 'Vessa' };
}

export function stepRival(rival, beacons, dt) {
  const b = beacons[rival.target];
  if (!b) return;
  const dx = b.x - rival.x, dy = b.y - rival.y;
  const d = Math.hypot(dx, dy);
  rival.heading = Math.atan2(dx, dy);
  if (d < 90) {
    if (!b.lit && !b.darkened) {
      // her relight raises the district too — red-rimmed, and the
      // repriced routes across it are hers to use first
      b.lit = true; b.hue = '#ff7a5c'; b.byRival = true; b.uplift = 1; b.crank = 1;
    }
    rival.target = Math.min(beacons.length - 1, rival.target + 1);
    return;
  }
  rival.x += (dx / d) * rival.speed * dt;
  rival.y += (dy / d) * rival.speed * dt;
}

export function drawRivalAt(ctx, x, baseY, s, t) {
  drawSled(ctx, x, baseY, s, { t: t + 2.2, heel: 0.09, trim: 0.85, hull: 88, sailColor: '#e8b09a', seed: 99 });
}
