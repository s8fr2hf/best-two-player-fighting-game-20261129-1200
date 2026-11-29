// Synthesized sound effects with the Web Audio API. No audio files, no network:
// every sound is an oscillator or a filtered noise burst built at run time.
// Safe to call before any user gesture: the context is created lazily and every
// play is guarded, so headless screenshot runs stay silent and error-free.
let ctx = null;
let master = null;
let enabled = true;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
    return true;
  } catch {
    return false;
  }
}

export function setSoundEnabled(on) {
  enabled = on;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!enabled || !ctx || ctx.state !== 'running') return;
  try {
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    /* audio is decoration; never break the game */
  }
}

function noiseBurst(dur, vol, filterFreq, type = 'lowpass') {
  if (!enabled || !ctx || ctx.state !== 'running') return;
  try {
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  } catch {
    /* audio is decoration; never break the game */
  }
}

export const sfx = {
  punch() { noiseBurst(0.09, 0.5, 900); tone(180, 0.08, 'square', 0.25, 70); },
  kick() { noiseBurst(0.14, 0.6, 500); tone(120, 0.12, 'sine', 0.4, 45); },
  block() { tone(1400, 0.05, 'square', 0.12, 900); noiseBurst(0.05, 0.2, 3200, 'highpass'); },
  whiff() { noiseBurst(0.08, 0.15, 1800, 'bandpass'); },
  jump() { noiseBurst(0.12, 0.12, 1200, 'bandpass'); },
  special() { tone(220, 0.25, 'sawtooth', 0.3, 880); noiseBurst(0.2, 0.3, 2400, 'bandpass'); },
  ko() { noiseBurst(0.5, 0.7, 300); tone(90, 0.5, 'sine', 0.5, 30); },
  bell() { tone(1320, 0.35, 'sine', 0.3); tone(1760, 0.3, 'sine', 0.18); },
  roundWin() { tone(523, 0.15, 'triangle', 0.3); tone(659, 0.15, 'triangle', 0.3); tone(784, 0.3, 'triangle', 0.3); },
  select() { tone(660, 0.07, 'triangle', 0.25); tone(880, 0.1, 'triangle', 0.25); },
};
