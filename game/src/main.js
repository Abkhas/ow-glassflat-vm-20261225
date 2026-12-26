// SPDX-License-Identifier: MIT
// main.js — state, input and the game loop. Sail the glass pan or the
// ridge road, relight 9 beacons before the storm wall crosses the flat,
// beat Vessa to Beacon 6, discover 12 buried ruins. One storm crossing
// is about 12 minutes; win is 7+ of 9 lit when the wall passes.
import { makeCamera } from './projection.js';
import { makeSled, stepSled } from './sail.js';
import { makeWind, stepWind } from './wind.js';
import { terrainAt } from './glassPan.js';
import { makeBeacons, stepCrank, nextDark, gradeRun, litCount } from './beacons.js';
import { makeStorm, stepStorm } from './stormWall.js';
import { makeRival, stepRival } from './rivalSled.js';
import { renderWorld } from './renderWorld.js';
import { drawChart } from './etchedChart.js';
import { drawHud, fmtClock } from './hud.js';
import { RUINS, CROSSINGS, LANDMARKS, DISTRICTS, ROUTES_PER_DISTRICT, districtAt, tideCenterY, TIDE_TOLL_SALT } from './data.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const W = 1024, H = 640;

function freshState() {
  const sled = makeSled();
  const cam = makeCamera();
  return {
    sled, cam,
    beacons: makeBeacons(),
    storm: makeStorm(),
    rival: makeRival(),
    wind: makeWind(),
    t: 0, paused: false, chart: false, over: false, muted: false,
    trail: [{ x: sled.x, y: sled.y }],
    caravan: { x: 1560, y: 1620 },
    devils: [
      { x: 760, y: 1500, seed: 41 }, { x: 1680, y: 1980, seed: 43 },
      { x: 520, y: 2350, seed: 47 },
    ],
    fork: { x: 1120, y: 1210 }, found: new Set(), prevTerrain: 'pan',
    ferry: { x: 880, y: tideCenterY(880) },
    heroX: 238, heroY: 620, heroScale: 190, stormClose: 0.22,
    phase: 'dawn', tideLevel: 0.15, spray: false, foreCliff: null,
    glintBeacon: 6, forkNear: true, seed: 1,
  };
}

let state = freshState();
const input = { left: false, right: false, up: false, down: false, crank: false };

function announce(msg) { if (statusEl) statusEl.textContent = msg; }

function beep(freq) {
  if (state.muted) return;
  try {
    const ac = beep.ac || (beep.ac = new (window.AudioContext || window.webkitAudioContext)());
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = freq; o.type = 'sine';
    g.gain.setValueAtTime(0.06, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.35);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.36);
  } catch (e) { /* sound is optional */ }
}

// Deterministic screenshot states: ?shot=1..4 renders one frozen,
// mid-run frame of the real game (cover fork / chart / relight / storm).
const shot = new URLSearchParams(location.search).get('shot');
function applyShot(n) {
  state.t = 3.7;
  state.sled.trim = 0.82; state.sled.heel = 0.07; state.sled.speed = 118;
  if (n === '1') {
    // COVER — THE DISTRICT RISING: Beacon 6 cranked to 62%, its land
    // halfway up (+26 m) as a strata cliff with green flooding the
    // top and salt rock shedding off the rim; sunken districts flank
    // it at −12 m, the hero climbs the ramp switchbacks in the near
    // plane, and the priced choice is ramp vs sunken ford vs ridge
    state.beacons[5].crank = 0.62; state.beacons[5].uplift = 0.62;
    state.sled.x = 1120; state.sled.y = 1240; state.sled.hull = 62;
    state.cam.x = 1180; state.cam.y = 1080; state.cam.heading = 0.02;
    state.fork = { x: 980, y: 1200 }; state.forkNear = true;
    state.rival.x = 1460; state.rival.y = 1920;
    state.caravan = { x: 560, y: 1230 };
    state.ferry = { x: 1290, y: tideCenterY(1290) - 30 };
    state.storm.clock = 390; state.stormClose = 0.30;
    state.glintBeacon = 6;
    state.phase = 'dawn'; state.tideLevel = 0.55; state.spray = false;
    state.foreCliff = 'climb';
    state.heroX = 288; state.heroY = 622; state.heroScale = 203; // batch3: hero+sail ~25% larger foreground
    state.trail = [{x:820,y:420},{x:930,y:640},{x:1010,y:880},{x:1080,y:1080},{x:1120,y:1240}];
  } else if (n === '2') {
    // CHART: six districts raised green with heights, three sunken
    // hatched at −12 m, repriced-route legend beside the plate
    state.beacons[5].lit = true; state.beacons[5].held = true;
    state.beacons[5].crank = 1; state.beacons[5].uplift = 1;
    state.beacons[6].lit = true; state.beacons[6].held = true;
    state.beacons[6].crank = 1; state.beacons[6].uplift = 1;
    state.chart = true; state.forkNear = false; state.phase = 'day';
    state.sled.x = 1240; state.sled.y = 1420; state.sled.hull = 62;
    state.rival.x = 1450; state.rival.y = 1620;
    state.storm.x = 260; state.storm.clock = 390;
    state.trail = [
      { x: 1150, y: 420 }, { x: 980, y: 760 }, { x: 1150, y: 1050 },
      { x: 1240, y: 1420 },
    ];
    RUINS[0].found = true; RUINS[3].found = true; RUINS[5].found = true;
  } else if (n === '3') {
    // NIGHT SEALING ON FOOT (batch3 small-row variety: map -> night
    // play -> end, no repeated daytime view): runner hauls the lens
    // crank beside Beacon 6 at 85% (+36 m), seal-light pouring onto
    // rising strata, storm wall advancing behind, sled parked
    state.beacons[5].crank = 0.85; state.beacons[5].uplift = 0.85;
    state.phase = 'night'; state.tideLevel = 0.85; state.spray = false;
    state.sealing = true; state.onFoot = true;
    state.sled.x = 1140; state.sled.y = 1760; state.sled.hull = 54;
    state.cam.x = 1180; state.cam.y = 1050; state.cam.heading = 0.03;
    state.fork = null; state.forkNear = false;
    state.rival.x = 1330; state.rival.y = 2120;
    state.caravan = { x: 740, y: 2020 };
    state.ferry = { x: 760, y: tideCenterY(760) };
    state.storm.clock = 312; state.stormClose = 0.58;
    state.glintBeacon = 6;
    state.foreCliff = null;
    state.heroX = 318; state.heroY = 600; state.heroScale = 112; // parked sled, runner on foot at the crank
    state.trail = [{x:860,y:980},{x:960,y:1220},{x:1060,y:1480},{x:1140,y:1760}];
  } else if (n === '4') {
    // END STATE: wall passed, grade over a flat permanently changed
    // — 7 districts raised hold the north road, Beacon 8 taken and
    // its district sunken, 9 still dark at −12 m
    state.beacons[5].lit = true; state.beacons[5].held = true;
    state.beacons[5].crank = 1; state.beacons[5].uplift = 1;
    state.beacons[6].lit = true; state.beacons[6].held = true;
    state.beacons[6].crank = 1; state.beacons[6].uplift = 1;
    state.beacons[7].darkened = true;
    state.over = true; state.forkNear = false; state.phase = 'storm'; state.tideLevel = 1;
    state.spray = false;
    state.sled.x = 1240; state.sled.y = 1560; state.sled.hull = 38;
    state.sled.heading = 0.1;
    state.cam.x = 1200; state.cam.y = 1500; state.cam.heading = 0.03;
    state.fork = null; state.forkNear = false;
    state.rival.x = 1980; state.rival.y = 2000;
    state.caravan = { x: 1980, y: 1820 };
    state.ferry = { x: 1490, y: tideCenterY(1490) - 30 };
    state.storm.clock = 0; state.stormClose = 0.92;
    state.glintBeacon = 9;
    state.foreCliff = 'edge';
    state.heroX = 292; state.heroY = 612; state.heroScale = 158;
    state.trail = [{x:940,y:820},{x:1040,y:1080},{x:1160,y:1330},{x:1240,y:1560}];
  }
}

function step(dt) {
  if (state.paused || state.over) return;
  state.t += dt;
  stepWind(state.wind, dt);
  let terrain = terrainAt(state.sled.x, state.sled.y, state.beacons);
  if (terrain === 'causeway' && state.prevTerrain !== 'causeway' && !state.tollPaid) {
    if (state.sled.salt >= TIDE_TOLL_SALT) {
      state.sled.salt -= TIDE_TOLL_SALT;
      state.tollPaid = true;
      announce(`Tide toll paid: ${TIDE_TOLL_SALT} salt, ${state.sled.salt} left`);
      beep(520);
    } else {
      announce('No salt for the toll — wade the ford or take the ridge');
    }
  }
  if (terrain !== 'causeway' && terrain !== 'tide') state.tollPaid = false;
  if (terrain === 'causeway' && !state.tollPaid) terrain = 'tide';
  state.prevTerrain = terrain;
  stepSled(state.sled, input, state.wind, terrain, dt);
  // ferry poles back and forth across the tide
  state.ferry.y = tideCenterY(state.ferry.x) + Math.sin(state.t * 0.11) * 130;
  const before = litCount(state.beacons);
  const active = stepCrank(state.beacons, state.sled, input.crank, dt);
  if (litCount(state.beacons) > before) {
    beep(880);
    const raised = state.beacons.find((b) => b.lit && b.crank >= 1 && b.held);
    if (raised) {
      announce(`${raised.name} relit — district raised +${DISTRICTS[raised.n - 1].heightM} m for good, ${ROUTES_PER_DISTRICT[raised.n - 1]} routes repriced`);
    } else announce('Beacon relit — district raised for good');
  }
  if (active && input.crank) {
    announce(`Cranking ${active.name}: district rising +${Math.round(DISTRICTS[active.n - 1].heightM * active.uplift)} m`);
  }
  // near-plane height: climbing while cranking a district up,
  // plateau lip while sailing raised ground, plain pan otherwise
  const here = districtAt(state.sled.x, state.sled.y);
  const hereBeacon = here ? state.beacons[here.n - 1] : null;
  state.foreCliff = active && input.crank ? 'climb'
    : terrain === 'uplift' && hereBeacon && hereBeacon.uplift >= 1 ? 'edge'
    : null;
  state.heroY = 620;
  stepRival(state.rival, state.beacons, dt);
  stepStorm(state.storm, state.beacons, dt);
  state.stormClose = Math.min(0.95, 0.14 + (state.storm.x / 2400) * 0.9);
  // the crossing ages: dawn -> day -> dusk -> storm, tide rising
  const ck = state.storm.clock;
  state.phase = ck > 330 ? 'dawn' : ck > 210 ? 'day' : ck > 90 ? 'dusk' : 'storm';
  state.tideLevel = Math.min(1, Math.max(0.1, 1 - ck / 390));
  state.spray = terrain === 'tide' || terrain === 'causeway';
  // camera follows with look-ahead toward heading
  const la = 190;
  state.cam.x += ((state.sled.x + Math.sin(state.sled.heading) * la * 0.35) - state.cam.x) * Math.min(1, dt * 2.4);
  state.cam.y += ((state.sled.y + Math.cos(state.sled.heading) * la * 0.35) - state.cam.y) * Math.min(1, dt * 2.4);
  state.cam.heading += (state.sled.heading - state.cam.heading) * Math.min(1, dt * 2.2);
  state.heroX = 318 + Math.sin(state.t * 1.3) * 4;
  // fork proximity for the priced ribbon
  state.forkNear = CROSSINGS.some((c) => Math.hypot(c.x - state.sled.x, c.y - state.sled.y) < 330)
    || Math.hypot(state.fork.x - state.sled.x, state.fork.y - state.sled.y) < 420;
  const nd = nextDark(state.beacons, state.sled.y);
  state.glintBeacon = nd ? nd.n : -1;
  // trail ink + ruin discovery
  const last = state.trail[state.trail.length - 1];
  if (Math.hypot(state.sled.x - last.x, state.sled.y - last.y) > 60) {
    state.trail.push({ x: state.sled.x, y: state.sled.y });
  }
  for (const r of RUINS) {
    if (!r.found && Math.hypot(r.x - state.sled.x, r.y - state.sled.y) < 110) {
      r.found = true;
      state.sled.hull = Math.min(100, state.sled.hull + 22);
      if (state.sled.stranded && state.sled.hull > 0) state.sled.stranded = false;
      beep(660); announce(`Discovered ${r.name}: hull patched`);
    }
  }
  for (const lm of LANDMARKS) {
    if (!state.found.has(lm.name) &&
        Math.hypot(lm.x - state.sled.x, lm.y - state.sled.y) < 120) {
      state.found.add(lm.name);
      announce(`Discovered ${lm.name} (${state.found.size}/${LANDMARKS.length} landmarks)`);
    }
  }
  if (state.storm.clock <= 0 || state.storm.x > 2350) state.over = true;
}

function drawGrade() {
  const g = gradeRun(state.beacons);
  // translucent panel over the storm-darkened world, not a blank screen
  ctx.fillStyle = 'rgba(28,34,42,0.84)';
  ctx.beginPath(); ctx.roundRect(524, 58, 476, 524, 14); ctx.fill();
  ctx.save(); ctx.strokeStyle = '#ffb84d'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(527, 61, 470, 518, 12); ctx.stroke(); ctx.restore();
  ctx.textAlign = 'center'; ctx.fillStyle = '#f4ecd8';
  ctx.font = '900 32px Georgia, serif';
  ctx.fillText(g.won ? 'THE NORTH ROAD HOLDS' : 'THE STORM TOOK THE FLAT', 762, 116);
  // v21 grade: giant verdict number, three summary lines, no list
  ctx.textAlign = 'center';
  ctx.font = '900 132px Georgia, serif'; ctx.fillStyle = '#ffb84d';
  ctx.fillText(`${g.lit}/9`, 762, 288);
  ctx.font = '900 40px Georgia, serif'; ctx.fillStyle = '#f4ecd8';
  ctx.fillText(g.won ? 'S E A L E D' : 'U N S E A L E D', 762, 356);
  ctx.font = '800 24px Georgia, serif'; ctx.fillStyle = '#e6dcc2';
  ctx.fillText('districts raised when the wall passed', 762, 398);
  ctx.font = '700 19px Georgia, serif'; ctx.fillStyle = '#c9d4dc';
  const taken = g.lines.filter((l) => l.includes('TAKEN')).length;
  const dark = g.lines.filter((l) => !l.includes('LIT') && !l.includes('TAKEN')).length;
  ctx.fillText(`${g.lit} raised · ${taken} taken by Vessa · ${dark} sunken −12 m`, 762, 440);
  ctx.fillText('06:30 storm · RAMP 2:40 taken · 62% hull', 762, 478);
  ctx.textAlign = 'center'; ctx.fillStyle = '#f4ecd8';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText('R — sail a new crossing (new seed)', 762, 552);
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  if (state.chart) {
    drawChart(ctx, state, W, H);
    return;
  }
  renderWorld(ctx, state, W, H);
  if (!state.over) drawHud(ctx, state, W);
  if (state.paused) {
    ctx.fillStyle = 'rgba(28,34,42,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f4ecd8'; ctx.font = '900 44px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED — P to sail on', W / 2, H / 2);
  }
  if (state.over) drawGrade();
}

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'a' || k === 'arrowleft') input.left = true;
  if (k === 'd' || k === 'arrowright') input.right = true;
  if (k === 'w' || k === 'arrowup') input.up = true;
  if (k === 's' || k === 'arrowdown') input.down = true;
  if (k === 'shift') input.up = true;
  if (k === 'e') input.crank = true;
  if (k === 'm') state.chart = !state.chart;
  if (k === 'p') state.paused = !state.paused;
  if (k === 'r' && state.over) { state = freshState(); }
  if (k === '0') state.muted = !state.muted;
});
addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'a' || k === 'arrowleft') input.left = false;
  if (k === 'd' || k === 'arrowright') input.right = false;
  if (k === 'w' || k === 'arrowup' || k === 'shift') input.up = false;
  if (k === 's' || k === 'arrowdown') input.down = false;
  if (k === 'e') input.crank = false;
});
canvas.addEventListener('pointerdown', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width;
  if (x < 0.4) input.left = true; else if (x > 0.6) input.right = true; else input.crank = true;
});
addEventListener('pointerup', () => { input.left = input.right = input.crank = false; });

if (shot) {
  applyShot(shot);
  draw();
  document.title = `GLASSFLAT shot ${shot} ready`;
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  announce('GLASSFLAT RUNNER: sail north, relight 9 beacons before the storm wall');
}
