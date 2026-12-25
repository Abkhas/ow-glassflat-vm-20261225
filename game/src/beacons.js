// SPDX-License-Identifier: MIT
// beacons.js — 9 storm beacons, distinct silhouettes, each anchoring
// a district of the flat. Relighting is an in-world act with a
// permanent consequence: haul the lens crank and the district rises
// with the light column — cliff face growing, green flooding out,
// routes repricing — until at full crank the plateau stands tens of
// metres over the pan for good. Abandon the crank and the ground
// sinks back toward its sunken basin. The next dark beacon answers
// with a faint glint on the horizon, so landmarks pull you forward.
import { BEACONS, DISTRICTS } from './data.js';

export function makeBeacons() {
  return BEACONS.map((b) => ({
    ...b, held: false, darkened: false, crank: 0,
    uplift: b.lit ? 1 : 0,
  }));
}

export function litCount(beacons) {
  return beacons.filter((b) => b.lit).length;
}

export function raisedCount(beacons) {
  return beacons.filter((b) => b.lit && b.uplift >= 1).length;
}

export function nextDark(beacons, fromY) {
  const dark = beacons.filter((b) => !b.lit && !b.darkened);
  dark.sort((a, b) => Math.abs(a.y - fromY) - Math.abs(b.y - fromY));
  return dark[0] || null;
}

// Crank interaction: hold E beside a dark beacon; progress 0..1 is
// also the district's uplift fraction, so the ground moves exactly
// as fast as the runner hauls and no faster.
export function stepCrank(beacons, sled, holding, dt) {
  let active = null;
  for (const b of beacons) {
    const d = Math.hypot(b.x - sled.x, b.y - sled.y);
    if (!b.lit && !b.darkened && d < 130) {
      active = b;
      if (holding) {
        b.crank = Math.min(1, b.crank + dt / 2.4);
        b.uplift = b.crank;
        if (b.crank >= 1) { b.lit = true; b.held = true; b.uplift = 1; }
      }
    } else if (b.crank > 0 && !b.lit) {
      b.crank = Math.max(0, b.crank - dt * 0.2);
      b.uplift = b.crank;
    }
  }
  return active;
}

export function gradeRun(beacons) {
  const lit = litCount(beacons);
  return {
    lit,
    raised: raisedCount(beacons),
    won: lit >= 7,
    lines: beacons.map((b) => {
      const d = DISTRICTS[b.n - 1];
      return b.lit
        ? `${b.name} — LIT · district RAISED +${d.heightM} m`
        : b.darkened
          ? `${b.name} — TAKEN · sunken −12 m`
          : `${b.name} — DARK · district −12 m sunken`;
    }),
  };
}
