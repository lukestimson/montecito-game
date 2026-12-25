// Walkers, obstacles, cameos and traffic. Everyone moves along a Path as (s, d).
import * as THREE from 'three';
import { makePerson, randomLocal, makeDog, DOG_TYPES, POSES } from './people.js';
import { makeCar, makeSkeleton } from './cars.js';
import { box, xf, cyl, mesh, ico, blob, lerp, clamp, pick, rr, MAT, cone, loft } from './geo.js';
import { ui, bubble } from './ui.js';
import { sfx } from './audio.js';
import { makeTantoAndPavo } from './tanto.js';
import { laneD } from './signs.js';
import { createCopper } from './copper.js';
import { createSkiers } from './skiers.js';
import { createAndreas } from './roscoe.js';
import { createTbone } from './tbone.js';
import { createTino } from './tino.js';
import { createCouple } from './gratitude.js';
import { createTrolley } from './trolley.js';
import { createJulie, createVadim } from './offers.js';
import { createDoodle } from './doodle.js';
import { createPickle } from './pickle.js';
import { createVolley } from './volley.js';
import { createBrothers } from './brothers.js';

const face = (dx, dz) => Math.atan2(dx, dz);
export const HIT_LINES = { volley: ['ACE!', '23 IS NOT TO BE MESSED WITH', 'RECEIVED WITH YOUR FACE'], trolley: ['YOU ARE NOW PART OF THE TOUR', 'NEXT STOP: YOU', 'TROLLEY’D'], car: ['FLATTER THAN A CREPE AT JEANNINE’S', 'G WAGON: 1  YOU: 0', 'VALET PARKED ON YOU'], stroller: ['STROLLER’D', 'RIGHT OF WAY: HERS', 'YOU HAVE BEEN PARENTED'], tbone: ['T-BONED', 'FLATTENED IN FORMALWEAR', 'TUXEDO: 1  YOU: 0'] };
// Lower bodies you can jump clean over
// Height of a car's body at a grid of points, measured once, so you can stand on the hood, the roof or in the bed
const GX = 5, GZ = 15, ray = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0);
function shell(car) { const g = car.group, m = car.inner.children.filter((o) => o.isMesh), A = []; g.updateWorldMatrix(true, true); for (let i = 0; i < GX; i++) for (let j = 0; j < GZ; j++) { const o = new THREE.Vector3((i / (GX - 1) - 0.5) * 1.7 * car.hw / g.scale.x, 5, (j / (GZ - 1) - 0.5) * 1.9 * car.half / g.scale.x).applyMatrix4(g.matrixWorld); ray.set(o, DOWN); const h = ray.intersectObjects(m, false)[0]; A.push(h ? h.point.y - g.position.y : 0); } return A; }
// Tanto's lines. WARN plays when he's rolling right at you, TALK the rest of the time.
const WARN = ['Watch out! I don’t know if I can control this thing!', 'Old Timer coming through!'];
const TALK = [['tanto', 'I just picked this guy up on the side of the road!'], ['pavo', 'Good evening! Tanto is showing me the whole street.'], ['tanto', 'Pavo will take me wherever I want to go. We’re rolling on over to Fosters Freeze!'], ['tanto', 'That chicken was way overdone, but I don’t give a rip.'], ['pavo', 'One more lap, Tanto?']];

export class NPCs {
  constructor(scene, street) {
    this.scene = scene; this.st = street; this.list = []; this.walkers = []; this.traffic = []; this.hazT = 9; this.hazI = 0; this.enabled = false;
    this.seen = {}; this.next = {}; ['brenda', 'andreas', 'wayne', 'tino', 'janet', 'tanto', 'julie', 'vadim', 'doodle', 'ryan', 'nicolie', 'nicholas'].map((k) => [Math.random(), k]).sort((a, b) => a[0] - b[0]).forEach(([, k], i) => { this.next[k] = 10 + i * 11 + rr(0, 4); }); this.star = null; this.spare = Array.from({ length: 9 }, () => { const p = randomLocal(); p.group.visible = false; scene.add(p.group); return p; });
    for (let i = 0; i < 13; i++) { const p = randomLocal(); scene.add(p.group); this.walkers.push({ p, s: rr(40, 260), side: i % 2 ? 1 : -1, d: rr(10.7, 12.5), dir: Math.random() < 0.5 ? 1 : -1, sp: rr(1, 1.7) }); }
    const cars = [['gwagon', '#1d1f22'], ['maserati', '#27466b'], ['porsche', '#e9e4d6'], ['rolls', '#5b1f2a'], ['corvette', '#2b3542'], ['gwagon', '#f3f1ec'], ['f8', '#d3202a'], ['targa', '#f3eee2']];
    cars.forEach(([t, c], i) => { const car = makeCar(t, c); scene.add(car.group); this.traffic.push({ car, s: 60 + i * 48, dir: i % 2 ? 1 : -1, sp: rr(7, 9.5), v: 8 }); });
    // Silver Cybertrucks pass through now and then, skeleton waving from the bed
    [[1, 14], [-1, 34]].forEach(([dir, wait]) => { const car = makeCar('cybertruck', '#c3c9cd', { s: 1.06 }), sk = makeSkeleton(); sk.group.position.set(0, 1.14, -1.85); sk.group.scale.setScalar(0.92); car.inner.add(sk.group); car.group.visible = false; scene.add(car.group); this.traffic.push({ car, sk, s: -9999, dir, sp: 7.5, v: 7.5, wait }); });
    { const tr = createTrolley(scene); this.traffic.push({ car: tr.car, tr, s: -9999, dir: 1, sp: 5.4, v: 5.4, wait: 20 }); } // the sightseeing trolley
  }
  // Everyone who gets a scripted part is made up front, so nobody has to be built in the middle of a scene
  cast() { this.tanto = { ...makeTantoAndPavo(), s: 0, dir: -1, i: 0, wait: 0, a: null }; this.scene.add(this.tanto.group); this.tanto.group.visible = false; this.copper = createCopper(this);
    const T = this.tanto; T.walk = T; T.show = (on) => { T.group.visible = on; }; T.roll = T.update; this.guests = { brenda: this.copper, tanto: { walk: T, show: T.show, update: (dt, g, pl) => this.rollTanto(dt, g, pl) }, wayne: createSkiers(this), andreas: createAndreas(this), tino: createTino(this), janet: createCouple(this), julie: createJulie(this), vadim: createVadim(this), doodle: createDoodle(this), ryan: createPickle(this), nicolie: createVolley(this), nicholas: createBrothers(this) }; for (const k in this.guests) this.guests[k].show(false); this.tbone = createTbone(this); }
  // What E (and Q) would do right now, and what speech bubbles must not cover
  pets() { return (this.star && this.guests[this.star].pets?.()) || []; }
  keep(g) { return (this.star && this.guests[this.star].keep?.(g)) || []; }
  // The regulars are treats, not wallpaper: one at a time, in a different order every trip, everybody once before anybody twice (a third time only in free roam), and they keep going instead of doubling back
  visits(dt, g, pr) {
    const R = this.st.road, S = this.star, ps = pr.s, end = (k) => { this.guests[k].show(false); this.star = null; this.next[k] = rr(200, 260); for (const o in this.next) if (o !== k) this.next[o] = Math.max(this.next[o], 11); };
    if (S) { const W = this.guests[S].walk, on = (W.s - ps) * W.dir; if (!g.petting && (on > 62 || on < -100 || W.s < 12 || W.s > R.length - 12)) end(S); return; }
    if (!g.control || Math.abs(pr.d) > 22 || this.list.some((e) => e.cameo)) return; const cap = g.roaming ? 3 : 2;
    for (const k in this.next) this.next[k] -= dt; const least = Math.min(...Object.keys(this.next).map((k) => this.seen[k] || 0));
    for (const k in this.next) { if ((this.seen[k] || 0) >= cap || (this.seen[k] || 0) > least || this.next[k] > 0) continue; const dir = [g.travelDir(), -g.travelDir()].find((d) => ps + d * 80 > 16 && ps + d * 80 < R.length - 16); if (!dir) continue; this.seen[k] = (this.seen[k] || 0) + 1; this.star = k; const at = { s: ps + dir * 80, dir: -dir, side: pr.d >= 0 ? 1 : -1, a: null }; Object.assign(this.guests[k].walk, at); this.guests[k].show(true); return; }
  }
  rollTanto(dt, g, pl) {
    const T = this.tanto, R = this.st.road;
    const p = T.group.position, dist = Math.hypot(p.x - pl.x, p.z - pl.z), near = dist < 6.5, sp = dist < 3 ? 0.35 : 1.05; T.s += T.dir * sp * dt; const h = this.heading(R, T.s, 12.3, T.dir); p.set(h.x, 0, h.z); if (T.a === null) T.a = h.a; let da = (h.a - T.a) % 6.283; if (da > 3.142) da -= 6.283; if (da < -3.142) da += 6.283; T.a += da * Math.min(1, dt * 3); T.group.rotation.y = T.a; T.update(dt, sp, near);
    T.wait -= dt; if (near && T.wait < 0 && g.control) { const f = T.group.rotation.y, dx = pl.x - T.group.position.x, dz = pl.z - T.group.position.z, d = Math.hypot(dx, dz), ahead = d < 7 && (dx * Math.sin(f) + dz * Math.cos(f)) / (d || 1) > 0.6; const [who, line] = ahead && !T.warned ? ['tanto', WARN[(T.w = (T.w || 0) + 1) % 2 ? 0 : 1]] : TALK[T.i++ % TALK.length]; T.warned = ahead; T.wait = 8; bubble(T[who].group, line, { who: who === 'tanto' ? 'Tanto' : 'Pavo', y: who === 'tanto' ? 1.75 : 2.05, t: 4.5, wait: !ahead }); }
    if (g.control && pl.y < 1) for (const o of [0.25, -0.75]) { const x = p.x + Math.sin(T.a) * o, z = p.z + Math.cos(T.a) * o, d = Math.hypot(pl.x - x, pl.z - z) || 1; if (d < 0.85) { pl.x += (pl.x - x) / d * (0.85 - d); pl.z += (pl.z - z) / d * (0.85 - d); } }
  }
  heading(path, s, d, dir) { const q = path.at(s, d); return { x: q.x, z: q.z, a: face(q.tx * dir, q.tz * dir) }; }

  // ---------- obstacles ----------
  dogMom(path, s, d, dir) {
    const mom = makePerson({ fem: true, skin: pick(['#e2a878', '#f1c9a5', '#b9805a', '#8a5a40']), hair: pick(['pony', 'bun', 'long']), hairColor: pick(['#e6c77f', '#8a5a34', '#2b211e', '#a8502e', '#d9d5cc']), glasses: '#26211f', topColor: pick(['#e8789a', '#4f8a8b', '#f2c14e', '#8a6bb0', '#f4f1ea', '#d8573f']), sleeves: 'none', bottomColor: pick(['#2b2d3a', '#4a5a49', '#6b3a4a', '#26282b']), shoeColor: '#f4f4f0', belt: '#f2c14e', h: 1.02 });
    this.scene.add(mom.group); const dogs = DOG_TYPES.slice(0, 6).map((t, i) => { const k = makeDog({ ...t, collar: pick(['#d3241d', '#27466b', '#2f7a43']) }); this.scene.add(k.group); return { k, a: (i / 6) * 6.28, w: rr(0.5, 1.1) * (i % 2 ? 1 : -0.6), r: rr(1.25, 2.1), t: rr(0, 6), x: 0, z: 0 }; });
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6 * 6), 3)); const leash = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#c2453b' })); leash.frustumCulled = false; this.scene.add(leash);
    const e = { kind: 'dogs', s, d, dir, alertText: 'MONTECITO MOMMA COMING THROUGH!', objs: [mom.group, leash, ...dogs.map((q) => q.k.group)], root: mom.group, bark: 0,
      update: (dt, pl) => {
        const G = this.player, stop = !!G.sorry || !!G.petting; e.s += stop ? 0 : dir * 1.25 * dt; const h = this.heading(path, e.s, d + Math.sin(e.s * 0.22) * 0.8, dir); mom.pos.set(h.x, 0, h.z); mom.group.rotation.y = h.a; mom.update(dt, stop ? 0 : 1.3); const arr = lg.attributes.position.array; { const k = Math.hypot(pl.x - h.x, pl.z - h.z) || 1; if (k < 0.7 && G.control) { pl.x += (pl.x - h.x) / k * (0.7 - k); pl.z += (pl.z - h.z) / k * (0.7 - k); } }
        dogs.forEach((q, i) => { if (q.sq > 0) { const g = q.k.group, b = g.userData.s ||= g.scale.x; q.sq -= dt; const k = q.sq > 0.45 ? 0.05 : q.sq > 0 ? 1 + Math.cos((0.45 - q.sq) * 22) * -q.sq * 2 : 1, w = q.sq > 0.45 ? 1.45 : 1; g.scale.set(b * w, b * Math.max(0.05, k), b * w); if (q.sq <= 0) q.back = 1; arr.set([h.x, 0.95, h.z, q.x, 0.08, q.z], i * 6); return; }
          q.t += dt; const sniff = Math.sin(q.t * 0.9 + i) > 0.55; q.a += q.w * dt * (sniff ? 0.15 : 1); const r = q.r + Math.sin(q.t * 1.3) * 0.3, tx = h.x + Math.cos(q.a) * r, tz = h.z + Math.sin(q.a) * r, ease = q.back > 0 ? Math.min(1, dt * 3.5) : 1; q.back = Math.max(0, (q.back || 0) - dt * 0.6); const x = lerp(q.x, tx, ease), z = lerp(q.z, tz, ease); const g = q.k.group; if (Math.hypot(x - q.x, z - q.z) > 0.002) { const ta = face(x - q.x, z - q.z); let da = (ta - g.rotation.y) % 6.283; if (da > 3.14) da -= 6.283; if (da < -3.14) da += 6.283; g.rotation.y += da * Math.min(1, dt * 7); } g.position.set(x, 0, z); g.rotation.x = sniff ? 0.18 : 0; q.x = x; q.z = z; q.k.update(dt, sniff ? 0.2 : 1); if (G.control && !G.grace && pl.y < 0.45 && Math.hypot(pl.x - x, pl.z - z) < 0.5) { q.sq = 3; G.squashDog({ x, z }); } arr.set([h.x, 0.95, h.z, x, 0.42 * g.scale.x, z], i * 6); });
        lg.attributes.position.needsUpdate = true; return false;
      } }; return e;
  }
  strollers(path, s, dir, side) {
    const kids = (n, c) => { const l = []; const w = n * 0.66; l.push(xf(box(w, 0.4, 0.75, c), 0, 0.62, 0), xf(box(w, 0.06, 0.85, '#2a2c30'), 0, 0.4, 0)); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.66; l.push(xf(loft([{ y: -0.13, x: 0.09, z: 0.1 }, { y: 0.03, x: 0.15, z: 0.14 }, { y: 0.16, x: 0.09, z: 0.1 }], pick(['#f1c9a5', '#e8b48c', '#b9805a'])), x, 1.0, 0.03), xf(blob(0.12, pick(['#e6c77f', '#8a5a34', '#4a3228']), 0.2, 0), x, 1.15, -0.02), xf(cone(0.36, 0.34, 4, c, 0.1), x, 1.4, -0.12, 0.78), xf(box(0.02, 0.03, 0.01, '#222', 0), x - 0.05, 1.03, 0.165), xf(box(0.02, 0.03, 0.01, '#222', 0), x + 0.05, 1.03, 0.165)); } for (const x of [-w / 2, 0, w / 2]) for (const z of [0.34, -0.32]) l.push(xf(cyl(0.17, 0.17, 0.07, 8, '#26282b'), x, 0.17, z, 0, 0, Math.PI / 2)); for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) l.push(xf(box(0.04, 0.6, 0.04, '#2a2c30'), x, 0.85, -0.55, 0, -0.5)); l.push(xf(box(w * 0.9, 0.05, 0.05, '#2a2c30'), 0, 1.08, -0.68)); return mesh(l); };
    const A = makePerson({ fem: true, skin: pick(['#f1c9a5', '#e2a878', '#b9805a']), hair: pick(['bun', 'pony', 'bob']), hairColor: pick(['#8a5a34', '#e6c77f', '#2b211e', '#a8502e']), topColor: pick(['#f4f1ea', '#e7b7a0', '#a9c3b0', '#27466b']), bottom: 'wide', bottomColor: pick(['#cbbf9f', '#5f6f86', '#f4f1ea']), glasses: '#26211f', shoeColor: '#f4f4f0' }), Bp = makePerson({ skin: pick(['#e8b48c', '#dca47a', '#8a5a40']), hair: pick(['swoop', 'fade', 'short']), hairColor: '#4a3228', topColor: pick(['#a9c3d6', '#f4f1ea', '#c2453b', '#4f7f42']), bottom: 'shorts', bottomColor: pick(['#2f3e55', '#cbbf9f', '#6b5a4a']), shoeColor: '#f4f4f0', beard: pick(['#4a3228', '#4a3228', undefined]) });
    A.pose('push', 1); Bp.pose('push', 1); const g = new THREE.Group(); const s1 = kids(3, pick(['#e07a5a', '#8a6bb0', '#3f7f9a'])), s2 = kids(2, pick(['#4f8a8b', '#d8a24a', '#c2453b'])); s1.position.set(-0.98, 0, 0.75); s2.position.set(1.02, 0, 0.95); A.group.position.set(-0.98, 0, -0.35); Bp.group.position.set(1.02, 0, -0.15); g.add(s1, s2, A.group, Bp.group); this.scene.add(g);
    const e = { kind: 'stroller', s, dir, alertText: pick(['TRIPLE-WIDE! FIVE KIDS! NO BRAKES!', 'FAMILY OF SEVEN HAS THE RIGHT OF WAY!']), objs: [g], root: g, ro: { g, flat: 1.5, kind: 'stroller' }, update: (dt, pl) => { e.s += dir * 1.35 * dt; const h = this.heading(path, e.s, side * 11.1, dir); g.position.set(h.x, 0, h.z); g.rotation.y = h.a; A.update(dt, 1.3); Bp.update(dt, 1.3); s1.position.y = Math.abs(Math.sin(e.s * 6)) * 0.02; const dx = pl.x - h.x, dz = pl.z - h.z, c = Math.cos(h.a), n = Math.sin(h.a); const lx = dx * c - dz * n, lz = dx * n + dz * c; return pl.y < 0.82 && Math.abs(lx) < 2.05 && lz > -0.7 && lz < 1.6; } }; return e;
  }
  rogueCar(path, s, dir, side) {
    const t = Math.random() < 0.6 ? 'gwagon' : 'maserati', car = makeCar(t, t === 'gwagon' ? pick(['#1d1f22', '#f3f1ec', '#b8c4a8']) : '#8e2430', { s: t === 'gwagon' ? 1.15 : 1 }); this.scene.add(car.group); const dr = makePerson({ fem: true, hair: 'long', hairColor: '#e6c77f', glasses: '#26211f' });
    const lane = dir > 0 ? -2 : 2; let d = lane, honk = false; const e = { kind: 'car', s, dir, alertText: t === 'gwagon' ? 'G WAGON ON THE SIDEWALK!' : 'MASERATI, MID-TEXT, INCOMING!', objs: [car.group], root: car.group, ro: { g: car.group, car, kind: 'car' }, range: 24,
      update: (dt, pl, ps) => { const ahead = (ps - e.s) * dir, on = ahead < 26 && ahead > -9; const sp = on ? 5 : 8; e.s += dir * sp * dt; const pd = d; d = lerp(d, on ? side * 11.2 : Math.sign(lane) * laneD(e.s, 2), Math.min(1, dt * 1.1)); const h = this.heading(path, e.s, d, dir); car.group.position.set(h.x, 0, h.z); car.group.rotation.y = h.a + Math.atan2((d - pd) * dir, sp * dt); car.inner.rotation.z = Math.sin(e.s * 0.9) * 0.03; car.inner.position.y = Math.abs(d) > 8 ? Math.abs(Math.sin(e.s * 1.7)) * 0.07 : 0; car.roll(sp * dt); if (ahead < 15 && ahead > 0 && !honk) { honk = true; sfx.honk(car.group.position); } return this.carHit(car, pl); } }; return e;
  }
  local(g, p) { const dx = p.x - g.position.x, dz = p.z - g.position.z, c = Math.cos(g.rotation.y), n = Math.sin(g.rotation.y); return [dx * c - dz * n, dx * n + dz * c]; }
  // Roof height of a rideable thing under a point, or 0 when you're not over it
  roof(o, lx, lz) { if (o.flat) return Math.abs(lx) < 2 && lz > 0 && lz < 1.6 ? o.flat : 0; const c = o.car; if (Math.abs(lx) > c.hw + 0.18 || Math.abs(lz) > c.half + 0.15) return 0; const A = c.shell ||= shell(c), i = clamp(Math.round((lx / (1.7 * c.hw) + 0.5) * (GX - 1)), 0, GX - 1), j = clamp(Math.round((lz / (1.9 * c.half) + 0.5) * (GZ - 1)), 0, GZ - 1); return A[i * GZ + j] || 0.9; }
  // What the player is standing on or about to land on. Come down from higher than about half its height and you're aboard.
  under(p, cur) { let b = null; for (const o of this.rides || []) { const [x, z] = this.local(o.g, p), h = Math.abs(x) < 3.5 && Math.abs(z) < (o.car ? o.car.half + 0.2 : 4) ? this.roof(o, x, z) : 0; if (h && (o === cur || p.y > h * 0.55) && (!b || h > b.y)) b = { o, y: h }; } return b; }
  carHit(car, pl) { const [x, z] = this.local(car.group, pl); return Math.abs(x) < car.hw + 0.15 && Math.abs(z) < car.half + 0.1 && pl.y < this.roof({ car }, x, z) * 0.55; }

  add(e) { e.warned = false; this.list.push(e); return e; }
  remove(e) { for (const o of e.objs) this.scene.remove(o); const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); }
  clearHazards() { for (const e of [...this.list]) if (e.kind) this.remove(e); }

  // ---------- cameos: walk in from ahead, speak once when close ----------
  cameo(name, path, s, d, dir) {
    this.seen[name] = (this.seen[name] || 0) + 1; const mk = CAMEOS[name](this), g = mk.group; this.scene.add(g); let said = false;
    const e = { cameo: name, s, d, dir, objs: [g], root: g, update: (dt, pl) => { const h = this.heading(path, e.s, d, dir), dist = Math.hypot(pl.x - h.x, pl.z - h.z); const stop = mk.stops && dist < 4.5 && (e.hold = (e.hold || 0) + dt) < 5; if (!stop) e.s += dir * mk.speed * dt; g.position.set(h.x, 0, h.z); g.rotation.y = stop ? lerp(g.rotation.y, h.a, 0.1) : h.a; mk.update(dt, stop ? 0 : mk.speed, pl); if (!said && dist < 11) { said = true; mk.speak(this.player); } if (dist < 0.6 && !mk.big) { pl.x += (pl.x - h.x) * 0.2; pl.z += (pl.z - h.z) * 0.2; } return false; } };
    return this.add(e);
  }
  geneDrive(path, s, dir, onOffer) {
    const car = makeCar('jaguar', '#1d4a33', { s: 1.08 }); const gene = makePerson({ skin: '#e0a57c', hair: 'flowy', hairColor: '#f1eee6', beard: '#f1eee6', topColor: '#6f8fae', bottomColor: '#3a5678', glasses: '#26211f', smile: true, scarf: '#d8cdb8' }); gene.pose('drive', 1); gene.group.position.set(-0.38, 0.42, -0.45); car.inner.add(gene.group); this.scene.add(car.group);
    const lane = dir > 0 ? -2.2 : 2.2; let st = 0, off = false; const e = { cameo: 'gene', s, dir, objs: [car.group], root: car.group, ro: { g: car.group, car, kind: 'car' }, gene, update: (dt, pl, ps) => { const gap = (ps - e.s) * dir; let sp = 9; if (st === 0 && gap < 22) sp = clamp((gap - 1) * 1.1, 1.6, 9); if (st === 0 && gap < 2.2) { st = 1; sp = 0; } if (st === 1) { sp = 0; if (!off) { off = true; sfx.honk(car.group.position); onOffer(e, () => { st = 2; }); } } const h = this.heading(path, e.s, Math.sign(lane) * laneD(e.s, 2.2), dir); e.s += dir * sp * dt; car.group.position.set(h.x, 0, h.z); car.group.rotation.y = h.a; car.roll(sp * dt); gene.update(dt, 0); const t = performance.now() / 1000; gene.bone('head').rotation.y = st === 1 ? 0.9 : Math.sin(t) * 0.1; return false; } }; return this.add(e);
  }

  update(dt, g) {
    const pl = g.player.pos, pr = this.st.road.project(pl.x, pl.z), ps = pr.s; this.player = g; const ride = g.ride, seat = ride && this.local(ride.g, pl), ra = ride?.g.rotation.y, rx = ride?.g.position.x, rz = ride?.g.position.z; this.visits(dt, g, pr); if (this.star) this.guests[this.star].update(dt, g, pl);
    // Everyone else gives the regulars room: step to the curb or the wall to pass, and wait politely out of the shot while someone is being petted
    const busy = !!(g.petting || g.sorry), spots = this.star ? this.guests[this.star].keep(g).map((q) => this.st.road.project(q.x, q.z)) : [], room = (w) => { const near = spots.filter((q) => Math.abs(q.s - w.s) < 6.5 && q.d * w.side > 0).map((q) => Math.abs(q.d)); if (!near.length) return w.d; const lo = Math.min(...near) - 0.85, hi = Math.max(...near) + 0.75; return w.d < lo || w.d > hi ? w.d : lo >= 9.3 && (w.d - lo < hi - w.d || hi > 12.9) ? Math.max(9.35, lo) : Math.min(12.9, hi); };
    for (const w of this.walkers) {
      const at = (w.s - ps) * w.dir, wait = busy && w.side * pr.d > 0 && at < -4.6 && at > -9; w.s += wait ? 0 : w.dir * w.sp * dt; const far = w.s - ps; if (far > 95 || far < -65) { w.s = far > 0 ? ps - 60 : ps + rr(70, 94); const i = Math.floor(Math.random() * this.spare.length), p = this.spare[i]; w.p.group.visible = false; this.spare[i] = w.p; w.p = p; } /* someone else walks on, not the same face again */ w.s = clamp(w.s, 6, this.st.road.length - 6); if (w.s <= 7) w.dir = 1; if (w.s >= this.st.road.length - 7) w.dir = -1;
      w.o = lerp(w.o ?? w.d, room(w), Math.min(1, dt * 1.6)); const h = this.heading(this.st.road, w.s, w.side * w.o, w.dir); w.p.pos.set(h.x, 0, h.z); w.p.group.rotation.y = h.a; const dist = Math.hypot(h.x - pl.x, h.z - pl.z); w.p.group.visible = dist < 90 && !(busy && (dist < 4.4 || Math.hypot(h.x - g.camera.position.x, h.z - g.camera.position.z) < 2.6)); if (dist < 70) w.p.update(dt, wait ? 0 : w.sp); w.p.mesh.castShadow = dist < 28;
      if (dist < 0.75 && g.control && pl.y < 1.2) { pl.x += (pl.x - h.x) / (dist || 1) * (0.75 - dist); pl.z += (pl.z - h.z) / (dist || 1) * (0.75 - dist); }
    }
    let hit = null; this.tbone.update(dt, g, pl, pr); if (g.control && !g.grace && !ride && this.tbone.hit(pl)) hit = 'tbone';
    for (const t of this.traffic) {
      const X = t.sk || t.tr; if (X) { if (t.wait > 0) { if (g.control) t.wait -= dt; if (t.wait > 0) { t.car.group.visible = false; t.s = -9999; continue; } t.s = ps - t.dir * 105; if (t.s < 4 || t.s > this.st.road.length - 4) { t.wait = 5; t.s = -9999; continue; } t.car.group.visible = true; t.v = t.sp; t.tr?.start(); } X.update(dt, g, pl, t.s, ps, t.dir); if ((t.s - ps) * t.dir > 120 || t.s < 3 || t.s > this.st.road.length - 4) { t.wait = t.tr ? rr(45, 75) : rr(18, 34); if (t.tr) t.dir = Math.random() < 0.5 ? 1 : -1; continue; } }
      let ahead = 1e9; for (const o of this.traffic) if (o !== t && o.dir === t.dir && o.car.group.visible) { const k = (o.s - t.s) * t.dir - (o.car.half + t.car.half - 4.8); if (k > -2) ahead = Math.min(ahead, k); } for (const o of this.list) if (o.cameo === 'gene' && o.dir === t.dir) { const k = (o.s - t.s) * t.dir; if (k > 0) ahead = Math.min(ahead, k); }
      const B = this.block; if (B) { const k = ((t.dir > 0 ? B.a : B.b) - t.s) * t.dir; if (k > -4) ahead = Math.min(ahead, Math.max(0, k)); }
      t.v = lerp(t.v, ahead < 12 ? clamp(ahead - 7, 0, t.sp) : t.sp, dt * 3); t.s += t.dir * t.v * dt; if (t.s > ps + 170 || t.s > this.st.road.length - 3) t.s = Math.max(2, ps - 80 - Math.random() * 40); else if (t.s < Math.max(2, ps - 130)) t.s = ps + 110 + Math.random() * 50;
      if (B && t.s > B.a - 4 && t.s < B.b + 4) { t.s = t.dir > 0 ? B.a - 9 : B.b + 9; for (let n = 0; n < 8 && this.traffic.some((o) => o !== t && o.dir === t.dir && Math.abs(o.s - t.s) < 8); n++) t.s -= t.dir * 9; t.v = 0; }
      const q = this.heading(this.st.road, t.s, (t.dir > 0 ? -1 : 1) * laneD(t.s), t.dir); t.car.group.position.set(q.x, 0, q.z); t.car.group.rotation.y = q.a; t.car.roll(t.v * dt); t.ro ||= { g: t.car.group, car: t.car, kind: 'car' }; if (g.control && !g.grace && ride !== t.ro && this.carHit(t.car, pl)) hit = t.tr ? 'trolley' : 'car';
    }
    if (this.enabled && g.control && Math.abs(pr.d) < 20) { this.hazT -= dt; if (this.hazT < 0) { this.hazT = this.hazGap || rr(11, 15); const side = pr.d >= 0 ? 1 : -1, dir = -g.travelDir(ps), at = ps - dir * 36; if (at > 6 && at < this.st.road.length - 6) { let k = this.hazI++ % 3; if (k === 1 && this.block && ps > this.block.a - 70 && ps < this.block.b + 70) k = 2; this.add(k === 0 ? this.dogMom(this.st.road, at, side * 11, dir) : k === 1 ? this.rogueCar(this.st.road, ps - dir * 58, dir, side) : this.strollers(this.st.road, at, dir, side)); } } }
    for (const e of [...this.list]) {
      const h = e.update(dt, pl, ps); const p = e.root.position, dist = Math.hypot(p.x - pl.x, p.z - pl.z);
      if (e.alertText && !e.warned && dist < (e.range || 17)) { e.warned = true; ui.alert(e.alertText); if (e.kind === 'dogs') sfx.bark(p); else sfx.alarm(); }
      if (h && g.control && !g.grace && ride !== e.ro) hit = e.kind; if (dist < 9) e.seen = true; if ((e.seen && dist > 48) || dist > 130 || (e.kind && (e.s < 3 || e.s > this.st.road.length - 3))) this.remove(e);
    }
    // Carry the rider along, unless the ride was whisked away
    if (ride) { const o = ride.g, mx = o.position.x - rx, mz = o.position.z - rz; if (!o.parent || !o.visible || Math.hypot(mx, mz) > 2.5) g.ride = null; else if (g.control) { const c = Math.cos(o.rotation.y), n = Math.sin(o.rotation.y); pl.x = o.position.x + seat[0] * c + seat[1] * n; pl.z = o.position.z - seat[0] * n + seat[1] * c; let da = (o.rotation.y - ra) % 6.283; if (da > 3.142) da -= 6.283; if (da < -3.142) da += 6.283; g.player.group.rotation.y += da; g.camYaw += da; if (g.head !== undefined) g.head += da; g.drift = [mx / dt, mz / dt]; } }
    this.rides = [...this.traffic.filter((t) => t.ro && t.car.group.visible).map((t) => t.ro), ...this.list.filter((e) => e.ro).map((e) => e.ro)];
    if (hit && g.control) g.flatten(hit);
  }
}

const duo = (ps, gap = 0.75, z = []) => { const g = new THREE.Group(); ps.forEach((p, i) => { p.group.position.set((i - (ps.length - 1) / 2) * gap, 0, z[i] || 0); g.add(p.group); }); return g; };
const CAMEOS = {
  terry() { const p = makePerson({ skin: '#eab48e', hair: 'swoop', hairColor: '#d9d5cc', topColor: '#bcd2ea', under: '#ffffff', cuff: '#ffffff', bottomColor: '#e9e1cf', belt: '#7a4526', shoeColor: '#7a4526', cane: true, h: 1.03 }); return { group: p.group, speed: 0.9, stops: true, update(dt, s) { p.update(dt, s); }, speak(g) { bubble(p.group, `Hello ${g.fem ? 'miss' : 'son'}, come on in and see my fine collection of leather goods.`, { who: 'Terry Pillow', t: 6 }); } }; },
  rob() { const blk = { topColor: '#17171a', bottomColor: '#17171a', shoeColor: '#111', glasses: '#0c0c0e' }; const r = makePerson({ ...blk, skin: '#dca47a', hair: 'swoop', hairColor: '#3a2820', smile: true, h: 1.02, w: 0.97 }); const G = [0, 1, 2].map((i) => makePerson({ ...blk, skin: ['#8a5a40', '#e8b48c', '#b9805a'][i], hair: ['bald', 'fade', 'fade'][i], h: 1.16, w: 1.35, angry: true, tie: '#111', under: '#fff' })); const all = [G[0], r, G[1], G[2]]; const g = duo(all.slice(0, 3), 0.95, [0.5, 0, 0.5]); G[2].group.position.set(0, 0, -1.2); g.add(G[2].group); return { group: g, speed: 1.5, update(dt, s, pl) { all.forEach((p) => p.update(dt, s)); const h = r.bone('head'); h.rotation.y = lerp(h.rotation.y, 0.7, 0.2); }, speak() { bubble(r.group, 'This is, <i>literally</i>, the best sidewalk I have ever walked on.', { who: 'Rob Lowe', t: 6 }); } }; },
  ellen() { const e = makePerson({ fem: true, skin: '#f1c9a5', hair: 'swoop', hairColor: '#ead9a0', topColor: '#27466b', under: '#ffffff', bottomColor: '#e9e1cf', shoeColor: '#f4f4f0', eye: '#4a86b8' }), p = makePerson({ fem: true, skin: '#f4cfae', hair: 'long', hairColor: '#ecd592', topColor: '#f4f1ea', bottom: 'dress', bottomColor: '#f4f1ea', shoeColor: '#c9a86c', h: 1.02 }); e.pose('handL'); p.pose('handR'); const g = duo([e, p], 0.72); return { group: g, speed: 1.05, stops: true, update(dt, s) { e.update(dt, s); p.update(dt, s); e.bone('head').rotation.y = -0.6; }, speak() { bubble(e.group, 'Hmm, this house would be a nice addition to my collection.', { think: true, voice: 'Ellen', t: 6.5 }); } }; },
};
