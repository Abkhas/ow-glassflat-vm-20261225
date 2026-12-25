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
  ribbon(ctx, 0, 0, w, 52, 'rgba(38,44,54,0.92)');
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f4ecd8';
  ctx.font = '900 24px Georgia, serif';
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
      ? `${next.name.split('·')[0].trim().toUpperCase()} DARK · cross the tide · storm ${fmtClock(storm.clock)} takes the north road`
      : 'ALL BEACONS LIT — outrun the wall to the north road';
  ribbon(ctx, 14, 58, 596, 34, 'rgba(58,44,26,0.88)');
  ctx.fillStyle = '#ffe9bd'; ctx.font = '800 19.5px Georgia, serif';
  ctx.fillText(task, 28, 76);
  // scale counts GIANT: the measured world, legible at 384 and 192
  ribbon(ctx, 14, 96, 612, 40, 'rgba(38,44,54,0.86)');
  const counts = [
    [String(COUNTS.landmarks), 'LANDMARKS'], [String(COUNTS.tasks), 'TASKS'],
    [String(COUNTS.routes), 'ROUTES'], [`${WORLD_KM2} km²`, 'FLAT'],
  ];
  let cx = 30;
  for (const [num, label] of counts) {
    ctx.font = '900 27px Georgia, serif'; ctx.fillStyle = '#ffd98a';
    ctx.fillText(num, cx, 117);
    const nw = ctx.measureText(num).width;
    ctx.font = '800 13.5px Georgia, serif'; ctx.fillStyle = '#e6dcc2';
    ctx.fillText(label, cx + nw + 7, 117);
    cx += nw + ctx.measureText(label).width + 24;
  }
  // priced decision ribbon at the tide: three ways over, giant numbers
  if (forkNear) {
    const bx = 330, by = 532, bw = 680, bh = 96;
    ribbon(ctx, bx, by, bw, bh, 'rgba(38,44,54,0.94)');
    ctx.save(); ctx.strokeStyle = PAL.amber; ctx.lineWidth = 3;
    ctx.strokeRect(bx + 3, by + 3, bw - 6, bh - 6); ctx.restore();
    const cols = [
      ['CAUSEWAY 2:40', '\u221212 salt \u00b7 dry hull', '#9fd8dc'],
      ['PAN FORD 4:10', '\u221218% hull \u00b7 fast', '#ffd98a'],
      ['RIDGE 7:45', 'storm gains \u00b7 safe', '#bcd2e4'],
    ];
    ctx.textAlign = 'center';
    cols.forEach(([head, sub, col], i) => {
      const cxp = bx + bw * (0.175 + i * 0.325);
      ctx.fillStyle = col; ctx.font = '900 25px Georgia, serif';
      ctx.fillText(head, cxp, by + 34);
      ctx.fillStyle = '#e6dcc2'; ctx.font = '700 20px Georgia, serif';
      ctx.fillText(sub, cxp, by + 68);
      if (i < 2) {
        ctx.fillStyle = '#f4ecd8'; ctx.font = '900 22px Georgia, serif';
        ctx.fillText('vs', bx + bw * (0.3375 + i * 0.325), by + 34);
      }
    });
    ctx.textAlign = 'left';
  }
  // minimap inset: beacons, storm edge, rival, player — same geometry
  {
    const mx = w - 122, my = 104, mw = 106, mh = 106;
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
