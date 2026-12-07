// KORVAN — the ringed giant, its seven moons, and the priced orbital
// arcs between them. One source of truth for every moon's place on the
// map, so the cover, the scan, the dive inset and the arrival all agree.
// No DOM here: render.js draws what this file places.
import { LEGS, legCost } from './state.js';

// The seven moons of KORVAN. RIME is already frozen solid — the Freeze
// took it before the run. SKADI is the destination: the Sleeper sleeps
// beneath its ice.
export const MOONS = {
  SVALA:  { x: 560, y: 140, r: 24, tint: '#cfe8ff', glow: '#9fd0ff', label: 'SVALA', sub: 'START' },
  BRINE:  { x: 730, y: 220, r: 28, tint: '#dff3ff', glow: '#8fd8ff', label: 'BRINE', sub: 'VENT 400M' },
  GLACE:  { x: 900, y: 150, r: 26, tint: '#e8f6ff', glow: '#a8e0ff', label: 'GLACE', sub: 'VENT 900M' },
  TARN:   { x: 1030, y: 300, r: 28, tint: '#d8ecff', glow: '#8fc8ff', label: 'TARN', sub: 'VENT 1,400M' },
  NIVARA: { x: 1100, y: 440, r: 26, tint: '#e2f0ff', glow: '#9cc8ff', label: 'NIVARA', sub: 'THAW RIME' },
  RIME:   { x: 920, y: 580, r: 24, tint: '#8b98a8', glow: '#5d6b7d', label: 'RIME', sub: 'FROZEN' },
  SKADI:  { x: 1150, y: 600, r: 85, tint: '#eaf7ff', glow: '#7fe8c8', label: 'SKADI', sub: 'THE SLEEPER' },
};

export const KORVAN = { x: 290, y: 270, r: 175, ringRx: 305, ringRy: 72, tilt: -0.32 };

// Each leg's arc: a quadratic curve from moon to moon, with its price
// printed on the arc itself. The frozen shortcut arcs are drawn dashed
// until the thaw relights them.
export const ARCS = [
  { id: 'L1', from: 'SVALA', to: 'BRINE', c: [640, 128] },
  { id: 'L2', from: 'BRINE', to: 'GLACE', c: [815, 132] },
  { id: 'L3', from: 'GLACE', to: 'TARN', c: [990, 190] },
  { id: 'L4', from: 'TARN', to: 'NIVARA', c: [1112, 352] },
  { id: 'L5', from: 'NIVARA', to: 'SKADI', c: [1230, 500] },
  { id: 'S1', from: 'NIVARA', to: 'RIME', c: [990, 522], shortcut: true },
  { id: 'S2', from: 'RIME', to: 'SKADI', c: [1035, 622], shortcut: true },
];

export function moon(name) { return MOONS[name]; }

// Midpoint of a quadratic bezier: where the price sits on the arc.
export function arcMid(arc) {
  const a = MOONS[arc.from], b = MOONS[arc.to], c = arc.c;
  return { x: 0.25 * a.x + 0.5 * c[0] + 0.25 * b.x, y: 0.25 * a.y + 0.5 * c[1] + 0.25 * b.y };
}

// The price the arc shows on the map: the live cost, or the repriced one
// after the sonar / the vent chart — with the old price struck through.
export function arcPrice(arc, st) {
  const leg = LEGS.find((l) => l.id === arc.id);
  const cost = legCost(leg, st);
  return { cost, base: leg.base, repriced: cost !== leg.base };
}

// Which legs the ship has already flown (solid bright) vs still to fly.
export function arcFlown(arc, st) {
  const leg = LEGS.find((l) => l.id === arc.id);
  return leg.n <= st.leg;
}
