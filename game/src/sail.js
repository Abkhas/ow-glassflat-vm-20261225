// SPDX-License-Identifier: MIT
// sail.js — the wind-sled and its runner: inertia, heel, trim, runner
// spray, and the hero figure hauling the sail rope with both hands,
// scarf and coat streaming. The character is large in the foreground,
// back three-quarter, so a still frame already reads as sailing.
import { stroke, blob, shape, PAL } from './brushSprites.js';
import { seeded } from './projection.js';

export function makeSled() {
  return {
    x: 1150, y: 1050, heading: 0, speed: 0, heel: 0, trim: 0.7,
    hull: 62, salt: 40, stranded: false, walkX: 0, walkY: 0, spray: 0,
  };
}

// Physics: wind pushes, trim trades speed for heel, pan cracks hull.
export function stepSled(sled, input, wind, terrain, dt) {
  if (sled.stranded) {
    const sp = 55 * dt;
    if (input.left) sled.walkX -= sp;
    if (input.right) sled.walkX += sp;
    if (input.up) sled.walkY += sp;
    if (input.down) sled.walkY -= sp;
    return;
  }
  if (input.left) sled.heading -= 0.85 * dt * (0.4 + sled.speed / 160);
  if (input.right) sled.heading += 0.85 * dt * (0.4 + sled.speed / 160);
  if (input.up) sled.trim = Math.min(1, sled.trim + 0.7 * dt);
  if (input.down) sled.trim = Math.max(0.1, sled.trim - 0.7 * dt);
  const rel = Math.cos(sled.heading - wind.dir);
  const drive = wind.strength * (0.35 + 0.65 * Math.max(0, rel)) * sled.trim;
  // raised plateau: fast, smooth, hull-safe; sunken basin: the
  // runners drag through cracked grey pan and the hull pays for it
  const drag = terrain === 'ridge' ? 0.55 : terrain === 'tide' ? 0.34
    : terrain === 'causeway' ? 1.02 : terrain === 'uplift' ? 1.10
    : terrain === 'sunken' ? 0.68 : 1;
  const target = drive * 150 * drag;
  sled.speed += (target - sled.speed) * Math.min(1, dt * 0.8);
  sled.heel += ((wind.gust * sled.trim * 0.16) - sled.heel) * Math.min(1, dt * 3);
  sled.x += Math.sin(sled.heading) * sled.speed * dt;
  sled.y += Math.cos(sled.heading) * sled.speed * dt;
  sled.x = Math.max(60, Math.min(2340, sled.x));
  sled.y = Math.max(60, Math.min(3140, sled.y));
  sled.spray = sled.speed / 150;
  if ((terrain === 'pan' || terrain === 'sunken') && sled.speed > 85) {
    sled.hull -= dt * (sled.speed - 85) * (terrain === 'sunken' ? 0.07 : 0.045);
    if (sled.hull <= 0) { sled.hull = 0; sled.stranded = true; sled.walkX = sled.x; sled.walkY = sled.y; }
  }
}

// Draw the hero sled at screen (x, baseY), scale s (height ~ s px).
// Silhouettes first so it reads at 192px, brush texture clipped inside.
export function drawSled(ctx, x, baseY, s, opts) {
  const { t = 0, heel = 0.06, trim = 0.7, hull = 62, sailColor = PAL.sail, seed = 7 } = opts;
  const rnd = seeded(seed);
  ctx.save();
  ctx.translate(x, baseY);
  ctx.rotate(heel);
  const u = s / 100;
  // long soft shadow east
  ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = '#5a4a30';
  ctx.beginPath(); ctx.ellipse(30 * u, 2 * u, 72 * u, 8 * u, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // runner spray behind, salt-white strokes
  for (let i = 0; i < 40; i++) {
    stroke(ctx, (-50 - rnd() * 62) * u, -rnd() * 13 * u, (9 + rnd() * 18) * u,
      Math.PI + (rnd() - 0.5) * 0.45, Math.max(1.3, 2.4 * u),
      i % 3 ? '#f7f0dc' : '#e3d3a8', rnd, 0.7);
  }
  // runners: two curved blades with upturned tips
  for (const off of [0, 7]) {
    ctx.save(); ctx.strokeStyle = '#6e4f30'; ctx.lineWidth = Math.max(2, 3.6 * u); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-58 * u, (-2 + off * 0.4) * u);
    ctx.quadraticCurveTo(0, (3 + off * 0.4) * u, 52 * u, (-4 + off * 0.4) * u);
    ctx.quadraticCurveTo(62 * u, (-7 + off * 0.4) * u, 64 * u, -14 * u);
    ctx.stroke(); ctx.restore();
  }
  // hull: planked boat body silhouette, rim light on top edge
  shape(ctx, [[-56*u,-16*u],[-48*u,-34*u],[44*u,-36*u],[60*u,-24*u],[48*u,-10*u],[-40*u,-8*u]],
    ['#b0824e', '#96683a', '#c2945c'], seed + 11, 44, 0);
  ctx.save(); ctx.strokeStyle = '#f0d9a0'; ctx.lineWidth = Math.max(1.6, 2.6 * u);
  ctx.beginPath(); ctx.moveTo(-48 * u, -34 * u); ctx.lineTo(44 * u, -36 * u); ctx.stroke(); ctx.restore();
  // three-quarter deck: the hull top recedes to a far rail, so the
  // sled reads as a volume sailing away-north, not a side cutout
  shape(ctx, [[-48*u,-34*u],[-30*u,-46*u],[58*u,-48*u],[44*u,-36*u]],
    ['#a37c4c', '#8a653c'], seed + 13, 30, 0);
  ctx.save(); ctx.strokeStyle = '#5d4326'; ctx.lineWidth = Math.max(1.6, 2.8 * u); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-30 * u, -46 * u); ctx.lineTo(58 * u, -48 * u); ctx.stroke();
  // far runner blade, offset up-frame by perspective
  ctx.strokeStyle = '#7d5c38';
  ctx.beginPath(); ctx.moveTo(-44 * u, -14 * u);
  ctx.quadraticCurveTo(6 * u, -9 * u, 62 * u, -16 * u);
  ctx.quadraticCurveTo(72 * u, -19 * u, 74 * u, -26 * u); ctx.stroke();
  // deck planks converging toward the bow
  ctx.strokeStyle = 'rgba(70,50,28,0.55)'; ctx.lineWidth = Math.max(1, 1.4 * u);
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo((-40 + i * 20) * u, -35 * u);
    ctx.lineTo((-22 + i * 19) * u, -46 * u);
    ctx.stroke();
  }
  ctx.restore();
  // hull cracks spread as hull falls — the loss drawn on the object
  const cracks = Math.round((100 - hull) / 9);
  ctx.save(); ctx.strokeStyle = 'rgba(46,32,18,0.72)'; ctx.lineWidth = Math.max(1, 1.3 * u); ctx.lineCap = 'round';
  for (let i = 0; i < cracks; i++) {
    const cx0 = (-38 + i * 13) * u, cy0 = -32 * u;
    ctx.beginPath(); ctx.moveTo(cx0, cy0);
    ctx.lineTo(cx0 + 6 * u, cy0 + 7 * u); ctx.lineTo(cx0 + 2 * u, cy0 + 13 * u);
    ctx.lineTo(cx0 + 9 * u, cy0 + 19 * u); ctx.stroke();
  }
  ctx.restore();
  // mast
  ctx.save(); ctx.strokeStyle = '#5d4326'; ctx.lineWidth = Math.max(2.2, 4.6 * u); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(8 * u, -32 * u); ctx.lineTo(14 * u, -158 * u); ctx.stroke(); ctx.restore();
  // sail: bellied silhouette, cream, shaded foot, amber emblem
  const belly = (0.55 + trim * 0.7) * 34 * u;
  const luff = Math.sin(t * 7) * 2.4 * u * (1.1 - trim);
  const sailPts = [];
  for (let i = 0; i <= 8; i++) {
    const v = i / 8;
    sailPts.push([14*u + (-64*u - 14*u) * v - Math.sin(v * Math.PI) * belly * 0.5 + luff * Math.sin(v * Math.PI),
                  -158*u + (-40*u + 158*u) * v]);
  }
  for (let i = 8; i >= 0; i--) {
    const v = i / 8;
    sailPts.push([14*u + (10*u - 14*u) * v + Math.sin(v * Math.PI) * belly * 0.34,
                  -158*u + (-42*u + 158*u) * v]);
  }
  const sailCols = sailColor === PAL.sail ? [PAL.sail, '#e8cf9e', PAL.sailShade] : [sailColor, '#d98a70', '#c9745c'];
  shape(ctx, sailPts, sailCols, seed + 17, 70, 0.25);
  // sail seams
  ctx.save(); ctx.strokeStyle = 'rgba(150,118,72,0.55)'; ctx.lineWidth = Math.max(1.1, 1.5 * u);
  for (let i = 1; i < 5; i++) {
    const v = i / 5;
    ctx.beginPath();
    ctx.moveTo(14*u + (-64*u - 14*u) * v - Math.sin(v*Math.PI)*belly*0.5, (-158 + 118*v) * u);
    ctx.quadraticCurveTo(-18*u, (-158 + 118*v + 6) * u, 12*u, (-158 + 116*v) * u);
    ctx.stroke();
  }
  ctx.restore();
  // sail fold: one shaded seam line, belly stays painterly
  ctx.save(); ctx.strokeStyle = 'rgba(150,118,72,0.5)'; ctx.lineWidth = Math.max(1.2, 2 * u);
  ctx.beginPath(); ctx.moveTo(-2 * u, -150 * u);
  ctx.quadraticCurveTo(-12 * u, -96 * u, -8 * u, -44 * u); ctx.stroke(); ctx.restore();
  blob(ctx, -36 * u, -126 * u, 12 * u, 12 * u, [PAL.amber, '#e89a34'], seed + 21, 16, 0);
  blob(ctx, -36 * u, -126 * u, 5.5 * u, 5.5 * u, ['#8a3b2e'], seed + 23, 8, 0);
  // pennant streaming from the masthead, snapping in the apparent wind
  const penTop = [], penBot = [];
  for (let i = 0; i <= 10; i++) {
    const v = i / 10;
    const px2 = 14 * u - v * 74 * u;
    const py2 = -158 * u + Math.sin(t * 9 - v * 8) * 6 * u * v + v * 10 * u;
    penTop.push([px2, py2 - (5 - v * 4.2) * u]);
    penBot.unshift([px2, py2 + (5 - v * 4.2) * u]);
  }
  shape(ctx, [...penTop, ...penBot], [PAL.scarf, '#c98a2c'], seed + 61, 20, 0);
  // boom + rope to runner's hands
  ctx.save(); ctx.strokeStyle = '#5d4326'; ctx.lineWidth = Math.max(2, 3.6 * u); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-64 * u, -40 * u); ctx.lineTo(12 * u, -42 * u); ctx.stroke();
  ctx.strokeStyle = 'rgba(70,50,28,0.95)'; ctx.lineWidth = Math.max(1.4, 2 * u);
  ctx.beginPath(); ctx.moveTo(-54 * u, -44 * u);
  ctx.quadraticCurveTo(-24 * u, -56 * u, 22 * u, -64 * u); ctx.stroke(); ctx.restore();
  // runner: back three-quarter, hauling rope, coat + scarf streaming
  const rx = 36 * u, ry = -34 * u;
  // legs braced on the hull
  ctx.save(); ctx.strokeStyle = '#3d4654'; ctx.lineWidth = Math.max(3, 7 * u); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(rx - 2*u, ry - 26*u); ctx.lineTo(rx - 14*u, ry + 2*u); ctx.stroke();
  ctx.strokeStyle = '#333d49';
  ctx.beginPath(); ctx.moveTo(rx + 6*u, ry - 26*u); ctx.lineTo(rx + 16*u, ry + 2*u); ctx.stroke(); ctx.restore();
  // coat silhouette leaning into the haul
  shape(ctx, [[rx-15*u,ry-8*u],[rx-17*u,ry-44*u],[rx-6*u,ry-60*u],[rx+10*u,ry-62*u],
              [rx+17*u,ry-40*u],[rx+14*u,ry-10*u],[rx+2*u,ry-4*u]],
    [PAL.coat, '#743126', '#9a4636'], seed + 31, 40, Math.PI / 2 - 0.2);
  // coat tail streaming west
  shape(ctx, [[rx-14*u,ry-18*u],[rx-44*u,ry-24*u + Math.sin(t*5)*3*u],[rx-40*u,ry-15*u],[rx-13*u,ry-9*u]],
    ['#743126', PAL.coat], seed + 33, 18, 0);
  // arms hauling rope, both hands forward-down
  ctx.save(); ctx.strokeStyle = '#743126'; ctx.lineWidth = Math.max(2.6, 6 * u); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(rx - 8*u, ry - 50*u); ctx.lineTo(rx - 30*u, ry - 34*u); ctx.stroke();
  ctx.strokeStyle = PAL.coat;
  ctx.beginPath(); ctx.moveTo(rx + 4*u, ry - 48*u); ctx.lineTo(rx - 24*u, ry - 28*u); ctx.stroke(); ctx.restore();
  blob(ctx, rx - 28 * u, ry - 31 * u, 5 * u, 5 * u, ['#c98d64'], seed + 37, 6, 0);
  // lens-crank backpack: the tool that raises districts, carried
  // on the runner's back — wheel, handle and oil flask, so the
  // character's job reads on the character, not in a panel (v14)
  blob(ctx, rx - 16 * u, ry - 46 * u, 9 * u, 13 * u, ['#6e5326', '#5d4326'], seed + 45, 14, 0.15);
  ctx.save(); ctx.strokeStyle = '#d9c28c'; ctx.lineWidth = Math.max(1.6, 2.6 * u);
  ctx.beginPath(); ctx.arc(rx - 17 * u, ry - 52 * u, 7.5 * u, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(rx - 17 * u, ry - 52 * u);
  ctx.lineTo(rx - 10 * u, ry - 58 * u); ctx.stroke(); ctx.restore();
  blob(ctx, rx - 17 * u, ry - 52 * u, 2.6 * u, 2.6 * u, ['#ffb84d'], seed + 47, 8, 0);
  blob(ctx, rx - 13 * u, ry - 34 * u, 4.5 * u, 6 * u, ['#31556e', '#2e7386'], seed + 49, 10, 0);
  // head in profile + wide salt hat + rim light: a person with a
  // face and a hat brim, not a flat collage figure (v14)
  blob(ctx, rx + 4 * u, ry - 70 * u, 11 * u, 12 * u, ['#d69a6e', '#c98d64'], seed + 41, 14, Math.PI / 2);
  blob(ctx, rx + 13 * u, ry - 68 * u, 4 * u, 5 * u, ['#d69a6e'], seed + 42, 8, 0); // nose profile
  // eye + brow + wind-burnt cheek: a face at sheet size (v15 R3)
  blob(ctx, rx + 8 * u, ry - 70 * u, 1.7 * u, 1.7 * u, ['#2c1e10'], seed + 48, 6, 0);
  ctx.save(); ctx.strokeStyle = '#5d3327'; ctx.lineWidth = Math.max(1.2, 1.8 * u); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(rx + 4*u, ry - 74*u); ctx.lineTo(rx + 11*u, ry - 75*u); ctx.stroke(); ctx.restore();
  blob(ctx, rx + 9 * u, ry - 64 * u, 3.4 * u, 2.6 * u, ['#c4744e'], seed + 50, 8, 0);
  shape(ctx, [[rx-16*u,ry-78*u],[rx+20*u,ry-80*u],[rx+22*u,ry-75*u],[rx-13*u,ry-73*u]],
    ['#e8d9b0', '#d9c28c'], seed + 43, 16, -0.04); // hat brim
  shape(ctx, [[rx-8*u,ry-79*u],[rx-5*u,ry-92*u],[rx+8*u,ry-93*u],[rx+13*u,ry-80*u]],
    ['#c9a86a', '#b8935a'], seed + 44, 16, 0.2); // hat crown
  shape(ctx, [[rx-10*u,ry-66*u],[rx-8*u,ry-76*u],[rx+2*u,ry-74*u],[rx+1*u,ry-62*u],[rx-4*u,ry-60*u]],
    ['#5d3327'], seed + 46, 12, 0.3); // hair under the brim
  ctx.save(); ctx.strokeStyle = '#f0d9a0'; ctx.lineWidth = Math.max(1.4, 2.2 * u);
  ctx.beginPath(); ctx.moveTo(rx + 13*u, ry - 80*u); ctx.quadraticCurveTo(rx + 16*u, ry - 68*u, rx + 12*u, ry - 58*u); ctx.stroke(); ctx.restore();
  // scarf streaming long west: one wavy ribbon silhouette
  const scarfTop = [], scarfBot = [];
  for (let i = 0; i <= 12; i++) {
    const v = i / 12;
    const sx = rx - 4*u - v * 60*u;
    const sy = ry - 62*u + Math.sin(t * 6 - v * 7) * 5*u - v * 7*u;
    scarfTop.push([sx, sy - (4.5 - v * 2) * u]);
    scarfBot.unshift([sx, sy + (4.5 - v * 2) * u]);
  }
  shape(ctx, [...scarfTop, ...scarfBot], [PAL.scarf, '#c98a2c'], seed + 51, 22, 0);
  ctx.restore();
}
