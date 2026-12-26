// SPDX-License-Identifier: MIT
// hud.js — v21 structural HUD (replaces the v13 top-strip/counts/
// bottom-ribbon stack): four blocks only, the world carries the rest.
// Top-left task banner (decision + loss in two lines), top-right
// round minimap, right-middle priced fork panel (three rows, giant
// times, consequence per row), one bottom strip (state left, world
// scale right). No counts over the sky, no waymark pills, no second
// header row — scale evidence lives in the bottom strip, one line.
import { PAL } from './brushSprites.js';
import { COUNTS, WORLD_KM2, DISTRICTS, ROUTES_PER_DISTRICT } from './data.js';
import { drawMinimap } from './minimap.js';

function panel(ctx, x, y, w, h, fill) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.restore();
}

export function fmtClock(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function drawHud(ctx, state, w, h = 640) {
  const { beacons, sled, storm, forkNear } = state;
  const lit = beacons.filter((b) => b.lit).length;
  ctx.textBaseline = 'middle';

  // --- top-left task banner: the job, the loss, the rival clock ---
  const cranking = beacons.find((b) => b.crank > 0 && !b.lit);
  const next = beacons.find((b) => !b.lit && !b.darkened);
  let title, sub;
  if (sled.stranded) {
    title = 'Stranded — walk to a beacon';
    sub = 'Hull patches wait at the buried ruins';
  } else if (cranking) {
    const d = DISTRICTS[cranking.n - 1];
    title = `Raise ${d.name.replace(' District', '')} +${d.heightM} m`;
    sub = `Hold 7 of 9 before the ${fmtClock(storm.clock)} storm · Vessa 120 m ahead`;
  } else if (next) {
    const d = DISTRICTS[next.n - 1];
    title = `Raise ${d.name.replace(' District', '')} +${d.heightM} m`;
    sub = `Hold 7 of 9 before the ${fmtClock(storm.clock)} storm, or the north road falls`;
  } else {
    title = 'All districts raised';
    sub = 'Outrun the wall to the north road';
  }
  ctx.font = '900 34px Georgia, serif';
  const titleW = ctx.measureText(title).width;
  ctx.font = '800 20px Georgia, serif';
  const tw = Math.max(titleW, ctx.measureText(sub).width, 430) + 36;
  panel(ctx, 14, 14, tw, 92, 'rgba(24,32,44,0.88)');
  ctx.save();
  ctx.fillStyle = PAL.amber; ctx.fillRect(14, 14, 6, 92);
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText(title, 36, 46);
  ctx.fillStyle = '#ffd98a';
  ctx.font = '800 20px Georgia, serif';
  ctx.fillText(sub, 36, 82);

  // --- top-right round minimap: map matches world, north up ---
  drawMinimap(ctx, state, w - 92, 96, 74);

  // --- right-middle priced fork panel: three ways over the tide ---
  if (forkNear) {
    // batch3: board ~20% narrower and dropped below the horizon so
    // the skyline stays open; each row's downstream world effect is
    // set in the same large type as its price, cost -> consequence
    const bx = w - 288, by = 330, bw = 274, rh = 72;
    const rows = [
      ['1', 'RAMP', '2:40', '−12 SALT → MARKET OPENS', '#e8b44d'],
      ['2', 'FORD', '4:10', '−18% HULL → ROAD DROWNS', '#4db6c4'],
      ['3', 'RIDGE', '7:45', 'BEACONS LIT · HULL SAFE', '#bcd2e4'],
    ];
    rows.forEach(([num, name, time, cons, col], i) => {
      const y = by + i * (rh + 8);
      panel(ctx, bx, y, bw, rh, 'rgba(24,32,44,0.90)');
      ctx.save();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.roundRect(bx, y, 10, rh, 5); ctx.fill();
      ctx.restore();
      ctx.fillStyle = col;
      ctx.font = '900 30px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(num, bx + 32, y + 26);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 25px Georgia, serif';
      ctx.fillText(name, bx + 56, y + 25);
      ctx.fillStyle = col;
      ctx.font = '900 19px Georgia, serif';
      try { ctx.letterSpacing = '-0.6px'; } catch (e) { /* older canvas */ }
      ctx.fillText(cons, bx + 16, y + 55);
      try { ctx.letterSpacing = '0px'; } catch (e) { /* older canvas */ }
      ctx.textAlign = 'right';
      ctx.fillStyle = col;
      ctx.font = '900 36px Georgia, serif';
      ctx.fillText(time, bx + bw - 14, y + 26);
      ctx.textAlign = 'left';
    });
  } else if (state.sealing && cranking) {
    // beacon-seal moment: HOLD E progress ring, top-centre, one block
    const d = DISTRICTS[cranking.n - 1];
    const pct = Math.round(cranking.crank * 100);
    const bx = w / 2 - 286, by = 116, bw = 572, bh = 92;
    panel(ctx, bx, by, bw, bh, 'rgba(24,32,44,0.92)');
    ctx.save(); ctx.fillStyle = PAL.amber; ctx.fillRect(bx, by, 6, bh); ctx.restore();
    const cx = bx + 58, cy = by + bh / 2;
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(244,236,216,0.30)'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(cx, cy, 31, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = PAL.amber;
    ctx.beginPath();
    ctx.arc(cx, cy, 31, -Math.PI / 2, -Math.PI / 2 + cranking.crank * Math.PI * 2);
    ctx.stroke(); ctx.restore();
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.font = '900 21px Georgia, serif';
    ctx.fillText(`${pct}%`, cx, cy + 1);
    ctx.textAlign = 'left';
    ctx.font = '900 28px Georgia, serif';
    ctx.fillText(`HOLD E — SEAL ${d.name.replace(' District', '').toUpperCase()}`, bx + 108, by + 34);
    ctx.fillStyle = '#ffd98a'; ctx.font = '800 19px Georgia, serif';
    ctx.fillText(`+${Math.round(d.heightM * cranking.uplift)} m of +${d.heightM} m · district rising for good`, bx + 108, by + 66);
  } else if (state.sealing && cranking) {
    // beacon-seal moment: HOLD E progress ring, top-centre, one block
    const d = DISTRICTS[cranking.n - 1];
    const pct = Math.round(cranking.crank * 100);
    const bx = w / 2 - 286, by = 116, bw = 572, bh = 92;
    panel(ctx, bx, by, bw, bh, 'rgba(24,32,44,0.92)');
    ctx.save(); ctx.fillStyle = PAL.amber; ctx.fillRect(bx, by, 6, bh); ctx.restore();
    const cx = bx + 58, cy = by + bh / 2;
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(244,236,216,0.30)'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(cx, cy, 31, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = PAL.amber;
    ctx.beginPath();
    ctx.arc(cx, cy, 31, -Math.PI / 2, -Math.PI / 2 + cranking.crank * Math.PI * 2);
    ctx.stroke(); ctx.restore();
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.font = '900 21px Georgia, serif';
    ctx.fillText(`${pct}%`, cx, cy + 1);
    ctx.textAlign = 'left';
    ctx.font = '900 28px Georgia, serif';
    ctx.fillText(`HOLD E — SEAL ${d.name.replace(' District', '').toUpperCase()}`, bx + 108, by + 34);
    ctx.fillStyle = '#ffd98a'; ctx.font = '800 19px Georgia, serif';
    ctx.fillText(`+${Math.round(d.heightM * cranking.uplift)} m of +${d.heightM} m · district rising for good`, bx + 108, by + 66);
  } else if (cranking) {
    const d = DISTRICTS[cranking.n - 1];
    const label = `CRANKING ${Math.round(cranking.crank * 100)}% · +${Math.round(d.heightM * cranking.uplift)} m · ${ROUTES_PER_DISTRICT[cranking.n - 1]} routes reprice`;
    ctx.font = '900 21px Georgia, serif';
    const pw = ctx.measureText(label).width + 36;
    panel(ctx, w - pw - 14, 252, pw, 48, 'rgba(24,32,44,0.90)');
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(label, w - pw + 4, 277);
  }

  // --- bottom strip: state left, world scale right, one line ---
  panel(ctx, 0, h - 46, w, 46, 'rgba(24,32,44,0.92)');
  ctx.textAlign = 'left';
  let x = 18;
  const stat = (big, small, col = '#ffffff') => {
    ctx.font = '900 29px Georgia, serif'; ctx.fillStyle = col;
    ctx.fillText(big, x, h - 22);
    x += ctx.measureText(big).width + 7;
    ctx.font = '800 16px Georgia, serif'; ctx.fillStyle = '#c9d4dc';
    ctx.fillText(small, x, h - 20);
    x += ctx.measureText(small).width + 36;
  };
  stat(`${lit}/9`, 'BEACONS · HOLD 7', PAL.amber);
  stat(fmtClock(storm.clock), 'STORM WALL', '#f0b26a');
  stat(`${Math.round(sled.hull)}%`, 'HULL', sled.hull < 30 ? '#ff8a6a' : '#ffffff');
  ctx.textAlign = 'right';
  ctx.font = '800 17px Georgia, serif'; ctx.fillStyle = '#e6dcc2';
  ctx.fillText(
    `${COUNTS.landmarks} landmarks · ${COUNTS.tasks} tasks · ${COUNTS.routes} routes · ${WORLD_KM2} km²`,
    w - 18, h - 22);
  ctx.textAlign = 'left';
}
