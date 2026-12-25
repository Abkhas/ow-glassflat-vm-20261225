// SPDX-License-Identifier: MIT
// hud.js — v20 legibility micro-polish on v13 (type scale/contrast only, same blocks/text): v9 declutter HUD: one 42px top strip, one counts line,
// one big priced decision ribbon. Five text blocks on the cover at
// most; the world (rising district, sunken flanks, storm) carries
// the rest. No task pill beside the ribbon, no controls line.
// No minimap panel (the etched chart proves the map), no stat cards.
import { blob, PAL } from './brushSprites.js';
import { COUNTS, WORLD_KM2, DISTRICTS, ROUTES_PER_DISTRICT } from './data.js';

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
  // slim top strip: title + giant counter / clock / hull, nothing else
  ribbon(ctx, 0, 0, w, 42, 'rgba(38,44,54,0.90)');
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f4ecd8';
  ctx.font = '900 21px Georgia, serif';
  ctx.fillText('GLASSFLAT RUNNER', 16, 23);
  ctx.font = '900 36px Georgia, serif'; ctx.fillStyle = PAL.amber;
  ctx.fillText(`${lit}/9`, 330, 23);
  ctx.font = '800 15px Georgia, serif'; ctx.fillStyle = '#e8d9b4';
  ctx.fillText('BEACONS LIT · HOLD 7', 404, 23);
  ctx.font = '900 36px Georgia, serif'; ctx.fillStyle = '#f0b26a';
  ctx.fillText(fmtClock(storm.clock), 586, 23);
  ctx.font = '800 15px Georgia, serif'; ctx.fillStyle = '#e8d9b4';
  ctx.fillText('STORM WALL', 698, 23);
  blob(ctx, 822, 26, 22, 9, ['#8a653c', '#75522f'], 17, 14, 0);
  ctx.save(); ctx.strokeStyle = '#2c1e10'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(813, 20); ctx.lineTo(820, 28); ctx.lineTo(817, 34); ctx.stroke();
  ctx.restore();
  ctx.font = '900 32px Georgia, serif';
  ctx.fillStyle = sled.hull < 30 ? '#ff8a6a' : '#f4ecd8';
  ctx.fillText(`${Math.round(sled.hull)}%`, 852, 23);
  ctx.font = '800 15px Georgia, serif'; ctx.fillStyle = '#e8d9b4';
  ctx.fillText('HULL', 930, 23);
  // scale counts: bare giant text over the sky, cream halo, no box
  ctx.save();
  const dark = state.phase === 'dusk' || state.phase === 'storm';
  ctx.shadowColor = dark ? 'rgba(20,16,40,0.95)' : 'rgba(244,236,216,0.95)'; ctx.shadowBlur = 9;
  const counts = [
    [String(COUNTS.landmarks), 'LANDMARKS'], [String(COUNTS.tasks), 'TASKS'],
    [String(COUNTS.routes), 'ROUTES'], [`${WORLD_KM2} km²`, 'FLAT'],
  ];
  let cx = 18;
  for (const [num, label] of counts) {
    ctx.font = '900 28px Georgia, serif'; ctx.fillStyle = dark ? '#ffd98a' : '#5a3d16';
    ctx.fillText(num, cx, 66);
    const nw = ctx.measureText(num).width;
    ctx.font = '900 15px Georgia, serif'; ctx.fillStyle = dark ? '#f4ecd8' : '#6e5326';
    ctx.fillText(label, cx + nw + 6, 66);
    cx += nw + ctx.measureText(label).width + 13;
  }
  ctx.restore();
  // task pill: one line, named loss + end-state stake
  const cranking = beacons.find((b) => b.crank > 0 && !b.lit);
  const next = beacons.find((b) => !b.lit && !b.darkened);
  const task = sled.stranded
    ? 'STRANDED — walk to a beacon, hull patches wait at ruins'
    : cranking
      ? `CRANKING ${cranking.name.split('·')[0].trim().toUpperCase()} ${Math.round(cranking.crank * 100)}% — +${Math.round(DISTRICTS[cranking.n - 1].heightM * cranking.uplift)} m, ${ROUTES_PER_DISTRICT[cranking.n - 1]} routes reprice`
      : next
        ? `${next.name.split('·')[0].trim().toUpperCase()} DARK · −12 m sunken · raise +${DISTRICTS[next.n - 1].heightM} m or storm ${fmtClock(storm.clock)} takes the north road`
        : 'ALL DISTRICTS RAISED — outrun the wall to the north road';
  if (!forkNear) { // beside the ribbon the pill is pure clutter
    ctx.font = '800 17.5px Georgia, serif';
    const tw = Math.min(980, ctx.measureText(task).width + 28);
    ribbon(ctx, 14, 84, tw, 30, 'rgba(58,44,26,0.82)');
    ctx.fillStyle = '#ffe9bd';
    ctx.fillText(task, 28, 100);
  }
  // rival clock: Vessa is ahead on this same causeway — catch her
  // before she takes Lastlight and the north road closes (v13)
  if (forkNear) {
    const label = 'VESSA 120 m AHEAD · reaches Lastlight in 2:07';
    ctx.font = '900 19px Georgia, serif';
    const tw = ctx.measureText(label).width + 52;
    ribbon(ctx, w - tw - 14, 52, tw, 32, 'rgba(122,42,30,0.88)');
    ctx.fillStyle = '#ffe3d6';
    ctx.fillText(label, w - tw + 24, 69);
    ctx.fillStyle = '#ffb59a';
    ctx.beginPath(); ctx.arc(w - tw + 10, 68, 6, 0, Math.PI * 2); ctx.fill();
  }
  // priced decision ribbon at the tide: three ways over, giant numbers
  if (forkNear) {
    const bx = 404, by = 562, bw = 606, bh = 66;
    ribbon(ctx, bx, by, bw, bh, 'rgba(38,44,54,0.93)');
    ctx.save(); ctx.strokeStyle = PAL.amber; ctx.lineWidth = 3;
    ctx.strokeRect(bx + 3, by + 3, bw - 6, bh - 6); ctx.restore();
    const cols = [
      ['RAMP 2:40', 'climb · −12 salt · +42 m', '#9fd8dc'],
      ['FORD 4:10', 'sunken · −18% hull · −12 m', '#ffd98a'],
      ['RIDGE 7:45', 'storm gains · safe', '#bcd2e4'],
    ];
    ctx.textAlign = 'center';
    cols.forEach(([head, sub, col], i) => {
      const cxp = bx + bw * (0.175 + i * 0.325);
      ctx.fillStyle = col; ctx.font = '900 25px Georgia, serif';
      ctx.fillText(head, cxp, by + 24);
      ctx.fillStyle = '#f4ecd8'; ctx.font = '800 17.5px Georgia, serif';
      ctx.fillText(sub, cxp, by + 50);
      if (i < 2) {
        ctx.save(); ctx.strokeStyle = 'rgba(244,220,170,0.45)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(bx + bw * (0.3375 + i * 0.325), by + 8);
        ctx.lineTo(bx + bw * (0.3375 + i * 0.325), by + bh - 8); ctx.stroke(); ctx.restore();
        ctx.fillStyle = '#f4ecd8'; ctx.font = '900 20px Georgia, serif';
        ctx.fillText('vs', bx + bw * (0.3375 + i * 0.325), by + 24);
      }
    });
    ctx.textAlign = 'left';
  }
  // controls live in the README and pause overlay, not on the cover
}
