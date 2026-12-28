// Riding the red trolley. Eighty dollars, any open seat, and all the confetti you can throw.
import * as THREE from 'three';
import { clamp, smooth, lerp, angDiff, rr } from './geo.js';
import { seatY } from './people.js';
import { viewHands } from './viewhands.js';
import { ui, bubble } from './ui.js';
import { sfx } from './audio.js';
import { TOUR } from './config.js';
import { laneD } from './signs.js';

const V3 = THREE.Vector3, FLOOR = 0.82, ROWS = [1.45, 0.5, -0.45, -2.05, -3.5], TOP = 1.18, SEAT = 0.72, TURN = 5, OLD = ['On your left, a hedge! And behind that hedge, a celebrity!', 'On your right, a gate! That is a very famous gate!', 'No photos of the hedges, please. The hedges have lawyers.'];
// Which side of each row is open once half the tourists have hopped off
const open = (r) => (r % 2 ? 1 : -1);
// Where you can stand: up and down the middle, in front of any bench, and by the step
function stay(p) { p.z = clamp(p.z, -3.95, 2.95); let w = p.z > 1.98 ? 0.86 : 0.17; ROWS.forEach((z) => { if (p.z > z + 0.3 && p.z < z + 0.56) w = 0.8; }); p.x = clamp(p.x, -w, w); }

const HUES = ['#ff5a5f', '#ffb400', '#2ec4b6', '#5b8def', '#ff7ac6', '#fff3d6', '#8fd14f', '#b388eb'], N = 640;
function makeConfetti(scene) {
  const geo = new THREE.PlaneGeometry(0.055, 0.085), m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7, emissive: '#ffffff', emissiveIntensity: 0.08 }), N), O = new THREE.Object3D(), c = new THREE.Color(); m.frustumCulled = false; m.visible = false; const L = Array.from({ length: N }, (_, i) => { m.setColorAt(i, c.set(HUES[i % 8])); O.scale.setScalar(0); O.updateMatrix(); m.setMatrixAt(i, O.matrix); return { on: false, p: new V3(), v: new V3(), r: new V3(), w: new V3(), t: 0, s: 1 }; }); scene.add(m); let at = 0, live = 0;
  return { burst(p, d, v, n = 80) { m.visible = true; for (let i = 0; i < n; i++) { const q = L[at++ % N]; if (!q.on) live++; q.on = true; q.t = 0; q.p.copy(p); const k = rr(0.35, 1) * 5.6; q.v.set(d.x * k + rr(-1.5, 1.5) + v.x, d.y * k + rr(0.4, 3.1), d.z * k + rr(-1.5, 1.5) + v.z); q.r.set(rr(0, 6), rr(0, 6), rr(0, 6)); q.w.set(rr(-9, 9), rr(-9, 9), rr(-9, 9)); q.s = rr(0.7, 1.35); q.f = rr(0, 6); } },
    tick(dt) { if (!live) return; for (let i = 0; i < N; i++) { const q = L[i]; if (!q.on) continue; q.t += dt; const down = q.p.y < 0.035; if (!down) { const k = Math.exp(-dt * 1.9); q.v.x *= k; q.v.z *= k; q.v.y = Math.max(-1.15, q.v.y - 6.4 * dt); q.p.addScaledVector(q.v, dt); q.p.x += Math.sin(q.t * 4 + q.f) * 0.5 * dt; q.p.z += Math.cos(q.t * 3.3 + q.f) * 0.5 * dt; q.r.addScaledVector(q.w, dt); } else { q.p.y = 0.03; q.r.x = -Math.PI / 2; q.r.y = 0; } const fade = 1 - smooth((q.t - 9) / 1.5); if (q.t > 10.5) { q.on = false; live--; } O.position.copy(q.p); O.rotation.set(q.r.x, q.r.y, q.r.z); O.scale.setScalar(Math.max(0, q.s * fade)); O.updateMatrix(); m.setMatrixAt(i, O.matrix); } m.instanceMatrix.needsUpdate = true; if (!live) m.visible = false; } };
}

export function createTour(g) {
  const N0 = g.npcs, R = g.street.road, T = N0.traffic.find((t) => t.tr), { car, guide } = T.tr, stop = { s: 0, dir: 1, only: T, off: true }, paper = makeConfetti(g.scene), W = new V3(), D = new V3(), V = new V3(); let on = null, rides = 0; N0.stops.push(stop); T.tr.riding = () => !!on;
  const say = (t, wait) => bubble(guide.group, t, { who: 'Tour guide', y: 2.4, t: 4.6, wait }), far = () => { const p = car.group.position, q = g.player.pos; return Math.hypot(p.x - q.x, p.z - q.z); };
  const can = () => !on && g.control && g.outside && !g.world && !g.air && !g.ride && !g.scoot && !g.petting && !g.driving && !g.reeling && car.group.visible && T.s > 56 && T.s < R.length - 24 && far() < 15;
  // Stop, wave, and up the step
  function board() {
    if (!can() || !g.money.buy(TOUR.price)) return; sfx.coin(); sfx.trolley(car.group.position); const pl = g.player, s = on = { t: 0, x: -0.75, z: 2.45, step: 0, sit: null, fp: g.fp, n: 0, talk: 16, facts: rides % 6, lean: 0, look: 0, turn: null, wave: 9, party: 0, busA: car.group.rotation.y };
    g.control = false; g.vel = 0; g.taps = [{ label: 'Hop on', icon: 'bus', busy: true, run() {} }]; pl.pose('wave'); stop.s = T.s + T.dir * 4; stop.dir = T.dir; stop.off = false; ui.hint('', 1); g.temp?.push(s.tidy = () => { if (on === s) off(true); }); g.stand = () => off(); g.seat = () => {};
  }
  function inside(s) { // the melt from the sidewalk to the top of the step
    g.cut(0.5); s.step = 1; s.in = 0; g.player.pose(null); g.fp = true; g.low = 0.2; g.camYaw = car.group.rotation.y + Math.PI / 2; g.camPitch = 0.12; g.fpv = null; g.snap = true; car.crowd[1].visible = false; s.hands = viewHands(g); s.busA = car.group.rotation.y;
    const again = rides++ > 0; g.after(0.5, () => { if (on === s) say(again ? TOUR.again : TOUR.hello); }); g.after(1.6, () => { if (on === s) { stop.off = true; sfx.trolley(car.group.position); } }); ui.hint(matchMedia('(pointer: coarse)').matches ? 'Walk down the bus and pick a seat' : 'Walk down the bus and pick a seat. V to see it from outside', 5);
  }
  function off(now) {
    const s = on; if (!s) return; if (!now && s.step === 1) { if (s.turn) return; if (!s.out) { s.out = true; s.sit = null; g.player.pose(null); stop.s = T.s + T.dir * 5; stop.dir = T.dir; stop.off = false; sfx.trolley(car.group.position); } return; }
    if (!now) g.cut(0.5); on = null; stop.off = true; g.seat = g.stand = g.taps = null; g.low = 0; s.hands?.done(); car.crowd[1].visible = true; const i = g.temp?.indexOf(s.tidy); if (i >= 0) g.temp.splice(i, 1);
    if (s.step) { const side = -T.dir, q = N0.heading(R, clamp(T.s - T.dir * 1, 50, R.length - 20), side * 10.4, T.dir), p = g.player; p.pos.set(q.x, 0, q.z); p.pos.y = g.street.groundY(q.x, q.z); p.group.rotation.y = q.a + side * -Math.PI / 2; g.camYaw = q.a; g.camPitch = 0.2; g.fp = s.fp; } g.player.pose(null); g.player.group.visible = true; g._s = undefined; g.vel = 0; g.snap = true; g.fpv = null; if (!now) { g.control = true; g.grace = 2.5; say(TOUR.bye); }
  }
  // A fistful of paper out of whichever window you're looking at
  function toss() {
    const s = on; if (!s || s.wave < 0.34) return; s.wave = 0; s.boom = false; s.n++; sfx.whoosh(); if (s.n % 5 === 1 && s.party < 1) { s.party = 8; g.after(0.6, () => { if (on === s) say(TOUR.party[Math.floor(s.n / 5) % 3]); }); s.talk = Math.max(s.talk, 14); }
  }
  const row = (s) => { let b = null, n = 0.62; ROWS.forEach((z, r) => { const d = Math.abs(s.z - (z + 0.36)) + (Math.sign(s.x) === -open(r) ? 0.15 : 0); if (d < n) { n = d; b = r; } }); return b; };
  // Runs right after the trolley has moved, so you and the bus never come apart
  T.tr.after = (dt) => {
    const s = on; if (!s) return; const pl = g.player, G = car.group, A = G.rotation.y; s.t += dt;
    if (s.step === 0) { pl.group.rotation.y += angDiff(pl.group.rotation.y, Math.atan2(G.position.x - pl.pos.x, G.position.z - pl.pos.z)) * Math.min(1, dt * 8); pl.update(dt, 0); g.film(dt); if ((T.v < 0.3 && s.t > 0.8) || s.t > 4) { stop.s = T.s + T.dir * 2; T.v = 0; inside(s); } else return; }
    const da = angDiff(s.busA, A); s.busA = A; g.camYaw += da; if (g.fpv) g.fpv.yaw += da; if (g.view) g.view.yaw += da; g.lookAround(); const { input } = g, mag = Math.min(1, Math.hypot(input.x, input.y)); s.in += dt;
    if (s.out && T.v < 0.25) { s.step = 2; return off(); }
    // On your feet
    if (!s.sit && !s.out) { if (mag > 0.05) { const a = g.camYaw + Math.atan2(-input.x, input.y) - A, v = 1.75 * mag * dt; s.x += Math.sin(a) * v; stay(s); s.z += Math.cos(a) * v; stay(s); if (g.fp) pl.group.rotation.y = g.camYaw; else pl.group.rotation.y += angDiff(pl.group.rotation.y, a + A) * Math.min(1, dt * 12); } else pl.group.rotation.y += da; }
    const r = s.sit ? null : row(s), y = FLOOR; if (s.sit) { const q = s.sit; q.t = Math.min(1, q.t + dt / 0.55); const k = smooth(q.t); s.x = lerp(q.x0, q.x, k); s.z = lerp(q.z0, q.z, k); g.low = lerp(0.2, 0.42, k); s.y = lerp(FLOOR, q.y, k); pl.group.rotation.y += angDiff(pl.group.rotation.y, A) * Math.min(1, dt * 10); if (g.fp && q.t < 1) g.camYaw += angDiff(g.camYaw, A + open(q.r) * 1.05) * Math.min(1, dt * 6); if (k > 0.45 && pl.poseName !== 'sit') pl.pose('sit'); if (q.t === 1 && q.moved === undefined) q.moved = mag > 0.2 ? 0 : 1; if (q.t === 1 && !q.moved && mag < 0.1) q.moved = 1; if ((q.moved && mag > 0.6) || input.jump) rise(s); } else { g.low = lerp(g.low, 0.2 + Math.min(0.13, Math.abs(s.lean) * 0.2), Math.min(1, dt * 7)); s.y = lerp(s.y ?? y, y, Math.min(1, dt * 9)); } input.jump = false;
    // Look out of a window with nobody in front of it and you lean right up to it
    const a = angDiff(A, g.camYaw), sx = Math.sin(a), near = s.sit ? s.sit.r : r, clear = near !== null ? open(near) === Math.sign(sx) : s.z > 1.9 && Math.sign(sx) < 0, goal = g.fp && Math.abs(sx) > 0.55 && clear && mag < 0.2 ? Math.sign(sx) * (s.sit ? 1.0 : 0.95) : s.x; s.lean = lerp(s.lean, goal - s.x, 1 - Math.exp(-dt * 3.6));
    const c = Math.cos(A), n = Math.sin(A), px = s.x + (g.fp ? s.lean : 0); pl.pos.set(G.position.x + px * c + s.z * n, s.y, G.position.z - px * n + s.z * c); pl.update(dt, s.sit ? 0 : mag * 1.5);
    if (g.fp) g.film(dt); else outside(dt);
    // The throw: hand back, hand out, paper everywhere
    s.wave += dt; s.party -= dt; const h = s.hands; if (s.wave < 0.62) { const k = s.wave / 0.62, o = smooth(k / 0.38), back = smooth((k - 0.62) / 0.38), left = sx > 0 && Math.abs(sx) > 0.3; const H = left ? h.L : h.R, q = left ? -1 : 1; h[left ? 'R' : 'L'].hide(); if (g.fp) H.set(W.set(q * lerp(0.42, 0.2, o), lerp(-0.42, -0.02, o) - back * 0.45, lerp(-0.3, -0.62, o) + back * 0.2), [0, k < 0.25 ? 0 : 0.5, -1], [-q * 0.15, 1, -0.35 * o], k < 0.25 ? 'fist' : 'flat'); else { h.R.hide(); h.L.hide(); } if (s.wave > 0.16 && !s.boom) { s.boom = true; burst(sx); } } else { h.R.hide(); h.L.hide(); }
    if ((s.talk -= dt) < 0 && !s.out) { s.talk = rr(17, 24); const L = [...TOUR.facts, ...OLD]; say(L[(s.facts = s.facts + 1) % L.length], true); }
    // End of the line: the whole street is a turntable
    const throwing = { label: 'Throw confetti', icon: 'party', run: toss }; let two = null; if (s.out) two = { label: 'Hop off', icon: 'sock', busy: true, run() {} }; else if (s.sit) two = { label: 'Stand up', icon: 'up', run: () => rise(s) }; else if (s.z > 1.95 && s.x < 0.1) two = { label: s.turn || T.turn ? 'Turning around' : 'Hop off', icon: 'sock', run: () => off() }; else if (r !== null) two = { label: 'Sit here', icon: 'sofa', run: () => take(s, r) };
    g.taps = two ? [throwing, two] : [throwing];
  };
  const take = (s, r) => { sfx.rustle(); s.sit = { r, t: 0, x0: s.x, z0: s.z, x: open(r) * SEAT, z: ROWS[r] + 0.02, y: seatY(g.player, TOP) }; }, rise = (s) => { const r = s.sit.r; s.sit = null; g.player.pose(null); s.z = ROWS[r] + 0.42; s.x = open(r) * 0.3; stay(s); sfx.rustle(); };
  function burst(sx) { // out of the window you face, or straight up and over if you're looking down the bus
    const s = on, A = car.group.rotation.y, side = Math.abs(sx) > 0.3 ? Math.sign(sx) : s.sit ? open(s.sit.r) : s.x < 0 ? -1 : 1, c = Math.cos(A), n = Math.sin(A), lz = s.z + 0.12; W.set(car.group.position.x + side * 1.32 * c + lz * n, s.sit ? 1.95 : 2.1, car.group.position.z - side * 1.32 * n + lz * c); D.set(side * c + 0.28 * n, 0.32, -side * n + 0.28 * c).normalize(); V.set(n * T.v, 0, c * T.v); paper.burst(W, D, V, 115); sfx.pop(W); s.cheer = 1.4; T.tr.cheer = 1.6; navigator.vibrate?.(20);
  }
  // The view from alongside, for watching your own parade
  function outside(dt) { const p = car.group.position, y = g.camYaw, q = clamp(g.camPitch, -0.05, 0.9), up = g.camera.aspect < 0.8 ? 1.35 : 1, d = 7.6 * up, L = W.set(p.x, 1.75, p.z), C = g.camera; D.set(L.x - Math.sin(y) * Math.cos(q) * d, L.y + Math.sin(q) * d + 0.3, L.z - Math.cos(y) * Math.cos(q) * d); { const e = R.project(D.x, D.z), lim = 6.6; if (Math.abs(e.d) > lim) { const w = R.at(e.s, Math.sign(e.d) * lim); D.x = w.x; D.z = w.z; } } C.position.copy(D); /* over the road, never in the trees */ (g.lookAtV ||= new V3()).copy(L); C.fov = lerp(C.fov, g.fov, Math.min(1, dt * 8)); C.lookAt(L); }
  g.everyFrame.add((dt) => {
    paper.tick(dt); if (!T.tr) return; T.sp = can() ? 2.3 : 5.4;
    if (on && g.fp !== on.was) { on.was = g.fp; if (!g.fp && on.step) { g.camYaw = car.group.rotation.y - 2.3; g.camPitch = 0.22; } else if (on.step === 1 && on.in > 0.1) g.camYaw = car.group.rotation.y; }
  });
  // Ends of the line, and the far side of any roadwork
  T.tr.ends = () => { const B = N0.block; return [B && T.s > B.b ? B.b + 13 : 60, B && T.s < B.a ? B.a - 13 : R.length - 26]; };
  T.tr.lane = laneD;
  return { offers: () => (can() ? [{ label: `Hop on · $${TOUR.price}`, icon: 'bus', run: board }] : []), get on() { return on; }, board, off };
}
