// Tanto's paper airplane. You fold it, he throws it, and it never comes down.
import * as THREE from 'three';
import { smooth, clamp, lerp, angDiff, rr } from './geo.js';
import { meet } from './offers.js';
import { viewHands } from './viewhands.js';
import { bubble } from './ui.js';
import { sfx } from './audio.js';
import { PLANE } from './config.js';
import { collide } from './street.js';

const V3 = THREE.Vector3, W = 0.108, H = 0.28, KEEL = 0.026, UP = new V3(0, 1, 0), paper = (color, side) => new THREE.MeshStandardMaterial({ color, side, flatShading: true, roughness: 0.85, emissive: color, emissiveIntensity: 0.1 }), FRONT = paper('#fffdf7', THREE.FrontSide), BACK = paper('#a9d3ee', THREE.BackSide); // white on one side, sky on the other
// Real folds on a real sheet. Each half is a list of faces, each with the folds it has been through, so a crease halfway shut looks like one
const T22 = Math.tan(Math.PI / 8), LINES = [{ x: 0, y: H, a: -Math.PI / 4, z: 0.0005 }, { x: 0, y: H, a: -Math.PI / 2 + Math.PI / 8, z: 0.0014 }, { x: KEEL, y: 0, a: -Math.PI / 2, z: 0 }];
const over = (L, p) => { const c = Math.cos(L.a), s = Math.sin(L.a); return -(p[0] - L.x) * s + (p[1] - L.y) * c; }, flip = (L, p) => { const d = over(L, p), c = Math.cos(L.a), s = Math.sin(L.a); return [p[0] + 2 * d * s, p[1] - 2 * d * c]; };
const clip = (P, L, k) => { const o = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = over(L, p.n) * k, b = over(L, q.n) * k; if (a >= -1e-6) o.push(p); if ((a > 1e-6 && b < -1e-6) || (a < -1e-6 && b > 1e-6)) { const t = a / (a - b), m = (u, v) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]; o.push({ o: m(p.o, q.o), n: m(p.n, q.n) }); } }); return o; };
const FACES = (() => { let F = [{ P: [[0, 0], [W, 0], [W, H], [0, H]].map((p) => ({ o: p, n: p })), f: [] }]; LINES.forEach((L, i) => { const out = []; for (const q of F) { const a = clip(q.P, L, 1), b = clip(q.P, L, -1); if (b.length > 2) out.push({ P: b, f: q.f }); if (a.length > 2) out.push({ P: i < 2 ? a.map((p) => ({ o: p.o, n: flip(L, p.n) })) : a, f: [...q.f, i] }); } F = out; }); return F; })();
// Where a point of the sheet is, for how far along each fold is: k = [corner, corner again, wing, in half]
function place(o, folds, k, side, v) {
  v.set(o[0], o[1], 0); for (const i of folds) { const L = LINES[i], t = i === 2 ? -k[2] * 1.5 : k[i] * Math.PI, c = Math.cos(L.a), s = Math.sin(L.a), x = v.x - L.x, y = v.y - L.y, u = x * c + y * s, w = -x * s + y * c, z = v.z - L.z, C = Math.cos(t), S = Math.sin(t), W2 = w * C - z * S, Z = w * S + z * C; v.set(L.x + u * c - W2 * s, L.y + u * s + W2 * c, Z + L.z); }
  const h = k[3] * 1.5, x = v.x; v.x = x * Math.cos(h) - v.z * Math.sin(h); v.z = x * Math.sin(h) + v.z * Math.cos(h); v.x *= side; return v;
}
function makeSheet() {
  const n = FACES.reduce((a, q) => a + q.P.length - 2, 0) * 6, g = new THREE.BufferGeometry(), A = new Float32Array(n * 3), v = new V3(); g.setAttribute('position', new THREE.BufferAttribute(A, 3)); const m = new THREE.Mesh(g, FRONT), b = new THREE.Mesh(g, BACK); m.add(b); m.frustumCulled = b.frustumCulled = false; m.castShadow = true;
  const fold = (r, l = r) => { let i = 0; for (const [s, k] of [[1, r], [-1, l]]) for (const q of FACES) for (let j = 1; j < q.P.length - 1; j++) for (const p of s > 0 ? [q.P[0], q.P[j], q.P[j + 1]] : [q.P[0], q.P[j + 1], q.P[j]]) { place(p.o, q.f, k, s, v); A[i++] = v.x; A[i++] = v.y; A[i++] = v.z; } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }; fold([0, 0, 0, 0]); return { m, fold };
}
// Folded and ready, nose along +z, keel down
function makeDart() { const s = makeSheet(), g = new THREE.Group(); s.fold([1, 1, 1, 1]); s.m.geometry.applyMatrix4(new THREE.Matrix4().makeBasis(new V3(-1, 0, 0), new V3(0, 0, 1), new V3(0, 1, 0))); s.m.geometry.translate(0, -KEEL * 0.6, -H * 0.42); s.m.geometry.computeVertexNormals(); g.add(s.m); return g; }

// The flight: along the road and back, forever. Loops, rolls, swoops and about-turns, and never anywhere near the ground
function makeFlight(g) {
  const R = g.street.road, dart = makeDart(), F = { on: false, dart, base: new V3(), yaw: 0, p: new V3() }, last = new V3(), f = new V3(0, 0, 1), u = new V3(), x = new V3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), prev = new V3(); dart.visible = false; g.scene.add(dart);
  const K = 46, pts = new Float32Array(K * 3), al = new Float32Array(K * 4).fill(1), tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pts, 3)); tg.setAttribute('color', new THREE.BufferAttribute(al, 4)); for (let i = 0; i < K; i++) al[i * 4 + 3] = (1 - i / K) ** 1.6 * 0.75; const tail = new THREE.Line(tg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })); tail.frustumCulled = false; tail.visible = false; g.scene.add(tail); let tt = 0;
  F.start = (from, s, d, dir, yaw) => { Object.assign(F, { on: true, t: 0, s, d, dir, y: from.y, vy: 2.6, vd: 0, wantD: -Math.sign(d) * 1.5, wantY: 6.6, move: null, next: 3.4, i: Math.floor(rr(0, 4)), roll: 0, bank: 0, v: 8.6, yaw }); const q = R.at(s, d); F.fix = new V3(from.x - q.x, 0, from.z - q.z); last.copy(from); F.p.copy(from); F.base.copy(from); f.set(Math.sin(yaw), 0.25, Math.cos(yaw)).normalize(); for (let i = 0; i < K; i++) from.toArray(pts, i * 3); dart.visible = tail.visible = true; };
  // What it feels like doing next. An about-turn comes round every fourth trick, and always at the end of the street
  const TRICKS = ['loop', 'turn', 'roll', 'swoop', 'loop2', 'turn', 'climb', 'roll'], ease = (a, b, k) => a + (b - a) * k;
  F.tick = (dt) => {
    if (!F.on) return; F.t += dt; const m = F.move, ends = F.dir > 0 ? F.s > R.length - 48 : F.s < 92; let fwd = 0, side = 0, up = 0, center = null;
    if (!m && ends && F.want !== 'turn') { F.want = 'turn'; F.next = 0; } if (!m && (F.next -= dt) < 0) { F.want ||= TRICKS[F.i++ % TRICKS.length]; const k = F.want; if (k === 'turn') { const to = Math.abs(F.d) < 0.4 ? -1 : -Math.sign(F.d); if (Math.abs(F.d) > 3.1 && Math.abs(F.d) < 5.6) { F.move = { k, a: 0, to, r: Math.abs(F.d) }; F.want = null; } else F.wantD = -to * 4.2; } else { F.want = null; if (k === 'loop' || k === 'loop2') F.move = { k: 'loop', a: 0, r: rr(1.9, 2.7), n: k === 'loop2' ? 2 : 1 }; else if (k === 'roll') F.move = { k, a: 0 }; else { F.wantY = k === 'swoop' ? 4.1 : rr(9.5, 12); F.wantD = rr(-4, 4); F.next = rr(2, 3); F.back = true; } } }
    F.v = ease(F.v, 8.6 - clamp(F.vy, -4, 4) * 0.55, Math.min(1, dt * 2));
    if (m?.k === 'loop') { m.a += F.v * dt / m.r; const a = Math.min(m.a, Math.PI * 2 * m.n); fwd = Math.sin(a) * m.r; up = (1 - Math.cos(a)) * m.r; center = m.r; if (m.a >= Math.PI * 2 * m.n) { F.s += F.dir * (m.a - a) * m.r; F.move = null; F.next = rr(1.6, 3.2); } }
    else if (m?.k === 'turn') { m.a += F.v * dt / m.r; const a = Math.min(m.a, Math.PI); fwd = Math.sin(a) * m.r; side = (1 - Math.cos(a)) * m.r * m.to; up = Math.sin(a) * 0.9; if (m.a >= Math.PI) { F.d += side; F.dir *= -1; side = fwd = up = 0; F.move = null; F.wantD = F.d * 0.3; F.next = rr(2.4, 4); } }
    else { F.s += F.dir * F.v * dt; if (m?.k === 'roll') { m.a += dt * 5.2; F.roll = smooth(clamp(m.a / (Math.PI * 2), 0, 1)) * Math.PI * 2; if (m.a >= Math.PI * 2) { F.roll = 0; F.move = null; F.next = rr(1.6, 3); } } F.vd = ease(F.vd, clamp((F.wantD - F.d) * 0.9, -3.4, 3.4), Math.min(1, dt * 2.2)); F.d += F.vd * dt; if (F.next < 0.7 && F.back) { F.back = false; F.wantY = rr(5.6, 8); } }
    F.vy = ease(F.vy, clamp((F.wantY + Math.sin(F.t * 0.8) * 0.7 - F.y) * 1.1, -4.6, 4.2), Math.min(1, dt * 1.8)); F.y = F.t > 1.5 ? Math.max(3.7, F.y + F.vy * dt) : F.y + F.vy * dt;
    const q = R.at(F.s + F.dir * fwd, F.d + side), b = R.at(F.s, F.d + side * 0.5), j = 1 - smooth(clamp(F.t / 2, 0, 1)); F.base.set(b.x + F.fix.x * j, F.y, b.z + F.fix.z * j); prev.copy(F.p); F.p.set(q.x + F.fix.x * j, F.y + up + Math.sin(F.t * 2.3) * 0.05, q.z + F.fix.z * j);
    x.copy(F.p).sub(prev); if (x.lengthSq() > 1e-7) f.lerp(x.normalize(), 1 - Math.exp(-dt * 22)).normalize();
    // Which way is up: into the loop, into the turn, or just up
    const yaw0 = Math.atan2(q.tx * F.dir, q.tz * F.dir); if (center) u.set(F.base.x, F.y + center, F.base.z).addScaledVector(x.set(q.tx, 0, q.tz), 0).sub(F.p).normalize(); else { x.crossVectors(UP, f).normalize(); const turn = m?.k === 'turn', to = turn ? m.to * F.dir : 0; F.bank = ease(F.bank, turn ? to * 1.05 * Math.sin(clamp(m.a, 0.35, 2.8)) : clamp(F.vd * F.dir * 0.24, -0.6, 0.6), 1 - Math.exp(-dt * 5)); u.copy(UP).addScaledVector(x, turnSign * Math.tan(clamp(F.bank, -1.1, 1.1))).normalize(); }
    x.crossVectors(u, f).normalize(); u.crossVectors(f, x); Q.setFromRotationMatrix(M.makeBasis(x, u, f)); if (F.roll) Q.multiply(QR.setFromAxisAngle(ZF, F.roll)); dart.quaternion.slerp(Q, F.roll ? 1 : 1 - Math.exp(-dt * 20)); dart.position.copy(F.p); dart.scale.setScalar(lerp(1.25, 3.9, smooth(F.t / 1.3)));
    F.yaw += angDiff(F.yaw, m?.k === 'turn' ? Math.atan2(f.x, f.z) : yaw0) * (1 - Math.exp(-dt * 2.6));
    if ((tt += dt) > 0.035) { tt = 0; pts.copyWithin(3, 0, (K - 1) * 3); } F.p.toArray(pts, 0); tg.attributes.position.needsUpdate = true;
  }; return F;
}
const turnSign = 1, QR = new THREE.Quaternion(), ZF = new V3(0, 0, 1);

// The side to film from: the one without a palm tree in the way
function clear(side, a, b) { const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, h = Math.atan2(b.x - a.x, b.z - a.z), bad = (s) => { let n = 0; for (let i = 1; i < 9; i++) { const q = i * 0.34, p = { x: x + Math.sin(h + s * 1.15) * q, y: 0, z: z + Math.cos(h + s * 1.15) * q }, X = p.x, Z = p.z; collide(p, i > 3 ? 0.8 : 0.4); if (Math.hypot(p.x - X, p.z - Z) > 0.01) n++; } return n; }; return bad(side) <= bad(-side) ? side : -side; }

export function createPlane(g) {
  const T = g.npcs.tanto, R = g.street.road, fly = makeFlight(g), who = { pos: T.group.position }, A = { ready: false }; meet(R, who, A); let made = 0; g.everyFrame.add(fly.tick);
  const say = ([k, t], wait) => bubble(T[k].group, t, { who: k === 'tanto' ? 'Tanto' : 'Pavo', y: k === 'tanto' ? 1.75 : 2.05, t: 4, wait }), near = () => { const p = T.group.position, q = g.player.pos; return T.group.visible && g.control && !g.air && !g.ride && !g.scoot && !g.petting && q.y < 0.6 && Math.hypot(p.x - q.x, p.z - q.z) < 3.4; };
  const C = new V3(), L = new V3(), hold = new V3(), a0 = new V3(), a1 = new V3(), tip = new V3();
  function begin() {
    if (!near()) return; A.ready = true; let set = null, dart = null, over = false; T.hold = true;
    const tidy = () => { if (over) return; over = true; set?.hands.done(); set?.box.removeFromParent(); set?.s.m.geometry.dispose(); dart?.removeFromParent(); T.hold = false; T.tanto.reach = null; T.tanto.after = null; g.player.reach = null; g.player.group.visible = true; const i = g.temp?.indexOf(tidy); if (i >= 0) g.temp.splice(i, 1); }; g.temp?.push(tidy);
    A.start(g, (g, dt, f, step) => {
      const P = g.player, t = f.t, G = T.group, cam = g.camera; 
      if (t < 0.5) { P.group.rotation.y += angDiff(P.group.rotation.y, Math.atan2(G.position.x - P.pos.x, G.position.z - P.pos.z)) * Math.min(1, dt * 9); P.update(dt, 0); g.film(dt); return; }
      const FOLD = 8.2;
      if (t < 0.5 + FOLD) return folding(dt, t - 0.5, f);
      handover(dt, t - 0.5 - FOLD, f, step);
    });
    // Looking down at your own hands and one sheet of paper
    function folding(dt, t, f) {
      const P = g.player, cam = g.camera; if (!set) { g.cut(0.4); P.group.visible = false; const a = T.a + f.side * 0.5; P.pos.set(T.group.position.x + Math.sin(a) * 1.3, 0, T.group.position.z + Math.cos(a) * 1.3); P.group.rotation.y = a + Math.PI; const box = new THREE.Group(), s = makeSheet(); box.add(s.m); cam.add(box); set = { box, s, hands: viewHands(g, cam, [0.36, -0.46, 0.0]), n: 0 }; const y = P.group.rotation.y, h = P.o.h || 1; cam.position.set(P.pos.x + Math.sin(y) * 0.05, 1.62 * h, P.pos.z + Math.cos(y) * 0.05); (g.lookAtV ||= new V3()).set(P.pos.x + Math.sin(y) * 0.75, 0.55, P.pos.z + Math.cos(y) * 0.75); cam.lookAt(g.lookAtV); cam.fov = cam.aspect < 0.8 ? 66 : 50; sfx.paper(); }
      const k = (a, b) => smooth(clamp((t - a) / (b - a), 0, 1)), { box, s, hands: { R: hr, L: hl } } = set, r = [k(0.8, 1.55), k(2.9, 3.6), k(5.5, 6.3), k(4.4, 5.2)], l = [k(1.75, 2.5), k(3.65, 4.3), r[2], r[3]]; [0.9, 1.85, 3, 3.75, 4.55, 5.6].forEach((q, i) => { if (t > q && set.n === i) { set.n++; sfx.paper(); } }); s.fold(r, l);
      const up = k(0, 0.6), show = k(6.35, 7.1), turn = k(4.3, 5.1), bye = k(7.7, 8.2); box.position.set(0, -0.155 - (1 - up) * 0.3 + show * 0.1, -0.5 + show * 0.04 - bye * 0.12); box.rotation.set(-0.32 - turn * 0.5 + show * 0.1, show * 0.55, Math.sin(t * 1.3) * 0.02 + show * 0.35 + bye * 0.2, 'YXZ'); box.scale.setScalar(1.08); box.updateMatrixWorld(true);
      const at = (x, y, side, q, v) => { const face = FACES.find((F) => F.P.some((p) => Math.abs(p.o[0] - x) < 1e-3 && Math.abs(p.o[1] - y) < 1e-3)); return box.localToWorld(place([x, y], face ? face.f : [], q, side, v)) && cam.worldToLocal(v); };
      // Each hand takes the corner it's folding, and otherwise steadies its own edge
      const go = (hand, side, q, i) => { const on1 = i ? [1.6, 2.62] : [0.62, 1.7], on2 = i ? [3.4, 4.4] : [2.7, 3.75], w = (a, b) => k(a, a + 0.2) * (1 - k(b - 0.2, b)); at(W, 0.0, side, q, a0); a0.y += 0.012; const c1 = at(W, H, side, q, a1).clone(), w1 = w(...on1); a0.lerp(c1, w1); const c2 = at(W, H - W, side, q, tip), w2 = w(...on2); a0.lerp(c2, w2); const wing = k(5.3, 5.5) * (1 - k(6.3, 6.6)); if (wing) a0.lerp(at(W, 0.02, side, q, tip), wing); return a0; };
      const p = go(hr, 1, r, 0); if (show > 0) { const kp = box.localToWorld(tip.set(0, 0.09, 0.004)); cam.worldToLocal(kp); p.lerp(kp, show); } hr.set(p, [-0.75, -0.25 + show * 0.2, -0.6], [-0.45, 0.8, -0.35], 'pinch'); const q2 = go(hl, -1, l, 1); if (show > 0.02) q2.lerp(tip.set(-0.42, -0.5, -0.3), show); hl.set(q2, [0.75, -0.25, -0.6], [0.45, 0.8, -0.35], 'pinch'); if (show > 0.98) hl.hide(); if (t > 6.9 && !set.gl) { set.gl = true; sfx.glint(); }
    }
    // Over to him, back past his ear, and gone
    function handover(dt, t, f, step) {
      const P = g.player, G = T.group, o = T.tanto; if (!dart) { g.cut(0.4); set.hands.done(); set.box.removeFromParent(); set.s.m.geometry.dispose(); set = null; dart = makeDart(); dart.scale.setScalar(1.25); g.scene.add(dart); P.group.visible = true; f.side = clear(f.side, P.pos, G.position); A.film(g, 9, f, false, 2.5, 1.55, 1.0, 1.15); say(made++ ? PLANE.again : PLANE.made); }
      const k = (a, b) => smooth(clamp((t - a) / (b - a), 0, 1)), y = T.a, sx = Math.sin(y), sz = Math.cos(y), at = (fw, h, sd, v) => v.set(G.position.x + sx * fw - sz * sd, h, G.position.z + sz * fw + sx * sd); // sd: his right hand's side
      P.group.rotation.y += angDiff(P.group.rotation.y, t < 4.4 ? Math.atan2(G.position.x - P.pos.x, G.position.z - P.pos.z) : y) * Math.min(1, dt * 7); const mid = hold.set((P.pos.x * 0.52 + G.position.x * 0.48), 1.04, (P.pos.z * 0.52 + G.position.z * 0.48)); if (t < 1.25) P.reach = { R: (f.pr = (f.pr || P.palm('R', new V3()).clone()).lerp(mid, Math.min(1, dt * 9))) }; else P.reach = null; P.update(dt, 0);
      if (t > 0.35) { f.tr ||= o.palm('R', new V3()).clone(); const goal = t < 1.35 ? mid : t < 2.6 ? at(0.42, 1.08, 0.12, a0) : t < 3.75 ? at(-0.16, 1.52, 0.34, a0) : at(0.62, 1.62, 0.16, a0); f.tr.lerp(goal, 1 - Math.exp(-dt * (t < 3.75 ? 7 : 24))); if (t > 4.6) o.reach = null; else o.reach = { R: f.tr }; }
      if (step(1.05)) sfx.paper(); if (step(2.5)) say(PLANE.ready); if (step(3.75)) sfx.whoosh();
      if (t < 3.86) { (t < 1.05 ? P : o).palm('R', tip); dart.position.copy(tip); const yaw = t < 1.05 ? P.group.rotation.y + 0.9 : y; f.dy = f.dy === undefined ? yaw : f.dy + angDiff(f.dy, yaw) * Math.min(1, dt * 7); dart.rotation.set(-0.12 - k(2.7, 3.4) * 0.3 + k(3.75, 3.86) * 0.2, f.dy, 0, 'YXZ'); }
      else if (dart.visible) { dart.visible = false; fly.start(dart.position, T.s, T.side * 11.1, T.dir, y); f.go = true; return watch(dt, true, tidy); }
      A.film(g, dt, f, false, 2.5, 1.55, 1.0, 1.15);
    }
  }
  // Riding along behind it, for as long as you like
  function watch(dt, fresh, tidy) {
    const P = g.player, cam = g.camera; let t = fresh ? 0 : 2; const from = cam.position.clone(), look = (g.lookAtV || cam.getWorldDirection(new V3()).add(cam.position)).clone(); g.petting = null; g.control = false; g.vel = 0; if (!fresh) g.cut(0.5); let done = false, back = 4, melt = !fresh;
    const end = (skip) => { if (done) return; done = true; const i = g.temp?.indexOf(gone); if (i >= 0) g.temp.splice(i, 1); g.seat = g.stand = g.taps = g.sunAt = null; tidy?.(); if (!skip) { g.cut(0.5); g.control = true; g.grace = 2.5; } g.snap = true; g.vel = 0; }, gone = () => end(true); g.stand = () => end(); g.temp?.push(gone);
    const lines = fresh ? [[1.5, PLANE.gone], [5.2, PLANE.where]] : []; g.taps = [{ label: 'Back to the sidewalk', icon: 'sock', run: () => end() }];
    g.seat = (dt) => {
      t += dt; if (tidy && t > 0.9) T.tanto.reach = null; while (lines.length && t > lines[0][0]) say(lines.shift()[1]); P.group.rotation.y += angDiff(P.group.rotation.y, Math.atan2(fly.p.x - P.pos.x, fly.p.z - P.pos.z)) * Math.min(1, dt * 3); P.update(dt, 0); const { input } = g; g.swing = clamp((g.swing || 0) - input.lookX * 0.005, -2.6, 2.6); if (Math.abs(input.lookX) < 0.1) g.swing *= Math.exp(-dt * 0.5); input.lookX = input.lookY = 0;
      const y = fly.yaw + g.swing, wide = fly.move?.k === 'loop' ? 1 : fly.move?.k === 'turn' ? 0.4 : 0, far = (back = lerp(back, 4 + wide * 3.2, 1 - Math.exp(-dt * 2.2))) * (cam.aspect < 0.8 ? 1.3 : 1);
      if (fresh && t < 0.5) { look.lerp(fly.p, 1 - Math.exp(-dt * 6)); (g.lookAtV ||= new V3()).copy(look); cam.lookAt(look); g.sunAt = P.pos; return; } const jump = fresh && !melt; if (jump) { melt = true; g.cut(0.45); } const k = jump ? 1 : 1 - Math.exp(-dt * 4.4); C.set(fly.base.x - Math.sin(y) * far, Math.max(1.9, fly.base.y + 1.15), fly.base.z - Math.cos(y) * far); L.copy(fly.base).lerp(fly.p, 0.55); L.y += 0.2; from.lerp(C, k); look.lerp(L, jump ? 1 : 1 - Math.exp(-dt * 7)); cam.position.copy(from); (g.lookAtV ||= new V3()).copy(look); cam.lookAt(look); cam.fov = lerp(cam.fov, g.fov, Math.min(1, dt * 3)); g.sunAt = fly.p; if (input.jump) { input.jump = false; end(); }
    };
  }
  T.pets = () => (near() ? [{ label: 'Fold a paper airplane', icon: 'plane', run: begin }, ...(fly.on ? [{ label: 'Watch it fly', icon: 'bino', run: () => watch(0, false) }] : [])] : []); g.npcs.guests.tanto.pets = T.pets; return { fly, begin, watch };
}
