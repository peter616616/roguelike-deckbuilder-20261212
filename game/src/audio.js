// Tiny WebAudio synth: no audio files, everything is oscillators and noise.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, delay = 0) {
  if (muted) return;
  const ac = ensure(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buffer;
  const g = ac.createGain(); g.gain.value = gain;
  const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  playCard() { tone(520, 0.12, 'triangle', 0.1, 780); },
  hit() { noise(0.14, 0.16); tone(150, 0.16, 'square', 0.07, 70); },
  heavyHit() { noise(0.25, 0.22); tone(90, 0.3, 'square', 0.12, 45); },
  block() { tone(300, 0.14, 'sine', 0.12, 420); },
  hurt() { tone(220, 0.2, 'sawtooth', 0.08, 110); },
  draw() { tone(660, 0.07, 'triangle', 0.05, 880); },
  coin() { tone(990, 0.09, 'square', 0.05); tone(1320, 0.14, 'square', 0.05, null, 0.07); },
  heal() { tone(440, 0.25, 'sine', 0.09, 660); tone(660, 0.3, 'sine', 0.07, 880, 0.12); },
  death() { tone(320, 0.5, 'sawtooth', 0.09, 60); noise(0.4, 0.08); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.1, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.18)); },
  click() { tone(700, 0.05, 'triangle', 0.05); },
  turn() { tone(392, 0.12, 'triangle', 0.08, 523); },
};
