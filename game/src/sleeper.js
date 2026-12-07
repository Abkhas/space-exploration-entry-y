// THE SLEEPER — the face. She sleeps beneath SKADI's ice; her EYE glows
// green-gold through the ocean crack, a disc, never a dot. The eye is a
// clock and a mechanic: OPEN doubles dive HEAT, CLOSED lets the Freeze
// advance, and the arrival WAKES her — the only thing that stops the
// Freeze. THE FREEZE is the cold front that moves across the moons: it
// took RIME before the run, closes on NIVARA, is AT NIVARA, and stops at
// SKADI's crack when she wakes.
import { MOONS, KORVAN } from './korvan.js';

// The crack runs across SKADI like a lit seam; the eye sits in it.
export const CRACK = { x0: 1085, y0: 545, x1: 1225, y1: 655 };
export const EYE = { x: 1155, y: 600, r: 62 }; // 124 px wide at 1280 — a disc, never a dot

// Where the Freeze front sits on the map, by state.
export function freezeLabel(st) {
  if (st.freeze === 'rime') return { x: 790, y: 630, text: 'THE FREEZE TOOK RIME' };
  if (st.freeze === 'closing') return { x: 950, y: 465, text: 'THE FREEZE CLOSES ON NIVARA' };
  if (st.freeze === 'nivara') return { x: 950, y: 465, text: 'THE FREEZE IS AT NIVARA' };
  return { x: 1155, y: 700, text: 'THE FREEZE STOPS AT THE CRACK' };
}

// Moons the Freeze has dimmed: RIME always; NIVARA once the front is AT it.
export function moonFrozen(name, st) {
  if (name === 'RIME') return !st.thawed;
  if (name === 'NIVARA') return st.freeze === 'nivara';
  return false;
}

// The eye's lid: OPEN is a full disc, CLOSING is half-lidded, CLOSED is a
// dark slit, WIDE (arrival) is a full disc with a blazing halo.
export function eyeLid(st) {
  if (st.mode === 'arrival' || st.won) return 'WIDE';
  if (st.eye === 'OPEN') return 'OPEN';
  if (st.eye === 'CLOSING') return 'CLOSING';
  return 'CLOSED';
}

// DSV GLIMMER's light at GLACE: blinking while she begs, steady after the
// rescue, OUT forever after a refusal.
export function glimmerLight(st) {
  if (st.rescued) return 'steady';
  if (st.refused) return 'out';
  return 'blinking';
}

// The giant's bands: violet-rose, never teal, never amber.
export const KORVAN_BANDS = [
  ['#e8a7c8', 0.98], ['#c98bb8', 0.86], ['#a86ba8', 0.74], ['#8f5a9e', 0.62],
  ['#d98fb8', 0.50], ['#b87aa8', 0.38], ['#96689c', 0.26], ['#e8b7d0', 0.14],
];
export { KORVAN };
export { MOONS };
