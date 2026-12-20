// Synthesised WebAudio: engine hum, parcel whistle, delivery chime, warnings. No assets.
export class FlightAudio {
  constructor() { this.ctx = null; this.muted = false; this.engine = null; this.engineGain = null; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.engine = this.ctx.createOscillator();
    this.engine.type = 'sawtooth';
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    this.engine.connect(filter).connect(this.engineGain).connect(this.ctx.destination);
    this.engine.start();
  }
  setEngine(throttle, flying) {
    if (!this.ctx || !this.engine) return;
    const t = this.ctx.currentTime;
    this.engine.frequency.setTargetAtTime(58 + throttle * 74, t, 0.08);
    this.engineGain.gain.setTargetAtTime(this.muted || !flying ? 0 : 0.018 + throttle * 0.03, t, 0.1);
  }
  tone(freq, seconds, type = 'sine', volume = 0.12, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(); const gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + seconds + 0.02);
  }
  drop() { this.tone(880, 0.35, 'sine', 0.07); if (this.ctx && !this.muted) this.tone(520, 0.4, 'sine', 0.05, 0.12); }
  delivered(bullseye) { [660, 880, bullseye ? 1320 : 990].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.13, i * 0.09)); }
  missed() { this.tone(220, 0.3, 'triangle', 0.1); this.tone(174, 0.4, 'triangle', 0.1, 0.14); }
  warning() { this.tone(1180, 0.12, 'square', 0.045); }
  crash() { this.tone(72, 0.7, 'sawtooth', 0.2); this.tone(48, 0.9, 'triangle', 0.2, 0.08); }
  landed() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.13, i * 0.11)); }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
