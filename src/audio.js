// All sound is synthesized. Browsers only allow it after the first tap or key press.
let ac = null, out = null, noise = null, muted = false;
try { muted = localStorage.getItem('muted') === '1'; } catch { /* private mode */ }
const VOL = 0.5;
export const isMuted = () => muted;
export function setMuted(m) { muted = m; try { localStorage.setItem('muted', m ? '1' : '0'); } catch { /* private mode */ } if (out) out.gain.setTargetAtTime(m ? 0 : VOL, ac.currentTime, 0.03); }
export function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = muted ? 0 : VOL; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Distant surf
    const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const g = ac.createGain(); g.gain.value = 0.035; const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 0.11; lg.gain.value = 0.022; l.connect(lg).connect(g.gain); l.start(); s.connect(f).connect(g).connect(out); s.start();
  } catch { ac = null; }
}
for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, unlock, { passive: true });
const on = () => ac && ac.state === 'running';
function tone(f, t = 0.12, o = {}) { if (!on()) return; const n = ac.currentTime + (o.at || 0), a = ac.createOscillator(), g = ac.createGain(); a.type = o.type || 'sine'; a.frequency.setValueAtTime(f, n); if (o.to) a.frequency.exponentialRampToValueAtTime(o.to, n + t); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(o.v || 0.2, n + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, n + t); a.connect(g).connect(out); a.start(n); a.stop(n + t + 0.02); }
function hiss(t = 0.1, o = {}) { if (!on()) return; const n = ac.currentTime + (o.at || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 1500, n); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, n + t); f.Q.value = o.q || 1; g.gain.setValueAtTime(o.v || 0.15, n); g.gain.exponentialRampToValueAtTime(0.0008, n + t); s.connect(f).connect(g).connect(out); s.start(n, Math.random() * 0.5); s.stop(n + t + 0.02); }
export const sfx = {
  cry() { for (let i = 0; i < 4; i++) tone(690 - i * 45, 0.26, { to: 520 - i * 45, type: 'triangle', v: 0.09, at: i * 0.27 }); }, giggle() { [780, 930, 840, 1010].forEach((f, i) => tone(f, 0.09, { to: f * 1.18, type: 'triangle', v: 0.11, at: i * 0.1 })); }, nope() { tone(330, 0.16, { type: 'square', v: 0.07 }); tone(233, 0.3, { type: 'square', v: 0.07, at: 0.15 }); }, coin() { tone(1320, 0.1, { type: 'square', v: 0.06 }); tone(1760, 0.32, { type: 'square', v: 0.06, at: 0.08 }); },
  reverse() { tone(1080, 0.34, { type: 'square', v: 0.07 }); }, crunch() { hiss(0.5, { f: 700, to: 120, v: 0.5 }); for (let i = 0; i < 4; i++) hiss(0.07, { f: 900 + Math.random() * 900, v: 0.25, at: i * 0.06 }); tone(80, 0.4, { to: 34, v: 0.35 }); }, thud() { tone(110, 0.22, { to: 40, v: 0.4 }); hiss(0.12, { f: 500, v: 0.2 }); }, drill(t = 0.9) { for (let i = 0; i < t * 22; i++) hiss(0.03, { f: 420 + (i % 2) * 260, v: 0.13, at: i / 22, q: 2 }); },
  jump() { tone(210, 0.2, { to: 620, type: 'triangle', v: 0.2 }); }, land() { hiss(0.08, { f: 300, v: 0.2 }); }, squeak() { tone(900, 0.14, { to: 1700, type: 'square', v: 0.07 }); tone(1500, 0.22, { to: 500, type: 'square', v: 0.07, at: 0.14 }); },
  step() { hiss(0.05, { f: 500 + Math.random() * 300, v: 0.09 }); }, whoosh() { hiss(0.28, { f: 400, to: 2800, v: 0.22 }); }, beep() { tone(1250, 0.13, { type: 'square', v: 0.08 }); tone(1680, 0.2, { type: 'square', v: 0.08, at: 0.12 }); },
  kick() { tone(150, 0.22, { to: 42, v: 0.5 }); }, hat() { hiss(0.04, { type: 'highpass', f: 7000, v: 0.07 }); }, snap() { hiss(0.09, { f: 1800, v: 0.24 }); },
  splat() { hiss(0.32, { f: 900, to: 90, v: 0.6 }); tone(190, 0.32, { to: 45, v: 0.5 }); tone(90, 0.5, { to: 30, v: 0.3, at: 0.05 }); }, love() { tone(720, 0.12, { to: 1080, v: 0.05 }); }, pop() { tone(240, 0.16, { to: 900, v: 0.3 }); }, peel() { hiss(0.5, { f: 700, to: 3200, v: 0.13, q: 4 }); },
  honk() { for (const f of [392, 494]) { tone(f, 0.28, { type: 'sawtooth', v: 0.08 }); tone(f, 0.5, { type: 'sawtooth', v: 0.08, at: 0.36 }); } },
  pen() { for (let i = 0; i < 5; i++) hiss(0.11, { f: 2600 + i * 260, v: 0.1, at: i * 0.13, q: 3 }); }, task() { [523, 659, 784].forEach((f, i) => tone(f, 0.3, { type: 'triangle', v: 0.14, at: i * 0.07 })); }, done() { [659, 784, 1047].forEach((f, i) => tone(f, 0.42, { type: 'triangle', v: 0.15, at: i * 0.09 })); },
  shake() { for (let i = 0; i < 14; i++) hiss(0.07, { f: 3600 + Math.random() * 1500, v: 0.15, at: i * 0.13, q: 2 }); }, clink() { tone(2300, 0.3, { v: 0.1 }); tone(3150, 0.24, { v: 0.07, at: 0.03 }); }, bite() { hiss(0.13, { f: 1400, to: 500, v: 0.32 }); }, door() { hiss(0.5, { f: 260, to: 140, v: 0.26 }); tone(170, 0.45, { to: 110, type: 'sawtooth', v: 0.035 }); }, bark() { tone(620, 0.09, { to: 340, type: 'square', v: 0.09 }); tone(560, 0.09, { to: 300, type: 'square', v: 0.09, at: 0.17 }); }, alarm() { tone(196, 0.24, { type: 'triangle', v: 0.13 }); },
};
