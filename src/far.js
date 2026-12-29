// Coast Village Road from a long way off: plain boxes with tile roofs, and round trees. Out on the coast they stand in for the real thing, which is far too much to draw from there.
import * as THREE from 'three';
import D from './data/street.json';
import { blob, cyl, paint, xf, mesh, srand, dice, pick, rr } from './geo.js';
import { inTown } from './coast.js';

const IN = 300, BACK = 270; // metres from town where they change places, with a little give so they can't flap
export function createFar(g) {
  const { scene } = g, keep = dice(), l = [], WALL = ['#f4ead6', '#eadcc2', '#e6d3b6', '#f0e0c6'], ROOF = ['#b9583a', '#c4643a', '#a34c33']; srand(77);
  for (const b of D.buildings) {
    const s = new THREE.Shape(b.p.map(([x, z]) => new THREE.Vector2(x, -z))), h = b.area > 900 ? 7 : rr(4.5, 6.5); for (const [y, t, c] of [[0, h, pick(WALL)], [h, 0.5, pick(ROOF)]]) l.push(xf(paint(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }), c, 0.05).rotateX(-Math.PI / 2), 0, y, 0));
  }
  const R = g.street.road; for (let s = 8; s < R.length; s += 13) for (const d of [12.6, -12.6]) { const q = R.at(s + rr(-3, 3), d); const k = rr(1.6, 2.4); l.push(xf(blob(k, pick(['#5f8f4a', '#4f7f42', '#6fa052']), 0.16, 0), q.x, 2.4 + k, q.z), xf(cyl(0.16, 0.22, 3, 4, '#8a6446'), q.x, 1.5, q.z)); }
  srand(keep); const M = mesh(l, undefined, false, false); M.visible = false; M.userData.still = true; scene.add(M);

  // Everything in the scene that belongs to the town and only the town
  const S = new THREE.Sphere(), B = new THREE.Box3(); let list = null, on = false;
  const mine = (o) => { if (o === M || o.isLight || o.isCamera || o === g.player.group || o === g.coast.group || o.userData.wild || !(o.isMesh || o.isGroup)) return false; B.setFromObject(o); if (B.isEmpty()) return false; B.getBoundingSphere(S); return S.radius < 330 && B.min.y > -9 && inTown(S.center.x, S.center.z); };
  const F = { mesh: M, get on() { return on; }, update() {
    const want = g.away > (on ? BACK : IN); if (want === on) return; on = want; M.visible = on;
    if (on) list = scene.children.filter((o) => o.visible && mine(o)); for (const o of list) o.visible = !on; if (!on) list = null;
  } }; return F;
}
