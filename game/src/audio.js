// Synthesised sound effects, WebAudio only — no audio files to ship.
// Every call is guarded: with no user gesture yet, or no AudioContext,
// the game stays silent instead of throwing.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = !!value;
}
export function isMuted() {
  return muted;
}

/** Create the context on the first user gesture. Safe to call any time. */
export function unlockAudio() {
  try {
    if (!ctx && typeof window !== 'undefined' && window.AudioContext) {
      ctx = new window.AudioContext();
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // A sound never breaks the fight.
  }
}

function noiseBurst(dur, gain, filterFreq) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(amp).connect(ctx.destination);
    src.start(t);
  } catch {
    // A sound never breaks the fight.
  }
}

export const sfx = {
  punch() { tone(140, 0.09, 'sine', 0.5, 60); noiseBurst(0.07, 0.35, 900); },
  kick() { tone(100, 0.12, 'sine', 0.55, 45); noiseBurst(0.1, 0.4, 700); },
  block() { tone(520, 0.06, 'square', 0.18, 380); tone(780, 0.05, 'square', 0.1, 660); },
  whiff() { noiseBurst(0.08, 0.12, 2400); },
  jump() { tone(300, 0.1, 'sine', 0.16, 520); },
  fireball() { noiseBurst(0.22, 0.3, 1600); tone(220, 0.2, 'sawtooth', 0.14, 90); },
  whirlwind() { noiseBurst(0.28, 0.32, 2600); tone(180, 0.25, 'sawtooth', 0.12, 420); },
  ko() { tone(70, 0.6, 'sine', 0.7, 30); noiseBurst(0.5, 0.5, 400); },
  bell() { tone(880, 0.35, 'sine', 0.3); tone(1320, 0.5, 'sine', 0.2); },
  click() { tone(660, 0.05, 'square', 0.12); },
};
