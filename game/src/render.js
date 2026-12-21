// Chase-view renderer v3: midday alpine valley, frozen lake, villages, red
// ski-plane, drop-predictor X marker, valley minimap, gold priority-mail
// rings, translucent thermal columns and PAPI glide-slope lights.
import { STRIP, TARGETS, TITLE, SUBTITLE, gradeFor, predictDrop, THERMALS, isPriority, papiLights } from './config.js';
import { PEAKS, TREES, CABINS, groundColour, bearingTo, angleWrap } from './world.js';
import { drawInstrumentPanel, drawHudStrip, headingDegrees } from './instruments.js';

const W = 1280, H = 720;
function project(state, x, z, alt) {
  const sinH = Math.sin(state.heading), cosH = Math.cos(state.heading);
  const camX = state.x - sinH * 58, camZ = state.z - cosH * 58, camAlt = state.alt + 20;
  const dx = x - camX, dz = z - camZ;
  const depth = dx * sinH + dz * cosH;
  if (depth < 8) return null;
  const lateral = dx * cosH - dz * sinH;
  const focal = 640;
  let sx = W / 2 + (lateral / depth) * focal;
  let sy = 338 + state.pitch * 260 - ((alt - camAlt) / depth) * focal;
  // gentle world roll against the bank so turns read on the horizon
  const roll = -state.bank * 0.32;
  const ox = sx - W / 2, oy = sy - 338;
  sx = W / 2 + ox * Math.cos(roll) - oy * Math.sin(roll);
  sy = 338 + ox * Math.sin(roll) + oy * Math.cos(roll);
  return { x: sx, y: sy, depth, scale: focal / depth };
}
function poly(ctx, points, fill) {
  ctx.beginPath();
  points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function drawSky(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, 430);
  grad.addColorStop(0, '#1f8fe0'); grad.addColorStop(0.55, '#63c3f2'); grad.addColorStop(1, '#cdefff');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // sun + clouds, drifting against heading
  const sunX = 1080 - angleWrap(state.heading) * 120;
  ctx.fillStyle = '#fff3a6'; ctx.beginPath(); ctx.arc(sunX, 112, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe45e'; ctx.beginPath(); ctx.arc(sunX, 112, 32, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 9; i++) {
    const cx = ((i * 293 - state.heading * 260 - state.x * 0.02) % 1500 + 1500) % 1500 - 110;
    const cy = 96 + (i % 4) * 44;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74, 24, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 46, cy + 8, 54, 19, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 50, cy + 9, 48, 17, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
function drawGround(ctx, state) {
  const cell = 220, range = 3300;
  const cells = [];
  const gx = Math.floor(state.x / cell), gz = Math.floor(state.z / cell);
  const span = Math.ceil(range / cell);
  for (let ix = gx - span; ix <= gx + span; ix++) {
    for (let iz = gz - span; iz <= gz + span; iz++) {
      const x = ix * cell, z = iz * cell;
      const centre = project(state, x + cell / 2, z + cell / 2, 0);
      if (!centre || centre.depth > range) continue;
      if (centre.x < -420 || centre.x > W + 420) continue;
      cells.push({ x, z, depth: centre.depth });
    }
  }
  cells.sort((a, b) => b.depth - a.depth);
  for (const c of cells) {
    const corners = [
      project(state, c.x, c.z, 0), project(state, c.x + cell, c.z, 0),
      project(state, c.x + cell, c.z + cell, 0), project(state, c.x, c.z + cell, 0),
    ];
    if (corners.some((p) => !p)) continue;
    const shade = ((Math.floor(c.x / cell) + Math.floor(c.z / cell)) % 2 + 2) % 2;
    poly(ctx, corners, groundColour(c.x + cell / 2, c.z + cell / 2, shade ? 0.8 : 0.2));
  }
}
function drawPeak(ctx, state, peak) {
  const baseL = project(state, peak.x - peak.w * 0.62, peak.z, 0);
  const baseR = project(state, peak.x + peak.w * 0.62, peak.z, 0);
  const top = project(state, peak.x, peak.z, peak.h);
  if (!baseL || !baseR || !top) return;
  poly(ctx, [baseL, baseR, top], '#5b7fa6');
  const midL = { x: top.x + (baseL.x - top.x) * 0.42, y: top.y + (baseL.y - top.y) * 0.42 };
  const midR = { x: top.x + (baseR.x - top.x) * 0.42, y: top.y + (baseR.y - top.y) * 0.42 };
  poly(ctx, [midL, midR, top], '#ffffff');
  poly(ctx, [top, midR, { x: (midL.x + midR.x) / 2, y: (midL.y + midR.y) / 2 + 8 }], '#d9ecfa');
}
function drawTree(ctx, state, tree) {
  const base = project(state, tree.x, tree.z, 0);
  if (!base || base.depth > 2400) return;
  const h = tree.h * base.scale;
  if (h < 3) return;
  const w = h * 0.42;
  poly(ctx, [{ x: base.x - w, y: base.y }, { x: base.x + w, y: base.y }, { x: base.x, y: base.y - h }], '#14532d');
  poly(ctx, [{ x: base.x - w * 0.62, y: base.y - h * 0.42 }, { x: base.x + w * 0.62, y: base.y - h * 0.42 }, { x: base.x, y: base.y - h * 1.18 }], '#1d7040');
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(base.x, base.y - h * 1.14, Math.max(1.5, h * 0.07), 0, Math.PI * 2); ctx.fill();
}
function drawCabin(ctx, state, cabin) {
  const base = project(state, cabin.x, cabin.z, 0);
  if (!base || base.depth > 2600) return;
  const s = base.scale;
  const w = Math.max(4, 34 * s), h = Math.max(3, 22 * s);
  ctx.fillStyle = cabin.colour;
  ctx.fillRect(base.x - w / 2, base.y - h, w, h);
  poly(ctx, [{ x: base.x - w * 0.62, y: base.y - h }, { x: base.x + w * 0.62, y: base.y - h }, { x: base.x, y: base.y - h * 1.75 }], '#ffffff');
  if (w > 16) { ctx.fillStyle = '#ffe9a8'; ctx.fillRect(base.x - w * 0.14, base.y - h * 0.72, w * 0.28, h * 0.4); }
}
function groundRing(ctx, state, x, z, radius, colour, width) {
  const points = [];
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const p = project(state, x + Math.sin(a) * radius, z + Math.cos(a) * radius, 2);
    if (!p) return;
    points.push(p);
  }
  ctx.beginPath();
  points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke();
}
function drawTarget(ctx, state) {
  const onStrip = state.phase === 'land' || state.phase === 'won';
  const target = onStrip ? STRIP : TARGETS[state.targetIndex];
  if (!target) return;
  const pulse = 1 + Math.sin(state.clock * 4) * 0.08;
  if (onStrip) {
    const hw = STRIP.width / 2, hl = STRIP.length / 2;
    const corners = [
      project(state, STRIP.x - hw, STRIP.z - hl, 1), project(state, STRIP.x + hw, STRIP.z - hl, 1),
      project(state, STRIP.x + hw, STRIP.z + hl, 1), project(state, STRIP.x - hw, STRIP.z + hl, 1),
    ];
    if (corners.every(Boolean)) {
      poly(ctx, corners, '#9fd8f2');
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
      ctx.beginPath(); corners.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)); ctx.closePath(); ctx.stroke();
      for (let i = -3; i <= 3; i++) {
        const a = project(state, STRIP.x, STRIP.z + i * 95 - 34, 2);
        const b = project(state, STRIP.x, STRIP.z + i * 95 + 34, 2);
        if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.strokeStyle = '#ff5147'; ctx.lineWidth = Math.max(2, a.scale * 7); ctx.stroke(); }
      }
    }
    groundRing(ctx, state, STRIP.x, STRIP.z - hl + 130, 62 * pulse, '#ffdf5e', 7);
    // PAPI glide-slope: 4 lights left of the threshold, white above the
    // glide angle, red below — 2 white + 2 red is a perfect 3° approach.
    const lights = papiLights(state);
    lights.forEach((white, i) => {
      const p = project(state, STRIP.x - STRIP.width / 2 - 42 - i * 26, STRIP.z - hl + 130, 7);
      if (!p) return;
      const r = Math.max(5, Math.min(15, p.scale * 17));
      ctx.fillStyle = '#07304f'; ctx.beginPath(); ctx.arc(p.x, p.y, r + 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = white ? '#ffffff' : '#ff2e22';
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    });
    const papiBase = project(state, STRIP.x - STRIP.width / 2 - 80, STRIP.z - hl + 130, 46);
    if (papiBase && state.phase === 'land') {
      ctx.font = 'bold 15px Verdana'; ctx.textAlign = 'center';
      const label = 'PAPI 2W+2R = on glide';
      const tw = ctx.measureText(label).width + 22;
      ctx.fillStyle = 'rgba(7,28,48,0.9)';
      ctx.beginPath(); ctx.roundRect(papiBase.x - tw / 2, papiBase.y - 15, tw, 27, 9); ctx.fill();
      ctx.fillStyle = '#ffdf5e'; ctx.fillText(label, papiBase.x, papiBase.y + 4);
    }
  } else {
    const priority = isPriority(state.targetIndex);
    groundRing(ctx, state, target.x, target.z, 320 * pulse, priority ? 'rgba(255,211,77,0.95)' : 'rgba(255,255,255,0.85)', priority ? 8 : 5);
    groundRing(ctx, state, target.x, target.z, 180 * pulse, priority ? '#ffb400' : '#ff7a1a', 9);
    groundRing(ctx, state, target.x, target.z, 90 * pulse, '#ffdf5e', 8);
    groundRing(ctx, state, target.x, target.z, 35, priority ? '#b8860b' : '#e63b2e', 7);
    // beacon pillar so the village reads from far away (gold for priority)
    const base = project(state, target.x, target.z, 0);
    const top = project(state, target.x, target.z, 330);
    if (base && top) {
      ctx.strokeStyle = priority ? 'rgba(255,180,0,0.65)' : 'rgba(255,122,26,0.55)'; ctx.lineWidth = Math.max(3, base.scale * 26);
      ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(top.x, top.y); ctx.stroke();
      ctx.fillStyle = priority ? '#ffb400' : '#ff7a1a'; ctx.beginPath(); ctx.arc(top.x, top.y, Math.max(6, base.scale * 22), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = `bold ${Math.max(15, Math.min(30, base.scale * 52))}px Verdana`; ctx.textAlign = 'center';
      ctx.fillText(priority ? '★' : '✉', top.x, top.y + 8);
    }
  }
  if (state.mode !== 'playing' && state.mode !== 'paused') return;
  // off-centre direction arrow + distance, always legible
  const dist = Math.hypot(target.x - state.x, target.z - state.z);
  const rel = angleWrap(bearingTo(state.x, state.z, target.x, target.z) - state.heading);
  const ax = W / 2 + Math.sin(rel) * 430, ay = 138 + Math.abs(Math.sin(rel)) * 26;
  ctx.save();
  ctx.translate(ax, ay); ctx.rotate(rel);
  ctx.fillStyle = '#ff7a1a';
  poly(ctx, [{ x: 0, y: -30 }, { x: 19, y: 16 }, { x: 0, y: 6 }, { x: -19, y: 16 }], '#ff7a1a');
  ctx.restore();
  ctx.fillStyle = '#07304f'; ctx.font = 'bold 19px Verdana'; ctx.textAlign = 'center';
  const label = state.phase === 'land' ? `LAND: ${STRIP.name}  ${Math.round(dist)} m`
    : `${state.targetIndex + 1}/10  ${target.name}${isPriority(state.targetIndex) ? '  ★ PRIORITY ×2' : ''}  ${Math.round(dist)} m`;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  const tw = ctx.measureText(label).width + 30;
  ctx.beginPath(); ctx.roundRect(ax - tw / 2, ay + 24, tw, 32, 10); ctx.fill();
  ctx.fillStyle = '#07304f'; ctx.fillText(label, ax, ay + 47);
}
// Thermal columns: translucent rising-air pillars with climbing rings, so
// the free +5 m/s lift reads at a glance over the lake and sunlit slopes.
function drawThermals(ctx, state) {
  for (const t of THERMALS) {
    const base = project(state, t.x, t.z, 0);
    const top = project(state, t.x, t.z, 420);
    if (!base || !top || base.depth > 3400) continue;
    const w = Math.max(6, base.scale * 150);
    const grad = ctx.createLinearGradient(0, top.y, 0, base.y);
    grad.addColorStop(0, 'rgba(255,180,84,0)');
    grad.addColorStop(1, 'rgba(255,150,40,0.30)');
    ctx.fillStyle = grad;
    ctx.fillRect(base.x - w / 2, top.y, w, base.y - top.y);
    for (let i = 0; i < 3; i++) {
      const frac = ((state.clock * 0.22 + i / 3) % 1);
      const alt = 30 + frac * 360;
      groundRing(ctx, state, t.x, t.z, 150 - frac * 55, `rgba(255,170,60,${0.75 - frac * 0.5})`, 4);
      void alt;
    }
    if (base.depth < 1900) {
      ctx.font = 'bold 14px Verdana'; ctx.textAlign = 'center';
      const label = '♨ THERMAL +5 m/s';
      const tw = ctx.measureText(label).width + 20;
      ctx.fillStyle = 'rgba(7,28,48,0.88)';
      ctx.beginPath(); ctx.roundRect(top.x - tw / 2, top.y - 16, tw, 26, 9); ctx.fill();
      ctx.fillStyle = '#ffb054'; ctx.fillText(label, top.x, top.y + 2);
    }
  }
}
// The predictor: simulate a parcel dropped this instant and mark the exact
// landing spot with a pulsing X, so wind drift is visible before release.
function drawPredictor(ctx, state) {
  if (state.mode !== 'playing' || state.phase !== 'drops') return;
  const landing = predictDrop(state);
  const p = project(state, landing.x, landing.z, 2);
  if (!p) return;
  const target = TARGETS[state.targetIndex];
  const dist = target ? Math.hypot(landing.x - target.x, landing.z - target.z) : 9999;
  const colour = dist <= 35 ? '#19c37d' : dist <= 180 ? '#ffdf5e' : '#ffffff';
  const s = Math.max(16, Math.min(38, p.scale * 52)) * (1 + Math.sin(state.clock * 6) * 0.12);
  ctx.lineCap = 'round';
  for (const [stroke, width] of [['rgba(7,28,48,0.9)', 11], [colour, 6]]) {
    ctx.strokeStyle = stroke; ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(p.x - s, p.y - s * 0.55); ctx.lineTo(p.x + s, p.y + s * 0.55);
    ctx.moveTo(p.x + s, p.y - s * 0.55); ctx.lineTo(p.x - s, p.y + s * 0.55);
    ctx.stroke();
  }
  groundRing(ctx, state, landing.x, landing.z, 42, colour, 4);
  ctx.font = 'bold 14px Verdana'; ctx.textAlign = 'center';
  const label = dist <= 320 ? `✕ DROP HERE · ${Math.round(dist)} m` : '✕ predictor — lead the rings';
  const tw = ctx.measureText(label).width + 22;
  // label sits clear of the airframe, tied to the X by a leader line
  const labelX = Math.min(W - tw / 2 - 16, p.x + 235);
  const labelY = Math.max(96, Math.min(560, p.y - 118));
  ctx.strokeStyle = colour; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(labelX - tw / 2 + 12, labelY + 26); ctx.stroke();
  ctx.fillStyle = 'rgba(7,28,48,0.9)';
  ctx.beginPath(); ctx.roundRect(labelX - tw / 2, labelY, tw, 26, 9); ctx.fill();
  ctx.fillStyle = colour; ctx.fillText(label, labelX, labelY + 18);
}
// Valley minimap: plane, next village, delivered villages and the ice strip.
function drawMinimap(ctx, state) {
  if (state.mode === 'start') return;
  const mx = 1092, my = 96, mw = 172, mh = 172;
  const toMap = (x, z) => ({
    x: mx + ((x + 2600) / 5200) * mw,
    y: my + mh - ((z + 3400) / 6200) * mh,
  });
  ctx.save();
  ctx.fillStyle = 'rgba(7,32,54,0.88)';
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 14); ctx.fill();
  ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#35b6e8';
  const lake = toMap(950, -350);
  ctx.beginPath(); ctx.ellipse(lake.x, lake.y, 30, 15, 0, 0, Math.PI * 2); ctx.fill();
  const strip = toMap(STRIP.x, STRIP.z);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(strip.x - 3, strip.y - 11, 6, 22);
  ctx.fillStyle = '#ff5147'; ctx.fillRect(strip.x - 3, strip.y - 2, 6, 4);
  for (const t of THERMALS) {
    const p = toMap(t.x, t.z);
    ctx.fillStyle = 'rgba(255,150,40,0.85)';
    ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
  }
  TARGETS.forEach((t, i) => {
    const p = toMap(t.x, t.z);
    ctx.beginPath(); ctx.arc(p.x, p.y, i === state.targetIndex && state.phase === 'drops' ? 7 : 4, 0, Math.PI * 2);
    ctx.fillStyle = i < state.targetIndex ? '#53e08a' : i === state.targetIndex ? '#ff7a1a' : isPriority(i) ? '#ffd34d' : '#cdefff';
    ctx.fill();
    if (i === state.targetIndex && state.phase === 'drops') {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    }
  });
  const plane = toMap(state.x, state.z);
  ctx.save();
  ctx.translate(plane.x, plane.y); ctx.rotate(state.heading);
  poly(ctx, [{ x: 0, y: -10 }, { x: 7, y: 8 }, { x: 0, y: 4 }, { x: -7, y: 8 }], '#e63b2e');
  ctx.restore();
  ctx.fillStyle = '#bfe3ff'; ctx.font = 'bold 11px Verdana'; ctx.textAlign = 'left';
  ctx.fillText('MAP · N', mx + 10, my + 16);
  ctx.restore();
}
function drawParcels(ctx, state) {
  for (const parcel of state.parcels) {
    const p = project(state, parcel.x, parcel.z, parcel.alt);
    if (!p) continue;
    const s = Math.max(7, p.scale * 15);
    ctx.fillStyle = '#f2a007'; ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s * 0.8);
    ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = 2; ctx.strokeRect(p.x - s / 2, p.y - s / 2, s, s * 0.8);
    ctx.beginPath(); ctx.arc(p.x, p.y - s * 0.85, s * 0.75, Math.PI, 0); ctx.fillStyle = '#e63b2e'; ctx.fill();
  }
  for (const mark of state.marks) {
    groundRing(ctx, state, mark.x, mark.z, 26, mark.good ? '#19c37d' : '#666666', 5);
  }
}
export function drawSkiPlane(ctx, state) {
  const cx = W / 2 + state.bank * 46;
  const cy = 452 + Math.sin(state.clock * 7) * 2 - state.pitch * 34;
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(state.bank * 0.72);
  // soft shadow blob on the snow below (screen-space, sells altitude)
  ctx.fillStyle = 'rgba(20,60,90,0.20)';
  ctx.beginPath(); ctx.ellipse(0, 128, 190, 22, 0, 0, Math.PI * 2); ctx.fill();
  // main wing, big and red with white tips
  ctx.fillStyle = '#c81f16';
  ctx.beginPath(); ctx.roundRect(-292, -34, 584, 42, 20); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.roundRect(-292, -34, 74, 42, 20); ctx.fill();
  ctx.beginPath(); ctx.roundRect(218, -34, 74, 42, 20); ctx.fill();
  ctx.fillStyle = '#8f130d'; ctx.fillRect(-292, 0, 584, 8);
  // tailplane + low fin tucked behind the fuselage (chase view)
  ctx.fillStyle = '#c81f16';
  ctx.beginPath(); ctx.roundRect(-128, 66, 256, 27, 12); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.roundRect(-128, 66, 40, 27, 12); ctx.fill();
  ctx.beginPath(); ctx.roundRect(88, 66, 40, 27, 12); ctx.fill();
  poly(ctx, [{ x: -13, y: 70 }, { x: 13, y: 70 }, { x: 7, y: 30 }, { x: -7, y: 30 }], '#8f130d');
  // fuselage
  const body = ctx.createLinearGradient(0, -66, 0, 84);
  body.addColorStop(0, '#ff5a3c'); body.addColorStop(0.55, '#e63b2e'); body.addColorStop(1, '#a8160f');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 8, 58, 86, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, 34, 58, 15, 0, 0, Math.PI); ctx.fill();
  // cockpit glass with pilot silhouette
  ctx.fillStyle = '#bfeaff';
  ctx.beginPath(); ctx.ellipse(0, -30, 38, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#07304f'; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = '#07304f'; ctx.beginPath(); ctx.arc(0, -34, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-17, -24, 34, 24);
  ctx.fillStyle = '#ffd34d'; ctx.fillRect(-17, -48, 34, 8);
  // nose + spinning prop disc
  ctx.fillStyle = '#7a0f0a'; ctx.beginPath(); ctx.ellipse(0, -78, 24, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(30,30,30,0.5)'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.ellipse(0, -84, 96, 15, state.clock * 2.4 % 0.5 - 0.25, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(0, -84, 10, 0, Math.PI * 2); ctx.fill();
  // ski landing gear
  ctx.strokeStyle = '#33424f'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-34, 58); ctx.lineTo(-72, 104); ctx.moveTo(34, 58); ctx.lineTo(72, 104); ctx.stroke();
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath(); ctx.roundRect(-128, 100, 112, 15, 8); ctx.fill();
  ctx.beginPath(); ctx.roundRect(16, 100, 112, 15, 8); ctx.fill();
  // mail sacks under the wings
  for (const sx of [-150, 150]) {
    ctx.fillStyle = '#f2a007'; ctx.beginPath(); ctx.roundRect(sx - 25, 12, 50, 40, 10); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px Verdana'; ctx.fillText('✉', sx, 40);
  }
  ctx.restore();
}
function banner(ctx, text, colour) {
  if (!text) return;
  ctx.save();
  ctx.font = 'bold 31px Verdana'; ctx.textAlign = 'center';
  const tw = ctx.measureText(text).width + 52;
  ctx.fillStyle = 'rgba(7,28,48,0.9)';
  ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2, 232, tw, 52, 16); ctx.fill();
  ctx.fillStyle = colour; ctx.fillText(text, W / 2, 268);
  ctx.restore();
}
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(7,32,54,0.93)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 24); ctx.fill();
  ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 4; ctx.stroke();
}
function drawStart(ctx, state) {
  panel(ctx, 250, 92, 780, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd34d'; ctx.font = 'bold 58px Verdana';
  ctx.fillText('✉ ' + TITLE.toUpperCase(), W / 2, 168);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 27px Verdana';
  ctx.fillText(SUBTITLE, W / 2, 212);
  ctx.font = '21px Verdana'; ctx.fillStyle = '#cdefff';
  ctx.fillText('Fly the red ski-plane over 10 alpine villages.', W / 2, 258);
  ctx.fillText('★ Gold villages carry priority mail at double points.', W / 2, 290);
  ctx.fillText('Ride 6 thermals (+5 m/s) · gusts to 14 kt · streaks +50%.', W / 2, 322);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px Verdana';
  ctx.fillText('← → / A D  bank      ↑ ↓ / W S  climb · dive', W / 2, 374);
  ctx.fillText('SHIFT / CTRL  throttle      SPACE / CLICK  drop parcel', W / 2, 408);
  ctx.fillText('Mouse steers · wheel = throttle · P pause · M mute', W / 2, 442);
  ctx.fillStyle = '#53e08a'; ctx.font = 'bold 30px Verdana';
  ctx.fillText('▶  PRESS ENTER OR CLICK TO FLY', W / 2, 508);
  ctx.fillStyle = '#ffdf5e'; ctx.font = 'bold 17px Verdana';
  ctx.fillText('Stall below 55 kt · overspeed above 152 kt · watch fuel', W / 2, 540);
}
function drawEnd(ctx, state) {
  panel(ctx, 300, 104, 680, 452);
  ctx.textAlign = 'center';
  const won = state.phase === 'won';
  ctx.fillStyle = won ? '#53e08a' : '#ff6b61'; ctx.font = 'bold 50px Verdana';
  ctx.fillText(won ? '✓ MAIL RUN COMPLETE' : state.endTitle, W / 2, 180);
  ctx.fillStyle = '#ffd34d'; ctx.font = 'bold 92px Verdana';
  ctx.fillText(gradeFor(state.score, state.delivered, won), W / 2, 292);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 27px Verdana';
  ctx.fillText(`SCORE  ${state.score}`, W / 2, 348);
  ctx.font = '22px Verdana'; ctx.fillStyle = '#cdefff';
  ctx.fillText(`Parcels  ${state.delivered}/10   ★ Priority  ${state.priorityHits || 0}/3   Bullseyes  ${state.bullseyes}   Best streak  🔥${state.bestStreak || 0}`, W / 2, 392);
  const avg = state.dropDistances && state.dropDistances.length
    ? Math.round(state.dropDistances.reduce((a, b) => a + b, 0) / state.dropDistances.length) : 0;
  ctx.fillText(`Avg drop error  ${avg} m      Time left  ${Math.max(0, Math.ceil(state.timeLeft))} s      Hull  ${Math.max(0, Math.round(state.hull))}%`, W / 2, 430);
  ctx.fillText(state.endLine, W / 2, 472);
  ctx.fillStyle = '#53e08a'; ctx.font = 'bold 28px Verdana';
  ctx.fillText('↻  PRESS R OR CLICK TO FLY AGAIN', W / 2, 526);
}
export function render(ctx, state) {
  drawSky(ctx, state);
  drawGround(ctx, state);
  const sortedPeaks = [...PEAKS].map((p) => ({ p, d: Math.hypot(p.x - state.x, p.z - state.z) })).sort((a, b) => b.d - a.d);
  for (const { p } of sortedPeaks) drawPeak(ctx, state, p);
  for (const tree of TREES) drawTree(ctx, state, tree);
  for (const cabin of CABINS) drawCabin(ctx, state, cabin);
  drawThermals(ctx, state);
  drawTarget(ctx, state);
  drawParcels(ctx, state);
  drawSkiPlane(ctx, state);
  drawPredictor(ctx, state);
  drawMinimap(ctx, state);
  const target = state.phase === 'land' ? STRIP : TARGETS[state.targetIndex];
  const targetLabel = state.phase === 'won' ? 'ALL 10 DELIVERED — landed on ICE STRIP 36'
    : state.phase === 'land' ? 'FINAL: land northbound on ICE STRIP 36, under 95 kt'
    : target ? `NEXT DROP ${state.targetIndex + 1}/10: ${target.name}${isPriority(state.targetIndex) ? ' ★ PRIORITY ×2' : ''} — SPACE to drop` : '';
  drawHudStrip(ctx, state, targetLabel);
  drawInstrumentPanel(ctx, state);
  // controls footer, small but always present
  ctx.fillStyle = 'rgba(7,28,48,0.78)';
  ctx.beginPath(); ctx.roundRect(14, 664, 210, 44, 10); ctx.fill();
  ctx.beginPath(); ctx.roundRect(1056, 664, 210, 44, 10); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px Verdana'; ctx.textAlign = 'left';
  ctx.fillText('←→ bank  ↑↓ pitch', 28, 683);
  ctx.fillText('SHIFT throttle  P pause', 28, 701);
  ctx.textAlign = 'right';
  ctx.fillText('SPACE drop parcel', 1252, 683);
  ctx.fillText(state.muted ? 'M unmute' : 'M mute', 1252, 701);
  if (state.thermalLift > 0 && state.mode === 'playing') {
    ctx.font = 'bold 17px Verdana'; ctx.textAlign = 'center';
    const label = '♨ THERMAL +5 m/s — free climb';
    const tw = ctx.measureText(label).width + 30;
    ctx.fillStyle = 'rgba(122,58,0,0.92)';
    ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2, 96, tw, 32, 11); ctx.fill();
    ctx.fillStyle = '#ffd9a8'; ctx.fillText(label, W / 2, 118);
  }
  if (state.warning) banner(ctx, state.warning, '#ff6b61');
  else if (state.banner && state.bannerUntil > state.clock) banner(ctx, state.banner, '#53e08a');
  if (state.mode === 'start') drawStart(ctx, state);
  if (state.mode === 'paused') banner(ctx, '❚❚ PAUSED — P to resume', '#ffd34d');
  if (state.mode === 'end') drawEnd(ctx, state);
  void headingDegrees;
}
