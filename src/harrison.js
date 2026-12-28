// Harrison. All elbows and energy, very proud of his arms, and he does not stand still.
import * as THREE from 'three';
import { box, blob, cone, loft, xf, mesh, angDiff, lerp, clamp, HEX, OCT } from './geo.js';
import { makePerson } from './people.js';
import { bubble } from './ui.js';
import { linger } from './linger.js';

const LINES = ['I love Coast Village!!!', 'I love video games!!', 'Do you like Spiderman?!?!', 'What if Montecito had a superhero?!?!'];
// Now and then, somebody walking by has news
export const HYPE = { m: ['Hey, I think I saw Harrison Siemens. That kid is a stud!', 'Harrison Siemens jumped past me an hour ago. I don’t think he’s landed.'], f: ['Hey, I think I just saw Harrison Siemens. That kid is a stud!', 'Harrison Siemens showed me his muscles. Both of them. What a stud!'] };

const FLAT = [[-0.8, 1], [0.8, 1], [1, 0.4], [0.96, -0.4], [0.5, -1], [-0.5, -1], [-0.96, -0.4], [-1, 0.4]];
// One very large arm, on a burst
function logo() {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 512; x.lineJoin = x.lineCap = 'round';
  x.fillStyle = '#d8342a'; x.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, r = i % 2 ? 196 : 250; x.lineTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); } x.fill();
  x.beginPath(); x.moveTo(112, 158); x.bezierCurveTo(96, 92, 140, 54, 200, 62); x.bezierCurveTo(258, 66, 278, 104, 262, 148); x.bezierCurveTo(250, 176, 246, 196, 250, 246); x.bezierCurveTo(284, 160, 396, 150, 428, 236); x.bezierCurveTo(446, 282, 462, 300, 470, 330); x.lineTo(452, 424); x.bezierCurveTo(372, 456, 268, 452, 188, 424); x.bezierCurveTo(112, 396, 88, 350, 98, 290); x.bezierCurveTo(106, 240, 124, 210, 112, 158); x.closePath(); x.fillStyle = '#ffd23f'; x.fill(); x.strokeStyle = '#1b2230'; x.lineWidth = 24; x.stroke();
  x.lineWidth = 15; for (const d of ['M150 72 L158 128', 'M190 66 L196 124', 'M228 74 L230 126', 'M150 134 L236 136', 'M250 246 C262 286 292 306 330 304', 'M398 214 C410 236 412 254 406 272']) x.stroke(new Path2D(d));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.212, 0.212), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.35, roughness: 0.95 })); return m;
}

export function makeHarrison() {
  const skin = '#f6cfb0', hc = '#efcf76', G = '#a3a8ae', D = '#7d838b', p = makePerson({ skin, hair: 'fade', hairColor: hc, browColor: '#b08a3c', eye: '#3f86b8', smile: true, topColor: G, sleeves: 'none', bottom: 'shorts', bottomColor: '#23395b', shoeColor: '#e23b3f', sole: '#f4f1ea', h: 0.74, w: 0.62, arms: 0.8 });
  const roll = (P, w, c) => P.slice(1).map((b, i) => { const a = P[i], v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = box(w, v.length() * 1.2, w, c, 0.05); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); return xf(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); });
  // Gray tank, a size too big, with the hood down his back
  p.bone('spine').add(mesh([loft([{ y: -0.03, x: 0.112, z: 0.086 }, { y: 0.1, x: 0.108, z: 0.083 }, { y: 0.33, x: 0.128, z: 0.093 }, { y: 0.4, x: 0.112, z: 0.083 }, { y: 0.45, x: 0.066, z: 0.062 }], G, FLAT, 0.02), loft([{ y: -0.034, x: 0.115, z: 0.089 }, { y: -0.01, x: 0.115, z: 0.089 }], D, FLAT, 0.02),
    xf(blob(0.105, G, 0.08, 1, 0.05), 0, 0.415, -0.112, 0, 0.25, 0, [1.12, 0.82, 0.62]), xf(blob(0.08, D, 0.05, 1, 0.03), 0, 0.462, -0.098, 0, 0.35, 0, [1.05, 0.5, 0.62]), ...[1, -1].flatMap((s) => [...roll([[s * 0.088, 0.44, -0.09], [s * 0.092, 0.458, 0.0], [s * 0.066, 0.44, 0.062], [s * 0.016, 0.385, 0.092]], 0.036, G), ...roll([[s * 0.026, 0.392, 0.108], [s * 0.032, 0.335, 0.1025]], 0.008, '#f7f6f2'), xf(box(0.013, 0.018, 0.013, '#f7f6f2', 0), s * 0.032, 0.328, 0.102)])]));
  const L = logo(); L.position.set(0, 0.2, 0.0925); L.rotation.x = 0.0435; p.bone('spine').add(L);
  // Short blond hair, up at the front
  const T = []; for (let i = 0; i < 9; i++) { const u = (i % 5) / 4 - 0.5, r = i > 4 ? 1 : 0; T.push(xf(cone(0.036, 0.085 + (i % 3) * 0.012, 4, i % 2 ? hc : '#f8e09a', 0.08), u * 0.2 + r * 0.025, 0.385 - Math.abs(u) * 0.05 + r * 0.02, 0.1 - r * 0.075, i, 0.55 - r * 0.35, -u * 0.7)); } p.bone('head').add(mesh(T)); p.bone('head').scale.setScalar(1.12);
  // The arms: two sticks, each with some small but serious lumps
  const guns = []; for (const [q, s] of [['L', 1], ['R', -1]]) { const b = mesh([xf(blob(0.043, skin, 0.04, 1, 0.03), 0, 0, 0, 0, 0, 0, [0.85, 1.05, 0.95])]); b.position.set(s * 0.024, -0.13, 0.008); p.bone('arm' + q).add(b, mesh([xf(blob(0.043, skin, 0.04, 1, 0.03), s * 0.008, -0.012, 0, 0, 0, 0, [1, 0.95, 1]), xf(blob(0.021, skin, 0.04, 1, 0.03), s * -0.017, -0.13, -0.006, 0, 0, 0, [0.8, 1.3, 1])])); p.bone('fore' + q).add(mesh([xf(blob(0.029, skin, 0.04, 1, 0.03), s * 0.013, -0.055, 0, 0, 0, 0, [0.9, 1.35, 1])])); guns.push(b); }
  // Up and down, and up and down. Arms: flexed, then thrown in the air, then flexed again
  const HOP = 0.56, A = [1.35, 2.15]; let t = 0, n = 0; p.air = 0; p.after = (dt) => {
    t += dt; if (t > HOP) { t %= HOP; n++; } const u = clamp((t / HOP - 0.2) / 0.8, 0, 1), up = 4 * u * (1 - u), low = u > 0 ? 0 : Math.sin(t / HOP / 0.2 * Math.PI), flex = n % 7 < 4, k = 1 - Math.exp(-dt * 13); p.air = up; A[0] = lerp(A[0], flex ? 1.38 + up * 0.1 : 2.55, k); A[1] = lerp(A[1], flex ? 1.72 + up * 0.2 : 0.15 + low * 0.4, k);
    for (const [q, s] of [['L', 1], ['R', -1]]) { p.bone('arm' + q).rotation.set(-0.12, 0, s * A[0]); p.bone('fore' + q).rotation.set(0, 0, s * A[1]); const w = (n + (s > 0 ? 0 : 1)) % 2 ? 1 : 0.55; p.bone('leg' + q).rotation.set(-0.62 * low - 0.75 * up * w, 0, s * 0.09 * up); p.bone('shin' + q).rotation.set(1.15 * low + 1.25 * up * w, 0, 0); } p.lift(-0.05 * low); p.pos.y = up * 0.3; guns.forEach((g) => g.scale.setScalar(flex ? 1.12 + up * 0.3 : 0.9));
  }; return p;
}

export function createHarrison(npcs) {
  const { scene, st } = npcs, R = st.road, p = makeHarrison(), S = { s: 0, dir: -1, side: 1, a: null, hold: 0 }; scene.add(p.group); let i = 0, wait = 0, a;
  return { walk: S, p, show(on) { p.group.visible = on; a = undefined; S.hold = wait = 0; }, keep: () => [{ x: p.pos.x, y: 1.3, z: p.pos.z, r: 0.36, w: 1.2 }],
    update(dt, g, pl) {
      const near = S.a === null ? 99 : Math.hypot(p.pos.x - pl.x, p.pos.z - pl.z), chat = linger(S, dt, near, !!g.petting, g.control, 4.4, 15); S.a = 0; if (!chat) S.s += S.dir * (p.air > 0 ? 1.9 : 0) * dt; // he only gets anywhere in the air
      const h = npcs.heading(R, S.s, S.side * 11.3, S.dir); a ??= h.a; p.pos.x = h.x; p.pos.z = h.z; a += angDiff(a, chat ? Math.atan2(pl.x - h.x, pl.z - h.z) : h.a) * Math.min(1, dt * 6); p.group.rotation.y = a; p.update(dt, 0);
      if (g.control && pl.y < 1) { const ex = pl.x - h.x, ez = pl.z - h.z, d = Math.hypot(ex, ez) || 1; if (d < 0.62) { pl.x += ex / d * (0.62 - d); pl.z += ez / d * (0.62 - d); } }
      if ((wait -= dt) > 0 || !g.control || near > 7) return; bubble(p.group, LINES[i++ % LINES.length], { who: 'Harrison', y: 1.72, t: 3, wait: near > 5 }); wait = 5.2;
    } };
}
