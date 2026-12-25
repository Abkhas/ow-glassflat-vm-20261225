// SPDX-License-Identifier: MIT
// hud.js — v14 kiencx-targeted HUD: one 42px top strip, ONE clear
// task banner (the single stated job, its deadline, its permanent
// consequence and the scale counts in one place), one big priced
// decision ribbon. No scattered counts row, no separate rival pill,
// no task pill: three text blocks on the cover, the world carries
// the rest. No minimap panel (the etched chart proves the map).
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
  ctx.font = '700 13px Georgia, serif'; ctx.fillStyle = '#d9c9a4';
  ctx.fillText('BEACONS LIT · HOLD 7', 404, 23);
  ctx.font = '900 36px Georgia, serif'; ctx.fillStyle = '#f0b26a';
  ctx.fillText(fmtClock(storm.clock), 586, 23);
  ctx.font = '700 13px Georgia, serif'; ctx.fillStyle = '#d9c9a4';
  ctx.fillText('STORM WALL', 700, 23);
  blob(ctx, 822, 26, 22, 9, ['#8a653c', '#75522f'], 17, 14, 0);
  ctx.save(); ctx.strokeStyle = '#2c1e10'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(813, 20); ctx.lineTo(820, 28); ctx.lineTo(817, 34); ctx.stroke();
  ctx.restore();
  ctx.font = '900 32px Georgia, serif';
  ctx.fillStyle = sled.hull < 30 ? '#ff8a6a' : '#f4ecd8';
  ctx.fillText(`${Math.round(sled.hull)}%`, 852, 23);
  ctx.font = '700 13px Georgia, serif'; ctx.fillStyle = '#d9c9a4';
  ctx.fillText('HULL', 930, 23);
  // ONE clear task banner (v14): the single stated job first, then
  // deadline + rival clock, then the permanent consequence. Scale
  // counts live here once, not as a scattered row over the sky.
  const cranking = beacons.find((b) => b.crank > 0 && !b.lit);
  const next = beacons.find((b) => !b.lit && !b.darkened);
  const job = sled.stranded
    ? 'Walk to a beacon — hull patches wait at ruins'
    : cranking
      ? `Raise ${cranking.name.split('·')[1]?.trim() || 'the district'} — hold 7 of 9`
      : next
        ? `Raise ${next.name.split('·')[1]?.trim() || 'the next district'} — hold 7 of 9`
        : 'Outrun the wall to the north road';
  const stake = forkNear
    ? 'Vessa 120 m ahead · reaches Lastlight in 2:07'
    : `Storm wall ${fmtClock(storm.clock)} · sunken ford −18% hull`;
  const permanent = cranking
    ? `Raised land stays raised · ${ROUTES_PER_DISTRICT[cranking.n - 1]} routes reprice`
    : 'Raised land stays raised · routes reprice';
  ribbon(ctx, 14, 52, 548, 86, 'rgba(24,44,54,0.92)');
  ctx.save(); ctx.strokeStyle = PAL.amber; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(17, 55, 542, 80, 8); ctx.stroke(); ctx.restore();
  ctx.fillStyle = '#ffe9bd'; ctx.font = '900 27px Georgia, serif';
  ctx.fillText(job, 30, 82);
  ctx.fillStyle = '#ffb59a'; ctx.font = '800 19px Georgia, serif';
  ctx.fillText(stake, 30, 108);
  ctx.fillStyle = '#cfe3d8'; ctx.font = '700 17px Georgia, serif';
  ctx.fillText(`${permanent} · ${COUNTS.landmarks} landmarks · ${COUNTS.routes} routes`, 30, 130);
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
      ctx.fillStyle = col; ctx.font = '900 23px Georgia, serif';
      ctx.fillText(head, cxp, by + 24);
      ctx.fillStyle = '#e6dcc2'; ctx.font = '700 16.5px Georgia, serif';
      ctx.fillText(sub, cxp, by + 50);
      if (i < 2) {
        ctx.fillStyle = '#f4ecd8'; ctx.font = '900 20px Georgia, serif';
        ctx.fillText('vs', bx + bw * (0.3375 + i * 0.325), by + 24);
      }
    });
    ctx.textAlign = 'left';
  }
  // controls live in the README and pause overlay, not on the cover
}
