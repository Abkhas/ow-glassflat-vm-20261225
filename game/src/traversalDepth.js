// SPDX-License-Identifier: MIT
// traversalDepth.js — batch-2 horizon pull: the travelled line made
// visible. A fog band low on the horizon (silhouettes break above it),
// the Lastlight spire standing tall on the causeway vanishing axis as
// the destination the rails point at, a hue-free wake sightline
// hero -> Vessa -> vanishing point, and contact shadows that ground
// both sleds. Real geometry only; no new mechanic, counts unchanged.
import { seeded } from './projection.js';
import { stroke, blob } from './brushSprites.js';

// Vanishing axis shared with the causeway deck in renderWorld.js.
export function vanishingPoint(w, horizon) {
  return { x: w * 0.505, y: horizon + 26 };
}

// Low fog: warm-grey, strongest at the horizon line, gone 72 px
// below it, so far tent/market noise melts while the fork, ribbons
// and sleds (all lower in frame) keep full contrast. Drawn over the
// far entities, under the spire and the label pills.
export function drawHorizonFog(ctx, state, w) {
  const hy = state.cam.horizon;
  const dusk = state.phase === 'dusk' || state.phase === 'storm';
  const rgb = dusk ? '150,138,150' : '219,206,180';
  const g = ctx.createLinearGradient(0, hy - 10, 0, hy + 72);
  g.addColorStop(0, `rgba(${rgb},0)`);
  g.addColorStop(0.22, `rgba(${rgb},0.64)`);
  g.addColorStop(0.55, `rgba(${rgb},0.42)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, hy - 10, w, 82);
  // a few slow fog wisps drifting along the band, seeded stable
  const rnd = seeded(20261231);
  for (let i = 0; i < 14; i++) {
    const fx = rnd() * w, fy = hy + 4 + rnd() * 34;
    stroke(ctx, fx, fy, 90 + rnd() * 170, (rnd() - 0.5) * 0.04,
      5 + rnd() * 8, `rgba(${rgb},0.20)`, rnd, 0.8);
  }
}

// Lastlight spire: the one tall vertical in the central third,
// ~116 px from fog line to lit tip, flat hazed silhouette with lit
// windows — far (6.2 km) yet pulling, because the causeway rails
// and the wake line both aim at its base.
export function drawLastlightSpire(ctx, state, w, t) {
  const hy = state.cam.horizon;
  const vp = vanishingPoint(w, hy);
  const bx = vp.x, by = hy + 24, top = hy - 92;
  const dusk = state.phase === 'dusk' || state.phase === 'storm';
  ctx.save();
  // stepped base plinth in the fog
  ctx.fillStyle = dusk ? 'rgba(52,54,78,0.85)' : 'rgba(82,100,120,0.78)';
  ctx.beginPath();
  ctx.moveTo(bx - 30, by); ctx.lineTo(bx - 22, by - 14);
  ctx.lineTo(bx + 22, by - 14); ctx.lineTo(bx + 30, by);
  ctx.closePath(); ctx.fill();
  // tapered shaft, darker than sky and fog for silhouette contrast
  ctx.fillStyle = dusk ? 'rgba(32,34,60,0.96)' : 'rgba(50,68,90,0.95)';
  ctx.beginPath();
  ctx.moveTo(bx - 20, by - 12);
  ctx.lineTo(bx - 7, top + 26);
  ctx.lineTo(bx, top);
  ctx.lineTo(bx + 7, top + 26);
  ctx.lineTo(bx + 20, by - 12);
  ctx.closePath(); ctx.fill();
  // lit windows climbing the shaft: inhabited, a place to reach
  const rnd = seeded(20261232);
  for (let i = 0; i < 7; i++) {
    const v = i / 6;
    const wy = by - 26 - v * (by - 26 - (top + 34));
    const wx = bx + (rnd() - 0.5) * 7 * (1 - v * 0.6);
    ctx.fillStyle = `rgba(255,205,110,${0.55 + v * 0.4})`;
    ctx.fillRect(wx - 2.2, wy, 4.4, 6.5);
  }
  // beacon tip glow, breathing slowly
  const pulse = 0.75 + Math.sin(t * 1.6) * 0.25;
  const g = ctx.createRadialGradient(bx, top + 4, 1, bx, top + 4, 34);
  g.addColorStop(0, `rgba(255,220,150,${0.85 * pulse})`);
  g.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(bx, top + 4, 34, 0, Math.PI * 2); ctx.fill();
  blob(ctx, bx, top + 4, 5, 5, ['#ffe9b8', '#ffb84d'], 20261233, 12, 0);
  ctx.restore();
}

// Wake sightline: one hue-free, broken foam line from the hero's
// runners through Vessa's sled to the vanishing point, tapering
// 6 px -> 2 px so it reads as travelled ground, never a 4th ribbon.
export function drawWakeSightline(ctx, state, w, h) {
  if (!state.forkNear) return;
  const vp = vanishingPoint(w, state.cam.horizon);
  const hero = { x: state.heroX + 78, y: state.heroY + 2 };
  const vessa = { x: w * 0.578, y: h * 0.632 + 4 };
  const pts = [hero, vessa, { x: vp.x, y: vp.y + 6 }];
  ctx.save(); ctx.lineCap = 'round';
  for (let s = 0; s < 2; s++) {
    const a = pts[s], b = pts[s + 1];
    const segs = 26;
    for (let i = 0; i < segs; i++) {
      if (i % 3 === 2) continue; // broken, not a painted route
      const v0 = i / segs, v1 = (i + 0.8) / segs;
      const gv = (s + v0) / 2;
      ctx.strokeStyle = `rgba(255,248,226,${0.80 - gv * 0.34})`;
      ctx.lineWidth = Math.max(1.8, 7 - gv * 4.6);
      ctx.beginPath();
      ctx.moveTo(a.x + (b.x - a.x) * v0, a.y + (b.y - a.y) * v0);
      ctx.lineTo(a.x + (b.x - a.x) * v1, a.y + (b.y - a.y) * v1);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Contact shadow: soft dark ellipse wider than the sled footprint,
// the weight cue that survives downscaling to 192 px.
export function drawContactShadow(ctx, x, y, rx, alpha = 0.38) {
  ctx.save();
  const g = ctx.createRadialGradient(x, y, rx * 0.1, x, y, rx);
  g.addColorStop(0, `rgba(46,32,16,${alpha})`);
  g.addColorStop(0.7, `rgba(46,32,16,${alpha * 0.55})`);
  g.addColorStop(1, 'rgba(46,32,16,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, rx * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
