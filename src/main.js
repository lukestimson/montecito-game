import * as THREE from 'three';
import { TRAVELERS } from './config.js';
import { clamp, lerp, angDiff, smooth, mesh, xf, box, cone, loft, textPlane, MAT, OCT, paint } from './geo.js';
import { setPlayerVoice, warmVoices, hush } from './voices.js';
import { createSoundscape } from './soundscape.js';
import { createStreet, collide, addCircle, hitsBuilding, shades, carTop, DIG } from './street.js';
import { createRoadwork } from './roadwork.js';
import { createHomesick } from './homesick.js';
import { startPet, updatePet } from './copper.js';
import { makePerson, TRAVELER_LOOKS } from './people.js';
import { makeFineCap, makeFineBill } from './caps.js';
import { makeCar } from './cars.js';
import { NPCs, HIT_LINES } from './npcs.js';
import { ui, el, bubble, updateBubbles, clearBubbles, wait } from './ui.js';
import { input } from './input.js';
import { sfx, setHome, setMuted, isMuted } from './audio.js';
import { playIntro } from './intro.js';
import { dropOff, runTasks, dress } from './tasks.js';
import { savedTrip, createTrip } from './save.js';

const params = new URLSearchParams(location.search); // ?from=india&f=1&skip=1 for testing
// Come back to the trip you left, or land as someone new (never the same person twice in a row)
const old = savedTrip(), again = !!old.step && TRAVELERS.some((t) => t.country === old.country); let T, fem;
do { T = TRAVELERS.find((t) => t.country === (again ? old.country : (params.get('from') || '').toUpperCase())) || TRAVELERS[Math.floor(Math.random() * TRAVELERS.length)]; fem = again ? old.fem : params.has('f') ? params.get('f') === '1' : Math.random() < 0.5; } while (!again && T.country + +fem === old.was);
const name = T.names[fem ? 'f' : 'm'], look = TRAVELER_LOOKS[T.country][fem ? 'f' : 'm'];

const canvas = document.querySelector('#c');
const mobile = matchMedia('(pointer: coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.6 : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#f0b59a', 70, 420);
scene.add(new THREE.HemisphereLight('#ffeedd', '#b3968a', 2.15));
const sun = new THREE.DirectionalLight('#ffc588', 2.9); sun.castShadow = true; sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target);
const SUN = new THREE.Vector3(-0.6, 0.5, -0.42).normalize();
const camera = new THREE.PerspectiveCamera(58, 1, 0.15, 2400); scene.add(camera);

const g = {
  T, name, first: T.country === 'KOREA' ? name.split(' ')[0] : name.split(' ')[0], fem, look, scene, camera, renderer, ui, input, textPlane, control: false, outside: true, world: null, renderOverride: null, everyFrame: new Set(), timers: [], temp: [],
  camYaw: 0, camPitch: 0.2, fov: 58, fp: false, objective: null, hasHat: false,
  // Run fn every frame for `dur` seconds, then resolve. Return true from fn to end early.
  shot(dur, fn) { return new Promise((r) => { this.shotFn = { dur, fn, t: 0, r }; }); },
  async hold(promise, fn) { let done = false, v; promise.then((q) => { v = q; done = true; }); while (!done) await this.shot(0.25, (k, t, dt) => { fn(dt); return done; }); return v; },
  after(s, fn) { this.timers.push({ t: s, fn }); },
  setObjective(o, via = []) { this.objective = o; const n = o && this.back?.via; this.via = n != null && n < via.length ? via.slice(via.length - n) : [...via]; if (o) this.back = null; /* picked up mid-walk: skip the corners already turned */ this.best = 1e9; this.off = 0; },
  reach(r) { return new Promise((res) => { this.reachR = { r, res }; }); },
  enter(room, x, z, yaw) { this.world = room; this.outside = false; clearBubbles(); room.scene.add(this.player.group); this.player.pos.set(x, 0, z); this.player.group.rotation.y = this.camYaw = yaw; this.camPitch = 0.22; this.snap = true; },
  exit(x, z, yaw) { this.world = null; this.outside = true; clearBubbles(); scene.add(this.player.group); this.player.pos.set(x, 0, z); this.player.group.rotation.y = this.camYaw = yaw; this.camPitch = 0.2; this.snap = true; },
  ps() { return this.street.road.project(this.player.pos.x, this.player.pos.z).s; }, pd() { return this.street.road.project(this.player.pos.x, this.player.pos.z).d; },
  travelDir() { return this._dir || 1; },
  setView(fp) { this.fp = fp; this.snap = true; },
  giveHat(kind = 'cowboy') { this.hasHat = true; this.hat = kind; this.player.setCap(makeFineCap(kind)).scale.setScalar(1.12); this.bill.clear(); this.bill.add(makeFineBill(kind)); },
  camTarget() { const p = this.player.pos, cp = Math.cos(this.camPitch), h = 1.45, D = this.outside ? 4.6 : 3.5; const s = 0.55, fx = Math.sin(this.camYaw), fz = Math.cos(this.camYaw); const look = new THREE.Vector3(p.x - fz * s * 0.6, p.y + h, p.z + fx * s * 0.6); let d = D; const blk = this.outside ? hitsBuilding : this.world?.blocked; for (let q = 0.6; q <= D; q += 0.35) if (blk?.(look.x - fx * cp * q, look.z - fz * cp * q)) { d = Math.max(0.9, q - 0.45); break; } const pos = new THREE.Vector3(look.x - fx * cp * d - fz * s * 0.5, p.y + h + Math.sin(this.camPitch) * d + 0.25, look.z - fz * cp * d + fx * s * 0.5), tn = this.outside && this.street?.plaza.tunnel(p.x, p.z);
    if (tn) { const dir = fx > 0 ? 1 : -1, c = (v) => clamp(v, tn.z0, tn.z1), q = 3.1; look.lerp(new THREE.Vector3(p.x + dir * 0.6, p.y + 1.25, c(p.z)), tn.k); pos.lerp(new THREE.Vector3(Math.max(tn.x0, p.x - dir * q), tn.y, c(p.z - fz * q)), tn.k); } // down the Vault passage the camera stays between the walls, looking along it
    return { pos, look }; },
  follow(dt) { const T = this.camTarget(), roof = this.outside && this.street.ceil(this.player.pos.x, this.player.pos.z); if (roof) T.pos.y = Math.min(T.pos.y, roof - 0.62); if (this.outside) for (const s of shades) if (Math.hypot(T.pos.x - s.x, T.pos.z - s.z) < s.r + 0.35 && T.pos.y > s.y - 0.4 && T.pos.y < s.y + 1.1) T.pos.y = s.y - 0.4; const k = this.snap ? 1 : 1 - Math.exp(-dt * 9); this.lookAtV = this.snap || !this.lookAtV ? T.look.clone() : this.lookAtV.lerp(T.look, 1 - Math.exp(-dt * 14)); this.snap = false; camera.position.lerp(T.pos, k); camera.fov = lerp(camera.fov, this.fov, 0.15); camera.lookAt(this.lookAtV); },
  squashDog(pos) { if (this.sorry || this.flat) return; const p = this.player.pos, a = Math.atan2(pos.x - p.x, pos.z - p.z); this.control = false; ground(); const s = Math.sin(this.camYaw - a) > 0 ? -1 : 1; this.sorry = { t: 0, pos, yaw: a + s * 1.35 }; sfx.splat(); sfx.squeak(); this.lastAlert = 0; ui.alert(['PANCAKE POODLE', 'YOU FLATTENED A DOODLE', 'THAT DOG HAS AN AGENT'][(this.nDog = (this.nDog ?? -1) + 1) % 3]); },
  flatten(kind) {
    if (this.flat) return; ground(); const p = this.player; this.control = false; this.flat = { t: 0, up: false }; p.pose('star'); sfx.splat(); ui.flash(); const l = HIT_LINES[kind]; setTimeout(() => { this.lastAlert = 0; ui.alert(l[Math.floor(Math.random() * l.length)]); }, 1250); navigator.vibrate?.(120);
  },
};
input.onView = () => { if (g.control) g.setView(!g.fp); };

const muteBtn = document.querySelector('#mute'); const toggleMute = (m) => { setMuted(m); if (m) hush(); muteBtn.setAttribute('aria-pressed', String(m)); muteBtn.setAttribute('aria-label', m ? 'Unmute sound' : 'Mute sound'); };
const petBtn = document.querySelector('#pet'); petBtn.onclick = () => { petBtn.blur(); startPet(g); }; addEventListener('keydown', (e) => { if (e.code === 'KeyE' && !e.repeat) startPet(g); });
muteBtn.onclick = () => { toggleMute(!isMuted()); muteBtn.blur(); }; addEventListener('keydown', (e) => { if (e.code === 'KeyM') toggleMute(!isMuted()); }); toggleMute(isMuted());

const againBtn = document.querySelector('#again'); againBtn.onclick = async () => { againBtn.blur(); if (await ui.ask()) g.trip.startOver(); };

// Objective glow: soft column plus ground ring, and an orange low-poly arrow that floats by the player
const glow = new THREE.Group(); { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float t; void main(){ float a=pow(1.-u.y,1.8)*(.5+.12*sin(t*3.)); gl_FragColor=vec4(1.,.44,.1,a);} ' }); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 7, 10, 1, true), m); c.position.y = 3.5; const r = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 10), new THREE.MeshBasicMaterial({ color: '#ff7a2a', transparent: true, opacity: 0.85, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.1; glow.add(c, r); glow.userData = { m, r }; } glow.visible = false;
const arrow = new THREE.Group(); { const sh = new THREE.Shape([[0, 0.42], [0.3, 0.06], [0.12, 0.06], [0.12, -0.34], [-0.12, -0.34], [-0.12, 0.06], [-0.3, 0.06]].map((p) => new THREE.Vector2(...p))); const ge = paint(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }), '#ff7a1a', 0.1); const am = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, emissive: '#ff5a00', emissiveIntensity: 0.55, transparent: true, opacity: 0.9, depthTest: false }); const m = new THREE.Mesh(ge, am); m.renderOrder = 9; m.rotation.x = Math.PI / 2; arrow.add(m); arrow.userData.m = am; } arrow.visible = false;

function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; g.fov = w < h ? 68 : 58; camera.updateProjectionMatrix(); } addEventListener('resize', resize);

// Down in the road crew's hole, the dirt walls stop you until you jump out
function wallStop(q, x0, z0) { if (q.y > -0.6) return; const up = (x, z) => g.street.groundY(x, z) > q.y + 0.9; if (!up(q.x, q.z)) return; if (!up(q.x, z0)) q.z = z0; else if (!up(x0, q.z)) q.x = x0; else { q.x = x0; q.z = z0; } }
const clock = new THREE.Timer();
function playerMove(dt) {
  const p = g.player, W = g.world, inX = input.x, inY = input.y, mag = Math.min(1, Math.hypot(inX, inY));
  g.camYaw -= input.lookX * 0.0052; g.camPitch = clamp(g.camPitch + input.lookY * 0.004, -0.25, 0.95); input.lookX = input.lookY = 0; input.dragging = Math.max(0, input.dragging - dt);
  const max = g.outside ? 5.6 : 3.1; g.vel = lerp(g.vel || 0, mag * max, 1 - Math.exp(-dt * 9)); let moving = g.vel > 0.15;
  if (mag > 0.05) { const a = g.camYaw + Math.atan2(-inX, inY); g.head = a; p.group.rotation.y += angDiff(p.group.rotation.y, a) * (1 - Math.exp(-dt * 12)); if (!input.dragging && inY > -0.35) g.camYaw += angDiff(g.camYaw, a) * (1 - Math.exp(-dt * 1.25)) * Math.min(1, Math.abs(inX) * 1.2 + 0.1); }
  if (moving) { const a = g.head ?? p.group.rotation.y, n = Math.max(1, Math.ceil(g.vel * dt / 0.2)); for (let i = 0; i < n; i++) { const x0 = p.pos.x, z0 = p.pos.z; p.pos.x += Math.sin(a) * g.vel * dt / n; p.pos.z += Math.cos(a) * g.vel * dt / n; (W ? W.collide : collide)(p.pos, 0.32); if (!W) wallStop(p.pos, x0, z0); } }
  if (g.outside) { const q = g.street.road.project(p.pos.x, p.pos.z); if (g._s !== undefined && Math.abs(q.s - g._s) > 1.2) { g._dir = Math.sign(q.s - g._s); g._s = q.s; } g._s ??= q.s; p.pos.x = clamp(p.pos.x, -1060, 84); p.pos.z = clamp(p.pos.z, -150, 190); }
  // Moving cars and strollers: land on one and it carries you. Jump off and you keep its speed until you land.
  if (g.air && g.drift) { p.pos.x += g.drift[0] * dt; p.pos.z += g.drift[1] * dt; collide(p.pos, 0.32); }
  const deck = g.outside && !W ? g.npcs.under(p.pos, g.ride) : null;
  // Jump: high enough to clear a G wagon, and you can land on parked cars
  const gy = g.outside ? Math.max(g.street.groundY(p.pos.x, p.pos.z), carTop(p.pos.x, p.pos.z, p.pos.y) || -9, deck ? deck.y : -9) : 0;
  if (input.jump && !g.air) { g.air = true; g.vy = g.outside ? 11.2 : 6; sfx.jump(); p.pose('jump'); } input.jump = false;
  if (!g.air && p.pos.y > gy + 0.35) { g.air = true; g.vy = 0; }
  if (g.air) { g.vy -= 22 * dt; p.pos.y += g.vy * dt; if (g.vy <= 0 && p.pos.y <= gy) { p.pos.y = gy; land(); g.sq = 1; sfx.land(); if (deck && gy === deck.y) { if (g.rode !== deck.o) { g.rode = deck.o; const l = RIDE_LINES[deck.o.kind]; ui.alert(l[(g.nRide = (g.nRide ?? -1) + 1) % l.length]); } } else { if (g.drift) g.grace = Math.max(g.grace || 0, 0.9); g.drift = null; } } } else p.pos.y = lerp(p.pos.y, gy, 1 - Math.exp(-dt * 16));
  g.ride = !g.air && deck && deck.y >= gy - 0.001 ? deck.o : null; if (!g.air && !g.ride) g.drift = null;
  g.sq = Math.max(0, (g.sq || 0) - dt * 5); const q = Math.sin(g.sq * Math.PI) * 0.16, st = g.air ? clamp(g.vy * 0.012, -0.05, 0.12) : 0; p.flat.scale.set(1 + q * 0.7 - st * 0.5, 1 - q + st, 1 + q * 0.7 - st * 0.5);
  p.update(dt, g.air ? 0 : g.vel);
}
function land() { g.air = false; g.vy = 0; if (g.player.poseName === 'jump') g.player.pose(null); }
const RIDE_LINES = { car: ['VALET SURFING', 'UBER POOL, ROOF SEAT', 'CARPOOL LANE UNLOCKED'], stroller: ['FREE RIDE. FIVE KIDS. NO BRAKES.', 'STROLLER SURFING'] };
function ground() { const p = g.player; land(); g.ride = g.drift = null; p.flat.scale.set(1, 1, 1); if (!g.world) p.pos.y = g.street.groundY(p.pos.x, p.pos.z); }

// Stepped on a dog: drop to one knee and apologize until it pops back into shape
const SORRY = ['Oh no. Sorry! I’m so sorry, buddy.', 'Sorry, sorry, sorry. Who’s a good pancake?', 'I am SO sorry. You’re still very handsome.', 'Sorry, little guy! Didn’t see you down there.'];
function updateSorry(dt) {
  const f = g.sorry, p = g.player, d = f.pos; f.t += dt; const dx = d.x - p.pos.x, dz = d.z - p.pos.z, l = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, dz); p.group.rotation.y += angDiff(p.group.rotation.y, yaw) * 0.25;
  if (l < 0.85) { p.pos.x -= dx / l * dt * 1.5; p.pos.z -= dz / l * dt * 1.5; } if (f.t > 0.35 && !f.k) { f.k = true; p.pose('kneel'); bubble(p.group, SORRY[(g.nSorry = (g.nSorry ?? -1) + 1) % SORRY.length], { who: g.first, y: 1.55, t: 2.6 }); } p.update(dt, 0);
  const a = f.yaw, cx = (p.pos.x + d.x) / 2, cz = (p.pos.z + d.z) / 2, k = f.t < 2.6 ? 1 - Math.exp(-dt * 6) : 1 - Math.exp(-dt * 8), T = g.camTarget(); const pos = f.t < 2.6 ? new THREE.Vector3(cx + Math.sin(a) * 2.9, 1.35, cz + Math.cos(a) * 2.9) : T.pos, look2 = f.t < 2.6 ? new THREE.Vector3(cx, 0.7, cz) : T.look; camera.position.lerp(pos, k); g.lookAtV = (g.lookAtV || look2.clone()).lerp(look2, k); camera.lookAt(g.lookAtV);
  if (f.t > 2.6 && f.k === true) { f.k = 2; p.pose(null); } if (f.t > 3) { g.sorry = null; g.control = true; g.grace = 2.5; g.vel = 0; }
}
function firstPerson(dt) { const p = g.player; const e = g.eye || (g.eye = new THREE.Vector3()); e.set(p.pos.x + Math.sin(g.camYaw) * 0.1, p.pos.y + 1.6 * (look.h || 1) + Math.sin(p.ph * 2) * 0.03 * p.amp, p.pos.z + Math.cos(g.camYaw) * 0.1); camera.position.copy(e); camera.fov = lerp(camera.fov, g.fov + 8, 0.2); const P = -g.camPitch + 0.2; camera.lookAt(e.x + Math.sin(g.camYaw), e.y + P, e.z + Math.cos(g.camYaw)); }

// Run over: completely flat, then peeled up like paper, then popped back into 3D
function updateFlat(dt) {
  const f = g.flat, p = g.player, q = p.flat; f.t += dt; const t = f.t; p.update(dt, 0); const TH = 0.012;
  if (t < 1.9) { const k = clamp(t / 0.07, 0, 1), w = 1 + Math.exp(-t * 7) * Math.sin(t * 34) * 0.16; q.rotation.x = -Math.PI / 2; q.position.set(0, 0.1, 0.85); q.scale.set(1.16 * w, 1.1 / w, lerp(1, TH, k)); }
  else if (t < 2.7) { if (!f.up) { f.up = true; sfx.peel(); } const k = smooth((t - 1.9) / 0.8); q.rotation.x = -Math.PI / 2 * (1 - k); q.position.set(0, lerp(0.1, 0, k), lerp(0.85, 0, k)); q.rotation.y = Math.sin(t * 16) * 0.35 * k; }
  else if (t < 3.15) { if (f.up !== 2) { f.up = 2; sfx.pop(); p.pose(null); } const k = (t - 2.7) / 0.45, s = 1 + Math.exp(-k * 5) * Math.cos(k * 14) * -1; q.rotation.set(0, q.rotation.y * 0.8, 0); q.position.set(0, 0, 0); q.scale.set(lerp(1.16, 1, k), lerp(1.1, 1, k), Math.max(TH, s)); }
  else { q.scale.set(1, 1, 1); q.rotation.set(0, 0, 0); q.position.set(0, 0, 0); g.flat = null; g.control = true; g.grace = 2.2; g.vel = 0; g.npcs.clearHazards(); }
  const T = g.camTarget(), hi = t < 1.9 ? smooth(t / 0.4) : 1 - smooth((t - 1.9) / 0.9); const top = new THREE.Vector3(p.pos.x - Math.sin(g.camYaw) * 1.7, 4.3, p.pos.z - Math.cos(g.camYaw) * 1.7); camera.position.lerp(T.pos.lerp(top, hi), 1 - Math.exp(-dt * 8)); g.lookAtV = (g.lookAtV || T.look.clone()).lerp(T.look.lerp(new THREE.Vector3(p.pos.x, 0.1, p.pos.z), hi), 1 - Math.exp(-dt * 10)); camera.lookAt(g.lookAtV);
}

function updateObjective(dt, now) {
  const o = g.objective, show = !!o && (g.control || g.flat || g.sorry); const host = g.world?.scene || scene; if (glow.parent !== host) host.add(glow); if (arrow.parent !== host) host.add(arrow); glow.visible = !!o; arrow.visible = false; let pulse = 0;
  if (o) {
    glow.position.set(o.x, o.y || 0, o.z); glow.userData.m.uniforms.t.value = now; glow.userData.r.scale.setScalar(1 + Math.sin(now * 3) * 0.08);
    // Follow waypoints around buildings; skip any the player has already passed
    const p = g.player.pos; const D = (a) => Math.hypot(a.x - p.x, a.z - p.z); while (g.via?.length) { const w = g.via[0], nx = g.via[1] || o; if (D(w) < (w.r || 5) || D(nx) < Math.hypot(nx.x - w.x, nx.z - w.z) * 0.8) { g.via.shift(); g.best = 1e9; } else break; }
    const tg = g.via?.[0] || o, dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz);
    if (g.control) { g.best = Math.min(g.best, d); const away = d - g.best; g.off = clamp((away - (g.outside ? 7 : 3)) / 9, 0, 1); if (d < g.best + 1) g.off = 0; if (away > 5 && g.lastD !== undefined && d < g.lastD - 0.001) g.best += dt * 5; g.lastD = d; }
    if (show && d > (g.outside ? 7 : 3.5) && !g.fp) { arrow.visible = true; const a = Math.atan2(dx, dz); arrow.position.set(p.x + Math.sin(a) * 1.25, p.y + 0.5 + Math.sin(now * 4) * 0.05, p.z + Math.cos(a) * 1.25); arrow.rotation.y = a; arrow.userData.m.opacity = lerp(0.55, 1, g.off); arrow.scale.setScalar(0.9 + g.off * 0.5); }
    if (show && g.fp && d > 6) { arrow.visible = true; const a = Math.atan2(dx, dz); arrow.position.set(p.x + Math.sin(g.camYaw) * 2.4, 0.75, p.z + Math.cos(g.camYaw) * 2.4); arrow.rotation.y = a; arrow.userData.m.opacity = 0.8; arrow.scale.setScalar(0.8); }
    if (g.off > 0 && g.control) { pulse = g.off * (0.55 + 0.45 * Math.sin(now * 5)); if (Math.sin(now * 5) > 0.98 && now - (g.al || 0) > 1) { g.al = now; sfx.alarm(); } }
    if (g.control && !g.air && g.reachR && D(o) < g.reachR.r) { const r = g.reachR; g.reachR = null; r.res(); }
  }
  el.off.style.opacity = pulse;
}

function frame() {
  requestAnimationFrame(frame); clock.update(); tickGame(Math.min(clock.getDelta(), 0.05));
}
function tickGame(dt) {
  const now = (g.now = (g.now || 0) + dt);
  const sf = g.shotFn; if (sf) { sf.t += dt; const k = Math.min(1, sf.t / sf.dur), stop = sf.fn(k, sf.t, dt); if ((stop || k >= 1) && g.shotFn === sf) { g.shotFn = null; sf.r(); } }
  if (g.ready) {
    for (const t of [...g.timers]) { t.t -= dt; if (t.t < 0) { g.timers.splice(g.timers.indexOf(t), 1); t.fn(); } } for (const f of [...g.everyFrame]) f(dt);
    g.grace = Math.max(0, (g.grace || 0) - dt);
    if (!g.control && (g.air || g.ride)) ground(); if (g.flat) updateFlat(dt); else if (g.sorry) updateSorry(dt); else if (g.petting) updatePet(g, dt); else if (g.control) { playerMove(dt); const tn = !g.fp && g.outside && g.street.plaza.tunnel(g.player.pos.x, g.player.pos.z); if (tn) g.camYaw += angDiff(g.camYaw, Math.sin(g.camYaw) > 0 ? Math.PI / 2 : -Math.PI / 2) * (1 - Math.exp(-dt * 5 * tn.k)); if (tn && g.vel > 0.5) g.player.pos.z += clamp((tn.lane - g.player.pos.z) * 3, -1, 1) * dt * 1.5 * tn.k; g.fp ? firstPerson(dt) : g.follow(dt); } else { if (!sf || g.player.poseName) g.player.update(dt, 0); g.vel = 0; }
    if (g.outside && !g.world) g.npcs.update(dt, g); if (g.world) g.world.update(dt);
    g.player.mesh.visible = !(g.fp && g.control); if (g.player.cap) g.player.cap.visible = g.player.mesh.visible; g.bill.visible = (g.hasHat && g.fp && g.control) || (g.bill.visible && !!g.world && g.hasHat && !g.control && !g.player.group.visible); updateObjective(dt, now); document.body.classList.toggle('play', g.control || !!g.flat || !!g.sorry || !!g.petting); petBtn.classList.toggle('on', g.outside && !!g.npcs.copper?.ready && g.control);
    const p = g.shotFn && !g.world ? camera.position : g.player.pos; sun.target.position.set(p.x, 0, p.z); sun.position.copy(sun.target.position).addScaledVector(SUN, 60); g.street.sky.position.set(camera.position.x, 0, camera.position.z);
  }
  const host = g.world?.scene || scene; if (camera.parent !== host) host.add(camera); camera.updateProjectionMatrix();
  g.sound?.update(dt); if (g.renderOverride) renderer.render(g.renderOverride.scene, g.renderOverride.cam); else if (g.ready) { renderer.render(host, camera); updateBubbles(camera, dt); }
}

function parkedCars() {
  // The Lucky's valet line-up, nose in, gaps to weave through
  const line = [['gwagon', '#17181b', -18.2], ['jaguar', '#1d4a33', -14.6], ['gwagon', '#e9e6df', -11.1], ['ferrari', '#d3241d', -5.4], ['rolls', '#1c2a4a', -1.8], ['porsche', '#e8c14a', 1.8], ['jaguar', '#8e2430', 19], ['maserati', '#27466b', 22.8]];
  const put = (t, c, x, z, r, o) => { const m = makeCar(t, c, { parked: true, ...o }); m.group.position.set(x, 0, z); m.group.rotation.y = r; scene.add(m.group); const n = 3, top = new THREE.Box3().setFromObject(m.group).max.y; for (let i = 0; i < n; i++) { const k = (i / (n - 1) - 0.5) * (m.half * 2 - 1.6); addCircle(x + Math.sin(r) * k, z + Math.cos(r) * k, m.hw * 0.92).top = top * (i === 2 ? 0.66 : 0.96); } };
  for (const [t, c, x] of line) { const q = g.street.road.at(g.street.near(x), 6.5); put(t, c, x, q.z, 0.12, { s: t === 'gwagon' ? 1.08 : 1 }); }
  const R = g.street.road; const cols = ['#e9e6df', '#1d1f22', '#8e9aa5', '#27466b', '#6b2a30', '#cfd3d0', '#3f5a4a']; let i = 0;
  for (let s = R.project(-36, 6).s; s < R.length - 90; s += 10.8) for (const d of [6.5, -6.5]) { i++; if ((i * 7) % 5 > 2 || (s > DIG.s - 24 && s < DIG.s + 30)) continue; const q = R.at(s + (d > 0 ? 0 : 4), d), c = g.street.circle.project(q.x, q.z); if (Math.abs(c.d) < 9 || (d > 0 && Math.abs(s - R.project(g.street.places.honorDoor.x, g.street.places.honorDoor.z).s) < 10)) continue; const a = Math.atan2(q.tx, q.tz) + (d > 0 ? 1 : -1) * 1.05; put(['uber', 'gwagon', 'porsche', 'maserati', 'uber', 'rolls', 'ferrari'][(i * 3) % 7], cols[(i * 5) % 7], q.x, q.z, a); }
  // Valets
  for (const [x, z, r] of [[-5.4, 9.6, 2.6], [-10.6, 10.2, -2.4]]) { const v = makePerson({ skin: r > 0 ? '#b9805a' : '#e8b48c', hair: 'fade', hairColor: '#241a17', topColor: '#fdfaf2', vest: '#b8322c', bottomColor: '#17171a', shoeColor: '#111', tie: '#111', smile: true }); v.pos.set(x, 0, z); v.group.rotation.y = r; v.pose(r > 0 ? 'wave' : 'hold', 1); scene.add(v.group); g.everyFrame.add((dt) => { if (g.outside && g.player.pos.x > -60) v.update(dt, 0); }); addCircle(x, z, 0.32); }
}

async function boot() {
  resize(); await Promise.race([Promise.all(['Yellowtail', 'Permanent Marker', 'Barlow Condensed', 'Elsie Swash Caps', 'Coast Village Sign'].map((f) => document.fonts.load(`700 40px "${f}"`, 'Lucky’s'))), wait(1800)]).catch(() => {});
  g.street = createStreet(scene); parkedCars(); g.player = makePerson(look); scene.add(g.player.group);
  g.player.recolorPants = (c) => { const p = makePerson({ ...look, bottom: 'pants', kurta: false, bottomColor: c }); g.player.mesh.geometry = p.mesh.geometry; };
  g.bill = new THREE.Group(); g.bill.position.set(0, 0.148, -0.02); g.bill.rotation.set(0.1, Math.PI, 0); g.bill.scale.setScalar(1.12); g.bill.visible = false; camera.add(g.bill);
  g.npcs = new NPCs(scene, g.street); g.roadwork = createRoadwork(g); g.everyFrame.add((dt) => g.roadwork.update(dt)); g.homesick = createHomesick(g); g.everyFrame.add((dt) => g.homesick.update(dt)); g.everyFrame.add((dt) => { g.street.plaza.update(dt, g); g.street.stores.update(dt, g); }); g.trip = createTrip(g, again ? old : {}); g.everyFrame.add((dt) => g.trip.update(dt)); setPlayerVoice([g.first, g.name], g.fem, T.country); warmVoices(); g.player.pos.set(4, 0, 5);
  // Upload the whole street behind the black screen so the cut from montage to Uber doesn't hitch
  camera.position.set(12, 2, 6); camera.lookAt(-60, 1, 0); renderer.compile(scene, camera); scene.traverse((o) => { if (o.isMesh) { o.userData.fc = o.frustumCulled; o.frustumCulled = false; } }); renderer.render(scene, camera); scene.traverse((o) => { if (o.isMesh) o.frustumCulled = o.userData.fc; });
  g.sound = createSoundscape(g); setHome(T.country); requestAnimationFrame(frame);
  if (again && old.step !== 'intro' && old.p) return comeBack();
  g.trip.start(); if (!params.has('skip')) await playIntro(g);
  g.ready = true; if (params.get('skip') !== '2') await dropOff(g); else { g.player.pos.set(4.2, 0, 5.2); g.camYaw = -0.9; g.snap = true; ui.fade(false); g.player.group.visible = true; }
  if (params.has('at')) { const [x, z] = params.get('at').split(',').map(Number); g.player.pos.set(x, 0, z); g.control = true; g.camYaw = +(params.get('yaw') || -1.57); g.snap = true; ui.fade(false); if (params.has('haz')) g.npcs.enabled = true; return; }
  runTasks(g, +(params.get('task') || 0));
}
// You left mid-trip: same person, same spot, same bag. The street waits behind the welcome until you tap, which also lets sound start
async function comeBack() {
  const p = g.player, [x, z, yaw] = old.p; p.pos.set(x, 0, z); collide(p.pos, 0.32); p.pos.y = g.street.groundY(p.pos.x, p.pos.z); p.group.rotation.y = g.camYaw = yaw; dress(g, old); g.homesick.recall(old.said); g.trip.start();
  g.ready = g.snap = true; camera.fov = g.fov; g.follow(0.016); ui.fade(0.6, 500); await ui.begin(name, 'Welcome back to Montecito', 'Keep going', () => g.trip.startOver()); g.snap = true; ui.fade(old.step === 'drink', 350); runTasks(g, 0, old);
}
window.__g = g; window.__tick = tickGame; boot();
