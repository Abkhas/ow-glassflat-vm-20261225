// SPDX-License-Identifier: MIT
// minimap.js — round etched-glass minimap, top-right: the same flat
// the etched chart inks, shrunk to a compass plate. Raised districts
// green, sunken hatched grey, lit beacons amber, dark hollow, the
// Glintwater tide a teal band, storm wall an ochre arc eating the
// west, Vessa a red dot ahead, the runner a white arrow. The map
// matches the world: north up, Lastlight at the top.
import { DISTRICTS, WORLD, tideCenterY } from './data.js';

export function drawMinimap(ctx, state, cx, cy, r) {
  const { beacons, sled, rival, storm } = state;
  const sx = (x) => cx + (x / WORLD.w - 0.5) * 2 * r * 0.92;
  const sy = (y) => cy + (0.5 - y / WORLD.d) * 2 * r * 0.92;
  ctx.save();
  // plate
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(232,217,176,0.94)'; ctx.fill();
  ctx.clip();
  // tide band
  ctx.fillStyle = 'rgba(46,138,154,0.75)';
  ctx.beginPath();
  for (let x = 0; x <= WORLD.w; x += 200) {
    const px = sx(x), py = sy(tideCenterY(x));
    if (x === 0) ctx.moveTo(px, py - r * 0.07); else ctx.lineTo(px, py - r * 0.07);
  }
  for (let x = WORLD.w; x >= 0; x -= 200) ctx.lineTo(sx(x), sy(tideCenterY(x)) + r * 0.07);
  ctx.closePath(); ctx.fill();
  // districts: raised green discs, sunken grey rings
  DISTRICTS.forEach((d, i) => {
    const b = beacons[i];
    const px = sx(d.x), py = sy(d.y), pr = r * 0.20;
    if (b.lit) {
      ctx.fillStyle = b.byRival ? 'rgba(201,79,61,0.55)' : 'rgba(96,150,84,0.65)';
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(70,86,106,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.stroke();
    }
  });
  // storm wall: ochre wash from the west edge to the wall line
  const wallX = sx(Math.min(storm.x, WORLD.w));
  const g = ctx.createLinearGradient(cx - r, 0, wallX + r * 0.25, 0);
  g.addColorStop(0, 'rgba(160,110,52,0.85)');
  g.addColorStop(1, 'rgba(160,110,52,0)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, (wallX + r * 0.25) - (cx - r), 2 * r);
  // beacons
  for (const b of beacons) {
    const px = sx(b.x), py = sy(b.y);
    if (b.lit) {
      ctx.fillStyle = '#e89a34';
      ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7d551f'; ctx.lineWidth = 1.5; ctx.stroke();
    } else {
      ctx.strokeStyle = '#33414f'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.stroke();
    }
  }
  // Vessa ahead, runner arrow
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.arc(sx(rival.x), sy(rival.y), 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
  const px = sx(sled.x), py = sy(sled.y);
  ctx.fillStyle = '#1d2f42';
  ctx.beginPath();
  ctx.moveTo(px, py - 9); ctx.lineTo(px - 6, py + 7); ctx.lineTo(px, py + 3);
  ctx.lineTo(px + 6, py + 7); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f4ecd8'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.restore();
  // rim + north tick
  ctx.save();
  ctx.strokeStyle = 'rgba(38,44,54,0.9)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(244,236,216,0.85)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(cx, cy, r - 4, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#f4ecd8'; ctx.font = '900 15px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(20,16,8,0.9)'; ctx.shadowBlur = 4;
  ctx.fillText('N', cx, cy - r - 11);
  ctx.restore();
}
