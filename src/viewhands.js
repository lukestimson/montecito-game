// Your own two hands, up close: for eating, cooking and folding. They hang off the camera, or off a worktop if you give them one.
import * as THREE from 'three';
import { mesh, MAT } from './geo.js';
import { armGeo, handGeo } from './hand.js';

const V3 = THREE.Vector3, X = new V3(), Y = new V3(), Z = new V3(), M = new THREE.Matrix4(), W = new V3(), UP = new V3(0, 1, 0), S = 1.12;
const GRIP = { pinch: [0.0245, -0.12, 0.014], fist: [0.032, -0.108, 0], flat: [0.02, -0.075, 0] }; // what each hand closes round
// x right, y up, z toward you, in metres. elbow: where the arms come from
export function viewHands(g, parent = g.camera, elbow = [0.42, -0.52, 0.02]) {
  const look = { ...g.look, ...g.outfit }, bare = ['none', 'short'].includes(look.sleeves) || !!look.shuka, root = new THREE.Group(); parent.add(root);
  const make = (s) => {
    const left = s < 0, h = new THREE.Group(), arm = new THREE.Group(), kinds = {}; for (const k of ['pinch', 'fist']) { kinds[k] = mesh(handGeo(look.skin, k, left), MAT, false, true); kinds[k].visible = false; h.add(kinds[k]); } arm.add(mesh(armGeo({ skin: look.skin, sleeve: bare ? null : look.topColor, cuff: look.cuff }, 0.46), MAT, false, true)); h.scale.setScalar(S); arm.scale.setScalar(S); root.add(h, arm); h.visible = arm.visible = false; const E = new V3(s * elbow[0], elbow[1], elbow[2]);
    return { h, arm, at: new V3(), hide() { h.visible = arm.visible = false; }, // pos: the point it holds. palm, fingers: which way each of them points
      set(pos, palm, fingers, kind = 'pinch') {
        for (const k in kinds) kinds[k].visible = k === (kind === 'flat' ? 'pinch' : kind); h.visible = arm.visible = true; Y.set(...fingers).normalize().negate(); X.set(...palm).multiplyScalar(left ? -1 : 1); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); h.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); const q = GRIP[kind]; W.set(left ? -q[0] : q[0], q[1], q[2]).multiplyScalar(S).applyQuaternion(h.quaternion); this.at.copy(pos); h.position.copy(pos).sub(W);
        arm.position.copy(h.position); W.copy(E).sub(h.position); arm.scale.y = Math.max(S, W.length() / 0.46); arm.quaternion.setFromUnitVectors(UP, W.normalize()); } }; // a long reach never shows where the arm ends
  };
  return { root, R: make(1), L: make(-1), done() { root.removeFromParent(); root.traverse((o) => o.geometry?.dispose()); } };
}
// A handful of crumbs, in the same space as whatever they fell off
export function crumbs(parent, colors, n = 12) {
  const list = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.005, 0.006), new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.9 })); m.visible = false; parent.add(m); return { m, v: new V3(), t: 9 }; });
  return { burst(p, k = 1) { for (const c of list) { c.t = 0; c.m.visible = true; c.m.position.copy(p); c.v.set((Math.random() - 0.5) * 0.5, Math.random() * 0.42, (Math.random() - 0.5) * 0.3).multiplyScalar(k); } }, tick(dt) { for (const c of list) if (c.m.visible) { c.t += dt; c.v.y -= 2.4 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += dt * 9; if (c.t > 0.7) c.m.visible = false; } }, done() { for (const c of list) { c.m.removeFromParent(); c.m.geometry.dispose(); c.m.material.dispose(); } } };
}
