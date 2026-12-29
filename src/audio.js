// The sound engine. Effects, loops, scores and voices are small files in public/snd and public/voices (made by the scripts in tools/).
// Browsers stay silent until the first tap or key press, so files load and decode early and play the moment that happens.
const BASE = import.meta.env.BASE_URL, VOL = 0.95, WARM = { sfx: 0.8, amb: 1, music: 1, voice: 1.15 };
let ac = null, out = null, muted = false, FX = null, fxBuf = null, fx0 = 0; const bus = {}, last = {}, bufs = new Map();
try { muted = localStorage.getItem('muted') === '1'; } catch { /* private mode */ }
export const isMuted = () => muted;
export function setMuted(m) { muted = m; try { localStorage.setItem('muted', m ? '1' : '0'); } catch { /* private mode */ } if (out) out.gain.setTargetAtTime(m ? 0 : VOL, ac.currentTime, 0.03); }

export const get = (file) => fetch(BASE + file).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
// Decoding works before the first tap; only playing has to wait
export function load(file, raw) {
  if (!bufs.has(file)) bufs.set(file, Promise.resolve(raw || get(file)).then((b) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100).decodeAudioData(b.slice(0))).catch(() => { bufs.delete(file); return null; }));
  return bufs.get(file);
}
export const forget = (file) => bufs.delete(file);
// A click at the start of a file marks its time zero: mp3 files gain a sliver of silence that differs between browsers
const zero = (b) => { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < 0.3) i++; return i < b.sampleRate * 0.5 ? i / b.sampleRate : 0; };
const ready = Promise.all([load('snd/fx.mp3'), get('snd/fx.json').then((b) => JSON.parse(new TextDecoder().decode(b)))]).then(([b, j]) => { if (b) { fxBuf = b; fx0 = zero(b); FX = j; } }).catch(() => {});

// While the menu is open everything stops mid-note, and the time it was open doesn't count
let held = false, since = 0, lost = 0;
export function hold(on) { if (on === held) return; held = on; if (on) since = performance.now(); else lost += performance.now() - since; if (ac) (held || document.hidden ? ac.suspend() : ac.resume()).catch(() => {}); }

export function unlock() {
  if (ac) { if (ac.state !== 'running' && !document.hidden && !held) ac.resume().catch(() => {}); return; }
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iPhone: play even when the ring switch is on silent, like a video would
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = muted ? 0 : VOL; const c = ac.createDynamicsCompressor(); c.threshold.value = -13; c.ratio.value = 5; c.attack.value = 0.004; c.release.value = 0.2; c.connect(out).connect(ac.destination);
    for (const k in WARM) { bus[k] = ac.createGain(); bus[k].gain.value = WARM[k]; bus[k].connect(c); }
  } catch { ac = null; }
}
for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, unlock, { passive: true });
document.addEventListener('visibilitychange', () => { if (ac) (document.hidden || held ? ac.suspend() : ac.resume()).catch(() => {}); });
const on = () => ac && ac.state === 'running';
export const audible = () => !!on() && !muted;

// Where the camera is, so things in the street sound near, far, left or right
const ear = { x: 0, y: 0, z: 0, rx: 1, rz: 0 };
export function listen(cam) { const e = cam.matrixWorld.elements; ear.x = e[12]; ear.y = e[13]; ear.z = e[14]; ear.rx = e[0]; ear.rz = e[2]; }
export function place(p, near = 6, far = 45) { const dx = p.x - ear.x, dy = (p.y || 0) - ear.y, dz = p.z - ear.z, d = Math.hypot(dx, dy, dz); return { d, v: Math.min(1, near / Math.max(near, d)) * Math.max(0, 1 - Math.max(0, d - near) / (far - near)), pan: Math.max(-0.75, Math.min(0.75, (dx * ear.rx + dz * ear.rz) / Math.max(2.5, d))) }; }

export function play(buf, { v = 1, rate = 1, pan = 0, at = 0, off = 0, dur, to = 'sfx', lp } = {}) {
  if (!on() || !buf) return null; const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + at; s.buffer = buf; s.playbackRate.value = rate; g.gain.value = v; let n = s.connect(g);
  if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; n = n.connect(f); } if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; n = n.connect(p); } n.connect(bus[to]);
  s.start(t, off, dur); return { src: s, stop(f = 0.08) { try { g.gain.setTargetAtTime(0, ac.currentTime, f / 3); s.stop(ac.currentTime + f + 0.05); } catch { /* already over */ } } };
}
// One short effect. Pass a place in the world as `p` and it fades with distance
export function fx(name, { p, near, far, v = 1, ...o } = {}) {
  const l = FX?.[name]; if (!l || !on()) return null; if (p) { const q = place(p, near, far); if (q.v < 0.01) return null; v *= q.v; o.pan = q.pan; }
  let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === last[name]) i = (i + 1) % l.length; last[name] = i; const r = o.rate || 1; return play(fxBuf, { ...o, v, rate: r, off: fx0 + l[i][0], dur: l[i][1] + 0.01 });
}
// A loop that only starts once something wants to hear it. The files repeat a moment past the loop point, so the seam can't click
export function loop(file, len, to = 'amb') {
  let s = null, g, f, p, busy = false, gone = false, seed = Math.random() * len;
  const start = async () => { busy = true; const b = await load(file); busy = false; gone = !b; if (!b || !on() || s) return; s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0.1; s.loopEnd = 0.1 + len; g = ac.createGain(); g.gain.value = 0; f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 18000; p = ac.createStereoPanner?.(); (p ? s.connect(f).connect(g).connect(p) : s.connect(f).connect(g)).connect(bus[to]); s.start(ac.currentTime, 0.1 + seed); };
  return { set(v, { pan = 0, rate = 1, lp = 18000, ease = 0.12 } = {}) { if (!s) { if (v > 0.002 && !busy && !gone && on()) start(); return; } const t = ac.currentTime; g.gain.setTargetAtTime(v, t, ease); f.frequency.setTargetAtTime(lp, t, 0.1); s.playbackRate.setTargetAtTime(rate, t, 0.1); p?.pan.setTargetAtTime(pan, t, 0.1); } };
}
// Far-off waves: soft noise that swells and settles
export function surf() {
  let g = null; return { set(v) { if (!on()) return; if (!g) { if (v <= 0) return; const n = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = n.getChannelData(0); let q = 0; for (let i = 0; i < d.length; i++) d[i] = (q = q * 0.97 + (Math.random() * 2 - 1) * 0.12); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), w = ac.createGain(), l = ac.createOscillator(), a = ac.createGain(); s.buffer = n; s.loop = true; f.type = 'lowpass'; f.frequency.value = 520; w.gain.value = 0.6; l.frequency.value = 0.11; a.gain.value = 0.34; g = ac.createGain(); g.gain.value = 0; l.connect(a).connect(w.gain); s.connect(f).connect(w).connect(g).connect(bus.amb); s.start(); l.start(); } g.gain.setTargetAtTime(v, ac.currentTime, 0.5); } };
}
// Gas going into a car: a hum from the pump and a rush in the hose, faster and higher the harder you squeeze
export function pumping() {
  if (!on()) return { set() {}, stop() {} }; const n = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), o = ac.createOscillator(), h = ac.createBiquadFilter(), w = ac.createGain(), g = ac.createGain(); s.buffer = n; s.loop = true; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8; o.type = 'sawtooth'; o.frequency.value = 58; h.type = 'lowpass'; h.frequency.value = 230; w.gain.value = 0.5; g.gain.value = 0;
  s.connect(f).connect(g); o.connect(h).connect(w).connect(g); g.connect(bus.sfx); s.start(); o.start(); return { set(v, k = 1) { const t = ac.currentTime; g.gain.setTargetAtTime(v * 0.2, t, 0.05); f.frequency.setTargetAtTime(900 * k, t, 0.1); o.frequency.setTargetAtTime(58 * k, t, 0.1); }, stop() { g.gain.setTargetAtTime(0, ac.currentTime, 0.05); s.stop(ac.currentTime + 0.4); o.stop(ac.currentTime + 0.4); } };
}
// Butter in a hot pan: a steady hiss with little spits in it
export function sizzle() {
  if (!on()) return { set() {}, stop() {} }; const n = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = n.getChannelData(0); let spit = 0; for (let i = 0; i < d.length; i++) { if (Math.random() < 0.0009) spit = 1; spit *= 0.994; d[i] = (Math.random() * 2 - 1) * (0.35 + spit * 0.9); } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = n; s.loop = true; f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = 0.5; g.gain.value = 0; s.connect(f).connect(g).connect(bus.sfx); s.start();
  return { set(v) { g.gain.setTargetAtTime(v * 0.22, ac.currentTime, 0.12); }, stop() { g.gain.setTargetAtTime(0, ac.currentTime, 0.12); s.stop(ac.currentTime + 0.8); } };
}
// The train: wheels over joints and a low rumble, a five-note horn (long, long, short, long), and the bell at the crossing
export function railway() {
  let g = null, p, hz, ho = null; const build = () => { const n = ac.createBuffer(1, ac.sampleRate * 2.4, ac.sampleRate), d = n.getChannelData(0); let q = 0; for (let i = 0; i < d.length; i++) { const u = i / ac.sampleRate, k = [0, 0.13, 1.2, 1.33].reduce((a, b) => { const w = u - b; return a + (w > 0 && w < 0.09 ? Math.exp(-w * 46) : 0); }, 0); q = q * 0.95 + (Math.random() * 2 - 1) * 0.2; d[i] = q * (0.42 + k * 1.5) + (Math.random() * 2 - 1) * k * 0.1; } const s = ac.createBufferSource(); s.buffer = n; s.loop = true; hz = ac.createBiquadFilter(); hz.type = 'lowpass'; hz.frequency.value = 900; g = ac.createGain(); g.gain.value = 0; p = ac.createStereoPanner?.(); const e = s.connect(hz).connect(g); (p ? e.connect(p) : e).connect(bus.sfx); s.start(); };
  return {
    set(v, pan = 0, lp = 900) { if (!on()) return; if (!g) { if (v < 0.004) return; build(); } g.gain.setTargetAtTime(v, ac.currentTime, 0.15); hz.frequency.setTargetAtTime(lp, ac.currentTime, 0.2); p?.pan.setTargetAtTime(pan, ac.currentTime, 0.1); },
    horn(v, pan = 0) { if (!on() || v < 0.004) return; const t0 = ac.currentTime + 0.02, m = ac.createGain(), f = ac.createBiquadFilter(), pn = ac.createStereoPanner?.(); f.type = 'lowpass'; f.frequency.value = 1500; m.gain.value = 0; if (pn) pn.pan.value = pan; (pn ? m.connect(f).connect(pn) : m.connect(f)).connect(bus.sfx); let t = t0; for (const L of [1.5, 1.5, 0.45, 2.1]) { m.gain.setTargetAtTime(v * 0.15, t, 0.05); m.gain.setTargetAtTime(0, t + L, 0.07); t += L + 0.5; } for (const z of [311, 370, 415, 494, 622]) for (const k of [-1.2, 1.4]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = z + k; o.connect(m); o.start(t0); o.stop(t + 0.5); } ho = t; },
    get blowing() { return !!ho && ac.currentTime < ho; },
    ding(v, pan = 0, hi = false) { if (!on() || v < 0.004) return; const t = ac.currentTime, m = ac.createGain(), pn = ac.createStereoPanner?.(); m.gain.setValueAtTime(v * 0.17, t); m.gain.exponentialRampToValueAtTime(0.0004, t + 0.42); if (pn) { pn.pan.value = pan; m.connect(pn).connect(bus.sfx); } else m.connect(bus.sfx); for (const [k, w] of [[1, 1], [2.76, 0.4], [5.4, 0.2]]) { const o = ac.createOscillator(), h = ac.createGain(); o.frequency.value = (hi ? 1010 : 940) * k; h.gain.value = w; o.connect(h).connect(m); o.start(t); o.stop(t + 0.45); } },
  };
}
// Everything else steps back while someone talks
export function duck(yes) { if (!ac) return; for (const [k, v] of [['amb', 0.4], ['music', 0.45], ['sfx', 0.72]]) bus[k].gain.setTargetAtTime(WARM[k] * (yes ? v : 1), ac.currentTime, yes ? 0.06 : 0.3); }

// Start a score and hand back its clock, so pictures follow the music and not the other way round. Without sound the clock still runs.
// The sound card's own time moves in uneven jumps (3 to 12 ms on a Mac, over 20 on a phone), and pictures that follow it directly stutter.
// So this clock counts the screen's frames and leans toward the music very gently. Call tick(dt) once a frame, then read t().
export async function score(file) {
  const b = await Promise.race([load(file), new Promise((r) => setTimeout(r, 4000, null))]); if (ac && !on()) await Promise.race([ac.resume().catch(() => {}), new Promise((r) => setTimeout(r, 400))]);
  const real = performance.now() - lost; let h = null, t0 = 0; if (b && on()) { t0 = ac.currentTime + 0.08; h = play(b, { v: 0.8, at: 0.08, off: zero(b) + 0.1, to: 'music' }); }
  const read = () => (h ? ac.currentTime - t0 - (ac.outputLatency || ac.baseLatency || 0) : (performance.now() - lost - real) / 1000); let T = read(), seen = T, still = 0, lean = 0, alone = false;
  const tick = (dt) => {
    if (alone) { T += dt; return; } const r = read(); if (r !== seen) { seen = r; still = 0; } else still += dt;
    if (still > 0.8) { alone = true; return; } // the sound stopped (a phone call, headphones pulled out): carry on without it
    if (still > 0.06 && T < 0.1) return; // not started yet
    if (Math.abs(r - T) > 0.2) { T = r; lean = 0; return; } T += dt; lean += (r - T - lean) * Math.min(1, dt * 4); T += lean * Math.min(1, dt * 1.5);
  };
  return { t: () => T, tick, stop: (f) => h?.stop(f) };
}

let home = 'korea'; export const setHome = (c) => { home = c.toLowerCase(); };
const W = { near: 7, far: 42 }, one = (n, o) => (p) => fx(n, p ? { ...o, ...W, p } : o);
const SFX = {
  ready, step(kind = 'stone', v = 1) { fx('step_' + kind, { v: 0.14 * v, rate: 0.94 + Math.random() * 0.12 }); },
  jump: one('jump', { v: 0.3 }), land: one('land', { v: 0.5 }), squeak: one('squeak', { v: 0.3 }), splat: one('splat', { v: 0.95 }), peel: one('peel', { v: 0.45 }), pop: one('pop', { v: 0.5 }), whoosh: one('whoosh', { v: 0.4 }), snap: one('snap', { v: 0.45 }), alarm: one('alarm', { v: 0.26 }), nope: one('nope', { v: 0.3 }),
  honk: one('horn', { v: 0.4 }), bark: one('bark', { v: 0.42 }), purr: one('purr', { v: 0.2 }), brake: one('brake', { v: 0.24 }), spool: one('spool', { v: 0.5 }), blowoff: one('blowoff', { v: 0.55 }), cardoor: one('cardoor', { v: 0.8 }), door: one('door', { v: 0.6 }), shopbell: one('shopbell', { v: 0.3 }), trolley(p) { for (const at of [0, 260]) setTimeout(() => fx('shopbell', { v: 0.5, rate: 0.62, ...W, p }), at); },
  shake: one('ice', { v: 0.62 }), pour: one('pour', { v: 0.4 }), clink: one('clink', { v: 0.4 }), setdown: one('setdown', { v: 0.6 }), sip: one('sip', { v: 0.34 }), bite: one('bite', { v: 0.6 }), coin: one('register', { v: 0.42 }), paper: one('paper', { v: 0.5 }), rustle: one('bagpop', { v: 0.6 }), pen: one('pen', { v: 0.3 }),
  liftcap: one('paper', { v: 0.16, rate: 1.5 }), setcap: one('land', { v: 0.34, rate: 1.35 }), thud: one('thud', { v: 0.8 }), dribble: one('thud', { v: 0.3, rate: 1.75 }), volley: one('thud', { v: 0.6, rate: 2.1 }), tock: one('pop', { v: 0.3, rate: 0.8 }), glint: one('clink', { v: 0.16, rate: 1.9 }), reverse: one('reverse', { v: 0.16 }), drill: one('drill', { v: 0.42 }), crunch: one('crunch', { v: 0.8 }), bird: one('bird', { v: 0.1 }), gull: one('gull', { v: 0.07 }),
  nozzle: one('nozzle', { v: 0.55 }), click: one('click', { v: 0.5 }), stamp: one('stamp', { v: 0.8 }), scan: one('scan', { v: 0.24 }), label: one('label', { v: 0.4 }), tape: one('tape', { v: 0.45 }),
  // New task and task done: a few notes on an instrument from the traveler's own country
  task() { fx('task_' + home, { v: 0.42 }); }, done() { fx('done_' + home, { v: 0.5 }); },
};
// A sound that doesn't exist stays silent. It must never stop the game
export const sfx = new Proxy(SFX, { get: (t, k) => t[k] || (() => { if (import.meta.env.DEV) console.error('No such sound:', k); }) });
