// 1221 Coast Village Road, inside: four walls, one slot of daylight, and James in the middle of it, holding the purse. That's the store.
import * as THREE from 'three';
import { box, xf, mesh, textPlane, lerp, clamp, smooth, angDiff, blob, MAT, MAT_GLOW } from './geo.js';
import { makePerson } from './people.js';
import { makePurse } from './purse.js';
import { own } from './homer.js';
import { JAMES } from './config.js';
import { bubble, clearBubbles } from './ui.js';
import { sfx } from './audio.js';
import { speak } from './voices.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), X = 4.7, Z0 = -6.4, Z1 = 5.2, H = 4.6, JZ = -0.9, WALL = ['#e9e3d8', '#e6dfd4', '#ebe5db', '#e4ddd1'], BLK = '#1d1c1b', SANS = 'Helvetica, Arial, sans-serif', HELD = V3(0.02, 0.8, 0.3);
const has = (g) => !!g.closet?.bags.includes('james') || g.leather?.L === 'james' || g.leather?.R === 'james';

export function makeJamesStore(g) {
  const scene = new THREE.Scene(), L = [], S = [], G = [], b = (w, h, d, c, x, y, z, v = 0.012) => L.push(xf(box(w, h, d, c, v), x, y, z)); scene.background = new THREE.Color('#efe6d8');
  // Poured concrete in slabs the size of a car, then plaster walls that stop a hand short of the floor
  const nx = 3, nz = 4, sw = X * 2 / nx, sd = (Z1 - Z0) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) S.push(xf(box(sw - 0.014, 0.06, sd - 0.014, ['#b9b4ab', '#b4afa6', '#bdb8af'][(i * 2 + j) % 3], 0.008), -X + (i + 0.5) * sw, -0.03, Z0 + (j + 0.5) * sd)); b(X * 2 + 0.6, 0.02, Z1 - Z0 + 0.6, '#4a4641', 0, -0.05, (Z0 + Z1) / 2);
  for (const s of [1, -1]) { for (let j = 0; j < 4; j++) b(0.2, H - 0.09, sd, WALL[(j + (s > 0 ? 1 : 0)) % 4], s * (X + 0.1), 0.09 + (H - 0.09) / 2, Z0 + (j + 0.5) * sd, 0.006); b(0.1, 0.1, Z1 - Z0 + 0.24, '#3b3733', s * (X + 0.1), 0.05, (Z0 + Z1) / 2, 0); } for (let i = 0; i < 3; i++) b(sw, H - 0.09, 0.2, WALL[(i + 2) % 4], -X + (i + 0.5) * sw, 0.09 + (H - 0.09) / 2, Z0 - 0.1, 0.006); b(X * 2 + 0.24, 0.1, 0.1, '#3b3733', 0, 0.05, Z0 - 0.1, 0);
  // Ceiling with one long slot cut through it, open to the evening
  const sx = 0.62, z0 = JZ - 2.5, z1 = JZ + 2.0, C = '#ded7cb'; for (const s of [1, -1]) b(X - sx + 0.4, 0.5, Z1 - Z0 + 0.8, C, s * (sx + (X + 0.4 - sx) / 2), H + 0.25, (Z0 + Z1) / 2, 0); b(sx * 2, 0.5, z0 - Z0 + 0.4, C, 0, H + 0.25, (Z0 - 0.4 + z0) / 2, 0); b(sx * 2, 0.5, Z1 - z1 + 0.4, C, 0, H + 0.25, (Z1 + 0.4 + z1) / 2, 0); G.push(xf(box(sx * 2, 0.02, z1 - z0, '#fff3df', 0), 0, H + 0.52, (z0 + z1) / 2));
  // Black steel and a lot of glass, one pane of it standing open. A pale hedge outside, and nothing else to look at
  for (const x of [-X + 0.03, -2.6, -0.78, 0.78, 2.6, X - 0.03]) b(0.05, H, 0.09, BLK, x, H / 2, Z1 + 0.05, 0); for (const y of [0.03, 2.72, H - 0.03]) for (const s of y < 1 ? [1, -1] : [0]) b(s ? X - 0.78 : X * 2, 0.05, 0.09, BLK, s * (0.78 + (X - 0.78) / 2), y, Z1 + 0.05, 0); { const d = xf(box(0.05, 2.66, 1.5, BLK, 0), 0.8, 1.36, Z1 + 0.86); L.push(d); const pane = new THREE.Mesh(new THREE.PlaneGeometry(X * 2, H), new THREE.MeshStandardMaterial({ color: '#e6f0f0', transparent: true, opacity: 0.12, roughness: 0.08, metalness: 0.2, depthWrite: false })); pane.position.set(0, H / 2, Z1 + 0.05); pane.rotation.y = Math.PI; scene.add(pane); }
  b(16, 0.05, 7, '#cfc4b4', 0, -0.06, Z1 + 3.6, 0); for (let i = 0; i < 15; i++) L.push(xf(blob(0.62, ['#8a9a76', '#7f906c', '#95a581'][i % 3], 0.2), -6.6 + i * 0.95, 0.42, Z1 + 3.4 + (i % 2) * 0.25, i)); G.push(xf(box(26, 11, 0.1, '#f3d9bd', 0), 0, 4.4, Z1 + 8));
  { const t = textPlane('JAMES PURSE', 0.075, { color: '#8a8175', font: SANS, weight: 400, pad: 4 }); t.position.set(0, 2.15, Z0 + 0.012); scene.add(t); }
  scene.add(mesh(L), mesh(S, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.42, metalness: 0.04 })), mesh(G, MAT_GLOW, false, false));
  // The daylight itself: a soft slab of it, brightest at the top
  { const a = sx * 0.98, q = 1.5, P = [], A = [], quad = (p) => { for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...p[i]); A.push(p[i][1] > 2 ? 1 : 0); } }; const top = [[-a, H, z0], [a, H, z0], [a, H, z1], [-a, H, z1]], low = [[-a * q, 0, z0 - 0.4], [a * q, 0, z0 - 0.4], [a * q, 0, z1 + 0.4], [-a * q, 0, z1 + 0.4]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad([top[i], top[j], low[j], low[i]]); } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ge.setAttribute('a', new THREE.Float32BufferAttribute(A, 1)); const m = new THREE.Mesh(ge, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute float a; varying float v; void main(){ v=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float v; void main(){ gl_FragColor=vec4(1.,.9,.76, .11*v*v); }' })); m.renderOrder = 3; scene.add(m); }
  scene.add(new THREE.HemisphereLight('#fff4e4', '#b3a493', 1.75)); const sun = new THREE.DirectionalLight('#ffe9cc', 2.3); sun.position.set(0.5, H + 6, JZ + 0.9); sun.target.position.set(0, 0, JZ); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 10, bottom: -10, far: 18 }); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.03; const front = new THREE.DirectionalLight('#ffc99a', 0.9); front.position.set(-2.5, 3.4, Z1 + 6); front.target.position.set(0, 1, JZ); scene.add(sun, sun.target, front, front.target);

  const man = makePerson({ skin: '#c58c62', hair: 'short', hairColor: '#aaa69e', browColor: '#8f8a80', beard: '#b9b3a8', topColor: '#45433f', sleeves: 'short', under: '#c58c62', bottom: 'wide', bottomColor: '#efe9dd', shoes: 'boots', shoeColor: '#8a7a66', sole: '#6f6252', eye: '#5b7480', h: 1.1, w: 1.0 });
  man.pos.set(0, 0, JZ); scene.add(man.group); const it = makePurse(MAT), home = V3(0, 0, 0); scene.add(it.g); it.g.visible = !has(g); let arms = 1;
  const k = man.o.h, hang = () => { man.group.updateMatrixWorld(true); home.copy(HELD).multiplyScalar(k); man.group.localToWorld(home); };
  hang(); const room = { scene, place: 'james', man, it, home, sound: 'shop', hold: true, blocked: (x, z, y = 1) => Math.abs(x) > X - 0.1 || z > Z1 - 0.1 || z < Z0 + 0.1 || y > H - 0.12, start: [0, 2.4],
    collide(p, r) { const dx = p.x - man.pos.x, dz = p.z - man.pos.z, d = Math.hypot(dx, dz) || 1e-3, m = 0.5 + r; if (d < m) { p.x = man.pos.x + dx / d * m; p.z = man.pos.z + dz / d * m; } p.x = clamp(p.x, -X + 0.4, X - 0.4); p.z = clamp(p.z, Z0 + 0.4, Z1 - 0.35); if (p.z > Z1 - 0.6 && Math.abs(p.x) > 0.72) p.z = Z1 - 0.6; },
    // He turns to keep you company. The purse turns with him
    update(dt) {
      const p = g.player.pos, near = Math.hypot(p.x - man.pos.x, p.z - man.pos.z) < 7, a = near ? Math.atan2(p.x - man.pos.x, p.z - man.pos.z) : 0; if (g.control) man.group.rotation.y += angDiff(man.group.rotation.y, a) * Math.min(1, dt * 1.6); hang(); if (room.hold && it.g.visible) { it.g.position.copy(home); it.g.position.y += Math.sin((g.now || 0) * 1.1) * 0.004; it.g.rotation.set(0, man.group.rotation.y, 0); }
      arms = it.g.visible && room.hold ? 1 : 0; const w = (x, y, z) => man.group.localToWorld(V3(x, y, z).multiplyScalar(k)); if (arms) man.reach = { R: w(HELD.x, HELD.y + it.H / k - 0.035, HELD.z - 0.02), L: w(HELD.x + 0.13, HELD.y + 0.035, HELD.z - 0.03) }; else man.reach = { R: w(-0.03, 0.9, 0.2), L: w(0.04, 0.88, 0.2) }; man.update(dt, 0);
    } };
  return room;
}

// Walk in, walk round, walk out. Or don't walk out empty-handed
export async function jamesVisit(g, ui, when) {
  const { player: pl, camera: cam } = g, out = g.street.places.jamesOut; g.control = false; g.setObjective(null); g.npcs.clearHazards(); await ui.fade(true); const room = makeJamesStore(g), { man, it } = room; g.enter(room, ...room.start, Math.PI); room.update(0); sfx.door(); await ui.fade(false);
  const say = (t, s = 4) => (innerHeight < 480 && !g.control ? speak('James', t) : bubble(man.group, t, { who: 'James', y: 2.18, t: s })), leave = async () => { g.control = false; await ui.fade(true); clearBubbles(); ui.shop(null); pl.group.visible = true; g.exit(out.x, out.z, out.yaw); await ui.fade(false); };
  let want = false, n = 0, hush = 0; const near = () => Math.hypot(pl.pos.x - man.pos.x, pl.pos.z - man.pos.z) < 2.3; room.offers = () => (!near() ? [] : has(g) ? ((g.now || 0) > hush ? [{ label: 'What else do you have?', icon: 'bag', run: () => { hush = (g.now || 0) + 3.5; say(JAMES.again[n++ % JAMES.again.length], 4.2); } }] : []) : [{ label: 'The purse: $18,000', icon: 'bag', run: () => { want = true; } }]); g.control = true; g.after(0.5, () => { if (g.world === room) say(has(g) ? JAMES.again[n++] : JAMES.hello, 4.4); });
  for (;;) { const go = await when(g, () => (want ? 'buy' : pl.pos.z > Z1 - 0.55 && Math.abs(pl.pos.x) < 0.8 ? 'out' : null)); if (go === 'out') return leave(); want = false; await closeUp(g, ui, room, say); }
}
// He lets go of it, for you. It turns once in the light
async function closeUp(g, ui, room, say) {
  const { player: pl, camera: cam } = g, { man, it } = room, o = JAMES.items[0], tall = cam.aspect < 1, low = innerHeight < 480, ry = man.group.rotation.y, f = V3(Math.sin(ry), 0, Math.cos(ry)), E = man.pos.clone().addScaledVector(f, tall ? 2.75 : low ? 2.1 : 2.2).setY(1.42), T = man.pos.clone().addScaledVector(f, 0.3).setY(tall ? 1.1 : 1.24), aim = () => { cam.position.copy(E); cam.fov = tall ? 60 : low ? 46 : 48; cam.lookAt(T); };
  g.control = false; clearBubbles(); pl.pose(null); ui.bars(true); const tidy = () => { ui.shop(null); ui.bars(false); pl.group.visible = true; room.hold = true; }; g.temp.push(tidy); const c0 = cam.position.clone(), q0 = cam.quaternion.clone(), f0 = cam.fov; aim(); const q1 = cam.quaternion.clone(), f1 = cam.fov, fw = V3(0, 0, -1).applyQuaternion(q1), up = V3(0, 1, 0).applyQuaternion(q1), yaw = Math.atan2(-fw.x, -fw.z); cam.position.copy(c0); cam.quaternion.copy(q0);
  await g.shot(1, (k) => { const s = smooth(k); cam.position.lerpVectors(c0, E, s); cam.quaternion.slerpQuaternions(q0, q1, s); cam.fov = lerp(f0, f1, s); if (k > 0.3) pl.group.visible = false; }); say(JAMES.show, 4.6);
  const d = it.wide * (tall ? 2.7 : 2.35) + 0.14, hold = E.clone().addScaledVector(fw, d).addScaledVector(up, (tall ? 0.12 : low ? 0.02 : 0.05) * d - it.H * 0.44); let spin = 0; room.hold = false; const p0 = it.g.position.clone(), r0 = it.g.rotation.y; sfx.rustle();
  await g.shot(1.1, (k) => { const s = smooth(k); aim(); it.g.position.lerpVectors(p0, hold, s); it.g.position.y += Math.sin(s * Math.PI) * 0.05; it.g.rotation.set(0.06 * s, r0 + angDiff(r0, yaw) * s, 0, 'YXZ'); });
  const show = (dt) => { spin += dt; const q = Math.max(0, spin - 1.2) * 0.5; aim(); it.g.position.copy(hold); it.g.position.y += Math.sin(spin * 1.3) * 0.005; it.g.rotation.set(0.06, yaw + q - Math.sin(q) * 0.5, 0, 'YXZ'); };
  ui.shop(o, JAMES); const take = await g.hold(ui.choose([{ label: 'I’ll take it' }, { label: 'Put it back' }]), show), p1 = it.g.position.clone(), r1 = it.g.rotation.y; clearBubbles(); ui.shop(null);
  if (take === 0 && g.money.buy(o.price)) {
    sfx.coin(); const down = hold.clone().addScaledVector(up, -d * 0.95).addScaledVector(fw, -d * 0.2); await g.shot(0.6, (k) => { aim(); it.g.position.lerpVectors(p1, down, k * k); }); it.g.visible = false; own(g, 'james'); sfx.snap(); g.trip?.write?.();
    // You, in all that room, with it
    const at = man.pos.clone().addScaledVector(f, 1.7), side = V3(f.z, 0, -f.x), w = at.clone().addScaledVector(f, tall ? 3 : 2.5).addScaledVector(side, 0.5).setY(1.36), l = at.clone().addScaledVector(side, tall ? 0 : -0.25).setY(1.0), face = Math.atan2(w.x - at.x, w.z - at.z), left = g.leather.L === 'james'; pl.group.visible = true; pl.pos.copy(at); say(JAMES.sold, 3.8);
    await g.shot(3.6, (k, t, dt) => { cam.position.copy(w).addScaledVector(f, -k * 0.25); cam.fov = tall ? 60 : 48; cam.lookAt(l); pl.group.rotation.y = face + (left ? -1 : 1) * (0.7 + 0.28 * Math.sin(t * 1.3)); pl.update(dt, 0); }); ui.alert('THE STORE IS NOW EMPTY');
  } else {
    if (take === 0) say(JAMES.short, 5); else { sfx.pop(); say(JAMES.bye, 4); } await g.shot(0.9, (k) => { const s = smooth(k); aim(); it.g.position.lerpVectors(p1, room.home, s); it.g.rotation.set(0.06 * (1 - s), r1 + angDiff(r1, man.group.rotation.y) * s, 0, 'YXZ'); }); room.hold = true; sfx.liftcap(); pl.pos.copy(man.pos).addScaledVector(f, 1.6);
  }
  tidy(); g.temp.splice(g.temp.indexOf(tidy), 1); pl.group.rotation.y = pl.group.rotation.y; g.camYaw = Math.atan2(man.pos.x - pl.pos.x, man.pos.z - pl.pos.z); pl.group.rotation.y = g.camYaw; g.snap = true; g.control = true;
}
