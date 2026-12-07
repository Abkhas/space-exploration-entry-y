// THE ICE SEA — canvas renderer. One 1280x720 frame per shot, drawn from
// the reconciled state in state.js, so the four screenshots agree.
// Ice-white + glacier blue + aurora green-gold crack-light on deep
// indigo, a violet-rose banded giant: bright and legible, a place in one
// frame, not a chart. No panel, no table, no ledger anywhere: the 8
// systems live in the thin top strip (with the warmth ring around the crew
// icon), the costs live ON the orbital arcs, the log is bare lines on the
// map, and the pinch is printed on the ice.
import { MOONS, KORVAN, ARCS, arcMid, arcPrice, arcFlown } from './korvan.js';
import { CRACK, EYE, freezeLabel, moonFrozen, eyeLid, glimmerLight, KORVAN_BANDS } from './sleeper.js';
import { CUTAWAY, LADDER, PRESSURE_GAUGE } from './dive.js';
import { LEGS, legCost, pinchLine } from './state.js';

export const W = 1280, H = 720;
const FONT = '"ui-monospace", Menlo, Consolas, monospace';
const SERIF = 'Georgia, "Times New Roman", serif';
const ICE = '#eaf7ff', GLACIER = '#8fd8ff', AURORA = '#a8f0c8', GOLD = '#ffe9a8';

// Deterministic stars: the same sky every run.
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const stars = (() => {
  const rnd = mulberry32(20261207);
  const out = [];
  for (let i = 0; i < 220; i++) out.push({ x: rnd() * W, y: 50 + rnd() * (H - 50), r: rnd() * 1.5 + 0.4, a: 0.25 + rnd() * 0.6 });
  return out;
})();

function text(ctx, s, x, y, size = 13, color = ICE, bold = false, align = 'left', font = FONT) {
  ctx.font = `${bold ? '700 ' : ''}${size}px ${font}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}
function shadowText(ctx, s, x, y, size, color, bold, align, font) {
  ctx.save();
  ctx.shadowColor = 'rgba(4,6,24,0.9)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1;
  text(ctx, s, x, y, size, color, bold, align, font);
  ctx.restore();
}
function wrapLines(ctx, s, maxW, size) {
  ctx.font = `${size}px ${FONT}`;
  const words = s.split(' '); const out = []; let line = '';
  for (const wd of words) {
    const t = line ? line + ' ' + wd : wd;
    if (ctx.measureText(t).width > maxW && line) { out.push(line); line = wd; }
    else line = t;
  }
  if (line) out.push(line);
  return out;
}
function pill(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
}

function bg(ctx, deep = false) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (deep) { g.addColorStop(0, '#0a2038'); g.addColorStop(0.6, '#061426'); g.addColorStop(1, '#020a18'); }
  else { g.addColorStop(0, '#1c1448'); g.addColorStop(0.55, '#141038'); g.addColorStop(1, '#0c0a28'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (!deep) {
    for (const [x, y, r, c] of [[1080, 620, 300, 'rgba(168,240,200,0.05)'], [620, 120, 260, 'rgba(143,216,255,0.05)'], [200, 560, 240, 'rgba(232,167,200,0.05)']]) {
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  for (const s of stars) {
    ctx.globalAlpha = s.a; ctx.fillStyle = '#ffffff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}

// The thin top strip: all 8 systems, values changing across shots, plus
// HULL / DAYS / SITES. The warmth ring circles the crew icon: its arc is
// HEAT/18 — it burns down as HEAT is spent.
function hudStrip(ctx, st) {
  ctx.fillStyle = 'rgba(10,8,40,0.94)'; ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = 'rgba(168,240,200,0.55)'; ctx.fillRect(0, 46, W, 1);
  text(ctx, 'CAPT. YARA VOSS · SV AUGER', 16, 29, 12, '#c9b8f0', true);
  // warmth ring around the crew icon
  const rx = 318, ry = 23;
  ctx.save();
  ctx.strokeStyle = 'rgba(234,247,255,0.35)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(rx, ry, 12, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = AURORA; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(rx, ry, 12, -Math.PI / 2, -Math.PI / 2 + (st.heat / st.heatMax) * Math.PI * 2); ctx.stroke();
  ctx.fillStyle = ICE;
  ctx.beginPath(); ctx.arc(rx, ry, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  text(ctx, 'WARMTH', rx, 44, 7, '#9fb8d8', true, 'center');
  text(ctx, `CREW ${st.crew}/${st.crewMax}`, rx + 20, 29, 12, ICE, true);
  const figs = `FUEL ${st.fuel}/${st.fuelMax} · HEAT ${st.heat}/${st.heatMax} · OXY ${st.oxygen} · DEPTH ${st.depth.toLocaleString('en-US')}M · VENTS ${st.vents}/${st.ventsMax} · MOONS ${st.moons}/${st.moonsMax} · EYE ${st.eye} · HULL ${st.hull}% · DAYS ${st.days} · SITES ${st.sites}/${st.sitesMax}`;
  text(ctx, figs, W - 16, 29, 11, GOLD, true, 'right');
}

function titleBlock(ctx) {
  const g = ctx.createLinearGradient(700, 60, 1264, 60);
  g.addColorStop(0, '#a8f0c8'); g.addColorStop(1, '#ffe9a8');
  ctx.fillStyle = g;
  ctx.font = '700 46px ' + SERIF; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('THE ICE SEA', 1264, 104);
  text(ctx, 'THE SLEEPER BENEATH THE ICE OF KORVAN', 1264, 130, 15, '#c9b8f0', true, 'right');
}

function frameLabel(ctx, s) {
  text(ctx, s, 16, 84, 13, ICE, true);
}

// KORVAN: violet-rose banded giant, rings tilted, dominating the frame.
function drawKorvan(ctx) {
  const { x, y, r, ringRx, ringRy, tilt } = KORVAN;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(tilt);
  // ring, back half
  ctx.strokeStyle = 'rgba(232,183,208,0.45)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.ellipse(0, 0, ringRx, ringRy, 0, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(234,247,255,0.35)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, ringRx + 16, ringRy + 7, 0, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.restore();
  // planet body with bands
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#b87aa8'; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  KORVAN_BANDS.forEach(([c, f], i) => {
    ctx.fillStyle = c; ctx.globalAlpha = 0.85;
    const bh = r * 0.28;
    ctx.fillRect(x - r, y - r + i * bh * 0.9 - r * 0.12, r * 2, bh * (0.5 + (i % 3) * 0.22));
  });
  ctx.globalAlpha = 1;
  // limb light, upper-left
  const lg = ctx.createRadialGradient(x - r * 0.5, y - r * 0.55, r * 0.1, x, y, r * 1.1);
  lg.addColorStop(0, 'rgba(255,255,255,0.28)'); lg.addColorStop(0.5, 'rgba(255,255,255,0.05)'); lg.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = lg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
  // ring, front half
  ctx.save();
  ctx.translate(x, y); ctx.rotate(tilt);
  ctx.strokeStyle = 'rgba(232,183,208,0.85)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.ellipse(0, 0, ringRx, ringRy, 0, 0, Math.PI); ctx.stroke();
  ctx.strokeStyle = 'rgba(234,247,255,0.6)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, ringRx + 16, ringRy + 7, 0, 0, Math.PI); ctx.stroke();
  ctx.restore();
  text(ctx, 'KORVAN', x - r - 8, y + r + 26, 13, '#e8b7d0', true);
}

function drawMoon(ctx, name, st, big = false) {
  const m = MOONS[name];
  const frozen = moonFrozen(name, st);
  const r = big ? m.r * 1.0 : m.r;
  // glow halo
  const hg = ctx.createRadialGradient(m.x, m.y, r * 0.4, m.x, m.y, r * 2.2);
  hg.addColorStop(0, frozen ? 'rgba(139,152,168,0.18)' : 'rgba(168,240,200,0.14)');
  hg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hg; ctx.fillRect(m.x - r * 2.2, m.y - r * 2.2, r * 4.4, r * 4.4);
  // body
  const g = ctx.createRadialGradient(m.x - r * 0.35, m.y - r * 0.4, r * 0.1, m.x, m.y, r);
  if (frozen) { g.addColorStop(0, '#aab6c4'); g.addColorStop(1, '#5d6b7d'); }
  else { g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, m.tint); g.addColorStop(1, '#7fa8cc'); }
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(m.x, m.y, r, 0, Math.PI * 2); ctx.fill();
  // ice cracks on the lit moons
  if (!frozen) {
    ctx.strokeStyle = 'rgba(143,216,255,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(m.x - r * 0.7, m.y - r * 0.2); ctx.lineTo(m.x - r * 0.1, m.y + r * 0.1); ctx.lineTo(m.x + r * 0.5, m.y - r * 0.3);
    ctx.moveTo(m.x - r * 0.3, m.y + r * 0.5); ctx.lineTo(m.x + r * 0.2, m.y + r * 0.2);
    ctx.stroke();
  }
  if (frozen) {
    // frost speckle + strike
    ctx.fillStyle = 'rgba(234,247,255,0.5)';
    for (let i = 0; i < 8; i++) {
      const a = i * 0.8, rr = r * 0.55;
      ctx.fillRect(m.x + Math.cos(a) * rr, m.y + Math.sin(a) * rr, 2, 2);
    }
    ctx.strokeStyle = 'rgba(234,247,255,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(m.x - r - 6, m.y + r + 4); ctx.lineTo(m.x + r + 6, m.y - r - 4); ctx.stroke();
  }
  const labelColor = frozen ? '#8b98a8' : ICE;
  const ly = m.y + r + 18;
  shadowText(ctx, m.label, m.x, ly, 13, labelColor, true, 'center');
  text(ctx, m.sub, m.x, ly + 13, 9, frozen ? '#6d7b8d' : '#9fd0ff', false, 'center');
}

// The crack across SKADI + the Sleeper's EYE in it. `disc` is the eye
// disc radius in px (124 px wide on the map view — a disc, never a dot).
function drawSleeper(ctx, st, cx = EYE.x, cy = EYE.y, discR = EYE.r, crackScale = 1) {
  const lid = eyeLid(st);
  // crack: a lit seam across SKADI
  ctx.save();
  ctx.strokeStyle = lid === 'CLOSED' ? 'rgba(168,240,200,0.25)' : 'rgba(168,240,200,0.9)';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(168,240,200,0.9)'; ctx.shadowBlur = lid === 'WIDE' ? 26 : 14;
  ctx.lineWidth = 5 * crackScale;
  ctx.beginPath();
  const x0 = cx - 70 * crackScale, y0 = cy - 55 * crackScale, x1 = cx + 70 * crackScale, y1 = cy + 55 * crackScale;
  ctx.moveTo(x0, y0);
  ctx.lineTo(cx - 20 * crackScale, cy - 12 * crackScale);
  ctx.lineTo(cx + 25 * crackScale, cy + 8 * crackScale);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.5 * crackScale; ctx.strokeStyle = 'rgba(255,233,168,0.7)';
  ctx.beginPath();
  ctx.moveTo(cx - 45 * crackScale, cy + 30 * crackScale); ctx.lineTo(cx - 5 * crackScale, cy + 12 * crackScale);
  ctx.moveTo(cx + 40 * crackScale, cy - 32 * crackScale); ctx.lineTo(cx + 8 * crackScale, cy - 10 * crackScale);
  ctx.stroke();
  ctx.restore();
  // eye glow
  const glowR = discR * (lid === 'WIDE' ? 2.6 : 1.9);
  const gg = ctx.createRadialGradient(cx, cy, discR * 0.2, cx, cy, glowR);
  gg.addColorStop(0, lid === 'CLOSED' ? 'rgba(168,240,200,0.10)' : 'rgba(255,233,168,0.55)');
  gg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gg; ctx.fillRect(cx - glowR, cy - glowR, glowR * 2, glowR * 2);
  // eye disc
  if (lid === 'CLOSED') {
    ctx.strokeStyle = 'rgba(168,240,200,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - discR * 0.8, cy); ctx.lineTo(cx + discR * 0.8, cy); ctx.stroke();
    return;
  }
  const eg = ctx.createRadialGradient(cx - discR * 0.3, cy - discR * 0.3, discR * 0.1, cx, cy, discR);
  eg.addColorStop(0, '#fffbe8'); eg.addColorStop(0.45, '#ffe9a8'); eg.addColorStop(0.8, '#a8f0c8'); eg.addColorStop(1, '#4d9e78');
  ctx.fillStyle = eg;
  ctx.beginPath(); ctx.arc(cx, cy, discR, 0, Math.PI * 2); ctx.fill();
  // pupil: a vertical slit
  ctx.fillStyle = 'rgba(10,20,16,0.9)';
  ctx.beginPath(); ctx.ellipse(cx, cy, discR * 0.16, discR * 0.72, 0, 0, Math.PI * 2); ctx.fill();
  if (lid === 'CLOSING') {
    // the lid comes down: ice covers the top of the disc
    ctx.fillStyle = 'rgba(216,236,255,0.92)';
    ctx.beginPath(); ctx.arc(cx, cy, discR, Math.PI * 1.08, Math.PI * 1.92); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(143,216,255,0.6)';
    ctx.beginPath(); ctx.ellipse(cx, cy - discR * 0.42, discR * 0.95, discR * 0.28, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,251,232,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, discR, 0, Math.PI * 2); ctx.stroke();
}

// The Freeze front: cold dimming over the threatened moon + its label.
function drawFreeze(ctx, st) {
  const f = freezeLabel(st);
  if (st.freeze === 'rime') {
    ctx.fillStyle = 'rgba(120,160,200,0.16)';
    ctx.beginPath(); ctx.arc(MOONS.RIME.x, MOONS.RIME.y, 52, 0, Math.PI * 2); ctx.fill();
  } else if (st.freeze === 'closing') {
    ctx.strokeStyle = 'rgba(143,200,255,0.65)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(MOONS.NIVARA.x, MOONS.NIVARA.y, 58, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
    ctx.setLineDash([]);
  } else if (st.freeze === 'nivara') {
    ctx.fillStyle = 'rgba(120,160,200,0.30)';
    ctx.beginPath(); ctx.arc(MOONS.NIVARA.x, MOONS.NIVARA.y, 52, 0, Math.PI * 2); ctx.fill();
  }
  shadowText(ctx, f.text, f.x, f.y, 12, '#bcd8f0', true, 'center');
}

// DSV GLIMMER's light at GLACE.
function drawGlimmer(ctx, st) {
  const g = glimmerLight(st);
  const gx = MOONS.GLACE.x + 4, gy = MOONS.GLACE.y + MOONS.GLACE.r + 34;
  if (g === 'out') {
    ctx.fillStyle = '#5d6b7d';
    ctx.beginPath(); ctx.arc(gx, gy, 5, 0, Math.PI * 2); ctx.fill();
    shadowText(ctx, 'GLIMMER — DARK', gx, gy + 18, 10, '#8b98a8', true, 'center');
    return;
  }
  ctx.save();
  ctx.shadowColor = g === 'steady' ? 'rgba(168,240,200,0.9)' : 'rgba(255,233,168,0.95)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = g === 'steady' ? '#a8f0c8' : '#ffe9a8';
  ctx.beginPath(); ctx.arc(gx, gy, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = g === 'steady' ? '#a8f0c8' : '#ffe9a8'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(gx - 12, gy); ctx.lineTo(gx + 12, gy);
  ctx.moveTo(gx, gy - 12); ctx.lineTo(gx, gy + 12);
  ctx.stroke();
  shadowText(ctx, g === 'steady' ? 'DSV GLIMMER — SAFE' : 'DSV GLIMMER — TRAPPED 1,100M', gx, gy + 20, 10, g === 'steady' ? AURORA : GOLD, true, 'center');
}

// The priced arcs: costs live ON the orbital arcs, never in a table.
function drawArcs(ctx, st) {
  for (const arc of ARCS) {
    const a = MOONS[arc.from], b = MOONS[arc.to];
    const { cost, base, repriced } = arcPrice(arc, st);
    const flown = arcFlown(arc, st);
    const frozenArc = arc.shortcut && !st.thawed;
    ctx.save();
    ctx.lineCap = 'round';
    if (frozenArc) ctx.setLineDash([7, 7]);
    ctx.strokeStyle = frozenArc ? 'rgba(139,152,168,0.55)'
      : flown ? 'rgba(234,247,255,0.95)' : 'rgba(143,216,255,0.75)';
    ctx.lineWidth = flown ? 3.5 : 2.5;
    if (flown) { ctx.shadowColor = 'rgba(168,240,200,0.7)'; ctx.shadowBlur = 8; }
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(arc.c[0], arc.c[1], b.x, b.y);
    ctx.stroke();
    ctx.restore();
    // price pill on the arc
    const mid = arcMid(arc);
    const label = repriced ? `${base} → ${cost}` : `${cost}`;
    ctx.font = `700 13px ${FONT}`;
    const w = ctx.measureText(label).width + 16;
    pill(ctx, mid.x - w / 2, mid.y - 12, w, 22, frozenArc ? 'rgba(40,48,64,0.9)' : 'rgba(10,14,40,0.88)');
    ctx.strokeStyle = repriced ? AURORA : 'rgba(143,216,255,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(mid.x - w / 2, mid.y - 12, w, 22, 8); ctx.stroke();
    text(ctx, label, mid.x, mid.y + 4, 13, repriced ? AURORA : ICE, true, 'center');
  }
  if (!st.thawed) {
    const mid = arcMid(ARCS[5]);
    shadowText(ctx, 'THAW RIME — 6 HEAT', mid.x, mid.y + 34, 12, GOLD, true, 'center');
  }
}

// SV AUGER: a drill-ship — hull, auger bit at the bow, thrust plume.
export function drawShip(ctx, x, y, angle, scale = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle); ctx.scale(scale, scale);
  // thrust plume
  const pg = ctx.createLinearGradient(-34, 0, -62, 0);
  pg.addColorStop(0, 'rgba(255,233,168,0.95)'); pg.addColorStop(0.5, 'rgba(168,240,200,0.6)'); pg.addColorStop(1, 'rgba(168,240,200,0)');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.moveTo(-32, -5); ctx.lineTo(-64, 0); ctx.lineTo(-32, 5); ctx.closePath(); ctx.fill();
  // hull
  ctx.fillStyle = '#eaf7ff';
  ctx.beginPath();
  ctx.moveTo(34, 0); ctx.lineTo(18, -9); ctx.lineTo(-22, -9); ctx.lineTo(-32, -4); ctx.lineTo(-32, 4); ctx.lineTo(-22, 9); ctx.lineTo(18, 9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8fd8ff';
  ctx.fillRect(-14, -9, 26, 4);
  // auger bit: the drill cone at the bow
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(34, 0); ctx.lineTo(48, -6); ctx.lineTo(44, 0); ctx.lineTo(48, 6); ctx.lineTo(34, 0);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(48, 0, 2.5, 0, Math.PI * 2); ctx.fill();
  // windows
  ctx.fillStyle = '#141038';
  ctx.beginPath(); ctx.arc(8, -3, 2.2, 0, Math.PI * 2); ctx.arc(-2, -3, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function logLines(ctx, st, x = 16, y = 588, maxLines = 4) {
  st.log.slice(0, maxLines).forEach((line, i) => {
    shadowText(ctx, line, x, y + i * 19, 12, i === 0 ? ICE : '#c9d8f0', i === 0, 'left');
  });
}

function pinch(ctx, st) {
  const lines = wrapLines(ctx, pinchLine(st), 1060, 13);
  lines.forEach((line, i) => {
    shadowText(ctx, line, W / 2, 676 + i * 17, 13, GOLD, true, 'center');
  });
}

// ---- SHOT 1: the cover — the KORVAN system as a place ----
function shotCover(ctx, st) {
  bg(ctx);
  drawKorvan(ctx);
  drawArcs(ctx, st);
  for (const name of ['SVALA', 'BRINE', 'GLACE', 'TARN', 'NIVARA', 'RIME']) drawMoon(ctx, name, st);
  drawMoon(ctx, 'SKADI', st);
  drawSleeper(ctx, st);
  drawFreeze(ctx, st);
  drawGlimmer(ctx, st);
  if (st.ship) drawShip(ctx, st.ship.x, st.ship.y, st.ship.angle, 1.15);
  hudStrip(ctx, st);
  titleBlock(ctx);
  frameLabel(ctx, 'KORVAN SYSTEM — SEVEN MOONS');
  logLines(ctx, st, 16, 588);
  pinch(ctx, st);
}

// ---- SHOT 2: the scan at BRINE ----
function shotScan(ctx, st) {
  bg(ctx);
  drawKorvan(ctx);
  drawArcs(ctx, st);
  for (const name of ['SVALA', 'BRINE', 'GLACE', 'TARN', 'NIVARA', 'RIME']) drawMoon(ctx, name, st);
  drawMoon(ctx, 'SKADI', st);
  drawSleeper(ctx, st);
  drawFreeze(ctx, st);
  drawGlimmer(ctx, st);
  // sonar rings on BRINE
  const b = MOONS.BRINE;
  for (let i = 1; i <= 3; i++) {
    ctx.save();
    ctx.strokeStyle = `rgba(143,216,255,${0.85 - i * 0.2})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r + i * 22, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // the answer plate
  const plate = 'A VENT AT 400M — THE NEXT LEG COSTS HALF';
  ctx.font = `700 15px ${FONT}`;
  const pw = ctx.measureText(plate).width + 28;
  pill(ctx, b.x - pw / 2, b.y + 78, pw, 30, 'rgba(10,14,40,0.92)');
  ctx.strokeStyle = AURORA; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(b.x - pw / 2, b.y + 78, pw, 30, 8); ctx.stroke();
  shadowText(ctx, plate, b.x, b.y + 98, 15, AURORA, true, 'center');
  if (st.ship) drawShip(ctx, st.ship.x, st.ship.y, st.ship.angle, 1.15);
  hudStrip(ctx, st);
  titleBlock(ctx);
  frameLabel(ctx, 'KORVAN SYSTEM — SEVEN MOONS');
  logLines(ctx, st, 16, 588);
  pinch(ctx, st);
}

// ---- SHOT 3: the dive — the second mode, under the ice at TARN ----
function shotDive(ctx, st) {
  bg(ctx, true);
  // ice ceiling
  const ig = ctx.createLinearGradient(0, 46, 0, 150);
  ig.addColorStop(0, '#d8ecff'); ig.addColorStop(1, 'rgba(143,216,255,0.15)');
  ctx.fillStyle = ig; ctx.fillRect(0, 46, W, 104);
  ctx.strokeStyle = 'rgba(234,247,255,0.8)'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(120, 150); ctx.lineTo(300, 132); ctx.lineTo(520, 148); ctx.lineTo(760, 130); ctx.lineTo(980, 146); ctx.lineTo(1220, 134);
  ctx.stroke();
  ctx.fillStyle = 'rgba(234,247,255,0.55)';
  ctx.beginPath(); ctx.moveTo(300, 132); ctx.lineTo(330, 150); ctx.lineTo(360, 134); ctx.closePath(); ctx.fill();
  // vent garden on the sea floor
  ctx.fillStyle = '#0a2a44'; ctx.fillRect(0, 640, W, 80);
  for (const v of CUTAWAY.vents) {
    const vg = ctx.createRadialGradient(v.x, v.y, 4, v.x, v.y, v.r * 2.4);
    vg.addColorStop(0, 'rgba(168,240,200,0.5)'); vg.addColorStop(0.5, 'rgba(255,233,168,0.18)'); vg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = vg; ctx.fillRect(v.x - v.r * 2.4, v.y - v.r * 2.4, v.r * 4.8, v.r * 4.8);
    ctx.fillStyle = '#a8f0c8';
    ctx.beginPath();
    ctx.moveTo(v.x - v.r, v.y + 8);
    ctx.quadraticCurveTo(v.x - v.r * 0.5, v.y - v.r * 0.9, v.x, v.y - v.r * 0.4);
    ctx.quadraticCurveTo(v.x + v.r * 0.5, v.y - v.r, v.x + v.r, v.y + 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(v.x, v.y - v.r * 0.35, 4, 0, Math.PI * 2); ctx.fill();
  }
  // bubbles rising
  ctx.fillStyle = 'rgba(234,247,255,0.6)';
  for (let i = 0; i < 14; i++) {
    const bx = 280 + i * 62 + ((i * 37) % 23), by = 560 - ((i * 53) % 300);
    ctx.beginPath(); ctx.arc(bx, by, 2 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
  // the ship's lamp in dark water
  const s = CUTAWAY.ship;
  const lg = ctx.createLinearGradient(s.x, s.y, s.x + 260, s.y + 130);
  lg.addColorStop(0, 'rgba(255,233,168,0.35)'); lg.addColorStop(1, 'rgba(255,233,168,0)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.moveTo(s.x + 20, s.y - 8); ctx.lineTo(s.x + 280, s.y + 60); ctx.lineTo(s.x + 280, s.y + 170); ctx.lineTo(s.x + 20, s.y + 8); ctx.closePath(); ctx.fill();
  // drifting ice shard
  const sh = CUTAWAY.shard;
  ctx.save(); ctx.translate(sh.x, sh.y); ctx.rotate(sh.angle);
  ctx.fillStyle = 'rgba(216,236,255,0.85)';
  ctx.beginPath(); ctx.moveTo(-sh.r, 0); ctx.lineTo(0, -sh.r * 0.7); ctx.lineTo(sh.r, 0); ctx.lineTo(0, sh.r * 0.7); ctx.closePath(); ctx.fill();
  ctx.restore();
  drawShip(ctx, s.x, s.y, 0.3, 1.3);
  // depth ladder: descending rings on the right
  for (const ring of LADDER) {
    const dived = !!st.dived[ring.depth];
    const current = st.depth === ring.depth;
    ctx.save();
    ctx.strokeStyle = dived ? AURORA : 'rgba(143,216,255,0.55)';
    ctx.lineWidth = current ? 4 : 2.5;
    if (current) { ctx.shadowColor = AURORA; ctx.shadowBlur = 14; }
    ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    text(ctx, `${ring.depth.toLocaleString('en-US')}M`, ring.x, ring.y - 2, 13, dived ? AURORA : ICE, true, 'center');
    text(ctx, `+${ring.heat} HEAT · ${ring.pressure}%`, ring.x, ring.y + ring.r + 14, 9, '#9fd0ff', false, 'center');
    if (current) text(ctx, '◀ YOU ARE HERE', ring.x - ring.r - 8, ring.y + 4, 11, GOLD, true, 'right');
    if (ring.depth === 1900) text(ctx, 'FUEL CACHE', ring.x, ring.y + ring.r + 28, 9, GOLD, true, 'center');
  }
  // big PRESSURE gauge
  const pg = PRESSURE_GAUGE;
  ctx.save();
  ctx.strokeStyle = 'rgba(234,247,255,0.25)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(pg.x, pg.y, pg.r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ff9d7a'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(pg.x, pg.y, pg.r, -Math.PI / 2, -Math.PI / 2 + 0.71 * Math.PI * 2); ctx.stroke();
  ctx.restore();
  text(ctx, '71%', pg.x, pg.y + 8, 30, '#ff9d7a', true, 'center');
  text(ctx, 'PRESSURE', pg.x, pg.y + pg.r + 22, 12, ICE, true, 'center');
  // OXYGEN burning
  text(ctx, `OXYGEN ${st.oxygen} — BURNING −26 THIS DIVE`, pg.x, pg.y + pg.r + 44, 11, GOLD, true, 'center');
  // inset map: the Freeze AT NIVARA + the thaw price
  const ix = 880, iy = 58, iw = 384, ih = 150;
  pill(ctx, ix, iy, iw, ih, 'rgba(8,10,36,0.88)');
  ctx.strokeStyle = 'rgba(143,216,255,0.4)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 10); ctx.stroke();
  text(ctx, 'KORVAN — THE FREEZE IS AT NIVARA', ix + 14, iy + 20, 11, '#bcd8f0', true);
  // thaw price + warmth ring on the inset
  text(ctx, 'THAW RIME — 6 HEAT', ix + 14, iy + 44, 12, GOLD, true);
  const wrx = ix + 330, wry = iy + 40;
  ctx.save();
  ctx.strokeStyle = 'rgba(234,247,255,0.35)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(wrx, wry, 11, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = AURORA; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(wrx, wry, 11, -Math.PI / 2, -Math.PI / 2 + (st.heat / st.heatMax) * Math.PI * 2); ctx.stroke();
  ctx.restore();
  text(ctx, 'EYE CLOSED — THE FREEZE ADVANCES', ix + 14, iy + 68, 11, '#8b98a8', true);
  // mini moons
  const mini = [['SVALA', 930, 168], ['BRINE', 990, 160], ['GLACE', 1050, 170], ['TARN', 1105, 162], ['NIVARA', 1150, 180], ['RIME', 1120, 194], ['SKADI', 1210, 188]];
  for (const [name, mx, my] of mini) {
    const dim = name === 'NIVARA';
    ctx.fillStyle = dim ? '#5d6b7d' : (name === 'RIME' ? '#8b98a8' : '#eaf7ff');
    ctx.beginPath(); ctx.arc(mx, my, name === 'SKADI' ? 10 : 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(143,216,255,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(930, 168); ctx.lineTo(990, 160); ctx.lineTo(1050, 170); ctx.lineTo(1105, 162); ctx.lineTo(1150, 180); ctx.stroke();
  ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(139,152,168,0.8)';
  ctx.beginPath(); ctx.moveTo(1150, 180); ctx.lineTo(1120, 194); ctx.lineTo(1210, 188); ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'DIVE 1,400M — TARN', 16, 178, 13, ICE, true);
  hudStrip(ctx, st);
  logLines(ctx, st, 16, 205);
  pinch(ctx, st);
}

// ---- SHOT 4: the arrival — SKADI huge, the Sleeper awake ----
function shotArrival(ctx, st) {
  bg(ctx);
  // the other moons, small and dim in the background
  for (const [name, x, y] of [['SVALA', 120, 200], ['BRINE', 220, 160], ['GLACE', 330, 210], ['TARN', 430, 170], ['NIVARA', 520, 240]]) {
    ctx.fillStyle = 'rgba(234,247,255,0.75)';
    ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
    shadowText(ctx, name, x, y + 24, 11, '#9fd0ff', true, 'center');
  }
  // RIME relit and glowing, the thawed shortcut arc bright — RIME sits
  // below SKADI's lower-left limb, clear of the log lines (the end-state
  // numbers live in the HUD strip, so the log shows two lines here).
  const rime = { x: 620, y: 630 };
  const rg = ctx.createRadialGradient(rime.x, rime.y, 4, rime.x, rime.y, 90);
  rg.addColorStop(0, 'rgba(168,240,200,0.5)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg; ctx.fillRect(rime.x - 90, rime.y - 90, 180, 180);
  ctx.fillStyle = '#eaf7ff';
  ctx.beginPath(); ctx.arc(rime.x, rime.y, 28, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(168,240,200,0.6)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(rime.x - 20, rime.y - 4); ctx.lineTo(rime.x + 18, rime.y + 2); ctx.stroke();
  shadowText(ctx, 'RIME — THAWED', rime.x, rime.y - 46, 12, AURORA, true, 'center');
  ctx.save();
  ctx.strokeStyle = 'rgba(168,240,200,0.95)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.shadowColor = AURORA; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.moveTo(rime.x + 20, rime.y - 10);
  ctx.quadraticCurveTo(720, 620, 700, 545); ctx.stroke();
  ctx.restore();
  text(ctx, '5 + 8', 695, 601, 13, AURORA, true, 'center');
  // SKADI huge
  const sx = 850, sy = 360, sr = 205;
  const sg = ctx.createRadialGradient(sx - 60, sy - 70, 20, sx, sy, sr * 1.5);
  sg.addColorStop(0, 'rgba(168,240,200,0.22)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sg; ctx.fillRect(sx - sr * 1.5, sy - sr * 1.5, sr * 3, sr * 3);
  const body = ctx.createRadialGradient(sx - 70, sy - 80, 20, sx, sy, sr);
  body.addColorStop(0, '#ffffff'); body.addColorStop(0.6, '#dff3ff'); body.addColorStop(1, '#7fa8cc');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(143,216,255,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx - 150, sy - 60); ctx.lineTo(sx - 40, sy - 10); ctx.lineTo(sx + 90, sy - 70);
  ctx.moveTo(sx - 120, sy + 110); ctx.lineTo(sx + 20, sy + 60);
  ctx.stroke();
  shadowText(ctx, 'SKADI', sx, sy + sr + 24, 15, ICE, true, 'center');
  shadowText(ctx, 'THE SLEEPER', sx, sy + sr + 42, 11, AURORA, true, 'center');
  // the crack blazing + the eye OPEN WIDE
  drawSleeper(ctx, st, sx, sy, 76, 2.4);
  // the Freeze stopped AT the crack
  ctx.save();
  ctx.strokeStyle = 'rgba(143,200,255,0.8)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.arc(sx, sy, sr + 26, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  ctx.restore();
  shadowText(ctx, 'THE FREEZE STOPS AT THE CRACK', sx, sy + sr + 64, 12, '#bcd8f0', true, 'center');
  if (st.ship) drawShip(ctx, st.ship.x, st.ship.y, st.ship.angle, 1.3);
  hudStrip(ctx, st);
  titleBlock(ctx);
  // the headline
  ctx.font = '700 30px ' + SERIF; ctx.textAlign = 'center';
  ctx.fillStyle = '#fffbe8';
  ctx.shadowColor = 'rgba(168,240,200,0.8)'; ctx.shadowBlur = 16;
  ctx.fillText('THE SLEEPER WAKES', 640, 118);
  ctx.shadowBlur = 0;
  text(ctx, 'THE SEA STAYS OPEN', 640, 150, 16, AURORA, true, 'center');
  logLines(ctx, st, 16, 588, 2);
  pinch(ctx, st);
}

export function drawShot(ctx, shot, st) {
  if (shot === 1) shotCover(ctx, st);
  else if (shot === 2) shotScan(ctx, st);
  else if (shot === 3) shotDive(ctx, st);
  else shotArrival(ctx, st);
}
