// The surfboard: a wide little twin fin, and you walking around with it under your arm.
import * as THREE from 'three';
import { loft, box, xf, mesh, lerp, MAT_SHINY } from './geo.js';

// Nose up, deck toward +z, middle at the origin. half: [how far along, half width, half thickness]
const SHAPE = [[-1, 0.095, 0.01], [-0.94, 0.135, 0.017], [-0.78, 0.185, 0.026], [-0.5, 0.226, 0.031], [-0.15, 0.248, 0.033], [0.2, 0.243, 0.033], [0.5, 0.212, 0.03], [0.74, 0.158, 0.024], [0.9, 0.092, 0.017], [0.975, 0.04, 0.011], [1, 0.012, 0.007]], RAIL = [[-0.78, 0.8], [0, 1], [0.78, 0.8], [1, 0.1], [0.84, -0.7], [0, -1], [-0.84, -0.7], [-1, 0.1]];
const rocker = (u) => (u > 0 ? 0.055 * u ** 2.4 : 0.02 * u * u);
export function boardParts({ L = 1.8, c = '#eeb443', band = '#f7efdc', tail, strip = '#6a4426', fins = '#7a4a2a' } = {}) {
  const o = [], ring = (u, w, t, k = 1, dz = 0) => ({ y: u * L / 2, x: w * k, z: t + dz, oz: rocker(u) }), seg = (a, b, col) => { const pts = SHAPE.filter(([u]) => u > a + 1e-6 && u < b - 1e-6), at = (u) => { let i = 0; while (i < SHAPE.length - 2 && u > SHAPE[i + 1][0]) i++; const p = SHAPE[i], q = SHAPE[i + 1], t = (u - p[0]) / (q[0] - p[0]); return [u, lerp(p[1], q[1], t), lerp(p[2], q[2], t)]; }; o.push(loft([at(a), ...pts, at(b)].map((q) => ring(...q)), col, RAIL, 0.025)); };
  if (tail) { seg(-1, -0.62, tail); seg(-0.62, -0.56, band); seg(-0.56, 0.56, c); } else seg(-1, 0.56, c); seg(0.56, 0.62, band); seg(0.62, 1, tail || c);
  o.push(loft(SHAPE.slice(0, -1).map(([u, , t]) => ring(u, 0.0045, t, 1, 0.0016)), strip, [[-1, 1], [1, 1], [1, -1], [-1, -1]], 0.02)); // the wooden stringer, front and back
  for (const s of [1, -1]) o.push(xf(loft([{ y: 0, x: 0.005, z: 0.062 }, { y: 0.05, x: 0.005, z: 0.05, oz: -0.02 }, { y: 0.105, x: 0.003, z: 0.012, oz: -0.062 }], fins, [[-1, 1], [1, 1], [1, -1], [-1, -1]], 0.05), s * 0.12, -L / 2 * 0.78, -0.02, 0, -Math.PI / 2, 0)); return o;
}
// The one in the shop: honey yellow, like the board on Faherty's own wall
export const HERO = { L: 1.8, c: '#eeb443', band: '#fbf4e2', tail: '#d9702f', fins: '#2f4a5c' };
export const makeBoard = (o = HERO, m = MAT_SHINY) => mesh(boardParts(o), m);

const HIDE = new Set(['sit', 'stool', 'sitwave', 'lounge', 'loungewave', 'loungegive', 'drive', 'steer', 'scoot', 'scoothiL', 'scoothiR', 'moto', 'motoL', 'motoR', 'ski', 'drink', 'push', 'shake']);
// Under the arm, on its edge, nose forward and a touch up. It tips upright when a wall is in the way, and waits outside when you go in somewhere
export function carryBoard(g, hits) {
  const pl = g.player; if (pl.board) return; const b = makeBoard(), side = g.hands?.L && !g.hands?.R ? -1 : 1, sp = pl.bone('spine'), at = new THREE.Vector3(), M = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)), Q = new THREE.Quaternion().setFromRotationMatrix(M), q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0); let tip = 0.1; sp.add(b);
  pl.board = { mesh: b, side, show: false, on: true, update(dt) {
    const y = pl.group.rotation.y, k = pl.o.h || 1, out = !!g.outside && !g.world; this.on = b.visible = this.show || (out && !HIDE.has(pl.poseName)); if (!b.visible) return;
    const near = out && hits && [0.75, 1.05].some((d) => hits(pl.pos.x + Math.sin(y) * d * k + Math.cos(y) * side * 0.25, pl.pos.z + Math.cos(y) * d * k - Math.sin(y) * side * 0.25)); tip += ((near ? 1.42 : 0.1 + Math.sin(pl.ph) * 0.025 * pl.amp) - tip) * (1 - Math.exp(-dt * 9));
    b.quaternion.copy(q.setFromAxisAngle(X, -tip)).multiply(Q); b.position.copy(at.set(side * (pl.boardX || 0.225), 0.085 + (tip - 0.1) * 0.02, 0.05 - Math.max(0, tip - 0.1) * 0.02)); } };
}
