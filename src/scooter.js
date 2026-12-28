// T-bone's scooter, borrowed without asking. Kick him off when he stops to say hi and it's yours: same keys as walking, Shift for the turbo, Space to hop it over things.
import * as THREE from 'three';
import { angDiff, clamp, lerp, smooth } from './geo.js';
import { makeScooter } from './tbone.js';
import { turbo } from './drive.js';
import { collide } from './street.js';
import { bubble, clearBubbles, ui } from './ui.js';
import { input } from './input.js';
import { sfx } from './audio.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), ease = (dt, r) => 1 - Math.exp(-dt * r);
const RAGE = ['Hey! That’s my ride! I’m in formalwear!', 'Take care of her! She pulls to the left!', 'I just had this tux pressed!'];
export const SPEED = { cruise: 9.5, boost: 6.5 };

export function createScooter(g) {
  const { scene } = g, sc = makeScooter(), L = V3(0, 0, 0), Rr = V3(0, 0, 0), T = g.npcs.tbone, motor = { g: sc.group, v: 0, ev: true }, boost = turbo(motor); sc.group.visible = false; scene.add(sc.group);
  const S = { on: false, parked: false, roll: 0, get k() { return boost.k; } }; let man = null, spot = null, n = 0, was = 0, told = false, anger = 0;

  // ---------- Kicking him off ----------
  const clearSpot = () => { const R = g.street.road, pr = R.project(T.group.position.x, T.group.position.z), side = pr.d < 0 ? -1 : 1; let best = null; for (const e of [2.6, -2.6, 3.4, -3.4, 1.8, -1.8]) for (const d of [11.4, 10.6, 12]) { const q = R.at(pr.s + e, side * d), o = { x: q.x, y: 0, z: q.z }; collide(o, 0.75); const c = Math.hypot(o.x - q.x, o.z - q.z) * 5 + (Math.hypot(q.x - g.player.pos.x, q.z - g.player.pos.z) < 1.3 ? 4 : 0) + Math.abs(e) * 0.1; if (!best || c < best.c) best = { c, x: o.x, z: o.z }; } return best; };
  function kick() {
    if (g.petting || !g.control) return; const p = g.player, a = T.group.rotation.y, c = T.group.position.clone(), [lx] = g.npcs.local(T.group, p.pos), side = Math.sign(lx) || 1, land = clearSpot(); g.control = false; g.vel = 0; clearBubbles(); man = T.lend(); // he comes loose from the scooter
    const at = V3(c.x + Math.cos(a) * side * 0.95, 0, c.z - Math.sin(a) * side * 0.95), from = p.pos.clone(), m0 = man.group.position.clone(), out = Math.atan2(land.x - c.x, land.z - c.z); sc.group.position.copy(c); sc.group.rotation.set(0, a, 0); sc.group.visible = true; const cam = Math.atan2(at.x - c.x, at.z - c.z), mx = (c.x + land.x) / 2, mz = (c.z + land.z) / 2, view = [cam + 0.85, cam - 0.85, cam + 2.2, cam - 2.2].map((w) => [Math.hypot(mx + Math.sin(w) * 4.4 - land.x, mz + Math.cos(w) * 4.4 - land.z), w]).sort((p, q) => q[0] - p[0])[0][1]; // from the side he isn't coming down on
    g.petting = { t: 0, n: 0, run: (dt) => {
      const f = g.petting; f.t += dt; const u = f.t, step = (q) => u > q && f.n === step.i++ && (f.n++, true); step.i = 0;
      // You: line him up, boot him, climb on
      if (u < 1.35) { const k = smooth(clamp(u / 0.4, 0, 1)); p.pos.lerpVectors(from, at, k); p.group.rotation.y += angDiff(p.group.rotation.y, Math.atan2(c.x - p.pos.x, c.z - p.pos.z)) * ease(dt, 14); p.update(dt, u < 0.4 ? 2 : 0); const b = u < 0.42 ? 0 : u < 0.6 ? -(u - 0.42) / 0.18 * 0.5 : u < 0.72 ? lerp(-0.5, 1.45, (u - 0.6) / 0.12) : 1.45 * (1 - smooth(clamp((u - 0.85) / 0.35, 0, 1))); p.nudge('legR', -b); p.nudge('spine', b * 0.2); }
      else { const k = smooth(clamp((u - 1.35) / 0.5, 0, 1)); if (step.i === 0 && p.poseName !== 'scoot') { p.pose('scoot'); sfx.jump(); } p.pos.lerpVectors(at, V3(c.x, 0, c.z), k); p.group.rotation.y += angDiff(p.group.rotation.y, a) * ease(dt, 11); seat(k, Math.sin(k * Math.PI) * 0.35); p.update(dt, 0); }
      if (step(0.66)) { sfx.thud(c); sfx.whoosh(c); navigator.vibrate?.(60); ui.alert('GRAND THEFT SCOOTER', true); }
      // Him: up, over, flat on his back, and on his feet again with something to say
      if (u > 0.66) { const k = clamp((u - 0.66) / 0.62, 0, 1), q = man.group; q.position.set(lerp(m0.x, land.x, k), lerp(m0.y, 0.13, k) + Math.sin(k * Math.PI) * 1.15, lerp(m0.z, land.z, k)); if (u < 1.95) { man.pose('star'); q.rotation.set(-Math.PI / 2 * smooth(k), out + Math.PI, 0, 'YXZ'); } else { const r = smooth(clamp((u - 1.95) / 0.5, 0, 1)); q.position.y = lerp(0.13, 0, r); q.rotation.set(-Math.PI / 2 * (1 - r), out + Math.PI, 0, 'YXZ'); man.pose('rage'); } }
      if (step(1.27)) { sfx.thud(V3(land.x, 0, land.z)); } if (step(2.25)) bubble(man.group, RAGE[n++ % RAGE.length], { who: 'T-bone', y: 2.35, t: 4, wait: false });
      man.update(dt, 0); const e = ease(dt, 5), w = view, mid = V3((c.x + land.x) / 2, 0.95, (c.z + land.z) / 2), D = g.camera.aspect < 0.8 ? 5.6 : 4.4, pos = V3(mid.x + Math.sin(w) * D, 2.1, mid.z + Math.cos(w) * D); { const q = { x: pos.x, y: 0, z: pos.z }; collide(q, 0.4); pos.x = q.x; pos.z = q.z; } g.camera.position.lerp(pos, e); g.lookAtV = (g.lookAtV || mid.clone()).lerp(mid, e); g.camera.fov = lerp(g.camera.fov, g.fov, e); g.camera.lookAt(g.lookAtV);
      if (u > 3) { spot = { x: land.x, z: land.z }; man.group.rotation.set(0, out + Math.PI, 0); anger = 0; g.petting = null; g.control = true; mount(a); }
    } };
  }

  // ---------- Riding ----------
  const seat = (k, up = 0) => { const q = g.player.flat; q.position.set(0, 0.315 * k + up, -0.13 * k); };
  function mount(a) {
    const p = g.player; S.on = true; S.parked = false; S.roll = was = 0; g.scoot = S; g.head = p.group.rotation.y = a; g.camYaw = a; g.camPitch = 0.2; g.vel = 0; g.snap = false; g.grace = 2; p.pose('scoot'); seat(1); if (!g.motors.includes(motor)) g.motors.push(motor); sc.group.visible = true;
    if (!told) { told = true; ui.hint(input.touch ? 'Push the stick to ride, hold the bolt for turbo' : 'WASD to ride, hold Shift for turbo, Space to jump it', 6000); }
  }
  // Off you get. The scooter waits right where you left it
  function off() {
    if (!S.on) return; const p = g.player, a = p.group.rotation.y, i = g.motors.indexOf(motor); S.on = false; g.scoot = null; S.parked = true; if (i >= 0) g.motors.splice(i, 1); motor.boost = 0; p.reach = null; p.flat.position.set(0, 0, 0); p.flat.rotation.set(0, 0, 0); if (p.poseName === 'scoot') p.pose(null); g.vel = Math.min(g.vel || 0, 4); g.kick = 0;
    const s = [1, -1].map((k) => { const q = { x: p.pos.x + Math.cos(a) * 0.62 * k, y: p.pos.y, z: p.pos.z - Math.sin(a) * 0.62 * k }, x = q.x, z = q.z; collide(q, 0.25); return { k, c: Math.hypot(q.x - x, q.z - z), x: q.x, z: q.z }; }).sort((q, r) => q.c - r.c)[0]; sc.group.position.set(s.x, g.street.groundY(s.x, s.z), s.z); if (p.pos.y > sc.group.position.y + 0.5) sc.group.position.set(p.pos.x, p.pos.y, p.pos.z); sc.group.rotation.set(0, a, 0.13, 'YXZ'); sfx.setdown(sc.group.position);
  }
  // main.js moves you exactly as if you were on foot, only faster and wider in the turns. This leans it over, turns the wheels and puts your hands on the bars
  S.ride = (dt) => {
    const p = g.player, a = p.group.rotation.y, rate = clamp(angDiff(was, a) / Math.max(dt, 1e-3), -4, 4); was = a; S.roll = lerp(S.roll, g.air ? 0 : clamp(-rate * g.vel * 0.016, -0.42, 0.42), ease(dt, 8)); seat(1); p.flat.position.x = -Math.sin(S.roll) * 0.315; p.flat.rotation.set(0, 0, S.roll); if (p.poseName !== 'scoot') p.pose('scoot');
    sc.group.position.copy(p.pos); sc.group.rotation.set(g.air ? clamp(-g.vy * 0.03, -0.3, 0.3) : -boost.k * 0.03, a, S.roll, 'YXZ'); for (const w of sc.wheels) w.rotation.x += g.vel * dt / 0.19; sc.group.updateMatrixWorld(true); p.reach = { L: sc.bar(1, L), R: sc.bar(-1, Rr) }; motor.v = g.vel; sc.group.visible = true;
  };
  S.top = (dt, mag) => SPEED.cruise + SPEED.boost * boost.tick(dt, input.run && mag > 0.4 && g.vel > 1, g.player.pos);

  Object.assign(S, { off, kick, mount, spot: () => spot, group: sc.group,
    offers() {
      const p = g.player.pos, q = sc.group.position; if (S.on) return g.vel < 4.5 ? [{ label: 'Hop off', icon: 'scoot', run: off }] : [];
      if (!g.scoot && !S.parked && T.on && T.mode === 2 && T.talked && !g.air && !g.high && p.y < 0.5 && Math.hypot(T.group.position.x - p.x, T.group.position.z - p.z) < 3.2) return [{ label: 'Take his scooter', icon: 'scoot', run: kick }];
      if (S.parked && !g.scoot && !g.air && Math.abs(q.y - p.y) < 0.6 && Math.hypot(q.x - p.x, q.z - p.z) < 1.9) return [{ label: 'Ride the scooter', icon: 'scoot', run: () => { g.player.pos.copy(q); mount(sc.group.rotation.y); sfx.jump(); } }]; return [];
    },
    update(dt) {
      if (S.on && !g.control && !g.map?.on) off(); const p = g.player.pos;
      if (man && !g.petting) { // left on the sidewalk, telling everybody about it
        const d = Math.hypot(man.group.position.x - p.x, man.group.position.z - p.z); man.group.visible = !g.world; if (d < 60) { const w = Math.atan2(p.x - man.group.position.x, p.z - man.group.position.z); man.group.rotation.y += angDiff(man.group.rotation.y, w) * ease(dt, 4); anger += dt; if (anger > 3.5) man.pose(d < 12 ? 'rage' : 'cross'); man.update(dt, 0); if (anger > 9 && d < 9 && g.control) { anger = 0; bubble(man.group, RAGE[n++ % RAGE.length], { who: 'T-bone', y: 2.35, t: 4, wait: true }); } if (d < 0.6 && g.control && p.y < 1.2) { p.x += (p.x - man.group.position.x) / (d || 1) * (0.6 - d); p.z += (p.z - man.group.position.z) / (d || 1) * (0.6 - d); } }
      }
      // Leave it somewhere and he finds it, and comes by again to say so
      if (S.parked && !S.on) { const q = sc.group.position; if (Math.hypot(q.x - p.x, q.z - p.z) > 60 && (!man || Math.hypot(man.group.position.x - p.x, man.group.position.z - p.z) > 45)) { S.parked = false; sc.group.visible = false; if (man) { T.back(); man = null; } } }
    },
  }); return S;
}
