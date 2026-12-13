// Generated sound for Dawnlight Angler: every effect and the gentle ambience are WebAudio
// oscillators and filtered noise made in code — no audio files, no network.

let ctx = null;
let master = null;
let ambientStarted = false;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  if (!ensureContext()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain = 0.25, freq = 900, delay = 0) {
  if (!ensureContext()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export function playCast() {
  noiseBurst(0.28, 0.16, 1400);
  tone(620, 0.18, 'sine', 0.05, 980);
}

export function playSplash(big = false) {
  noiseBurst(big ? 0.4 : 0.22, big ? 0.3 : 0.18, big ? 700 : 1000);
  tone(big ? 210 : 300, 0.16, 'sine', 0.08, 120);
}

export function playNibble() {
  tone(840, 0.07, 'triangle', 0.1);
}

export function playBite() {
  tone(1180, 0.12, 'triangle', 0.22);
  tone(1560, 0.16, 'triangle', 0.2, null, 0.08);
  playSplash(true);
}

export function playReelClick() {
  noiseBurst(0.03, 0.08, 2600);
}

export function playSurge() {
  tone(180, 0.3, 'sawtooth', 0.1, 90);
  playSplash(true);
}

export function playSnap() {
  noiseBurst(0.12, 0.3, 3000);
  tone(1400, 0.2, 'square', 0.08, 200);
}

export function playCatch(rare = false) {
  const notes = rare ? [523, 659, 784, 1046, 1318] : [523, 659, 784];
  notes.forEach((n, i) => tone(n, 0.22, 'triangle', 0.18, null, i * 0.09));
  playSplash(true);
}

export function playCoin() {
  tone(1320, 0.08, 'square', 0.1);
  tone(1760, 0.14, 'square', 0.1, null, 0.06);
}

export function startAmbience() {
  if (!ensureContext() || ambientStarted) return;
  ambientStarted = true;
  // Slow water lap: looped filtered noise with a wandering gain.
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const g = ctx.createGain();
  g.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.14;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
  // Occasional distant bird: two soft chirps on a slow random-ish schedule.
  const chirp = () => {
    tone(2100, 0.09, 'sine', 0.035, 2600);
    tone(2400, 0.08, 'sine', 0.03, 1900, 0.14);
    setTimeout(chirp, 5000 + Math.random() * 9000);
  };
  setTimeout(chirp, 2500);
}
