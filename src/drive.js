// Driving. Hand it any car from cars.js and it's yours: gas, brake, reverse and steering off the same keys or joystick you walk with.
// Go wherever it fits: road, curb, sidewalk, lawn. Each wheel finds its own ground and the body leans to suit. First person is cockpit.js; people in the way are smush.js.
// Lucky's valet uses it. A car of your own can use it later.
import * as THREE from 'three';
import { angDiff, box, clamp, lerp, mesh, xf, MAT } from './geo.js';
import { addCircle, collide, folk, hitsBuilding, removeCircle } from './street.js';
import { inTown, out } from './coast.js';
import { dip } from './curb.js';
import { makeCockpit } from './cockpit.js';
import { openUp, takeSeat } from './wheelman.js';
import { input } from './input.js';
import { sfx } from './audio.js';
import { ui } from './ui.js';

const ease = (dt, r) => 1 - Math.exp(-dt * r), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const BASE = 2.9, REAR = 1.45, LOCK = 0.66; // wheelbase, how far back the rear axle sits, and the most the front wheels turn
const reach = (car) => { const r = car.hw * 0.97; return { r, at: [car.half - r, 0, r - car.half] }; }; // three circles, nose to tail
// The car you're driving is closer cut: a row of circles down the middle and a small one in each corner. Every other car is a box
const outline = (car) => { const r = car.hw * 0.97, l = car.half - r, k = 0.36; return [...[1, 0.5, 0, -0.5, -1].map((t) => ({ e: l * t, w: 0, r })), ...[1, -1].flatMap((s) => [1, -1].map((t) => ({ e: (car.half * 0.98 - k) * t, w: (car.hw * 0.98 - k) * s, r: k })))]; };
const boxes = []; export const parked = (car, x, z, a) => { const b = { x, z, a, half: car.half * 0.98, hw: car.hw * 0.98 }; boxes.push(b); return () => boxes.splice(boxes.indexOf(b), 1); };
// Is there room for a car here?
export const spotFree = (x, z, a, half, hw) => { const s = Math.sin(a), c = Math.cos(a), r = hw * 0.85; for (const e of [half - r, half / 2, 0, -half / 2, r - half]) { const X = x + s * e, Z = z + c * e, q = { x: X, y: 0, z: Z }; if (boxes.some((b) => Math.abs(b.x - X) < 5 && Math.abs(b.z - Z) < 5 && clear(q, r, b))) return false; collide(q, r); if (Math.hypot(q.x - X, q.z - Z) > 0.05) return false; } return true; };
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

// Left on a hill, it sits the way the hill does
const lay = (car, D, plane, feel) => { if (inTown(D.x, D.z)) return; const P = plane(feel(D.x, D.z, D.a)); car.inner.rotation.set(-P.n, 0, P.l); };
export function solid(car) {
  const G = car.group, { r, at } = reach(car), y = G.position.y, top = new THREE.Box3().setFromObject(G).max.y - y, a = G.rotation.y;
  const l = at.map((o, i) => { const c = addCircle(G.position.x + Math.sin(a) * o, G.position.z + Math.cos(a) * o, r * 0.95); c.top = y + top * (i === 0 ? 0.66 : 0.96); return c; }), off = parked(car, G.position.x, G.position.z, a); return () => { off(); l.forEach(removeCircle); };
}

// Cars come with each pair of wheels in one piece, without the side nobody sees. The front pair steers, so each gets a hub and a whole wheel of its own
export function steering(car) {
  const i = car.spin.findIndex((w) => w.position.z > 0), axle = car.spin[i]; if (!axle) return []; const m = axle.children[0], out = [], x = car.spec.hw - (car.spec.wheel ? 0.1 : 0.08); car.spin.splice(i, 1); axle.removeFromParent();
  for (const s of [1, -1]) {
    const hub = new THREE.Group(), w = new THREE.Group(), q = new THREE.Mesh(car.tyre(), m.material); q.castShadow = true; w.add(q); hub.add(w); hub.position.set(s * x, axle.position.y, axle.position.z); car.inner.add(hub); car.spin.push(w); out.push(hub);
  } m.geometry.dispose(); return out;
}

// Where you've hit something: a big sticking plaster, right on the spot
const plaster = () => { const l = [xf(box(0.62, 0.2, 0.03, '#e3a878', 0.03), 0, 0, 0), xf(box(0.2, 0.17, 0.045, '#f3d3b2', 0.02), 0, 0, 0)]; for (const x of [-0.24, -0.16, 0.16, 0.24]) for (const y of [-0.045, 0.045]) l.push(xf(box(0.024, 0.024, 0.04, '#b9774a', 0), x, y, 0)); return mesh(l, MAT, false, true); };
const ray = new THREE.Raycaster(), Q = new THREE.Quaternion(), QL = new THREE.Quaternion(), EU = new THREE.Euler();
function patch(car, out) {
  const G = car.group; G.updateMatrixWorld(true); const a = Math.atan2(out.x, out.z), far = 5; let hit = null;
  for (const y of [0.72, 0.6, 0.85]) { const from = V3(out.at.x + Math.sin(a) * far, G.position.y + y, out.at.z + Math.cos(a) * far); ray.set(from, V3(-Math.sin(a), 0, -Math.cos(a))); ray.far = far + 2.5; hit = ray.intersectObject(car.inner, true).find((h) => !h.object.userData.plaster && !h.object.userData.room && h.face && !car.room?.hole(h)); if (hit) break; } if (!hit) return;
  const m = plaster(), n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), n), i = G.getWorldQuaternion(new THREE.Quaternion()).multiply(car.inner.quaternion).invert(); m.userData.plaster = true;
  m.position.copy(car.inner.worldToLocal(hit.point.clone().addScaledVector(n, 0.02))); m.quaternion.copy(i.multiply(q)).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), (Math.random() - 0.5) * 1.1)); m.scale.setScalar(1.15); car.inner.add(m);
}

// o: { dents: lines to shout, onDent: what it costs, max: top speed }
export function createDrive(g, car, o = {}) {
  const G = car.group, K = G.scale.x, at = outline(car), rear = car.spin.find((w) => w.position.z < 0), hubs = steering(car), top = o.max || 12.5, cam = { yaw: 0, lx: 0, ly: 0, near: 0, D: 0, y: 0 };
  const D = { car, mine: true, x: G.position.x, z: G.position.z, a: G.rotation.y, v: 0, st: 0, dents: 0, goal: null, hold: false, honks: 0, ground: 0, h: new THREE.Box3().setFromObject(G).max.y - G.position.y }, motor = { g: G, v: 0.5 };
  // How high the hood is, which decides how high you sit
  const hood = (() => { const a = G.rotation.y; let y = 0; G.updateMatrixWorld(true); for (const e of [0.56, 0.66]) for (const w of [-0.3, 0, 0.3]) { const l = car.half * e; ray.set(V3(G.position.x + Math.sin(a) * l + Math.cos(a) * w, 4, G.position.z + Math.cos(a) * l - Math.sin(a) * w), V3(0, -1, 0)); ray.far = 4; const h = ray.intersectObject(car.inner, true)[0]; if (h) y = Math.max(y, h.point.y - G.position.y); } return clamp(y || 0.9, 0.68, 1.22); })();
  openUp(car); const boost = turbo(motor); let me = null, sore = 0, rev = 0, pv = 0, pitch = 0, roll = 0, slow = 0, tn = 0, cab = null, jolt = 0, push = 0, lean = 0;

  // ---------- The ground under each wheel ----------
  // Front left, front right, back left, back right. The body sits on springs over the four of them; the wheels stay down on whatever they're on
  if (rear && !rear.parent.userData.axle) { const x = new THREE.Group(); x.userData.axle = true; x.position.copy(rear.position); rear.position.set(0, 0, 0); car.inner.add(x); x.add(rear); } const axle = rear?.parent;
  const wx = Math.abs(hubs[0]?.position.x || 0.75) * K, zf = (hubs[0]?.position.z || 1.4) * K, zr = (axle?.position.z || -1.4) * K, hy = (hubs[0]?.position.y || car.r), ay0 = axle?.position.y || car.r, wheels = [[wx, zf], [-wx, zf], [wx, zr], [-wx, zr]], under = (x, z) => g.street.groundY(x, z, D.ground + 0.4) + dip(x, z, 0.3);
  const feel = (x, z, a) => { const s = Math.sin(a), c = Math.cos(a); return wheels.map(([w, l]) => under(x + s * l + c * w, z + c * l - s * w)); }, body = { y: 0, vy: 0, n: 0, vn: 0, l: 0, vl: 0 }; D.ground = G.position.y; let H = feel(D.x, D.z, D.a), last = null;
  const plane = (h) => { const f = (h[0] + h[1]) / 2, b = (h[2] + h[3]) / 2, k = -zr / (zf - zr); return { y: lerp(b, f, k), n: Math.atan2(f - b, zf - zr), l: Math.atan2(h[0] + h[2] - h[1] - h[3], 4 * wx) }; };
  const spring = (k, v, to, dt, w, damp) => { body[v] += ((to - body[k]) * w * w - body[v] * 2 * damp * w) * dt; body[k] += body[v] * dt; };
  D.ground = plane(H).y;
  function ride(dt) {
    const h = feel(D.x, D.z, D.a), P = plane(h), hilly = !inTown(D.x, D.z) || D.ground < -1; let up = 0; if (hilly && last && dt) { const q = P.y - last.y, n = P.n - last.n; if (Math.abs(q) < 0.3) body.y += q; if (Math.abs(n) < 0.1) body.n += n; } last = P; // on a hill the springs only feel the bumps, not the climb
    for (let i = 0; i < 4; i++) up = Math.max(up, Math.abs(h[i] - H[i])); H = h; D.ground = P.y; jolt -= dt; if (up > (hilly ? 0.14 : 0.035) && Math.abs(D.v) > 1.6 && jolt < 0) { jolt = 0.16; sfx.thud(G.position); if (Math.abs(D.v) > 5) navigator.vibrate?.(25); }
    if (!dt) { body.y = P.y; body.n = P.n; body.l = P.l; body.vy = body.vn = body.vl = 0; } else for (let n = Math.ceil(dt / 0.009), q = dt / n, i = 0; i < n; i++) { spring('y', 'vy', P.y, q, 15, 0.42); spring('n', 'vn', P.n, q, 15, 0.45); spring('l', 'vl', P.l, q, 15, 0.42); }
    body.y = clamp(body.y, P.y - 0.09, P.y + 0.13);
  }
  D.kick = () => { body.vy += 1.5; body.vn += (Math.random() - 0.5) * 0.7; body.vl += (Math.random() - 0.5) * 0.9; }; // over a bump. Sorry, over a person

  // ---------- Bumping into things ----------
  const traffic = (q, r) => { for (const t of [...g.npcs.traffic, ...(g.cruise?.solid(q.x, q.z) || [])]) { const T = t.car.group; if (!T.visible || Math.abs(T.position.y - D.ground) > 3 || t.car === car || Math.hypot(T.position.x - q.x, T.position.z - q.z) > t.car.half + r + 1) continue; if (clear(q, r, { x: T.position.x, z: T.position.z, half: t.car.half * 0.98, hw: t.car.hw * 0.98 }, T.rotation.y)) { t.v = 0; return true; } } return false; };
  const lot = (q, r) => { let hit = false; for (const b of boxes) if (Math.abs(b.x - q.x) < 5 && Math.abs(b.z - q.z) < 5) hit = clear(q, r, b) || hit; return hit; };
  function bump(kind, i, p, n, hard) {
    if (hard < 1.4 || sore > 0) return; sore = 1; D.dents++; sfx.crunch(G.position); navigator.vibrate?.(60); const l = o.dents, off = o.onDent?.(D.dents); if (l) ui.alert(l[tn++ % l.length] + (off ? ` −${off}` : ''), !!off);
    patch(car, { x: -n.x, z: -n.z, at: p }); if (kind === 'traffic') setTimeout(() => sfx.honk(G.position), 350);
  }
  function settle() {
    for (let k = 0; k < 2; k++) at.forEach(({ e, w, r }, i) => {
      const s = Math.sin(D.a), c = Math.cos(D.a), p = { x: D.x + s * e + c * w, y: D.ground, z: D.z + c * e - s * w }, q = { ...p }; let kind = traffic(q, r) ? 'traffic' : lot(q, r) ? 'car' : null; const x1 = q.x, z1 = q.z; collide(q, r, folk); if (Math.hypot(q.x - x1, q.z - z1) > 1e-4) kind ||= 'car';
      const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l < 1e-4) return; const n = { x: dx / l, z: dz / l }, f = s * n.x + c * n.z, hard = -D.v * f;
      if (hard > 0) { bump(kind, i, p, n, hard); D.v *= 1 - f * f; } const side = dx * c - dz * s, on = dx * s + dz * c; D.x += dx * 0.85; D.z += dz * 0.85; D.a += clamp((side * e - on * w) / (e * e + w * w + 1.3) * 0.7, -0.06, 0.06);
    });
  }

  // The ends of the map, and anything too steep to climb: steps up to a door, the road crew's hole
  function walls(x, z, a) {
    const was = feel(x, z, a), h = feel(D.x, D.z, D.a), no = out(D.x, D.z, D.ground + 0.4, 0.35); if (no && g.away > 0) g.tooFar(no); if (!no && !h.some((y, i) => Math.abs(y - was[i]) > 0.3)) return; D.x = x; D.z = z; D.a = a; if (Math.abs(D.v) > 1.4) { if (sore <= 0) { sore = 0.6; sfx.thud(G.position); } D.v *= -0.25; } else D.v = 0;
  }

  // ---------- A marked space ----------
  // How far off you are: u toward the curb, w to the side, da crooked. Backing in counts too
  D.fit = (S = D.goal) => { const dx = D.x - S.x, dz = D.z - S.z, s = Math.sin(S.a), c = Math.cos(S.a); let da = angDiff(D.a, S.a); const back = Math.abs(da) > Math.PI / 2; if (back) da = angDiff(D.a, S.a + Math.PI); return { u: dx * s + dz * c, w: dx * c - dz * s, da, back, far: Math.hypot(dx, dz) }; };
  const guide = (step) => { const S = D.goal; if (!S) return; const f = D.fit(S); if (Math.abs(f.u) > 5.6 || Math.abs(f.w) > 1.8 || Math.abs(f.da) > 0.66) return; const k = 1 - Math.exp(-Math.abs(step) * (input.touch ? 0.62 : 0.4)); D.a += f.da * k; D.x -= Math.cos(S.a) * f.w * k * 0.8; D.z += Math.sin(S.a) * f.w * k * 0.8; }; // a light hand on the wheel for the last few metres

  // ---------- Every frame ----------
  D.tick = (dt) => {
    sore -= dt; const m = Math.min(1, Math.hypot(input.x, input.y)); let gas = input.y, turn = input.x;
    if (input.stick) { gas = input.y < -0.42 ? -m : m > 0.14 ? m : 0; turn = clamp(input.x * 1.2, -1, 1); } if (D.hold) gas = turn = 0; if (input.jump) { input.jump = false; sfx.honk(G.position); D.honks++; } const B = boost.tick(dt, input.run && gas > 0.4 && D.v > 0.5, G.position), lim0 = top + B * 7.5, pull = (o.quick || 7.5) + B * 9;
    if (gas > 0.05) { rev = 0; D.v = D.v < 0 ? Math.min(0, D.v + 17 * dt) : D.v < lim0 * gas ? Math.min(lim0 * gas, D.v + pull * (1 - D.v / lim0 * 0.55) * dt) : D.v - Math.min(5 * dt, D.v - lim0 * gas); }
    else if (gas < -0.05) { if (D.v > 0.1) { if (D.v > 8 && slow <= 0) { slow = 1.6; sfx.brake(G.position); } D.v = Math.max(0, D.v - 17 * -gas * dt); rev = 0; } else if ((rev += dt) > 0.12) D.v = Math.max(-4.6, D.v - 6 * -gas * dt); }
    else { rev = 0; D.v -= Math.sign(D.v) * Math.min(Math.abs(D.v), (3.4 + Math.abs(D.v) * 0.25 + (D.hold ? 12 : 0)) * dt); } slow -= dt;
    const lim = Math.min(LOCK, Math.atan(BASE * 8.5 / Math.max(1, D.v * D.v))); D.st = lerp(D.st, turn * lim, ease(dt, 8.5));
    const n = Math.max(1, Math.ceil(Math.abs(D.v) * dt / 0.12)), h = dt / n; for (let i = 0; i < n; i++) { const x0 = D.x, z0 = D.z, a0 = D.a, x = D.x - Math.sin(D.a) * REAR + Math.sin(D.a) * D.v * h, z = D.z - Math.cos(D.a) * REAR + Math.cos(D.a) * D.v * h; D.a -= D.v * Math.tan(D.st) / BASE * h; D.x = x + Math.sin(D.a) * REAR; D.z = z + Math.cos(D.a) * REAR; guide(D.v * h); settle(); walls(x0, z0, a0); }
    // Weight: the nose lifts when you go and dips when you stop, and it leans in the bends
    const ax = clamp((D.v - pv) / dt, -14, 9), ay = -D.v * D.v * Math.tan(D.st) / BASE; pv = D.v; push = lerp(push, ax, ease(dt, 9)); lean = lerp(lean, clamp(ay, -9, 9), ease(dt, 9)); pitch = lerp(pitch, -ax * 0.0042, ease(dt, 7)); roll = lerp(roll, clamp(ay, -9, 9) * 0.0062, ease(dt, 7)); ride(dt); D.place(dt); D.look(dt);
  };
  D.place = (dt = 0) => {
    const base = D.ground < -0.3 || D.ground > 0.3 ? D.ground : 0; D.base = base; G.position.set(D.x, base, D.z); G.rotation.y = D.a; const I = car.inner, n = pitch - body.n, l = roll + body.l; I.position.y = (body.y - base) / K; I.rotation.set(n, 0, l); car.roll(D.v * dt);
    // Each front wheel on its own, and the back axle tipping as one
    const off = (i) => clamp((H[i] - (body.y - Math.sin(n) * wheels[i][1] + Math.sin(l) * wheels[i][0])) / K, -0.13, 0.13); hubs.forEach((w, i) => { w.rotation.y = -D.st * 0.85; w.position.y = hy + off(i); }); if (axle) { const a = off(2), b = off(3); axle.position.y = ay0 + (a + b) / 2; axle.rotation.z = Math.atan2((a - b) * K, 2 * wx); }
    motor.v = Math.max(0.5, Math.abs(D.v)); const p = g.player; p.pos.set(D.x, base || Math.max(0, D.ground), D.z); p.group.rotation.set(0, D.a, 0); if (me && !(g.fp && !g.map?.on)) me.tick(dt, { st: D.st / LOCK, push, lean });
  };
  // Behind and high enough to see yourself through the glass, aimed up the road, easing round after the car. Up a little higher when you're lining up a space
  D.look = (dt, cut) => {
    const c = g.camera, S = D.goal, f = S && D.fit(S), e = (k) => (cut ? 1 : ease(dt, k)), tall = c.aspect < 1; cam.lx = clamp(cam.lx - input.lookX * 0.0052, -2.6, 2.6); cam.ly = clamp(cam.ly + input.lookY * 0.0044, -0.2, 0.55); input.lookX = input.lookY = 0; input.dragging = Math.max(0, input.dragging - dt); if (!input.dragging && Math.abs(D.v) > 1) { cam.lx *= 1 - ease(dt, 2.2); cam.ly *= 1 - ease(dt, 2.2); }
    cam.yaw = cut ? D.a : cam.yaw + angDiff(cam.yaw, D.a) * e(3.6 + Math.abs(D.v) * 0.12); cam.near = lerp(cam.near, f && f.far < 11 ? 1 : 0, e(2.4)); cam.v = lerp(cam.v || 0, D.v, e(3)); const y = cam.yaw + cam.lx, s = Math.sin(y), k = Math.cos(y);
    cam.y = cut ? body.y : lerp(cam.y, body.y, e(6)); const inside = g.fp && !g.map?.on; if (inside && !cab) { cab = makeCockpit(car, { ...g.look, ...g.outfit }, hood); cab.group.scale.setScalar(1 / K); G.add(cab.group); } if (cab) cab.group.visible = inside; car.inner.visible = !inside; g.player.group.visible = !inside && !!me;
    if (g.fp) { // in the driver's seat. Your head goes with the car, a little behind it
      const n = pitch - body.n, l = roll + body.l; if (cab) { cab.group.position.y = (body.y - D.base) / K; cab.group.rotation.set(n, 0, l); cab.tick(dt, { turn: D.st / LOCK * 1.75, v: D.v, rev: Math.min(1, 0.12 + Math.abs(D.v) / top * 0.6 + boost.k * 0.3), push: -push * 0.11, lean: lean * 0.11 }); }
      const p = cab ? cab.eye : V3(0.35, hood + 0.47, 0), tip = (tall ? 0.16 : 0.12) + cam.near * 0.16 + cam.ly; Q.setFromEuler(EU.set(0, D.a, 0)).multiply(QL.setFromEuler(EU.set(n, 0, l, 'XYZ'))); c.position.copy(p).applyQuaternion(Q); c.position.x += D.x; c.position.y += body.y; c.position.z += D.z; Q.multiply(QL.setFromEuler(EU.set(-tip, Math.PI + cam.lx, 0, 'YXZ'))); c.quaternion.copy(Q); (g.lookAtV ||= V3(0, 0, 0)).set(0, 0, -4).applyQuaternion(Q).add(c.position); c.fov = lerp(c.fov, g.fov + (tall ? 6 : 8) + boost.k * 9, e(8)); return;
    }
    const low = car.open ? 0 : clamp((1.42 - D.h) * 5, 0, 1), pitch0 = lerp(0.4 + low * 0.14, tall ? 0.78 : 0.66, cam.near) + cam.ly, D0 = (tall ? 7.4 : 6.5 - low * 0.7) + cam.near * (tall ? 3.4 : 2.1), on = lerp(3.4 - low * 1.1, tall ? -1.7 : input.touch ? -0.3 : 0.6, cam.near); let far = D0; for (let q = 2.5; q <= D0; q += 0.4) if (hitsBuilding(D.x - s * Math.cos(pitch0) * q, D.z - k * Math.cos(pitch0) * q)) { far = q - 0.7; break; } cam.D = cut ? far : lerp(cam.D, far, e(far < cam.D ? 9 : 3));
    c.position.set(D.x - s * Math.cos(pitch0) * cam.D, 1.05 + cam.y + Math.sin(pitch0) * cam.D, D.z - k * Math.cos(pitch0) * cam.D); if (g.away > 0) c.position.y = Math.max(c.position.y, g.street.groundY(c.position.x, c.position.z, D.ground + 1.6) + 0.7); (g.lookAtV ||= V3(0, 0, 0)).set(D.x + s * on, lerp(1.2, 0.95, cam.near) + cam.y, D.z + k * on); c.fov = lerp(c.fov, g.fov + clamp(cam.v / top, 0, 1) * 7 + boost.k * 11, e(5)); c.lookAt(g.lookAtV);
  };

  D.start = () => { g.control = false; g.driving = D; g.npcs.clearHazards(); G.userData.still = true; g.motors.push(motor); me = takeSeat(g, car); g.player.group.visible = !!me; input.jump = false; input.lookX = input.lookY = 0; ride(0); D.place(); D.look(0, true); };
  // Climb out: driver's side if there's room, or whichever side has some. Leaves you standing there, facing `to`
  D.stop = (to) => {
    D.v = D.st = 0; pitch = roll = 0; cab?.dispose(); cab = null; car.inner.visible = true; body.y = body.n = body.l = 0; H = [0, 0, 0, 0]; D.place(); car.inner.position.y = 0; me?.off(); me = null; G.userData.still = false; G.position.y = g.street.groundY(D.x, D.z, D.ground + 0.4); lay(car, D, plane, feel); g.driving = null; g.motors.splice(g.motors.indexOf(motor), 1); D.free = solid(car); const c = Math.cos(D.a), s = Math.sin(D.a), w = car.hw + 0.5, l = car.half + 0.6;
    let best = null; for (const [x, z] of [[w, 0.2], [w, -1], [-w, 0.2], [-w, -1], [0, -l], [0, l], [w + 0.5, -l], [-w - 0.5, -l]]) { const q = { x: D.x + c * x + s * z, y: 0, z: D.z - s * x + c * z }, x0 = q.x, z0 = q.z; q.y = D.base; collide(q, 0.34); const off = Math.hypot(q.x - x0, q.z - z0); if (!best || off < best.off - 0.02) best = { off, x: q.x, z: q.z }; if (off < 0.01) break; }
    const p = g.player; p.pos.set(best.x, g.street.groundY(best.x, best.z, D.base + 0.4), best.z); p.group.visible = true; p.group.rotation.y = g.camYaw = to ? Math.atan2(to.x - best.x, to.z - best.z) : D.a; p.pose(null, 1); g.camPitch = 0.2; g.vel = 0; g.snap = true;
  };
  return D;
}
