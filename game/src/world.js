// Alpine world: deterministic peaks, pine forest, frozen lake, cabins and terrain colour.
import { TARGETS } from './config.js';

function hash(x, z) {
  let n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
export const PEAKS = [];
for (let i = 0; i < 30; i++) {
  const a = (i / 30) * Math.PI * 2 + hash(i, 7) * 0.22;
  const r = 3300 + hash(i, 11) * 1500;
  PEAKS.push({ x: Math.sin(a) * r, z: Math.cos(a) * r - 200, h: 520 + hash(i, 13) * 620, w: 650 + hash(i, 17) * 650 });
}
PEAKS.push({ x: -2300, z: 1900, h: 980, w: 1050 }, { x: 2400, z: 1500, h: 900, w: 980 }, { x: 2100, z: -2300, h: 760, w: 900 });
export const TREES = [];
for (let i = 0; i < 520; i++) {
  const x = -2900 + hash(i, 21) * 5800;
  const z = -3300 + hash(i, 23) * 6000;
  if (terrainKind(x, z) === 'forest') TREES.push({ x, z, h: 24 + hash(i, 29) * 22 });
}
export const CABINS = [];
TARGETS.forEach((target, ti) => {
  for (let i = 0; i < 5; i++) {
    const a = hash(ti * 10 + i, 31) * Math.PI * 2;
    const r = 120 + hash(ti * 10 + i, 37) * 210;
    CABINS.push({ x: target.x + Math.sin(a) * r, z: target.z + Math.cos(a) * r, colour: ['#c8432b', '#e8a13a', '#2f6fb2', '#7a4a21', '#e8e3d5'][(ti + i) % 5], rot: hash(i, ti) * 3 });
  }
});
export function terrainKind(x, z) {
  const lake = ((x - 950) / 1050) ** 2 + ((z + 350) / 620) ** 2;
  if (lake < 1) return 'lake';
  const glacier = ((x + 350) / 1500) ** 2 + ((z - 2300) / 750) ** 2;
  if (glacier < 1) return 'glacier';
  const n = Math.sin(x * 0.0016 + z * 0.0007) + Math.cos(z * 0.0019 - x * 0.0005) + hash(Math.floor(x / 400), Math.floor(z / 400)) * 0.8;
  return n > 0.55 ? 'forest' : 'snow';
}
export function groundColour(x, z, shade) {
  const kind = terrainKind(x, z);
  if (kind === 'lake') return shade > 0.5 ? '#35b6e8' : '#1d93cf';
  if (kind === 'glacier') return shade > 0.5 ? '#dff6ff' : '#bfe9fa';
  if (kind === 'forest') return shade > 0.5 ? '#2c7a57' : '#297151';
  return shade > 0.5 ? '#f7fcff' : '#e9f4fd';
}
export function peakHeightAt(x, z) {
  let h = 0;
  for (const p of PEAKS) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.w) h = Math.max(h, p.h * (1 - d / p.w));
  }
  return h;
}
export function bearingTo(fromX, fromZ, toX, toZ) {
  return Math.atan2(toX - fromX, toZ - fromZ);
}
export function angleWrap(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
