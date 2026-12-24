// Hudson, age five, and one fallen ice cream.
import * as THREE from 'three';
import { box, cyl, cone, ico, blob, xf, mesh, clamp, rr, MAT, MAT_SHINY } from './geo.js';
import { makePerson } from './people.js';

const scoop = (x, y, z, s = 1) => xf(blob(0.085 * s, '#f59ab0', 0.12, 1), x, y, z), waffle = (x, y, z) => xf(cone(0.058, 0.2, 7, '#d99a4e', 0.14), x, y, z, 0, Math.PI);
export function makeCone() { const g = new THREE.Group(); g.add(mesh([waffle(0, 0, 0), scoop(0, 0.13, 0), xf(ico(0.026, 0, '#d8232c'), 0, 0.225, 0), ...[0, 1, 2, 3, 4].map((i) => xf(box(0.012, 0.012, 0.03, ['#4fa8d8', '#f2c33d', '#6fbf5a'][i % 3], 0), Math.cos(i * 1.3) * 0.066, 0.16, Math.sin(i * 1.3) * 0.066, i))])); return g; }

export function makeKid() {
  const base = { h: 0.66, hair: 'swoop', hairColor: '#e6c77f', skin: '#f4cfae', topColor: '#4fa8d8', sleeves: 'short', bottom: 'shorts', bottomColor: '#e9e1cf', shoeColor: '#e23b3f', w: 1.1 };
  const group = new THREE.Group(), sad = makePerson({ ...base, cry: true }), glad = makePerson({ ...base, smile: true }); glad.group.visible = false; sad.pose('sob', 1); group.add(sad.group, glad.group);
  // The crime scene
  const splat = new THREE.Group(); splat.add(mesh([xf(cyl(0.19, 0.21, 0.018, 9, '#f59ab0', 0.04), 0, 0.012, 0), xf(cyl(0.07, 0.08, 0.016, 7, '#f59ab0'), 0.21, 0.01, 0.1), xf(cyl(0.05, 0.05, 0.016, 6, '#f7b4c4'), -0.2, 0.01, -0.09)], MAT_SHINY)); const cone_ = mesh([xf(cone(0.058, 0.2, 7, '#d99a4e', 0.14), 0, 0.17, 0, 0, 0.22, 0.12), xf(blob(0.095, '#f59ab0', 0.12, 1), 0, 0.045, 0, 0, 0, 0, [1.25, 0.6, 1.25])]); splat.add(cone_);
  const tears = Array.from({ length: 10 }, (_, i) => ({ t: i * 0.11, s: i % 2 ? 1 : -1, v: rr(0.7, 1.25) })), im = new THREE.InstancedMesh(ico(0.024, 0, '#6fc3f2', 0), MAT_SHINY, 10); im.frustumCulled = false; group.add(im); const M = new THREE.Matrix4();
  const K = { group, splat, cone: cone_, who: sad, happy: false,
    cheer() { K.happy = true; K.who = glad; sad.group.visible = im.visible = false; glad.group.visible = true; glad.pose('cheer', 1); },
    update(dt, sp = 0) { K.who.update(dt, sp); if (K.happy) return; const t = performance.now() / 1000; sad.pos.y = Math.abs(Math.sin(t * 5)) * 0.02; sad.bone('head').rotation.x = -0.32 + Math.sin(t * 9) * 0.06; tears.forEach((q, i) => { q.t += dt; if (q.t > 0.75) q.t = 0; M.makeTranslation(q.s * (0.07 + q.t * q.v * 0.42), 1.06 + q.t * 1.5 - q.t * q.t * 3.9, 0.1 + q.t * 0.24); im.setMatrixAt(i, M); }); im.instanceMatrix.needsUpdate = true; } };
  return K;
}
