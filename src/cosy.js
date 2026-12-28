// The comforts of home: a couch, a light switch, a bowl of apples, a bed you really get into, and an egg if you're hungry.
import * as THREE from 'three';
import { box, cyl, loft, xf, mesh, textPlane, smooth, clamp, lerp, MAT_SHINY, OCT, RECT } from './geo.js';
import { apple, munch } from './eat.js';
import { eggs } from './fry.js';
import { sit } from './seat.js';
import { sfx } from './audio.js';

const V3 = THREE.Vector3, FULL = 6;
const pillow = (w, c) => mesh([loft([{ y: -0.07, x: w * 0.44, z: 0.126 }, { y: -0.028, x: w * 0.5, z: 0.15 }, { y: 0.028, x: w * 0.5, z: 0.15 }, { y: 0.07, x: w * 0.42, z: 0.12 }], c, RECT, 0.03)]);
// A quilt with somebody under it. x: which side of the bed they're on. Local to the bed, head end at -z
function quilt(w, x0, c, band) {
  const W = w / 2 + 0.09, nx = 17, nz = 11, z0 = -0.36, z1 = 1.07, top = (x, z) => { const u = Math.abs(x - x0) / 0.38, up = u < 1 ? Math.cos(u * Math.PI / 2) ** 0.6 : 0, toes = Math.exp(-(((z - 0.8) / 0.12) ** 2)) * Math.exp(-(((Math.abs(x - x0) - 0.09) / 0.07) ** 2)) * 0.07, out = Math.abs(x) > w / 2 - 0.02; return out ? 0.47 : 0.655 + up * (0.235 - clamp((z - 0.45) / 0.6, 0, 1) * 0.07) + toes + Math.sin(x * 9 + z * 7) * 0.008; };
  const g = new THREE.BufferGeometry(), v = [], col = [], a = new THREE.Color(c), b = new THREE.Color(band), X = (i) => { const u = i / nx * 2 - 1; return Math.sign(u) * Math.abs(u) ** 0.9 * W; }, Z = (j) => lerp(z0, z1, j / nz), P = (i, j) => [X(i), top(X(i), Z(j)), Z(j)];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = [P(i, j), P(i, j + 1), P(i + 1, j), P(i + 1, j), P(i, j + 1), P(i + 1, j + 1)], k = Z(j) > 0.55 && Z(j) < 0.86 ? b : a, s = 0.97 + ((i * 7 + j * 5) % 5) * 0.012; for (const p of q) { v.push(...p); col.push(k.r * s, k.g * s, k.b * s); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const o = new THREE.Group(), fold = []; o.add(mesh([g]));
  // The sheet folded back over the top edge, which is what you hold on to
  const N = 12; for (let i = 0; i < N; i++) { const xa = -w / 2 + w * i / N, xb = xa + w / N, m = (xa + xb) / 2, ya = top(xa, -0.36), yb = top(xb, -0.36), l = Math.hypot(xb - xa, yb - ya); fold.push(xf(box(l + 0.012, 0.045, 0.22, '#ffffff', 0.02), m, (ya + yb) / 2 + 0.012, -0.28, 0, 0, Math.atan2(yb - ya, xb - xa))); } o.add(mesh(fold)); o.top = top; return o;
}

export function cosy(g, ui, room, life) {
  const pl = g.player, p = pl.pos, cam = g.camera, M = g.money, save = () => g.trip.write?.(), S = room.scene; let busy = false, on = true, lit = 1, last = -1, night = 0;
  const near = (x, z, r) => { const d = Math.hypot(p.x - x, p.z - z); return d < r && { d }; };

  // ---------- Light switch, beside the door ----------
  const Z1 = room.start[1] + 1, plate = mesh([box(0.085, 0.135, 0.012, '#fdfaf2', 0.01), xf(box(0.034, 0.066, 0.006, '#e4ded0', 0), 0, 0, 0.008)]), knob = mesh([box(0.024, 0.032, 0.02, '#fffdf8', 0)]), sw = new THREE.Group(); sw.add(plate, knob); sw.position.set(room.lamp.x, 1.2, Z1 - 0.008); sw.rotation.y = Math.PI; S.add(sw); const tip = () => { knob.position.set(0, on ? 0.009 : -0.009, 0.014); knob.rotation.x = on ? -0.45 : 0.45; }; tip();
  const flick = () => { on = !on; tip(); sfx.click(); };

  // ---------- Apples ----------
  const bowl = new THREE.Group(), fruit = [[-0.046, 0.055, 0.036], [0.052, 0.054, 0.028], [0.004, 0.054, -0.055], [0.05, 0.062, -0.03], [-0.05, 0.062, -0.022], [0.0, 0.107, 0.006]].map(([x, y, z], i) => { const m = mesh(apple(0.043)); m.position.set(x, y, z); m.rotation.set(0.2 * (i % 3 - 1), i * 1.3, 0.16 * (i % 2 ? 1 : -1)); bowl.add(m); return m; }); bowl.add(mesh([loft([{ y: 0, x: 0.055, z: 0.055 }, { y: 0.03, x: 0.115, z: 0.115 }, { y: 0.07, x: 0.142, z: 0.142 }, { y: 0.066, x: 0.13, z: 0.13 }, { y: 0.028, x: 0.09, z: 0.09 }, { y: 0.018, x: 0.02, z: 0.02 }], '#3f6f8f', OCT, 0.04)])); bowl.position.set(room.bowl.x, room.bowl.y, room.bowl.z); S.add(bowl);
  const left = () => { g.apples ??= FULL; fruit.forEach((m, i) => { m.visible = i < g.apples; }); return g.apples; }; left();
  const snack = async () => {
    busy = true; g.control = false; g.vel = 0; const a = Math.atan2(bowl.position.x - p.x, bowl.position.z - p.z), eye = new V3(p.x - Math.sin(a) * 0.05, 1.5, p.z - Math.cos(a) * 0.05), look = new V3(bowl.position.x, room.bowl.y + 0.12, bowl.position.z); look.lerp(new V3(eye.x + Math.sin(a) * 1.6, 1.25, eye.z + Math.cos(a) * 1.6), 0.55); g.cut(0.3); const aim = () => { cam.position.copy(eye); cam.fov = cam.aspect < 1 ? 64 : 52; cam.lookAt(look); }; aim(); pl.group.visible = false; g.apples--; left();
    await munch(g, 'apple', aim); const hurt = M.hearts < 3; if (hurt) { M.hearts++; sfx.pop(); } ui.say(null, g.apples ? (hurt ? 'One heart back.' : 'An apple a day. Your hearts were already full.') : `${hurt ? 'One heart back. ' : ''}That was the last one. Sleep on it, or bring groceries, and the bowl fills up again.`, 3400); pl.group.visible = true; busy = false; g.cut(0.3); g.settle(); g.control = g.world === room; save();
  };

  // ---------- The couch ----------
  const C = room.couch, cs = Math.sin(C.ry), cc = Math.cos(C.ry), seat = { x: C.x + cs * 0.1, z: C.z + cc * 0.1, top: 0.5, ry: C.ry }, byCouch = () => { const dx = p.x - C.x, dz = p.z - C.z, f = dx * cs + dz * cc, a = Math.max(0, Math.abs(dx * cc - dz * cs) - C.w / 2 + 0.25); return f > 0.3 && f < 1.5 && a < 0.6 && { d: Math.hypot(Math.max(0, f - 0.5), a) }; };
  const lounge = async () => { busy = true; await sit(g, seat, { taps: () => [{ label: on ? 'Lights off' : 'Lights on', icon: 'bulb', run: flick }] }); busy = false; if (g.world === room) g.control = true; };

  // ---------- Bed ----------
  const B = room.bed, [bx, bz, br] = B.at, bed = new THREE.Group(), side = B.w * 0.24, loose = pillow(B.w * 0.3, B.throwC); bed.position.set(bx, 0, bz); bed.rotation.y = br; const LOOSE = () => { loose.position.set(0, 0.7, -0.52); loose.rotation.set(-0.5, 0.1, 0); }; LOOSE(); bed.add(loose); S.add(bed); bed.updateMatrixWorld(true); const cover = quilt(B.w, side, B.c, B.throwC); cover.visible = false; bed.add(cover);
  const zs = [0, 1, 2].map((i) => { const m = textPlane('Z', 0.13 + i * 0.05, { color: '#fff6da', font: 'Barlow Condensed, sans-serif', weight: 700, pad: 6 }); m.material = m.material.clone(); m.material.transparent = true; m.visible = false; S.add(m); return m; });
  const sleep = async () => {
    busy = true; g.control = false; g.vel = 0; ui.hint('', 1); const p0 = p.clone(), W = (x, y, z) => bed.localToWorld(new V3(x, y, z)), tall = cam.aspect < 1, hid = [pl.cap, ...Object.values(g.hands || {})].filter((m) => m?.visible), was = on;
    // On your back, head on the pillow, hands holding the covers up
    const up = new V3(0, 1, 0), head = W(0, 0, -1).sub(W(0, 0, 0)).normalize(), right = head.clone().cross(up), Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, head, up)), k0 = pl.o.h || 1; g.cut(0.45); sfx.rustle(); for (const m of hid) m.visible = false; pl.group.visible = true; pl.pose(null, true); p.copy(W(side, 0.705, -0.7 + 1.55 * k0)); pl.group.quaternion.copy(Q); cover.visible = true; loose.position.set(side - B.w * 0.5, 0.72, -0.6); loose.rotation.set(-0.45, 0.5, 0);
    const eye = W(side - (tall ? 0.18 : 0.5), tall ? 2.25 : 2.0, tall ? 1.35 : 0.95), eye2 = W(side - (tall ? 0.1 : 0.32), tall ? 2.05 : 1.78, tall ? 1.1 : 0.7), look = W(side, 0.74, tall ? -0.36 : -0.42), at = new V3(), hands = { L: new V3(), R: new V3() }; pl.reach = hands; let t = 0;
    const lie = (dt) => { t += dt; const br = Math.sin(t * 1.9) * 0.5 + 0.5, wide = 0.27; cover.scale.y = 1 + br * 0.018; bed.updateMatrixWorld(true); for (const [q, s] of [['L', 1], ['R', -1]]) { const x = side + s * wide; hands[q].copy(pl.group.localToWorld(at.set(s * wide, 0, 0))); at.set(clamp(x, -B.w / 2 + 0.05, B.w / 2 - 0.05), 0, -0.43); const y = cover.top(at.x, -0.36) * cover.scale.y + 0.05; hands[q].copy(W(0, 0, 0)).add(new V3(0, y, 0)).addScaledVector(right, s * wide + 0).addScaledVector(head, 0.43); hands[q].add(W(side, 0, 0).sub(W(0, 0, 0))); }
      pl.blink = 0.05; pl.update(0, 0); pl.bone('eyes').scale.y = 0.1; pl.group.quaternion.copy(Q);
      zs.forEach((m, i) => { const q = ((t - 0.7) / 2.4 + i / 3) % 1; m.visible = t > 0.7 + i * 0.3; m.position.copy(W(side + 0.14 + q * 0.2 + Math.sin(q * 7 + i) * 0.04, 0.98 + q * 0.62, -0.62 + q * 0.05)); m.quaternion.copy(cam.quaternion); m.rotateZ(Math.sin(q * 6) * 0.2 - 0.12); m.material.opacity = Math.sin(q * Math.PI); m.scale.setScalar(0.55 + q * 0.6); }); };
    const shoot = (k) => { cam.position.lerpVectors(eye, eye2, smooth(k)); cam.fov = tall ? 60 : 46; cam.lookAt(look); }; on = false; night = 0.32; tip();
    await g.shot(4.6, (k, q, dt) => { lie(dt); shoot(k); }); const dark = ui.fade(true, 700); await g.shot(0.75, (k, q, dt) => { lie(dt); shoot(1); }); await dark;
    pl.reach = null; pl.group.rotation.set(0, br, 0); p.copy(p0); cover.visible = false; LOOSE(); for (const m of zs) m.visible = false; for (const m of hid) m.visible = true; pl.bone('eyes').scale.y = 1; on = was; night = 0; tip(); M.rest(); g.apples = FULL; left(); ui.marker('Good nap<small>All three hearts back, and fresh apples in the bowl</small>'); await g.shot(1.9, (k, q, dt) => pl.update(dt, 0)); ui.marker(''); g.settle(); busy = false; if (g.world === room) g.control = true; await ui.fade(false, 700); save();
  };

  const egg = eggs(g, ui, room, life, { near, busy: (v) => { busy = v; } });
  return {
    offers() {
      if (busy || !life.offers) return []; const L = [], add = (n, o) => n && L.push({ ...o, ...n }); left();
      add(near(room.lamp.x, Z1 - 0.55, 0.85), { label: on ? 'Lights off' : 'Lights on', icon: 'bulb', run: flick }); if (g.apples > 0) add(near(room.bowl.x, room.bowl.z, room.bowl.r || 1.3), { label: 'Eat an apple', icon: 'apple', run: snack }); add(byCouch(), { label: 'Sit down', icon: 'sofa', run: lounge }); add(near(B.x, B.z, B.r), { label: 'Sleep', icon: 'bed', run: sleep }); return [...L, ...egg.offers()];
    },
    tick(dt) { lit = on ? Math.min(1, lit + dt / 0.3) : Math.max(night, lit - dt / 0.3); if (lit !== last) { last = lit; room.dim(smooth(lit)); } egg.tick(dt); },
    stop() { egg.stop(); g.low = 0; g.seat = null; g.taps = null; },
  };
}
