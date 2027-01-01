// A beating heart: it keeps its own time, so the veins in the neck and the sounds in the stethoscope belong to the same beat.
// The sounds are made here with the Web Audio API; there are no recordings.
import { AREAS } from './exams.js';

const PARTS = ['s1', 'a2', 'p2', 'murmur', 's3'], SYSTOLE = 0.31, IN = 1.5, OUT = 1.4; // seconds to breathe in, and out
const clampEase = v => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };

// How loud every part is at a point of the chest: a blend of the areas nearby, fading away from the heart.
export function soundAt(exam, x, y) {
  let sum = 0, near = 9; const out = Object.fromEntries(PARTS.map(p => [p, 0]));
  for (const a of AREAS) {
    const d = Math.hypot(x - a.at[0], y - a.at[1]), w = Math.exp(-((d / 0.034) ** 2)) + 1e-9; sum += w; near = Math.min(near, d);
    for (const p of PARTS) out[p] += w * exam.sounds[a.id][p];
  }
  const loud = Math.exp(-((Math.max(0, near - 0.02) / 0.06) ** 2)); for (const p of PARTS) out[p] = out[p] / sum * loud;
  return { ...out, loud };
}

export function makeHeart(exam) {
  const h = { beats: [], held: 0 }; let t = 0, next = 0.3, ctx = null, bus = null, noise = null, on = false, spot = null;

  // Breathing: 0 breathed out, 0.45 an ordinary breath in, 1 a deep one. A deep breath goes in, is held, and comes out again.
  const air = at => { const u = (at * exam.breaths / 60) % 1; return u < 0.4 ? Math.sin(u / 0.4 * Math.PI / 2) ** 2 : u < 0.8 ? Math.cos((u - 0.4) / 0.4 * Math.PI / 2) ** 2 : 0; };
  Object.defineProperty(h, 'air', { get: () => { if (!(h.held > 0)) return air(t) * 0.45; const k = clampEase(Math.min((h.length - h.held) / IN, h.held / OUT)); const low = h.held < OUT ? air(t) * 0.45 : h.start; return low + (1 - low) * k; } });
  Object.defineProperty(h, 'phase', { get: () => !(h.held > 0) ? '' : h.length - h.held < IN ? 'in' : h.held < OUT ? 'out' : 'hold' });
  h.hold = (seconds = 10) => { if (h.held > 0) return; h.start = h.air; h.held = h.length = IN + seconds + OUT; }; // pressing again does not cut him short
  h.left = () => Math.max(0, Math.ceil(h.held - OUT));

  // ---------- sound ----------
  function wake() {
    if (ctx) return ctx.resume();
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const out = ctx.createDynamicsCompressor(), warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 620; warm.Q.value = 0.4; // rubber tubes swallow the high notes
    bus = { all: ctx.createGain() }; bus.all.gain.value = 0; bus.all.connect(warm).connect(out).connect(ctx.destination);
    for (const p of [...PARTS, 'breath']) { bus[p] = ctx.createGain(); bus[p].gain.value = 0; bus[p].connect(bus.all); }
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(); src.buffer = noise; src.loop = true; band.type = 'bandpass'; band.frequency.value = 330; band.Q.value = 0.7; src.connect(band).connect(bus.breath); src.start();
    return ctx.resume();
  }
  // A valve closing: a few low notes that die away at once. The higher ones let small speakers play it too.
  const thud = (part, at, notes, decay) => { for (const [f, g] of notes) { const o = ctx.createOscillator(), e = ctx.createGain(); o.frequency.setValueAtTime(f * 1.25, at); o.frequency.exponentialRampToValueAtTime(f * 0.85, at + decay * 2); e.gain.setValueAtTime(0.0001, at); e.gain.exponentialRampToValueAtTime(g, at + 0.008); e.gain.exponentialRampToValueAtTime(0.0001, at + decay * 3); o.connect(e).connect(bus[part]); o.start(at); o.stop(at + decay * 3 + 0.02); } };
  function sing(b) {
    const at = ctx.currentTime + Math.max(0.005, b.t - t), strong = b.strong, split = 0.028 + 0.022 * Math.min(1, h.air);
    thud('s1', at, [[48, 0.9 * strong], [78, 0.75 * strong], [125, 0.4 * strong], [190, 0.14 * strong]], 0.042);
    thud('a2', at + SYSTOLE, [[62, 0.55], [105, 0.6], [165, 0.38], [240, 0.16]], 0.026); thud('p2', at + SYSTOLE + split, [[58, 0.5], [98, 0.6], [150, 0.42], [225, 0.16]], 0.027);
    if (b.gap > 0.66) thud('s3', at + SYSTOLE + 0.15, [[38, 0.7], [62, 0.6], [95, 0.22]], 0.045); // needs time to fill
    const src = ctx.createBufferSource(), lo = ctx.createBiquadFilter(), hi = ctx.createBiquadFilter(), e = ctx.createGain(); src.buffer = noise; src.loop = true;
    lo.type = 'highpass'; lo.frequency.value = exam.pitch[0]; hi.type = 'lowpass'; hi.frequency.value = exam.pitch[1];
    e.gain.setValueAtTime(0.0001, at + 0.02); e.gain.linearRampToValueAtTime(1.1 * strong, at + 0.07); e.gain.setValueAtTime(1.1 * strong, at + SYSTOLE - 0.05); e.gain.linearRampToValueAtTime(0.0001, at + SYSTOLE + 0.03); // even, from the first sound to the second
    src.connect(lo).connect(hi).connect(e).connect(bus.murmur); src.start(at, Math.random()); src.stop(at + SYSTOLE + 0.06);
  }
  h.listen = () => { on = true; return wake(); };
  h.quiet = () => { on = false; spot = null; if (ctx) { bus.all.gain.setTargetAtTime(0, ctx.currentTime, 0.03); } };
  h.move = (x, y) => { spot = x == null ? null : soundAt(exam, x, y); }; // where the stethoscope lies; nothing: in the air
  Object.defineProperty(h, 'state', { get: () => ctx?.state || 'off' }); h.tap = () => { const a = ctx.createAnalyser(); a.fftSize = 2048; bus.all.connect(a); return a; }; // for tests

  h.update = () => { // by the real clock: the sounds cannot wait for a slow picture
    const now = performance.now(), dt = Math.min(1, (now - (h.last ?? now)) / 1000); h.last = now; t += dt; if (h.held > 0) h.held = Math.max(0, h.held - dt);
    while (next < t + 0.6) { // the beats to come: no two gaps alike, but never slower than the pacemaker allows
      const mean = 60 / exam.rate, gap = Math.max(0.5, Math.min(60 / exam.slowest, mean * (1 + (Math.random() * 2 - 1) * exam.irregular * 1.6))), b = { t: next, gap, strong: 0.85 + Math.random() * 0.15, sung: false };
      h.beats.push(b); next += gap;
    }
    while (h.beats.length && h.beats[0].t < t - 1.5) h.beats.shift();
    if (on && ctx?.state === 'running') for (const b of h.beats) if (!b.sung && b.t > t - 0.02 && b.t < t + 0.5) { b.sung = true; sing(b); }
    if (ctx && on) {
      const at = ctx.currentTime, in_ = h.air; bus.all.gain.setTargetAtTime(spot ? 1.5 : 0, at, 0.04);
      if (spot) { for (const p of PARTS) bus[p].gain.setTargetAtTime(spot[p] * (p === 'murmur' ? 0.5 + exam.inspiration * in_ : p === 's3' ? 0.5 + 0.6 * in_ : p === 'p2' ? 1 + 0.1 * in_ : 1), at, 0.05); bus.breath.gain.setTargetAtTime(h.phase === 'hold' ? 0 : h.phase ? 0.11 * (0.4 + 0.6 * spot.loud) : 0.028 * (0.4 + 0.6 * spot.loud) * Math.abs(air(t + 0.05) - air(t - 0.05)) * 6, at, 0.06); }
    }
  };
  // The wave of blood that is thrown back into the neck with every beat, 0 to 1.
  h.wave = () => { let v = 0; for (const b of h.beats) { const u = (t - b.t - 0.04) / (SYSTOLE + 0.08); if (u > 0 && u < 1) v = Math.max(v, Math.sin(Math.PI * u) ** 1.5 * b.strong); } return v * (1 + 0.25 * Math.min(1, h.air)); };
  return h;
}
