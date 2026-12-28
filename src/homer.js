// Homer's three best sellers, modeled from the product photos on homermaker.com, and the few minutes you spend picking one up.
// Names, prices and links are in config.js.
import * as THREE from 'three';
import { box, cyl, ico, loft, xf, mesh, textPlane, lerp, clamp, smooth, MAT, OCT, RECT } from './geo.js';
import { HOMER } from './config.js';
import { bubble, clearBubbles } from './ui.js';
import { sfx } from './audio.js';
import { speak } from './voices.js';
import { carryBag } from './carry.js';
import { makeBino } from './bino.js';
import { makePurse } from './purse.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), TAN = '#c87b3a', DEEP = '#a4561f', SUEDE = '#b1977a', IRON = '#38312c', CREAM = '#f3e4c6', HOLE = '#54290f', SER = 'Georgia, serif';
// Shop light that needs no lamp: a lit-from-the-upper-left look, the same whichever way you turn the piece
let glow = null; export const shopLight = () => {
  if (glow) return glow; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(46, 36, 4, 64, 64, 84); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#f6efe6'); g.addColorStop(0.75, '#b9aca2'); g.addColorStop(1, '#7d7069'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (glow = new THREE.MeshMatcapMaterial({ matcap: t, vertexColors: true, flatShading: true }));
};
// A line of little parts from point to point: rolled handles, straps, chains
const along = (pts, part) => pts.slice(1).map((b, i) => { const a = pts[i], d = V3(...b).sub(V3(...a)), l = d.length(), g = part(l, i); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g; });
const rolled = (r, c) => (l) => cyl(r, r, l + r * 0.7, 7, c, 0.05);
// The oval badge: punched holes, a stitched edge, and the two H's back to back
function badge(w, h, c) {
  const l = [xf(cyl(1, 1, 0.007, 24, c, 0.02), 0, 0, 0, 0, Math.PI / 2, 0, [w, 1, h]), xf(cyl(1, 1, 0.003, 20, DEEP, 0.02), 0, 0, 0.0035, 0, Math.PI / 2, 0, [w * 0.36, 1, h * 0.4]), xf(cyl(1, 1, 0.003, 20, c, 0.02), 0, 0, 0.0045, 0, Math.PI / 2, 0, [w * 0.31, 1, h * 0.34])];
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; l.push(xf(box(0.0055, 0.0016, 0.0016, CREAM, 0), Math.cos(a) * w * 0.93, Math.sin(a) * h * 0.93, 0.0042, 0, 0, Math.atan2(Math.cos(a) * h, -Math.sin(a) * w))); }
  for (const [n, k, o] of [[12, 0.73, 0], [6, 0.52, 0.26]]) for (let i = 0; i < n; i++) { const a = (i + o) / n * Math.PI * 2; if (k < 0.6 && Math.abs(Math.cos(a)) < 0.4) continue; l.push(xf(cyl(0.0042, 0.0042, 0.002, 7, HOLE, 0), Math.cos(a) * w * k, Math.sin(a) * h * k, 0.0038, 0, Math.PI / 2)); } return l;
}
const mono = (h, y, z, rx) => { const g = new THREE.Group(); for (const s of [1, -1]) { const t = textPlane('H', h, { color: '#7a3c14', font: SER, weight: 700, pad: 2 }); t.scale.x = 0.8 * s; t.material.side = THREE.DoubleSide; t.position.set(s * h * 0.17, 0, 0); g.add(t); } g.position.set(0, y, z); g.rotation.x = rx; return g; };
const on = (l, x, y, z, rx) => l.map((g) => xf(g, x, y, z, 0, rx));
// Handles swing in from both sides to meet in one hand
const handles = (o, m, base, z, H, build) => { const h = [1, -1].map((s) => { const p = new THREE.Group(); p.position.set(0, base, s * z); p.add(mesh(build(s), m)); o.g.add(p); return [s, p]; }); o.grip = (k) => { for (const [s, p] of h) p.rotation.x = -s * k * Math.atan2(z, H); }; o.grip(0.12); o.H = base + H; return o; };

function makeBelt(m) { // coiled up, buckle to the front
  const g = new THREE.Group(), l = [], N = 58, turns = 2.75, P = (i) => { const u = i / N, a = (u - 1) * turns * Math.PI * 2, r = 0.05 + 0.034 * u; return [Math.sin(a) * r, 0, Math.cos(a) * r]; }, W = 0.05;
  const run = (a, b, c, i) => { const dx = b[0] - a[0], dz = b[2] - a[2], ry = -Math.atan2(dz, dx), x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2; l.push(xf(box(Math.hypot(dx, dz) + 0.003, W, 0.0058, c, 0.05), x, W / 2, z, ry)); if (i > N * 0.6) for (const y of [0.0045, W - 0.0045]) for (const o of [-0.0024, 0.0024]) l.push(xf(xf(box(0.0034, 0.0016, 0.0014, CREAM, 0), o, 0, 0.0034), x, y, z, ry)); };
  for (let i = 0; i < N; i++) run(P(i), P(i + 1), TAN, i); const z = 0.084; for (let i = 0; i < 3; i++) run([i * 0.012, 0, z], [(i + 1) * 0.012, 0, z], TAN, N);
  const bar = (x, y, w, h, c = IRON) => l.push(xf(box(w, h, 0.007, c, 0.06), x, y, z + 0.006)); bar(0.03, W + 0.004, 0.046, 0.007); bar(0.03, -0.0005 + 0.001, 0.046, 0.007); bar(0.0085, W / 2, 0.006, W + 0.008); l.push(xf(cyl(0.0055, 0.0055, W + 0.004, 8, '#4a423b', 0.08), 0.053, W / 2, z + 0.006)); l.push(xf(box(0.046, 0.0055, 0.0055, '#5a5048', 0.05), 0.031, W / 2, z + 0.0105)); l.push(xf(box(0.012, W + 0.008, 0.013, DEEP, 0.04), -0.026, W / 2, z - 0.002)); for (const x of [-0.07, -0.05]) l.push(xf(cyl(0.0035, 0.0035, 0.002, 6, HOLE, 0), x, W / 2, Math.sqrt(0.0835 ** 2 - x * x) + 0.004, 0, Math.PI / 2));
  g.add(mesh(l, m)); return { g, H: W, wide: 0.17 };
}
function makeMini(m) { // small, flared, two tall handles and a strap for across the body
  const g = new THREE.Group(), l = [loft([{ y: 0, x: 0.118, z: 0.062 }, { y: 0.012, x: 0.126, z: 0.069 }, { y: 0.15, x: 0.163, z: 0.079 }, { y: 0.212, x: 0.2, z: 0.082 }, { y: 0.226, x: 0.212, z: 0.08 }], TAN, [[-0.86, 1], [0.86, 1], [1, 0.2], [1, -0.2], [0.86, -1], [-0.86, -1], [-1, -0.2], [-1, 0.2]], 0.045), xf(box(0.36, 0.003, 0.138, '#e0bd90', 0.03), 0, 0.2265, 0), xf(box(0.33, 0.003, 0.112, '#4a2712', 0), 0, 0.2275, 0), xf(box(0.026, 0.05, 0.006, DEEP), 0, 0.215, 0.083, 0, 0.07)], z = (y) => lerp(0.0695, 0.0795, clamp((y - 0.012) / 0.138, 0, 1)), o = { g, wide: 0.42 };
  for (const s of [1, -1]) { for (const x of [0.074, -0.074]) { l.push(xf(loft([{ y: -0.05, x: 0.003, z: 0.004 }, { y: -0.024, x: 0.017, z: 0.0045 }, { y: 0.035, x: 0.0145, z: 0.006 }], TAN, OCT, 0.03), x, 0.176, s * 0.086, 0, s * 0.05)); for (const y of [0.142, 0.158, 0.174, 0.19]) for (const e of [1, -1]) l.push(xf(box(0.0015, 0.006, 0.0014, CREAM, 0), x + e * 0.0105 * (y < 0.15 ? 0.6 : 1), y, s * 0.0915)); } for (let i = 0; i < 3; i++) l.push(xf(ico(0.0024, 0, CREAM), 0, 0.17 + i * 0.008, s * 0.0815)); }
  l.push(...on(badge(0.074, 0.046, TAN), 0, 0.083, z(0.083) + 0.0035, 0.072)); g.add(mono(0.024, 0.083, z(0.083) + 0.0098, 0.072));
  // Strap: a dog clip each side, looping down behind
  const S = Array.from({ length: 19 }, (_, i) => { const u = i / 18 * 2 - 1; return [u * 0.2, 0.2 - (1 - u * u) * 0.186, -0.088 - (1 - u * u) * 0.03]; }); l.push(...along(S, (n) => box(0.014, n + 0.003, 0.004, DEEP, 0.05))); for (const s of [1, -1]) l.push(xf(cyl(0.0085, 0.0085, 0.004, 8, '#b9b2a6'), s * 0.203, 0.203, -0.076, 0, Math.PI / 2), xf(box(0.007, 0.03, 0.007, '#a39c91'), s * 0.2, 0.192, -0.086)); g.add(mesh(l, m));
  return handles(o, m, 0.2, 0.086, 0.235, () => along(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * Math.PI; return [-Math.cos(a) * 0.074, Math.sin(a) ** 0.62 * 0.235, 0]; }), rolled(0.0085, TAN)));
}
function makeKelley(m) { // big soft suede, long thin handles on round tabs, tassels
  const g = new THREE.Group(), Q = [[-0.9, 1], [0.9, 1], [1, 0.5], [1, -0.5], [0.9, -1], [-0.9, -1], [-1, -0.5], [-1, 0.5]], l = [loft([{ y: 0, x: 0.196, z: 0.07 }, { y: 0.02, x: 0.215, z: 0.085 }, { y: 0.15, x: 0.226, z: 0.092 }, { y: 0.3, x: 0.236, z: 0.082 }], SUEDE, Q, 0.05), xf(box(0.44, 0.003, 0.15, '#d1bb9d', 0.03), 0, 0.3, 0), xf(box(0.42, 0.003, 0.128, '#46352a', 0), 0, 0.3012, 0), loft([{ y: 0.284, x: 0.2385, z: 0.0855 }, { y: 0.291, x: 0.239, z: 0.086 }], '#9d8468', Q, 0.03)], o = { g, wide: 0.48 };
  for (const s of [1, -1]) for (const x of [0.095, -0.095]) { l.push(xf(cyl(0.026, 0.026, 0.007, 14, TAN, 0.03), x, 0.262, s * 0.089, 0, Math.PI / 2 - s * 0.06, 0, [0.85, 1, 1.15])); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; l.push(xf(box(0.0045, 0.0015, 0.0014, CREAM, 0), x + Math.cos(a) * 0.0185, 0.262 + Math.sin(a) * 0.025, s * 0.0932, 0, 0, a + Math.PI / 2)); } }
  l.push(...on(badge(0.083, 0.054, '#cc7434'), 0.004, 0.14, 0.0955, 0.0)); g.add(mono(0.028, 0.14, 0.1022, 0));
  for (const [x, y, a] of [[0.112, 0.238, 0.05], [0.142, 0.212, -0.07]]) { l.push(...along([[0.1, 0.288, 0.092], [x, y, 0.101]], rolled(0.0028, DEEP)), xf(loft([{ y: -0.022, x: 0.0095, z: 0.0085 }, { y: 0, x: 0.007, z: 0.007 }], DEEP, OCT, 0.05), x, y, 0.102)); for (let i = 0; i < 7; i++) l.push(xf(xf(box(0.0045, 0.088, 0.0035, i % 2 ? '#b8632a' : DEEP, 0.08), 0, -0.044, 0), x + (i - 3) * 0.0022, y - 0.02, 0.1025 + (i % 2) * 0.003, 0, 0, a + (i - 3) * 0.055)); }
  g.add(mesh(l, m)); return handles(o, m, 0.278, 0.093, 0.28, () => along(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * Math.PI; return [-Math.cos(a) * 0.095, Math.sin(a) ** 0.6 * 0.28, 0]; }), rolled(0.0062, '#bf6a2c')));
}
export const MAKE = { belt: makeBelt, mini: makeMini, kelley: makeKelley, bino: makeBino, james: makePurse };

// ---------- On you ----------
// The belt goes round whatever you're wearing: the outline of your clothes at the waist, a finger wider
export function wearBelt(g) {
  const pl = g.player, G = pl.mesh.geometry, p = G.attributes.position, si = G.attributes.skinIndex, Y = 0.962, H = 0.021, pts = [], spine = pl.bone('spine'), at = V3(0, 0, 0).applyMatrix4(pl.mesh.skeleton.boneInverses[pl.bones.indexOf(spine)].clone().invert()); pl.belt?.removeFromParent();
  for (let i = 0; i < p.count; i += 3) { if (si.getX(i) !== 1 && si.getX(i) !== 2) continue; for (let e = 0; e < 3; e++) { const a = i + e, b = i + (e + 1) % 3, ya = p.getY(a), yb = p.getY(b); for (const y of [Y - H, Y, Y + H]) if ((ya - y) * (yb - y) < 0) { const k = (y - ya) / (yb - ya); pts.push([lerp(p.getX(a), p.getX(b), k), lerp(p.getZ(a), p.getZ(b), k)]); } } }
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const side = (l) => { const h = []; for (const q of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 1e-7) h.pop(); h.push(q); } h.pop(); return h; }, hull = [...side(pts), ...side([...pts].reverse())]; if (hull.length < 4) return;
  const ring = hull.map(([x, z]) => { const r = Math.hypot(x, z); return [x * (r + 0.007) / r, z * (r + 0.007) / r]; }).reverse(), front = Math.max(...ring.map((q) => q[1])), l = [loft([{ y: -H, x: 1, z: 1 }, { y: H, x: 1, z: 1 }], TAN, ring, 0.04)], bar = (x, y, w, h, c = IRON, z = 0.007) => l.push(xf(box(w, h, 0.008, c, 0.05), x, y, front + z));
  for (const y of [-H + 0.0045, H - 0.0045]) for (let x = -0.05; x < 0.055; x += 0.012) bar(x, y, 0.006, 0.0022, CREAM, -0.0025); bar(0, H + 0.005, 0.056, 0.008); bar(0, -H - 0.005, 0.056, 0.008); bar(0.026, 0, 0.009, 0.056); bar(-0.026, 0, 0.007, 0.056); bar(0, 0, 0.052, 0.007, '#6a5f55', 0.011);
  const b = pl.belt = mesh(l); b.position.set(-at.x, Y - at.y, -at.z); spine.add(b);
}
// What you bought is yours: the belt on, a bag in whichever hand is free
export function own(g, kind, side) {
  if (kind === 'belt') { g.stow?.('belt'); (g.leather ||= {}).belt = true; return g.player.wear({}); } if (!MAKE[kind]) return; g.stow?.('bags', kind); const it = MAKE[kind](MAT), t = new THREE.Group(), held = g.leather || {}; t.add(it.g); it.g.position.y = -it.H; t.floor = -it.H; t.grip = it.grip; carryBag(g, t, side || (held.R === kind ? 'R' : held.L === kind || !g.hands?.L || g.hands.R ? 'L' : 'R'), kind);
}

// ---------- In the shop ----------
// f: the shop front, table: its middle. Each piece sits on the slab with a little price card, facing whoever's choosing
export function stockHomer(scene, f, u0) {
  const EYE = [1.34, -1.95], spots = { belt: [u0 - 0.33, -2.5, 0.15], mini: [u0 - 0.12, -2.86, 0.05], kelley: [u0 - 0.02, -3.42, -0.05] }, cash = (n) => '$' + n.toLocaleString('en-US'), m = shopLight(), items = {}, all = new THREE.Group(); scene.add(all);
  for (const o of HOMER.items) {
    const [u, n, off] = spots[o.kind], q = f.at(u, n), a = Math.atan2(EYE[0] - u, EYE[1] - n), it = MAKE[o.kind](m), k = o.kind === 'belt' ? 1.3 : 1; it.g.scale.setScalar(k); it.home = V3(q[0], 0.842, q[1]); it.ry = f.ry + a + off; it.g.position.copy(it.home); it.g.rotation.y = it.ry; all.add(it.g); items[o.kind] = it; it.k = k;
    const [cu, cn] = { belt: [-0.17, 0.0], mini: [-0.27, 0.0], kelley: [-0.4, 0.1] }[o.kind], c = f.at(u + cu, n + cn), t = textPlane(cash(o.price), 0.062, { color: '#3a2417', bg: '#fdf8ec', border: '#c9a878', font: SER, weight: 700, pad: 26 }); t.position.set(c[0], 0.876, c[1]); t.rotation.set(-0.2, f.ry + a, 0, 'YXZ'); all.add(t);
  }
  return { items, all, eye: () => { const q = f.at(...EYE); return V3(q[0], 1.6, q[1]); }, look: () => { const q = f.at(u0 - 0.1, -2.95); return V3(q[0], 1.0, q[1]); }, at: f.at, inside: (p) => { const dx = p.x - f.at(0, 0)[0], dz = p.z - f.at(0, 0)[1], u = dx * f.U[0] + dz * f.U[1], n = dx * f.N[0] + dz * f.N[1]; return u > 0.2 && u < f.L - 0.2 && n < -0.35 && n > -5.2 && p.y < 1; } };
}

// Step up to the table, pick something up, turn it over, take it or put it back. As many times as you like
export async function homerVisit(g, ui) {
  const S = g.street.stores.homer, { player: pl, camera: cam } = g, man = S.man, tall = cam.aspect < 1, low = innerHeight < 480, E = S.eye(), L = S.look(), c0 = cam.position.clone(), q0 = cam.quaternion.clone(), aim = () => { cam.position.copy(E); cam.fov = tall ? 72 : low ? 50 : 54; cam.lookAt(L); }, say = (text, t = 4) => (low ? speak('Homer', text) : bubble(man.group, text, { who: 'Homer', y: 2.05, t }));
  const tidy = () => { ui.shop(null); pl.group.visible = true; for (const k in S.items) { const it = S.items[k]; it.g.visible = true; it.g.position.copy(it.home); it.g.rotation.set(0, it.ry, 0); it.g.scale.setScalar(it.k); } }; g.temp.push(tidy); clearBubbles(); pl.pose(null); let got = 0;
  aim(); const q1 = cam.quaternion.clone(), f1 = cam.fov, glide = (from, qf, ff) => (k) => { const s = smooth(k); cam.position.lerpVectors(from, E, s); cam.quaternion.slerpQuaternions(qf, q1, s); cam.fov = lerp(ff, f1, s); if (k > 0.3) pl.group.visible = false; }; cam.position.copy(c0); cam.quaternion.copy(q0); await g.shot(0.9, glide(c0, q0, g.fov)); say(HOMER.hello, 4.4); man.pose('give'); g.after(1.6, () => { if (man.poseName === 'give') man.pose(null); });
  const fw = V3(0, 0, -1).applyQuaternion(q1), up = V3(0, 1, 0).applyQuaternion(q1), yaw = Math.atan2(-fw.x, -fw.z);
  for (;;) {
    const c = await g.hold(ui.choose([...HOMER.items.map((o) => ({ label: `${o.short} $${o.price.toLocaleString('en-US')}` })), { label: got ? 'Head out' : 'Just looking' }]), aim), o = HOMER.items[c]; clearBubbles(); ui.shop(null); if (!o) break;
    // Up off the table and round once, slowly: the front, the side, the back
    const it = S.items[o.kind], d = it.wide * it.k * (tall ? 2.9 : 2.3) * (o.kind === 'belt' ? 1.25 : 1) + 0.12, mid = it.H * it.k / 2, hold = E.clone().addScaledVector(fw, d).addScaledVector(up, (tall ? 0.17 : low ? 0.02 : 0.03) * d - mid); let spin = 0; sfx.pop();
    const turn = (dt) => { spin += dt; const q = Math.max(0, spin - 1.4) * 0.6; aim(); it.g.position.copy(hold); it.g.position.y += Math.sin(spin * 1.6) * 0.005; it.g.rotation.set(o.kind === 'belt' ? 0.28 : 0.1, yaw + q - Math.sin(q) * 0.5, 0, 'YXZ'); };
    await g.shot(0.7, (k) => { const s = smooth(k); aim(); it.g.position.lerpVectors(it.home, hold, s); it.g.position.y += Math.sin(s * Math.PI) * 0.16; it.g.rotation.set((o.kind === 'belt' ? 0.28 : 0.1) * s, it.ry + Math.atan2(Math.sin(yaw - it.ry), Math.cos(yaw - it.ry)) * s, 0, 'YXZ'); });
    ui.shop(o, HOMER); say(o.line, 5); const take = await g.hold(ui.choose([{ label: 'I’ll take it' }, { label: 'Put it back' }]), turn), p0 = it.g.position.clone(), r0 = it.g.rotation.y; clearBubbles(); ui.shop(null);
    if (take === 0 && g.money.buy(o.price)) {
      sfx.coin(); const down = hold.clone().addScaledVector(up, -d * 0.95).addScaledVector(fw, -d * 0.25); await g.shot(0.5, (k) => { aim(); it.g.position.lerpVectors(p0, down, k * k); }); it.g.visible = false; own(g, o.kind); got++; sfx.snap();
      // A look at you with it on
      const at = S.at(1.76, -1.75), eye = S.at(1.62, -4.55), w = V3(eye[0], 1.42, eye[1]), l = V3(at[0], tall ? 0.95 : 0.98, at[1]), face = Math.atan2(w.x - at[0], w.z - at[1]), was = pl.pos.clone(), wy = pl.group.rotation.y, left = o.kind !== 'belt' && g.leather.L === o.kind; pl.group.visible = true; pl.pos.set(at[0], 0, at[1]); say(HOMER.sold, 3.6);
      await g.shot(2.7, (k, t, dt) => { cam.position.copy(w); cam.fov = tall ? 62 : 50; cam.lookAt(l); pl.group.rotation.y = face + (o.kind === 'belt' ? 0.35 * Math.sin(t * 1.5) : (left ? -1 : 1) * (0.75 + 0.25 * Math.sin(t * 1.5))); pl.update(dt, 0); });
      pl.pos.copy(was); pl.group.rotation.y = wy; pl.group.visible = false; it.g.visible = true; it.g.position.copy(it.home); it.g.rotation.set(0, it.ry, 0); aim(); ui.shop(o, HOMER);
    } else { sfx.pop(); await g.shot(0.55, (k) => { const s = smooth(k); aim(); it.g.position.lerpVectors(p0, it.home, s); it.g.position.y += Math.sin(s * Math.PI) * 0.16; it.g.rotation.set((o.kind === 'belt' ? 0.28 : 0.1) * (1 - s), r0 + Math.atan2(Math.sin(it.ry - r0), Math.cos(it.ry - r0)) * s, 0, 'YXZ'); }); sfx.setdown(); }
  }
  tidy(); g.temp.splice(g.temp.indexOf(tidy), 1); if (!got) say(HOMER.bye, 3);
}
