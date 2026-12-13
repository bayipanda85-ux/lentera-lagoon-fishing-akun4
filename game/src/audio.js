// Lentera Lagoon — tiny WebAudio synth: water, cast, bite, reel, catch fanfare.
// No audio files; everything is oscillators and filtered noise, made on first input.
export class LagoonAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.reelNodes = null;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startWater();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  noiseBuffer(seconds = 2) {
    const rate = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, rate * seconds, rate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    return buf;
  }

  startWater() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(3);
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.055;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 130;
    lfo.connect(lfoGain).connect(filter.frequency);
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    lfo.start();
  }

  tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  splash(big = false) {
    if (!this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(0.5);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(big ? 700 : 1100, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.35);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(big ? 0.3 : 0.16, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.4);
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
  }

  cast() { this.tone(900, 0.28, 'sine', 0.05, 240); }
  plip() { this.tone(620, 0.12, 'sine', 0.12, 190); this.splash(false); }
  nibble() { this.tone(340, 0.07, 'triangle', 0.08, 260); }
  bite() { this.tone(1180, 0.16, 'square', 0.07, 880); this.tone(1560, 0.2, 'sine', 0.12, 1240, 0.05); }
  hook() { this.splash(true); this.tone(220, 0.25, 'triangle', 0.18, 440); }
  snap() { this.tone(1400, 0.12, 'sawtooth', 0.14, 120); this.splash(true); }
  coin() { this.tone(1320, 0.09, 'square', 0.06); this.tone(1760, 0.16, 'square', 0.06, null, 0.07); }
  buy() { this.coin(); this.tone(990, 0.2, 'triangle', 0.1, null, 0.13); }
  deny() { this.tone(196, 0.18, 'triangle', 0.12, 147); }
  quest() { [660, 880, 1100].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.12, null, i * 0.09)); }

  fanfare(rare = false) {
    const notes = rare ? [523, 659, 784, 1047, 1319, 1568] : [523, 659, 784, 1047];
    notes.forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.14, null, i * 0.1));
    this.splash(true);
  }

  setReeling(on, tension = 0) {
    if (!this.ctx) return;
    if (on && !this.reelNodes) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 90;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.028;
      osc.connect(filter).connect(gain).connect(this.master);
      osc.start();
      this.reelNodes = { osc, gain };
    }
    if (this.reelNodes) {
      this.reelNodes.osc.frequency.value = 80 + tension * 190;
      this.reelNodes.gain.gain.value = on ? 0.02 + tension * 0.035 : 0;
      if (!on) {
        const nodes = this.reelNodes;
        this.reelNodes = null;
        setTimeout(() => { try { nodes.osc.stop(); } catch { /* already stopped */ } }, 120);
      }
    }
  }
}
