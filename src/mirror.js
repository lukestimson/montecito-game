// Mirrors that work. The room is drawn a second time from behind the glass, with you in it, even when you're looking out of your own eyes.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { paint, mesh } from './geo.js';

let busy = false; // a mirror seen in a mirror stays plain, or they'd draw each other forever
const arch = (S, w, h) => { const r = w / 2; S.moveTo(-r, 0); S.lineTo(r, 0); S.lineTo(r, h - r); S.absarc(0, h - r, r, 0, Math.PI, false); S.closePath(); return S; };
// x, z: the middle of its back, against the wall. ry: the way it faces. y: how far off the floor
export function makeMirror(g, room, x, z, ry, { w = 0.95, h = 2.02, y = 0.1, frame = '#d9b98a' } = {}) {
  const o = new THREE.Group(), S = arch(new THREE.Shape(), w + 0.1, h + 0.05), px = g.input.touch ? 640 : 1024; S.holes = [arch(new THREE.Path(), w, h)]; const ring = mesh([paint(new THREE.ExtrudeGeometry(S, { depth: 0.045, bevelEnabled: false, curveSegments: 12 }), frame, 0.02)]), base = mesh([paint(new THREE.BoxGeometry(w + 0.1, 0.05, 0.045), frame, 0.02)]); base.position.set(0, -0.025, 0.0225);
  const glass = new Reflector(new THREE.ShapeGeometry(arch(new THREE.Shape(), w, h), 12), { textureWidth: px, textureHeight: px, clipBias: 0.003, multisample: g.input.touch ? 0 : 4, color: '#bcbdbd' }), draw = glass.onBeforeRender; glass.position.z = 0.02;
  glass.onBeforeRender = (r, s, c, ...q) => {
    if (busy || c !== g.camera) return; busy = true; const pl = g.player, was = [], show = (m, v) => { if (m) { was.push([m, m.visible]); m.visible = v; } };
    for (const m of c.children) show(m, false); if (!g.unseen) { show(pl.group, true); show(pl.mesh, true); show(pl.cap, true); } room.look?.back(true, px, px);
    draw.call(glass, r, s, c, ...q); room.look?.back(false); for (const [m, v] of was) m.visible = v; busy = false;
  };
  o.add(ring, base, glass); o.position.set(x, y, z); o.rotation.y = ry; room.scene.add(o); o.shut = () => { glass.getRenderTarget().dispose(); glass.material.dispose(); }; return o;
}
