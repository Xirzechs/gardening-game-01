// Sunpetal Garden — sound.
// One clear job: every sound is synthesized with WebAudio, no audio files at all.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.rainNodes = null;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopRain();
    return this.muted;
  }

  // A short oscillator blip with a pitch slide.
  blip(freqA, freqB, dur, type, vol) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqA, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // Filtered noise burst: water, rain, digging.
  noise(dur, filterFreq, vol, type) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = type || 'bandpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
  }

  plant() {
    this.blip(320, 180, 0.12, 'triangle', 0.14);
    this.noise(0.08, 500, 0.08, 'lowpass');
  }

  water() {
    this.noise(0.35, 2400, 0.16, 'bandpass');
    this.blip(700, 300, 0.25, 'sine', 0.05);
  }

  harvest() {
    this.blip(523, 523, 0.09, 'sine', 0.12);
    setTimeout(() => this.blip(659, 659, 0.09, 'sine', 0.12), 70);
    setTimeout(() => this.blip(784, 784, 0.16, 'sine', 0.14), 140);
  }

  coin() {
    this.blip(988, 1319, 0.12, 'sine', 0.1);
  }

  buy() {
    this.blip(440, 660, 0.1, 'triangle', 0.12);
  }

  error() {
    this.blip(160, 110, 0.18, 'square', 0.06);
  }

  shoo() {
    this.blip(900, 200, 0.15, 'sawtooth', 0.05);
  }

  weed() {
    this.noise(0.12, 300, 0.12, 'lowpass');
  }

  dayEnd() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => setTimeout(() => this.blip(n, n, 0.18, 'sine', 0.11), i * 110));
  }

  click() {
    this.blip(600, 500, 0.05, 'square', 0.05);
  }

  chirp() {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const base = 2200 + Math.random() * 1200;
    this.blip(base, base * 1.4, 0.09, 'sine', 0.035);
    setTimeout(() => this.blip(base * 1.2, base * 0.9, 0.07, 'sine', 0.03), 120);
  }

  startRain() {
    if (this.muted || this.rainNodes) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.value = 0.045;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
    this.rainNodes = { src, gain };
  }

  stopRain() {
    if (!this.rainNodes) return;
    try { this.rainNodes.src.stop(); } catch { /* already stopped */ }
    this.rainNodes = null;
  }
}
