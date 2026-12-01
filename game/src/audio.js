// Emberfall Vale — sounds: every effect is synthesized with WebAudio.
// No audio files, no network: short oscillators and filtered noise.

export function createAudio() {
  return {
    ctx: null,
    enabled: true,
    rainGain: null,
    started: false,
  };
}

function ensure(audio) {
  if (!audio.enabled) return null;
  if (!audio.ctx) {
    try {
      audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (audio.ctx.state === 'suspended') audio.ctx.resume();
  return audio.ctx;
}

function tone(audio, freq, dur, type, vol, slideTo) {
  const ctx = ensure(audio);
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur + 0.02);
}

function noiseBurst(audio, dur, vol, lowFreq) {
  const ctx = ensure(audio);
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}

export function playChop(audio) {
  noiseBurst(audio, 0.09, 0.5, 900);
  tone(audio, 180, 0.08, 'triangle', 0.25, 90);
}

export function playPickup(audio) {
  tone(audio, 660, 0.1, 'sine', 0.3, 990);
}

export function playEat(audio) {
  tone(audio, 420, 0.12, 'sine', 0.3, 300);
  setTimeout(() => tone(audio, 540, 0.12, 'sine', 0.25, 380), 90);
}

export function playCraft(audio) {
  tone(audio, 520, 0.12, 'triangle', 0.3, 780);
  setTimeout(() => tone(audio, 780, 0.16, 'triangle', 0.25, 1040), 110);
}

export function playFire(audio) {
  noiseBurst(audio, 0.5, 0.22, 500);
  tone(audio, 220, 0.4, 'sawtooth', 0.08, 110);
}

export function playHowl(audio) {
  tone(audio, 320, 0.9, 'sine', 0.16, 640);
  setTimeout(() => tone(audio, 480, 0.7, 'sine', 0.1, 300), 250);
}

export function playBite(audio) {
  noiseBurst(audio, 0.15, 0.5, 700);
  tone(audio, 140, 0.2, 'square', 0.2, 70);
}

export function playHurt(audio) {
  tone(audio, 200, 0.25, 'sawtooth', 0.22, 90);
}

export function playDeny(audio) {
  tone(audio, 160, 0.14, 'square', 0.15, 120);
}

export function playDawn(audio) {
  tone(audio, 392, 0.3, 'sine', 0.2, 523);
  setTimeout(() => tone(audio, 523, 0.35, 'sine', 0.18, 659), 180);
}

export function playWin(audio) {
  tone(audio, 523, 0.25, 'triangle', 0.25, 523);
  setTimeout(() => tone(audio, 659, 0.25, 'triangle', 0.25, 659), 200);
  setTimeout(() => tone(audio, 784, 0.5, 'triangle', 0.25, 784), 400);
}

export function unlockAudio(audio) {
  ensure(audio);
  audio.started = true;
}
