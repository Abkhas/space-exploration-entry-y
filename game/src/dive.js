// THE DIVE — the second mode: the under-ice cutaway. SV AUGER's lamp in
// dark water, a glowing vent garden, the depth ladder as descending rings
// (400 / 900 / 1,400 / 1,900), the big PRESSURE gauge, OXYGEN burning, a
// drifting ice shard. One clear job: the geometry of the cutaway, so the
// dive shot and live dive play draw the same water.
import { DEPTHS } from './state.js';

// The cutaway frame: ice ceiling at the top, open water, the vent garden
// on the sea floor. The ship hangs in the water column at its depth.
export const CUTAWAY = {
  iceTop: 120, floor: 640, left: 60, right: 1220,
  ship: { x: 430, y: 330 },
  vents: [
    { x: 300, y: 600, r: 46, depth: 400 },
    { x: 640, y: 615, r: 58, depth: 900 },
    { x: 950, y: 600, r: 52, depth: 1400 },
    { x: 1150, y: 585, r: 40, depth: 1900 },
  ],
  shard: { x: 820, y: 260, r: 26, angle: 0.6 },
  lamp: { x: 430, y: 330, len: 260, spread: 0.5 },
};

// The depth ladder as descending rings down the right side: each ring is a
// depth the ship can reach; the dived ones glow, the current one burns.
export const LADDER = DEPTHS.map((d, i) => ({
  depth: d.depth, pressure: d.pressure, heat: d.heat,
  x: 1120, y: 250 + i * 95, r: 34,
}));

// The big PRESSURE gauge: a ring gauge on the left of the cutaway.
export const PRESSURE_GAUGE = { x: 170, y: 340, r: 78 };

// Which depths are diveable from the moon the ship is at.
export function diveableDepths(at) {
  return DEPTHS.filter((d) => d.moon === at).map((d) => d.depth);
}

// The OXYGEN burn for a dive, by depth — the price of going deeper.
export function oxygenFor(depth) {
  const rung = DEPTHS.find((d) => d.depth === depth);
  return rung ? rung.oxygen : 0;
}

// PRESSURE at a depth, and whether the strain check bites (>=85%).
export function pressureFor(depth) {
  const rung = DEPTHS.find((d) => d.depth === depth);
  if (!rung) return { pressure: 0, strain: false };
  return { pressure: rung.pressure, strain: rung.pressure >= 85 };
}
