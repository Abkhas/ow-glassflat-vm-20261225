// SPDX-License-Identifier: MIT
// beacons.js — 9 storm beacons, distinct silhouettes. Relighting is an
// in-world act: haul the lens crank, the light column rises, and the
// next dark beacon answers with a faint glint on the horizon, so
// landmarks pull you forward.
import { BEACONS } from './data.js';

export function makeBeacons() {
  return BEACONS.map((b) => ({ ...b, held: false, darkened: false, crank: 0 }));
}

export function litCount(beacons) {
  return beacons.filter((b) => b.lit).length;
}

export function nextDark(beacons, fromY) {
  const dark = beacons.filter((b) => !b.lit && !b.darkened);
  dark.sort((a, b) => Math.abs(a.y - fromY) - Math.abs(b.y - fromY));
  return dark[0] || null;
}

// Crank interaction: hold E beside a dark beacon; progress 0..1.
export function stepCrank(beacons, sled, holding, dt) {
  let active = null;
  for (const b of beacons) {
    const d = Math.hypot(b.x - sled.x, b.y - sled.y);
    if (!b.lit && !b.darkened && d < 130) {
      active = b;
      if (holding) {
        b.crank = Math.min(1, b.crank + dt / 2.4);
        if (b.crank >= 1) { b.lit = true; b.held = true; }
      }
    } else if (b.crank > 0 && !b.lit) {
      b.crank = Math.max(0, b.crank - dt * 0.2);
    }
  }
  return active;
}

export function gradeRun(beacons) {
  const lit = litCount(beacons);
  return {
    lit,
    won: lit >= 7,
    lines: beacons.map((b) => `${b.name} — ${b.lit ? 'LIT' : (b.darkened ? 'TAKEN BY STORM' : 'DARK')}`),
  };
}
