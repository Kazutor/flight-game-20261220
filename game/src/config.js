// Glacier Mail Run: quantified mission constants and the ten named drop villages.
export const TITLE = 'Glacier Mail Run';
export const SUBTITLE = '10 drops  •  240 s  •  land on the ice strip';
export const TIME_LIMIT = 240;
export const DROP_COUNT = 10;
export const STALL_KT = 55;
export const OVERSPEED_KT = 152;
export const STRIP = { x: 0, z: -2350, length: 760, width: 96, heading: 0, name: 'ICE STRIP 36' };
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
  if (score >= 8200) return 'S';
  if (score >= 6800) return 'A';
  if (score >= 5200) return 'B';
  return 'C';
}
