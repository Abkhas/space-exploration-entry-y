# THE ICE SEA — The Sleeper Beneath the Ice of Korvan

Captain Yara Voss flies SV AUGER between the ice moons of the ringed giant
KORVAN, diving under the ice to harvest vent HEAT before THE FREEZE closes
the ocean. HEAT is fuel for the thaw and warmth for the crew, and beneath
the largest moon SKADI sleeps the Sleeper, whose glowing eye opens and
closes on the vents — her waking is the only thing that stops the Freeze.

## The pinch

60 FUEL to reach SKADI — you have 48. The sonar, the chart, and the thaw
are the only way through — or dive deep and burn.

## How to play

- **WASD / arrows** — thrust with drift
- **1–7** — select a leg (the shortcut legs unlock after the thaw)
- **ENTER** — fly the priced leg
- **SPACE** — sonar scan (at BRINE it halves the next leg, 11 → 6)
- **R** — rescue DSV GLIMMER at GLACE (12 OXYGEN, CREW 4/6 → 6/6, her
  vent chart halves L4, 12 → 6)
- **X** — refuse the rescue (her light goes out, her vent goes dark)
- **T** — thaw RIME for 6 HEAT (the shortcut relights: 5 + 8 = 13)
- **D** — dive at a vent moon (BRINE 400 m, GLACE 900 m, TARN 1,400 m and
  the 1,900 m vent with its frozen fuel cache), then **1–4** pick a depth,
  **ENTER** dive, **ESC** back to the map
- **R** — restart after arrival or loss

The Sleeper's eye is a clock: dives while the EYE is OPEN yield double
HEAT. When the eye closes, the Freeze advances one moon. The Freeze took
RIME before the run; refuse the long leg at NIVARA and it takes SKADI.

## Files

- `game/src/state.js` — route math, thaw / rescue / deep-dive branches,
  the eye window, the lose path
- `game/src/korvan.js` — the ringed giant, its seven moons, the priced
  orbital arcs
- `game/src/sleeper.js` — the Sleeper's eye and crack, the Freeze front
- `game/src/dive.js` — the under-ice cutaway, the depth ladder, PRESSURE
- `game/src/render.js` — the four frames
- `game/src/main.js` — the playable loop and deterministic shot mode

## Screenshots

Four frames, each a real render of `game/index.html?shot=N`:

1. `1-cover.jpg` — the KORVAN system as a place
2. `2-scan.jpg` — sonar at BRINE
3. `3-dive.jpg` — the under-ice cutaway at TARN, 1,400 m
4. `4-arrival.jpg` — SKADI, the Sleeper awake

Run the entrypoint: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
