# Glacier Mail Run — 10 drops, 240 s, land on the ice strip

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Kazutor/flight-game-20261220/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Kazutor/flight-game-20261220/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

Entry for the make.fun bounty [best-flight-game-20261220-1200](https://make.fun/bounty/best-flight-game-20261220-1200).

A midday alpine mail run in a red ski-plane: chase view over snowfields, a frozen
lake, pine forest, glacier and ten named villages, with a lit five-gauge instrument
panel (airspeed, horizon, altimeter, compass, fuel) and ALT / SPD / HDG always on
the HUD.

## The sortie, quantified

- **10 sequential parcel drops** (Pinewatch → Home Village) in **240 seconds**,
  then a northbound landing on **Ice Strip 36** (760 m × 96 m).
- Scoring per drop by landing distance: bullseye ≤35 m = 1,000; ≤90 m = 750;
  ≤180 m = 500; ≤320 m = 250 — plus a centre bonus up to +80. A miss can be
  re-flown; the parcel keeps its forward speed and drifts, so lead the rings.
- Landing: 800 base + up to 700 centre + up to 500 gentle-touchdown + 4/second
  of time left. Grades S / A / B / C from total score.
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
