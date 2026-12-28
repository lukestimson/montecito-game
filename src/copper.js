// Copper, and Brenda on the other end of his leash. They come by a couple of times a trip. Walk up, press the button, pet the dog.
import * as THREE from 'three';
import { box, cyl, ico, loft, xf, paint, mesh, lerp, clamp, angDiff, rr, MAT, MAT_SHINY, MAT_GLOW, OCT, HEX } from './geo.js';
import { makePerson } from './people.js';
import { bubble, ui } from './ui.js';
import { sfx } from './audio.js';
import { linger } from './linger.js';

// Built from his photo, in the same cut-paper facets as everyone else: cream coat, long wavy apricot ears,
// apricot round big dark eyes, short muzzle, tongue out. The curls are suggested by uneven facets and a few pointed tufts.
const CREAM = new THREE.Color('#f7ecd9'), WHITE = new THREE.Color('#fffaf0'), APRICOT = new THREE.Color('#dca873');
export const COAT = Array.from({ length: 10 }, (_, i) => { const a = (i + 0.5) / 10 * Math.PI * 2; return [Math.sin(a), Math.cos(a)]; });
// Colour each facet by where it sits: tint(x, y, z) says how apricot it is, below 0 goes whiter
export function dye(g, tint, vary = 0.045, P = [CREAM, WHITE, APRICOT]) {
  const p = g.attributes.position, c = g.attributes.color, q = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    const k = tint((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3);
    q.copy(P[0]).lerp(k < 0 ? P[1] : P[2], clamp(Math.abs(k), 0, 1)).multiplyScalar(1 + rr(-vary, vary)); for (let j = 0; j < 3; j++) c.setXYZ(i + j, q.r, q.g, q.b);
  }
  return g;
}
// Nudge shared corners a little so the facets come out uneven, like a trimmed curly coat
export function ruffle(g, j) {
  const p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; if (!seen.has(k)) seen.set(k, [rr(-j, j), rr(-j, j), rr(-j, j)]); const d = seen.get(k); p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]); }
  g.computeVertexNormals(); return g;
}
// Rings along z (front to back shapes): [z, half width, half height, centre height]
export const along = (rings, sec = COAT) => xf(loft(rings.map(([z, x, h, y = 0]) => ({ y: z, x, z: h, oz: -y })), '#fff', sec), 0, 0, 0, 0, Math.PI / 2);
export const down = (rings, sec = OCT) => loft(rings.map(([y, x, z, oz = 0, ox = 0]) => ({ y, x, z, oz, ox })), '#fff', sec);
// A pointed tuft: flat, three facets, tip at the far end
export const tuft = (x, y, z, len, w, ry, rx, rz = 0) => xf(xf(paint(new THREE.ConeGeometry(w, len, 4), '#fff'), 0, -len / 2, 0, 0, Math.PI, 0, [1, 1, 0.45]), x, y, z, ry, rx, rz);

export function makeCopper() {
  const group = new THREE.Group(), root = new THREE.Group(), hips = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(); group.add(root); root.add(hips, head);

  // Trunk and neck in one piece, turning at the hips so he can sit
  const saddle = (x, y, z) => clamp((y - 0.05) * 5, 0, 0.42) * (z < 0.24 ? 1 : 0.4) - (z > 0.24 && y < 0.1 ? 0.7 : 0);
  const trunk = [dye(ruffle(along([[-0.1, 0.045, 0.055, 0.028], [-0.058, 0.094, 0.094, 0.018], [0.03, 0.108, 0.104, 0.004], [0.13, 0.108, 0.106, -0.002], [0.235, 0.118, 0.124, -0.004], [0.315, 0.104, 0.118, 0.012], [0.372, 0.062, 0.078, 0.02]]), 0.0075), saddle),
    dye(ruffle(xf(down([[-0.05, 0.104, 0.108], [0.05, 0.096, 0.098], [0.13, 0.09, 0.09], [0.185, 0.07, 0.072]], COAT), 0, 0.085, 0.262, 0, 0.42), 0.006), saddle)];
  for (const [x, y, z, l] of [[0, 0.055, 0.366, 0.1], [0.048, 0.05, 0.342, 0.085], [-0.048, 0.05, 0.342, 0.085]]) trunk.push(dye(tuft(x, y, z, l, 0.042, 0, 0.3, x * 4), () => -0.8));
  hips.add(mesh(trunk)); hips.position.set(0, 0.36, -0.17);

  // Tail: carried up over his back, feathered along the underside
  const plume = [dye(ruffle(down([[0, 0.022, 0.024], [0.06, 0.027, 0.034, -0.022], [0.12, 0.03, 0.044, -0.026], [0.18, 0.026, 0.042, -0.004], [0.225, 0.008, 0.014, 0.03]]), 0.004), (x, y) => y * 3.2)];
  for (const [y, z, r] of [[0.07, -0.045, -2.2], [0.115, -0.06, -2.45], [0.16, -0.045, -2.75]]) plume.push(dye(tuft(0, y, z + 0.02, 0.085, 0.026, 0, r + Math.PI), () => 0.55));
  tail.add(mesh(plume)); tail.position.set(0, 0.075, -0.075); hips.add(tail);

  // Legs with a real joint: thigh and shoulder up top, shin and paw below
  const leg = (x, back) => {
    const up = new THREE.Group(), low = new THREE.Group(), sock = (_, y) => clamp((-y - 0.03) * 5, 0, 0.55);
    up.add(mesh([dye(ruffle(back ? down([[0.055, 0.05, 0.08, 0.004], [-0.03, 0.056, 0.082, 0.012], [-0.1, 0.041, 0.055, 0.026], [-0.15, 0.032, 0.036, 0.024]]) : down([[0.04, 0.04, 0.055], [-0.05, 0.041, 0.048], [-0.15, 0.031, 0.033]]), 0.004), () => 0.06)]));
    const paw = down([[-0.092, 0.034, 0.034, 0.002], [-0.108, 0.04, 0.05, 0.014], [-0.138, 0.042, 0.054, 0.018]]);
    low.add(mesh([dye(ruffle(down(back ? [[0.012, 0.032, 0.036, 0.024], [-0.045, 0.028, 0.03, -0.016], [-0.1, 0.034, 0.036, -0.008]] : [[0.012, 0.031, 0.033], [-0.05, 0.03, 0.031], [-0.1, 0.035, 0.036]]), 0.003), sock), dye(paw, () => 0.5), ...[-1, 1].map((k) => xf(box(0.004, 0.02, 0.01, '#9a744c', 0), k * 0.014, -0.128, 0.071))]));
    if (back) low.add(mesh([dye(tuft(0, -0.02, -0.02, 0.05, 0.018, 0, 0.5), () => 0.3)]));
    low.position.y = -0.15; up.add(low); up.position.set(x, 0.288, back ? -0.17 : 0.095); root.add(up); return { up, low, x };
  };
  const FL = leg(0.066, false), FR = leg(-0.066, false), BL = leg(0.07, true), BR = leg(-0.07, true);

  // Head: domed skull, clear stop, short square muzzle, then the ears
  const face = (x, y, z) => { const e = Math.hypot(Math.abs(x) - 0.066, y - 0.022, (z - 0.1) * 0.8); return e < 0.052 ? 0.62 : Math.abs(x) > 0.085 && z < 0.06 ? 0.3 : -0.45; };
  const h = [dye(ruffle(along([[-0.115, 0.05, 0.05, 0.02], [-0.08, 0.098, 0.092, 0.024], [0, 0.118, 0.112, 0.03], [0.07, 0.11, 0.1, 0.022], [0.118, 0.074, 0.07, 0.002]], Array.from({ length: 12 }, (_, i) => { const a = (i + 0.5) / 12 * Math.PI * 2; return [Math.sin(a), Math.cos(a)]; })), 0.004), face),
    dye(ruffle(along([[0.09, 0.066, 0.05, -0.034], [0.15, 0.055, 0.041, -0.032], [0.19, 0.046, 0.034, -0.028], [0.202, 0.03, 0.022, -0.024]], OCT), 0.002), () => -0.75),
    dye(xf(box(0.066, 0.02, 0.085, '#fff'), 0, -0.088, 0.125, 0, 0.22), () => -0.3), xf(box(0.074, 0.014, 0.075, '#4a2024', 0), 0, -0.074, 0.14, 0, 0.1)];
  // Cheeks, brows and the scruffy top-knot
  for (const k of [1, -1]) h.push(dye(tuft(k * 0.082, -0.035, 0.06, 0.075, 0.03, k * 0.5, 0.15, k * 0.25), () => -0.4), dye(tuft(k * 0.058, -0.052, 0.105, 0.05, 0.022, k * 0.3, 0.25, k * 0.2), () => -0.7), dye(xf(box(0.052, 0.014, 0.024, '#fff'), k * 0.062, 0.064, 0.106, k * 0.35, -0.35, k * -0.22), () => 0.25));
  for (const [x, z, r, l] of [[0.004, 0.066, 0.95, 0.06], [0.036, 0.05, 0.75, 0.05], [-0.034, 0.052, 0.8, 0.055]]) h.push(dye(tuft(x, 0.118, z, l, 0.03, 0, Math.PI + r, x * 9), () => -0.6));
  head.add(mesh(h));
  const shine = [xf(loft([{ y: -0.016, x: 0.012, z: 0.012 }, { y: 0.002, x: 0.026, z: 0.018 }, { y: 0.014, x: 0.024, z: 0.016 }], '#17120f', HEX, 0.03), 0, -0.004, 0.203)]; for (const k of [1, -1]) shine.push(xf(ico(0.0235, 1, '#1b0f0b', 0.03), k * 0.062, 0.024, 0.106)); head.add(mesh(shine, MAT_SHINY)); head.add(mesh([1, -1].map((k) => xf(ico(0.006, 0, '#ffffff', 0), k * 0.062 + 0.008, 0.035, 0.127)), MAT_GLOW, false, false));
  // Ears: long, flat and wavy, darker towards the tips, on their own hinge so they swing
  const ears = [1, -1].map((k) => { const e = new THREE.Group(), tip = (_, y) => 0.5 - y * 2.4;
    e.add(mesh([dye(ruffle(down([[0.02, 0.014, 0.034], [-0.03, 0.018, 0.05, 0, k * 0.012], [-0.085, 0.015, 0.056, 0.006, k * 0.004], [-0.135, 0.018, 0.052, 0, k * 0.013], [-0.175, 0.013, 0.036, 0.005, k * 0.005], [-0.2, 0.004, 0.01, 0.004, k * 0.008]], HEX), 0.003), tip), ...[-0.026, 0.002, 0.028].map((z, i) => dye(tuft(k * 0.009, -0.15 - (i % 2) * 0.012, z, 0.062, 0.017, Math.PI / 2, 0, z * -4), () => 1))])); e.position.set(k * 0.106, 0.072, -0.004); head.add(e); return e; });
  const tongue = new THREE.Group(); tongue.add(mesh([xf(box(0.04, 0.009, 0.062, '#ee7fa0', 0.03), 0, 0, 0.026), xf(cyl(0.02, 0.02, 0.009, 7, '#ee7fa0', 0.03), 0, 0, 0.057), xf(box(0.004, 0.011, 0.055, '#cf5f84', 0), 0, 0.001, 0.026)])); tongue.position.set(0, -0.073, 0.158); tongue.rotation.x = 0.8; head.add(tongue);
  const col = new THREE.Group(); col.add(mesh([xf(cyl(0.103, 0.108, 0.026, 10, '#7a4526'), 0, 0, 0)]), mesh([xf(cyl(0.02, 0.02, 0.006, 8, '#d9dde0'), 0.006, -0.032, 0.108, 0, Math.PI / 2 - 0.2)], MAT_SHINY)); hips.add(col); col.position.set(0, 0.168, 0.3); col.rotation.x = 0.42;
  group.scale.setScalar(1.22);

  // A two-beat trot: opposite corners move together, joints fold on the way forward, ears and tail follow a little late
  let t = rr(0, 9), sit = 0, ph = 0, roll = 0; const C = { group, head, root, sit: 0, joy: 0, belly: 0, look: 0, update(dt, sp = 0) {
    t += dt; ph += dt * (sp > 0.05 ? 7.5 + sp * 2.6 : 0); sit = lerp(sit, C.sit, Math.min(1, dt * 7)); roll = lerp(roll, C.belly, Math.min(1, dt * 7)); const A = Math.min(1, sp) * (1 - sit) * (1 - roll), j = C.joy;
    const tilt = -0.56 * sit, bob = Math.abs(Math.sin(ph)) * 0.02 * A, c = Math.cos(tilt), n = Math.sin(tilt); hips.rotation.x = tilt + Math.sin(ph * 2) * 0.018 * A; hips.position.y = 0.36 - 0.205 * sit;
    // Front legs hang from the chest wherever the sit has moved it
    const sy = hips.position.y - 0.072 * c - 0.265 * n, sz = -0.17 - 0.072 * n + 0.265 * c;
    const step = (L, a, back) => { const w = Math.sin(a), f = Math.max(0, Math.cos(a)); L.up.rotation.x = -w * 0.5 * A; L.low.rotation.x = (back ? 1 : -1) * f * (back ? 0.75 : -0.8) * A; };
    step(FL, ph, false); step(BR, ph, true); step(FR, ph + Math.PI, false); step(BL, ph + Math.PI, true);
    for (const L of [FL, FR]) { L.up.position.set(L.x, sy, sz); L.up.rotation.x += -0.07 * sit; }
    for (const L of [BL, BR]) { const s = Math.sign(L.x); L.up.position.set(L.x + s * 0.03 * sit, 0.288 - 0.1 * sit, -0.17 + 0.02 * sit); L.up.rotation.x += -1.25 * sit; L.up.rotation.y = s * 0.35 * sit; L.low.rotation.x += 1.12 * sit; }
    if (roll > 0.01) { const k = Math.sin(t * 9) * 0.22, q = Math.sin(t * 14) * 0.4; FL.up.rotation.x += roll * (-0.7 + k); FR.up.rotation.x += roll * (-0.7 - k); FL.low.rotation.x += roll * 1.3; FR.low.rotation.x += roll * 1.3; BL.up.rotation.x += roll * (0.5 + q); BR.up.rotation.x += roll * (0.4 - q * 0.3); BL.low.rotation.x += roll * 0.7; BR.low.rotation.x += roll * 0.7; }
    const hop = bob + Math.abs(Math.sin(t * 11)) * 0.014 * j * (1 - roll); root.position.set(0, hop + roll * 0.44, 0); root.rotation.z = roll * 2.8 + Math.sin(t * 8) * 0.1 * roll;
    tail.rotation.z = Math.sin(t * (9 + j * 12)) * (0.28 + j * 0.42); tail.rotation.x = -0.25 + sit * 0.35;
    // Head rides on top of the neck
    const ny = 0.272, nz = 0.35; head.position.set(0, hips.position.y + ny * c - nz * n + bob * 0.4, -0.17 + ny * n + nz * c + 0.03 * sit); head.rotation.set(0.04 - sit * 0.16 + Math.sin(t * 2.2) * 0.025 + Math.sin(ph * 2 + 0.6) * 0.035 * A, C.look + Math.sin(t * 0.8) * 0.14 * (1 - j), Math.sin(t * (j ? 4 : 1.3)) * (0.07 + j * 0.1));
    ears.forEach((e, i) => { const k = i ? -1 : 1; e.rotation.z = k * (0.07 + Math.abs(Math.sin(ph - 0.5)) * 0.14 * A) - head.rotation.z * 0.5; e.rotation.x = Math.sin(ph * 2 - 0.8) * 0.12 * A - head.rotation.x; });
    tongue.rotation.x = 0.8 + Math.sin(t * 9) * 0.1; tongue.scale.z = 1 + Math.sin(t * 9) * 0.06;
  } };
  group.userData.dog = true; C.update(0.01); return C;
}

const HEART = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.1); s.lineTo(0.1, 0.012); s.lineTo(0.085, 0.07); s.lineTo(0.045, 0.085); s.lineTo(0, 0.045); s.lineTo(-0.045, 0.085); s.lineTo(-0.085, 0.07); s.lineTo(-0.1, 0.012); s.closePath(); return paint(new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1 }), '#ff5d86', 0.08); })();
// Hearts that float up while somebody is being petted
export function makeHearts(scene) {
  const L = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(HEART, MAT_GLOW); m.visible = false; scene.add(m); return { m, t: 9 }; });
  return { pop(x, y, z) { const h = L.find((q) => q.t > 1.5); if (!h) return; h.t = 0; h.x = x + (Math.random() - 0.5) * 0.7; h.y = y; h.z = z + (Math.random() - 0.5) * 0.7; h.m.visible = true; }, clear() { for (const q of L) { q.t = 9; q.m.visible = false; } },
    update(dt, g) { for (const q of L) { if (q.t > 1.5) { q.m.visible = false; continue; } q.t += dt; const u = q.t / 1.5; q.m.position.set(q.x + Math.sin(q.t * 5 + q.z) * 0.07, q.y + u * 0.95, q.z); q.m.scale.setScalar(Math.sin(Math.min(1, u * 1.15) * Math.PI) * 1.6 + 0.01); q.m.rotation.y = g.camera ? Math.atan2(g.camera.position.x - q.x, g.camera.position.z - q.z) : 0; } } };
}
const HELLO = ['Hi sweetheart! Isn’t it just the most beautiful evening?', 'This is Copper. Well, technically I’m with him.', 'Go ahead, honey, he loves to be petted!', 'Copper, say hi! He’s shy. Oh, he is NOT shy.', 'He’s already met everyone on this street. Twice.'];
const LIKES = ['Oh, he likes you! He doesn’t do that for just anyone. Yes he does.', 'Look at that face! I can’t say no to that face. That’s the problem.', 'Now he’s going to want that every time, sweetheart.', 'He’ll be talking about this all week.'];

// Brenda's walk: past the player, with a stop to say hello. npcs.js decides when they come by
export function createCopper(npcs) {
  const { scene, st } = npcs, R = st.road, dog = makeCopper(), mom = makePerson({ fem: true, h: 0.9, skin: '#f1c9a5', hair: 'bob', hairColor: '#f2d98a', topColor: '#e2737a', bottomColor: '#f4f1ea', shoeColor: '#f4f4f0', smile: true, earrings: '#f2c14e' }); scene.add(mom.group, dog.group);
  const N = 7, lead = new THREE.InstancedMesh(cyl(0.013, 0.013, 1, 4, '#c2453b'), MAT, N); lead.frustumCulled = false; scene.add(lead); const hearts = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(HEART, MAT_GLOW); m.visible = false; scene.add(m); return { m, t: 9 }; });
  const S = { s: 0, dir: -1, side: 1, x: 0, z: 0, a: null, hold: 0, wait: 0, i: 0, n: 0 }, UP = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), Z = new THREE.Vector3(), P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), D = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), one = new THREE.Vector3();
  const W = { dog, mom, ready: false, walk: S, show(on) { mom.group.visible = dog.group.visible = lead.visible = on; W.ready = false; S.hold = S.wait = 0; for (const q of hearts) q.m.visible = false; }, get pos() { return dog.group.position; }, pets: () => (W.ready ? [{ label: 'Pet Copper', run: startPet }] : []), keep: (g) => [{ x: dog.group.position.x, y: 0.4, z: dog.group.position.z, r: 0.45, w: g.petting ? 5 : 3 }],
    love() { const h = hearts.find((q) => q.t > 1.5); if (!h) return; h.t = 0; h.x = dog.group.position.x + (Math.random() - 0.5) * 0.45; h.z = dog.group.position.z + (Math.random() - 0.5) * 0.45; h.m.visible = true; },
    thanks() { bubble(mom.group, LIKES[S.n++ % LIKES.length], { who: 'Brenda', y: 1.95, t: 4.2 }); S.wait = 9; S.hold = S.rest = 0; },
    update(dt, g, pl) {
      const pet = g.petting?.run ? null : g.petting; // him, and not somebody else's scene
      const k = dog.group.position, near = Math.min(Math.hypot(k.x - pl.x, k.z - pl.z), Math.hypot(mom.pos.x - pl.x, mom.pos.z - pl.z)), chat = linger(S, dt, near, !!pet || !!g.petting, g.control);
      if (!chat) S.s += S.dir * 1.1 * dt; const h = npcs.heading(R, S.s, S.side * 10.5, S.dir); if (S.a === null) { S.a = h.a; k.set(h.x, 0, h.z); S.x = h.x; S.z = h.z; } mom.pos.set(h.x, 0, h.z); const at = chat ? Math.atan2(pl.x - h.x, pl.z - h.z) : h.a; S.a += angDiff(S.a, at) * Math.min(1, dt * 4); mom.group.rotation.y = S.a; mom.pose('hold'); mom.update(dt, chat ? 0 : 1.15);
      // Copper trots ahead on the leash, and comes over to say hello
      let tx, tz; if (pet) { tx = k.x; tz = k.z; } else if (chat) { const dx = pl.x - h.x, dz = pl.z - h.z, l = Math.hypot(dx, dz) || 1, r = clamp(l - 0.95, 0.75, 1.55); tx = h.x + dx / l * r; tz = h.z + dz / l * r; } else { S.t = (S.t || 0) + dt; const f = 0.95 + Math.sin(S.t * 0.7) * 0.3, o = Math.sin(S.t * 0.43) * 0.5 + 0.25; tx = h.x + Math.sin(h.a) * f + Math.cos(h.a) * o; tz = h.z + Math.cos(h.a) * f - Math.sin(h.a) * o; }
      const dx = tx - k.x, dz = tz - k.z, l = Math.hypot(dx, dz), go = Math.min(l, dt * (chat ? 2.6 : 1.1 + l * 1.6)), still = l < 0.06; if (!still) { k.x += dx / l * go; k.z += dz / l * go; } const sp = still ? 0 : go / Math.max(dt, 1e-3), fa = pet ? pet.a + angDiff(pet.a, Math.atan2(pl.x - k.x, pl.z - k.z)) * 0.3 : still || (chat && l < 0.3) ? Math.atan2(pl.x - k.x, pl.z - k.z) : Math.atan2(dx, dz); if (chat || !still) dog.group.rotation.y += angDiff(dog.group.rotation.y, fa) * Math.min(1, dt * 7);
      dog.sit = chat && l < 0.15 && !dog.belly ? 1 : 0; dog.joy = pet ? 1 : chat ? 0.35 : 0; dog.update(dt, chat && sp < 0.1 ? 0 : sp); W.ready = !!(g.control && !pet && !g.air && !g.ride && pl.y < 0.6 && Math.hypot(k.x - pl.x, k.z - pl.z) < 2.3);
      // He never gets squashed. He's Copper. You just bump off.
      if (g.control && pl.y < 1) for (const [x, z, r] of [[k.x, k.z, 0.62], [h.x, h.z, 0.72]]) { const ex = pl.x - x, ez = pl.z - z, d = Math.hypot(ex, ez) || 1; if (d < r) { pl.x += ex / d * (r - d); pl.z += ez / d * (r - d); } }
      S.wait -= dt; if (g.control && near < 6.5 && S.wait < 0) { S.wait = 11; bubble(mom.group, HELLO[S.i++ % HELLO.length], { who: 'Brenda', y: 1.95, t: 4.6, wait: true }); if (S.i === 1) sfx.bark(h); }
      // Leash: a sagging line of short segments, hand to collar
      const vis = near < 60; lead.visible = vis; if (vis) { mom.group.updateWorldMatrix(true, true); mom.bone('foreR').localToWorld(A.set(0, -0.25, 0.02)); dog.group.updateWorldMatrix(true, true); dog.root.localToWorld(Z.set(0, 0.45, 0.22)); const sag = clamp(1.9 - A.distanceTo(Z), 0.05, 0.9) * 0.42, pt = (v, u) => v.lerpVectors(A, Z, u).setY(Math.max(0.03, lerp(A.y, Z.y, u) - Math.sin(u * Math.PI) * sag)); for (let i = 0; i < N; i++) { pt(P0, i / N); pt(P1, (i + 1) / N); D.subVectors(P1, P0); const n = D.length(); Q.setFromUnitVectors(UP, D.divideScalar(n || 1)); M.compose(P0.add(P1).multiplyScalar(0.5), Q, one.set(1, n * 1.06, 1)); lead.setMatrixAt(i, M); } lead.instanceMatrix.needsUpdate = true; }
      for (const q of hearts) { if (q.t > 1.5) { q.m.visible = false; continue; } q.t += dt; const u = q.t / 1.5; q.m.position.set(q.x + Math.sin(q.t * 5 + q.z) * 0.07, 0.65 + u * 1.05, q.z); q.m.scale.setScalar(Math.sin(Math.min(1, u * 1.15) * Math.PI) * 1.5 + 0.01); q.m.rotation.y = g.camera ? Math.atan2(g.camera.position.x - q.x, g.camera.position.z - q.z) : 0; }
    } };
  return W;
}

// The pet itself: kneel, scratch his head, then he flops over for the belly
const PET = ['Hi Copper! Who’s the best boy in Montecito?', 'You’re the only one here who hasn’t asked what I do.', 'So soft. You smell more expensive than me.', 'Copper. Buddy. I would like to live like you.'], WOOF = ['Woof! <i>(Lower. Left. Perfect.)</i>', 'Woof! <i>(You may continue.)</i>', 'Woof! <i>(No tip necessary.)</i>'], STAMP = ['COPPER APPROVES', 'BEST BOY, CONFIRMED', 'YOU HAVE BEEN ACCEPTED LOCALLY'];
export function startPet(g) { const C = g.npcs.copper; if (g.petting || !C?.ready || !g.control) return; const p = g.player.pos, d = C.pos, yaw = Math.atan2(d.x - p.x, d.z - p.z), out = (s) => { const a = yaw + s * 1.3; return Math.abs(g.street.road.project((p.x + d.x) / 2 + Math.sin(a) * 3, (p.z + d.z) / 2 + Math.cos(a) * 3).d); }; C.ready = false; g.control = false; g.vel = 0; g.petting = { t: 0, n: 0, h: 0, a: yaw + (out(1) < out(-1) ? 1.3 : -1.3), i: g.nPet = (g.nPet ?? -1) + 1 }; }
export function updatePet(g, dt) {
  if (g.petting.run) return g.petting.run(dt);
  const f = g.petting, p = g.player, C = g.npcs.copper, d = C.pos, cam = g.camera; f.t += dt; const dx = d.x - p.pos.x, dz = d.z - p.pos.z, l = Math.hypot(dx, dz) || 1, step = (at) => f.t > at && f.n === step.i++ && (f.n++, true); step.i = 0; p.group.rotation.y += angDiff(p.group.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 9);
  const mv = clamp(l - 0.84, -dt * 1.6, dt * 1.8); if (Math.abs(l - 0.84) > 0.02) { p.pos.x += dx / l * mv; p.pos.z += dz / l * mv; } p.update(dt, f.t < 0.3 && Math.abs(mv) > 0.004 ? 1.4 : 0);
  if (step(0.3)) { p.pose('petdog'); bubble(p.group, PET[f.i % PET.length], { who: g.first, y: 1.6, t: 2.6 }); } if (step(2.7)) { C.dog.belly = 1; sfx.bark(); bubble(C.dog.group, WOOF[f.i % WOOF.length], { who: 'Copper', voice: 'none', y: 1.0, t: 2.3 }); } if (step(4.9)) { C.dog.belly = 0; ui.alert(STAMP[f.i % STAMP.length]); } if (step(5.2)) { p.pose(null); g.after(1.8, () => C.thanks()); }
  if (f.t > 0.7 && f.t < 4.9 && (f.h -= dt) < 0) { f.h = 0.3; C.love(); }
  const end = f.t > 5.2, T = g.camTarget(), mx = (p.pos.x + d.x) / 2, mz = (p.pos.z + d.z) / 2, pos = end ? T.pos : new THREE.Vector3(mx + Math.sin(f.a) * 2.7, 1.25, mz + Math.cos(f.a) * 2.7), look = end ? T.look : new THREE.Vector3(mx, 0.62, mz), k = 1 - Math.exp(-dt * (end ? 8 : 5)); cam.position.lerp(pos, k); cam.fov = lerp(cam.fov, g.fov, k); g.lookAtV = (g.lookAtV || look.clone()).lerp(look, k); cam.lookAt(g.lookAtV);
  if (f.t > 5.8) { g.petting = null; g.control = true; g.grace = 2.5; g.vel = 0; }
}
