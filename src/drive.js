// Driving. Hand it any car from cars.js and it's yours: gas, brake, reverse and steering off the same keys or joystick you walk with.
// Lucky's valet uses it. A car of your own can use it later.
import * as THREE from 'three';
import { angDiff, box, clamp, lerp, mesh, xf, MAT } from './geo.js';
import { addCircle, collide, hitsBuilding, removeCircle } from './street.js';
import { input } from './input.js';
import { sfx } from './audio.js';
import { ui } from './ui.js';

const ease = (dt, r) => 1 - Math.exp(-dt * r), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const BASE = 2.9, REAR = 1.45, LOCK = 0.66; // wheelbase, how far back the rear axle sits, and the most the front wheels turn
const reach = (car) => { const r = car.hw * 0.97; return { r, at: [car.half - r, 0, r - car.half] }; }; // three circles, nose to tail
// The car you're driving is closer cut: a row of circles down the middle and a small one in each corner. Every other car is a box
const outline = (car) => { const r = car.hw * 0.97, l = car.half - r, k = 0.36; return [...[1, 0.5, 0, -0.5, -1].map((t) => ({ e: l * t, w: 0, r })), ...[1, -1].flatMap((s) => [1, -1].map((t) => ({ e: (car.half * 0.98 - k) * t, w: (car.hw * 0.98 - k) * s, r: k })))]; };
const boxes = []; export const parked = (car, x, z, a) => { const b = { x, z, a, half: car.half * 0.98, hw: car.hw * 0.98 }; boxes.push(b); return () => boxes.splice(boxes.indexOf(b), 1); };
function clear(q, r, b, a = b.a) { // pushes a circle out of a box
  const dx = q.x - b.x, dz = q.z - b.z, s = Math.sin(a), c = Math.cos(a), u = dx * s + dz * c, w = dx * c - dz * s, cu = clamp(u, -b.half, b.half), cw = clamp(w, -b.hw, b.hw); let ou = u - cu, ow = w - cw; const d = Math.hypot(ou, ow); if (d >= r) return false;
  if (d > 1e-5) { const k = (r - d) / d; ou *= k; ow *= k; } else { const pu = b.half - Math.abs(u) + r, pw = b.hw - Math.abs(w) + r; ou = pu < pw ? pu * (Math.sign(u) || 1) : 0; ow = pu < pw ? 0 : pw * (Math.sign(w) || 1); } q.x += ou * s + ow * c; q.z += ou * c - ow * s; return true;
}

// A car standing still: people walk round it, and can jump up on it. Call what comes back to take it away again
// Hold Shift for the turbo. It takes a moment to spool, whistles while it does, and lets the air out when you lift
export function turbo(motor, on = {}) {
  let k = 0, up = false, quiet = 0; return { get k() { return k; }, tick(dt, want, at) {
    quiet -= dt; if (want && !up) { up = true; if (quiet <= 0) { quiet = 0.5; sfx.spool(at); navigator.vibrate?.(25); } } else if (!want && up) { up = false; if (k > 0.45) sfx.blowoff(at); }
    k = lerp(k, want ? 1 : 0, ease(dt, want ? 2.6 : 4)); motor.boost = k; return k;
  } };
}

export function solid(car) {
  const G = car.group, { r, at } = reach(car), top = new THREE.Box3().setFromObject(G).max.y, a = G.rotation.y;
  const l = at.map((o, i) => { const c = addCircle(G.position.x + Math.sin(a) * o, G.position.z + Math.cos(a) * o, r * 0.95); c.top = top * (i === 0 ? 0.66 : 0.96); return c; }), off = parked(car, G.position.x, G.position.z, a); return () => { off(); l.forEach(removeCircle); };
}

// Cars come with each pair of wheels in one piece. The front pair has to come apart to steer
function steering(car) {
  const i = car.spin.findIndex((w) => w.position.z > 0), axle = car.spin[i]; if (!axle) return []; const m = axle.children[0], P = m.geometry.attributes.position.array, out = []; car.spin.splice(i, 1); axle.removeFromParent();
  for (const s of [1, -1]) {
    const keep = []; for (let t = 0; t < P.length; t += 9) if ((P[t] + P[t + 3] + P[t + 6]) * s > 0) keep.push(t); let x = 0; for (const t of keep) x += (P[t] + P[t + 3] + P[t + 6]) / 3 / keep.length;
    const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const A = m.geometry.attributes[k].array, o = new Float32Array(keep.length * 9); keep.forEach((t, j) => o.set(A.subarray(t, t + 9), j * 9)); g.setAttribute(k, new THREE.BufferAttribute(o, 3)); } g.translate(-x, 0, 0);
    const hub = new THREE.Group(), w = new THREE.Group(), q = new THREE.Mesh(g, m.material); q.castShadow = true; w.add(q); hub.add(w); hub.position.set(x, axle.position.y, axle.position.z); car.inner.add(hub); car.spin.push(w); out.push(hub);
  } return out;
}

// Where you've hit something: a big sticking plaster, right on the spot
const plaster = () => { const l = [xf(box(0.62, 0.2, 0.03, '#e3a878', 0.03), 0, 0, 0), xf(box(0.2, 0.17, 0.045, '#f3d3b2', 0.02), 0, 0, 0)]; for (const x of [-0.24, -0.16, 0.16, 0.24]) for (const y of [-0.045, 0.045]) l.push(xf(box(0.024, 0.024, 0.04, '#b9774a', 0), x, y, 0)); return mesh(l, MAT, false, true); };
const ray = new THREE.Raycaster();
function patch(car, out) {
  const G = car.group; G.updateMatrixWorld(true); const a = Math.atan2(out.x, out.z), far = 5; let hit = null;
  for (const y of [0.72, 0.6, 0.85]) { const from = V3(out.at.x + Math.sin(a) * far, y, out.at.z + Math.cos(a) * far); ray.set(from, V3(-Math.sin(a), 0, -Math.cos(a))); ray.far = far + 2.5; hit = ray.intersectObject(car.inner, true).find((h) => !h.object.userData.plaster && h.face); if (hit) break; } if (!hit) return;
  const m = plaster(), n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), n), i = G.getWorldQuaternion(new THREE.Quaternion()).multiply(car.inner.quaternion).invert(); m.userData.plaster = true;
  m.position.copy(car.inner.worldToLocal(hit.point.clone().addScaledVector(n, 0.02))); m.quaternion.copy(i.multiply(q)).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), (Math.random() - 0.5) * 1.1)); m.scale.setScalar(1.15); car.inner.add(m);
}

// o: { limits: [s0, s1] how far along the road you can take it, far: what to say if you try, dents: lines to shout, max: top speed }
export function createDrive(g, car, o = {}) {
  const R = g.street.road, C = g.street.circle, G = car.group, at = outline(car), hubs = steering(car), top = o.max || 12.5, cam = { yaw: 0, lx: 0, ly: 0, near: 0, D: 0 };
  const D = { car, x: G.position.x, z: G.position.z, a: G.rotation.y, v: 0, st: 0, dents: 0, goal: null, hold: false, honks: 0, h: new THREE.Box3().setFromObject(G).max.y }, motor = { g: G, v: 0.5 }, stops = [{ dir: -1, s: 0, off: true }, { dir: 1, s: 0, off: true }];
  // First person rides just in front of the windshield, clear of the hood whatever shape it is
  const nose = (() => { const z = car.half * 0.44, a = G.rotation.y; let y = 0.9; G.updateMatrixWorld(true); for (let k = -0.35; k <= 0.9; k += 0.25) for (const w of [-0.3, 0, 0.3]) { const l = z + k; ray.set(V3(G.position.x + Math.sin(a) * l + Math.cos(a) * w, 4, G.position.z + Math.cos(a) * l - Math.sin(a) * w), V3(0, -1, 0)); ray.far = 4; const h = ray.intersectObject(car.inner, true)[0]; if (h) y = Math.max(y, h.point.y); } return { z, y: y + 0.24 }; })();
  const boost = turbo(motor); let sore = 0, rev = 0, pv = 0, pitch = 0, roll = 0, told = 0, slow = 0, tn = 0;

  // ---------- Bumping into things ----------
  const traffic = (q, r) => { for (const t of g.npcs.traffic) { const T = t.car.group; if (!T.visible || t.car === car || Math.hypot(T.position.x - q.x, T.position.z - q.z) > t.car.half + r + 1) continue; if (clear(q, r, { x: T.position.x, z: T.position.z, half: t.car.half * 0.98, hw: t.car.hw * 0.98 }, T.rotation.y)) { t.v = 0; return true; } } return false; };
  const lot = (q, r) => { let hit = false; for (const b of boxes) if (Math.abs(b.x - q.x) < 5 && Math.abs(b.z - q.z) < 5) hit = clear(q, r, b) || hit; return hit; };
  const curb = (q, r) => {
    const p = R.project(q.x, q.z), side = Math.sign(p.d) || 1; let hit = null; if (Math.abs(p.d) + r > 9.02 && !(p.d > 0 && p.d < 15 && Math.abs(C.project(q.x, q.z).d) < 4.4)) { const e = R.at(p.s, side * (9.02 - r)); q.x = e.x; q.z = e.z; hit = 'curb'; }
    if (o.limits) { const s = clamp(p.s, ...o.limits); if (s !== p.s) { const e = R.at(p.s, 0), f = R.at(s, 0); q.x += f.x - e.x; q.z += f.z - e.z; hit = 'end'; if (told <= 0) { told = 6; ui.hint(o.far || '', 3500); } } } return hit;
  };
  function bump(kind, i, p, n, hard) {
    if (kind === 'end' || hard < (kind === 'curb' ? 4.8 : 1.4) || sore > 0) return; sore = 1; D.dents++; sfx.crunch(G.position); navigator.vibrate?.(60); const l = o.dents?.[kind === 'curb' ? 'curb' : 'car'] || o.dents?.car; const off = o.onDent?.(D.dents); if (l) ui.alert(l[tn++ % l.length] + (off ? ` −${off}` : ''), !!off);
    patch(car, { x: -n.x, z: -n.z, at: p }); if (kind === 'traffic') setTimeout(() => sfx.honk(G.position), 350);
  }
  function settle() {
    for (let k = 0; k < 2; k++) at.forEach(({ e, w, r }, i) => {
      const s = Math.sin(D.a), c = Math.cos(D.a), p = { x: D.x + s * e + c * w, y: 0, z: D.z + c * e - s * w }, q = { ...p }; let kind = traffic(q, r) ? 'traffic' : lot(q, r) ? 'car' : null; const x1 = q.x, z1 = q.z; collide(q, r); if (Math.hypot(q.x - x1, q.z - z1) > 1e-4) kind ||= 'car'; kind = curb(q, r) || kind; // the curb gives way last, so nothing pushes you up onto the sidewalk
      const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l < 1e-4) return; const n = { x: dx / l, z: dz / l }, f = s * n.x + c * n.z, hard = -D.v * f;
      if (hard > 0) { bump(kind, i, p, n, hard); D.v *= 1 - f * f; } const side = dx * c - dz * s, on = dx * s + dz * c; D.x += dx * 0.85; D.z += dz * 0.85; D.a += clamp((side * e - on * w) / (e * e + w * w + 1.3) * 0.7, -0.06, 0.06);
    });
  }

  // ---------- A marked space ----------
  // How far off you are: u toward the curb, w to the side, da crooked. Backing in counts too
  D.fit = (S = D.goal) => { const dx = D.x - S.x, dz = D.z - S.z, s = Math.sin(S.a), c = Math.cos(S.a); let da = angDiff(D.a, S.a); const back = Math.abs(da) > Math.PI / 2; if (back) da = angDiff(D.a, S.a + Math.PI); return { u: dx * s + dz * c, w: dx * c - dz * s, da, back, far: Math.hypot(dx, dz) }; };
  const guide = (step) => { const S = D.goal; if (!S) return; const f = D.fit(S); if (Math.abs(f.u) > 5.6 || Math.abs(f.w) > 1.8 || Math.abs(f.da) > 0.66) return; const k = 1 - Math.exp(-Math.abs(step) * (input.touch ? 0.62 : 0.4)); D.a += f.da * k; D.x -= Math.cos(S.a) * f.w * k * 0.8; D.z += Math.sin(S.a) * f.w * k * 0.8; }; // a light hand on the wheel for the last few metres

  // ---------- Every frame ----------
  D.tick = (dt) => {
    sore -= dt; told -= dt; const m = Math.min(1, Math.hypot(input.x, input.y)); let gas = input.y, turn = input.x;
    if (input.stick) { gas = input.y < -0.42 ? -m : m > 0.14 ? m : 0; turn = clamp(input.x * 1.2, -1, 1); } if (D.hold) gas = turn = 0; if (input.jump) { input.jump = false; sfx.honk(G.position); D.honks++; } const B = boost.tick(dt, input.run && gas > 0.4 && D.v > 0.5, G.position), lim0 = top + B * 7.5, pull = (o.quick || 7.5) + B * 9;
    if (gas > 0.05) { rev = 0; D.v = D.v < 0 ? Math.min(0, D.v + 17 * dt) : D.v < lim0 * gas ? Math.min(lim0 * gas, D.v + pull * (1 - D.v / lim0 * 0.55) * dt) : D.v - Math.min(5 * dt, D.v - lim0 * gas); }
    else if (gas < -0.05) { if (D.v > 0.1) { if (D.v > 8 && slow <= 0) { slow = 1.6; sfx.brake(G.position); } D.v = Math.max(0, D.v - 17 * -gas * dt); rev = 0; } else if ((rev += dt) > 0.12) D.v = Math.max(-4.6, D.v - 6 * -gas * dt); }
    else { rev = 0; D.v -= Math.sign(D.v) * Math.min(Math.abs(D.v), (3.4 + Math.abs(D.v) * 0.25 + (D.hold ? 12 : 0)) * dt); } slow -= dt;
    const lim = Math.min(LOCK, Math.atan(BASE * 8.5 / Math.max(1, D.v * D.v))); D.st = lerp(D.st, turn * lim, ease(dt, 8.5));
    const n = Math.max(1, Math.ceil(Math.abs(D.v) * dt / 0.12)), h = dt / n; for (let i = 0; i < n; i++) { const x = D.x - Math.sin(D.a) * REAR + Math.sin(D.a) * D.v * h, z = D.z - Math.cos(D.a) * REAR + Math.cos(D.a) * D.v * h; D.a -= D.v * Math.tan(D.st) / BASE * h; D.x = x + Math.sin(D.a) * REAR; D.z = z + Math.cos(D.a) * REAR; guide(D.v * h); settle(); }
    // Weight: the nose lifts when you go and dips when you stop, and it leans in the bends
    const ax = clamp((D.v - pv) / dt, -14, 9), ay = -D.v * D.v * Math.tan(D.st) / BASE; pv = D.v; pitch = lerp(pitch, -ax * 0.0042, ease(dt, 7)); roll = lerp(roll, clamp(ay, -9, 9) * 0.0062, ease(dt, 7)); D.place(dt); D.look(dt);
  };
  D.place = (dt = 0) => {
    G.position.set(D.x, 0, D.z); G.rotation.y = D.a; car.inner.rotation.set(pitch, 0, roll); car.roll(D.v * dt); for (const w of hubs) w.rotation.y = -D.st; motor.v = Math.max(0.5, Math.abs(D.v)); const p = g.player; p.pos.set(D.x, 0, D.z); p.group.rotation.y = D.a;
    // Everybody else stops for you, in whichever lane you're across
    const q = R.project(D.x, D.z), e = R.at(q.s, 0), k = Math.sin(D.a) * e.tx + Math.cos(D.a) * e.tz, w = car.hw * Math.abs(k) + car.half * Math.sqrt(Math.max(0, 1 - k * k)); stops[0].s = stops[1].s = q.s; stops[0].off = q.d + w < 0.7 || q.d - w > 3.6; stops[1].off = q.d - w > -0.7 || q.d + w < -3.6;
  };
  // Behind and above, easing round after the car. Up a little higher when you're lining up a space
  D.look = (dt, cut) => {
    const c = g.camera, S = D.goal, f = S && D.fit(S), e = (k) => (cut ? 1 : ease(dt, k)), tall = c.aspect < 1; cam.lx = clamp(cam.lx - input.lookX * 0.0052, -2.6, 2.6); cam.ly = clamp(cam.ly + input.lookY * 0.0044, -0.2, 0.55); input.lookX = input.lookY = 0; input.dragging = Math.max(0, input.dragging - dt); if (!input.dragging && Math.abs(D.v) > 1) { cam.lx *= 1 - ease(dt, 2.2); cam.ly *= 1 - ease(dt, 2.2); }
    cam.yaw = cut ? D.a : cam.yaw + angDiff(cam.yaw, D.a) * e(3.6 + Math.abs(D.v) * 0.12); cam.near = lerp(cam.near, f && f.far < 11 ? 1 : 0, e(2.4)); cam.v = lerp(cam.v || 0, D.v, e(3)); const y = cam.yaw + cam.lx, s = Math.sin(y), k = Math.cos(y);
    if (g.fp) { const w = D.a + cam.lx, sx = Math.sin(D.a), sz = Math.cos(D.a); c.position.set(D.x + sx * nose.z, nose.y, D.z + sz * nose.z); (g.lookAtV ||= V3(0, 0, 0)).set(c.position.x + Math.sin(w) * 4, nose.y - lerp(0.35, 1.1, cam.near) - cam.ly * 3, c.position.z + Math.cos(w) * 4); c.fov = lerp(c.fov, g.fov + 8 + boost.k * 9, e(8)); c.lookAt(g.lookAtV); return; }
    const pitch0 = lerp(0.29, tall ? 0.78 : 0.66, cam.near) + cam.ly, D0 = (tall ? 8.2 : 7.2) + cam.near * (tall ? 2.6 : 1.4), on = lerp(1.5, tall ? -1.7 : input.touch ? -0.3 : 0.6, cam.near); let far = D0; for (let q = 2.5; q <= D0; q += 0.4) if (hitsBuilding(D.x - s * Math.cos(pitch0) * q, D.z - k * Math.cos(pitch0) * q)) { far = q - 0.7; break; } cam.D = cut ? far : lerp(cam.D, far, e(far < cam.D ? 9 : 3));
    c.position.set(D.x - s * Math.cos(pitch0) * cam.D, 1.05 + Math.sin(pitch0) * cam.D, D.z - k * Math.cos(pitch0) * cam.D); (g.lookAtV ||= V3(0, 0, 0)).set(D.x + s * on, 0.95, D.z + k * on); c.fov = lerp(c.fov, g.fov + clamp(cam.v / top, 0, 1) * 7 + boost.k * 11, e(5)); c.lookAt(g.lookAtV);
  };

  D.start = () => { g.control = false; g.driving = D; g.npcs.clearHazards(); g.npcs.stops.push(...stops); g.motors.push(motor); g.player.group.visible = false; input.jump = false; input.lookX = input.lookY = 0; D.place(); D.look(0, true); };
  // Climb out: driver's side if there's room, or whichever side has some. Leaves you standing there, facing `to`
  D.stop = (to) => {
    D.v = 0; pitch = roll = 0; D.place(); g.driving = null; for (const s of stops) g.npcs.stops.splice(g.npcs.stops.indexOf(s), 1); g.motors.splice(g.motors.indexOf(motor), 1); D.free = solid(car); const c = Math.cos(D.a), s = Math.sin(D.a), w = car.hw + 0.5, l = car.half + 0.6;
    let best = null; for (const [x, z] of [[w, 0.2], [w, -1], [-w, 0.2], [-w, -1], [0, -l], [0, l], [w + 0.5, -l], [-w - 0.5, -l]]) { const q = { x: D.x + c * x + s * z, y: 0, z: D.z - s * x + c * z }, x0 = q.x, z0 = q.z; collide(q, 0.34); const off = Math.hypot(q.x - x0, q.z - z0); if (!best || off < best.off - 0.02) best = { off, x: q.x, z: q.z }; if (off < 0.01) break; }
    const p = g.player; p.pos.set(best.x, g.street.groundY(best.x, best.z), best.z); p.group.visible = true; p.group.rotation.y = g.camYaw = to ? Math.atan2(to.x - best.x, to.z - best.z) : D.a; p.pose(null, 1); g.camPitch = 0.2; g.vel = 0; g.snap = true;
  };
  return D;
}
