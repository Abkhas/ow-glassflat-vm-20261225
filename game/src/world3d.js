// SPDX-License-Identifier: MIT
// world3d.js — v22 TRUE-3D SCENE LEVER. The playable world is a real
// WebGL perspective scene (no engine dependency): a terrain
// heightfield with the raised Northroad plateau and its strata cliff,
// the sunken Glintwater ford, the east ridge, a causeway road with a
// lantern-post ladder shrinking to the horizon, beacon towers at
// three depths, tent camps, trees, rocks, the storm wall, and the
// hero + Vessa wind-sleds built from shaded 3D forms with cast-shadow
// decals. Flat-shaded faces, one dawn sun, distance fog. The v21
// four-block HUD is drawn over it unchanged. If WebGL is unavailable
// renderWorld falls back to the v21 2D renderer, never a black frame.

const SS = 1.5; // supersample, downscaled on composite (anti-alias)
let gl = null, glCanvas = null, prog = null, buf = null, glFailed = false;

const VS = `
attribute vec3 aPos; attribute vec3 aCol; attribute float aFogS;
uniform mat4 uMVP; uniform vec3 uFogCol; uniform vec2 uFog;
varying vec3 vCol; varying float vFog;
void main(){
  vec4 p = uMVP * vec4(aPos, 1.0);
  gl_Position = p;
  vCol = aCol;
  vFog = clamp((p.w - uFog.x) / (uFog.y - uFog.x), 0.0, 1.0) * aFogS;
}`;
const FS = `
precision mediump float;
varying vec3 vCol; varying float vFog;
uniform vec3 uFogCol; uniform float uAlpha;
void main(){ gl_FragColor = vec4(mix(vCol, uFogCol, vFog), uAlpha); }`;

function initGL(w, h) {
  if (glFailed) return false;
  if (gl) return true;
  try {
    glCanvas = document.createElement('canvas');
    glCanvas.width = w * SS; glCanvas.height = h * SS;
    gl = glCanvas.getContext('webgl', { antialias: true, preserveDrawingBuffer: true })
      || glCanvas.getContext('experimental-webgl');
    if (!gl) { glFailed = true; return false; }
    const sh = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
    buf = gl.createBuffer();
    gl.enable(gl.DEPTH_TEST);
  } catch (e) { glFailed = true; gl = null; return false; }
  return true;
}

// ---------- small math ----------
const hex = (c) => [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const SUN = (() => { const v = [0.55, 0.62, 0.45]; const l = Math.hypot(...v); return v.map((x) => x / l); })();
function seeded(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- geometry builder (flat-shaded, CPU-lit) ----------
class Builder {
  constructor(tint) { this.v = []; this.tint = tint; this.fogS = 1; }
  tri(a, b, c, col, shade = 1) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) || 1; n = n.map((x) => x / l);
    const d = Math.max(0, n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]);
    const amb = 0.52, k = (amb + 0.62 * d) * shade;
    const base = typeof col === 'string' ? hex(col) : col;
    // warm key / cool ambient split
    const cc = [
      Math.min(1, base[0] * k * this.tint[0] + 0.03 * d),
      Math.min(1, base[1] * k * this.tint[1]),
      Math.min(1, base[2] * k * this.tint[2] + 0.05 * (1 - d)),
    ];
    for (const p of [a, b, c]) this.v.push(p[0], p[1], p[2], cc[0], cc[1], cc[2], this.fogS);
  }
  quad(a, b, c, d, col, shade) { this.tri(a, b, c, col, shade); this.tri(a, c, d, col, shade); }
  quadFlat(a, b, c, d, col) { // unlit exact colour (sky bands)
    const cc = typeof col === 'string' ? hex(col) : col;
    for (const p of [a, b, c, a, c, d]) this.v.push(p[0], p[1], p[2], cc[0], cc[1], cc[2], this.fogS);
  }
  box(cx, cy, cz, sx, sy, sz, col, ry = 0) {
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const P = (x, y, z) => [cx + x * cs - z * sn, cy + y, cz + x * sn + z * cs];
    const x = sx / 2, y = sy / 2, z = sz / 2;
    this.quad(P(-x, y, -z), P(x, y, -z), P(x, y, z), P(-x, y, z), col);            // top
    this.quad(P(-x, -y, z), P(x, -y, z), P(x, y, z), P(-x, y, z), col);          // front
    this.quad(P(x, -y, -z), P(-x, -y, -z), P(-x, y, -z), P(x, y, -z), col);      // back
    this.quad(P(x, -y, z), P(x, -y, -z), P(x, y, -z), P(x, y, z), col);          // right
    this.quad(P(-x, -y, -z), P(-x, -y, z), P(-x, y, z), P(-x, y, -z), col);      // left
  }
  cone(cx, cy, cz, r, h, col, seg = 7, ry = 0) {
    for (let i = 0; i < seg; i++) {
      const a1 = ry + (i / seg) * Math.PI * 2, a2 = ry + ((i + 1) / seg) * Math.PI * 2;
      this.tri([cx + Math.cos(a1) * r, cy, cz + Math.sin(a1) * r],
               [cx + Math.cos(a2) * r, cy, cz + Math.sin(a2) * r],
               [cx, cy + h, cz], col);
    }
  }
  cyl(cx, cy, cz, r, h, col, seg = 8, col2 = null) {
    for (let i = 0; i < seg; i++) {
      const a1 = (i / seg) * Math.PI * 2, a2 = ((i + 1) / seg) * Math.PI * 2;
      const c = col2 && i % 2 ? col2 : col;
      this.quad([cx + Math.cos(a1) * r, cy, cz + Math.sin(a1) * r],
                [cx + Math.cos(a2) * r, cy, cz + Math.sin(a2) * r],
                [cx + Math.cos(a2) * r, cy + h, cz + Math.sin(a2) * r],
                [cx + Math.cos(a1) * r, cy + h, cz + Math.sin(a1) * r], c);
    }
    this.cone(cx, cy + h, cz, r, 0.01, col, seg);
  }
  sphere(cx, cy, cz, r, col, seg = 8, shade = 1) {
    for (let i = 0; i < seg; i++) {
      const a1 = (i / seg) * Math.PI * 2, a2 = ((i + 1) / seg) * Math.PI * 2;
      this.tri([cx + Math.cos(a1) * r, cy, cz + Math.sin(a1) * r],
               [cx + Math.cos(a2) * r, cy, cz + Math.sin(a2) * r], [cx, cy + r, cz], col, shade);
      this.tri([cx + Math.cos(a2) * r, cy, cz + Math.sin(a2) * r],
               [cx + Math.cos(a1) * r, cy, cz + Math.sin(a1) * r], [cx, cy - r, cz], col, shade * 0.82);
    }
  }
  tent(cx, cy, cz, s, col, ry = 0) {
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const P = (x, y, z) => [cx + x * cs - z * sn, cy + y, cz + x * sn + z * cs];
    this.quad(P(-s, 0, -s * 0.8), P(0, s * 0.95, -s * 0.8), P(0, s * 0.95, s * 0.8), P(-s, 0, s * 0.8), col);
    this.quad(P(0, s * 0.95, -s * 0.8), P(s, 0, -s * 0.8), P(s, 0, s * 0.8), P(0, s * 0.95, s * 0.8), col);
    this.tri(P(-s, 0, s * 0.8), P(s, 0, s * 0.8), P(0, s * 0.95, s * 0.8), col, 0.85);
    this.tri(P(s, 0, -s * 0.8), P(-s, 0, -s * 0.8), P(0, s * 0.95, -s * 0.8), col, 0.7);
  }
  shadow(cx, cy, cz, rx, rz, skew = -0.55) {
    // cast-shadow decal: dark quad stretched away from the sun
    const c = '#6a5136';
    this.quad([cx - rx, cy, cz - rz], [cx + rx, cy, cz - rz],
              [cx + rx + skew * rz * 2, cy, cz + rz], [cx - rx + skew * rz * 2, cy, cz + rz], c, 1.7);
  }
}

// ---------- terrain height / colour ----------
function makeHeight(uplift, fordWide) {
  return (x, z) => {
    let h = 0.35 * Math.sin(x * 0.11 + z * 0.05) + 0.3 * Math.sin(z * 0.16 - x * 0.04);
    // Northroad plateau: raised district, steep strata sides
    const pd = Math.hypot((x - 7) / 42, (z + 92) / 38);
    h += (8.5 + 7.5 * uplift) * (1 - smooth(0.48, 1.02, pd));
    // east ridge climbing right
    h += 11 * smooth(24, 78, x) * (0.55 + 0.45 * smooth(-30, -130, z));
    h += 2.2 * smooth(18, 46, x) * Math.max(0, Math.sin(z * 0.07 + 1.3));
    // sunken Glintwater ford channel, left, diagonal
    const fordC = -20 - 0.16 * (-z);
    const fd = Math.abs(x - fordC);
    h -= (2.6 + fordWide) * (1 - smooth(7, 17 + fordWide * 6, fd));
    // far north rise to horizon
    h += 5 * smooth(-125, -165, z);
    // road corridor flattened
    const rd = Math.abs(x - roadX(z));
    if (z > -72) h = h * smooth(3.4, 8.5, rd) + roadY(z, uplift) * (1 - smooth(3.4, 8.5, rd));
    return h;
  };
}
const roadX = (z) => 2.6 * Math.sin(z * 0.018) + 0.8;
function roadY(z, uplift) {
  // causeway deck, then the ramp climbs the plateau front
  const climb = smooth(-62, -92, z);
  return 0.25 + climb * (7.4 + 6.4 * uplift);
}
function terrainCol(x, z, h, slope) {
  const fordC = -20 - 0.16 * (-z);
  if (Math.abs(x - fordC) < 13 && h < -0.4) return '#8a6f4d';            // wet ford bed
  if (slope > 0.55) {                                                    // strata cliff bands
    const band = Math.floor((h + 20) / 1.7) % 4;
    if (h > 5.0 && band % 2 === 1) return '#5f9c46';                         // green terrace ledge
    return ['#c98d54', '#a96f3e', '#e0aa6a', '#b57e48'][band];
  }
  if (h > 4.4) return (Math.sin(x * 0.7) + Math.sin(z * 0.6)) > 0.4 ? '#5f9c46' : '#4e8a3c'; // raised green top
  if (h > 2.6) return '#9aa860';
  const n = Math.sin(x * 0.55 + z * 0.31) * Math.sin(x * 0.13 - z * 0.47);
  if (n > 0.55) return '#c9a45e';
  if (n < -0.6) return '#b98d4e';
  return '#d9b878';                                                      // amber glass pan
}

// ---------- sled character (hero / Vessa) ----------
function sled(b, x, y, z, s, sailCol, bandCol, coatCol, lean, t) {
  const cs = Math.cos(lean), sn = Math.sin(lean);
  const P = (lx, ly, lz) => [x + (lx * cs - ly * sn) * s, y + (lx * sn + ly * cs) * s, z + lz * s];
  b.shadow(x - 0.4 * s, y + 0.04, z + 0.6 * s, 2.3 * s, 1.1 * s);
  // hull + skids
  b.quad(P(-1.7, 0.55, -0.75), P(1.9, 0.75, -0.55), P(1.9, 0.75, 0.55), P(-1.7, 0.55, 0.75), '#8a5a34');
  b.quad(P(-1.7, 0.1, -0.75), P(1.9, 0.3, -0.55), P(1.9, 0.75, -0.55), P(-1.7, 0.55, -0.75), '#6e4526');
  b.quad(P(1.9, 0.3, 0.55), P(-1.7, 0.1, 0.75), P(-1.7, 0.55, 0.75), P(1.9, 0.75, 0.55), '#7c4f2c');
  b.box(x - 0.1 * s, y + 0.12 * s, z - 0.85 * s, 4.3 * s, 0.14 * s, 0.16 * s, '#4c3420', lean);
  b.box(x - 0.1 * s, y + 0.12 * s, z + 0.85 * s, 4.3 * s, 0.14 * s, 0.16 * s, '#4c3420', lean);
  // cargo crates + salt sacks
  b.box(x - 1.15 * s, y + 0.95 * s, z, 0.9 * s, 0.8 * s, 1.0 * s, '#a9763f', lean + 0.2);
  b.sphere(x - 1.5 * s, y + 0.85 * s, z + 0.45 * s, 0.42 * s, '#e8dcc0', 7);
  // mast + sail (cream, red band, gold ring emblem disc)
  b.cyl(x + 0.55 * s, y + 0.6 * s, z, 0.09 * s, 4.6 * s, '#5a3d22', 6);
  const top = P(0.55, 5.15, 0), footF = P(2.15, 0.95, 0.12), footB = P(-1.15, 1.15, -0.35);
  const bulge = P(0.75, 2.9, 0.85);
  b.tri(top, footF, bulge, sailCol, 1.38);
  b.tri(top, bulge, footB, sailCol, 1.3);
  b.tri(footB, bulge, footF, sailCol, 1.22);
  const b1 = P(0.62, 3.55, 0.42), b2 = P(1.55, 2.15, 0.3), b3 = P(-0.35, 2.5, 0.18);
  b.tri(b1, b2, b3, bandCol);
  b.sphere(x + 0.55 * s, y + 3.05 * s, z + 0.55 * s, 0.34 * s, '#e8a33d', 8);
  // pennant streaming
  const wav = Math.sin(t * 6 + z) * 0.18;
  b.tri(top, P(-0.9, 4.95 + wav, -0.2), P(0.55, 4.72, 0), bandCol);
  // rider: red coat cone body, head, hat, scarf, arm to tiller
  const rx = x - 0.55 * s, rz = z + 0.25 * s;
  b.cone(rx, y + 0.75 * s, rz, 0.62 * s, 1.55 * s, coatCol, 8);
  b.sphere(rx, y + 2.45 * s, rz, 0.34 * s, '#c98a5e', 8);
  b.cone(rx, y + 2.62 * s, rz, 0.52 * s, 0.42 * s, '#3d4a5c', 8);
  b.tri([rx, y + 2.25 * s, rz], [rx - (1.5 + wav) * s, y + (2.0 + wav) * s, rz - 0.3 * s],
        [rx - 0.2 * s, y + 1.95 * s, rz + 0.15 * s], '#f2c14e');
  b.box(rx + 0.55 * s, y + 1.55 * s, rz - 0.1 * s, 1.15 * s, 0.2 * s, 0.2 * s, coatCol, lean - 0.35);
  // spray off the skids
  const rnd = seeded(99);
  for (let i = 0; i < 9; i++) {
    const px = x - (2 + rnd() * 1.6) * s, pz = z + (rnd() - 0.5) * 1.9 * s;
    b.cone(px, y + 0.05, pz, 0.16 * s, (0.35 + rnd() * 0.5) * s, '#f4ecd8', 5);
  }
}

function beaconTower(b, x, y, z, h, lit, colBody = '#e8dcc0') {
  b.shadow(x, y + 0.05, z + h * 0.12, h * 0.16, h * 0.1);
  b.cyl(x, y, z, h * 0.13, h * 0.72, colBody, 9, '#c2543a');
  b.cyl(x, y + h * 0.72, z, h * 0.17, h * 0.07, '#3d4a5c', 9);
  b.sphere(x, y + h * 0.9, z, h * 0.13, lit ? '#ffd98a' : '#8a94a2', 8);
  b.cone(x, y + h * 0.98, z, h * 0.16, h * 0.22, '#c2543a', 9);
  if (lit) { // light column
    b.cyl(x, y + h, z, h * 0.05, h * 1.5, '#ffdf9e', 6);
  }
}

const PHASES = {
  dawn:  { skyTop: '#46619e', skyMid: '#d98a6e', skyLow: '#ffcf96', fog: '#dfb98f', tint: [1.06, 0.98, 0.9], fogNear: 55, fogFar: 175 },
  day:   { skyTop: '#4a7fc4', skyMid: '#9cc4e4', skyLow: '#f4e4bc', fog: '#cfd8dc', tint: [1.02, 1.0, 0.98], fogNear: 65, fogFar: 190 },
  dusk:  { skyTop: '#3d4470', skyMid: '#c46a5a', skyLow: '#f2a65e', fog: '#c98a72', tint: [1.08, 0.86, 0.78], fogNear: 45, fogFar: 155 },
  storm: { skyTop: '#2e3644', skyMid: '#4c5866', skyLow: '#8a94a2', fog: '#6a7684', tint: [0.72, 0.76, 0.84], fogNear: 32, fogFar: 130 },
};

export function renderWorld3D(ctx, state, w = 1024, h = 640) {
  if (!initGL(w, h)) return false;
  const phase = PHASES[state.phase] || PHASES.dawn;
  const t = state.t || 0;
  const crankB = state.beacons[5];
  const uplift = crankB ? crankB.uplift : 0.62;
  const fordWide = state.phase === 'dusk' ? 0.8 : 0.25;
  const height = makeHeight(uplift, fordWide);
  const scroll = (state.sled.y * 0.045) % 12;
  const steer = Math.sin(state.sled.heading || 0);

  const b = new Builder(phase.tint);
  const alpha = new Builder(phase.tint); // translucent pass (water, storm veil)

  // ---- sky dome band + sun + clouds ----
  b.fogS = 0.12;
  for (let i = 0; i < 9; i++) {
    const y1 = 150 - i * 18, y2 = y1 - 18, f = i / 8;
    const col = f < 0.55 ? mix(hex(phase.skyTop), hex(phase.skyMid), f / 0.55)
                         : mix(hex(phase.skyMid), hex(phase.skyLow), (f - 0.55) / 0.45);
    b.quadFlat([-280, y2, -215], [280, y2, -215], [280, y1, -215], [-280, y1, -215], col);
  }
  b.sphere(58, 30, -205, 7.5, '#fff3cf', 10);
  b.sphere(58, 30, -206, 11, '#ffd98a', 10);
  const cloudRnd = seeded(7);
  for (let i = 0; i < 9; i++) {
    const cx = -150 + cloudRnd() * 300, cy = 30 + cloudRnd() * 26, cz = -200 + cloudRnd() * 25;
    const s = 7 + cloudRnd() * 10;
    b.sphere(cx, cy, cz, s, '#f7e8d8', 7, 1.45);
    b.sphere(cx + s * 0.8, cy - s * 0.18, cz, s * 0.7, '#f2dcc8', 7, 1.4);
    b.sphere(cx - s * 0.8, cy - s * 0.22, cz, s * 0.62, '#eed4c0', 7, 1.35);
  }
  // horizon mountain layers
  const mRnd = seeded(31);
  for (let i = 0; i < 11; i++) {
    const mx = -190 + i * 38 + mRnd() * 12, mh = 8 + mRnd() * 10;
    b.cone(mx, 0, -188 - mRnd() * 18, 24 + mRnd() * 16, mh, i % 2 ? '#8b9dbc' : '#a7b6cf', 6, mRnd() * 3);
  }
  for (let i = 0; i < 10; i++) {
    const mx = -170 + i * 37 + mRnd() * 14, mh = 7 + mRnd() * 9;
    if (Math.abs(mx) < 34) continue;
    b.cone(mx, 0, -168 - mRnd() * 10, 20 + mRnd() * 12, mh, '#6a7c96', 6, mRnd() * 3);
  }

  b.fogS = 0.45;
  // ---- storm wall, left: dark jagged mass + rain veil ----
  const stormX = -96 + (state.stormClose || 0.3) * 46;
  const sRnd = seeded(53);
  for (let i = 0; i < 9; i++) {
    const sx = stormX + i * 7.5, sh = 24 + sRnd() * 17;
    b.cone(sx, 0, -138 - sRnd() * 22, 11 + sRnd() * 7, sh, i % 2 ? '#2f3a4e' : '#3c4a61', 7, sRnd() * 3);
    b.sphere(sx, sh * 0.82, -140, 8 + sRnd() * 5, '#46536a', 7);
  }
  alpha.quad([stormX - 4, 0, -122], [stormX + 48, 0, -122], [stormX + 48, 24, -122], [stormX - 4, 28, -122], '#66758c', 1.15);

  b.fogS = 1;
  // ---- terrain heightfield ----
  const X0 = -95, X1 = 95, Z0 = -168, Z1 = 16, STEP = 3.4;
  for (let z = Z1; z > Z0; z -= STEP) {
    for (let x = X0; x < X1; x += STEP) {
      const h00 = height(x, z), h10 = height(x + STEP, z);
      const h01 = height(x, z - STEP), h11 = height(x + STEP, z - STEP);
      const slope = Math.max(Math.abs(h10 - h00), Math.abs(h01 - h00)) / STEP;
      const col = terrainCol(x + STEP / 2, z - STEP / 2, (h00 + h11) / 2, slope);
      b.quad([x, h00, z], [x + STEP, h10, z], [x + STEP, h11, z - STEP], [x, h01, z - STEP], col);
    }
  }

  // ---- ford water: sunken channel surface, specular band ----
  for (let z = 8; z > -140; z -= 7) {
    const c1 = -20 - 0.16 * (-z), c2 = -20 - 0.16 * (-(z - 7));
    const wy = -0.85 + (state.tideLevel || 0.4) * 0.35;
    alpha.quad([c1 - 13 - fordWide * 5, wy, z], [c1 + 13 + fordWide * 5, wy, z],
               [c2 + 13 + fordWide * 5, wy, z - 7], [c2 - 13 - fordWide * 5, wy, z - 7], '#2f7d99', 1.05);
    alpha.quad([c1 - 1.6, wy + 0.03, z], [c1 + 1.4, wy + 0.03, z],
               [c2 + 1.4, wy + 0.03, z - 7], [c2 - 1.6, wy + 0.03, z - 7], '#bfe4ea', 1.25);
  }
  // tollhouse on stilts at the ford + ferry boat
  const tollZ = -46, tollX = -20 - 0.16 * 46 + 11;
  for (const [dx, dz] of [[-1.4, -1.2], [1.4, -1.2], [-1.4, 1.2], [1.4, 1.2]])
    b.cyl(tollX + dx, -0.8, tollZ + dz, 0.16, 3.2, '#5a3d22', 5);
  b.box(tollX, 3.4, tollZ, 3.6, 2.0, 3.0, '#e8dcc0');
  b.cone(tollX, 4.4, tollZ, 2.9, 1.7, '#c2543a', 4, Math.PI / 4);
  b.box(tollX - 7, 0.1, tollZ + 7, 4.6, 0.7, 1.9, '#8a5a34', 0.4);
  b.cyl(tollX - 7, 0.4, tollZ + 7, 0.08, 2.6, '#5a3d22', 5);
  b.tri([tollX - 7, 2.9, tollZ + 7], [tollX - 5.2, 0.8, tollZ + 7.6], [tollX - 7, 0.8, tollZ + 7], '#f6e7c8');

  // ---- causeway road ribbon + fork branches (gold/cyan/pale) ----
  const ribbon = (pts, width, col, edgeCol) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1, z1] = pts[i], [x2, y2, z2] = pts[i + 1];
      const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz) || 1;
      const nx = -dz / l, nz = dx / l, hw = width / 2;
      b.quad([x1 - nx * hw, y1, z1 - nz * hw], [x1 + nx * hw, y1, z1 + nz * hw],
             [x2 + nx * hw, y2, z2 + nz * hw], [x2 - nx * hw, y2, z2 - nz * hw], col);
      if (edgeCol) {
        const ew = 0.42;
        b.quad([x1 - nx * hw, y1 + 0.03, z1 - nz * hw], [x1 - nx * (hw - ew), y1 + 0.03, z1 - nz * (hw - ew)],
               [x2 - nx * (hw - ew), y2 + 0.03, z2 - nz * (hw - ew)], [x2 - nx * hw, y2 + 0.03, z2 - nz * hw], edgeCol, 1.15);
        b.quad([x1 + nx * (hw - ew), y1 + 0.03, z1 + nz * (hw - ew)], [x1 + nx * hw, y1 + 0.03, z1 + nz * hw],
               [x2 + nx * hw, y2 + 0.03, z2 + nz * hw], [x2 + nx * (hw - ew), y2 + 0.03, z2 + nz * (hw - ew)], edgeCol, 1.15);
      }
    }
  };
  const roadPts = [];
  for (let z = 14; z >= -104; z -= 6) roadPts.push([roadX(z), roadY(z, uplift) + 0.07, z]);
  ribbon(roadPts, 7.2, '#a9763f', '#e8b44d');
  // plank stripes across the deck (scale texture, ≥6px shapes)
  for (let z = 10 - scroll; z > -70; z -= 6) {
    const x = roadX(z), y = roadY(z, uplift) + 0.11;
    b.quad([x - 3.5, y, z], [x + 3.5, y, z], [x + 3.5, y, z - 0.85], [x - 3.5, y, z - 0.85], '#8a5f33');
  }
  for (const rut of [-1.7, 1.7]) { // wheel ruts converging to horizon
    const rutPts = [];
    for (let z = 14; z >= -80; z -= 8) rutPts.push([roadX(z) + rut, roadY(z, uplift) + 0.1, z]);
    ribbon(rutPts, 0.55, '#7c542c', null);
  }
  if (state.forkNear) {
    // FORD branch: cyan-edged, dropping left into the water
    const fordPts = [];
    for (let i = 0; i <= 6; i++) {
      const f = i / 6, z = -18 - f * 34, x = roadX(-18) - f * f * 20;
      fordPts.push([x, Math.max(height(x, z), -0.55) + 0.1, z]);
    }
    ribbon(fordPts, 4.6, '#7c6a4a', '#4db6c4');
    // RIDGE branch: pale-edged, climbing right
    const ridgePts = [];
    for (let i = 0; i <= 7; i++) {
      const f = i / 7, z = -20 - f * 58, x = roadX(-20) + f * f * 30;
      ridgePts.push([x, height(x, z) + 0.12, z]);
    }
    ribbon(ridgePts, 4.6, '#9a7c50', '#e8e2d2');
    // fork signpost with three pennants
    const fx = roadX(-19) + 4.6, fz = -19, fy = height(fx, fz);
    b.cyl(fx, fy, fz, 0.14, 4.4, '#5a3d22', 6);
    b.shadow(fx, fy + 0.05, fz, 0.5, 0.4);
    [['#e8b44d', 4.1], ['#4db6c4', 3.55], ['#e2543a', 3.0]].forEach(([c, hy]) => {
      b.tri([fx, fy + hy, fz], [fx + 1.9, fy + hy - 0.28, fz], [fx, fy + hy - 0.56, fz], c, 1.2);
    });
  }

  // ---- lantern-post ladder along the road (perspective proof) ----
  for (let z = -6 - scroll; z > -118; z -= 12) {
    for (const side of [-1, 1]) {
      const x = roadX(z) + side * 4.4, y = Math.max(height(x, z), roadY(z, uplift) - 0.4);
      b.cyl(x, y, z, 0.13, 4.6, '#4c3420', 6);
      b.sphere(x, y + 4.85, z, 0.42, '#ffd98a', 7);
      b.cone(x, y + 5.15, z, 0.62, 0.55, '#c2543a', 7);
      b.shadow(x, y + 0.06, z, 0.35, 2.6);
      // pennant in fork colours on near posts
      if (z > -40) b.tri([x, y + 4.35, z], [x + side * 1.5, y + 4.05, z], [x, y + 3.75, z],
                         side < 0 ? '#4db6c4' : '#e8b44d', 1.2);
    }
  }

  // ---- scatter: trees, rocks, tents, ruins (seeded, recycled) ----
  const rnd = seeded(1234);
  const progress = state.sled.y * 0.045;
  for (let i = 0; i < 150; i++) {
    const gx = (rnd() - 0.5) * 175;
    let gz = -((rnd() * 150 + progress) % 150) + 8;
    if (Math.abs(gx - roadX(gz)) < 7) continue;
    const gy = height(gx, gz);
    if (gy < -0.5) continue;
    const kind = rnd();
    if (kind < 0.52) { // pine / acacia tree
      const s = 0.8 + rnd() * 1.1;
      b.cyl(gx, gy, gz, 0.16 * s, 1.6 * s, '#5a3d22', 5);
      b.cone(gx, gy + 1.3 * s, gz, 1.5 * s, 2.9 * s, rnd() > 0.4 ? '#4e7d3a' : '#6fa254', 7, rnd() * 3);
      b.cone(gx, gy + 2.6 * s, gz, 1.0 * s, 2.1 * s, '#5d9047', 7, rnd() * 3);
      b.shadow(gx, gy + 0.05, gz, 1.1 * s, 0.7 * s);
    } else if (kind < 0.72) { // rock
      const s = 0.5 + rnd() * 1.3;
      b.cone(gx, gy - 0.2, gz, s, s * (0.9 + rnd()), rnd() > 0.5 ? '#9a8a76' : '#b09a7c', 6, rnd() * 3);
      b.shadow(gx, gy + 0.04, gz, s * 0.9, s * 0.55);
    } else if (kind < 0.88) { // grass tuft / reed clump
      for (let k = 0; k < 4; k++)
        b.cone(gx + (rnd() - 0.5) * 1.4, gy, gz + (rnd() - 0.5) * 1.4, 0.3, 1 + rnd() * 1.1,
               rnd() > 0.5 ? '#8aa653' : '#c9b45e', 5);
    } else { // waystone shrine post
      b.box(gx, gy + 0.9, gz, 0.55, 1.9, 0.55, '#cfc4ae', rnd());
      b.sphere(gx, gy + 2.05, gz, 0.3, '#ffd98a', 6);
      b.shadow(gx, gy + 0.05, gz, 0.45, 0.35);
    }
  }
  // tent camp on the plateau front edge + at its foot
  const campRnd = seeded(77);
  for (let i = 0; i < 13; i++) {
    const a = campRnd() * Math.PI * 2, r = 4 + campRnd() * 13;
    const tx = 7 + Math.cos(a) * r * 1.5, tz = -88 + Math.sin(a) * r * 0.75;
    const ty = height(tx, tz);
    if (ty < 3) continue;
    b.tent(tx, ty, tz, 1.5 + campRnd() * 0.9, ['#f0e2c4', '#e2543a', '#4db6c4', '#e8b44d'][i % 4], campRnd() * 3);
    b.shadow(tx, ty + 0.05, tz, 1.6, 1.0);
  }
  for (let i = 0; i < 7; i++) {
    const tx = -14 + campRnd() * 30, tz = -58 - campRnd() * 10;
    if (Math.abs(tx - roadX(tz)) < 6) continue;
    const ty = height(tx, tz);
    b.tent(tx, ty, tz, 1.4 + campRnd() * 0.8, ['#f0e2c4', '#c97b4a', '#7fa653'][i % 3], campRnd() * 3);
    b.shadow(tx, ty + 0.05, tz, 1.5, 0.95);
  }
  // caravan carts mid-distance right
  for (let i = 0; i < 3; i++) {
    const cx = 17 + i * 5.5, cz = -44 - i * 7, cy = height(cx, cz);
    b.box(cx, cy + 1.0, cz, 2.6, 1.3, 1.7, '#a9763f', 0.5);
    b.tent(cx, cy + 1.6, cz, 1.25, '#f0e2c4', 0.5);
    b.cyl(cx - 0.9, cy, cz + 0.95, 0.55, 0.18, '#4c3420', 8);
    b.cyl(cx + 0.9, cy, cz + 0.95, 0.55, 0.18, '#4c3420', 8);
    b.shadow(cx, cy + 0.05, cz, 1.7, 1.0);
  }
  // ruin arch left-mid
  const archX = -34, archZ = -62, archY = height(archX, archZ);
  b.box(archX - 2.4, archY + 2.6, archZ, 1.1, 5.2, 1.1, '#cfc4ae');
  b.box(archX + 2.4, archY + 2.6, archZ, 1.1, 5.2, 1.1, '#bfb298');
  b.box(archX, archY + 5.5, archZ, 6.4, 1.0, 1.2, '#d8cbb2');
  b.shadow(archX, archY + 0.05, archZ, 3.4, 1.0);

  // ---- beacon towers at three depths + Lastlight silhouette ----
  const platY = height(7, -92);
  beaconTower(b, 7, platY, -92, 18, uplift >= 0.98 || !!crankB?.lit);
  if (crankB && crankB.crank > 0 && !crankB.lit) b.cyl(7, platY + 16.5, -92, 0.55, 12, '#ffdf9e', 6);
  beaconTower(b, -42, height(-42, -118), -118, 15, true);
  beaconTower(b, 33, height(33, -96), -96, 16, false);
  beaconTower(b, -36, height(-36, -142), -142, 27, false, '#b8c4cf');
  beaconTower(b, 58, height(58, -138), -138, 16, true, '#c4cdd6');

  // ---- hero + Vessa ----
  const dusk = state.phase === 'dusk';
  const heroX = dusk ? -0.5 : -4.4 + steer * 1.6;
  const heroZ = -8.2;
  const heroY = Math.max(height(heroX, heroZ), roadY(heroZ, uplift)) + 0.12 + Math.sin(t * 2.2) * 0.05;
  sled(b, heroX, heroY, heroZ, 1.22, '#f6e7c8', '#e2543a', '#b03a2a', 0.06 + steer * 0.1, t);
  const vessaZ = dusk ? -32 : -24;
  const vessaX = roadX(vessaZ) + 1.6;
  sled(b, vessaX, roadY(vessaZ, uplift) + 0.12, vessaZ, 0.8, '#e2543a', '#f6e7c8', '#3d4a5c', -0.05, t + 2);
  // dust trail behind Vessa
  for (let i = 0; i < 6; i++)
    b.sphere(vessaX - 1.5 - i * 1.3, roadY(vessaZ, uplift) + 0.5 + i * 0.22, vessaZ + 1.6 + i * 1.1,
             0.5 + i * 0.22, '#e0c898', 6);
  for (const [tx, tz, ts] of [[14.5, -14, 1.5], [18, -26, 1.25], [13, -34, 1.05], [-15, -30, 1.15]]) {
    const ty = height(tx, tz);
    b.cyl(tx, ty, tz, 0.2 * ts, 1.9 * ts, '#5a3d22', 5);
    b.cone(tx, ty + 1.5 * ts, tz, 1.8 * ts, 3.4 * ts, '#4e7d3a', 7, tx);
    b.cone(tx, ty + 3.1 * ts, tz, 1.2 * ts, 2.5 * ts, '#5d9047', 7, tz);
    b.shadow(tx, ty + 0.05, tz, 1.4 * ts, 0.85 * ts);
  }
  b.tent(15.5, height(15.5, -20), -20, 1.9, '#e2543a', 0.7);
  b.shadow(15.5, height(15.5, -20) + 0.05, -20, 2.0, 1.2);
  // foreground reeds cropped by frame edges (near-plane scale cue)
  const reedRnd = seeded(9);
  for (const sideX of [-10.5, 11.5]) {
    for (let i = 0; i < 16; i++) {
      const rx = sideX + (reedRnd() - 0.5) * 3.4, rz = -3.5 - reedRnd() * 6;
      const ry = height(rx, rz);
      b.cone(rx, ry, rz, 0.13, 2.6 + reedRnd() * 2.2, reedRnd() > 0.45 ? '#7fa653' : '#c9b45e', 5);
      if (reedRnd() > 0.6) b.sphere(rx, ry + 2.8 + reedRnd() * 1.6, rz, 0.17, '#8a5a34', 6);
    }
  }
  // gulls: small dark chevrons in the sky
  const gRnd = seeded(21);
  for (let i = 0; i < 10; i++) {
    const gx = -70 + gRnd() * 140, gy = 24 + gRnd() * 22, gz = -150 - gRnd() * 40, gs = 1.1 + gRnd();
    b.tri([gx - gs, gy, gz], [gx, gy + gs * 0.32, gz], [gx, gy - gs * 0.1, gz], '#3d4a5c', 0.7);
    b.tri([gx + gs, gy, gz], [gx, gy - gs * 0.1, gz], [gx, gy + gs * 0.32, gz], '#3d4a5c', 0.7);
  }

  // ---------- camera + draw ----------
  const camX = steer * 2.2 + Math.sin(t * 0.4) * 0.25;
  const camY = 5.8, camZ = 6.5;
  const lookX = 1.2 + steer * 3, lookY = 3.0, lookZ = -60;
  const fov = 58 * Math.PI / 180, aspect = w / h, near = 0.5, far = 420;
  const f = 1 / Math.tan(fov / 2);
  const P = new Float32Array(16);
  P[0] = f / aspect; P[5] = f; P[10] = (far + near) / (near - far); P[11] = -1;
  P[14] = 2 * far * near / (near - far);
  // lookAt
  let zx = camX - lookX, zy = camY - lookY, zz = camZ - lookZ;
  let zl = Math.hypot(zx, zy, zz); zx /= zl; zy /= zl; zz /= zl;
  let xx = zz * 0 - 0 * zy + (1 * zz - 0); // up(0,1,0) x z
  xx = 1 * zz - 0 * zy; let xy = 0 * zx - 0 * zz, xz = 0 * zy - 1 * zx;
  const xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  const V = new Float32Array(16);
  V[0] = xx; V[1] = yx; V[2] = zx; V[4] = xy; V[5] = yy; V[6] = zy;
  V[8] = xz; V[9] = yz; V[10] = zz;
  V[12] = -(xx * camX + xy * camY + xz * camZ);
  V[13] = -(yx * camX + yy * camY + yz * camZ);
  V[14] = -(zx * camX + zy * camY + zz * camZ);
  V[15] = 1;
  const MVP = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0; for (let k = 0; k < 4; k++) s += P[k * 4 + r] * V[c * 4 + k];
    MVP[c * 4 + r] = s;
  }

  gl.viewport(0, 0, glCanvas.width, glCanvas.height);
  const fog = hex(phase.fog);
  gl.clearColor(fog[0], fog[1], fog[2], 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.useProgram(prog);
  gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'uMVP'), false, MVP);
  gl.uniform3fv(gl.getUniformLocation(prog, 'uFogCol'), fog);
  gl.uniform2f(gl.getUniformLocation(prog, 'uFog'), phase.fogNear, phase.fogFar);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  const aCol = gl.getAttribLocation(prog, 'aCol');
  const aFogS = gl.getAttribLocation(prog, 'aFogS');
  const drawPass = (verts, alphaVal) => {
    if (!verts.length) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STREAM_DRAW);
    gl.enableVertexAttribArray(aPos); gl.enableVertexAttribArray(aCol); gl.enableVertexAttribArray(aFogS);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 28, 0);
    gl.vertexAttribPointer(aCol, 3, gl.FLOAT, false, 28, 12);
    gl.vertexAttribPointer(aFogS, 1, gl.FLOAT, false, 28, 24);
    gl.uniform1f(gl.getUniformLocation(prog, 'uAlpha'), alphaVal);
    gl.drawArrays(gl.TRIANGLES, 0, verts.length / 7);
  };
  gl.disable(gl.BLEND);
  drawPass(b.v, 1);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);
  drawPass(alpha.v, 0.78);
  gl.depthMask(true);

  ctx.drawImage(glCanvas, 0, 0, w, h);

  // ---- three in-world distance labels with leader dots ----
  const labels = [
    ['Glintwater toll · 2.0 km', 96, 210, 196, 258],
    ['Lastlight · 6.2 km', 300, 122, 340, 158],
    ['Ridgeend · 4.9 km', 548, 132, 612, 168],
  ];
  ctx.save();
  ctx.font = '800 19px Georgia, serif';
  for (const [text, lx, ly, dx, dy] of labels) {
    ctx.strokeStyle = 'rgba(244,236,216,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx + ctx.measureText(text).width / 2, ly + 8); ctx.lineTo(dx, dy); ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(dx, dy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = 'left';
    ctx.shadowColor = 'rgba(24,32,44,0.9)'; ctx.shadowBlur = 5;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, lx, ly);
  }
  ctx.restore();
  return true;
}
