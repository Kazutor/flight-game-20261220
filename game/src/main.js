// Glacier Mail Run v3 game loop: flight model, crosswind gusts, combo streak,
// parcel drops with a landing predictor, priority mail at double points,
// thermal lift columns, PAPI-guided landing finale, input.
import {
  TARGETS, STRIP, TIME_LIMIT, STALL_KT, OVERSPEED_KT, scoreForDistance,
  WIND_PERIOD_S, comboMultiplier, gustFor, windVector, windLabel,
  isPriority, PRIORITY_MULTIPLIER, thermalLiftAt,
} from './config.js';
import { peakHeightAt, angleWrap } from './world.js';
import { render } from './render.js';
import { FlightAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = new FlightAudio();
const keys = new Set();
let mouseBank = null, mousePitch = null;

function freshState() {
  return {
    mode: 'start', phase: 'drops', clock: 0,
    x: 0, z: -3250, alt: 285, heading: 0, bank: 0, pitch: 0.04,
    speed: 112, throttle: 0.62, fuel: 100, hull: 100,
    timeLeft: TIME_LIMIT, score: 0, delivered: 0, bullseyes: 0,
    streak: 0, bestStreak: 0, dropDistances: [], priorityHits: 0, thermalLift: 0,
    windKt: gustFor(1).kt, windFromDeg: gustFor(1).fromDeg, windClock: 0, gustCount: 1,
    targetIndex: 0, parcels: [], marks: [], dropCooldown: 0,
    banner: '', bannerUntil: 0, warning: '', warningClock: 0,
    endTitle: '', endLine: '', muted: false, sink: 0,
  };
}
let state = freshState();

function reset(mode) {
  const muted = state.muted;
  state = freshState();
  state.mode = mode;
  state.muted = muted;
}
function say(text) { state.banner = text; state.bannerUntil = state.clock + 2.6; }
function endRun(won, title, line) {
  state.mode = 'end';
  state.phase = won ? 'won' : 'lost';
  state.endTitle = title;
  state.endLine = line;
  audio.setEngine(0, false);
  if (won) audio.landed(); else audio.crash();
}
function dropParcel() {
  if (state.mode !== 'playing' || state.phase !== 'drops' || state.dropCooldown > 0) return;
  const sinH = Math.sin(state.heading), cosH = Math.cos(state.heading);
  const speedMs = state.speed * 0.514;
  state.parcels.push({
    x: state.x, z: state.z, alt: state.alt - 6,
    vx: sinH * speedMs, vz: cosH * speedMs, vy: 0,
  });
  state.dropCooldown = 1.1;
  audio.drop();
}
function settleParcel(parcel) {
  const target = TARGETS[state.targetIndex];
  if (!target) return;
  const dist = Math.hypot(parcel.x - target.x, parcel.z - target.z);
  const band = scoreForDistance(dist);
  state.marks.push({ x: parcel.x, z: parcel.z, good: Boolean(band) });
  if (state.marks.length > 14) state.marks.shift();
  state.dropDistances.push(Math.round(dist));
  if (!band) {
    state.streak = 0;
    say(`✗ MISSED ${target.name} by ${Math.round(dist)} m — streak lost, circle back!`);
    audio.missed();
    return;
  }
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  const centreBonus = Math.max(0, Math.round((320 - dist) / 4));
  const mult = comboMultiplier(state.streak);
  const priority = isPriority(state.targetIndex);
  if (priority) state.priorityHits += 1;
  const gained = Math.round((band.points + centreBonus) * mult * (priority ? PRIORITY_MULTIPLIER : 1));
  state.score += gained;
  state.delivered += 1;
  if (band.label === 'BULLSEYE') state.bullseyes += 1;
  audio.delivered(band.label === 'BULLSEYE');
  state.targetIndex += 1;
  const comboNote = `${priority ? '  ★ PRIORITY ×2' : ''}${mult > 1 ? `  🔥×${mult.toFixed(1)} streak ${state.streak}` : ''}`;
  if (state.targetIndex >= TARGETS.length) {
    state.phase = 'land';
    say(`✓ ALL 10 DELIVERED +${gained}${comboNote} — LAND ON THE ICE STRIP!`);
  } else {
    say(`✓ ${band.label} ${target.name} +${gained}  (${Math.round(dist)} m)${comboNote}`);
  }
}
function update(dt) {
  state.clock += dt;
  if (state.mode !== 'playing') { audio.setEngine(state.throttle, state.mode === 'start'); return; }
  state.timeLeft -= dt;
  state.dropCooldown = Math.max(0, state.dropCooldown - dt);
  // crosswind gust schedule: a fresh measured gust every WIND_PERIOD_S
  state.windClock += dt;
  if (state.windClock >= WIND_PERIOD_S || state.gustCount === 0) {
    state.windClock = 0;
    state.gustCount += 1;
    const gust = gustFor(state.gustCount);
    state.windKt = gust.kt;
    state.windFromDeg = gust.fromDeg;
    if (state.gustCount > 1) say(`💨 Wind shifts: ${windLabel(state)} — parcels will drift!`);
  }
  if (state.timeLeft <= 0) return endRun(false, '⏱ OUT OF TIME', 'The valley post office has closed for the day.');

  const left = keys.has('arrowleft') || keys.has('a');
  const right = keys.has('arrowright') || keys.has('d');
  const climb = keys.has('arrowup') || keys.has('w');
  const dive = keys.has('arrowdown') || keys.has('s');
  let bankTarget = (right ? 0.72 : 0) + (left ? -0.72 : 0);
  let pitchTarget = (climb ? 0.34 : 0) + (dive ? -0.38 : 0);
  if (mouseBank !== null && !left && !right) bankTarget = mouseBank;
  if (mousePitch !== null && !climb && !dive) pitchTarget = mousePitch;
  state.bank += (bankTarget - state.bank) * Math.min(1, dt * 4.2);
  state.pitch += (pitchTarget - state.pitch) * Math.min(1, dt * 3.4);
  if (keys.has('shift')) state.throttle = Math.min(1, state.throttle + dt * 0.55);
  if (keys.has('control')) state.throttle = Math.max(0, state.throttle - dt * 0.55);

  const turnRate = Math.tan(state.bank) * 9.81 / Math.max(28, state.speed * 0.514);
  state.heading = angleWrap(state.heading + turnRate * dt);
  const targetSpeed = 42 + state.throttle * 128 - state.pitch * 58;
  state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 0.55);
  state.fuel -= dt * (0.16 + state.throttle * 0.34);
  if (state.fuel <= 0) { state.fuel = 0; state.throttle = 0; }

  const stalled = state.speed < STALL_KT;
  const overspeed = state.speed > OVERSPEED_KT;
  // thermal columns lift the plane for free — climb without burning fuel
  state.thermalLift = thermalLiftAt(state.x, state.z, state.alt);
  state.sink = Math.sin(state.pitch) * state.speed * 0.514 - (stalled ? 13 : 0) + state.thermalLift;
  state.alt += state.sink * dt;
  const speedMs = state.speed * 0.514;
  const wind = windVector(state);
  state.x += (Math.sin(state.heading) * speedMs + wind.x * 0.35) * dt;
  state.z += (Math.cos(state.heading) * speedMs + wind.z * 0.35) * dt;
  // soft valley walls: steer back toward the mail circuit
  const radius = Math.hypot(state.x, state.z + 200);
  if (radius > 3600) {
    const home = Math.atan2(-state.x, -200 - state.z);
    state.heading = angleWrap(state.heading + angleWrap(home - state.heading) * dt * 0.7);
  }
  state.warning = '';
  if (stalled) state.warning = '⚠ STALL — nose down, add throttle!';
  else if (overspeed) state.warning = '⚠ OVERSPEED — ease the throttle!';
  else if (state.fuel < 18 && state.fuel > 0) state.warning = '⚠ LOW FUEL';
  else if (state.fuel <= 0) state.warning = '⚠ ENGINE OUT — glide to the strip!';
  if (state.warning && state.clock - state.warningClock > 1.4) { state.warningClock = state.clock; audio.warning(); }
  if (overspeed) state.hull -= dt * 2.2;

  for (const parcel of state.parcels) {
    parcel.vy -= 26 * dt;
    // drag pulls the parcel toward the wind vector, exactly as predictDrop does
    parcel.vx += (wind.x - parcel.vx) * dt * 0.32;
    parcel.vz += (wind.z - parcel.vz) * dt * 0.32;
    parcel.x += parcel.vx * dt; parcel.z += parcel.vz * dt; parcel.alt += parcel.vy * dt;
  }
  const landed = state.parcels.filter((p) => p.alt <= 0);
  state.parcels = state.parcels.filter((p) => p.alt > 0);
  landed.forEach(settleParcel);

  const peak = peakHeightAt(state.x, state.z);
  if (peak > 60 && state.alt < peak) {
    state.hull -= 55;
    state.alt = peak + 45;
    say('✗ CLIPPED A PEAK — hull damaged!');
    audio.crash();
    if (state.hull <= 0) return endRun(false, '✗ DOWN IN THE SNOW', 'The rescue sled found the mail, if not the schedule.');
  }
  if (state.alt <= 4) {
    const onStrip = Math.abs(state.x - STRIP.x) < STRIP.width / 2 + 14 && Math.abs(state.z - STRIP.z) < STRIP.length / 2;
    const aligned = Math.abs(angleWrap(state.heading - STRIP.heading)) < 0.45;
    if (state.phase === 'land' && onStrip && aligned && state.speed < 98 && state.sink > -9) {
      const centre = Math.max(0, 700 - Math.round(Math.abs(state.x - STRIP.x) * 8));
      const gentle = Math.max(0, 500 - Math.round(Math.abs(state.sink) * 55));
      const timeBonus = Math.round(state.timeLeft) * 4;
      state.score += 800 + centre + gentle + timeBonus;
      state.alt = 4;
      return endRun(true, '', `Ice-strip landing +${800 + centre + gentle + timeBonus} (centre ${centre}, gentle ${gentle}, time ${timeBonus}).`);
    }
    if (state.phase === 'land' && onStrip && state.speed >= 98) {
      state.hull -= 30; state.alt = 70; state.pitch = 0.22;
      say('✗ TOO FAST TO LAND — go around, under 95 kt!');
      audio.crash();
      if (state.hull <= 0) return endRun(false, '✗ SKIS IN THE SNOWDRIFT', 'A slower approach would have saved the landing.');
    } else {
      return endRun(false, '✗ DOWN IN THE SNOW', state.phase === 'land' ? 'The ice strip was the only safe place to touch down.' : 'Deliver all 10 parcels before landing.');
    }
  }
  if (state.hull <= 0) return endRun(false, '✗ AIRFRAME GAVE UP', 'Throttle and turn discipline keep a ski-plane whole.');
  audio.setEngine(state.throttle, true);
}

function startFlying() {
  audio.start();
  if (state.mode === 'start') state.mode = 'playing';
  else if (state.mode === 'end') reset('playing');
}
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(key)) event.preventDefault();
  keys.add(key);
  if (key === 'enter' && state.mode === 'start') startFlying();
  if (key === 'r' && (state.mode === 'end' || state.mode === 'playing')) { audio.start(); reset('playing'); }
  if (key === ' ' && state.mode === 'playing') dropParcel();
  if (key === 'p' || key === 'escape') {
    if (state.mode === 'playing') state.mode = 'paused';
    else if (state.mode === 'paused') state.mode = 'playing';
  }
  if (key === 'm') { audio.start(); state.muted = audio.toggleMute(); }
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  mouseBank = Math.max(-0.8, Math.min(0.8, ((event.clientX - rect.left) / rect.width - 0.5) * 1.7));
  mousePitch = Math.max(-0.42, Math.min(0.38, (0.46 - (event.clientY - rect.top) / rect.height) * 0.95));
});
canvas.addEventListener('pointerdown', () => {
  if (state.mode === 'start' || state.mode === 'end') startFlying();
  else dropParcel();
});
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  state.throttle = Math.max(0, Math.min(1, state.throttle - Math.sign(event.deltaY) * 0.07));
}, { passive: false });

// Deterministic screenshot poses (?shot=cover|start|play|end), real game state throughout.
const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'cover' || shot === 'play') {
  state.mode = 'playing';
  state.x = -820; state.z = -2280; state.alt = 265; state.heading = 0.06;
  state.bank = 0.34; state.pitch = 0.03; state.speed = 118; state.throttle = 0.68;
  state.score = shot === 'cover' ? 2450 : 1750;
  state.delivered = shot === 'cover' ? 2 : 2;
  state.targetIndex = shot === 'cover' ? 2 : 1;
  state.timeLeft = shot === 'cover' ? 196 : 198;
  state.fuel = 78;
  state.streak = shot === 'cover' ? 2 : 2;
  state.priorityHits = shot === 'cover' ? 0 : 0;
  state.thermalLift = shot === 'play' ? 5 : 0;
  state.bestStreak = state.streak;
  state.windKt = shot === 'cover' ? 11 : 8;
  state.windFromDeg = shot === 'cover' ? 270 : 315;
  state.gustCount = 4;
  if (shot === 'play') { state.alt = 185; state.bank = -0.4; state.speed = 96; state.throttle = 0.48; state.pitch = -0.06; }
  const target = TARGETS[state.targetIndex];
  // offset approach so the rings and the predictor X sit beside the plane
  state.x = target.x - 380; state.z = target.z - 680; state.heading = 0.5;
  state.parcels.push({ x: target.x - 120, z: target.z - 300, alt: 145, vx: 14, vz: 40, vy: -18 });
  say(shot === 'cover' ? '★ PRIORITY MAIL ×2 — Firhaven ahead!' : '♨ THERMAL +5 m/s — free climb!');
}
if (shot === 'end') {
  state.mode = 'end'; state.phase = 'won'; state.targetIndex = 10;
  state.score = 10480; state.delivered = 10; state.bullseyes = 4; state.priorityHits = 3;
  state.bestStreak = 6; state.dropDistances = [22, 61, 140, 28, 84, 31, 205, 47, 96, 58];
  state.windKt = 9; state.windFromDeg = 225;
  state.timeLeft = 63; state.fuel = 31; state.hull = 92;
  state.x = 0; state.z = STRIP.z + 120; state.alt = 60; state.heading = 0; state.speed = 72; state.throttle = 0.25;
  state.endLine = 'Ice-strip landing +2,112 (centre 640, gentle 420, time 252).';
}
window.__glacierMail = { get state() { return state; }, dropParcel, reset };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  else state.clock += dt;
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
