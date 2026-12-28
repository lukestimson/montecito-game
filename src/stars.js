// Famous faces out for a stroll. One at a time, a different one each visit, and they'll all take a selfie with you.
import * as THREE from 'three';
import { angDiff, clamp, lerp } from './geo.js';
import { makePerson } from './people.js';
import { collide } from './street.js';
import { bubble, ui } from './ui.js';
import { sfx } from './audio.js';
import { linger } from './linger.js';
import { selfieWith } from './snaps.js';
import { STARS } from './config.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function createStars(npcs) {
  const { scene, st } = npcs, R = st.road, S = { s: 0, dir: -1, side: 1, a: null, hold: 0 }, order = STARS.map((q) => [Math.random(), q]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), made = new Map();
  let n = -1, q = order[0], man = null, wait = 0, i = 0, ready = false, hi = 0;
  const get = (Q) => { if (!made.has(Q)) { const p = makePerson(Q.look); p.group.visible = false; scene.add(p.group); made.set(Q, p); } return made.get(Q); }; order.forEach(get); man = get(q);
  const say = (text, o) => bubble(man.group, text, { who: q.who, y: 2.15 * (q.look.h || 1), t: 4, ...o });
  const start = (g) => {
    if (g.petting || !g.control || !ready) return; g.control = false; g.vel = 0; ready = false; const c = man.pos, r = R.at(S.s, 0), yaw = Math.atan2(r.x - c.x, r.z - c.z), p = g.player, W = [1, -1].map((k) => { const x = c.x + Math.cos(yaw) * 0.6 * k, z = c.z - Math.sin(yaw) * 0.6 * k, o = { x, y: 0, z }; collide(o, 0.3); return { x, z, k, c: Math.hypot(o.x - x, o.z - z) * 9 + Math.hypot(p.pos.x - x, p.pos.z - z) }; }).sort((a, b) => a.c - b.c)[0];
    g.petting = { t: 0, n: 0, yaw, W, T: Math.max(0.7, Math.hypot(W.x - p.pos.x, W.z - p.pos.z) / 4), from: p.pos.clone(), run: (dt) => selfie(g, dt) };
  };
  // Side by side with the street behind the camera, your arm out holding it. Smile, flash, done
  function selfie(g, dt) {
    const f = g.petting, p = g.player, { W, yaw } = f, tall = g.camera.aspect < 0.8; f.t += dt; const u = f.t - f.T + 0.7, step = (at) => u > at && f.n === step.i++ && (f.n++, true); step.i = 0;
    const m = clamp(f.t / f.T, 0, 1), k = m * m * (3 - 2 * m); p.pos.x = lerp(f.from.x, W.x, k); p.pos.z = lerp(f.from.z, W.z, k); p.pos.y = lerp(p.pos.y, 0, Math.min(1, dt * 10)); const turn = Math.min(1, dt * 8), tilt = 0.1 * W.k; p.group.rotation.y += angDiff(p.group.rotation.y, m < 0.6 ? Math.atan2(W.x - f.from.x, W.z - f.from.z) : yaw - tilt) * turn; S.a += angDiff(S.a, yaw + tilt) * turn; man.group.rotation.y = S.a;
    const fx = Math.sin(yaw), fz = Math.cos(yaw), cx = (p.pos.x + man.pos.x) / 2, cz = (p.pos.z + man.pos.z) / 2, end = u > 3.3, far = tall ? 1.75 : 1.3; if (!end) { const h = clamp((u - 0.6) / 0.4, 0, 1); p.reach = h ? { [W.k > 0 ? 'L' : 'R']: V3(p.pos.x + fx * 0.62 * h + Math.cos(yaw) * W.k * 0.22, lerp(0.9, 1.62, h), p.pos.z + fz * 0.62 * h - Math.sin(yaw) * W.k * 0.22) } : null; }
    if (step(1.1)) man.pose(q.look.fem ? 'waveL' : 'cheer'); if (step(2.05)) { ui.flash(); sfx.snap(); selfieWith(g, q.who); } if (step(2.45)) ui.alert(q.pic, true); if (step(3.3)) { p.reach = null; man.pose(null); }
    p.update(dt, u < 0.7 ? 3.4 : 0);
    const T = g.camTarget(), pos = end ? T.pos : V3(cx + fx * far, 1.78, cz + fz * far), look = end ? T.look : V3(cx, 1.5, cz), e = 1 - Math.exp(-dt * (end ? 8 : 5)); g.camera.position.lerp(pos, e); g.camera.fov = lerp(g.camera.fov, end ? g.fov : 54, e); g.lookAtV = (g.lookAtV || look.clone()).lerp(look, e); g.camera.lookAt(g.lookAtV);
    if (u > 4) { p.reach = null; g.petting = null; g.control = true; g.grace = 2.5; g.vel = 0; wait = 1.2; S.hold = 3; S.rest = 0; }
  }
  return { walk: S, stars: order, get who() { return q.who; }, get man() { return man; },
    show(on) { if (on) { man.group.visible = false; q = order[++n % order.length]; man = get(q); } man.group.visible = on; man.pose(null); ready = false; S.hold = wait = hi = 0; }, next(who) { const k = order.findIndex((o) => o.who.startsWith(who)); n = k - 1; },
    keep: () => [{ x: man.pos.x, y: 1.75, z: man.pos.z, r: 0.35, w: 2 }], pets: () => (ready ? [{ label: 'Take a selfie', icon: 'cam', run: start }] : []),
    update(dt, g, pl) {
      const near = S.a === null ? 99 : Math.hypot(man.pos.x - pl.x, man.pos.z - pl.z), chat = linger(S, dt, near, !!g.petting, g.control, 4.4, 12), v = 1.25; if (!chat) S.s += S.dir * v * dt; const h = npcs.heading(R, S.s, S.side * 11.1, S.dir); if (S.a === null) S.a = h.a;
      if (!g.petting) { man.pos.set(h.x, 0, h.z); S.a += angDiff(S.a, chat ? Math.atan2(pl.x - h.x, pl.z - h.z) : h.a) * Math.min(1, dt * 4); man.group.rotation.y = S.a; man.pose(chat && S.hold < 1.6 ? 'waveL' : null); }
      man.update(dt, chat ? 0 : v); ready = !!(g.control && !g.petting && !g.air && !g.ride && !g.high && pl.y < 0.6 && near < 4.5);
      if (g.control && pl.y < 1.2 && near < 0.68) { const d = near || 1; pl.x += (pl.x - man.pos.x) / d * (0.68 - d); pl.z += (pl.z - man.pos.z) / d * (0.68 - d); }
      if (!hi && near < 14 && g.control) { hi = 1; ui.alert(`IS THAT ${q.who.toUpperCase()}?`); }
      wait -= dt; if (g.control && near < 7.5 && wait < 0) { wait = 8; say(q.street[i++ % q.street.length], { wait: near > 5 }); }
    } };
}
