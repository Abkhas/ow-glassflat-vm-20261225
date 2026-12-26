// SPDX-License-Identifier: MIT
// etchedChart.js — the map: an etched-glass chart whose basin, beacon
// and ridge geometry matches the world at a glance. Ink appears only
// where sailed; the storm edge is drawn where last seen.
import { WORLD, BASINS, RUINS, VILLAGES, SHRINES, POOLS, ROUTES, LANDMARKS, COUNTS, DISTRICTS, ROUTES_PER_DISTRICT, tideCenterY, TIDE_HALF, CAUSEWAY_X, TOLLHOUSES } from './data.js';
import { stroke, blob, PAL } from './brushSprites.js';
import { seeded } from './projection.js';

export function drawChart(ctx, state, w, h) {
  const { beacons, sled, storm, rival, trail } = state;
  // dark slate backing, chart plate centred
  ctx.fillStyle = 'rgba(28,34,42,0.88)';
  ctx.fillRect(0, 0, w, h);
  const px = 92, py = 52, pw = 840, ph = 520;
  const sx = (x) => px + (x / WORLD.w) * pw;
  const sy = (y) => py + ph - (y / WORLD.d) * ph;
  // glass plate with brushed tint
  ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
  blob(ctx, px + pw / 2, py + ph / 2, pw * 0.56, ph * 0.54, ['#e6d7ae', '#dcc491', '#eeddb4'], 61, 70, 0);
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
  // basins
  for (const b of BASINS) {
    ctx.save();
    ctx.strokeStyle = 'rgba(110,88,52,0.65)'; ctx.lineWidth = 2.4;
    ctx.setLineDash([9, 7]);
    ctx.beginPath();
    ctx.ellipse(sx(b.x), sy(b.y), (b.rx / WORLD.w) * pw, (b.ry / WORLD.d) * ph, 0, 0, Math.PI * 2);
    ctx.stroke(); ctx.restore();
    ctx.fillStyle = '#5d4a2c';
    ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(b.name.toUpperCase(), sx(b.x), sy(b.y) + (b.ry / WORLD.d) * ph - 8);
  }
  // beacon districts: raised plateaus inked green with their height,
  // sunken basins grey-hatched at −12 m — the chart shows the height
  // every relight has permanently added to the flat
  for (const d of DISTRICTS) {
    const b = beacons[d.n - 1];
    const raised = b && b.lit;
    const cx = sx(d.x), cy = sy(d.y);
    const rx = (d.rx / WORLD.w) * pw, ry = (d.ry / WORLD.d) * ph;
    ctx.save();
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = raised ? 'rgba(125,154,74,0.55)'
      : (b && b.uplift > 0.04 ? 'rgba(168,163,84,0.50)' : 'rgba(110,102,88,0.45)');
    ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    if (!raised) {
      ctx.strokeStyle = 'rgba(80,72,58,0.55)'; ctx.lineWidth = 1.6;
      for (let i = -6; i <= 6; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 18 - ry, cy + ry);
        ctx.lineTo(cx + i * 18 + ry, cy - ry);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = raised ? 'rgba(70,96,40,0.95)' : 'rgba(90,80,64,0.9)';
    ctx.lineWidth = raised ? 3 : 2;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = raised ? '#3f5a24' : '#5a5040';
    ctx.font = '900 14.5px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(raised ? `+${d.heightM} m` : '−12 m', cx, cy + ry - 7);
  }
  // Glintwater tide band across the flat + plank causeway + tollhouses
  ctx.save();
  ctx.beginPath();
  for (let x = 0; x <= WORLD.w; x += 60) {
    const y = sy(tideCenterY(x) + TIDE_HALF);
    if (x === 0) ctx.moveTo(sx(x), y); else ctx.lineTo(sx(x), y);
  }
  for (let x = WORLD.w; x >= 0; x -= 60) ctx.lineTo(sx(x), sy(tideCenterY(x) - TIDE_HALF));
  ctx.closePath();
  ctx.fillStyle = 'rgba(63,138,150,0.82)'; ctx.fill();
  ctx.strokeStyle = 'rgba(24,84,98,0.9)'; ctx.lineWidth = 2; ctx.stroke();
  // causeway deck crossing the band
  ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx(CAUSEWAY_X), sy(tideCenterY(CAUSEWAY_X) - TIDE_HALF - 90));
  ctx.lineTo(sx(CAUSEWAY_X), sy(tideCenterY(CAUSEWAY_X) + TIDE_HALF + 90));
  ctx.stroke();
  ctx.fillStyle = '#2e5e6e'; ctx.font = '800 14px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('GLINTWATER TIDE', sx(120), sy(tideCenterY(120)) + 5);
  for (const th of TOLLHOUSES) {
    blob(ctx, sx(th.x), sy(th.y), 6, 6, ['#2e7386'], th.x, 8, 0);
  }
  ctx.restore();
  // ridge road matching world geometry
  ctx.save(); ctx.strokeStyle = 'rgba(110,80,46,0.9)'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let y = 0; y <= WORLD.d; y += 80) {
    const cx = 1750 + Math.sin(y * 0.0016) * 260;
    if (y === 0) ctx.moveTo(sx(cx), sy(y)); else ctx.lineTo(sx(cx), sy(y));
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(70,50,28,0.8)'; ctx.lineWidth = 2;
  ctx.stroke(); ctx.restore();
  // storm edge where last seen: ochre wash west of the line
  const stormPx = sx(storm.x + 190);
  const g = ctx.createLinearGradient(px, 0, stormPx, 0);
  g.addColorStop(0, 'rgba(150,104,42,0.92)');
  g.addColorStop(1, 'rgba(196,152,84,0.25)');
  ctx.fillStyle = g;
  ctx.fillRect(px, py, Math.max(0, stormPx - px), ph);
  const rnd = seeded(88);
  for (let i = 0; i < 60; i++) {
    stroke(ctx, px + rnd() * Math.max(10, stormPx - px), py + rnd() * ph,
      30 + rnd() * 60, (rnd() - 0.5) * 0.4, 6 + rnd() * 9, 'rgba(125,85,31,0.55)', rnd, 0.7);
  }
  // inked trail where sailed: bold route, white casing under dark ink
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [col, wid] of [['rgba(244,236,216,0.9)', 11], ['#7a3b2e', 6.5]]) {
    ctx.strokeStyle = col; ctx.lineWidth = wid;
    ctx.beginPath();
    trail.forEach((p, i) => { if (i === 0) ctx.moveTo(sx(p.x), sy(p.y)); else ctx.lineTo(sx(p.x), sy(p.y)); });
    ctx.stroke();
  }
  // dashed amber leg from the runner to the next dark beacon
  const nextDark = beacons.find((b) => !b.lit && !b.darkened);
  if (nextDark) {
    ctx.strokeStyle = '#b97a1e'; ctx.lineWidth = 5; ctx.setLineDash([13, 9]);
    ctx.beginPath();
    ctx.moveTo(sx(sled.x), sy(sled.y)); ctx.lineTo(sx(nextDark.x), sy(nextDark.y));
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#b97a1e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(sx(nextDark.x), sy(nextDark.y), 24, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  // priced-route graph, faint ink under everything
  ctx.save(); ctx.strokeStyle = 'rgba(110,88,52,0.20)'; ctx.lineWidth = 1;
  for (const [i, j] of ROUTES) {
    ctx.beginPath();
    ctx.moveTo(sx(LANDMARKS[i].x), sy(LANDMARKS[i].y));
    ctx.lineTo(sx(LANDMARKS[j].x), sy(LANDMARKS[j].y));
    ctx.stroke();
  }
  ctx.restore();
  // villages, shrines, pools: the inhabited flat
  ctx.fillStyle = 'rgba(122,92,58,0.9)';
  for (const v of VILLAGES) { ctx.beginPath(); ctx.arc(sx(v.x), sy(v.y), 3.4, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(70,86,106,0.8)';
  for (const sh of SHRINES) { ctx.beginPath(); ctx.arc(sx(sh.x), sy(sh.y), 2.1, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(126,168,188,0.85)';
  for (const pool of POOLS) {
    ctx.beginPath(); ctx.ellipse(sx(pool.x), sy(pool.y), 7, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  }
  // ruins found
  ctx.font = '15px Georgia, serif';
  for (const r of RUINS) {
    if (!r.found) continue;
    ctx.fillStyle = '#6b5636'; ctx.textAlign = 'left';
    ctx.fillText('✦ ' + r.name, sx(r.x) + 8, sy(r.y));
    blob(ctx, sx(r.x), sy(r.y), 5, 5, ['#8a6c3c'], r.x, 6, 0);
  }
  // beacons: lit amber, dark hollow, storm-taken crossed
  for (const b of beacons) {
    const bx = sx(b.x), by = sy(b.y);
    if (b.lit) {
      blob(ctx, bx, by, 13, 13, [b.byRival ? '#ff7a5c' : PAL.amber, '#e89a34'], b.n * 31, 12, 0);
      ctx.fillStyle = '#4a3418'; ctx.font = '900 15px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(String(b.n), bx, by + 5);
    } else {
      ctx.save(); ctx.strokeStyle = b.darkened ? '#7d551f' : '#46586a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(bx, by, 12, 0, Math.PI * 2); ctx.stroke();
      if (b.darkened) {
        ctx.beginPath(); ctx.moveTo(bx - 9, by - 9); ctx.lineTo(bx + 9, by + 9);
        ctx.moveTo(bx + 9, by - 9); ctx.lineTo(bx - 9, by + 9); ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#33414f'; ctx.font = '900 15px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(String(b.n), bx, by + 5);
    }
    ctx.fillStyle = '#4c3d24'; ctx.font = '700 13.5px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(b.name.split('· ')[1] || '', bx + 17, by + 4);
  }
  // rival + player marks
  blob(ctx, sx(rival.x), sy(rival.y), 13, 13, ['#c94f3d'], 7, 8, 0);
  ctx.font = '900 18px Georgia, serif'; ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(244,236,216,0.95)'; ctx.shadowBlur = 6;
  ctx.fillStyle = '#8a3b2e';
  ctx.fillText('VESSA', sx(rival.x) + 17, sy(rival.y) + 6);
  blob(ctx, sx(sled.x), sy(sled.y), 14, 14, ['#2e4a5e', '#f4ecd8'], 9, 10, 0);
  ctx.fillStyle = '#24384a'; ctx.fillText('YOU', sx(sled.x) + 19, sy(sled.y) + 6);
  ctx.shadowBlur = 0;
  ctx.restore();
  // plate frame + title
  ctx.save(); ctx.strokeStyle = '#8a6c3c'; ctx.lineWidth = 5;
  ctx.strokeRect(px, py, pw, ph); ctx.restore();
  ctx.fillStyle = '#f4ecd8'; ctx.font = '900 30px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('ETCHED CHART', px, 34);
  ctx.font = '700 16px Georgia, serif'; ctx.fillStyle = '#d9c9a4';
  ctx.fillText(`${COUNTS.landmarks} landmarks · ${COUNTS.tasks} tasks · ${COUNTS.routes} priced routes`, px + 252, 34);
  // v21: no legend column — the chart reads itself; one caption line
  ctx.fillStyle = '#d9c9a4'; ctx.font = '800 19px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('7 raised green · 2 sunken −12 m · bold route sailed · dashed to next dark · M — back', px, py + ph + 34);
}
