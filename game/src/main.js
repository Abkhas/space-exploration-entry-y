// THE ICE SEA — playable loop + deterministic shot mode.
// ?shot=1..4 renders one fixed frame (same state, same frame, every run).
// Without ?shot, the game plays: WASD thrust with drift, 1-7 select a
// leg, ENTER fly the priced leg, SPACE scan, R rescue GLIMMER, X refuse
// her, T thaw RIME, D dive (then 1-4 pick a depth ring, ENTER dive,
// ESC back to the map). R restarts after arrival or loss.
import { stateFor, START, LEGS, flyLeg, scan, rescue, refuseRescue, thaw, dive, eyeState, freezeState } from './state.js';
import { moon } from './korvan.js';
import { drawShot, drawShip, W, H } from './render.js';

const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = W; canvas.height = H;

if (shot >= 1 && shot <= 4) {
  const st = stateFor(shot);
  drawShot(ctx, shot, st);
  status.textContent =
    `THE ICE SEA — shot ${shot}: DAY ${st.days}, FUEL ${st.fuel}, HEAT ${st.heat}, OXYGEN ${st.oxygen}, CREW ${st.crew}/${st.crewMax}, DEPTH ${st.depth}M, VENTS ${st.vents}/${st.ventsMax}, MOONS ${st.moons}/${st.moonsMax}, SITES ${st.sites}/${st.sitesMax}, EYE ${st.eye}.`;
} else {
  play();
}

function play() {
  const start = moon('SVALA');
  const st = { ...START, mode: 'map', live: true, x: start.x, y: start.y + 60, vx: 0, vy: 0, sel: 0,
    eye: 'OPEN', freeze: 'rime', glimmer: 'blinking',
    log: ['RIME IS FROZEN. THE FREEZE TOOK IT BEFORE DAWN.', 'THE SLEEPER’S EYE IS OPEN. THE VENTS RUN HOT.'] };
  const keys = {};
  addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === 'Enter') doFly(st);
    if (e.key === ' ') { e.preventDefault(); doScan(st); }
    if (e.key.toLowerCase() === 'r') doRescue(st);
    if (e.key.toLowerCase() === 'x') doRefuse(st);
    if (e.key.toLowerCase() === 't') doThaw(st);
    if (e.key.toLowerCase() === 'd') doDiveMode(st);
    if (e.key === 'Escape') { if (st.mode === 'dive') { st.mode = 'map'; st.depthSel = 0; } }
    if (/^[1-7]$/.test(e.key)) {
      if (st.mode === 'dive') st.depthSel = Number(e.key) - 1;
      else st.sel = Number(e.key) - 1;
    }
  });
  addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const acc = 260;
    if (keys['w'] || keys['arrowup']) st.vy -= acc * dt;
    if (keys['s'] || keys['arrowdown']) st.vy += acc * dt;
    if (keys['a'] || keys['arrowleft']) st.vx -= acc * dt;
    if (keys['d'] || keys['arrowright']) st.vx += acc * dt;
    st.vx *= 0.985; st.vy *= 0.985; // drift: thrust fades, motion lingers
    st.x = Math.max(40, Math.min(W - 40, st.x + st.vx * dt));
    st.y = Math.max(60, Math.min(660, st.y + st.vy * dt));
    // the frame follows the mode: map, scan-flash, dive, or arrival.
    // The scan answer is a 2 s flash, NOT a mode: the scan used to lock
    // the game in mode 'scan' for 2 s, swallowing the dive/rescue/thaw
    // keys sent in that window and stalling the win path after L1.
    // Keys stay live through the flash; only the frame changes.
    const showingScan = st.scanUntil && now < st.scanUntil;
    const shotNo = showingScan ? 2 : st.mode === 'dive' ? 3 : (st.mode === 'arrival' || st.mode === 'lost') ? 4 : 1;
    st.eye = eyeState(st); st.freeze = freezeState(st);
    st.glimmer = st.rescued ? 'steady' : st.refused ? 'out' : 'blinking';
    drawShot(ctx, shotNo, st);
    // staged frames carry their own ship (st.ship); live play draws the
    // ship where the player steered it — never both at once.
    if (!st.ship && st.mode !== 'lost' && st.mode !== 'dive') {
      drawShip(ctx, st.x, st.y, Math.atan2(st.vy, st.vx) || -0.4, 1.15);
    }
    status.textContent = `DAY ${st.days}, FUEL ${st.fuel}, HULL ${st.hull}%, HEAT ${st.heat}, OXYGEN ${st.oxygen}, CREW ${st.crew}/${st.crewMax}, DEPTH ${st.depth}M, VENTS ${st.vents}/${st.ventsMax}, MOONS ${st.moons}/${st.moonsMax}, SITES ${st.sites}/${st.sitesMax}, EYE ${st.eye}${st.won ? ' — WON, THE SLEEPER WAKES' : ''}${st.lost ? ' — LOST, THE FREEZE TOOK SKADI' : ''}.`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function pushLog(st, lines) {
  st.log.push(...lines);
  if (st.log.length > 6) st.log = st.log.slice(-6);
}

function syncEye(st) {
  st.eye = eyeState(st); st.freeze = freezeState(st);
  st.glimmer = st.rescued ? 'steady' : st.refused ? 'out' : 'blinking';
}

function doFly(st) {
  if (st.mode === 'arrival' || st.mode === 'lost') return;
  if (st.mode !== 'map' && st.mode !== 'dive') return;
  if (st.mode === 'dive') { doDivePick(st); return; }
  const leg = LEGS[st.sel];
  if (!leg) return;
  const { st: next, log, refused } = flyLeg(st, leg.id);
  Object.assign(st, next);
  syncEye(st);
  pushLog(st, log);
  if (!refused) {
    const dest = moon(next.at);
    st.x = dest.x; st.y = dest.y + 60; st.vx = 0; st.vy = 0;
    st.sel = LEGS.findIndex((l) => l.from === next.at && (!l.shortcut || next.thawed));
    if (st.sel < 0) st.sel = 0;
    if (next.won) pushLog(st, [`WON AT FUEL ${next.fuel}/60 — THE SLEEPER WAKES.`]);
  }
}

function doScan(st) {
  if (st.mode !== 'map') return;
  const { st: next, log, found } = scan(st);
  Object.assign(st, next);
  syncEye(st);
  pushLog(st, log);
  if (found) st.scanUntil = performance.now() + 2000;
}

function doRescue(st) {
  if (st.mode === 'arrival' || st.mode === 'lost') {
    // R restarts after the run ends
    const start = moon('SVALA');
    Object.assign(st, { ...START, mode: 'map', x: start.x, y: start.y + 60, vx: 0, vy: 0, sel: 0,
      eye: 'OPEN', freeze: 'rime', glimmer: 'blinking', scanUntil: 0,
      log: ['RIME IS FROZEN. THE FREEZE TOOK IT BEFORE DAWN.', 'THE SLEEPER’S EYE IS OPEN. THE VENTS RUN HOT.'] });
    return;
  }
  if (st.mode !== 'map') return;
  const { st: next, log } = rescue(st);
  Object.assign(st, next);
  syncEye(st);
  pushLog(st, log);
}

function doRefuse(st) {
  if (st.mode !== 'map') return;
  const { st: next, log } = refuseRescue(st);
  Object.assign(st, next);
  syncEye(st);
  pushLog(st, log);
}

function doThaw(st) {
  if (st.mode !== 'map') return;
  const { st: next, log } = thaw(st);
  Object.assign(st, next);
  syncEye(st);
  pushLog(st, log);
}

function doDiveMode(st) {
  if (st.mode !== 'map') return;
  // only where a vent runs: BRINE, GLACE, TARN
  if (!['BRINE', 'GLACE', 'TARN'].includes(st.at)) {
    pushLog(st, [`NO VENT AT ${st.at} — DIVE AT BRINE, GLACE OR TARN.`]);
    return;
  }
  st.mode = 'dive'; st.depthSel = 0;
}

const DIVE_DEPTHS = { BRINE: [400], GLACE: [900], TARN: [1400, 1900] };

function doDivePick(st) {
  const depths = DIVE_DEPTHS[st.at] || [];
  const depth = depths[st.depthSel || 0];
  if (!depth) return;
  // dive() in state.js guards against mode 'dive' (there it means "already
  // diving"), but live play IS in dive mode while the depth is picked — so
  // the call always refused and every dive silently failed. Drop to 'map'
  // for the call; the dive result carries mode 'map' back.
  st.mode = 'map';
  const { st: next, log } = dive(st, depth);
  Object.assign(st, next);
  syncEye(st);
  pushLog(st, log);
  st.mode = 'map'; st.depthSel = 0;
}
