// Synthesized WebAudio: water bed, cast, plip, bite bell, reel clicks, fanfare, coins.
export function createAudio() {
  let ctx = null, master = null, muted = false, waterGain = null;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(ctx.destination);
    startWater();
    return true;
  }
  function startWater() {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; d[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
    waterGain = ctx.createGain(); waterGain.gain.value = 0.05;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.022;
    lfo.connect(lfoGain); lfoGain.connect(waterGain.gain);
    src.connect(filt); filt.connect(waterGain); waterGain.connect(master);
    src.start(); lfo.start();
  }
  function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator(); const g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(master); osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  function noise(dur, vol, freq, delay = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filt = ctx.createBiquadFilter(); filt.type = 'bandpass'; filt.frequency.value = freq; filt.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(filt); filt.connect(g); g.connect(master); src.start(t0);
  }
  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.55; return muted; },
    get muted() { return muted; },
    cast() { noise(0.35, 0.16, 1400); tone(620, 0.3, 'sine', 0.05, 240); },
    plip() { tone(520, 0.16, 'sine', 0.22, 180); noise(0.12, 0.1, 900); },
    nibble() { tone(880, 0.07, 'triangle', 0.1); },
    bite() { tone(1320, 0.22, 'triangle', 0.28); tone(1760, 0.3, 'triangle', 0.22, null, 0.09); },
    hook(perfect) { noise(0.18, 0.2, 700); tone(perfect ? 990 : 660, 0.25, 'square', 0.08, 1320); },
    reelTick() { tone(1900 + Math.random() * 500, 0.03, 'square', 0.035); },
    creak() { tone(140, 0.18, 'sawtooth', 0.05, 90); },
    snap() { noise(0.25, 0.3, 2600); tone(300, 0.4, 'sawtooth', 0.12, 60); },
    splash(big) { noise(big ? 0.6 : 0.3, big ? 0.32 : 0.16, 600); tone(220, 0.3, 'sine', 0.12, 70); },
    coin() { tone(1568, 0.12, 'square', 0.07); tone(2093, 0.2, 'square', 0.07, null, 0.07); },
    buy() { tone(784, 0.12, 'triangle', 0.16); tone(1047, 0.18, 'triangle', 0.16, null, 0.08); this.coin(); },
    fanfare(big) {
      const notes = big ? [523, 659, 784, 1047, 1319] : [523, 659, 784, 1047];
      notes.forEach((n, i) => tone(n, 0.34, 'triangle', 0.2, null, i * 0.11));
      if (big) notes.forEach((n, i) => tone(n * 2, 0.3, 'sine', 0.07, null, i * 0.11 + 0.03));
    },
    quest() { [659, 880, 1175].forEach((n, i) => tone(n, 0.28, 'triangle', 0.18, null, i * 0.1)); },
    ui() { tone(740, 0.06, 'triangle', 0.08); },
  };
}
