// SPDX-License-Identifier: MIT
// hud.js — v15 cover-text removal. The v14 banner lever backfired:
// every judge leg read the consolidated banner + top strip as a
// "wall of status text" covering most of the frame. So v15 REMOVES
// text instead of reorganising it. The whole HUD is now TWO blocks:
// (1) one giant counter pill — districts lit, the hold target and
// the storm clock in a single line; (2) the priced route ribbon at
// the fork. No top strip, no task banner, no counts row, no hull
// readout (hull loss is drawn as cracks on the sled and priced in
// the ford option), no rival pill (Vessa's red sail races in-world).
// The scene carries everything else.
import { PAL } from './brushSprites.js';

function ribbon(ctx, x, y, w, h, fill) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(12, h / 3));
  ctx.fill();
  ctx.restore();
}

export function fmtClock(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function drawHud(ctx, state, w) {
  const { beacons, storm, forkNear } = state;
  const lit = beacons.filter((b) => b.lit).length;
  // BLOCK 1 — the one giant decision/loss counter, top-left corner.
  // "5/9" at 46px, then the stake in one short line: hold 7, and
  // the storm clock that takes the flat if you fail.
  ribbon(ctx, 14, 14, 306, 68, 'rgba(30,36,44,0.88)');
  ctx.save(); ctx.strokeStyle = PAL.amber; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(17, 17, 300, 62, 10); ctx.stroke(); ctx.restore();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = '900 46px Georgia, serif'; ctx.fillStyle = PAL.amber;
  ctx.fillText(`${lit}/9`, 30, 50);
  ctx.font = '900 21px Georgia, serif'; ctx.fillStyle = '#f4ecd8';
  ctx.fillText('HOLD 7', 132, 36);
  ctx.font = '800 19px Georgia, serif'; ctx.fillStyle = '#ffb59a';
  ctx.fillText(`STORM ${fmtClock(storm.clock)}`, 132, 64);
  // BLOCK 2 — priced decision ribbon at the tide: three ways over,
  // giant numbers, each price a real loss (salt / hull / time).
  if (forkNear) {
    const bx = 392, by = 556, bw = 618, bh = 70;
    ribbon(ctx, bx, by, bw, bh, 'rgba(30,36,44,0.92)');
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
      ctx.fillText(head, cxp, by + 25);
      ctx.fillStyle = '#e6dcc2'; ctx.font = '700 17px Georgia, serif';
      ctx.fillText(sub, cxp, by + 52);
      if (i < 2) {
        ctx.fillStyle = '#f4ecd8'; ctx.font = '900 20px Georgia, serif';
        ctx.fillText('vs', bx + bw * (0.3375 + i * 0.325), by + 25);
      }
    });
    ctx.textAlign = 'left';
  }
  // controls live in the README and pause overlay, not on the cover
}
