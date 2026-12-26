// SPDX-License-Identifier: MIT
// routeRibbons.js — the priced fork painted on the travelled ground:
// three colour-matched ribbons run from numbered discs at the fork
// (same number + colour as the HUD fork panel rows) along the real
// routes to ringed destinations — amber RAMP up the causeway deck to
// the raised Northroad plateau, cyan FORD across the sunken
// Glintwater to the tollhouse shore, pale RIDGE along the east bank
// to the Ridgeend obelisk. Chevrons shrink with depth so each route
// traces panel row -> ground -> destination in one glance.
const ROUTES = [
  { num: '1', col: '#e8b44d', dark: '#7a5514',
    disc: [522, 514],
    path: [[522, 498], [516, 424], [509, 344], [505, 272], [504, 240]],
    dest: [504, 230], ring: 17 },
  { num: '2', col: '#35c4d8', dark: '#14586a',
    disc: [432, 516],
    path: [[456, 500], [410, 462], [344, 404], [292, 350], [266, 300]],
    dest: [262, 282], ring: 16 },
  { num: '3', col: '#d7e6f2', dark: '#4a6076',
    disc: [604, 514],
    path: [[582, 498], [630, 454], [656, 390], [660, 314], [676, 254], [688, 218]],
    dest: [690, 208], ring: 15 },
];

function ribbonPath(ctx, path) {
  ctx.beginPath();
  ctx.moveTo(path[0][0], path[0][1]);
  for (let i = 1; i < path.length - 1; i++) {
    const mx = (path[i][0] + path[i + 1][0]) / 2;
    const my = (path[i][1] + path[i + 1][1]) / 2;
    ctx.quadraticCurveTo(path[i][0], path[i][1], mx, my);
  }
  const last = path[path.length - 1];
  ctx.lineTo(last[0], last[1]);
}

// point + heading at fraction t along the polyline (for chevrons)
function at(path, t) {
  const segs = [];
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const len = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
    segs.push(len); total += len;
  }
  let d = t * total;
  for (let i = 0; i < segs.length; i++) {
    if (d <= segs[i] || i === segs.length - 1) {
      const f = segs[i] ? Math.min(1, d / segs[i]) : 0;
      return {
        x: path[i][0] + (path[i + 1][0] - path[i][0]) * f,
        y: path[i][1] + (path[i + 1][1] - path[i][1]) * f,
        ang: Math.atan2(path[i + 1][1] - path[i][1], path[i + 1][0] - path[i][0]),
      };
    }
    d -= segs[i];
  }
}

export function drawRouteRibbons(ctx, state, layer = 'ground') {
  if (!state.forkNear || state.over) return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const r of ROUTES) {
    if (layer === 'ground') {
    // dark underlay so the ribbon reads over deck, water and pan alike
    ctx.globalAlpha = 0.55; ctx.strokeStyle = r.dark; ctx.lineWidth = 24;
    ribbonPath(ctx, r.path); ctx.stroke();
    // tapered colour body: wide at the fork, narrow at the destination
    for (let i = 0; i < 14; i++) {
      const t0 = i / 14, t1 = (i + 1.6) / 14;
      const a = at(r.path, t0), b = at(r.path, Math.min(1, t1));
      ctx.globalAlpha = 0.90;
      ctx.strokeStyle = r.col;
      ctx.lineWidth = 19 * (1 - t0 * 0.72);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    // chevrons pointing along the route, shrinking with depth
    ctx.globalAlpha = 1;
    for (const t of [0.22, 0.46, 0.68, 0.86]) {
      const p = at(r.path, t);
      const s = 17 * (1 - t * 0.55);
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.ang);
      ctx.strokeStyle = 'rgba(24,32,44,0.85)';
      ctx.lineWidth = Math.max(2.4, s * 0.30);
      ctx.beginPath();
      ctx.moveTo(-s * 0.55, -s * 0.62); ctx.lineTo(s * 0.45, 0);
      ctx.lineTo(-s * 0.55, s * 0.62); ctx.stroke();
      ctx.restore();
    }
    }
    if (layer !== 'markers') continue;
    // destination ring in the route colour, centre dot on the place
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = r.dark; ctx.lineWidth = r.ring * 0.42;
    ctx.beginPath(); ctx.arc(r.dest[0], r.dest[1], r.ring, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = r.col; ctx.lineWidth = r.ring * 0.26;
    ctx.beginPath(); ctx.arc(r.dest[0], r.dest[1], r.ring, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = r.col;
    ctx.beginPath(); ctx.arc(r.dest[0], r.dest[1], r.ring * 0.30, 0, Math.PI * 2); ctx.fill();
    // numbered disc at the fork: same number + colour as the panel row
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(24,32,44,0.94)';
    ctx.beginPath(); ctx.arc(r.disc[0], r.disc[1], 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = r.col; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(r.disc[0], r.disc[1], 19, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = r.col;
    ctx.font = '900 24px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(r.num, r.disc[0], r.disc[1] + 1);
  }
  ctx.restore();
}
