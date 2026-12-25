// SPDX-License-Identifier: MIT
// uplift.js — the permanent world change: every beacon anchors a
// district of the flat. Lit, the district stands RAISED as a terraced
// cliff plateau tens of metres over the pan, green-flooded, its ramp
// switchbacks cut into the strata face and every priced route across
// it repriced fast and hull-safe. Dark, the same district lies SUNKEN
// twelve metres down: grey cracked basin, slow going, hull cracking.
// Hauling the lens crank raises the ground itself under the tower —
// cliff face growing, colour flooding out from the beacon, salt rock
// shedding off the rim — and only a finished relight makes the rise
// permanent; abandon the crank and the district sinks back. Vessa's
// districts rise red-rimmed. This is verticality the sled really
// climbs: raised ground is fast, sunken ground drags and cracks.
import { project, hazeAt, mixHex, seeded } from './projection.js';
import { stroke, blob, tent } from './brushSprites.js';
import { DISTRICTS } from './data.js';

// Screen lift of a district top over the pan at a given depth: the
// plateau of a near beacon towers, a far one still steps the horizon.
export function liftPx(beacon, ahead) {
  const d = DISTRICTS[beacon.n - 1];
  const raised = d.heightM * (beacon.uplift || 0);
  const sunken = -12 * (1 - (beacon.uplift || 0));
  return Math.max(-26, Math.min(172, (raised + sunken) * 2600 / Math.max(160, ahead)));
}

export function districtLabel(beacon) {
  const d = DISTRICTS[beacon.n - 1];
  const u = beacon.uplift || 0;
  if (beacon.lit) return `+${d.heightM} m RAISED`;
  if (u > 0.04) return `RISING +${Math.round(d.heightM * u)} m`;
  return '−12 m SUNKEN';
}

// One district: shadow, strata cliff face, terraced top, ramp, label.
function drawDistrict(ctx, cam, w, t, beacon, phase) {
  const d = DISTRICTS[beacon.n - 1];
  const p = project(cam, d.x, d.y, w);
  if (!p || p.ahead < 240 || p.ahead > 2500) return;
  const hz = hazeAt(p.ahead);
  const rx = Math.min(286, d.rx * p.scale);
  if (p.x < -rx * 0.45 || p.x > w + rx * 0.45) return;
  if (rx < 26) return;
  const ry = rx * 0.145;
  const lift = liftPx(beacon, p.ahead);
  const topY = p.y - lift;
  const topRx = rx * 0.60, topRy = ry * 0.78; // mesa: narrow top, wide base
  const u = beacon.uplift || 0;
  const rnd = seeded(beacon.n * 977 + 13);
  // cast shadow on the pan, long to the east, only once it stands up
  if (lift > 6) {
    ctx.save();
    ctx.globalAlpha = 0.30 * (1 - hz) * Math.min(1, lift / 60);
    ctx.fillStyle = '#4a3418';
    ctx.beginPath();
    ctx.ellipse(p.x + rx * 0.34, p.y + ry * 0.42, rx * 1.02, ry * 0.62, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.restore();
  }
  // cliff face: extrude the south arc of the top down to the pan arc
  if (lift > 4) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(p.x, topY, topRx, topRy, 0, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.ellipse(p.x, p.y, rx, ry, 0, 0.92 * Math.PI, 0.08 * Math.PI, true);
    ctx.closePath(); ctx.clip();
    const strata = ['#6e4526', '#8a5a34', '#54341c', '#a8743e', '#5f3d20', '#96683a'];
    const bands = 7;
    for (let i = 0; i < bands; i++) {
      const y0 = topY + (i / bands) * lift;
      ctx.fillStyle = mixHex(strata[i % strata.length], '#b8c4cf', hz * 0.72);
      ctx.fillRect(p.x - rx, y0, rx * 2, lift / bands + 2);
      // broken strata strokes so the face is rock, not a colour block
      for (let j = 0; j < 16; j++) {
        stroke(ctx, p.x - rx + rnd() * rx * 2, y0 + rnd() * (lift / bands),
          26 + rnd() * rx * 0.34, (rnd() - 0.5) * 0.10,
          Math.max(1.4, lift * 0.045),
          mixHex(strata[(i + 2) % strata.length], '#e8d9b0', 0.24 + hz * 0.4),
          rnd, 0.75);
      }
    }
    // vertical crack seams splitting the face into buttresses
    ctx.strokeStyle = `rgba(52,34,16,${0.55 - hz * 0.3})`;
    ctx.lineWidth = Math.max(1.2, rx * 0.006);
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const cx = p.x + i * rx * 0.24;
      ctx.beginPath();
      ctx.moveTo(cx, topY + ry * Math.sqrt(Math.max(0, 1 - Math.pow(i * 0.24, 2))) * 0.92);
      ctx.lineTo(cx + (rnd() - 0.5) * 14, p.y + ry * 0.7);
      ctx.stroke();
    }
    // green seep streaks where the raised top drains over the rim
    if (u > 0.55) {
      for (let i = 0; i < 9; i++) {
        const cx = p.x - rx * 0.8 + rnd() * rx * 1.6;
        stroke(ctx, cx, topY + ry * 0.55, lift * (0.4 + rnd() * 0.5),
          Math.PI / 2 + (rnd() - 0.5) * 0.16, Math.max(1.6, rx * 0.012),
          mixHex('#5d7d3a', '#b8c4cf', hz), rnd, 0.8);
      }
    }
    ctx.restore();
    // terrace ledges stepping across the face, pale rim on each step
    ctx.save(); ctx.lineCap = 'round';
    for (const f of [0.34, 0.62, 0.88]) {
      const ly2 = topY + topRy + lift * f;
      const half = rx * (0.74 + f * 0.24);
      ctx.strokeStyle = `rgba(244,236,216,${0.34 - hz * 0.2})`;
      ctx.lineWidth = Math.max(1.6, rx * 0.010);
      ctx.beginPath();
      ctx.moveTo(p.x - half, ly2 - ry * 0.4);
      ctx.quadraticCurveTo(p.x, ly2 + ry * 0.55, p.x + half, ly2 - ry * 0.4);
      ctx.stroke();
    }
    ctx.restore();
    // ramp switchbacks cut into the face: the climbable way up,
    // pale track zig-zagging from pan to plateau with marker posts
    if (rx > 120) {
      const legs = 3;
      ctx.save();
      ctx.strokeStyle = mixHex('#e8d9b0', '#b8c4cf', hz * 0.6);
      ctx.lineWidth = Math.max(1.8, rx * 0.013); ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= legs; i++) {
        const v = i / legs;
        const x = p.x + (i % 2 ? 0.34 : -0.34) * rx * (1 - v * 0.35);
        const y = p.y + ry * 0.72 - v * (lift + ry * 0.55);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.strokeStyle = `rgba(90,64,34,${0.8 - hz * 0.4})`;
      ctx.lineWidth = Math.max(1.2, rx * 0.007);
      for (let i = 0; i <= legs; i++) {
        const v = i / legs;
        const x = p.x + (i % 2 ? 0.34 : -0.34) * rx * (1 - v * 0.35);
        const y = p.y + ry * 0.72 - v * (lift + ry * 0.55);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - Math.max(7, rx * 0.05)); ctx.stroke();
        blob(ctx, x, y - Math.max(8, rx * 0.055), Math.max(2.4, rx * 0.014),
          Math.max(2.4, rx * 0.014), [beacon.byRival ? '#ff7a5c' : '#ffb84d'], beacon.n * 41 + i, 8, 0);
      }
      ctx.restore();
    }
  }
  // terraced top: green flood spreads from the beacon as it rises;
  // what has not risen stays grey cracked pan inside the same rim
  ctx.save();
  ctx.beginPath(); ctx.ellipse(p.x, topY, topRx, topRy, 0, 0, Math.PI * 2); ctx.clip();
  const base = u > 0.04 ? '#8a7c4c' : '#8d8574'; // pan showing through the green flood
  ctx.fillStyle = u > 0.04 ? mixHex(base, '#b8c4cf', hz * 0.6) : `rgba(120,112,96,${0.62 - hz * 0.25})`;
  ctx.fillRect(p.x - rx, topY - ry, rx * 2, ry * 2);
  if (u > 0.04) {
    const g = ctx.createRadialGradient(p.x, topY, 4, p.x, topY, topRx * (0.25 + u * 0.85));
    g.addColorStop(0, mixHex('#4c7530', '#b8c4cf', hz * 0.5));
    g.addColorStop(0.72, mixHex('#71863e', '#b8c4cf', hz * 0.55));
    g.addColorStop(1, 'rgba(120,128,66,0)');
    ctx.fillStyle = g;
    ctx.fillRect(p.x - rx, topY - ry, rx * 2, ry * 2);
    // irrigation channels fanning over the raised top
    ctx.strokeStyle = `rgba(63,138,150,${0.45 - hz * 0.25})`;
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.lineWidth = Math.max(1.4, rx * 0.012);
      ctx.beginPath();
      ctx.moveTo(p.x, topY);
      ctx.quadraticCurveTo(p.x + i * topRx * 0.30, topY + topRy * 0.42,
        p.x + i * topRx * 0.42, topY + topRy * 0.92);
      ctx.stroke();
    }
    // reed tufts standing on the new ground
    for (let i = 0; i < 24; i++) {
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * u;
      const tx = p.x + Math.cos(a) * topRx * rr, ty = topY + Math.sin(a) * topRy * rr;
      const s = Math.max(2.2, rx * 0.030);
      stroke(ctx, tx, ty, s, -Math.PI / 2 + (rnd() - 0.5) * 0.7,
        Math.max(1.1, s * 0.16), mixHex(i % 3 ? '#5d7d3a' : '#87a04e', '#b8c4cf', hz), rnd, 0.95);
    }
  } else {
    // sunken basin: dark crack web and a salt-stain ring, no green
    ctx.strokeStyle = `rgba(70,62,50,${0.65 - hz * 0.3})`;
    ctx.lineWidth = Math.max(1.1, rx * 0.006);
    for (let i = 0; i < 14; i++) {
      const a = rnd() * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(a) * rx * 0.12, topY + Math.sin(a) * ry * 0.12);
      ctx.lineTo(p.x + Math.cos(a + 0.3) * rx * 0.55, topY + Math.sin(a + 0.3) * ry * 0.55);
      ctx.lineTo(p.x + Math.cos(a) * rx * 0.94, topY + Math.sin(a) * ry * 0.94);
      ctx.stroke();
    }
  }
  ctx.restore();
  // settlement on the raised top: tents and trees break the mesa
  // rim so it reads as inhabited land, not a bare disc
  if (u > 0.04 && rx > 140) {
    for (const [fx, fs] of [[-0.52, 0.11], [-0.30, 0.085], [0.34, 0.10], [0.55, 0.08]]) {
      tent(ctx, p.x + fx * topRx, topY + topRy * 0.55, rx * fs, beacon.n * 97 + fx * 100, hz);
    }
    for (const fx of [-0.68, -0.12, 0.18, 0.70]) {
      const tx = p.x + fx * topRx, ty = topY + topRy * 0.35;
      stroke(ctx, tx, ty, rx * 0.07, -Math.PI / 2, Math.max(1.6, rx * 0.010),
        mixHex('#5d4326', '#b8c4cf', hz), rnd, 0.95);
      blob(ctx, tx, ty - rx * 0.085, rx * 0.045, rx * 0.055,
        [mixHex('#4c7530', '#b8c4cf', hz * 0.6), mixHex('#71863e', '#b8c4cf', hz * 0.6)],
        beacon.n * 57 + fx * 100, 14, 0);
    }
  }
  // rim: bright raised edge, red where Vessa raised it, dull sunken lip
  ctx.save();
  ctx.strokeStyle = beacon.byRival && beacon.lit
    ? 'rgba(255,122,92,0.95)'
    : u > 0.04 ? `rgba(255,230,170,${0.65 - hz * 0.3})` : `rgba(96,86,70,${0.9 - hz * 0.4})`;
  ctx.lineWidth = Math.max(1.3, rx * 0.008);
  ctx.beginPath(); ctx.ellipse(p.x, topY, topRx, topRy, 0, 0.04 * Math.PI, 0.96 * Math.PI); ctx.stroke();
  ctx.restore();
  // salt rock shedding off the rim while the ground is on the move
  if (beacon.crank > 0 && !beacon.lit && rx > 110) {
    for (let i = 0; i < 14; i++) {
      const fx = p.x - rx * 0.85 + rnd() * rx * 1.7;
      const fall = ((t * 0.55 + rnd()) % 1) * Math.max(18, lift);
      stroke(ctx, fx, topY + ry * 0.72 + fall, 7 + rnd() * 15,
        Math.PI / 2 + (rnd() - 0.5) * 0.5, Math.max(1.6, rx * 0.010),
        i % 3 ? 'rgba(232,217,176,0.9)' : 'rgba(146,112,66,0.9)', rnd, 0.9);
    }
  }

}


// Height labels drawn as a top layer over entities: the number that
// prices the climb must never hide behind a tent row or a rival sled.
export function drawDistrictLabels(ctx, cam, w, beacons, phase) {
  if (phase === 'storm') return;
  // v9 declutter: exactly one height pill — the district on the move
  // (or the nearest raised one). Sunken flanks read by their grey
  // basin and the ribbon's −12 m; three pills buried the cover.
  const rising = beacons.find((b) => b.crank > 0 && !b.lit);
  const pool = rising ? [rising] : beacons.filter((b) => b.lit);
  let best = null;
  for (const beacon of pool) {
    const d = DISTRICTS[beacon.n - 1];
    const p = project(cam, d.x, d.y, w);
    if (!p || p.ahead < 240 || p.ahead > 2500) continue;
    const rx = Math.min(286, d.rx * p.scale);
    if (rx <= 120) continue;
    if (!best || rx > best.rx) best = { beacon, d, p, rx };
  }
  if (!best) return;
  const { beacon, d, p, rx } = best;
  const ry = rx * 0.145;
  const lift = liftPx(beacon, p.ahead);
  const topY = p.y - lift;
  const label = `${d.name.split(' ')[0].toUpperCase()} ${districtLabel(beacon)}`;
  ctx.save(); ctx.textAlign = 'center';
  ctx.font = `900 ${Math.max(16, Math.min(23, rx * 0.062))}px Georgia, serif`;
  const lw = ctx.measureText(label).width;
  const ly = lift > 30 ? topY + ry + lift * 0.46 : topY + ry + 26;
  const lx = Math.max(lw / 2 + 16, Math.min(w - lw / 2 - 16, p.x + rx * 0.18));
  ctx.fillStyle = 'rgba(46,32,16,0.85)';
  ctx.beginPath(); ctx.roundRect(lx - lw / 2 - 11, ly - 22, lw + 22, 31, 8); ctx.fill();
  ctx.fillStyle = phase === 'dusk' ? '#ffd98a' : '#fff3d0';
  ctx.fillText(label, lx, ly);
  ctx.restore();
}

export function drawDistricts(ctx, cam, w, t, beacons, phase) {
  const order = [...beacons].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.y - cam.y) - Math.hypot(a.x - cam.x, a.y - cam.y));
  for (const b of order) drawDistrict(ctx, cam, w, t, b, phase);
}

// Foreground cliff the hero is physically on: 'climb' puts the sled
// halfway up a strata face on its ramp, sunken pan far below at the
// frame foot; 'edge' stands it on the plateau lip over the drop.
// This near plane is what makes the cover read as height, not map.
export function drawForeCliff(ctx, w, h, t, mode) {
  const rnd = seeded(mode === 'climb' ? 8181 : 8282);
  const topEdge = mode === 'climb'
    ? [[-40, 470], [210, 428], [430, 452], [640, 500], [820, 548], [w + 40, 596]]
    : [[-40, 512], [260, 478], [560, 496], [820, 540], [w + 40, 584]];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(topEdge[0][0], topEdge[0][1]);
  for (const [x, y] of topEdge.slice(1)) ctx.lineTo(x, y);
  ctx.lineTo(w + 40, h + 40); ctx.lineTo(-40, h + 40);
  ctx.closePath(); ctx.clip();
  const strata = ['#7d5130', '#9a6a38', '#5f3d20', '#b57f42', '#6e4526', '#8a5a34'];
  for (let i = 0; i < 8; i++) {
    const y0 = 420 + i * 30;
    ctx.fillStyle = strata[i % strata.length];
    ctx.fillRect(-40, y0, w + 80, 32);
    for (let j = 0; j < 18; j++) {
      stroke(ctx, rnd() * w, y0 + rnd() * 28, 50 + rnd() * 150,
        (rnd() - 0.5) * 0.08, 4 + rnd() * 5,
        strata[(i + 2) % strata.length], rnd, 0.8);
    }
  }
  // buttress cracks running down the face
  ctx.strokeStyle = 'rgba(40,26,12,0.38)'; ctx.lineWidth = 2.2;
  for (let i = 0; i < 7; i++) {
    const cx = 60 + i * 145 + rnd() * 40;
    ctx.beginPath(); ctx.moveTo(cx, 440 + rnd() * 40);
    ctx.lineTo(cx + (rnd() - 0.5) * 36, h); ctx.stroke();
  }
  // ramp track switchbacking up the face to the hero's runners
  ctx.strokeStyle = 'rgba(217,194,140,0.55)'; ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  ctx.beginPath();
  const ramp = mode === 'climb'
    ? [[-30, 632], [310, 602], [190, 564], [440, 532], [580, 502]]
    : [[-30, 636], [360, 606], [240, 566], [540, 534], [720, 512]];
  ramp.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90,64,34,0.85)'; ctx.lineWidth = 2.4;
  for (const [x, y] of ramp.slice(1)) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 18); ctx.stroke();
    blob(ctx, x, y - 21, 3.6, 3.6, ['#ffb84d'], x, 8, 0);
  }
  ctx.restore();
  // bright rim along the top edge, green lip where the top has risen
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(125,154,74,0.85)'; ctx.lineWidth = 6;
  ctx.beginPath();
  topEdge.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,230,170,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath();
  topEdge.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y - 5) : ctx.lineTo(x, y - 5)));
  ctx.stroke();
  ctx.restore();
  // falling salt chunks past the face: height you can hear
  for (let i = 0; i < 10; i++) {
    const fx = rnd() * w;
    const fy = 470 + ((t * 0.4 + rnd()) % 1) * 150;
    stroke(ctx, fx, fy, 10 + rnd() * 20, Math.PI / 2 + (rnd() - 0.5) * 0.4,
      2.4 + rnd() * 2.6, i % 3 ? 'rgba(232,217,176,0.85)' : 'rgba(146,112,66,0.85)', rnd, 0.9);
  }
}
