// Lit instrument panel inset and the always-visible ALT / SPD / HDG HUD strip,
// plus the v2 crosswind readout and combo-streak chip.
import { windLabel, comboMultiplier } from './config.js';
export function headingDegrees(state) {
  return ((Math.round(state.heading * 180 / Math.PI) % 360) + 360) % 360;
}
function gauge(ctx, x, y, r, label, value, min, max, unit, danger) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#101c28'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = danger ? '#ff5147' : '#ffd34d'; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
    ctx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3));
    ctx.strokeStyle = '#eaf6ff'; ctx.lineWidth = i % 5 === 0 ? 3 : 1.5; ctx.stroke();
  }
  const frac = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const a = Math.PI * 0.75 + frac * Math.PI * 1.5;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (r - 12), y + Math.sin(a) * (r - 12));
  ctx.strokeStyle = '#ffdf5e'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.fillStyle = '#bfe3ff'; ctx.font = 'bold 10px Verdana'; ctx.textAlign = 'center';
  ctx.fillText(label, x, y - 20);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px Verdana';
  ctx.fillText(`${Math.round(value)}${unit}`, x, y + 30);
  ctx.restore();
}
function attitude(ctx, x, y, r, state) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y); ctx.rotate(-state.bank);
  const pitchPx = state.pitch * 90;
  ctx.fillStyle = '#2f9be8'; ctx.fillRect(-r - 8, -r - 8, (r + 8) * 2, r + 8 + pitchPx);
  ctx.fillStyle = '#eef7ff'; ctx.fillRect(-r - 8, pitchPx, (r + 8) * 2, r + 8);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-r, pitchPx - 2, r * 2, 4);
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.lineWidth = 4; ctx.strokeStyle = '#ffd34d'; ctx.stroke();
  ctx.strokeStyle = '#ffdf5e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 28, y); ctx.lineTo(x - 9, y); ctx.moveTo(x + 9, y); ctx.lineTo(x + 28, y); ctx.stroke();
  ctx.fillStyle = 'rgba(7,32,54,0.85)';
  ctx.beginPath(); ctx.roundRect(x - 34, y + r - 24, 68, 17, 8); ctx.fill();
  ctx.fillStyle = '#bfe3ff'; ctx.font = 'bold 10px Verdana'; ctx.textAlign = 'center';
  ctx.fillText('HORIZON', x, y + r - 12);
  ctx.restore();
}
export function drawInstrumentPanel(ctx, state) {
  const y = 604;
  ctx.save();
  ctx.fillStyle = 'rgba(8,24,40,0.94)';
  ctx.beginPath(); ctx.roundRect(238, y, 804, 112, 18); ctx.fill();
  ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3; ctx.stroke();
  gauge(ctx, 322, y + 56, 47, 'AIRSPEED', state.speed, 0, 180, 'kt', state.speed < 55 || state.speed > 152);
  attitude(ctx, 452, y + 56, 47, state);
  gauge(ctx, 582, y + 56, 47, 'ALTIMETER', state.alt * 3.281, 0, 4000, 'ft', state.alt < 70);
  gauge(ctx, 712, y + 56, 47, 'COMPASS', headingDegrees(state), 0, 360, '°', false);
  gauge(ctx, 842, y + 56, 47, 'FUEL', state.fuel, 0, 100, '%', state.fuel < 20);
  // throttle lever + hull lamp at the panel's right edge
  ctx.fillStyle = '#bfe3ff'; ctx.font = 'bold 11px Verdana'; ctx.textAlign = 'center';
  ctx.fillText('THROTTLE', 958, y + 22);
  ctx.fillStyle = '#22384d'; ctx.beginPath(); ctx.roundRect(946, y + 30, 24, 62, 8); ctx.fill();
  ctx.fillStyle = '#ff5147'; ctx.beginPath(); ctx.roundRect(946, y + 30 + (1 - state.throttle) * 62, 24, state.throttle * 62, 8); ctx.fill();
  ctx.fillStyle = state.hull > 45 ? '#53e08a' : '#ff5147';
  ctx.beginPath(); ctx.arc(958, y + 104, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
export function drawHudStrip(ctx, state, targetLabel) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,28,48,0.88)';
  ctx.beginPath(); ctx.roundRect(14, 10, 1252, 70, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,77,0.9)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd34d'; ctx.font = 'bold 15px Verdana';
  ctx.fillText('✉ GLACIER MAIL RUN', 30, 38);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 24px Verdana';
  ctx.fillText(`ALT ${Math.max(0, Math.round(state.alt * 3.281))} ft`, 300, 50);
  ctx.fillText(`SPD ${Math.round(state.speed)} kt`, 520, 50);
  ctx.fillText(`HDG ${String(headingDegrees(state)).padStart(3, '0')}°`, 720, 50);
  ctx.fillStyle = state.timeLeft < 30 ? '#ff6b61' : '#ffffff';
  ctx.fillText(`⏱ ${Math.max(0, Math.ceil(state.timeLeft))}s`, 910, 50);
  ctx.fillStyle = '#ffd34d';
  ctx.fillText(`★ ${state.score}`, 1032, 48);
  ctx.fillStyle = '#bfe3ff'; ctx.font = 'bold 14px Verdana';
  ctx.fillText(targetLabel, 30, 70);
  // v2 chips: measured crosswind and the live combo multiplier
  ctx.textAlign = 'center';
  ctx.fillStyle = '#53e08a'; ctx.font = 'bold 15px Verdana';
  ctx.fillText(`💨 ${windLabel(state)}`, 700, 70);
  if (state.streak >= 2) {
    ctx.fillStyle = '#ff9f43';
    ctx.fillText(`🔥 STREAK ${state.streak} · ×${comboMultiplier(state.streak).toFixed(1)}`, 880, 70);
  }
  ctx.textAlign = 'right'; ctx.fillStyle = '#bfe3ff'; ctx.font = 'bold 14px Verdana';
  ctx.fillText(`DROPS ${state.delivered}/10   HULL ${Math.max(0, Math.round(state.hull))}%`, 1248, 70);
  ctx.restore();
}
