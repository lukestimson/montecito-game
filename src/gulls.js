// Seagulls crossing over the street now and then, on their way to somebody's lunch
import * as THREE from 'three';
import { box, cone, ico, xf, loft, mesh, paint, merge, rr, clamp, lerp, OCT, MAT } from './geo.js';
import { fx, place } from './audio.js';

const WHITE = '#f6f5f0', GREY = '#a9b1b8', TIP = '#26282c';
const wing = (P, c) => { const p = [], up = 0.012; for (const y of [up, -up]) { const q = P.map(([x, z, h = 0]) => [x, h + y, z]); for (let i = 1; i < q.length - 1; i++) p.push(...(y > 0 ? [q[0], q[i], q[i + 1]] : [q[0], q[i + 1], q[i]]).flat()); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.computeVertexNormals(); return paint(g, c, 0.03); };
const flat = (g, s) => (s < 0 ? (() => { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 9) { for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } } for (let i = 0; i < a.length; i += 3) a[i] = -a[i]; g.computeVertexNormals(); return g; })() : g);
function makeGull() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(mesh([xf(loft([{ y: -0.34, x: 0.03, z: 0.02 }, { y: -0.18, x: 0.085, z: 0.07 }, { y: 0.04, x: 0.115, z: 0.105 }, { y: 0.2, x: 0.085, z: 0.085 }, { y: 0.3, x: 0.055, z: 0.06 }], WHITE, OCT, 0.03), 0, 0, 0, 0, Math.PI / 2), xf(ico(0.078, 1, WHITE, 0.02), 0, 0.045, 0.34), xf(cone(0.026, 0.13, 5, '#e8b23c', 0.03), 0, 0.03, 0.46, 0, Math.PI / 2), xf(box(0.012, 0.014, 0.025, '#c8452e', 0), 0, 0.012, 0.475), ...[1, -1].flatMap((s) => [xf(ico(0.013, 0, '#1b1c1f', 0), s * 0.062, 0.066, 0.385), xf(box(0.022, 0.018, 0.16, '#e0a08a', 0.03), s * 0.035, -0.085, -0.2)]), wing([[-0.045, -0.26], [0.045, -0.26], [0.13, -0.52], [0, -0.55], [-0.13, -0.52]].reverse(), WHITE), xf(ico(0.1, 1, GREY, 0.02), 0, 0.055, 0.01, 0, 0, 0, [1.02, 0.62, 2])]));
  const W = [1, -1].map((s) => { const a = new THREE.Group(), b = new THREE.Group(); a.add(mesh([flat(wing([[0, 0.17], [0, -0.15], [0.44, -0.12], [0.46, 0.2]].reverse(), GREY), s), flat(wing([[0, -0.15], [0, -0.2], [0.44, -0.17], [0.44, -0.12]].reverse(), WHITE), s)])); b.add(mesh([flat(wing([[0, 0.2], [0, -0.12], [0.36, -0.2], [0.42, 0.06]].reverse(), GREY), s), flat(wing([[0, -0.12], [0, -0.17], [0.36, -0.25], [0.36, -0.2]].reverse(), WHITE), s), flat(wing([[0.42, 0.06], [0.36, -0.25], [0.74, -0.3]].reverse(), TIP), s)])); b.position.x = s * 0.45; a.position.set(s * 0.07, 0.07, 0); a.add(b); body.add(a); return { a, b, s }; });
  g.scale.setScalar(1.25); g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return { group: g, pose(f, glide, bank, pitch) { for (const w of W) { w.a.rotation.z = w.s * lerp(Math.sin(f) * 0.62 + 0.12, 0.2, glide); w.b.rotation.z = w.s * lerp(Math.sin(f - 0.9) * 0.55 - 0.1, -0.26, glide); } body.rotation.set(pitch, 0, bank); body.position.y = lerp(-Math.sin(f) * 0.05, 0, glide); } };
}
export function createGulls(g) {
  const flock = Array.from({ length: 3 }, () => { const q = makeGull(); q.group.visible = false; g.scene.add(q.group); return q; }), V = new THREE.Vector3(); let wait = rr(5, 10), on = null, t = 0;
  function launch() {
    // Across the view, from one side of the street to the other, low and far enough ahead to notice
    const p = g.player.pos, y = g.camYaw + rr(-0.35, 0.35), side = Math.random() < 0.5 ? 1 : -1, ahead = rr(19, 32), fx0 = Math.sin(y), fz = Math.cos(y), rx = fz * side, rz = -fx0 * side, cx = p.x + fx0 * ahead, cz = p.z + fz * ahead, drift = rr(-0.3, 0.75), h = rr(6.8, 9.2), n = Math.random() < 0.5 ? 1 : Math.random() < 0.6 ? 2 : 3;
    on = { cx, cz, rx: rx + fx0 * drift, rz: rz + fz * drift, h, L: 46, u: -46, v: rr(7.5, 9.5), curve: rr(-0.006, 0.006), n, sink: rr(1.2, 2.6), cry: rr(0.25, 0.6), q: flock.slice(0, n).map((b, i) => ({ b, back: i * rr(1.7, 2.8), off: i ? (i === 1 ? 1 : -1) * rr(1.1, 2) : 0, up: i * rr(0.2, 0.7), f: rr(0, 6), glide: 0, next: rr(0.4, 1.6), soar: false })) }; const l = Math.hypot(on.rx, on.rz); on.rx /= l; on.rz /= l;
  }
  const at = (u, off, up, out) => { const o = on, k = u / o.L; return out.set(o.cx + o.rx * u - o.rz * (off + o.curve * u * u), o.h + up + k * k * o.sink * 2.4, o.cz + o.rz * u + o.rx * (off + o.curve * u * u)); }, B = new THREE.Vector3();
  return { launch, flock, get on() { return on; }, update(dt) {
    const out = !g.world && g.player.pos.y > -1; if (!on) { if (out && g.control && (wait -= dt) < 0) launch(); return; } if (!out) { for (const q of on.q) q.b.group.visible = false; on = null; wait = rr(6, 14); return; }
    t += dt; on.u += on.v * dt; for (const q of on.q) {
      const u = on.u - q.back; q.next -= dt; if (q.next < 0) { q.soar = !q.soar; q.next = q.soar ? rr(1.2, 2.8) : rr(0.7, 1.6); } q.glide = lerp(q.glide, q.soar ? 1 : 0, Math.min(1, dt * 4)); q.f += dt * lerp(13, 5, q.glide); const wob = Math.sin(t * 0.8 + q.f * 0.02 + q.back) * 0.35;
      at(u, q.off, q.up + wob, V); at(u + 0.6, q.off, q.up + wob, B); q.b.group.position.copy(V); q.b.group.rotation.y = Math.atan2(B.x - V.x, B.z - V.z); q.b.pose(q.f, q.glide, clamp(on.curve * -46 + Math.sin(t * 0.9 + q.back) * 0.12, -0.5, 0.5), -Math.atan2(B.y - V.y, 0.6) * 0.8); q.b.group.visible = u > -on.L && u < on.L;
    }
    if (on.cry && on.u > -on.L * on.cry) { on.cry = 0; const k = place(on.q[0].b.group.position, 9, 60); fx('gull', { v: 0.1 * k.v + 0.02, pan: k.pan, rate: rr(0.92, 1.08) }); }
    if (on.u > on.L + 9) { for (const q of on.q) q.b.group.visible = false; on = null; wait = rr(16, 34); }
  } };
}
