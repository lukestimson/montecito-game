// The evening, in order. Each step is plain async code so new tasks are easy to slot in.
import * as THREE from 'three';
import { ui, bubble, wait, DRINKS } from './ui.js';
import { sfx } from './audio.js';
import { lerp, smooth, mesh, xf, box, cyl, MAT_SHINY, clamp } from './geo.js';
import { makeHonor } from './honorbar.js';
import { makeLuckys, makeVault, makeDrink, makeSandwich } from './interiors.js';
import { makePerson, makeCap } from './people.js';
import { makeCar } from './cars.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const NEXT = { 'say': 0 };

async function newTask(text, label) { sfx.task(); await ui.task(text, label); }
async function finish() { sfx.pen(); setTimeout(sfx.done, 500); await ui.taskDone(); }

// ---------- Uber drop-off, then the camera swings in behind you ----------
export async function dropOff(g) {
  const { street, player, camera } = g, st = street.places.uberStop, start = street.places.playerStart;
  const uber = makeCar('x5m', '#131417'); g.scene.add(uber.group);
  // Uber decals: windshield corner and both rear side windows
  const decal = (h, x, y, z, rx, ry) => { const q = g.textPlane('Uber', h, { color: '#fff', bg: '#000', border: '#fff', font: 'Barlow Condensed, sans-serif', pad: 34 }); q.position.set(x, y, z); q.rotation.set(rx, ry, 0, 'YXZ'); uber.group.add(q); };
  decal(0.36, -0.42, 1.4, 0.95, -0.977, 0); decal(0.34, 0.42, 1.52, -2.2, -0.35, Math.PI); for (const s of [1, -1]) decal(0.36, s * 0.965, 1.4, -1.05, 0, s * Math.PI / 2);
  const door = mesh([xf(box(0.06, 0.68, 0.98, '#131417'), 0, 0, -0.48), xf(box(0.04, 0.44, 0.8, '#0c0f12'), 0, 0.55, -0.44)], MAT_SHINY); door.position.set(-1.03, 0.82, 0.1); uber.group.add(door);
  uber.group.rotation.y = Math.PI / 2; player.group.visible = false; const x0 = st.x - 46; ui.bars(true); ui.fade(false, 100);
  const rd = (x) => street.road.at(street.near(x), 2.4); let sp = 0;
  await g.shot(2.5, (k, t, dt) => { const e = 1 - (1 - k) ** 2.2, x = lerp(x0, st.x, e), q = rd(x); uber.roll((x - uber.group.position.x) || 0); uber.group.position.set(x, 0, q.z); uber.group.rotation.y = Math.atan2(-q.tx, -q.tz); uber.inner.rotation.x = k > 0.8 ? Math.sin((k - 0.8) * 15) * 0.02 : 0; camera.fov = 46; camera.position.set(st.x + 7.5 - k * 1.5, 0.75 + k * 0.7, st.z + 3 + k * 2.6); camera.lookAt(uber.group.position.x + 1, 1 + k * 0.3, uber.group.position.z); camera.rotation.z += Math.sin(t * 2) * 0.004; });
  sfx.door(); const ux = uber.group.position.x, uz = uber.group.position.z; player.pos.set(ux - 0.6, 0, uz + 1.1); player.group.rotation.y = 0;
  await g.shot(0.55, (k) => { door.rotation.y = -smooth(k) * 1.15; camera.position.set(st.x + 5.6, 1.5, st.z + 6); camera.lookAt(ux - 0.4, 1, uz + 0.6); });
  player.group.visible = true; sfx.pop();
  await g.shot(1.15, (k, t, dt) => { const s = smooth(k); player.pos.set(lerp(ux - 0.5, start.x, s), 0, lerp(uz + 1.0, start.z, s)); player.group.scale.setScalar(lerp(0.72, 1, Math.min(1, k * 2.5))); player.group.rotation.y = lerp(0, -0.5, s); player.update(dt, 1.8); camera.position.set(lerp(st.x + 5.6, st.x + 4.6, s), 1.55, lerp(st.z + 6, st.z + 7, s)); camera.lookAt(player.pos.x, 1.15, player.pos.z); });
  player.group.scale.setScalar(1); player.pose('wave'); door.rotation.y = 0; sfx.snap();
  // Swing from the vlog shot into the over-the-shoulder game camera
  const a = camera.position.clone(), f0 = camera.fov, la = V3(player.pos.x, 1.15, player.pos.z); const yaw = Math.atan2(street.places.luckysDoor.x - player.pos.x, street.places.luckysDoor.z - player.pos.z); g.camYaw = yaw; g.camPitch = 0.2;
  let gone = false; const leave = (dt) => { uber.group.position.x += dt * 9; const q = rd(uber.group.position.x); uber.group.position.z = q.z; uber.roll(dt * 9); };
  await g.shot(1.7, (k, t, dt) => { const s = smooth(k); if (k > 0.3) player.pose(null); player.group.rotation.y = lerp(-0.5, yaw, s); player.update(dt, 0); leave(dt * k); const T = g.camTarget(); const ang = s * Math.PI * 0.55, p = a.clone().lerp(T.pos, s); p.y += Math.sin(s * Math.PI) * 1.5; p.x += Math.sin(s * Math.PI) * 2.2; camera.position.copy(p); camera.fov = lerp(f0, g.fov, s); camera.lookAt(la.clone().lerp(T.look, s)); });
  ui.bars(false); g.everyFrame.add((dt) => { if (gone) return; leave(dt); if (uber.group.position.x > 70) { gone = true; g.scene.remove(uber.group); } });
}

// ---------- Sit at a bar, get served ----------
async function barScene(g, room, o) {
  const { player } = g, cam = g.camera, seat = room.seat, tn = room.tender;
  g.control = false; g.setObjective(null); const p0 = player.pos.clone(), c0 = cam.position.clone(), q0 = cam.quaternion.clone(), r0 = player.group.rotation.y; player.pose('sit');
  const aim = (pos, look) => { cam.position.copy(pos); cam.lookAt(look); }; const m = new THREE.Object3D(); const A = V3(1.15, 1.95, -1.35), L = V3(-0.25, 1.32, -5);
  const head = Math.PI; await g.shot(0.9, (k) => { const s = smooth(k); player.pos.set(lerp(p0.x, seat.x, s), lerp(p0.y, seat.y, s), lerp(p0.z, seat.z, s)); let d = head - r0; d = Math.atan2(Math.sin(d), Math.cos(d)); player.group.rotation.y = r0 + d * s; aim(A, L); const q = cam.quaternion.clone(); cam.position.lerpVectors(c0, A, s); cam.quaternion.slerpQuaternions(q0, q, s); });
  room.walk = 1.6; tn.group.rotation.y = Math.PI / 2; await g.shot(1.35, (k) => { tn.pos.x = lerp(-3.2, -0.1, smooth(k)); if (k > 0.85) tn.group.rotation.y = lerp(Math.PI / 2, 0, (k - 0.85) / 0.15); aim(A, L); }); room.walk = 0; tn.group.rotation.y = 0; tn.pose('wave'); setTimeout(() => { if (tn.poseName === 'wave') tn.pose(null); }, 1300);
  ui.say(o.tenderName, o.greet, 60000); const i = await g.hold(ui.choose(o.options), () => aim(A, L)); sfx.clink(); return i;
}

async function luckys(g) {
  const room = makeLuckys(); await ui.fade(true); g.enter(room, 0, 6.4, Math.PI); room.collide(g.player.pos, 0.3); sfx.door(); await ui.fade(false); await finish(); g.control = true;
  await newTask('Order a drink'); g.setObjective({ x: 0, z: -2.2 }); await g.reach(0.95);
  const pick = await barScene(g, room, { tenderName: 'Bartender', greet: `Welcome to Lucky’s, ${g.first}. What are we drinking?`, options: DRINKS });
  const tn = room.tender, cam = g.camera; ui.say('Bartender', ['Salt? Honey, of course salt.', 'Shaken. I don’t care what James Bond’s doing.', 'Vacation in a glass. Coming right up.'][pick], 2300);
  const tin = mesh([xf(cyl(0.05, 0.065, 0.2, 8, '#d9dde0'), 0, 0, 0), xf(cyl(0.035, 0.05, 0.1, 8, '#b9c0c4'), 0, 0.14, 0)], MAT_SHINY); room.scene.add(tin); tn.pose('shake'); sfx.shake();
  await g.shot(2, (k, t) => { tin.position.set(tn.pos.x, 1.24 + Math.sin(t * 26) * 0.07, tn.pos.z + 0.46); tin.rotation.set(0.6 + Math.sin(t * 26) * 0.3, 0, 0.5); cam.position.set(0.45, 1.62, -3.1 - k * 0.25); cam.lookAt(-0.1, 1.38, -5.2); cam.rotation.z += Math.sin(t * 26) * 0.006; });
  room.scene.remove(tin); tn.pose('hold'); const dr = makeDrink(pick); dr.scale.setScalar(1.25); room.scene.add(dr); g.player.group.visible = false; sfx.clink();
  await g.shot(1.3, (k) => { const s = 1 - (1 - k) ** 3; dr.position.set(lerp(-0.5, 0, s), 1.125, lerp(-4.15, -3.62, s)); dr.rotation.y = s * 5; cam.position.set(0.42, 1.52, -2.72); cam.lookAt(0, 1.24, -3.75); }); tn.pose(null); ui.say('Bartender', 'That’ll be $38. The view of the parking lot is free.', 2300);
  g.player.group.visible = true; g.player.pose('drink'); await g.shot(1.7, (k) => { const s = smooth(clamp(k * 2.4, 0, 1)); dr.position.set(lerp(0, -0.02, s), lerp(1.125, 1.62, s), lerp(-3.62, -3.24, s)); dr.rotation.x = s * 0.5; cam.position.set(1.3, 1.85, -4.5); cam.lookAt(0, 1.68, -3); }); sfx.bite();
  await ui.fade(true); g.player.pose(null); g.exit(g.street.places.luckysOut.x, 21, Math.PI); ui.bars(true); setTimeout(() => ui.fade(false), 60);
  await g.shot(2.9, (k, t, dt) => { g.player.pos.z = lerp(21, 14.2, k); g.player.pos.x = -8.2 + Math.sin(t * 2.6) * 0.18; g.player.group.rotation.y = Math.PI + Math.cos(t * 2.6) * 0.2; g.player.update(dt, 2.2); cam.position.set(-8.5, 1.05 + k * 0.5, 11.6 - k * 2.4); cam.lookAt(-8.2, 1.4 + (1 - k) * (1 - k) * 2.6, 21); });
  ui.bars(false); await finish(); g.player.group.rotation.y = -Math.PI / 2 - 0.3; g.camYaw = -Math.PI / 2; g.control = true;
}

async function honorBar(g) {
  const { street } = g, H = street.honor, P = street.places, pl = g.player; await newTask('Get a chicken sandwich at the Honor Bar'); g.setObjective(P.honorDoor, [{ ...P.honorSteps, r: 2 }]); g.npcs.enabled = true; g.npcs.hazT = 2.5; g.npcs.hazGap = 6;
  g.npcs.cameo('brenda', street.road, street.near(-34), 11.4, -1); g.after(6, () => g.outside && g.npcs.cameo('rob', street.road, g.ps() + 32, 11.2, -1));
  // Up the steps, through the tower door
  await g.reach(1.15); g.control = false; g.setObjective(null); g.npcs.clearHazards(); sfx.door(); const p0 = pl.pos.clone(), w = H.W(0, H.a + 0.35), yaw = H.ry + Math.PI;
  await g.shot(1.15, (k, t, dt) => { H.door.rotation.y = H.ry - smooth(k * 1.8) * 1.5; const s = smooth(clamp((k - 0.35) / 0.65, 0, 1)); pl.pos.set(lerp(p0.x, w[0], s), H.TH, lerp(p0.z, w[1], s)); pl.group.rotation.y += Math.atan2(Math.sin(yaw - pl.group.rotation.y), Math.cos(yaw - pl.group.rotation.y)) * 0.2; pl.update(dt, k > 0.35 ? 1.6 : 0); g.follow(dt); if (k > 0.7) ui.fade(true, 250); });
  const room = makeHonor(), cam = g.camera, walk = (a, b) => { pl.group.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); return (k, dt) => { pl.pos.lerpVectors(a, b, k); pl.update(dt, 2); }; }; await ui.fade(true, 150); H.door.rotation.y = H.ry; g.enter(room, -8.3, -4.6, Math.PI / 2); ui.bars(true); setTimeout(() => ui.fade(false), 80);
  let step = walk(V3(-8.4, 0, -4.6), V3(-6.3, 0, -2.2)); await g.shot(2.1, (k, t, dt) => { step(k, dt); cam.fov = 58; cam.position.set(2.6 - k * 0.5, 1.72, -1.15 + k * 0.15); cam.lookAt(-6.2, 1.35, -4.9); });
  step = walk(V3(-5.4, 0, -1.5), V3(-0.1, 0, -1.9)); await g.shot(2, (k, t, dt) => { step(k, dt); cam.fov = g.fov + 4; cam.position.set(0.5 - k * 0.3, 1.95, 4.1 - k * 1.3); cam.lookAt(0.2, 1.75, -6); }); pl.pos.set(0.3, 0, -1.7); ui.bars(false);
  const i = await barScene(g, room, { tenderName: 'Bartender', greet: 'Evening. Let me guess.', options: [{ label: 'The chicken sandwich' }, { label: 'Chicken sandwich, but casually' }, { label: 'Whatever Oprah’s having' }] });
  ui.say('Bartender', ['Thought so.', 'Very casual. Nobody noticed.', 'She’s having the chicken sandwich.'][i], 2200); room.walk = 1.6; await g.shot(0.9, (k) => { room.tender.group.rotation.y = Math.PI / 2; room.tender.pos.x = lerp(-0.1, 2, k); cam.position.set(1.15, 1.95, -1.35); cam.lookAt(-0.25, 1.32, -5); }); room.walk = 0;
  const s = makeSandwich(); s.scale.setScalar(1.7); room.scene.add(s); g.player.group.visible = false; sfx.clink(); await g.shot(1.5, (k) => { const q = 1 - (1 - k) ** 3; s.position.set(lerp(1.6, 0, q), 1.125, -3.72); s.rotation.y = -0.6 + q * 0.9; cam.position.set(0.1, 1.78, -2.75); cam.lookAt(0, 1.2, -3.78); });
  for (let b = 0; b < 3; b++) { sfx.bite(); s.userData.slices[2 - b].visible = false; const z0 = 0.05; await g.shot(0.5, (k) => { const p = Math.sin(k * Math.PI); cam.position.set(0.1, 1.78 - p * z0, -2.75 - p * 0.12); cam.lookAt(0, 1.2, -3.78); }); }
  g.player.group.visible = true; ui.say(g.name, 'Worth the 9,000 miles.', 1900); await g.shot(1.6, () => { cam.position.set(1.2, 1.85, -4.6); cam.lookAt(0, 1.7, -3); });
  await ui.fade(true); pl.pose(null); const d = H.W(0, H.a + 0.9), o = P.honorOut; g.exit(d[0], d[1], H.ry); ui.bars(true); H.door.rotation.y = H.ry - 1.4; setTimeout(() => ui.fade(false), 80); const c = H.W(1.6, 14.2);
  await g.shot(3, (k, t, dt) => { const q = H.W(0, lerp(H.a + 0.9, 9, k)); pl.pos.set(q[0], street.groundY(q[0], q[1]), q[1]); pl.group.rotation.y = H.ry; pl.update(dt, 2); H.door.rotation.y = H.ry - 1.4 * (1 - smooth(k * 2)); cam.position.set(c[0], 1.7 + k * 0.2, c[1]); const l = H.W(0, 3 + k * 5); cam.lookAt(l[0], lerp(5.4, 1.5, smooth(k)), l[1]); });
  pl.pos.set(o.x, 0, o.z); g.camYaw = 1.85; pl.group.rotation.y = 1.85; g.snap = true; ui.bars(false); await finish(); g.control = true;
}

// Scripted roll-up outside the Honor Bar
async function gene(g) {
  const { player, camera: cam, street } = g, R = street.road, s = g.ps(), at = (a, d, y) => { const q = R.at(a, d); return V3(q.x, y, q.z); };
  g.control = false; ui.bars(true); ui.alert('GREEN JAG. WHITE BEARD. IT’S GENE!'); let stopped, go; const arrived = new Promise((r) => (stopped = r)); const e = g.npcs.geneDrive(R, s + 38, -1, (q, leave) => { go = leave; stopped(); });
  const c = at(s - 2.6, 15.6, 1.95), l = at(s + 1.5, 3, 1.15), c0 = cam.position.clone(), look = V3(); const h = at(s, 2, 0), yaw = Math.atan2(h.x - player.pos.x, h.z - player.pos.z); let k0 = 0;
  const frame = (dt) => { k0 = Math.min(1, k0 + dt * 1.3); const k = smooth(k0); cam.position.lerpVectors(c0, c, k); const car = e.root.position; look.lerp(V3(lerp(l.x, car.x, 0.45), 1.2, lerp(l.z, car.z, 0.45)), look.lengthSq() ? 0.12 : 1); cam.lookAt(look); cam.fov = lerp(cam.fov, 44, 0.06); player.group.rotation.y += Math.atan2(Math.sin(yaw - player.group.rotation.y), Math.cos(yaw - player.group.rotation.y)) * 0.12; };
  await g.hold(arrived, frame); const b = bubble(e.gene.group, 'I just made some fresh Tre Lune x Lucky jeans. Want some?', { who: 'Gene Montesano', y: 1.9, t: 60 }); const i = await g.hold(ui.choose([{ label: 'Sure' }, { label: 'I’m good' }]), frame); b.t = 0;
  if (i === 0) {
    const p = mesh([xf(box(0.34, 0.16, 0.18, '#3a5f94'), 0, 0.42, 0), xf(box(0.15, 0.7, 0.16, '#3a5f94', 0.1), 0.09, 0, 0, 0, 0, 0.08), xf(box(0.15, 0.7, 0.16, '#3a5f94', 0.1), -0.09, 0, 0, 0, 0, -0.08), xf(box(0.36, 0.04, 0.2, '#c98a55'), 0, 0.5, 0)]); const a = V3(); e.gene.group.getWorldPosition(a); a.y += 1.2; g.scene.add(p); sfx.whoosh(); player.pose('push');
    await g.shot(0.85, (k, t, dt) => { frame(dt); const q = player.pos; p.position.set(lerp(a.x, q.x, k), lerp(a.y, 1.5, k) + Math.sin(k * Math.PI) * 2, lerp(a.z, q.z, k)); p.rotation.z += dt * 9; p.rotation.x += dt * 5; });
    g.scene.remove(p); sfx.splat(); player.pose(null); player.recolorPants('#3a5f94'); ui.alert('FREE JEANS. PERFECT FIT.'); bubble(e.gene.group, 'Looks better on you than the mannequin!', { who: 'Gene Montesano', y: 1.9, t: 3 });
  } else bubble(e.gene.group, 'Suit yourself, kid.', { who: 'Gene Montesano', y: 1.9, t: 3 });
  await g.shot(1.6, (k, t, dt) => frame(dt)); go(); sfx.honk(); await g.shot(1, (k, t, dt) => frame(dt)); ui.bars(false); g.camYaw = 1.85; g.camPitch = 0.2; g.lookAtV = look.clone(); g.control = true;
}

async function vault(g) {
  const { street, player, camera: cam } = g, P = street.places; await gene(g); await newTask('Check inventory at the Baja Vault'); g.setObjective(P.vaultGate, [{ x: -62, z: 25 }, { x: -62.5, z: 57 }]);
  g.npcs.hazT = 16; g.npcs.hazGap = 0; g.after(0.5, () => g.outside && g.npcs.cameo('ellen', street.circle, street.circle.length - 66, 5.9, 1));
  await g.reach(1.7); ui.cancelChoice(); g.control = false; g.npcs.clearHazards(); sfx.door(); await g.shot(0.7, (k) => { street.gate.rotation.y = -smooth(k) * 1.5; g.follow(0.016); }); g.control = true; ui.hint('Down the side passage, past the bins', 3500); g.setObjective(P.vaultDoor); await g.reach(1.15);
  g.control = false; g.setObjective(null); player.group.visible = false; const c0 = cam.position.clone(), q0 = cam.quaternion.clone(), eye = V3(-73.1, 1.55, 69), at = V3(-76, 1.25, 69); cam.position.copy(eye); cam.lookAt(at); const q1 = cam.quaternion.clone();
  await g.shot(0.6, (k) => { cam.position.lerpVectors(c0, eye, smooth(k)); cam.quaternion.slerpQuaternions(q0, q1, smooth(k)); }); sfx.door(); await g.shot(1, (k) => { street.vaultDoor.rotation.y = -smooth(k) * 1.45; cam.position.set(-73.1 - k * 0.9, 1.55, 69); cam.lookAt(at); if (k > 0.75) ui.fade(true, 200); });
  const room = makeVault(); g.world = room; const e = V3(0, 1.55, 2), pan = (t) => { cam.position.set(Math.sin(t * 0.7) * 0.12, 1.5 + Math.sin(t * 1.3) * 0.02, Math.max(1.05, 2 - t * 0.4)); cam.lookAt(Math.sin(t * 0.5) * 0.5, 0.95, -1.8); }; cam.fov = 62; pan(0); await ui.fade(false, 500); ui.say(g.name, 'So this is the whole operation.', 2200); let t0 = 0; await g.shot(2.6, (k, t) => { t0 = t; pan(t); });
  ui.say('Inventory', 'One Surfing Cowboy cap is sitting right on top.', 60000); let tt = t0; const c = await g.hold(ui.choose([{ label: 'Take the Surfing Cowboy hat' }, { label: 'Leave it' }]), (dt) => { tt += dt; pan(tt); }); ui.say('', '', 1);
  if (c === 0) {
    const hat = mesh([makeCap('#f4eee0', '#27466b', true)]); room.scene.add(hat); const lamp = new THREE.PointLight('#ffe2b8', 2.4, 3); room.scene.add(lamp); sfx.pop(); const from = V3(0.1, 0.85, -1.5), cp = cam.position.clone(), fw = V3(0, 0, -1).applyQuaternion(cam.quaternion), up = V3(0, 1, 0).applyQuaternion(cam.quaternion); const hold = cp.clone().addScaledVector(fw, 0.8).addScaledVector(up, -0.06); lamp.position.copy(cp).addScaledVector(up, 0.4); const cq = cam.quaternion.clone(); const stay = () => { cam.position.copy(cp); cam.quaternion.copy(cq); };
    await g.shot(0.7, (k) => { stay(); hat.position.lerpVectors(from, hold, smooth(k)); hat.rotation.set(0.1, k * 6.28, 0); }); ui.say('Baja Montecito', 'The Dual Tone Surfing Cowboy Cap', 2400); await g.shot(2.3, (k, t) => { stay(); hat.position.copy(hold); hat.rotation.set(0.12 + Math.sin(t * 2) * 0.05, Math.sin(t * 2.2) * 0.75, 0); });
    const top = cp.clone().addScaledVector(up, 0.24).addScaledVector(fw, 0.02); await g.shot(0.75, (k) => { stay(); const s = smooth(k); hat.position.lerpVectors(hold, top, s); hat.position.addScaledVector(up, Math.sin(s * Math.PI) * 0.2); hat.rotation.set(-0.1 * s, s * Math.PI, 0); }); sfx.snap(); room.scene.remove(hat); g.giveHat(); g.bill.visible = true; await g.shot(1.3, (k, t) => { stay(); cam.rotateX(Math.sin(t * 4) * 0.02 * (1 - k)); });
  } else { ui.say(g.name, 'Not my place to touch the merch.', 1600); await g.shot(1.6, (k, t, dt) => { tt += dt; pan(tt); }); }
  await ui.fade(true); g.world = null; street.vaultDoor.rotation.y = 0; player.pos.set(P.vaultDoor.x + 0.7, 0, P.vaultDoor.z - 0.6); player.group.rotation.y = g.camYaw = Math.PI; player.group.visible = true; if (c === 0) g.setView(true); await ui.fade(false); await finish(); g.control = true;
  if (c === 0) { ui.hint(g.input.touch ? 'Tap the eye to switch views' : 'Press V to switch views', 5000); g.after(5, () => g.setView(false)); }
}

export async function runTasks(g, from = 0) {
  const O = g.street.places; if (from) { const p = [0, O.luckysOut, O.honorOut, O.honorOut][from]; g.player.pos.set(p.x, 0, p.z); g.control = true; if (from < 2) await honorBar(g); if (from < 3) await vault(g); return roam(g); } // ?skip=2&task=1 jumps ahead for testing
  ui.stamp('Saturday, 5pm – Montecito', `${g.name}, from ${g.T.city}`); await wait(1500);
  g.control = true; ui.hint(g.input.touch ? 'Joystick to walk, orange button to jump' : 'WASD or arrows to walk, Space to jump, drag to look', 5500); await newTask('Enter Lucky’s'); g.setObjective(g.street.places.luckysDoor, [{ x: -8.2, z: 12.6, r: 1.7 }]); await g.reach(1.5); g.control = false; g.setObjective(null);
  await luckys(g); await honorBar(g); await vault(g); roam(g);
}

async function roam(g) {
  g.npcs.enabled = true; await newTask('Wander Coast Village Road', 'FREE ROAM'); ui.alert('MONTECITO, SURVIVED');
  const again = () => { if (g.outside && g.control) { const n = ['terry', 'brenda', 'rob', 'ellen'][NEXT.say++ % 4], d = g.travelDir(); const s = g.ps() + d * 34; if (s > 8 && s < g.street.road.length - 8) g.npcs.cameo(n, g.street.road, s, g.pd() >= 0 ? 11.3 : -11.3, -d); } g.after(18, again); }; g.after(6, again);
  await wait(7000); ui.hint('Refresh to land as someone new', 7000);
}
