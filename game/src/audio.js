// Tiny WebAudio synth: every sound is an oscillator, no audio files.
// Browsers only allow sound after a gesture, so the context wakes lazily.
let context = null;
let muted = false;

function wakeAudio() {
  if (!context) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (Factory) context = new Factory();
  }
  if (context && context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, start, length, type = 'sine', gain = 0.12) {
  const ctx = wakeAudio();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const at = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  amp.gain.setValueAtTime(gain, at);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export const sounds = {
  pick() { tone(660, 0, 0.09, 'triangle', 0.08); },
  unpick() { tone(420, 0, 0.09, 'triangle', 0.07); },
  deal() { tone(300, 0, 0.07, 'sine', 0.05); tone(380, 0.06, 0.07, 'sine', 0.05); },
  clashWin() { [523, 659, 784].forEach((f, i) => tone(f, i * 0.07, 0.22, 'triangle', 0.12)); },
  clashLose() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.09, 0.24, 'sawtooth', 0.05)); },
  tieSpark() { tone(880, 0, 0.16, 'square', 0.05); tone(587, 0.08, 0.18, 'square', 0.05); },
  denied() { tone(180, 0, 0.14, 'square', 0.06); },
  fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.34, 'triangle', 0.13)); },
  dirge() { [440, 415, 392, 330].forEach((f, i) => tone(f, i * 0.22, 0.4, 'sine', 0.11)); },
};
