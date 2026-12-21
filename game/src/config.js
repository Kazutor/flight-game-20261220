// Glacier Mail Run v3: quantified mission constants and the ten named drop villages.
// v2 added a measured crosswind, a combo streak multiplier and a drop predictor.
// v3 adds 3 priority-mail villages at double points, 6 thermal lift columns and
// a 4-light PAPI glide-slope beside the ice strip.
export const TITLE = 'Glacier Mail Run';
export const SUBTITLE = '10 drops  •  3 priority ×2  •  6 thermals  •  240 s';
export const TIME_LIMIT = 240;
export const DROP_COUNT = 10;
export const STALL_KT = 55;
export const OVERSPEED_KT = 152;
// Crosswind: a new gust every 18 s, 0–14 kt from a named compass point. It
// pushes falling parcels (and nudges the plane), so the predictor matters.
export const WIND_PERIOD_S = 18;
export const WIND_MAX_KT = 14;
export const COMPASS_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
// Combo: consecutive scoring drops build a streak; each streak step past the
// first adds +10% to the next drop, capped at +50%. A miss resets it.
export const COMBO_STEP = 0.10;
export const COMBO_CAP = 0.50;
export function comboMultiplier(streak) {
  return 1 + Math.min(COMBO_CAP, Math.max(0, streak - 1) * COMBO_STEP);
}
// Deterministic gust schedule: gust n has a fixed strength/direction, so the
// run is fair and the drop predictor below is exact, not an estimate.
export function gustFor(n) {
  const h1 = Math.abs(Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1;
  const h2 = Math.abs(Math.sin(n * 269.5 + 183.3) * 28001.8384) % 1;
  return { kt: Math.round(3 + h1 * (WIND_MAX_KT - 3)), fromDeg: Math.floor(h2 * 8) * 45 };
}
export function windVector(s) {
  // Wind blows FROM windFromDeg (compass), so it pushes toward fromDeg + 180.
  const toward = (s.windFromDeg + 180) * Math.PI / 180;
  const ms = s.windKt * 0.514;
  return { x: Math.sin(toward) * ms, z: Math.cos(toward) * ms };
}
export function windLabel(s) {
  const point = COMPASS_POINTS[Math.round(s.windFromDeg / 45) % 8];
  return `WIND ${s.windKt} kt ${point}`;
}
// Simulate a parcel dropped right now (same drag, gravity and wind as the
// live physics in main.js) and return where it lands — the X marker the
// pilot aims with.
export function predictDrop(s) {
  const speedMs = s.speed * 0.514;
  const wind = windVector(s);
  let x = s.x, z = s.z, alt = s.alt - 6;
  let vx = Math.sin(s.heading) * speedMs, vz = Math.cos(s.heading) * speedMs, vy = 0;
  const dt = 1 / 30;
  for (let i = 0; i < 30 * 12 && alt > 0; i++) {
    vy -= 26 * dt;
    vx += (wind.x - vx) * dt * 0.32; vz += (wind.z - vz) * dt * 0.32;
    x += vx * dt; z += vz * dt; alt += vy * dt;
  }
  return { x, z };
}
export const STRIP = { x: 0, z: -2350, length: 760, width: 96, heading: 0, name: 'ICE STRIP 36' };
// Priority mail (v3): drops 3, 6 and 9 carry a gold parcel worth double
// points — same rings, same wind, twice the reward for the same accuracy.
export const PRIORITY_INDICES = [2, 5, 8];
export const PRIORITY_MULTIPLIER = 2;
export function isPriority(index) { return PRIORITY_INDICES.includes(index); }
// Thermals (v3): six rising-air columns over the lake and sunlit slopes.
// Inside 180 m and below 420 m the column lifts the ski-plane at +5 m/s,
// so a pilot can climb for free and save fuel for the landing.
export const THERMALS = [
  { x: 950, z: -350 }, { x: -1100, z: -1050 }, { x: 1750, z: 900 },
  { x: -1750, z: 1250 }, { x: 250, z: 2150 }, { x: -350, z: -2150 },
];
export const THERMAL_RADIUS_M = 180;
export const THERMAL_CEILING_M = 420;
export const THERMAL_LIFT_MS = 5;
export function thermalLiftAt(x, z, alt) {
  if (alt > THERMAL_CEILING_M) return 0;
  for (const t of THERMALS) {
    if (Math.hypot(x - t.x, z - t.z) < THERMAL_RADIUS_M) return THERMAL_LIFT_MS;
  }
  return 0;
}
// PAPI glide-slope (v3): four lights beside the strip threshold. Each light
// is white when the plane is above its glide angle, red when below, so
// 2 white + 2 red means exactly on the 3-degree approach path.
export const PAPI_ANGLES_DEG = [2.5, 2.83, 3.17, 3.5];
export function papiLights(s) {
  const thresholdZ = STRIP.z - STRIP.length / 2 + 130;
  const dist = Math.max(60, thresholdZ - s.z);
  const angleDeg = Math.atan2(Math.max(0, s.alt - 4), dist) * 180 / Math.PI;
  return PAPI_ANGLES_DEG.map((a) => angleDeg >= a);
}
export const TARGETS = [
  { name: 'Pinewatch', x: -780, z: -1450, colour: '#e63b2e' },
  { name: 'Lakeholm', x: 820, z: -1050, colour: '#1677c8' },
  { name: 'Firhaven', x: 1550, z: 150, colour: '#f2a007' },
  { name: 'Glacier Gate', x: 650, z: 1250, colour: '#7b3fc4' },
  { name: 'Northpost', x: -650, z: 1650, colour: '#0d9b6c' },
  { name: 'Aurora Cabins', x: -1650, z: 650, colour: '#e64b8a' },
  { name: 'Reindeer Ford', x: -1450, z: -650, colour: '#8a5a12' },
  { name: 'Blue Ice Camp', x: -250, z: 350, colour: '#00a6a6' },
  { name: 'Summit Relay', x: 1150, z: 1750, colour: '#d42a6b' },
  { name: 'Home Village', x: 350, z: -1650, colour: '#2e7d32' },
];
export const SCORE_BANDS = [
  { maxMetres: 35, points: 1000, label: 'BULLSEYE' },
  { maxMetres: 90, points: 750, label: 'ON THE MARK' },
  { maxMetres: 180, points: 500, label: 'DELIVERED' },
  { maxMetres: 320, points: 250, label: 'RECOVERED' },
];
export function scoreForDistance(metres) {
  return SCORE_BANDS.find((band) => metres <= band.maxMetres) || null;
}
export function gradeFor(score, delivered, landed) {
  if (!landed) return delivered >= 8 ? 'C' : '—';
  if (score >= 9800) return 'S';
  if (score >= 8000) return 'A';
  if (score >= 6000) return 'B';
  return 'C';
}
