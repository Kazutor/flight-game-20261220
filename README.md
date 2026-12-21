# Glacier Mail Run — 10 drops, 3 priority ×2, 6 thermals, 240 s

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Kazutor/flight-game-20261220/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Kazutor/flight-game-20261220/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

Entry for the make.fun bounty [best-flight-game-20261220-1200](https://make.fun/bounty/best-flight-game-20261220-1200).

A midday alpine mail run in a red ski-plane: chase view over snowfields, a frozen
lake, pine forest, glacier and ten named villages, with a lit five-gauge instrument
panel (airspeed, horizon, altimeter, compass, fuel) and ALT / SPD / HDG always on
the HUD. **V2** adds a measured crosswind, an exact drop-predictor X marker, a
combo-streak multiplier, a valley minimap and end-of-run accuracy stats.
**V3** adds priority mail at double points, thermal lift columns and a PAPI
glide-slope for the landing.

## The sortie, quantified

- **10 sequential parcel drops** (Pinewatch → Home Village) in **240 seconds**,
  then a northbound landing on **Ice Strip 36** (760 m × 96 m).
- Scoring per drop by landing distance: bullseye ≤35 m = 1,000; ≤90 m = 750;
  ≤180 m = 500; ≤320 m = 250 — plus a centre bonus up to +80. A miss can be
  re-flown; the parcel keeps its forward speed and drifts, so lead the rings.
- **Crosswind (v2):** a fresh gust every 18 s, 3–14 kt from a named compass
  point, shown live on the HUD (`WIND 11 kt W`). It pushes falling parcels and
  nudges the plane; gusts follow a deterministic schedule, so the run is fair.
- **Drop predictor (v2):** a pulsing X marks the exact landing spot of a parcel
  dropped this instant — same drag, gravity and wind as the live physics —
  turning green inside 35 m and labelling the predicted error in metres.
- **Combo streak (v2):** consecutive scoring drops build a streak; each step
  past the first adds +10% to the next drop, capped at +50% (🔥×1.5). A miss
  resets it. The end screen reports best streak and average drop error.
- **Valley minimap (v2):** plane, next village, delivered villages, frozen lake
  and Ice Strip 36, always in the top-right corner.
- **Priority mail (v3):** drops 3, 6 and 9 (Firhaven, Aurora Cabins, Summit
  Relay) carry a gold ★ parcel worth **double points** — gold rings, gold
  beacon, gold minimap dot. The end screen counts priority hits out of 3.
- **Thermals (v3):** six rising-air columns over the lake and sunlit slopes;
  inside 180 m and below 420 m they lift the ski-plane at **+5 m/s** for free,
  with a HUD chip while riding one — climb without burning fuel.
- **PAPI glide-slope (v3):** four lights beside the strip threshold, white
  above their glide angle and red below; 2 white + 2 red means exactly on
  the 3° approach path.
- Landing: 800 base + up to 700 centre + up to 500 gentle-touchdown + 4/second
  of time left. Grades S (≥9,800) / A / B / C from total score.
- Flight model: throttle 42–170 kt target speed, stall below 55 kt (sink +
  warning), overspeed damage above 152 kt, fuel burn by throttle, peak strikes
  cost hull, too-fast strip arrivals bounce for a go-around.

## Controls

| Input | Action |
|---|---|
| ← → or A / D | bank (turn) |
| ↑ ↓ or W / S | climb / dive |
| Shift / Ctrl | throttle up / down |
| Mouse move / wheel | steer / throttle |
| Space or click | drop parcel |
| P or Esc | pause |
| M | mute |
| R | restart |

Synthesised WebAudio only (engine, parcel whistle, delivery chimes, warnings) —
no assets, no network, no libraries. Static files under `game/`; run
`node serve.ts` and open the printed address, or open `game/index.html`.

## Layout

- `game/index.html` — page shell
- `game/src/config.js` — quantified mission constants, villages, scoring bands
- `game/src/world.js` — deterministic peaks, forest, lake, cabins, terrain
- `game/src/render.js` — chase-view renderer, ski-plane, targets, screens
- `game/src/instruments.js` — lit gauge panel and HUD strip
- `game/src/audio.js` — WebAudio synthesis
- `game/src/main.js` — flight model, drops, landing finale, input
- `main.ts` — hand-in: copies `game/` + `screenshots/`, writes `dossier.json`
- `screenshots/` — 4 real 1280×720 renders (cover first)
