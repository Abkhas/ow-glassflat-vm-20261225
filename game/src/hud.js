// SPDX-License-Identifier: MIT
// hud.js — slim top bar, task ribbon, priced decision ribbon. Giant
// numbers readable at 384px; text budget is title, decision, task and
// counts — no stat cards, no ledger, no map panel on the cover.
import { blob, stroke, PAL } from './brushSprites.js';
import { seeded } from './projection.js';
import { COUNTS, WORLD_KM2, VILLAGES } from './data.js';

function ribbon(ctx, x, y, w, h, fill) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(10, h / 3));
  ctx.fill();
  ctx.restore();
}

export function fmtClock(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function drawHud(ctx, state, w) {
  const { beacons, sled, storm, forkNear } = state;
  const lit = beacons.filter((b) => b.lit).length;
  // slim top bar
  ribbon(ctx, 0, 0, w, 58, 'rgba(38,44,54,0.92)');
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f4ecd8';
  ctx.font = '900 25px Georgia, serif';
  ctx.fillText('GLASSFLAT RUNNER', 18, 30);
  // giant counts: beacons, storm clock, hull
  ctx.font = '900 40px Georgia, serif';
  ctx.fillStyle = PAL.amber;
  ctx.fillText(`${lit}/9`, 356, 31);
  ctx.font = '700 15px Georgia, serif'; ctx.fillStyle = '#d9c9a4';
  ctx.fillText('BEACONS LIT', 428, 31);
  ctx.font = '900 40px Georgia, serif'; ctx.fillStyle = '#f0b26a';
  ctx.fillText(fmtClock(storm.clock), 586, 31);
  ctx.font = '700 15px Georgia, serif'; ctx.fillStyle = '#d9c9a4';
  ctx.fillText('STORM WALL', 706, 31);
  // cracked-sled hull icon + %
  blob(ctx, 848, 34, 24, 10, ['#8a653c', '#75522f'], 17, 14, 0);
  ctx.save(); ctx.strokeStyle = '#2c1e10'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(838, 28); ctx.lineTo(846, 36); ctx.lineTo(842, 42); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(856, 27); ctx.lineTo(862, 35); ctx.stroke(); ctx.restore();
  ctx.font = '900 34px Georgia, serif';
  ctx.fillStyle = sled.hull < 30 ? '#ff8a6a' : '#f4ecd8';
  ctx.fillText(`${Math.round(sled.hull)}%`, 882, 31);
  ctx.font = '700 13px Georgia, serif'; ctx.fillStyle = '#d9c9a4';
  ctx.fillText('HULL', 962, 31);
  // task ribbon: task + named loss, one line
  const next = beacons.find((b) => !b.lit && !b.darkened);
  const task = sled.stranded
    ? 'STRANDED — walk to a beacon, hull patches wait at ruins'
    : next
      ? `${next.name.split('·')[0].trim().toUpperCase()} DARK · storm wall ${fmtClock(storm.clock)} · lose the north road`
      : 'ALL BEACONS LIT — outrun the wall to the north road';
  ribbon(ctx, 14, 66, 596, 40, 'rgba(58,44,26,0.90)');
  ctx.fillStyle = '#ffe9bd'; ctx.font = '800 20.5px Georgia, serif';
  ctx.fillText(task, 28, 87);
  // scale counts GIANT: the measured world, legible at 384 and 192
  ribbon(ctx, 14, 110, 612, 46, 'rgba(38,44,54,0.88)');
  const counts = [
    [String(COUNTS.landmarks), 'LANDMARKS'], [String(COUNTS.tasks), 'TASKS'],
    [String(COUNTS.routes), 'ROUTES'], [`${WORLD_KM2} km²`, 'FLAT'],
  ];
  let cx = 30;
  for (const [num, label] of counts) {
    ctx.font = '900 28px Georgia, serif'; ctx.fillStyle = '#ffd98a';
    ctx.fillText(num, cx, 134);
    const nw = ctx.measureText(num).width;
    ctx.font = '800 13.5px Georgia, serif'; ctx.fillStyle = '#e6dcc2';
    ctx.fillText(label, cx + nw + 7, 134);
    cx += nw + ctx.measureText(label).width + 24;
  }
  // priced decision ribbon at the fork
  if (forkNear) {
    const bx = 438, by = 546, bw = 572, bh = 80;
    ribbon(ctx, bx, by, bw, bh, 'rgba(38,44,54,0.93)');
    ctx.save(); ctx.strokeStyle = PAL.amber; ctx.lineWidth = 3;
    ctx.strokeRect(bx + 3, by + 3, bw - 6, bh - 6); ctx.restore();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd98a'; ctx.font = '900 22px Georgia, serif';
    ctx.fillText('GLASS PAN 4:10 · hull −18%', bx + bw * 0.255, by + 27);
    ctx.fillStyle = '#f4ecd8'; ctx.font = '900 22px Georgia, serif';
    ctx.fillText('vs', bx + bw * 0.535, by + 27);
    ctx.fillStyle = '#bcd2e4'; ctx.font = '900 23.5px Georgia, serif';
    ctx.fillText('RIDGE ROAD 7:45', bx + bw * 0.76, by + 27);
    ctx.font = '700 18px Georgia, serif'; ctx.fillStyle = '#e6dcc2';
    ctx.fillText('fast across the cracks', bx + bw * 0.255, by + 56);
    ctx.fillText('storm gains · hull safe', bx + bw * 0.76, by + 56);
    ctx.textAlign = 'left';
  }
  // minimap inset: beacons, storm edge, rival, player — same geometry
  {
    const mx = w - 140, my = 142, mw = 124, mh = 124;
    ctx.save();
    ctx.beginPath(); ctx.arc(mx + mw / 2, my + mh / 2, mw / 2, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = 'rgba(230,215,174,0.94)'; ctx.fillRect(mx, my, mw, mh);
    const sx = (x) => mx + (x / 2400) * mw;
    const sy = (y) => my + mh - (y / 3200) * mh;
    ctx.fillStyle = 'rgba(150,104,42,0.75)';
    ctx.fillRect(mx, my, Math.max(0, sx(storm.x + 190) - mx), mh);
    ctx.strokeStyle = 'rgba(110,80,46,0.9)'; ctx.lineWidth = 4;
    ctx.beginPath();
    for (let y = 0; y <= 3200; y += 200) {
      const cx = 1750 + Math.sin(y * 0.0016) * 260;
      if (y === 0) ctx.moveTo(sx(cx), sy(y)); else ctx.lineTo(sx(cx), sy(y));
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(122,92,58,0.85)';
    for (const v of VILLAGES) {
      ctx.beginPath(); ctx.arc(sx(v.x), sy(v.y), 1.6, 0, Math.PI * 2); ctx.fill();
    }
    for (const b of beacons) {
      ctx.fillStyle = b.lit ? (b.byRival ? '#c94f3d' : '#e89a34') : '#46586a';
      ctx.beginPath(); ctx.arc(sx(b.x), sy(b.y), 4.6, 0, Math.PI * 2); ctx.fill();
    }
    if (state.rival) {
      ctx.fillStyle = '#c94f3d';
      ctx.beginPath(); ctx.arc(sx(state.rival.x), sy(state.rival.y), 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#24384a';
    ctx.beginPath(); ctx.arc(sx(sled.x), sy(sled.y), 5.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f4ecd8'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(58,44,26,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(mx + mw / 2, my + mh / 2, mw / 2, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#3d2c16'; ctx.font = '900 13px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(`N · ${COUNTS.landmarks} landmarks`, mx + mw / 2, my + mh + 17);
    ctx.textAlign = 'left'; ctx.restore();
  }
  // controls whisper, bottom-left, small
  ctx.fillStyle = 'rgba(46,38,26,0.85)'; ctx.font = '700 14.5px Georgia, serif';
  ctx.fillText('WASD sail · Shift trim · E crank beacon · M chart · P pause', 16, 624);
}
