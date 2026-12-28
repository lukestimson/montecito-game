// Mayor Randy. Nine feet of handshake, a mustache with its own zip code, and the key to the city, which is also enormous.
import * as THREE from 'three';
import { box, cyl, blob, loft, xf, mesh, textPlane, clamp, lerp, smooth, HEX, OCT, MAT_SHINY } from './geo.js';
import { makePerson } from './people.js';
import { stroll } from './offers.js';
import { sfx } from './audio.js';
import { ui } from './ui.js';

const V3 = THREE.Vector3;
const HELLO = ['Welcome, welcome! I’m Randy, the mayor! Put it there!', 'Beautiful day on Coast Village Road! I’d like to take credit for the weather.', 'I know everybody on this street. And their dogs. Mostly their dogs.', 'Fun fact! This is still the city of Santa Barbara. That’s my sidewalk you’re standing on!', 'I used to run a restaurant. Same job, really. Now I just have a bigger key.'];
const SHOOK = ['Now that is a handshake!', 'Still got all your fingers? Wonderful!', 'I’ve shaken every hand in this town. Some of them twice!'];
const BYE = ['I’ve got a ribbon to cut! Now, where did I put those scissors?', 'Off to kiss a baby! Or a burrito. Whichever comes first!'];
const ALERTS = ['OFFICIALLY WELCOMED', 'SHOULDER: RELOCATED', 'YOU HAVE BEEN GOVERNED'];

export function makeMayor() {
  const skin = '#eeb092', ruddy = '#e4957b', white = '#f4f1e8', blond = '#e6d3a6', navy = '#22304f', dark = '#1a2540', shirt = '#f7f8fa', gold = '#e8b53a';
  const p = makePerson({ skin, hair: 'none', brow: false, eye: '#4f7fa8', mouth: false, topColor: navy, cuff: shirt, bottomColor: navy, shoeColor: '#17130f', h: 1.4, w: 1.5, belly: 0.115, arms: 1.12 });
  // Navy suit straining at one button, pinstripe shirt with no tie
  const q = (y, z, x, ox = 0) => ({ y, x, z: 0.008, ox, oz: z }), b = [loft([q(0.13, 0.327, 0.02), q(0.28, 0.236, 0.07), q(0.415, 0.106, 0.095)], shirt, HEX, 0)];
  for (const x of [-0.045, -0.022, 0, 0.022, 0.045]) b.push(loft([q(0.17 + Math.abs(x) * 2.2, 0.316 - Math.abs(x) * 1.3, 0.0022, x * 0.75), q(0.28, 0.244, 0.0022, x), q(0.4, 0.13, 0.0022, x * 1.35)], '#6f8fc4', HEX, 0));
  for (const s of [1, -1]) b.push(loft([q(0.12, 0.338, 0.012, s * 0.014), q(0.25, 0.264, 0.05, s * 0.098), q(0.33, 0.196, 0.066, s * 0.128), q(0.42, 0.1, 0.03, s * 0.118)], dark, HEX, 0.03), xf(box(0.085, 0.055, 0.03, shirt, 0.02), s * 0.062, 0.448, 0.092, s * 0.25, 0.55, s * -0.5), xf(box(0.12, 0.02, 0.014, dark, 0.02), s * 0.165, 0.03, 0.29, s * 0.5, 0, s * -0.08));
  b.push(xf(cyl(0.013, 0.013, 0.012, 8, gold), 0, 0.105, 0.345, 0, Math.PI / 2), xf(cyl(0.013, 0.013, 0.012, 8, gold), 0, 0.045, 0.345, 0, Math.PI / 2), loft([{ y: 0.41, x: 0.115, z: 0.095, oz: 0.005 }, { y: 0.5, x: 0.112, z: 0.1, oz: 0.02 }], skin, HEX, 0.02)); p.bone('spine').add(mesh(b));
  // A rosette, so there's no confusion about who's in charge
  const R = new THREE.Group(), pet = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; pet.push(xf(box(0.042, 0.05, 0.012, i % 2 ? '#2f63b5' : '#4b82d6', 0.02), Math.sin(a) * 0.064, Math.cos(a) * 0.064, 0, 0, 0, -a)); } for (const s of [1, -1]) pet.push(xf(box(0.036, 0.15, 0.008, '#2f63b5', 0.02), s * 0.026, -0.12, -0.004, 0, 0, s * 0.18));
  R.add(mesh([...pet, xf(cyl(0.06, 0.06, 0.014, 14, gold, 0.02), 0, 0, 0.008, 0, Math.PI / 2)])); { const t = textPlane('MAYOR', 0.04, { color: '#22304f', font: 'Arial Black, Arial, sans-serif', weight: 900, pad: 4, lit: true }); t.scale.setScalar(0.104 / t.geometry.parameters.width); t.position.z = 0.0165; R.add(t); } R.position.set(0.165, 0.285, 0.232); R.rotation.set(-0.42, 0.42, 0); p.bone('spine').add(R);
  // Head: mostly forehead, cheeks and chins
  const h = [loft([{ y: 0.24, x: 0.151, z: 0.142 }, { y: 0.34, x: 0.153, z: 0.147, oz: 0.004 }, { y: 0.43, x: 0.118, z: 0.118, oz: -0.004 }], skin, OCT, 0.03), loft([{ y: -0.055, x: 0.09, z: 0.075, oz: 0.05 }, { y: -0.015, x: 0.138, z: 0.115, oz: 0.036 }, { y: 0.03, x: 0.148, z: 0.128, oz: 0.024 }, { y: 0.075, x: 0.146, z: 0.128, oz: 0.014 }], skin, OCT, 0.04), xf(blob(0.05, skin, 0.05, 1, 0.03), 0, -0.022, 0.136, 0, 0, 0, [1.35, 0.7, 0.8])];
  for (const s of [1, -1]) h.push(xf(blob(0.056, ruddy, 0.06, 1, 0.04), s * 0.104, 0.112, 0.112, 0, 0, 0, [1, 0.86, 0.75]), xf(box(0.036, 0.125, 0.082, skin, 0.05), s * 0.176, 0.158, -0.008, s * 0.35, 0, s * -0.2), xf(box(0.014, 0.07, 0.045, ruddy, 0.03), s * 0.193, 0.158, 0.003, s * 0.35, 0, s * -0.2));
  h.push(xf(blob(0.041, ruddy, 0.05, 1, 0.03), 0, 0.127, 0.182, 0, 0, 0, [1.2, 0.95, 1.05]), xf(box(0.034, 0.075, 0.04, skin, 0.04), 0, 0.168, 0.156, 0, -0.3)); for (const s of [1, -1]) h.push(xf(blob(0.024, ruddy, 0.05, 0), s * 0.036, 0.119, 0.166));
  // Laughing eyes, half shut under eyebrows like awnings
  for (const s of [1, -1]) { h.push(xf(box(0.098, 0.034, 0.022, skin, 0.03), s * 0.064, 0.208, 0.15, 0, 0.12, s * -0.14), xf(box(0.09, 0.02, 0.018, '#e39c80', 0.03), s * 0.064, 0.146, 0.147, 0, 0, s * 0.1)); for (let i = 0; i < 4; i++) h.push(xf(box(0.036, 0.034 - i * 0.003, 0.036, i % 2 ? white : '#e4dccb', 0.12), s * (0.026 + i * 0.027), 0.238 + [0, 0.01, 0.009, -0.006][i], 0.163 - i * 0.007, 0, 0.2, s * (0.35 - i * 0.28))); }
  // The grin, and the mustache it lives under
  h.push(loft([{ y: 0, x: 0.05, z: 0.008, oz: 0.16 }, { y: 0.034, x: 0.092, z: 0.012, oz: 0.157 }, { y: 0.074, x: 0.1, z: 0.012, oz: 0.156 }], '#8f3a34', HEX, 0.02), loft([{ y: 0.016, x: 0.062, z: 0.008, oz: 0.168 }, { y: 0.076, x: 0.09, z: 0.008, oz: 0.167 }], '#ffffff', HEX, 0)); for (const x of [-0.054, -0.033, -0.011, 0.011, 0.033, 0.054]) h.push(xf(box(0.002, 0.048, 0.002, '#c9d3d8', 0), x, 0.043, 0.1765));
  for (const s of [1, -1]) for (const [x, y, z, r, l, c] of [[0.022, 0.092, 0.186, 0.12, 0.062, white], [0.056, 0.088, 0.179, 0.45, 0.074, blond], [0.09, 0.073, 0.162, 0.75, 0.082, white], [0.12, 0.048, 0.138, 0.55, 0.08, blond], [0.04, 0.101, 0.186, 0.9, 0.05, white], [0.076, 0.094, 0.174, 1, 0.056, white]]) h.push(xf(box(0.044, l, 0.042, c, 0.14), s * x, y, z, s * 0.35, 0.08, s * r));
  // White hair, all of it on its way to the other side
  h.push(loft([{ y: 0.1, x: 0.128, z: 0.05, oz: -0.115 }, { y: 0.22, x: 0.162, z: 0.09, oz: -0.085 }, { y: 0.36, x: 0.168, z: 0.12, oz: -0.05 }, { y: 0.45, x: 0.135, z: 0.12, oz: -0.03 }, { y: 0.485, x: 0.06, z: 0.07, oz: -0.03 }], white, OCT, 0.1)); for (const s of [1, -1]) h.push(xf(box(0.036, 0.15, 0.1, white, 0.12), s * 0.16, 0.268, 0.028, 0, 0.12, s * 0.06));
  for (let i = 0; i < 7; i++) { const u = i / 6; h.push(xf(loft([{ y: -0.15, x: 0.02, z: 0.022 }, { y: -0.05, x: 0.04, z: 0.036 }, { y: 0.09, x: 0.045, z: 0.04 }, { y: 0.17, x: 0.014, z: 0.016 }], i % 3 === 1 ? '#e2dccd' : white, HEX, 0.1), -0.005 + Math.sin(i * 2.1) * 0.012, 0.448 + Math.sin(u * Math.PI) * 0.042, 0.112 - u * 0.21, 0, 0, Math.PI / 2 + 0.24 - u * 0.12)); } h.push(xf(loft([{ y: -0.07, x: 0.012, z: 0.014 }, { y: 0, x: 0.034, z: 0.03 }, { y: 0.09, x: 0.036, z: 0.034 }], white, HEX, 0.1), -0.142, 0.392, 0.092, 0.2, 0.25, -0.5));
  p.bone('head').add(mesh(h)); p.bone('head').scale.set(1.3, 1.34, 1.3); p.bone('head').position.y += 0.035;
  // Hands made for shaking
  for (const [k, s] of [['L', 1], ['R', -1]]) p.bone('fore' + k).add(mesh([xf(blob(0.062, skin, 0.05, 1, 0.03), 0, -0.275, 0.006, 0, 0, 0, [0.74, 1.15, 1]), ...[-1, 0, 1].map((i) => xf(box(0.03, 0.075, 0.03, skin, 0.05), 0, -0.345, 0.006 + i * 0.032)), xf(box(0.03, 0.065, 0.032, skin, 0.05), s * -0.03, -0.27, 0.06, 0, -0.55)]));
  // The key to the city, carried like a rifle on parade
  const key = new THREE.Group(), ring = new THREE.TorusGeometry(0.1, 0.026, 6, 12).toNonIndexed(), K = [xf(cyl(0.026, 0.026, 0.98, 8, gold, 0.03), 0, 0.1, 0), xf(cyl(0.044, 0.044, 0.04, 8, gold, 0.03), 0, -0.36, 0), xf(cyl(0.04, 0.04, 0.03, 8, gold, 0.03), 0, 0.3, 0), xf(box(0.16, 0.05, 0.036, gold, 0.03), 0.09, 0.56, 0), xf(box(0.12, 0.05, 0.036, gold, 0.03), 0.07, 0.47, 0), xf(box(0.035, 0.09, 0.036, gold, 0.03), 0.155, 0.535, 0)];
  { const n = ring.attributes.position.count, c = new Float32Array(n * 3), col = new THREE.Color(gold); for (let i = 0; i < n; i++) col.toArray(c, i * 3); ring.setAttribute('color', new THREE.BufferAttribute(c, 3)); ring.deleteAttribute('uv'); } K.push(xf(ring, 0, -0.49, 0)); key.add(mesh(K, MAT_SHINY)); key.position.set(0.365, 0.3, 0.16); key.rotation.set(-0.42, 0.5, -0.12); p.bone('spine').add(key); p.key = key;
  const grip = new V3(), at = new V3(), rest = p.update.bind(p); p.update = (dt, v) => { p.group.updateMatrixWorld(true); p.reach = { ...p.hand, L: key.localToWorld(grip.set(0, -0.25, 0)).clone() }; rest(dt, v); }; p.after = () => { p.bone('eyes').scale.y *= 0.72; }; return p;
}

export function createMayor(npcs) {
  const p = makeMayor(), W = new V3(), H = new V3(), lines = (l) => { let i = 0; return () => l[i++ % l.length]; }, hello = lines(HELLO), shook = lines(SHOOK), bye = lines(BYE), alert = lines(ALERTS); let hi = 0;
  const A = stroll(npcs, { p, who: 'Mayor Randy', y: 3.05, v: 1.1, d: 11.2, get hello() { hi = 2.4; return hello(); }, get bye() { hi = 1.8; return bye(); }, reset() { hi = 0; p.hand = null; } });
  // He takes your hand, and then he takes the rest of you
  const shake = (g, dt, f, step) => {
    const P = g.player, t = f.t, G = P.group, sp = A.face(g, dt, 1.0), from = (a, b) => clamp((t - a) / (b - a), 0, 1), on = smooth(from(0.35, 0.8)) * (1 - smooth(from(3.25, 3.5))), pump = t > 0.95 && t < 3.25 ? Math.sin((t - 0.95) * 12.3) * smooth(from(0.95, 1.4)) : 0;
    if (step(0.8)) sfx.thud(P.pos); if (step(1.05) || step(1.55) || step(2.05) || step(2.55)) sfx.whoosh(P.pos); if (step(3.4)) { sfx.land(P.pos); ui.alert(alert()); } if (step(3.75)) A.say(shook(), { t: 3 }); P.update(dt, t < 0.5 ? sp : 0);
    const mid = W.set(lerp(P.pos.x, p.pos.x, 0.46), 1.4 + pump * (pump > 0 ? 0.34 : 0.14), lerp(P.pos.z, p.pos.z, 0.46)), up = Math.max(0, pump); P.pos.y = up * 0.56; P.reach = on > 0.02 ? { R: H.copy(P.palm('R')).lerp(mid, Math.min(1, on * 1.2)).clone() } : null; p.hand = on > 0.02 ? { R: p.palm('R').lerp(mid, Math.min(1, on * 1.2)).clone() } : null;
    if (up || pump) { for (const [k, s] of [['L', 1], ['R', -1]]) { P.nudge('leg' + k, -pump * 0.55, 0, s * up * 0.5); P.nudge('shin' + k, up * 0.8); } P.nudge('armL', 0, 0, up * 1.5); P.nudge('head', pump * 0.3); p.nudge('spine', -pump * 0.07); p.nudge('head', pump * 0.1); } if (on > 0) { p.nudge('spine', on * 0.17); p.nudge('head', on * -0.02); }
    if (t > 3.4 && t < 4.8) { const w = Math.sin((t - 3.4) * 13) * (1 - from(3.4, 4.8)); P.nudge('head', 0, 0, w * 0.35); P.nudge('spine', 0, 0, w * 0.14); P.bone('eyes').scale.set(1.2, 1.3, 1); } else P.bone('eyes').scale.set(1, 1, 1);
    A.film(g, dt, f, t > 5, 3.7, 1.7, 1.5, 2.05); if (t > 5.6) { P.pos.y = 0; G.rotation.z = 0; P.bone('eyes').scale.set(1, 1, 1); p.hand = null; hi = 0; A.end(g); }
  };
  return { walk: A.S, p, show(on) { A.show(on); }, keep: () => [{ x: p.pos.x, y: 2.35, z: p.pos.z, r: 0.5, w: 2 }], pets: () => (A.ready ? [{ label: 'Shake his hand', icon: 'hand', run: (g) => A.start(g, shake) }] : []),
    update(dt, g, pl) { const v = A.walk(dt, g, pl); hi -= dt; p.pose(hi > 0 && !g.petting ? 'wave' : null); p.update(dt, v); if (g.control && pl.y < 1.2) { const ex = pl.x - p.pos.x, ez = pl.z - p.pos.z, d = Math.hypot(ex, ez) || 1; if (d < 0.95) { pl.x += ex / d * (0.95 - d); pl.z += ez / d * (0.95 - d); } } } };
}
