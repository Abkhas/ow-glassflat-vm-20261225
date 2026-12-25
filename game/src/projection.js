// SPDX-License-Identifier: MIT
// projection.js — oblique perspective: a continuous world projected so
// distance is shown by scale and haze, never labelled. The camera rides
// behind the sled, horizon in the upper third, ground converging to a
// vanishing area where beacons stand at three depths.

export function makeCamera() {
  return { x: 1150, y: 1050, heading: 0, horizon: 205, focal: 620, eye: 26 };
}

// Project a world point. heading 0 = north (+y deep). Returns screen
// position, depth ahead, and scale (pixels per world unit at that depth).
export function project(cam, wx, wy, w = 1024) {
  const dx = wx - cam.x;
  const dy = wy - cam.y;
  const sin = Math.sin(cam.heading);
  const cos = Math.cos(cam.heading);
  const side = dx * cos - dy * sin;
  const ahead = dx * sin + dy * cos;
  if (ahead < 6) return null;
  const scale = cam.focal / ahead;
  return {
    x: w / 2 + side * scale,
    y: cam.horizon + cam.eye * scale,
    ahead,
    scale,
  };
}

// Atmospheric haze: 0 near, 1 at the horizon. Far forms go pale, blue
// and low-contrast; near ground stays warm and saturated.
export function hazeAt(ahead) {
  return Math.min(1, Math.max(0, (ahead - 140) / 1500));
}

export function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export const HAZE = '#b8c4cf';

// Seeded jitter so brushwork is stable frame to frame.
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
