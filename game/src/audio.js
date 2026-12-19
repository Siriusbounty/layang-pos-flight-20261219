// audio.js — tiny WebAudio soundscape: wind, string plucks, ring bells.
// Starts only after the first user interaction; M toggles mute.

export function createAudio() {
  let ctx = null;
  let windGain = null;
  let windFilter = null;
  let muted = false;

  function ensureStarted() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.96 + white * 0.04;
      data[i] = last * 3.2;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 480;
    windFilter.Q.value = 0.6;
    windGain = ctx.createGain();
    windGain.gain.value = 0.0;
    source.connect(windFilter).connect(windGain).connect(ctx.destination);
    source.start();
  }

  function tone(freq, dur, type, volume, slideTo) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  }

  return {
    ensureStarted,
    toggleMute() { muted = !muted; if (windGain) windGain.gain.value = muted ? 0 : windGain.gain.value; return muted; },
    get muted() { return muted; },
    updateWind(speed, tension) {
      if (!ctx || !windGain) return;
      const target = muted ? 0 : 0.015 + speed * 0.0011 + Math.max(0, tension - 70) * 0.0009;
      windGain.gain.setTargetAtTime(target, ctx.currentTime, 0.25);
      windFilter.frequency.setTargetAtTime(340 + speed * 11 + tension * 2.2, ctx.currentTime, 0.3);
    },
    pluckString(tension) { tone(180 + tension * 4.4, 0.32, 'triangle', 0.12, 140 + tension * 3.4); },
    creakWarning() { tone(96, 0.18, 'sawtooth', 0.045, 72); },
    ringBell(centred) {
      tone(880, 0.7, 'sine', 0.16);
      tone(1318, 0.55, 'sine', 0.1);
      if (centred > 0.6) tone(1760, 0.8, 'sine', 0.09);
    },
    thud() { tone(74, 0.4, 'sine', 0.28, 40); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.6, 'triangle', 0.14), i * 150)); },
  };
}
