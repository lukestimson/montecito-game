// T-bone: blue tuxedo, white bow tie, very curly hair, and a black and red electric scooter that is not street legal. He takes the middle of the road and weaves.
import * as THREE from 'three';
import { box, cyl, ico, loft, xf, mesh, textPlane, lerp, clamp, angDiff, rr, MAT, MAT_SHINY, MAT_GLOW, OCT, HEX } from './geo.js';
import { makePerson } from './people.js';
import { curls } from './roscoe.js';
import { MEDIAN, laneD } from './signs.js';
import { bubble } from './ui.js';
import { sfx } from './audio.js';
import { collide } from './street.js';
import { speaking, spokenTime } from './voices.js';

export function makeScooter() {
  const g = new THREE.Group(), blk = '#17181b', dk = '#24262a', red = '#d2202a', l = [], s2 = [], glow = [], wheels = [];
  // Deck: a battery box with a red rail either side, grip tape, kick plate at the back
  l.push(xf(loft([{ y: -0.5, x: 0.12, z: 0.06 }, { y: -0.4, x: 0.15, z: 0.075 }, { y: 0.42, x: 0.15, z: 0.075 }, { y: 0.52, x: 0.1, z: 0.06 }], blk, OCT, 0.05), 0, 0.215, 0, 0, Math.PI / 2), xf(box(0.33, 0.022, 0.98, red, 0.05), 0, 0.295, 0), xf(box(0.25, 0.01, 0.9, '#1c1d20', 0.1), 0, 0.309, 0), xf(box(0.24, 0.02, 0.24, dk), 0, 0.37, -0.52, 0, 0.62), xf(box(0.2, 0.05, 0.03, red), 0, 0.44, -0.6, 0, 0.62)); for (const z of [-0.36, -0.12, 0.12, 0.36]) for (const s of [1, -1]) s2.push(xf(cyl(0.009, 0.009, 0.006, 6, '#c9ced1'), s * 0.145, 0.309, z));
  // Fat knobbly tyres, red rims, brake discs, swing arms, springs, fenders
  for (const z of [0.72, -0.72]) {
    const w = new THREE.Group(), t = [xf(cyl(0.185, 0.185, 0.13, 16, '#15161a', 0.08), 0, 0, 0, 0, 0, Math.PI / 2), xf(cyl(0.115, 0.115, 0.142, 10, red, 0.06), 0, 0, 0, 0, 0, Math.PI / 2), xf(cyl(0.05, 0.05, 0.16, 8, '#2a2c30'), 0, 0, 0, 0, 0, Math.PI / 2)]; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; for (const s of [1, -1]) t.push(xf(box(0.05, 0.026, 0.034, '#0f1013'), s * 0.038, Math.cos(a) * 0.188, Math.sin(a) * 0.188, 0, a)); } for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; t.push(xf(box(0.146, 0.09, 0.02, '#8e141c'), 0, Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0, a)); } w.add(mesh(t)); w.position.set(0, 0.19, z); g.add(w); wheels.push(w);
    const k = Math.sign(z); for (const s of [1, -1]) l.push(xf(box(0.026, 0.07, 0.34, red, 0.06), s * 0.095, 0.24, z - k * 0.14, 0, k * 0.24)); s2.push(xf(cyl(0.075, 0.075, 0.008, 12, '#b9bfc4'), 0.082, 0.19, z, 0, 0, Math.PI / 2)); l.push(xf(box(0.15, 0.014, 0.2, '#e6e8ea', 0.03), 0, 0.41, z - 0.02, 0, k * 0.1), xf(box(0.15, 0.014, 0.12, '#e6e8ea', 0.03), 0, 0.37, z + k * 0.13, 0, k * 0.65));
  }
  for (const s of [1, -1]) { s2.push(xf(cyl(0.02, 0.02, 0.26, 7, red), s * 0.07, 0.44, 0.66, 0, -0.16)); for (let i = 0; i < 6; i++) s2.push(xf(cyl(0.028, 0.028, 0.012, 7, '#c9ced1'), s * 0.07, 0.36 + i * 0.03, 0.672 - i * 0.005, 0, -0.16)); }
  // Stem, folding clamp, bag with his name on it, wide bars, throttle, screen
  l.push(xf(loft([{ y: 0, x: 0.045, z: 0.05 }, { y: 0.5, x: 0.036, z: 0.042 }, { y: 0.8, x: 0.032, z: 0.036 }], blk, OCT, 0.05), 0, 0.44, 0.63, 0, -0.17), xf(box(0.12, 0.08, 0.12, red, 0.06), 0, 0.5, 0.62, 0, -0.17), xf(box(0.05, 0.05, 0.36, red, 0.06), 0, 0.36, 0.5, 0, -0.42), xf(loft([{ y: 0, x: 0.09, z: 0.055 }, { y: 0.06, x: 0.11, z: 0.075 }, { y: 0.3, x: 0.105, z: 0.07 }, { y: 0.36, x: 0.08, z: 0.05 }], '#202227', OCT, 0.05), 0, 0.72, 0.665, 0, -0.17), xf(cyl(0.016, 0.016, 0.74, 7, blk), 0, 1.235, 0.5, 0, 0, Math.PI / 2), xf(box(0.13, 0.075, 0.03, '#0d0e10'), 0, 1.275, 0.47, 0, -0.7));
  for (const s of [1, -1]) l.push(xf(cyl(0.023, 0.023, 0.13, 7, '#2e3036'), s * 0.32, 1.235, 0.5, 0, 0, Math.PI / 2), xf(cyl(0.026, 0.026, 0.02, 7, red), s * 0.25, 1.235, 0.5, 0, 0, Math.PI / 2), xf(box(0.13, 0.012, 0.016, '#b9bfc4'), s * 0.25, 1.215, 0.56, s * -0.3), xf(cyl(0.006, 0.006, 0.14, 5, blk), s * 0.27, 1.3, 0.5, 0, 0, s * -0.4), xf(box(0.09, 0.06, 0.012, '#2a2d33'), s * 0.31, 1.37, 0.5, s * 0.1)); for (const s of [1, -1]) l.push(xf(cyl(0.004, 0.004, 0.42, 4, '#0d0e10'), s * 0.09, 1.05, 0.56, 0, -0.25, s * 0.42));
  // Lights: twin lamps, tail light, and the red strips underneath that make it a party
  for (const s of [1, -1]) { l.push(xf(cyl(0.045, 0.035, 0.07, 8, blk), s * 0.085, 0.64, 0.7, 0, Math.PI / 2)); glow.push(xf(cyl(0.036, 0.036, 0.012, 8, '#fff6d8', 0), s * 0.085, 0.64, 0.74, 0, Math.PI / 2), xf(box(0.012, 0.022, 0.92, '#ff2418', 0), s * 0.153, 0.175, 0), xf(box(0.01, 0.012, 0.92, '#ff4030', 0), s * 0.166, 0.283, 0)); } glow.push(xf(box(0.16, 0.03, 0.012, '#ff2418', 0), 0, 0.42, -0.82), xf(box(0.2, 0.012, 0.8, '#ff2418', 0), 0, 0.138, 0), xf(box(0.1, 0.045, 0.004, '#ff6a50', 0), 0, 1.287, 0.452, 0, -0.7));
  g.add(mesh(l), mesh(s2, MAT_SHINY), mesh(glow, MAT_GLOW, false, false)); const tag = textPlane('T-BONE', 0.075, { color: '#f4f4f0', font: "'Arial Black', Arial, sans-serif", weight: 900, pad: 8 }); tag.position.set(0, 0.9, 0.716); tag.rotation.x = -0.17; g.add(tag); return { group: g, wheels, bar: (s, v) => g.localToWorld(v.set(s * 0.32, 1.25, 0.47)) };
}

// Red light pooled on the road under the deck
function underglow(color) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 3).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, a: { value: 1 } }, vertexShader: 'varying vec2 u; void main() { u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 c; uniform float a; varying vec2 u; void main() { float r = clamp(1. - length(u), 0., 1.); gl_FragColor = vec4(c, a * r * sqrt(r)); }' })); m.renderOrder = 1; return m;
}

export function makeTbone() {
  const blue = '#2b5fd0', satin = '#17337f', p = makePerson({ skin: '#dfa279', hair: 'none', hairColor: '#4a3a32', browColor: '#3f322b', eye: '#4b3a2a', topColor: blue, cuff: '#ffffff', bottomColor: blue, shoeColor: '#6f3b22', smile: true, h: 1.05, w: 1.1, belly: 0.012 }); curls(p, ['#3b2e28', '#4b3b33', '#2f2520', '#57473e'], { size: 1.3, n: 88, front: 0.4, big: 0.058 });
  const h = []; for (const s of [1, -1]) for (let i = 0; i < 5; i++) h.push(xf(ico(0.034, 0, i % 2 ? '#8d8782' : '#6f6862', 0.1), s * 0.172, 0.13 + i * 0.03, 0.02 - i * 0.018, i, i)); p.bone('head').add(mesh(h));
  const l = [xf(loft([{ y: 0, x: 0.03, z: 0.012 }, { y: 0.14, x: 0.062, z: 0.012 }, { y: 0.27, x: 0.075, z: 0.012 }], '#bcd2f7', OCT, 0.02), 0, 0.155, 0.125, 0, -0.08), loft([{ y: 0.41, x: 0.078, z: 0.074, oz: 0.004 }, { y: 0.5, x: 0.072, z: 0.07, oz: 0.004 }], '#c9dbf9', OCT, 0.02)];
  for (const s of [1, -1]) l.push(xf(box(0.055, 0.25, 0.018, satin, 0.03), s * 0.077, 0.3, 0.134, s * 0.25, -0.14, s * 0.3), xf(box(0.035, 0.09, 0.05, satin, 0.03), s * 0.092, 0.44, 0.04, s * 0.7, -0.2, s * 0.4), xf(loft([{ y: 0, x: 0.017, z: 0.016 }, { y: 0.07, x: 0.047, z: 0.022 }, { y: 0.079, x: 0.044, z: 0.018 }], '#ffffff', HEX, 0.03), s * 0.008, 0.44, 0.112, 0, 0, s * -Math.PI / 2), xf(box(0.07, 0.012, 0.014, satin), s * 0.105, 0.09, 0.128, s * 0.2)); l.push(xf(box(0.03, 0.042, 0.034, '#e2e0da', 0.02), 0, 0.44, 0.118), xf(box(0.05, 0.03, 0.012, '#ffffff'), 0.115, 0.305, 0.128, 0.3, -0.1)); for (let i = 0; i < 3; i++) l.push(xf(ico(0.0075, 0, '#1b1c20'), 0, 0.21 + i * 0.055, 0.143 - i * 0.005)); l.push(xf(ico(0.011, 0, satin), 0, 0.125, 0.14), loft([{ y: -0.03, x: 0.172, z: 0.128 }, { y: 0.03, x: 0.164, z: 0.122 }], blue, OCT, 0.05)); p.bone('spine').add(mesh(l));
  for (const [n, s] of [['legL', 1], ['legR', -1]]) p.bone(n).add(mesh([xf(box(0.01, 0.34, 0.026, satin), s * 0.083, -0.18, 0, 0, 0, s * -0.05)])); return p;
}

const SAY = ['T-bone, coming through!', 'On your left! Now your right! Left again!', 'They said black tie. I heard blue tie.', 'This thing does fifty! I’ve done fifty-two!'], AGAIN = ['Me again! Still street legal! Mostly!', 'You look like you need a ride! I only have the one seat!'], BACK = 'Found her! You parked very politely!', HELLO = 'Just came all the way down from San Francisco!', SLOTS = [-5.1, 0, 5.1], sm = (k) => k * k * (3 - 2 * k);

// The first time by, and every other time after that, he pulls over to say hello: RIDE up, swing IN to the curb beside you, STAY for a wave and a word, swing OUT again. In between he only shouts. While he's stopped you can take the scooter off him (scooter.js)
const RIDE = 0, IN = 1, STAY = 2, OUT = 3;

export function createTbone(npcs) {
  const { scene, st } = npcs, R = st.road, group = new THREE.Group(), lean = new THREE.Group(), sc = makeScooter(), man = makeTbone(), pool = underglow('#ff1a0e'), beam = underglow('#8a7a55'), L = new THREE.Vector3(), Rr = new THREE.Vector3(), BARS = { L, R: Rr }; beam.position.set(0, 0.07, 2.2); beam.scale.set(0.8, 1, 1.15); pool.position.y = 0.075;
  man.group.position.set(0, 0.315, -0.13); man.pose('scoot', true); man.reach = BARS; lean.add(sc.group, man.group); group.add(lean, pool, beam); group.visible = false; scene.add(group);
  let wait = rr(14, 20), s = 0, dir = 1, d = 0, vd = 0, slot = 1, hold = 0, v = 9, n = 0, runs = 0, said = false, passed = false, a = 0, m = RIDE, stop = null, t0 = 0, talk = -1, hi = false, slope = 0, foot = 0, lastPs = 0, pv = 0, T = null, look = 0, held = 0, tries = 0, idle = 0; const met = () => !!npcs.seen.tbone, on = () => group.visible, off = () => { group.visible = false; m = RIDE; wait = met() ? rr(100, 160) : 9; }; let line = HELLO, gone = false, found = false, stops = 0;
  // Would crossing that lane right now put him through a car?
  const clear = (side, sp = v, until = 1.15) => { for (const t of npcs.traffic) { if (!t.car.group.visible || (t.dir > 0 ? -1 : 1) !== side) continue; const k = (t.s - s) * dir, rel = sp - t.v * (t.dir === dir ? 1 : -1); for (let u = 0.05; u < until; u += 0.15) if (Math.abs(k - rel * u) < 2.6 + t.car.half) return false; } return true; };
  // Is that bit of road empty of parked cars, lamps and trees? And a whole swing from one side to another?
  const q = { x: 0, y: 0, z: 0 }, open = (at, o) => { const p = R.at(at, o); q.x = p.x; q.y = 0; q.z = p.z; collide(q, 0.42); return Math.hypot(q.x - p.x, q.z - p.z) < 0.02; }, swing = (at, o0, o1, len) => { for (let i = 0; i <= 14; i++) if (!open(at + dir * len * i / 14, o0 + (o1 - o0) * sm(i / 14))) return false; return true; }, ahead = (o, far) => { for (let k = 0; k <= far; k += 1) if (!open(s + dir * k, o)) return false; return true; };
  // The nearest gap along your curb that he can ride into and back out of. Where it's parked solid, he just stops in the lane and the cars can wait
  const gap = (ps, pd) => {
    const side = pd < 0 ? -1 : 1, B = npcs.block; let best = null, low = 99;
    for (let i = 0; i < 41 && i * 0.25 < low; i++) for (const o1 of [9.3, 9, 3.3]) { const o = (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 0.5, at = ps - dir * (Math.abs(Math.abs(pd) - o1) < 1.5 ? 2.7 : 1.3) + o; if (Math.abs(o) >= low || (B && at > B.a - 24 && at < B.b + 24) || at < 70 || at > R.length - 40) continue;
      const L = o1 < 4 ? [7, 5] : [14, 11.5, 9.5, 8, 7], off = (x) => Math.abs(x - MEDIAN.s) > 9, len = L.find((l) => (at - s) * dir > l + 0.4 && off(at - dir * l) && swing(at - dir * l, 0, side * o1, l)), out = len && L.find((l) => ((e) => e < -18 || e > 9)((at + dir * l - MEDIAN.s) * dir) && swing(at, side * o1, 0, l)); if (!out) continue; const c = Math.abs(o) + (o1 < 4 ? 6 : (14 - len) * 0.25 + (14 - out) * 0.1); if (c < low) { low = c; best = { s: at, d: side * o1, len, out }; } }
    return best;
  };
  const wave = (left) => { hi = true; foot = left ? 1 : -1; man.pose(left ? 'scoothiL' : 'scoothiR'); man.reach = left ? { R: Rr } : { L }; }, drive = () => { hi = false; man.pose('scoot'); man.reach = BARS; };
  return { group, man, get talked() { return talk >= 0; }, get stolen() { return gone; },
    // Kicked off: hands him over, standing where he stood. And back on again once he's found it
    lend() { group.updateMatrixWorld(true); scene.attach(man.group); man.reach = null; hi = false; gone = true; off(); return man; }, back() { gone = false; found = true; lean.add(man.group); man.group.visible = true; man.group.position.set(0, 0.315, -0.13); man.group.rotation.set(0, 0, 0); drive(); wait = rr(50, 80); },
    get on() { return on(); }, get s() { return s; }, get d() { return d; }, get mode() { return m; }, get stop() { return stop; }, send(ps, way) { dir = way; s = ps - dir * 95; d = 0; vd = slope = 0; slot = 1; hold = 0.6; v = 9; m = RIDE; stop = T = null; look = held = tries = idle = 0; said = passed = false; runs++; drive(); group.visible = true; }, hide: off,
    hit(pl) { if (!on() || m) return false; const [x, z] = npcs.local(group, pl); return Math.abs(x) < 0.52 && Math.abs(z) < 0.95 && pl.y < 1.5; },
    update(dt, g, pl, pr) {
      if (gone) return; const ps = pr.s, B = npcs.block; pv = lerp(pv, clamp((ps - lastPs) / Math.max(dt, 1e-3), -9, 9), Math.min(1, dt * 3)); lastPs = ps;
      if (!on()) { if (!g.control || g.shift || Math.abs(pr.d) > 22 || (wait -= dt) > 0) return; const w0 = Math.random() < 0.6 ? -g.travelDir() : g.travelDir(), way = [w0, -w0].find((w) => { const a0 = ps - w * 95, b0 = ps + w * 110; return a0 >= 14 && a0 <= R.length - 14 && !(B && Math.min(a0, b0) < B.b + 12 && Math.max(a0, b0) > B.a - 12); }); if (!way) { wait = 4; return; } this.send(ps, way); }
      const near = Math.hypot(group.position.x - pl.x, group.position.z - pl.z), k = (s - ps) * dir; if (!m && (k > 112 || s < 8 || s > R.length - 8 || (B && Math.abs(s - (B.a + B.b) / 2) < (B.b - B.a) / 2 + 9))) return off();
      const sign = Math.abs(s + dir * 9 - MEDIAN.s) < 15; let ad = 0; // that wooden sign in the divider doesn't move
      if (!m) {
        const hail = (!met() || found || runs % 2 === 0) && tries < 1 && g.control && g.outside && Math.abs(pr.d) < 16 && k < -4 && k > -52, find = hail && !sign, left = (x) => (x.s - s) * dir - x.len;
        if (!hail && !held) T = null; else if (find && (!T || left(T) > 5) && (look -= dt) < 0) { look = 0.3; T = gap(ps + clamp(pv * -k / 9, -9, 9), pr.d); }
        const far = T ? left(T) : 99, shut = !ahead(SLOTS[slot], 12), set = T && Math.abs(d) < 0.6 && Math.abs(vd) < 1.2 && clear(Math.sign(T.d), Math.max(v, 2.5), 2.2); held = T && far < 1 ? held + dt : 0; // at the turn, waiting for a gap in the traffic
        v = lerp(v, Math.min(T ? Math.min(9, Math.sqrt(6.4 * Math.max(0, far + (set ? T.len : -0.2)))) : near < 20 ? 7.4 : 10, !shut ? 99 : ahead(SLOTS[slot], 6) ? 3 : 0), Math.min(1, dt * (T || shut ? 7 : 1.6))); s += dir * v * dt; hold -= dt;
        if (hold < 0 || shut || (sign && slot === 1)) { const opts = (slot === 1 ? (T && !sign && !shut ? [] : [0, 2]) : sign && !shut ? [slot] : [1]).filter((i) => i !== slot && clear(i === 1 ? Math.sign(SLOTS[slot]) : Math.sign(SLOTS[i])) && (i === 1 || ahead(SLOTS[i], shut ? 10 : 24))); if (opts.length) { slot = opts[Math.floor(Math.random() * opts.length)]; hold = slot === 1 ? rr(0.35, 0.9) : rr(0.7, 1.3); } else hold = 0.12; }
        idle = v < 0.6 && !T ? idle + dt : 0; if (idle > 12 && near > 25) return off();
        ad = clamp((SLOTS[slot] - d) * 11 - vd * 5.4, -15, 15); vd += ad * dt; d += vd * dt; slope = vd / Math.max(v, 1);
        if (set && far < 0.35) { m = IN; stop = { ...T, s0: s, d0: d, len: (T.s - s) * dir }; T = null; held = t0 = 0; talk = -1; } else if (held > 9) { T = null; held = 0; tries++; }
      } else {
        t0 += dt; const was = m, go = m === OUT ? stop.out : stop.len, from = m === OUT ? stop.s : stop.s0, x = clamp((s - from) * dir / go, 0, 1), left = go * (1 - x), [lx, lz] = npcs.local(group, pl), blocked = Math.abs(lx) < 0.85 && lz > 0 && lz < 2.5 && pl.y < 1.2, lane = m === OUT && Math.abs(d) > 4 && Math.abs(d) < 5.6 && t0 < 9 && !clear(Math.sign(d), 5, 1.6);
        if (m === STAY) { v = 0; if (talk < 0) { if (g.control && near < 14 && !g.flat && (!speaking() || t0 > 4)) { line = found ? BACK : met() ? AGAIN[stops++ % AGAIN.length] : HELLO; found = false; npcs.seen.tbone = 1; talk = 0; wave(lx > 0); bubble(group, line, { who: 'T-bone', y: 2.45, t: 4, wait: false }); } else if (t0 > 7) { m = OUT; t0 = 0; } } else { talk += dt; if (hi && talk > Math.max(3.4, spokenTime(line, 'T-bone') + 0.4)) drive(); if (!hi && talk > (near < 5 ? 11 : 4.2)) { m = OUT; t0 = 0; } } }
        else { v = blocked || lane ? lerp(v, 0, Math.min(1, dt * 12)) : m === IN ? Math.min(v + dt * 4, Math.max(0.35, Math.sqrt(6.4 * left))) : Math.min(8, v + dt * 5); s += dir * v * dt; }
        const y = clamp((s - from) * dir / go, 0, 1), o0 = m === OUT ? stop.d : stop.d0, o1 = m === OUT ? 0 : stop.d; if (was !== STAY) { d = o0 + (o1 - o0) * sm(y); slope = (o1 - o0) * 6 * y * (1 - y) / go; }
        if (m === IN && (y > 0.995 || (blocked && v < 0.3 && Math.abs(d) > 8.4))) { m = STAY; t0 = 0; sfx.brake(group.position); stop.s = s; stop.d = d; } else if (was === OUT && y >= 1) { m = RIDE; vd = 0; slot = 1; hold = 0.7; }
        if (g.control && pl.y < 1.2 && Math.abs(lx) < 0.62 && Math.abs(lz) < 1.15) { const w = (0.62 - Math.abs(lx)) * (Math.sign(lx) || 1); pl.x += Math.cos(a) * w; pl.z -= Math.sin(a) * w; } // you can't stand where he's standing
      }
      const h = npcs.heading(R, s, d, dir); a = h.a + Math.atan2(slope * dir, 1); group.position.set(h.x, 0, h.z); group.rotation.y = a; foot = hi ? foot : 0; const roll = m ? (hi ? -0.2 * foot : clamp(-slope * dir * v * 0.02, -0.2, 0.2)) : clamp(-ad * dir * -0.034, -0.42, 0.42); lean.rotation.z = lerp(lean.rotation.z, roll, Math.min(1, dt * 9)); for (const w of sc.wheels) w.rotation.x += v * dt / 0.19; const t = performance.now() / 1000; lean.position.y = Math.sin(t * 23) * 0.004; pool.material.uniforms.a.value = 1.05 + Math.sin(t * 3) * 0.12;
      if (near < 75) { group.updateMatrixWorld(true); sc.bar(1, L); sc.bar(-1, Rr); man.update(dt, 0); const y = near < 26 && k < 3 ? clamp(angDiff(a, Math.atan2(pl.x - h.x, pl.z - h.z)), -1.15, 1.15) : 0; man.look = lerp(man.look || 0, y, Math.min(1, dt * 5)); man.bone('head').rotation.y = man.look; if (hi) man.nudge('spine', 0, man.look * 0.25); }
      if (!said && g.control && near < 27 && k < 0) { said = true; if (met()) bubble(group, SAY[n++ % SAY.length], { who: 'T-bone', y: 2.45, t: 3.6 }); sfx.honk(group.position); } if (!passed && k > 0 && !m) { passed = true; if (near < 14) sfx.whoosh(group.position); }
    } };
}
