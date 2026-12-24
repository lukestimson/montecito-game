// Copper, and Brenda on the other end of his leash. They stroll near the player all game. Walk up, press the button, pet the dog.
import * as THREE from 'three';
import { box, cyl, ico, blob, loft, xf, paint, mesh, lerp, clamp, angDiff, rr, pick, MAT, MAT_SHINY, MAT_GLOW } from './geo.js';
import { makePerson } from './people.js';
import { bubble, ui } from './ui.js';
import { sfx } from './audio.js';

// Built from his photo: curly cream coat, long apricot ears, apricot patches round big dark eyes, tongue out.
export function makeCopper() {
  const CREAM = ['#fdf8ee', '#f8efde', '#f3e6cd', '#fbf4e6'], APR = ['#e3bd8f', '#dbb081', '#ecd0a8', '#d8a874', '#f0dcbc'], curl = (x, y, z, r, c = CREAM) => xf(ico(r, 0, pick(c), 0.05), x, y, z, rr(0, 6), rr(0, 6));
  const group = new THREE.Group(), root = new THREE.Group(), hips = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(); group.add(root); root.add(hips, head);
  // Body, pivoting at the hips so he can sit
  const b = [xf(blob(0.155, CREAM[1], 0.12), 0, 0.02, 0.03, 0, 0, 0, [1, 0.95, 1.1]), xf(blob(0.15, CREAM[0], 0.12), 0, 0.05, 0.24, 0, 0, 0, [1, 1.05, 1])];
  for (let i = 0; i < 46; i++) { const a = rr(-2.5, 2.5), z = rr(-0.13, 0.35), r = 0.15 - Math.max(0, -z) * 0.25; b.push(curl(Math.sin(a) * r, 0.035 + Math.cos(a) * r, z, rr(0.036, 0.056))); } for (let i = 0; i < 9; i++) b.push(curl(rr(-0.09, 0.09), rr(-0.04, 0.12), 0.36 + rr(-0.02, 0.03), rr(0.04, 0.058)));
  hips.add(mesh(b)); hips.position.set(0, 0.3, -0.15); tail.position.set(0, 0.1, -0.13); hips.add(tail); tail.add(mesh([0, 1, 2, 3, 4].map((i) => curl(0, 0.04 + i * 0.045, -0.03 - Math.sin(i * 0.75) * 0.05, 0.05 + (i > 1 ? 0.012 : 0), i > 2 ? ['#f3dfbd', '#ecd0a4'] : CREAM))));
  // Fluffy trouser legs with apricot-tinted paws
  const leg = (x, z) => { const g = new THREE.Group(), l = [xf(cyl(0.06, 0.056, 0.22, 7, CREAM[1]), 0, -0.1, 0), xf(blob(0.062, '#f0d9b2', 0.12, 1), 0, -0.225, 0.02, 0, 0, 0, [1, 0.75, 1.25])]; for (let i = 0; i < 9; i++) { const a = i * 2.4; l.push(curl(Math.cos(a) * 0.05, -0.02 - i * 0.02, Math.sin(a) * 0.05, rr(0.026, 0.038))); } for (const k of [-1, 0, 1]) l.push(xf(box(0.012, 0.02, 0.03, '#d9bd92', 0), k * 0.022, -0.235, 0.09)); g.add(mesh(l)); g.position.set(x, 0.27, z); root.add(g); return g; };
  const FL = leg(0.085, 0.17), FR = leg(-0.085, 0.17), BL = leg(0.09, -0.17), BR = leg(-0.09, -0.17);
  // Head, a bit too big, as is right
  const h = [xf(blob(0.17, CREAM[0], 0.09, 1, 0.04), 0, 0.03, 0, 0, 0, 0, [1.06, 0.98, 0.95]), xf(blob(0.095, CREAM[0], 0.08, 1, 0.03), 0, -0.045, 0.14, 0, 0, 0, [1.12, 0.82, 0.95])];
  for (let i = 0; i < 17; i++) { const a = rr(-1.25, 1.25), t = rr(-0.13, 0.08); h.push(curl(Math.sin(a) * 0.14, 0.05 + Math.cos(a) * 0.13, t, rr(0.036, 0.054))); } for (const [x, y, z] of [[0, 0.215, 0.05], [0.04, 0.22, 0.02], [-0.05, 0.21, 0.03]]) h.push(xf(cyl(0.004, 0.026, 0.07, 4, CREAM[0]), x, y, z, 0, 0.3, x * -5));
  for (const k of [1, -1]) {
    h.push(xf(blob(0.054, '#e8c597', 0.1, 1), k * 0.08, 0.056, 0.13, 0, 0, 0, [1.05, 1.1, 0.45]), xf(blob(0.034, CREAM[1], 0.15, 0), k * 0.07, 0.108, 0.135, 0, 0, k * 0.3, [1.5, 0.6, 0.7]), xf(blob(0.055, CREAM[0], 0.12, 0), k * 0.06, -0.07, 0.175, 0, 0, 0, [1, 0.8, 0.9]));
    for (let i = 0; i < 11; i++) h.push(curl(k * (0.168 + Math.sin(i * 0.33) * 0.03) + rr(-0.014, 0.014), 0.085 - i * 0.029, -0.005 + rr(-0.034, 0.034), 0.05 - Math.abs(i - 6) * 0.0022, APR)); // long wavy ear
  }
  h.push(xf(blob(0.05, '#3a1a1c', 0.04, 1, 0), 0, -0.1, 0.178, 0, 0, 0, [1.15, 0.55, 0.8])); for (const k of [1, -1]) h.push(xf(box(0.036, 0.009, 0.02, '#3a1a1c', 0), k * 0.066, -0.088, 0.196, k * 0.5, 0, k * 0.55)); for (let i = 0; i < 6; i++) h.push(curl(rr(-0.06, 0.06), -0.14, 0.12 + rr(-0.03, 0.03), 0.036));
  head.add(mesh(h)); const sh = [xf(blob(0.034, '#191415', 0.06, 1), 0, -0.012, 0.236, 0, 0, 0, [1.2, 0.9, 0.8])]; for (const k of [1, -1]) sh.push(xf(ico(0.032, 1, '#1d1210', 0.02), k * 0.074, 0.048, 0.158)); head.add(mesh(sh, MAT_SHINY)); head.add(mesh([1, -1].map((k) => xf(ico(0.009, 0, '#ffffff', 0), k * 0.074 + 0.011, 0.061, 0.186)), MAT_GLOW, false, false));
  const tongue = new THREE.Group(); tongue.add(mesh([xf(box(0.052, 0.014, 0.085, '#ee7fa0', 0.03), 0, 0, 0.035), xf(cyl(0.026, 0.026, 0.014, 8, '#ee7fa0', 0.03), 0, 0, 0.077), xf(box(0.006, 0.016, 0.075, '#cf5f84', 0), 0, 0.001, 0.035)])); tongue.position.set(0, -0.108, 0.19); tongue.rotation.x = 0.95; head.add(tongue);
  const col = new THREE.Group(); col.add(mesh([xf(cyl(0.115, 0.125, 0.032, 9, '#7a4526'), 0, 0, 0)]), mesh([xf(cyl(0.03, 0.03, 0.008, 9, '#d9dde0'), 0.012, -0.055, 0.125, 0, Math.PI / 2 - 0.2), xf(cyl(0.02, 0.02, 0.008, 7, '#c87a45'), -0.022, -0.05, 0.128, 0, Math.PI / 2 - 0.2)], MAT_SHINY)); root.add(col); group.scale.setScalar(1.12);

  let t = rr(0, 9), sit = 0, ph = 0, roll = 0; const C = { group, head, root, sit: 0, joy: 0, belly: 0, look: 0, update(dt, sp = 0) {
    t += dt; ph += dt * (sp > 0.05 ? 9 + sp * 2.5 : 0); sit = lerp(sit, C.sit, Math.min(1, dt * 7)); roll = lerp(roll, C.belly, Math.min(1, dt * 7)); const A = Math.min(1, sp) * (1 - sit), s = Math.sin(ph) * 0.62 * A, j = C.joy;
    FL.rotation.x = s + roll * (-0.9 + Math.sin(t * 9) * 0.25); BR.rotation.x = s - sit * 1.25 + roll * (0.5 + Math.sin(t * 13) * 0.45); FR.rotation.x = -s + roll * (-0.9 - Math.sin(t * 9) * 0.25); BL.rotation.x = -s - sit * 1.25 + roll * (0.5 - Math.sin(t * 13) * 0.45); BL.position.y = BR.position.y = 0.27 - sit * 0.17; BL.position.z = BR.position.z = -0.17 + sit * 0.03; BL.position.x = 0.09 + sit * 0.045; BR.position.x = -BL.position.x;
    const hop = Math.abs(Math.sin(ph)) * 0.035 * A + Math.abs(Math.sin(t * 11)) * 0.018 * j * (1 - roll); hips.rotation.x = -0.5 * sit; hips.position.y = 0.3 - 0.13 * sit; root.position.set(0, hop + roll * 0.5, 0); root.rotation.z = roll * 2.75 + Math.sin(t * 8) * 0.13 * roll; tail.rotation.z = Math.sin(t * (13 + j * 13)) * (0.5 + j * 0.45); tail.rotation.x = 0.25 + sit * 0.5;
    head.position.set(0, 0.52 + sit * 0.05, 0.31 - sit * 0.03); head.rotation.set(-0.05 - sit * 0.24 + Math.sin(t * 2.2) * 0.03, C.look + Math.sin(t * 0.8) * 0.14 * (1 - j), Math.sin(t * (j ? 5 : 1.3)) * (0.09 + j * 0.13)); col.position.set(0, 0.405 + sit * 0.05, 0.255 - sit * 0.02); col.rotation.x = 0.55 - sit * 0.3; tongue.rotation.x = 0.95 + Math.sin(t * 9) * 0.13;
  } };
  C.update(0.01); return C;
}

const HEART = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.1); s.lineTo(0.1, 0.012); s.lineTo(0.085, 0.07); s.lineTo(0.045, 0.085); s.lineTo(0, 0.045); s.lineTo(-0.045, 0.085); s.lineTo(-0.085, 0.07); s.lineTo(-0.1, 0.012); s.closePath(); return paint(new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1 }), '#ff5d86', 0.08); })();
const HELLO = ['Hi sweetheart! Isn’t it just the most beautiful evening?', 'This is Copper. Well, technically I’m with him.', 'Go ahead, honey, he loves to be petted!', 'Copper, say hi! He’s shy. Oh, he is NOT shy.', 'He’s already met everyone on this street. Twice.'];
const LIKES = ['Oh, he likes you! He doesn’t do that for just anyone. Yes he does.', 'Look at that face! I can’t say no to that face. That’s the problem.', 'Now he’s going to want that every time, sweetheart.', 'He’ll be talking about this all week.'];

// Brenda's walk: same patch of sidewalk as the player, turning around before they get far away
export function createCopper(npcs) {
  const { scene, st } = npcs, R = st.road, dog = makeCopper(), mom = makePerson({ fem: true, h: 0.9, skin: '#f1c9a5', hair: 'bob', hairColor: '#f2d98a', topColor: '#e2737a', bottomColor: '#f4f1ea', shoeColor: '#f4f4f0', smile: true, earrings: '#f2c14e' }); scene.add(mom.group, dog.group);
  const N = 7, lead = new THREE.InstancedMesh(cyl(0.013, 0.013, 1, 4, '#c2453b'), MAT, N); lead.frustumCulled = false; scene.add(lead); const hearts = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(HEART, MAT_GLOW); m.visible = false; scene.add(m); return { m, t: 9 }; });
  const S = { s: st.near(-32), dir: -1, side: 1, x: 0, z: 0, a: null, hold: 0, wait: 0, i: 0, n: 0 }, UP = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), Z = new THREE.Vector3(), P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), D = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), one = new THREE.Vector3();
  const W = { dog, mom, ready: false, get pos() { return dog.group.position; },
    love() { const h = hearts.find((q) => q.t > 1.5); if (!h) return; h.t = 0; h.x = dog.group.position.x + (Math.random() - 0.5) * 0.45; h.z = dog.group.position.z + (Math.random() - 0.5) * 0.45; h.m.visible = true; },
    thanks() { bubble(mom.group, LIKES[S.n++ % LIKES.length], { who: 'Brenda', y: 1.95, t: 4.2 }); S.wait = 9; S.hold = 0; },
    update(dt, g, pl, ps) {
      const pr = R.project(pl.x, pl.z), gap = S.s - ps, pet = g.petting; if (!pet && Math.abs(gap) > 90) { S.s = clamp(ps + g.travelDir() * 46, 14, R.length - 14); S.side = pr.d >= 0 ? 1 : -1; S.dir = -g.travelDir(); S.a = null; } else if (gap > 38) S.dir = -1; else if (gap < -30) S.dir = 1; if (S.s < 16) S.dir = 1; if (S.s > R.length - 16) S.dir = -1;
      const k = dog.group.position, near = Math.min(Math.hypot(k.x - pl.x, k.z - pl.z), Math.hypot(mom.pos.x - pl.x, mom.pos.z - pl.z)), chat = pet || (g.control && near < 4.6 && S.hold < 14); S.hold = chat ? S.hold + (pet ? 0 : dt) : near > 8 ? 0 : S.hold;
      if (!chat) S.s += S.dir * 1.1 * dt; const h = npcs.heading(R, S.s, S.side * 10.5, S.dir); if (S.a === null) { S.a = h.a; k.set(h.x, 0, h.z); S.x = h.x; S.z = h.z; } mom.pos.set(h.x, 0, h.z); const at = chat ? Math.atan2(pl.x - h.x, pl.z - h.z) : h.a; S.a += angDiff(S.a, at) * Math.min(1, dt * 4); mom.group.rotation.y = S.a; mom.pose('hold'); mom.update(dt, chat ? 0 : 1.15);
      // Copper trots ahead on the leash, and comes over to say hello
      let tx, tz; if (pet) { tx = k.x; tz = k.z; } else if (chat) { const dx = pl.x - h.x, dz = pl.z - h.z, l = Math.hypot(dx, dz) || 1, r = clamp(l - 0.95, 0.75, 1.55); tx = h.x + dx / l * r; tz = h.z + dz / l * r; } else { S.t = (S.t || 0) + dt; const f = 0.95 + Math.sin(S.t * 0.7) * 0.3, o = Math.sin(S.t * 0.43) * 0.5 + 0.25; tx = h.x + Math.sin(h.a) * f + Math.cos(h.a) * o; tz = h.z + Math.cos(h.a) * f - Math.sin(h.a) * o; }
      const dx = tx - k.x, dz = tz - k.z, l = Math.hypot(dx, dz), go = Math.min(l, dt * (chat ? 2.6 : 1.1 + l * 1.6)), still = l < 0.06; if (!still) { k.x += dx / l * go; k.z += dz / l * go; } const sp = still ? 0 : go / Math.max(dt, 1e-3), fa = pet ? pet.a + angDiff(pet.a, Math.atan2(pl.x - k.x, pl.z - k.z)) * 0.3 : still || (chat && l < 0.3) ? Math.atan2(pl.x - k.x, pl.z - k.z) : Math.atan2(dx, dz); if (chat || !still) dog.group.rotation.y += angDiff(dog.group.rotation.y, fa) * Math.min(1, dt * 7);
      dog.sit = chat && l < 0.15 && !dog.belly ? 1 : 0; dog.joy = pet ? 1 : chat ? 0.35 : 0; dog.update(dt, chat && sp < 0.1 ? 0 : sp); W.ready = !!(g.control && chat && !g.air && !g.ride && pl.y < 0.6 && Math.hypot(k.x - pl.x, k.z - pl.z) < 2.3);
      // He never gets squashed. He's Copper. You just bump off.
      if (g.control && pl.y < 1) for (const [x, z, r] of [[k.x, k.z, 0.62], [h.x, h.z, 0.72]]) { const ex = pl.x - x, ez = pl.z - z, d = Math.hypot(ex, ez) || 1; if (d < r) { pl.x += ex / d * (r - d); pl.z += ez / d * (r - d); } }
      S.wait -= dt; if (g.control && near < 6.5 && S.wait < 0) { S.wait = 11; bubble(mom.group, HELLO[S.i++ % HELLO.length], { who: 'Brenda', y: 1.95, t: 4.6 }); if (S.i === 1) sfx.bark(); }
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
  const f = g.petting, p = g.player, C = g.npcs.copper, d = C.pos, cam = g.camera; f.t += dt; const dx = d.x - p.pos.x, dz = d.z - p.pos.z, l = Math.hypot(dx, dz) || 1, step = (at) => f.t > at && f.n === step.i++ && (f.n++, true); step.i = 0; p.group.rotation.y += angDiff(p.group.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 9);
  const mv = clamp(l - 0.84, -dt * 1.6, dt * 1.8); if (Math.abs(l - 0.84) > 0.02) { p.pos.x += dx / l * mv; p.pos.z += dz / l * mv; } p.update(dt, f.t < 0.3 && Math.abs(mv) > 0.004 ? 1.4 : 0);
  if (step(0.3)) { p.pose('petdog'); bubble(p.group, PET[f.i % PET.length], { who: g.first, y: 1.6, t: 2.6 }); } if (step(2.7)) { C.dog.belly = 1; sfx.bark(); bubble(C.dog.group, WOOF[f.i % WOOF.length], { who: 'Copper', voice: 'none', y: 1.0, t: 2.3 }); } if (step(4.9)) { C.dog.belly = 0; ui.alert(STAMP[f.i % STAMP.length]); } if (step(5.2)) { p.pose(null); g.after(1.8, () => C.thanks()); }
  if (f.t > 0.7 && f.t < 4.9 && (f.h -= dt) < 0) { f.h = 0.3; C.love(); if (f.hn = !f.hn) sfx.love?.(); }
  const end = f.t > 5.2, T = g.camTarget(), mx = (p.pos.x + d.x) / 2, mz = (p.pos.z + d.z) / 2, pos = end ? T.pos : new THREE.Vector3(mx + Math.sin(f.a) * 2.7, 1.25, mz + Math.cos(f.a) * 2.7), look = end ? T.look : new THREE.Vector3(mx, 0.62, mz), k = 1 - Math.exp(-dt * (end ? 8 : 5)); cam.position.lerp(pos, k); cam.fov = lerp(cam.fov, g.fov, k); g.lookAtV = (g.lookAtV || look.clone()).lerp(look, k); cam.lookAt(g.lookAtV);
  if (f.t > 5.8) { g.petting = null; g.control = true; g.grace = 2.5; g.vel = 0; }
}
