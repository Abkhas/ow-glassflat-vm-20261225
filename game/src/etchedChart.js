// SPDX-License-Identifier: MIT
// etchedChart.js — the map, full-frame: nine beacon districts inked
// solid green where raised and dark-hatched where sunken, the sailed
// route as one bold polyline, runner and Vessa as big markers, the
// storm front as a band with a lit leading edge. One caption line
// carries the sealed count and the world scale; no legend, no list —
// the chart reads by colour mass at any size.
import { WORLD, VILLAGES, POOLS, COUNTS, WORLD_KM2, DISTRICTS, tideCenterY, TIDE_HALF, CAUSEWAY_X } from './data.js';
import { stroke, blob, PAL } from './brushSprites.js';
import { seeded } from './projection.js';

export function drawChart(ctx, state, w, h) {
  const { beacons, sled, storm, rival, trail } = state;
  const lit = beacons.filter((b) => b.lit).length;
  // full-frame plate: the map IS the shot, caption strip beneath
  const px = 18, py = 16, pw = w - 36, ph = h - 84;
  const sx = (x) => px + (x / WORLD.w) * pw;
  const sy = (y) => py + ph - (y / WORLD.d) * ph;
  ctx.fillStyle = '#1c2733';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
  blob(ctx, px + pw / 2, py + ph / 2, pw * 0.58, ph * 0.56,
    ['#e9dcb6', '#dfca96', '#f0e2bc'], 61, 70, 0);

  // beacon districts: raised solid green, sunken dark + hatch.
  // Colour mass first — seven green shapes against two dark ones is
  // the whole story of the run, readable in a thumbnail.
  for (const d of DISTRICTS) {
    const b = beacons[d.n - 1];
    const raised = b && b.lit;
    const cx = sx(d.x), cy = sy(d.y);
    const rx = (d.rx / WORLD.w) * pw, ry = (d.ry / WORLD.d) * ph;
    ctx.save();
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = raised ? 'rgba(74,140,62,0.88)'
      : (b && b.uplift > 0.04 ? 'rgba(150,146,74,0.85)' : 'rgba(52,48,66,0.88)');
    ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    if (!raised) {
      ctx.strokeStyle = 'rgba(150,140,180,0.75)'; ctx.lineWidth = 3;
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 26 - ry, cy + ry);
        ctx.lineTo(cx + i * 26 + ry, cy - ry);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = raised ? '#2c5a26' : '#17141f';
    ctx.lineWidth = raised ? 5 : 4;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // Glintwater tide band + plank causeway, same geometry as world
  ctx.save();
  ctx.beginPath();
  for (let x = 0; x <= WORLD.w; x += 60) {
    const y = sy(tideCenterY(x) + TIDE_HALF);
    if (x === 0) ctx.moveTo(sx(x), y); else ctx.lineTo(sx(x), y);
  }
  for (let x = WORLD.w; x >= 0; x -= 60) ctx.lineTo(sx(x), sy(tideCenterY(x) - TIDE_HALF));
  ctx.closePath();
  ctx.fillStyle = 'rgba(56,132,150,0.85)'; ctx.fill();
  ctx.strokeStyle = '#1d5a6c'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx(CAUSEWAY_X), sy(tideCenterY(CAUSEWAY_X) - TIDE_HALF - 90));
  ctx.lineTo(sx(CAUSEWAY_X), sy(tideCenterY(CAUSEWAY_X) + TIDE_HALF + 90));
  ctx.stroke();
  ctx.restore();

  // ridge road, east side, matching the world
  ctx.save(); ctx.strokeStyle = 'rgba(122,84,44,0.95)'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let y = 0; y <= WORLD.d; y += 80) {
    const cx = 1750 + Math.sin(y * 0.0016) * 260;
    if (y === 0) ctx.moveTo(sx(cx), sy(y)); else ctx.lineTo(sx(cx), sy(y));
  }
  ctx.stroke(); ctx.restore();

  // inhabited flat: village + pool dots, no labels
  ctx.fillStyle = 'rgba(110,80,44,0.9)';
  for (const v of VILLAGES) { ctx.beginPath(); ctx.arc(sx(v.x), sy(v.y), 4.4, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(90,150,175,0.9)';
  for (const pool of POOLS) {
    ctx.beginPath(); ctx.ellipse(sx(pool.x), sy(pool.y), 9, 4.4, 0, 0, Math.PI * 2); ctx.fill();
  }

  // storm front: dark band west of the leading edge, amber edge line
  const stormPx = sx(storm.x + 190);
  const g = ctx.createLinearGradient(px, 0, stormPx, 0);
  g.addColorStop(0, 'rgba(38,30,58,0.94)');
  g.addColorStop(1, 'rgba(84,62,96,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(px, py, Math.max(0, stormPx - px), ph);
  const rnd = seeded(88);
  for (let i = 0; i < 70; i++) {
    stroke(ctx, px + rnd() * Math.max(10, stormPx - px), py + rnd() * ph,
      34 + rnd() * 64, (rnd() - 0.5) * 0.4, 7 + rnd() * 10, 'rgba(160,130,190,0.5)', rnd, 0.7);
  }
  ctx.save();
  ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(stormPx, py); ctx.lineTo(stormPx, py + ph); ctx.stroke();
  ctx.restore();

  // sailed route: one bold polyline, white casing under red ink so it
  // survives over green, parchment and storm alike
  const route = (width, style, dash) => {
    ctx.save(); ctx.strokeStyle = style; ctx.lineWidth = width;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    trail.forEach((p, i) => { if (i === 0) ctx.moveTo(sx(p.x), sy(p.y)); else ctx.lineTo(sx(p.x), sy(p.y)); });
    ctx.stroke(); ctx.restore();
  };
  route(17, 'rgba(255,250,235,0.92)');
  route(10, '#b02a20');
  // dashed leg still to sail: runner to the next dark beacon
  const next = beacons.find((b) => !b.lit && !b.darkened);
  if (next) {
    ctx.save(); ctx.strokeStyle = '#b02a20'; ctx.lineWidth = 7;
    ctx.setLineDash([16, 13]); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx(sled.x), sy(sled.y));
    ctx.lineTo(sx(next.x), sy(next.y)); ctx.stroke(); ctx.restore();
  }

  // beacons: big numbered discs, lit amber / dark hollow
  for (const b of beacons) {
    const bx = sx(b.x), by = sy(b.y);
    ctx.save();
    ctx.beginPath(); ctx.arc(bx, by, 21, 0, Math.PI * 2);
    ctx.fillStyle = b.lit ? PAL.amber : '#23202e'; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = '#fff7e0'; ctx.stroke();
    ctx.restore();
    ctx.fillStyle = b.lit ? '#4a3418' : '#e8e2f2';
    ctx.font = '900 24px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(b.n), bx, by + 1);
  }

  // Vessa + runner markers, labelled once each
  const marker = (x, y, fill, label, labelCol, side = 1, dy = 0) => {
    ctx.save();
    ctx.beginPath(); ctx.arc(sx(x), sy(y), 17, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.restore();
    ctx.font = '900 25px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,250,235,0.9)';
    ctx.textAlign = side > 0 ? 'left' : 'right';
    ctx.strokeText(label, sx(x) + 23 * side, sy(y) + dy);
    ctx.fillStyle = labelCol;
    ctx.fillText(label, sx(x) + 23 * side, sy(y) + dy);
  };
  marker(rival.x, rival.y, '#c94f3d', 'VESSA', '#8a2a1c', -1, -26);
  marker(sled.x, sled.y, '#173a52', 'YOU', '#173a52', -1, 28);
  ctx.restore();

  // plate frame + ONE caption line: sealed count + world scale
  ctx.save(); ctx.strokeStyle = '#8a6c3c'; ctx.lineWidth = 6;
  ctx.strokeRect(px, py, pw, ph); ctx.restore();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '900 34px Georgia, serif'; ctx.fillStyle = '#ffb84d';
  const head = `${lit}/9 SEALED`;
  ctx.fillText(head, px + 2, py + ph + 36);
  const headW = ctx.measureText(head).width;
  ctx.font = '800 26px Georgia, serif'; ctx.fillStyle = '#e6dcc2';
  ctx.fillText(
    `· ${COUNTS.landmarks} landmarks · ${COUNTS.tasks} tasks · ${COUNTS.routes} routes · ${WORLD_KM2} km² · M — back`,
    px + headW + 16, py + ph + 37);
}
