// Jason's binoculars: the pair itself, and what you see when you put them to your eyes. A slow zoom, a slow pan, and the name of whoever wanders into the middle.
import * as THREE from 'three';
import { box, cyl, xf, mesh, lerp, clamp, smooth, angDiff } from './geo.js';
import { ui } from './ui.js';
import { sfx } from './audio.js';
import { typing } from './cheat.js';

const V3 = THREE.Vector3, K = '#23282b', GREY = '#343c41', RUB = '#1b1f22', BRASS = '#c9a24e', UP = new V3(0, 1, 0);
// Standing on its big lenses with the strap looped up to a hand. H: how high the hand is. glassOnly: no strap
export function makeBino(m, glassOnly = false) {
  const g = new THREE.Group(), l = [], S = 1.18, at = (q, x, y, z, rx = 0, rz = 0) => l.push(xf(q, x * S, y * S, z * S, 0, rx, rz, S));
  for (const s of [1, -1]) {
    const x = s * 0.047; at(cyl(0.029, 0.036, 0.085, 10, GREY, 0.05), x, 0.043, 0); at(cyl(0.0385, 0.0385, 0.012, 10, K, 0.03), x, 0.007, 0); at(cyl(0.031, 0.031, 0.004, 10, '#7fb4c9', 0.02), x, 0.0, 0); at(cyl(0.0375, 0.0375, 0.004, 10, BRASS, 0.03), x, 0.017, 0);
    at(box(0.05, 0.036, 0.052, K, 0.05), s * 0.042, 0.1, 0); at(cyl(0.021, 0.026, 0.046, 9, GREY, 0.05), s * 0.036, 0.139, 0); at(cyl(0.0245, 0.0225, 0.014, 9, RUB, 0.03), s * 0.036, 0.166, 0); at(cyl(0.017, 0.017, 0.003, 9, '#5d8ea3', 0.02), s * 0.036, 0.1735, 0); for (let i = 0; i < 3; i++) at(box(0.004, 0.05, 0.004, RUB, 0), x + s * 0.026, 0.045, -0.016 + i * 0.016); // rubber grip
  }
  at(cyl(0.0095, 0.0095, 0.1, 8, K, 0.03), 0, 0.09, 0); at(cyl(0.016, 0.016, 0.026, 9, BRASS, 0.05), 0, 0.125, 0); at(box(0.05, 0.012, 0.026, K, 0.04), 0, 0.062, 0); at(box(0.05, 0.012, 0.026, K, 0.04), 0, 0.103, 0);
  const H = 0.42; if (!glassOnly) { const N = 14, P = (i) => { const a = i / N * Math.PI; return new V3(-Math.cos(a) * 0.082 * S, 0.108 * S + Math.sin(a) ** 0.7 * (H - 0.108 * S), 0); }; for (let i = 0; i < N; i++) { const a = P(i), b = P(i + 1), d = b.clone().sub(a), q = box(0.004, d.length() * 1.1, 0.02, i > 4 && i < 9 ? '#4a5358' : K, 0.03); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); l.push(xf(q, (a.x + b.x) / 2, (a.y + b.y) / 2, 0)); } }
  g.add(mesh(l, m)); return { g, H, wide: 0.24, grip() {} };
}

const NAMES = { tino: 'Tino', julie: 'Julie', nicolie: 'Nicolie', tanto: 'Tanto', brenda: 'Brenda and Copper', andreas: 'Andreas and Roscoe', wayne: 'Wayne and Sharol', janet: 'Janet and Brad', vadim: 'Vadim', doodle: 'A dog in a cap', ryan: 'Ryan and Angela', nicholas: 'Nicholas and Blake', jason: 'Jason and Jennifer', harrison: 'Harrison', sunny: 'Sunny Rose', mayor: 'Mayor Randy', star: 'Somebody famous' };
export function createBino(g) {
  const el = document.createElement('div'), cam = g.camera, head = new V3(), look = new V3(), from = { p: new V3(), l: new V3() }, pair = makeBino(undefined, true).g; el.id = 'scope'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i></i><b></b>'; document.body.append(el); const cap = el.lastChild; let on = null;
  const held = () => ['L', 'R'].find((s) => g.leather?.[s] === 'bino'), mine = () => !!held() || !!(g.closet?.bags.includes('bino') && !g.closet.away.includes('bag:bino')), can = () => mine() && !on && g.control && g.outside && !g.world && !g.air && !g.ride && !g.scoot && !g.petting && !g.driving;
  // Whoever is in the middle of the glass, and how far off
  const spot = (yaw, wide) => { let best = null, near = Math.max(0.035, wide * 0.3); for (const T of g.npcs.visits.out) { const W = g.npcs.guests[T.k]?.walk; if (!W || !NAMES[T.k]) continue; const q = g.street.road.at(W.s, W.side * 11.2), dx = q.x - head.x, dz = q.z - head.z, d = Math.hypot(dx, dz), a = Math.abs(angDiff(yaw, Math.atan2(dx, dz))); if (d > 7 && d < 240 && a < near) { near = a; best = `${NAMES[T.k]}, ${Math.round(d * 1.094)} yards`; } } return best; };
  function use() {
    if (!can()) return; const pl = g.player, h = pl.o.h || 1, fog = g.scene.fog, was = [fog.near, fog.far], bag = held() && g.hands?.[held()], fov0 = cam.fov, s = on = { t: 0, yaw: g.camYaw, pitch: 0.02, sweep: 0, idle: 1, out: 0, near: false, z: 40, say: 0 };
    g.control = false; g.vel = 0; from.p.copy(cam.position); from.l.copy(g.lookAtV || cam.getWorldDirection(new V3()).add(cam.position)); if (bag) bag.visible = false; g.scene.add(pair); sfx.rustle(pl.pos); ui.hint('', 1);
    const down = () => { if (!s.out) { s.out = 0.001; el.classList.remove('on'); sfx.liftcap(); g.taps = [{ label: 'Put them down', icon: 'sock', busy: true, run() {} }]; } }, end = () => { on = null; g.seat = null; g.taps = null; g.stand = null; pair.removeFromParent(); if (bag) bag.visible = true; fog.near = was[0]; fog.far = was[1]; pl.reach = null; pl.group.visible = true; g.camYaw = s.yaw; g.camPitch = 0.2; g.vel = 0; g.control = true; g.grace = Math.max(g.grace || 0, 1.5); };
    g.stand = end; const tidy = () => { if (on === s) { el.classList.remove('on'); end(); } }; g.temp?.push(tidy);
    g.seat = (dt) => {
      s.t += dt; const { input } = g, up = smooth(clamp(s.t / 0.5, 0, 1)) * (1 - smooth(clamp(s.out / 0.45, 0, 1))), k = cam.fov / 58; head.set(pl.pos.x, pl.pos.y + 1.6 * h, pl.pos.z);
      // Your own hand on the wheel first. Leave it alone and it drifts along by itself
      const mx = input.lookX, my = input.lookY; input.lookX = input.lookY = 0; if (s.go && !s.out) { s.yaw -= mx * 0.0052 * k + input.x * dt * 0.9 * k; s.pitch = clamp(s.pitch + (my * 0.0044 - input.y * dt * 0.7) * k, -0.5, 0.3); } const busy = Math.abs(mx) + Math.abs(my) > 0.4 || Math.hypot(input.x, input.y) > 0.2; s.idle = busy ? 0 : Math.min(1, s.idle + dt * 0.4); s.sweep += dt * smooth(s.idle) * 0.16;
      const pan = Math.cos(s.sweep) * 0.17 * k * smooth(s.idle) * dt, yaw = (s.yaw += s.go && !s.out ? pan : 0), pitch = s.pitch + Math.sin(s.t * 0.7) * 0.0022, sx = Math.sin(yaw), sz = Math.cos(yaw);
      // Up to your eyes
      pl.group.rotation.y += angDiff(pl.group.rotation.y, yaw) * Math.min(1, dt * 14); const y = lerp(1.02 * h, 1.6 * h, up), z = lerp(0.3, 0.27, up); pair.position.set(pl.pos.x + sx * z, pl.pos.y + y, pl.pos.z + sz * z); pair.rotation.set(Math.PI / 2 * up + 0.2 * (1 - up), yaw + Math.PI, 0, 'YXZ'); pair.translateY(-0.1); pair.updateMatrixWorld(true); pl.reach = { R: pair.localToWorld(new V3(-0.075, 0.08, 0)), L: pair.localToWorld(new V3(0.075, 0.08, 0)) }; for (const q of ['R', 'L']) if (g.leather?.[q] && g.leather[q] !== 'bino') delete pl.reach[q]; pl.update(dt, 0);
      // The camera comes round and in through the back of your head, and the glass slides up over it
      const inn = smooth(clamp((s.t - 0.62) / 0.5, 0, 1)), eye = V3E.set(head.x + sx * 0.12, head.y, head.z + sz * 0.12); look.set(eye.x + sx * 12, eye.y - Math.sin(pitch) * 12, eye.z + sz * 12);
      if (!s.out) { // round to your shoulder to watch them come up, then in behind them
        const a = smooth(clamp(s.t / 0.55, 0, 1)), b = smooth(clamp((s.t - 0.62) / 0.5, 0, 1)); SH.set(head.x - sz * 0.98 - sx * 0.02, head.y + 0.1, head.z + sx * 0.98 - sz * 0.02); cam.position.lerpVectors(from.p, SH, a).lerp(eye, b); (g.lookAtV ||= new V3()).lerpVectors(from.l, AIM.set(head.x + sx * 0.5, head.y - 0.07, head.z + sz * 0.5), a).lerp(look, b * b); cam.lookAt(g.lookAtV); pl.group.visible = pair.visible = cam.position.distanceTo(head) > 0.62; }
      if (s.t > 0.98 && !s.lens && !s.out) { s.lens = true; el.classList.add('on'); sfx.glint(); } if (s.t > 1.14 && !s.go && !s.out) { s.go = true; g.taps = null; }
      if (s.go && !s.out) { s.z = lerp(s.z, s.near ? 7.5 : 15, 1 - Math.exp(-dt * (s.near ? 1.3 : 0.95))); cam.fov = s.z; fog.near = lerp(fog.near, 170, Math.min(1, dt * 2)); fog.far = lerp(fog.far, 900, Math.min(1, dt * 2)); if ((s.say -= dt) < 0) { s.say = 0.2; const t = s.t > 2 ? spot(yaw, cam.fov * Math.PI / 180) : null; if (t) cap.textContent = t; cap.classList.toggle('on', !!t); } g.taps = [{ label: s.near ? 'Pull back' : 'Closer', icon: 'bino', busy: true, run() { s.near = !s.near; sfx.click(); } }, { label: 'Put them down', icon: 'sock', busy: true, run: down }]; } else if (!s.out) cam.fov = lerp(fov0, 40, inn);
      if (s.out) { s.out += dt; if (s.out > 0.16) { cap.classList.remove('on'); pl.group.visible = pair.visible = true; g.camYaw = yaw; g.camPitch = 0.2; const T = g.camTarget(), q = smooth(clamp((s.out - 0.16) / 0.5, 0, 1)); cam.position.lerpVectors(eye, T.pos, q); g.lookAtV.lerpVectors(look, T.look, q); cam.lookAt(g.lookAtV); cam.fov = lerp(Math.max(cam.fov, 40), g.fov, q); pl.group.visible = pair.visible = cam.position.distanceTo(head) > 0.62; if (q === 1) { const i = g.temp?.indexOf(tidy); if (i >= 0) g.temp.splice(i, 1); end(); } } }
      if (input.jump) { input.jump = false; if (s.go) down(); }
    };
  }
  addEventListener('keydown', (e) => { if (e.code !== 'KeyB' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || typing() || document.body.classList.contains('paused') || g.inv?.on || g.map?.on || g.menu?.on) return; if (on) g.taps?.[1]?.run(); else use(); });
  return { can, use, mine, offers: () => (held() && can() ? [{ label: 'Use binoculars', icon: 'bino', run: use }] : []) };
}
const V3E = new V3(), SH = new V3(), AIM = new V3();
