// Eating, seen from behind your own hands: the box comes up, the lid opens, and it goes down a bite at a time.
import * as THREE from 'three';
import { box, cyl, cone, ico, blob, loft, paint, xf, mesh, smooth, clamp, lerp, MAT_SHINY, HEX, OCT, RECT } from './geo.js';
import { FOODS } from './larder.js';
import { viewHands, crumbs } from './viewhands.js';
import { sfx } from './audio.js';

const V3 = THREE.Vector3, KRAFT = '#c99f6b', IN = '#e3c79a', TAU = Math.PI * 2;
const bit = (parts, x, y, z, ry = 0) => { const g = new THREE.Group(); g.add(mesh(parts, undefined, false)); g.position.set(x, y, z); g.rotation.y = ry; return g; };
// Kraft clamshell, hinged along the back
function clam() {
  const w = 0.2, d = 0.16, h = 0.045, g = new THREE.Group(), lid = new THREE.Group(), tray = (s) => [xf(box(w - 0.02, 0.004, d - 0.02, IN, 0.02), 0, 0.002, 0), ...[1, -1].flatMap((q) => [xf(box(w, h, 0.004, KRAFT, 0.03), 0, h / 2, q * (d / 2 - 0.006), 0, q * 0.2), xf(box(0.004, h, d, KRAFT, 0.03), q * (w / 2 - 0.006), h / 2, 0, 0, 0, q * -0.2)])].map((q) => (s ? xf(q, 0, 0, d / 2, 0, Math.PI) : q));
  g.add(mesh(tray(), undefined, false)); lid.add(mesh(tray(true).map((q) => xf(q, 0, h, 0)), undefined, false)); lid.position.set(0, h, -d / 2); g.add(lid); return { g, open(k) { lid.rotation.x = -2.05 * k; } };
}
// Fork with its tip at the origin, handle up and to the right
const FORK = new V3(0.34, 0.5, 0.8).normalize();
function makeFork() { const g = new THREE.Group(), l = [xf(box(0.017, 0.028, 0.004, '#d9dee0', 0), 0, 0.045, 0), xf(box(0.0075, 0.13, 0.004, '#c9ced2', 0), 0, 0.12, 0)]; for (let i = 0; i < 4; i++) l.push(xf(box(0.0024, 0.034, 0.003, '#d9dee0', 0), -0.0066 + i * 0.0044, 0.016, 0)); const m = mesh(l, MAT_SHINY, false); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), FORK); g.add(m); return g; }

const nest = (i) => { const l = []; for (let q = 0; q < 5; q++) l.push(xf(paint(new THREE.TorusGeometry(0.025 - q * 0.003, 0.0052, 4, 9), ['#f0cf7a', '#e9c263', '#f4d98c'][q % 3], 0.05), Math.sin(q * 2 + i) * 0.006, 0.006 + q * 0.006, Math.cos(q * 2.4) * 0.006, q, Math.PI / 2 + Math.sin(q + i) * 0.35)); l.push(xf(blob(0.016, '#b8322a', 0.3, 0), 0, 0.037, 0, i, 0, 0, [1.3, 0.55, 1.2])); if (i % 2) l.push(xf(blob(0.013, '#7a4526', 0.2, 0), 0.008, 0.043, 0.004)); return l; };
const half = () => [xf(loft([{ y: 0, x: 0.034, z: 0.036 }, { y: 0.012, x: 0.036, z: 0.038 }], '#e2a552', RECT, 0.04), 0, 0, 0), xf(box(0.076, 0.004, 0.078, '#7fae3f', 0.1), 0, 0.015, 0), xf(blob(0.034, '#c98238', 0.24, 1), 0, 0.024, 0, 0, 0, 0, [1.05, 0.4, 1.05]), xf(box(0.072, 0.005, 0.074, '#f4efe0', 0.02), 0, 0.035, 0), xf(loft([{ y: 0, x: 0.036, z: 0.038 }, { y: 0.013, x: 0.033, z: 0.034 }, { y: 0.022, x: 0.022, z: 0.022 }], '#dd9b46', RECT, 0.04), 0, 0.037, 0)];
const taco = (i) => [xf(paint(new THREE.CylinderGeometry(0.036, 0.036, 0.034, 9, 1, false, 0, Math.PI), i % 2 ? '#e8c06a' : '#efcb7d', 0.05), 0, 0.036, 0, 0, Math.PI / 2, Math.PI / 2), ...[0, 1, 2, 3, 4].map((q) => xf(blob(0.0095, ['#7fae3f', '#c43a25', '#7a4526', '#f4efe0', '#7fae3f'][q], 0.25, 0), -0.022 + q * 0.011, 0.041 + (q % 2) * 0.004, (q % 3 - 1) * 0.006))];
const straw = () => [xf(cone(0.017, 0.034, 6, '#d8322f', 0.07), 0, 0.014, 0, 0, Math.PI), xf(cone(0.012, 0.009, 5, '#5f9a45', 0), 0, 0.034, 0)];
const RED = '#c9302c', FLESH = '#fbefcf';
export const apple = (r = 0.036) => { const s = r / 0.036; return [xf(loft([{ y: -0.032, x: 0.016, z: 0.016 }, { y: -0.018, x: 0.031, z: 0.031 }, { y: 0.008, x: 0.037, z: 0.037 }, { y: 0.026, x: 0.029, z: 0.029 }, { y: 0.032, x: 0.014, z: 0.014 }, { y: 0.026, x: 0.004, z: 0.004 }], RED, OCT, 0.09), 0, 0, 0, 0, 0, 0, s), xf(cyl(0.0022, 0.003, 0.022, 5, '#5a3a22', 0), 0.002 * s, 0.038 * s, 0, 0, 0, -0.2, s), xf(loft([{ y: 0, x: 0.002, z: 0.001 }, { y: 0.011, x: 0.008, z: 0.002 }, { y: 0.024, x: 0.001, z: 0.001 }], '#5f9a45', RECT, 0.05), 0.003 * s, 0.043 * s, 0, 0.4, 0, -1, s)]; };
const APPLES = () => [apple(), [...apple(), xf(ico(0.024, 1, FLESH, 0.03), -0.008, 0.008, 0.021)], [...apple(), xf(ico(0.026, 1, FLESH, 0.03), -0.014, 0.004, 0.02), xf(ico(0.024, 1, FLESH, 0.03), 0.014, 0.01, 0.021), xf(ico(0.004, 0, '#4a2f1c', 0), 0.001, 0.006, 0.043)], [xf(loft([{ y: -0.032, x: 0.016, z: 0.016 }, { y: -0.022, x: 0.019, z: 0.019 }], RED, OCT, 0.08), 0, 0, 0), xf(loft([{ y: -0.022, x: 0.017, z: 0.017 }, { y: 0.002, x: 0.0075, z: 0.0075 }, { y: 0.022, x: 0.017, z: 0.017 }], FLESH, OCT, 0.04), 0, 0, 0), xf(loft([{ y: 0.022, x: 0.02, z: 0.02 }, { y: 0.032, x: 0.013, z: 0.013 }, { y: 0.027, x: 0.004, z: 0.004 }], RED, OCT, 0.08), 0, 0, 0), xf(cyl(0.0022, 0.003, 0.022, 5, '#5a3a22', 0), 0.002, 0.038, 0, 0, 0, -0.2), xf(ico(0.0035, 0, '#4a2f1c', 0), 0, 0, 0.009)]];
// A fried egg, 6 cm across the yolk side. done: 0 raw to 1 golden, green: 0 to 1
export function friedEgg() {
  const g = new THREE.Group(), pts = Array.from({ length: 13 }, (_, i) => { const a = i / 13 * TAU, r = 0.052 + Math.sin(i * 2.7) * 0.007 + Math.sin(i * 5.1) * 0.004; return [Math.cos(a) * r, Math.sin(a) * r]; }), ring = (k, y) => pts.map(([x, z]) => new V3(x * k, y, z * k)), geo = (rows) => { const v = []; for (let q = 0; q < rows.length - 1; q++) for (let i = 0; i < 13; i++) { const j = (i + 1) % 13, a = rows[q][i], b = rows[q][j], c = rows[q + 1][i], d = rows[q + 1][j]; v.push(a, c, b, b, c, d); } const e = new THREE.BufferGeometry().setFromPoints(v); e.computeVertexNormals(); return e; };
  const M = (c, r = 0.6) => new THREE.MeshStandardMaterial({ color: c, roughness: r, flatShading: true, side: THREE.DoubleSide }), white = new THREE.Mesh(geo([ring(0.98, 0.0005), ring(1, 0.003), ring(0.86, 0.0075), ring(0.4, 0.009), ring(0, 0.009)]), M('#fdfbf4')), edge = new THREE.Mesh(geo([ring(1.035, 0.0002), ring(1.04, 0.0022), ring(0.93, 0.0052)]), M('#fdfbf4')), under = new THREE.Mesh(geo([ring(0, -0.0002), ring(1.03, -0.0002)]), M('#fdfbf4')), yolk = new THREE.Mesh(new THREE.IcosahedronGeometry(0.021, 1), M('#f6a81c', 0.3)); yolk.scale.y = 0.62; yolk.position.set(0.006, 0.009, -0.004); for (const m of [white, edge, under, yolk]) { m.castShadow = true; g.add(m); }
  const c = new THREE.Color(), W = new THREE.Color('#fdfbf4'), E = new THREE.Color('#c98a3a'), K = new THREE.Color('#4a2f1c'), Y = new THREE.Color('#f6a81c'), G = new THREE.Color('#7fb04a'), D = new THREE.Color('#4f7a2e');
  return { g, white, yolk, look(brown, green = 0) { edge.material.color.copy(c.copy(W).lerp(E, clamp(brown, 0, 1)).lerp(K, clamp(brown - 1, 0, 1))).lerp(D, green * 0.8); under.material.color.copy(edge.material.color); white.material.color.copy(W).lerp(G, green * 0.85); yolk.material.color.copy(Y).lerp(D, green); }, flat(k) { white.scale.set(k, 1, k); edge.scale.set(k, 1, k); under.scale.set(k, 1, k); } };
}
export function makePlate(r = 0.11) { return mesh([xf(cyl(r, r * 0.62, 0.012, 16, '#fbfaf6', 0.01), 0, 0.006, 0), xf(cyl(r * 0.68, r * 0.68, 0.002, 14, '#eeeade', 0.01), 0, 0.0125, 0), xf(paint(new THREE.TorusGeometry(r * 0.97, 0.0032, 4, 20), '#3f6f8f', 0.02), 0, 0.0125, 0, 0, Math.PI / 2)], MAT_SHINY); }

// What each one is made of: where the pieces sit, what you use, and what falls off
const SET = {
  pasta: () => { const c = clam(); return { ...c, fork: true, bits: [0, 1, 2, 3].map((i) => bit(nest(i), i % 2 ? 0.038 : -0.038, 0.006, i > 1 ? 0.03 : -0.028, i)), colors: ['#f0cf7a', '#b8322a'] }; },
  sandwich: () => { const c = clam(); return { ...c, bits: [0, 1, 2, 3].map((i) => bit(half(), i % 2 ? 0.041 : -0.041, 0.006, i > 1 ? 0.036 : -0.038, i * 1.57)), colors: ['#e2a552', '#c98238', '#7fae3f'] }; },
  tacos: () => { const c = clam(); return { ...c, bits: [0, 1, 2].map((i) => bit(taco(i), (i - 1) * 0.055, 0.0, 0.006, 0.12 * (i - 1))), colors: ['#efcb7d', '#c43a25', '#7fae3f'] }; },
  berries: () => { const g = new THREE.Group(); g.add(mesh([xf(box(0.15, 0.03, 0.11, '#3f7a4a', 0.04), 0, 0.012, 0), xf(box(0.138, 0.002, 0.098, '#2f5f3a', 0.02), 0, 0.028, 0)], undefined, false)); return { g, quick: true, bits: [0, 1, 2, 3, 4, 5].map((i) => bit(straw(), -0.046 + (i % 3) * 0.046, 0.03, i > 2 ? 0.026 : -0.026, i)), colors: ['#d8322f', '#5f9a45'] }; },
  egg: () => { const g = new THREE.Group(), S = '#c98f66'; g.add(mesh([xf(cyl(0.03, 0.04, 0.045, 9, '#7e95b8', 0.03), 0, 0.022, 0), xf(cyl(0.024, 0.024, 0.004, 9, '#5f7698', 0), 0, 0.045, 0)], undefined, false)); return { g, bits: [bit([xf(loft([{ y: 0, x: 0.03, z: 0.03 }, { y: 0.017, x: 0.026, z: 0.026 }, { y: 0.034, x: 0.005, z: 0.005 }], S, OCT, 0.03), 0, 0, 0)], 0, 0.068, 0), bit([xf(loft([{ y: -0.028, x: 0.012, z: 0.012 }, { y: -0.012, x: 0.027, z: 0.027 }, { y: 0, x: 0.03, z: 0.03 }], '#fdfaf2', OCT, 0.02), 0, 0, 0), xf(cyl(0.018, 0.018, 0.003, 9, '#f2a92a', 0), 0, 0.001, 0)], 0, 0.066, 0)], colors: ['#fdfaf2', '#f2a92a'] }; },
  // The whole thing in one hand, a bite at a time
  apple: () => ({ held: APPLES().map((q) => bit(q, 0, 0, 0)), colors: [FLESH, RED] }),
  oat: () => { const m = new THREE.Group(), cap = mesh([cyl(0.0145, 0.0145, 0.014, 7, '#4f86a8', 0)], undefined, false); m.add(mesh(FOODS.oat.make().slice(0, 3).map((q) => xf(q, 0, -0.09, 0)), undefined, false), cap); cap.position.set(0, 0.1, 0.03); cap.rotation.x = 0.8; return { drink: m, cap, colors: ['#f7f3e8'] }; },
};

// kind: a food from larder.js, 'apple', or { bits, group } of your own on a plate. aim(dt) keeps the camera where it is
export async function munch(g, kind, aim = () => {}, plate) {
  const F = plate || SET[kind](), hands = viewHands(g), { root, L, R } = hands, narrow = g.camera.aspect < 0.8, C = new THREE.Group(), crumb = crumbs(root, F.colors), fork = F.fork ? makeFork() : null; root.position.z = narrow ? -0.2 : -0.05; root.add(C); if (fork) root.add(fork);
  const MOUTH = new V3(0.0, -0.085, -0.3), REST = new V3(0.15, -0.17, -0.42), at = REST.clone(), to = new V3(), from = new V3(); let t = 0, nod = 0; const all = (dt) => { t += dt; crumb.tick(dt); aim(dt); nod = Math.max(0, nod - dt * 5); g.camera.rotateX(-Math.sin(nod * Math.PI) * 0.012); };
  const right = (p, k = 'pinch') => { if (fork) { fork.position.copy(p); R.set(to.copy(p).addScaledVector(FORK, 0.15), [-0.75, -0.55, 0.2], [-0.25, -0.5, -0.8], 'pinch'); } else R.set(p, [-0.9, -0.3, 0], [-0.25, -0.35, -0.9], k); };
  if (F.held || F.drink) {
    // One hand: up it comes, bite, bite, bite
    const o = F.drink || new THREE.Group(), HOLD = new V3(0.075, -0.1, -0.4); if (F.held) F.held.forEach((m, i) => { m.visible = !i; o.add(m); }); root.add(o); const low = new V3(0.2, -0.42, -0.4), hold = (p, tip, turn = 0) => { o.position.copy(p); o.rotation.set(tip, turn, 0); from.copy(p); if (F.drink) { from.x += 0.03; R.set(from, [-1, 0.05, 0.1], [-0.35, -0.12, -0.9], 'fist'); } else { from.add(to.set(0.026, -0.016, 0)); R.set(from, [-0.95, 0.25, 0.1], [-0.4, 0.1, -0.9], 'fist'); } };
    await g.shot(0.42, (k, q, dt) => { hold(at.lerpVectors(low, HOLD, smooth(k)), 0); all(dt); }); if (F.cap) { sfx.pop(); await g.shot(0.28, (k, q, dt) => { F.cap.position.set(-k * 0.12, 0.1 + Math.sin(k * 2.6) * 0.09, 0.03 + k * 0.05); F.cap.rotation.z = k * 9; hold(HOLD, 0); all(dt); }); F.cap.visible = false; }
    const n = F.drink ? 3 : 3; for (let i = 0; i < n; i++) {
      let hit = false; await g.shot(F.drink ? 0.75 : 0.72, (k, q, dt) => { const s = smooth(k / 0.34) * (1 - smooth((k - 0.62) / 0.38)); at.lerpVectors(HOLD, F.drink ? to.set(0.01, -0.03, -0.27) : to.set(0.01, -0.06, -0.24), s); hold(at, F.drink ? s * 1.05 : s * 0.15, F.held ? s * -0.2 + i * 0.12 : 0); if (!hit && k > 0.4) { hit = true; nod = 1; if (F.drink) sfx.sip(); else { sfx.bite(); F.held.forEach((m, j) => { m.visible = j === i + 1; }); crumb.burst(from.set(0.01, -0.05, -0.23), 0.8); } } all(dt); });
    }
    await g.shot(0.34, (k, q, dt) => { hold(at.lerpVectors(HOLD, low, k * k), 0); all(dt); });
  } else {
    // Two hands: the box in one, the food in the other
    const B = new V3(-0.045, -0.155, -0.44), low = new V3(-0.045, -0.5, -0.42), bits = F.bits, edge = F.edge || (F.open ? 0.1 : 0.075); C.add(F.g); for (const b of bits) F.g.add(b); C.rotation.x = 0.62; F.open?.(0);
    const tray = (p) => { C.position.copy(p); L.set(from.copy(p).add(to.set(-edge, -0.002, 0.02)), [0.8, 0.6, 0], [0.3, 0.12, -0.95], 'pinch'); }; tray(low);
    await g.shot(0.42, (k, q, dt) => { tray(at.lerpVectors(low, B, smooth(k))); right(from.set(0.22, lerp(-0.45, -0.17, smooth(k)), -0.42)); all(dt); });
    // Lid up
    if (F.open) { sfx.paper(); await g.shot(0.5, (k, q, dt) => { const s = smooth(k); F.open(s); if (fork) right(REST); else { const a = 2.05 * s, w = C.localToWorld(from.set(0.05, 0.045 + Math.sin(a) * 0.16, -0.08 + Math.cos(a) * 0.16)); root.worldToLocal(w); right(k < 0.75 ? w : from.lerp(REST, (k - 0.75) * 4)); } all(dt); }); }
    at.copy(REST); const T = F.quick ? 0.46 : 0.7, tmp = new V3();
    for (const [i, b] of bits.entries()) {
      const home = b.position.clone(), start = at.clone(); let has = false, hit = false; await g.shot(T, (k, q, dt) => {
        const mid = root.worldToLocal(C.localToWorld(tmp.copy(home).add(from.set(0, 0.026, 0.012)))); if (k < 0.32) at.lerpVectors(start, mid, smooth(k / 0.32)); else if (k < 0.64) at.lerpVectors(mid, MOUTH, smooth((k - 0.32) / 0.32)); else at.lerpVectors(MOUTH, REST, smooth((k - 0.64) / 0.36));
        if (!has && k >= 0.32) { has = true; root.attach(b); if (fork || F.open) sfx.rustle?.(); } if (has && !hit) { b.position.copy(at).sub(from.set(0, 0.022, 0.006)); if (fork) b.rotation.y += dt * 9; }
        if (!hit && k >= 0.66) { hit = true; b.visible = false; nod = 1; sfx.bite(); crumb.burst(from.copy(MOUTH).setY(-0.075), F.quick ? 0.6 : 1); } right(at); all(dt);
      });
    }
    await g.shot(0.34, (k, q, dt) => { tray(from.lerpVectors(B, low, k * k)); right(from.set(REST.x, lerp(REST.y, -0.5, k * k), REST.z)); all(dt); });
  }
  crumb.done(); hands.done();
}
// Straight off a plate in front of you: hand down, pick it up, to your mouth, and it goes a piece at a time. each: [what to lift, [what vanishes at each bite, or [] to just get smaller]]
export async function fromPlate(g, each, colors, aim = () => {}) {
  aim(0); g.camera.updateMatrixWorld(true); const hands = viewHands(g), { root, R } = hands, crumb = crumbs(root, colors), low = new V3(0.24, -0.46, -0.36), at = low.clone(), MOUTH = new V3(0.0, -0.1, -0.33), B = new THREE.Box3(), home = new V3(), from = new V3(), W = new V3(); let nod = 0, t = 0;
  const all = (dt) => { t += dt; crumb.tick(dt); aim(dt); nod = Math.max(0, nod - dt * 5); g.camera.rotateX(-Math.sin(nod * Math.PI) * 0.014); }, hand = (p, r = 0) => R.set(W.copy(p).add(from.set(r, 0, 0)), [-0.85, -0.35, -0.1], [-0.3, -0.35, -0.9], 'pinch');
  for (const [o, parts] of each) {
    const C = new THREE.Group(); B.setFromObject(o).getCenter(home); const wide = (B.max.x - B.min.x) / 2; o.parent.add(C); o.parent.worldToLocal(C.position.copy(home)); C.attach(o); root.attach(C); const p0 = C.position.clone(), s0 = C.scale.x, q0 = C.quaternion.clone(), small = s0 * Math.min(1, 0.062 / wide), s1 = at.clone(), up = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, -0.25, 0)).multiply(q0); let has = false;
    await g.shot(0.36, (k, q, dt) => { hand(at.lerpVectors(s1, home.copy(p0).add(from.set(wide * 0.8, 0.01, 0)), smooth(k))); all(dt); }); sfx.rustle(); has = true; const pick = at.clone();
    const HOLD = new V3(0.04, -0.13, -0.42), lift = (k) => { C.position.lerpVectors(p0, HOLD, k); C.scale.setScalar(lerp(s0, small, k)); C.quaternion.slerpQuaternions(q0, up, k); hand(at.lerpVectors(pick, home.copy(HOLD).add(from.set(0.052, -0.012, 0.01)), k)); };
    await g.shot(0.4, (k, q, dt) => { lift(smooth(k)); all(dt); });
    for (const b of parts) { let hit = false; await g.shot(0.5, (k, q, dt) => { const s = smooth(k / 0.4) * (1 - smooth((k - 0.55) / 0.45)); C.position.lerpVectors(HOLD, MOUTH, s); hand(at.copy(C.position).add(from.set(0.052, -0.012, 0.01))); if (!hit && k > 0.42) { hit = true; nod = 1; sfx.bite(); const L = [b].flat(); if (!L.length) C.scale.multiplyScalar(0.74); for (const m of L) m.visible = false; crumb.burst(from.copy(MOUTH).setY(-0.09)); } all(dt); }); }
    C.removeFromParent();
  }
  const s1 = at.clone(); await g.shot(0.3, (k, q, dt) => { hand(at.lerpVectors(s1, low, k * k)); all(dt); }); crumb.done(); hands.done();
}
