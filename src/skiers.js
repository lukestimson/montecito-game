// Wayne and Sharol, out for a ski. There is no snow. Nobody has told them.
import * as THREE from 'three';
import { box, cyl, ico, blob, loft, xf, paint, mesh, textPlane, lerp, clamp, angDiff, rr, MAT, MAT_SHINY, OCT, HEX } from './geo.js';
import { makePerson } from './people.js';
import { bubble } from './ui.js';
import { sfx } from './audio.js';

// Long skis with the tips curled up, chunky boots, bindings
function skiPair(p, [top, trim, boot, buckle]) {
  const hx = 0.085 * (p.o.h || 1), z0 = 0.22 * (p.o.h || 1), pair = [];
  for (const s of [1, -1]) {
    const g = new THREE.Group(), l = [], L = [[-0.86, 0.034, 0.052], [-0.4, 0.024, 0.046], [0.1, 0.03, 0.042], [0.62, 0.024, 0.05], [0.8, 0.045, 0.054], [0.92, 0.1, 0.05], [1.0, 0.185, 0.03]];
    for (let i = 0; i < L.length - 1; i++) { const [a, y, w] = L[i], [b, v, u] = L[i + 1], k = Math.hypot(b - a, v - y); l.push(xf(loft([{ y: -k / 2, x: w, z: 0.011 }, { y: k / 2, x: u, z: 0.011 }], i % 2 ? trim : top, OCT, 0.05), 0, (y + v) / 2, (a + b) / 2, 0, Math.PI / 2 - Math.atan2(v - y, b - a))); }
    l.push(xf(box(0.085, 0.035, 0.12, '#26282c'), 0, 0.06, 0.17), xf(box(0.085, 0.05, 0.11, '#26282c'), 0, 0.065, -0.14), xf(box(0.05, 0.004, 0.2, buckle), 0, 0.046, 0.5));
    // Boot: hard shell, cuff, two buckles
    l.push(xf(loft([{ y: 0.05, x: 0.064, z: 0.165, oz: 0.02 }, { y: 0.13, x: 0.066, z: 0.15, oz: 0.01 }, { y: 0.19, x: 0.068, z: 0.092, oz: -0.02 }, { y: 0.37, x: 0.079, z: 0.094, oz: 0.012 }], boot, OCT, 0.05), 0, 0, 0), xf(box(0.14, 0.022, 0.03, buckle), 0, 0.17, 0.085, 0, 0.5), xf(box(0.15, 0.022, 0.03, buckle), 0, 0.29, 0.1));
    g.add(mesh(l)); g.position.set(s * hx, 0.012, z0); p.group.add(g); pair.push(g);
  }
  return pair;
}
// Black gloves, and a pole hanging from each one
function poles(p, grip, shaft, fleck) {
  const out = {}; for (const q of ['L', 'R']) {
    const f = p.bone('fore' + q); f.add(mesh([loft([{ y: -0.355, x: 0.03, z: 0.05 }, { y: -0.27, x: 0.046, z: 0.064 }, { y: -0.21, x: 0.04, z: 0.05 }, { y: -0.17, x: 0.052, z: 0.058 }], '#17181b', HEX, 0.09), xf(box(0.035, 0.07, 0.035, '#17181b'), q === 'L' ? -0.034 : 0.034, -0.27, 0.05, 0, -0.5)]));
    const g = new THREE.Group(), l = [xf(cyl(0.017, 0.015, 0.2, 6, grip), 0, 0.02, 0), xf(cyl(0.022, 0.022, 0.02, 6, grip), 0, 0.125, 0), xf(cyl(0.009, 0.006, 1.02, 5, shaft), 0, -0.56, 0), xf(cyl(0.045, 0.05, 0.014, 8, '#26282c'), 0, -1.0, 0)]; for (let i = 0; i < 7; i++) l.push(xf(cyl(0.0105, 0.0105, 0.05, 5, fleck), 0, -0.2 - i * 0.11, 0));
    g.add(mesh(l)); g.position.set(0, -0.28, 0.02); f.add(g); out[q] = g;
  } return out;
}
const tuftOf = (l, c, x, y, z, r, k) => l.push(xf(blob(r, c, 0.17, 0), x, y, z, l.length * 1.7, 0.3, 0.2, k));

export function makeWayne() {
  const sky = '#4fa9cf', deep = '#2f7fae', hair = '#35241c', p = makePerson({ skin: '#cf9068', hair: 'none', hairColor: hair, browColor: '#2b1d17', eye: '#4a3626', topColor: sky, bottomColor: sky, bottom: 'wide', shoeColor: '#e9ecef', smile: true, h: 1.06, w: 1.14, belly: 0.018, hands: false }), l = [], h = [];
  // One-piece: loose shell, stand-up collar over a white one, dark zip all the way down, flap pocket, belt with a buckle you can see from Carpinteria
  l.push(loft([{ y: 0.02, x: 0.182, z: 0.137, oz: 0.006 }, { y: 0.12, x: 0.19, z: 0.137, oz: 0.008 }, { y: 0.29, x: 0.232, z: 0.145, oz: 0.008 }, { y: 0.4, x: 0.218, z: 0.112 }], sky, OCT, 0.05), loft([{ y: 0.385, x: 0.12, z: 0.108, oz: 0.004 }, { y: 0.49, x: 0.112, z: 0.106, oz: 0.004 }], sky, OCT, 0.06), loft([{ y: 0.41, x: 0.094, z: 0.09, oz: 0.008 }, { y: 0.51, x: 0.092, z: 0.09, oz: 0.008 }], '#f6f5f0', OCT, 0.02));
  for (const s of [1, -1]) l.push(xf(box(0.06, 0.075, 0.016, '#f6f5f0', 0.02), s * 0.042, 0.462, 0.104, s * 0.3, -0.12, s * 0.5), xf(box(0.105, 0.012, 0.012, deep, 0.03), s * 0.1, 0.272, 0.15, s * 0.3, -0.05, s * -0.1));
  l.push(xf(box(0.016, 0.4, 0.014, deep, 0.03), 0, 0.21, 0.152, 0, -0.05), xf(box(0.016, 0.2, 0.014, deep, 0.03), 0, -0.07, 0.146, 0, 0.12), loft([{ y: -0.006, x: 0.19, z: 0.142, oz: 0.006 }, { y: 0.04, x: 0.19, z: 0.142, oz: 0.006 }], '#7a3f22', OCT, 0.06));
  // Lift ticket from 1991, still on
  l.push(xf(box(0.052, 0.084, 0.006, '#f3f5ee', 0.02), 0.048, 0.198, 0.168, 0, -0.08, -0.05), xf(box(0.053, 0.02, 0.007, '#2f8f55', 0.02), 0.049, 0.232, 0.167, 0, -0.08, -0.05), xf(box(0.034, 0.006, 0.007, '#6b7074', 0), 0.047, 0.2, 0.17, 0, -0.08, -0.05), xf(box(0.026, 0.006, 0.007, '#6b7074', 0), 0.046, 0.184, 0.17, 0, -0.08, -0.05));
  l.push(xf(box(0.013, 0.026, 0.008, '#c9252d', 0), 0.076, 0.33, 0.158, 0.25, -0.1), xf(box(0.013, 0.026, 0.008, '#23305c', 0), 0.066, 0.33, 0.16, 0.25, -0.1)); p.bone('spine').add(mesh(l));
  p.bone('spine').add(mesh([xf(cyl(0.05, 0.05, 0.016, 10, '#dfe4e8'), 0, 0.017, 0.153, 0, Math.PI / 2, 0, [1.12, 1, 0.74]), xf(cyl(0.028, 0.028, 0.02, 8, '#b98a4a'), 0, 0.017, 0.155, 0, Math.PI / 2, 0, [1.2, 1, 0.7]), xf(box(0.012, 0.03, 0.01, '#c9ced1'), 0, 0.39, 0.128)], MAT_SHINY));
  const f = textPlane('FILA', 0.04, { color: '#ffffff', font: "'Arial Black', Arial, sans-serif", weight: 'italic 900', pad: 6 }); f.position.set(0.118, 0.33, 0.153); f.rotation.set(-0.12, 0.38, 0); p.bone('spine').add(f);
  // Tall white cap with a signature across it, and the hair it can't contain
  const cap = [loft([{ y: 0, x: 0.183, z: 0.193 }, { y: 0.1, x: 0.19, z: 0.198 }, { y: 0.19, x: 0.18, z: 0.184 }, { y: 0.235, x: 0.135, z: 0.14 }], '#f7f6f1', OCT, 0.03)]; for (let i = -2; i <= 2; i++) cap.push(xf(box(0.09, 0.014, 0.19, '#f1f0ea', 0.03), i * 0.068, 0.006 - Math.abs(i) * 0.012, 0.255 - Math.abs(i) * 0.022, i * 0.12, 0.13, -i * 0.17)); const cm = mesh(cap); cm.position.y = 0.285; p.bone('head').add(cm);
  const sig = textPlane('Wayne', 0.1, { color: '#1b1b1d', font: "'Snell Roundhand', 'Brush Script MT', 'Segoe Script', cursive", weight: 700, pad: 8 }); sig.position.set(0, 0.415, 0.2); sig.rotation.x = -0.02; p.bone('head').add(sig);
  for (const s of [1, -1]) for (const [y, z, r] of [[0.27, -0.02, 0.05], [0.2, -0.05, 0.056], [0.13, -0.07, 0.05], [0.25, -0.09, 0.055], [0.08, -0.09, 0.04]]) tuftOf(h, h.length % 2 ? hair : '#432d22', s * 0.158, y, z, r, [0.8, 1.2, 1.1]); for (const [x, y, r] of [[0, 0.22, 0.085], [-0.08, 0.17, 0.075], [0.08, 0.17, 0.075], [0, 0.1, 0.07], [-0.09, 0.08, 0.05], [0.09, 0.08, 0.05]]) tuftOf(h, h.length % 2 ? hair : '#432d22', x, y, -0.13, r, [1.1, 1.1, 0.7]);
  h.push(xf(loft([{ y: -0.02, x: 0.05, z: 0.014 }, { y: 0.012, x: 0.034, z: 0.018 }], '#3a271d', HEX, 0.1), 0, 0.113, 0.152)); for (const s of [1, -1]) h.push(xf(box(0.05, 0.03, 0.024, '#3a271d', 0.1), s * 0.05, 0.103, 0.146, s * 0.3, 0, s * -0.35)); p.bone('head').add(mesh(h));
  p.skis = skiPair(p, ['#f4f4f0', '#2f7fae', '#eef0f2', '#c9252d']); p.poles = poles(p, '#f4f3ee', '#dfe9ee', '#4fa9cf'); return p;
}

export function makeSharol() {
  const red = '#d8232f', night = '#2a2a50', p = makePerson({ fem: true, skin: '#f2bf9b', hair: 'none', hairColor: '#f0dda4', browColor: '#b08a55', eye: '#5d7f96', topColor: night, bottomColor: '#17181c', shoeColor: '#f1f1ee', smile: true, lips: '#c4202f', h: 0.98, w: 1.02, earrings: '#f2c14e', hands: false }), l = [], h = [];
  // Painterly jacket: night-blue panels brushed with purple and pink, red shoulders, lapels and a red V up from the waist
  const shell = (rows, c, k = 0.05) => loft(rows, c, OCT, k), brush = ['#4a3f7a', '#7a5a9a', '#c98aa8', '#33406e', '#8f9cc8', '#5a3a6a', '#1f1f3c', '#e0a6b4'];
  l.push(shell([{ y: -0.03, x: 0.2, z: 0.145 }, { y: 0.08, x: 0.188, z: 0.14 }, { y: 0.26, x: 0.202, z: 0.148 }, { y: 0.37, x: 0.196, z: 0.118 }], night, 0.12), shell([{ y: 0.31, x: 0.208, z: 0.13 }, { y: 0.4, x: 0.17, z: 0.1 }], red), shell([{ y: -0.045, x: 0.202, z: 0.147 }, { y: 0.0, x: 0.204, z: 0.149 }], red));
  for (let i = 0; i < 74; i++) { const a = i * 2.399, k = (i % 13) / 13, y = 0.02 + k * 0.27, w = 0.187 + k * 0.012, d = 0.139 + k * 0.008; l.push(xf(box(rr(0.03, 0.075), rr(0.025, 0.055), 0.014, brush[i % 8], 0.1), Math.sin(a) * w, y, Math.cos(a) * d, Math.atan2(Math.sin(a) * d, Math.cos(a) * w), 0, rr(-0.8, 0.8))); }
  for (const s of [1, -1]) { l.push(xf(box(0.052, 0.2, 0.024, red, 0.04), s * 0.066, 0.345, 0.134, s * 0.3, -0.16, s * 0.36), xf(box(0.062, 0.19, 0.022, red, 0.04), s * 0.064, 0.075, 0.153, s * 0.25, 0.02, s * -0.5), xf(box(0.04, 0.11, 0.03, red, 0.04), s * 0.088, 0.44, 0.035, s * 0.9, 0, s * 0.35), xf(box(0.05, 0.14, 0.022, red, 0.04), s * 0.188, 0.05, 0.05, s * 1.2, 0, 0)); }
  l.push(xf(box(0.034, 0.15, 0.016, '#1b1b26'), 0, 0.17, 0.158), xf(cyl(0.013, 0.013, 0.012, 7, '#5a5f6a'), 0, 0.2, 0.168, 0, Math.PI / 2), xf(cyl(0.013, 0.013, 0.012, 7, '#5a5f6a'), 0, 0.135, 0.168, 0, Math.PI / 2), xf(cyl(0.02, 0.02, 0.01, 9, '#f6f5ee'), 0.112, 0.31, 0.15, 0.3, Math.PI / 2));
  // White ruffled collar
  l.push(xf(paint(new THREE.CircleGeometry(0.07, 3), '#fbfaf6', 0.02), 0, 0.36, 0.142, 0, -0.2, -Math.PI / 2, [1.1, 0.7, 1])); for (let r = 0; r < 2; r++) for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283; l.push(xf(box(0.03, 0.034, 0.012, i % 2 ? '#ffffff' : '#ece9e2', 0.02), Math.sin(a) * (0.07 + r * 0.012), 0.485 - r * 0.026, Math.cos(a) * (0.068 + r * 0.012) + 0.006, a, 0.5 + r * 0.25, i % 2 ? 0.3 : -0.3)); } for (let i = 0; i < 6; i++) l.push(xf(box(0.036, 0.022, 0.012, i % 2 ? '#ffffff' : '#e9e6df', 0.02), (i % 2 ? 0.014 : -0.014), 0.43 - i * 0.02, 0.118 + i * 0.006, 0, 0.3, i % 2 ? 0.4 : -0.4)); p.bone('spine').add(mesh(l));
  for (const [n, s] of [['armL', 1], ['armR', -1]]) { const a = [loft([{ y: -0.23, x: 0.055, z: 0.058, ox: s * 0.01 }, { y: -0.1, x: 0.064, z: 0.068, ox: s * 0.012 }, { y: 0.0, x: 0.066, z: 0.066, ox: s * 0.004 }], night, HEX, 0.1), loft([{ y: -0.03, x: 0.07, z: 0.072, ox: s * 0.01 }, { y: 0.03, x: 0.058, z: 0.062, ox: s * -0.004 }], red, HEX, 0.05)]; for (let i = 0; i < 12; i++) { const q = i * 2.399; a.push(xf(box(rr(0.028, 0.055), rr(0.025, 0.05), 0.012, brush[i % 8], 0.1), s * 0.012 + Math.sin(q) * 0.063, -0.21 + (i % 6) * 0.03, Math.cos(q) * 0.066, q, 0, rr(-0.6, 0.6))); } p.bone(n).add(mesh(a)); }
  // The hair took longer than the drive
  const gold = ['#f5e6b8', '#ecd592', '#fbf0cc', '#dfc27c']; for (let i = 0; i < 46; i++) { const t = (i + 0.5) / 46, y = 1 - t * 1.62, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.399963, x = Math.sin(a) * r, z = Math.cos(a) * r; if (z > 0.2 && y < 0.42) continue; tuftOf(h, gold[i % 4], x * 0.215, 0.3 + y * 0.2, z * 0.185 - 0.03, 0.07 + (i % 3) * 0.012, [1, 1.1, 1]); }
  for (const [x, y, z, r] of [[-0.09, 0.36, 0.14, 0.055], [-0.02, 0.385, 0.15, 0.06], [0.06, 0.375, 0.15, 0.058], [0.125, 0.33, 0.12, 0.052], [-0.145, 0.31, 0.11, 0.05]]) tuftOf(h, gold[(x > 0) + 1], x, y, z, r, [1.1, 0.9, 0.7]); for (let i = 0; i < 26; i++) { const a = i * 2.4, u = 0.12 + (i % 9) / 9 * 0.36; h.push(xf(xf(paint(new THREE.ConeGeometry(0.022, 0.12, 4), gold[i % 4], 0.06), 0, 0.06, 0), Math.sin(a) * 0.21, u + 0.06, Math.min(0.02, Math.cos(a) * 0.2 - 0.05), 0, Math.cos(a) * 1.1, -Math.sin(a) * 1.2)); }
  for (const s of [1, -1]) h.push(xf(ico(0.026, 0, '#f2c14e'), s * 0.172, 0.095, 0.012)); p.bone('head').add(mesh(h));
  p.skis = skiPair(p, ['#d8232f', '#f4f4f0', '#f4f4f0', '#d8232f']); p.poles = poles(p, '#d8232f', '#e9e6df', '#d8232f'); return p;
}

// Double-pole stroke: reach, plant, shove, glide
const KEY = [[0, -0.55, -0.7, 0.3], [0.24, -1.32, -0.85, 0.2], [0.34, -1.2, -0.7, 0.36], [0.56, 0.5, -0.12, 0.72], [0.72, 0.42, -0.1, 0.52], [1, -0.55, -0.7, 0.3]];
const stroke = (u) => { let i = 0; while (i < KEY.length - 2 && u > KEY[i + 1][0]) i++; const a = KEY[i], b = KEY[i + 1], t = clamp((u - a[0]) / (b[0] - a[0]), 0, 1), k = t * t * (3 - 2 * t); return [1, 2, 3].map((j) => lerp(a[j], b[j], k)); };
const V = new THREE.Vector3();
function ski(p) {
  p.pose('ski', true); p.u = rr(0, 1); p.plough = 0; p.wind = 0; p.after = (dt) => {
    p.u = (p.u + dt / 1.9) % 1; const [arm, fore, spine] = stroke(p.u), ease = 1 - p.plough, S = p.bone('spine'), k = 0.35 + 0.65 * ease; S.rotation.x = lerp(0.3, spine, ease); S.rotation.y = 0; p.bone('head').rotation.x = -S.rotation.x * 0.8; p.bone('head').rotation.y = p.look || 0;
    for (const q of ['L', 'R']) { const s = q === 'L' ? 1 : -1, A = p.bone('arm' + q), F = p.bone('fore' + q); A.rotation.set(lerp(-0.5, arm, k), 0, s * lerp(0.34, 0.2, k)); F.rotation.set(lerp(-0.9, fore, k), 0, s * -0.12); if (p.cheer && q === 'R') { A.rotation.set(-0.3, 0, -2.5); F.rotation.set(0, 0, 0.2); }
      const y = p.palm(q, V).y / (p.o.h || 1), want = p.cheer && q === 'R' ? -2.6 : lerp(1.05, Math.acos(clamp(y / 1.12, 0, 1)), p.u > 0.2 && p.u < 0.56 ? 1 : 0.3) * (p.u < 0.3 ? 0.5 + p.u : 1); p.tilt ||= {}; p.tilt[q] = lerp(p.tilt[q] ?? want, want, Math.min(1, dt * 16)); p.poles[q].rotation.x = p.tilt[q] - S.rotation.x - A.rotation.x - F.rotation.x; p.poles[q].rotation.z = -A.rotation.z - F.rotation.z; }
    p.skis.forEach((g, i) => { g.rotation.y = lerp(0, (i ? 1 : -1) * 0.24, p.plough); }); // tips together: the only brake they have
  }; return p;
}

const SAY = [['Fine day to hit the slopes!', 'Wayne, honey, can we go easy on the black diamonds this time around?'], ['Howdy, partner! You seen a chairlift around here?', 'He’s still wearing the lift ticket from 1991.'], ['Seventy-two degrees and sunny. That’s what I call fresh powder!', 'There better be hot cocoa at the bottom of this street.'], ['Forty years on skis and I ain’t hit snow yet!', 'Wayne, that’s a crosswalk, not a slalom.']];
const LOOKOUT = 'Comin’ through! I never did learn how to stop these things!';

export function createSkiers(npcs) {
  const { scene, st } = npcs, R = st.road, wayne = ski(makeWayne()), sharol = ski(makeSharol()), two = [{ p: wayne, lag: 0, o: 0 }, { p: sharol, lag: 1.95, o: 0.9 }]; sharol.u = (wayne.u + 0.4) % 1; for (const q of two) scene.add(q.p.group);
  // They bring their own snow
  const N = 48, snow = new THREE.InstancedMesh(ico(0.045, 0, '#ffffff', 0.02), MAT, N), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3(), bits = Array.from({ length: N }, () => ({ t: 9, x: 0, y: 0, z: 0, u: 0, v: 0, w: 0 })); snow.frustumCulled = false; scene.add(snow); let nb = 0;
  const S = { s: 0, dir: -1, side: 1, a: null }, say = (w, text, o) => bubble((w ? sharol : wayne).group, text, { who: w ? 'Sharol' : 'Wayne', y: w ? 2.15 : 2.2, t: 4, ...o }); let t = 0, wait = 0, next = null, turn = 0, warned = false;
  return { walk: S, wayne, sharol, show(on) { for (const q of two) { q.p.group.visible = on; q.a = null; } snow.visible = on; wait = 0; next = null; warned = false; for (const b of bits) b.t = 9; }, keep: () => two.map((q) => ({ x: q.p.pos.x, y: 1.5, z: q.p.pos.z, r: 0.3, w: 1.5 })),
    update(dt, g, pl) {
      t += dt; const near = Math.min(...two.map((q) => Math.hypot(q.p.pos.x - pl.x, q.p.pos.z - pl.z))), slow = near < 5.5 && g.control; const push = wayne.u > 0.32 && wayne.u < 0.62 ? 1 : 0; S.v = lerp(S.v ?? 2, slow ? 0.95 : 1.55 + push * 2.7, Math.min(1, dt * (push ? 4 : 1.5))); S.s += S.dir * S.v * dt;
      for (const q of two) {
        const { p } = q, s = S.s - S.dir * q.lag, wave = (u) => S.side * 11 + Math.sin(u * 0.62 + q.o) * (slow ? 0.75 : 1.15), h = npcs.heading(R, s, wave(s), S.dir), f = npcs.heading(R, s + S.dir * 0.3, wave(s + S.dir * 0.3), S.dir), a = Math.atan2(f.x - h.x, f.z - h.z), was = q.a ?? a; q.a = was + angDiff(was, a) * Math.min(1, dt * 9); p.pos.set(h.x, 0, h.z); p.group.rotation.y = q.a;
        const yaw = angDiff(was, q.a) / Math.max(dt, 1e-3); q.lean = lerp(q.lean || 0, clamp(-yaw * S.v * 0.12, -0.3, 0.3), Math.min(1, dt * 6)); p.group.rotation.z = q.lean; p.plough = lerp(p.plough, slow ? 0.85 : 0, Math.min(1, dt * 4)); p.look = lerp(p.look || 0, near < 8 ? clamp(angDiff(q.a, Math.atan2(pl.x - h.x, pl.z - h.z)), -1.1, 1.1) : 0, Math.min(1, dt * 5)); p.update(dt, 0);
        // Spray off the tails, more in the turns and when they shove
        q.e = (q.e || 0) + dt * (S.v * 3 + Math.abs(q.lean) * 34); while (q.e > 1) { q.e--; const b = bits[nb = (nb + 1) % N], c = rr(-0.13, 0.13), k = -0.55; b.t = 0; b.x = h.x + Math.sin(q.a) * k + Math.cos(q.a) * c; b.z = h.z + Math.cos(q.a) * k - Math.sin(q.a) * c; b.y = 0.05; const o = -Math.sign(q.lean) * Math.abs(q.lean) * 5; b.u = -Math.sin(q.a) * 0.6 + Math.cos(q.a) * -o + rr(-0.4, 0.4); b.w = -Math.cos(q.a) * 0.6 - Math.sin(q.a) * -o + rr(-0.4, 0.4); b.v = rr(0.8, 1.9); }
        if (g.control && pl.y < 1.1) { const ex = pl.x - h.x, ez = pl.z - h.z, d = Math.hypot(ex, ez) || 1; if (d < 0.8) { pl.x += ex / d * (0.8 - d); pl.z += ez / d * (0.8 - d); } }
      }
      bits.forEach((b, i) => { b.t += dt; const L = 0.75, on = b.t < L; if (on) { b.v -= 6 * dt; b.x += b.u * dt; b.y = Math.max(0.02, b.y + b.v * dt); b.z += b.w * dt; } M.compose(P.set(b.x, b.y, b.z), Q, Z.setScalar(on ? (1 - b.t / L) * 1.15 + 0.05 : 0)); snow.setMatrixAt(i, M); }); snow.instanceMatrix.needsUpdate = true;
      // Wayne opens, Sharol answers
      wait -= dt; if (next && (next.t -= dt) < 0) { say(1, next.text, { wait: true }); next = null; wait = 7; }
      if (!g.control || next || wait > 0) return; const w = wayne.pos, dx = pl.x - w.x, dz = pl.z - w.z, d = Math.hypot(dx, dz), ahead = (dx * Math.sin(wayne.a ?? two[0].a) + dz * Math.cos(two[0].a)) / (d || 1) > 0.8;
      if (warned === 1 && ahead && d < 6) { warned = 2; wait = 6; say(0, LOOKOUT); sfx.squeak(w); } else if (d < 12.5) { const [a, b] = SAY[turn++ % SAY.length]; say(0, a, { wait: d > 7 }); next = { t: 3.3, text: b }; warned ||= 1; }
    } };
}
