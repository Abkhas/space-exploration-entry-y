// THE ICE SEA — pure route state: legs, the thaw, the rescue, the deep
// dive, the eye window, and the lose path. No DOM here: dev/state-test.mjs
// imports this file in Node and walks every branch. Every number on every
// screenshot comes from here, so the four frames agree with each other:
// fuel, heat, oxygen, hull, crew, depth, vents, moons, sites and days only
// ever move in the direction the log says they moved. No frame reverts a
// number.
//
// The pinch: L1 8 + L2 11 + L3 13 + L4 12 + L5 16 = 60 > FUEL 48. The only
// way through is the sonar (L2 11 -> 6), the vent chart (L4 12 -> 6) and
// the thaw (L5 16 -> the 5 + 8 shortcut) — or the deep dive's fuel cache.
// Every saving is load-bearing: skip one and the run strands at NIVARA.

export const START = {
  days: 6, fuel: 48, fuelMax: 60, hull: 96,
  heat: 4, heatMax: 18, oxygen: 100, crew: 4, crewMax: 6,
  depth: 0, vents: 0, ventsMax: 4, moons: 0, moonsMax: 6,
  sites: 0, sitesMax: 24, eye: 'OPEN',
  at: 'SVALA', leg: 0, scanned: false, rescued: false, refused: false,
  thawed: false, dives: 0, dived: {}, mode: 'map', won: false, lost: false,
};

// The five priced legs down the chain, plus the thawed shortcut. Costs are
// printed on the orbital arcs themselves; the sonar and the vent chart
// re-price them on the map.
export const LEGS = [
  { id: 'L1', n: 1, from: 'SVALA', to: 'BRINE', base: 8 },
  { id: 'L2', n: 2, from: 'BRINE', to: 'GLACE', base: 11 },
  { id: 'L3', n: 3, from: 'GLACE', to: 'TARN', base: 13 },
  { id: 'L4', n: 4, from: 'TARN', to: 'NIVARA', base: 12 },
  { id: 'L5', n: 5, from: 'NIVARA', to: 'SKADI', base: 16 },
  { id: 'S1', n: 6, from: 'NIVARA', to: 'RIME', base: 5, shortcut: true },
  { id: 'S2', n: 7, from: 'RIME', to: 'SKADI', base: 8, shortcut: true },
];

export function legCost(leg, st) {
  if (leg.id === 'L2' && st.scanned) return 6; // sonar halves L2: 11 -> 6
  if (leg.id === 'L4' && st.rescued) return 6; // vent chart halves L4: 12 -> 6
  return leg.base;
}

// Fuel still needed from here to SKADI, at today's prices. The shortcut
// only counts once RIME is thawed; otherwise the long way stands.
export function routeRemaining(st) {
  if (st.won) return 0;
  let rest = 0;
  for (const leg of LEGS) {
    if (leg.n <= st.leg) continue;
    if (leg.id === 'L5' && st.thawed) continue; // the thaw replaces the long leg
    if (leg.shortcut && !st.thawed) continue; // the frozen shortcut is not a route yet
    rest += legCost(leg, st);
  }
  return rest;
}

// The pinch line, re-derived for the state it is printed on.
export function pinchLine(st) {
  if (st.won) return 'THE SLEEPER WAKES — THE SEA STAYS OPEN.';
  if (st.leg === 0) return '60 FUEL TO REACH SKADI — YOU HAVE 48. THE SONAR, THE CHART, AND THE THAW ARE THE ONLY WAY THROUGH — OR DIVE DEEP AND BURN.';
  const rest = routeRemaining(st);
  if (st.at === 'BRINE' && !st.scanned) return `${rest} FUEL TO REACH SKADI — YOU HAVE ${st.fuel}. SONAR AT BRINE HALVES THE NEXT LEG.`;
  if (st.at === 'GLACE' && !st.rescued && !st.refused) return `${rest} FUEL TO REACH SKADI — YOU HAVE ${st.fuel}. GLIMMER BEGS FOR RESCUE — HER CHART HALVES L4, OR DIVE DEEP AND BURN.`;
  if (st.at === 'NIVARA' && !st.thawed) return `${rest} FUEL TO REACH SKADI — YOU HAVE ${st.fuel}. THAW RIME FOR 6 HEAT, OR THE LONG LEG REFUSES.`;
  return `${rest} FUEL TO REACH SKADI — YOU HAVE ${st.fuel}.`;
}

// The Sleeper's eye is a clock: OPEN while no dive has been made, CLOSING
// after the first dive, CLOSED after the second — and OPEN again when the
// arrival wakes her. Dives while OPEN yield double HEAT.
export function eyeState(st) {
  if (st.won) return 'OPEN';
  if (st.dives === 0) return 'OPEN';
  if (st.dives === 1) return 'CLOSING';
  return 'CLOSED';
}

// The Freeze is a spatial front: it took RIME before the run, closes on
// NIVARA after the first dive, is AT NIVARA once the eye closes, and stops
// at SKADI's crack when the Sleeper wakes.
export function freezeState(st) {
  if (st.won) return 'stopped';
  if (st.dives >= 2) return 'nivara';
  if (st.dives === 1) return 'closing';
  return 'rime';
}

// The depth ladder: deeper vents = more HEAT, more PRESSURE, more risk.
// The 1,900 m vent holds a frozen fuel cache (+8 FUEL).
export const DEPTHS = [
  { depth: 400, moon: 'BRINE', heat: 3, oxygen: 10, pressure: 22 },
  { depth: 900, moon: 'GLACE', heat: 4, oxygen: 18, pressure: 48 },
  { depth: 1400, moon: 'TARN', heat: 5, oxygen: 26, pressure: 71 },
  { depth: 1900, moon: 'TARN', heat: 7, oxygen: 30, pressure: 88, cache: 8 },
];

// Fly the selected priced leg. Returns { st, log, refused }.
// Refusal is live: at NIVARA with FUEL 4, L5 (16) refuses, and with no
// recovery left the Freeze takes SKADI.
export function flyLeg(st, legId) {
  const leg = LEGS.find((l) => l.id === legId);
  if (!leg || st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], refused: true };
  }
  if (leg.from !== st.at) {
    return { st, log: [`THAT LEG IS NOT FROM HERE — YOU ARE AT ${st.at}.`], refused: true };
  }
  if (leg.shortcut && !st.thawed) {
    return { st, log: ['RIME IS FROZEN — THAW IT FIRST (6 HEAT).'], refused: true };
  }
  const cost = legCost(leg, st);
  if (st.fuel < cost) {
    const log = [`NOT ENOUGH FUEL for ${leg.to} (${cost}). FUEL ${st.fuel}.`];
    if (leg.to === 'SKADI') {
      log.push('STRANDED AT NIVARA — THE FREEZE TAKES SKADI AT DAY 0.');
      return { st: { ...st, mode: 'lost', lost: true, days: 0 }, log, refused: true };
    }
    return { st, log, refused: true };
  }
  // Sites: +3 per moon reached. The shortcut's first leg adds none —
  // RIME's 3 sites were counted at the thaw; SKADI's 3 land on arrival.
  const next = { ...st, fuel: st.fuel - cost, days: st.days - 1,
    sites: st.sites + (leg.id === 'S1' ? 0 : 3), at: leg.to, leg: leg.n };
  const log = [`LEG ${leg.from} -> ${leg.to} — FUEL -${cost}. DAY ${next.days}.`];
  if (leg.to === 'SKADI') {
    next.mode = 'arrival'; next.won = true;
    next.moons = st.moons + 1;
    if (st.rescued) { next.sites += 1; log.push('GLIMMER’S RESCUE TALLIED AT ARRIVAL — SITES +1.'); }
    log.push(st.refused
      ? 'SKADI REACHED — BUT GLIMMER’S LIGHT IS OUT FOREVER.'
      : 'THE SLEEPER WAKES — THE SEA STAYS OPEN.');
    log.push('SHE HAS SLEPT A THOUSAND YEARS. SHE REMEMBERS THE WARM.');
  } else if (!leg.shortcut) {
    // A shortcut arrival at RIME adds no moon: RIME was counted at the thaw.
    next.moons = st.moons + 1;
  }
  return { st: next, log, refused: false };
}

// Sonar: at BRINE it answers — a vent at 400 m, and the next leg costs
// half, repriced 11 -> 6 on the map. Anywhere else it finds nothing worth
// the next leg (at SVALA: still ice, no answer).
export function scan(st) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], found: false };
  }
  if (st.at === 'BRINE' && !st.scanned) {
    return { st: { ...st, scanned: true },
      log: ['A VENT AT 400M — THE NEXT LEG COSTS HALF.', 'L2: 11 -> 6. THE ICE ANSWERS.'],
      found: true };
  }
  if (st.at === 'SVALA') {
    return { st, log: ['SCAN — NOTHING BUT STILL ICE AT SVALA.'], found: false };
  }
  return { st, log: [`SCAN AT ${st.at} — NO VENT HERE.`], found: false };
}

// RESCUE: DSV GLIMMER is trapped at 1,100 m under GLACE. Spend 12 OXYGEN
// to bring her 2 divers aboard (CREW 4/6 -> 6/6) and gain her vent chart,
// which halves L4 (12 -> 6). Her light stops blinking and burns steady.
export function rescue(st) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  if (st.at !== 'GLACE') return { st, log: ['NO ONE TO RESCUE HERE — GLIMMER IS TRAPPED AT GLACE.'], ok: false };
  if (st.rescued || st.refused) return { st, log: ['THE CHOICE AT GLACE IS ALREADY MADE.'], ok: false };
  if (st.oxygen < 12) return { st, log: ['NOT ENOUGH OXYGEN TO REACH GLIMMER (12).'], ok: false };
  const next = { ...st, rescued: true, oxygen: st.oxygen - 12, crew: 6, sites: st.sites + 1 };
  return { st: next,
    log: [`GLIMMER’S DIVERS ABOARD — CREW ${st.crew}/6 -> 6/6. OXYGEN ${st.oxygen} -> ${next.oxygen} (-12).`,
      'HER VENT CHART IS YOURS — L4: 12 -> 6. HER LIGHT BURNS STEADY NOW.'],
    ok: true };
}

// REFUSE: leave GLIMMER. Her light goes out on the map, her vent goes
// dark — diving it yields +0 HEAT — and CREW stays 4/6. The deep dive is
// the only other way through.
export function refuseRescue(st) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  if (st.at !== 'GLACE') return { st, log: ['NOTHING TO REFUSE HERE.'], ok: false };
  if (st.rescued || st.refused) return { st, log: ['THE CHOICE AT GLACE IS ALREADY MADE.'], ok: false };
  const next = { ...st, refused: true };
  return { st: next,
    log: ['GLIMMER’S LIGHT GOES OUT. HER VENT IS DARK NOW.',
      'CREW STAYS 4/6. THE DEEP VENT IS THE ONLY WAY THROUGH.'],
    ok: true };
}

// THAW: spend 6 HEAT to thaw RIME — the frozen arc relights on the map,
// the shortcut opens (NIVARA -> RIME 5 + RIME -> SKADI 8 = 13, replacing
// the 16-FUEL long leg), and the warmth ring visibly shrinks.
export function thaw(st) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  if (st.at !== 'NIVARA') return { st, log: ['NOTHING TO THAW HERE — RIME FREEZES THE SHORTCUT AT NIVARA.'], ok: false };
  if (st.thawed) return { st, log: ['RIME IS ALREADY THAWED — THE SHORTCUT IS OPEN.'], ok: false };
  if (st.heat < 6) return { st, log: [`NOT ENOUGH HEAT TO THAW RIME (6). HEAT ${st.heat}/18.`], ok: false };
  const next = { ...st, thawed: true, heat: st.heat - 6, moons: st.moons + 1, sites: st.sites + 3 };
  return { st: next,
    log: [`RIME THAWS — HEAT ${st.heat} -> ${next.heat} (-6). THE SHORTCUT RELIGHTS.`,
      'NIVARA -> RIME 5 + RIME -> SKADI 8 = 13. THE WARMTH RING SHRINKS.'],
    ok: true };
}

// DIVE: drop under the ice at a vent moon. The depth ladder is the
// escalation: 400 m +3 HEAT (+6 while the EYE is OPEN), 900 m +4,
// 1,400 m +5, 1,900 m +7 and the frozen fuel cache (+8 FUEL). PRESSURE
// climbs 22% / 48% / 71% / 88%; at >=85% the strain costs HULL -8.
// Refusing GLIMMER leaves her vent dark: diving it yields +0 HEAT, but it
// still counts as a vent dived.
export function dive(st, depth) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  const rung = DEPTHS.find((d) => d.depth === depth);
  if (!rung) return { st, log: ['NO SUCH DEPTH ON THE LADDER.'], ok: false };
  if (rung.moon !== st.at) return { st, log: [`NO ${depth}M VENT AT ${st.at} — THE LADDER RUNS AT ${rung.moon}.`], ok: false };
  if (st.dived[depth]) return { st, log: [`THE ${depth}M VENT IS ALREADY DIVED. THE WATER IS SPENT.`], ok: false };
  if (st.oxygen < rung.oxygen) return { st, log: [`NOT ENOUGH OXYGEN FOR ${depth}M (${rung.oxygen}). OXYGEN ${st.oxygen}.`], ok: false };
  const eyeOpen = eyeState(st) === 'OPEN';
  const dark = rung.moon === 'GLACE' && st.refused;
  let heatGain = dark ? 0 : rung.heat;
  if (eyeOpen && !dark) heatGain *= 2; // the eye window doubles dive HEAT
  const heat = Math.min(st.heatMax, st.heat + heatGain);
  const strain = rung.pressure >= 85;
  const shard = depth === 1400; // clipped an ice shard at 1,400 m
  const hull = st.hull - (strain ? 8 : 0) - (shard ? 6 : 0);
  const next = { ...st, dived: { ...st.dived, [depth]: true }, dives: st.dives + 1,
    heat, oxygen: st.oxygen - rung.oxygen, depth: Math.max(st.depth, depth),
    vents: st.vents + 1, sites: st.sites + 1 + (rung.cache ? 1 : 0),
    fuel: st.fuel + (rung.cache || 0), hull };
  const log = [];
  if (dark) {
    log.push('THE GLACE VENT IS DARK — NOTHING TO HARVEST.');
  } else if (eyeOpen) {
    log.push(`DIVE ${depth}M — THE EYE IS OPEN. HEAT +${heatGain} (DOUBLE).`);
  } else {
    log.push(`DIVE ${depth}M — HEAT +${heatGain}.`);
  }
  if (heat === st.heatMax && st.heat + heatGain > st.heatMax) log.push('HEAT FULL — THE VENTS RUN HOT.');
  log.push(`OXYGEN ${st.oxygen} -> ${next.oxygen} (-${rung.oxygen}). PRESSURE ${rung.pressure}%.`);
  if (rung.cache) log.push(`A FROZEN FUEL CACHE — +${rung.cache} FUEL (FUEL ${st.fuel} -> ${next.fuel}).`);
  if (shard) log.push(`CLIPPED AN ICE SHARD — HULL ${st.hull} -> ${next.hull} (-6).`);
  if (strain) log.push(`PRESSURE ${rung.pressure}% — THE HULL STRAINS. HULL -8.`);
  return { st: next, log, ok: true };
}

// Shot states: each is START played forward by the moves its log
// describes. `ship` places SV AUGER; `eye`/`freeze` place the Sleeper and
// the front; `glimmer` places DSV GLIMMER's light.
export function stateFor(shot) {
  if (shot === 1) return { ...START, shot: 1, mode: 'map',
    eye: 'OPEN', freeze: 'rime', glimmer: 'blinking',
    ship: { x: 630, y: 235, angle: 0.35 },
    log: [
      'RIME IS FROZEN. THE FREEZE TOOK IT BEFORE DAWN.',
      'THE SLEEPER’S EYE IS OPEN. THE VENTS RUN HOT.',
    ]};
  if (shot === 2) return { // L1 flown (8): FUEL 48 -> 40, DAYS 6 -> 5, SITES 0 -> 3
    // Sonar at BRINE: L2 11 -> 6. Dive BRINE 400 m, EYE OPEN, double HEAT:
    // HEAT 4 -> 10 (+6), OXYGEN 100 -> 90, DEPTH 400M, VENTS 1, SITES 3 -> 4.
    ...START, shot: 2, mode: 'scan', at: 'BRINE', leg: 1, fuel: 40, days: 5,
    heat: 10, oxygen: 90, depth: 400, vents: 1, moons: 1, sites: 4,
    scanned: true, dives: 1, dived: { 400: true },
    eye: 'CLOSING', freeze: 'closing', glimmer: 'blinking',
    ship: { x: 800, y: 255, angle: 0.15 },
    log: [
      'A VENT AT 400M — THE NEXT LEG COSTS HALF. L2: 11 -> 6.',
      'DIVE 400M — THE EYE IS OPEN. HEAT +6 (DOUBLE). THE EYE IS CLOSING.',
    ]};
  if (shot === 3) return { // L2 sonar-halved (6): FUEL 40 -> 34, DAYS 5 -> 4, SITES 4 -> 7
    // RESCUE GLIMMER (12 OXYGEN): OXYGEN 90 -> 78, CREW 4 -> 6, L4 12 -> 6, SITES 7 -> 8.
    // Dive GLACE 900 m: HEAT 10 -> 14 (+4), OXYGEN 78 -> 60, DEPTH 900M, VENTS 2, SITES 8 -> 9.
    // L3 (13): FUEL 34 -> 21, DAYS 4 -> 3, SITES 9 -> 12.
    // Dive TARN 1,400 m: HEAT 14 -> 18 (+5, capped), OXYGEN 60 -> 34, DEPTH 1,400M,
    // VENTS 3, SITES 12 -> 13, HULL 96 -> 90 (ice shard). EYE CLOSED; Freeze AT NIVARA.
    ...START, shot: 3, mode: 'dive', at: 'TARN', leg: 3, fuel: 21, days: 3,
    heat: 18, oxygen: 34, hull: 90, crew: 6, depth: 1400, vents: 3, moons: 3, sites: 13,
    scanned: true, rescued: true, dives: 3, dived: { 400: true, 900: true, 1400: true },
    eye: 'CLOSED', freeze: 'nivara', glimmer: 'steady',
    ship: { x: 640, y: 430, angle: 0.3 },
    log: [
      'DIVE 1,400M — HEAT +5. HEAT FULL — THE VENTS RUN HOT.',
      'OXYGEN 60 -> 34 (-26). PRESSURE 71%. CLIPPED AN ICE SHARD — HULL 96 -> 90 (-6).',
      'THE EYE IS CLOSED. THE FREEZE IS AT NIVARA.',
    ]};
  // Arrival: L4 chart-halved (6): FUEL 21 -> 15, DAYS 3 -> 2, SITES 13 -> 16.
  // THAW RIME (6 HEAT): HEAT 18 -> 12, MOONS 3 -> 5 (RIME counts), SITES 16 -> 19.
  // Shortcut (5 + 8 = 13): FUEL 15 -> 2, DAYS 2 -> 0, MOONS 5 -> 6, SITES 19 -> 22,
  // +1 for the GLIMMER rescue tallied at arrival = 23/24. EYE OPEN — she wakes.
  return { ...START, shot: 4, mode: 'arrival', at: 'SKADI', leg: 7, fuel: 2, days: 0,
    heat: 12, oxygen: 34, hull: 90, crew: 6, depth: 1400, vents: 3, moons: 6, sites: 23,
    scanned: true, rescued: true, thawed: true, dives: 3, dived: { 400: true, 900: true, 1400: true },
    won: true, eye: 'OPEN', freeze: 'stopped', glimmer: 'steady',
    ship: { x: 700, y: 520, angle: -0.5 },
    log: [
      'THE SLEEPER WAKES — THE SEA STAYS OPEN.',
      'SHE HAS SLEPT A THOUSAND YEARS. SHE REMEMBERS THE WARM.',
      'FUEL 2/60 · HULL 90% · HEAT 12/18 · OXYGEN 34 · CREW 6/6 · DEPTH 1,400M · VENTS 3/4 · MOONS 6/6 · SITES 23/24 · DAYS 0 · EYE OPEN.',
    ]};
}
