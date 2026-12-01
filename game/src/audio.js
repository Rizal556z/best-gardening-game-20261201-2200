// Sunpetal Acres — procedural WebAudio: every sound is synthesised, no audio files.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = null) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  plant() { tone(420, 0.12, 'triangle', 0.14); tone(640, 0.1, 'triangle', 0.1, 0.06); },
  water() { tone(900, 0.25, 'sine', 0.07, 0, 320); tone(1200, 0.18, 'sine', 0.05, 0.08, 500); },
  harvest() { tone(523, 0.1, 'triangle', 0.13); tone(659, 0.1, 'triangle', 0.13, 0.07); tone(784, 0.16, 'triangle', 0.13, 0.14); },
  coin() { tone(988, 0.09, 'square', 0.06); tone(1319, 0.16, 'square', 0.06, 0.07); },
  buy() { tone(392, 0.09, 'triangle', 0.12); tone(523, 0.12, 'triangle', 0.12, 0.06); },
  error() { tone(180, 0.18, 'sawtooth', 0.07, 0, 120); },
  wilt() { tone(300, 0.3, 'sawtooth', 0.06, 0, 140); },
  night() { tone(262, 0.35, 'sine', 0.1); tone(330, 0.35, 'sine', 0.1, 0.18); tone(392, 0.5, 'sine', 0.1, 0.36); },
  dawn() { tone(392, 0.3, 'sine', 0.1); tone(523, 0.3, 'sine', 0.1, 0.15); tone(659, 0.45, 'sine', 0.1, 0.3); },
  rain() { tone(700, 0.4, 'sine', 0.04, 0, 300); tone(900, 0.35, 'sine', 0.03, 0.12, 400); },
  festival() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, i * 0.09)); },
};
