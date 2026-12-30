import * as THREE from 'three';
import { MONEY, TRAVELERS, idOf } from './config.js';
import { createScooter } from './scooter.js';
import { createCharlie } from './charlie.js';
import { clamp, lerp, angDiff, smooth, mesh, xf, box, cone, loft, textPlane, MAT, MAT_SHINY, MAT_GLOW, OCT, paint } from './geo.js';
import { setPlayerVoice, warmVoices, hush } from './voices.js';
import { createSoundscape } from './soundscape.js';
import { createGulls } from './gulls.js';
import { driveway } from './pointmarket.js';
import { mouth } from './carpark.js';
import { createStreet, collide, addCircle, hitsBuilding, shades, carTop, landedIn, stall, stallAt, DIG } from './street.js';
import { slide, footing, lid, top, fits, inside, BODY } from './climb.js';
import { createCoast, inTown, away, out, roof } from './coast.js';
import { createCruise } from './cruise.js';
import { createBeach } from './beach.js';
import { createTrain } from './train.js';
import { createFar } from './far.js';
import { createWheels } from './wheels.js';
import { createDealer } from './dealer.js';
import { dip, settle, lift } from './curb.js';
import { createRoadwork } from './roadwork.js';
import { createHomesick } from './homesick.js';
import { updatePet } from './copper.js';
import { makePerson, TRAVELER_LOOKS } from './people.js';
import { makeFineCap, makeFineBill } from './caps.js';
import { makeCar } from './cars.js';
import { parked } from './drive.js';
import { NPCs, HIT_LINES } from './npcs.js';
import { createMap } from './map.js';
import { ui, el, bubble, updateBubbles, clearBubbles, wait } from './ui.js';
import { input, lookMode } from './input.js';
import { fit } from './fit.js';
import { createPace } from './pace.js';
import { createDissolve } from './dissolve.js';
import { sfx, setHome, setMuted, isMuted } from './audio.js';
import { playIntro } from './intro.js';
import { runTasks, dress } from './tasks.js';
import { dropOff, makeCab } from './arrival.js';
import { savedTrip, createTrip } from './save.js';
import './icons.js';
import { keep } from './closet.js';
import { createInventory } from './inventory.js';
import { createMenu } from './menu.js';
import { countPlays } from './count.js';
import { makeDoorway, spill } from './doorway.js';
import { makeMarket } from './market.js';
import { wearBelt } from './homer.js';
import { createBino } from './bino.js';
import { createTour } from './tour.js';
import { createPlane } from './plane.js';
import { createMoney } from './money.js';
import { createSmush } from './smush.js';
import { createOthers } from './others.js';
import { createCheat } from './cheat.js';
import { createSigns } from './homes.js';

const params = new URLSearchParams(location.search); // ?from=india&f=1&skip=1 for testing
// Come back to the trip you left, or land as whoever you chose, or as someone new (never the same person twice in a row)
const old = savedTrip(), again = !!old.step && TRAVELERS.some((t) => idOf(t) === old.country); let T, fem; const own = again ? old : TRAVELERS.some((t) => idOf(t) === old.pick?.country) ? old.pick : null;
const LAND = TRAVELERS.flatMap((t) => Object.keys(t.names).map(() => t)); // everyone is as likely as everyone else
do { T = TRAVELERS.find((t) => idOf(t) === (own ? own.country : (params.get('from') || '').toUpperCase())) || LAND[Math.floor(Math.random() * LAND.length)]; fem = !!T.names.f && (own ? own.fem : params.has('f') ? params.get('f') === '1' : Math.random() < 0.5); } while (!own && idOf(T) + +fem === old.was);
const name = T.names[fem ? 'f' : 'm'], look = TRAVELER_LOOKS[idOf(T)][fem ? 'f' : 'm'];

const canvas = document.querySelector('#c');
const mobile = matchMedia('(pointer: coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? (fit.tv ? 1.9 : 1.6) : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#f0b59a', 70, 420);
scene.add(new THREE.HemisphereLight('#ffeedd', '#b3968a', 2.15));
const sun = new THREE.DirectionalLight('#ffc588', 2.9); sun.castShadow = true; sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target);
const SUN = new THREE.Vector3(-0.6, 0.5, -0.42).normalize();
const camera = new THREE.PerspectiveCamera(58, 1, 0.15, 5200); scene.add(camera); const dissolve = createDissolve(renderer), ease = (dt, rate) => 1 - Math.exp(-dt * rate); // how far to close a gap this frame, the same at any frame rate

const g = {
  T, name, first: T.country === 'KOREA' ? name.split(' ')[0] : name.split(' ')[0], fem, look, scene, camera, renderer, ui, input, textPlane, control: false, outside: true, world: null, renderOverride: null, everyFrame: new Set(), timers: [], temp: [],
  camYaw: 0, camPitch: 0.2, fov: 58, fp: false, objective: null, hasHat: false,
  // Run fn every frame for `dur` seconds, then resolve. Return true from fn to end early.
  shot(dur, fn) { return new Promise((r) => { this.shotFn = { dur, fn, t: 0, r }; }); },
  async hold(promise, fn) { let done = false, v; promise.then((q) => { v = q; done = true; }); while (!done) await this.shot(0.25, (k, t, dt) => { fn(dt); return done; }); return v; },
  after(s, fn) { this.timers.push({ t: s, fn }); },
  setObjective(o, via = []) { this.objective = o; const n = o && this.back?.via; this.via = n != null && n < via.length ? via.slice(via.length - n) : [...via]; if (o) this.back = null; /* picked up mid-walk: skip the corners already turned */ },
  reach(r) { return new Promise((res) => { this.reachR = { r, res }; }); },
  enter(room, x, z, yaw) { this.high = false; this.within = null; this.world = room; this.outside = false; clearBubbles(); room.scene.add(this.player.group); this.player.pos.set(x, 0, z); this.player.group.rotation.y = this.camYaw = yaw; this.camPitch = 0.22; this.settle(); },
  exit(x, z, yaw) { this.high = false; this.within = null; this.world = null; this.outside = true; clearBubbles(); scene.add(this.player.group); this.player.pos.set(x, 0, z); this.player.group.rotation.y = this.camYaw = yaw; this.camPitch = 0.2; this.settle(); },
  ps() { return this.street.road.project(this.player.pos.x, this.player.pos.z).s; }, pd() { return this.street.road.project(this.player.pos.x, this.player.pos.z).d; },
  travelDir() { return this._dir || 1; },
  // The camera goes with you through a door at once, even while a fade or a checklist has the controls
  settle() { this.snap = true; if (this.fp) firstPerson(0.016); else this.follow(0.016); this.snap = true; },
  lookAround() { this.camYaw -= input.lookX * 0.0052; this.camPitch = clamp(this.camPitch + input.lookY * 0.0044, this.fp ? -0.85 : -0.28, this.fp ? 1.25 : 1); input.lookX = input.lookY = 0; },
  // The camera for one frame, whichever way you're looking at things
  film(dt) { if (this.fp) firstPerson(dt); else this.follow(dt); },
  setView(fp) { this.fp = fp; this.snap = true; },
  stow(kind, id) { keep(this, kind, id); },
  giveHat(kind = 'cowboy') { this.stow('hats', kind); this.hasHat = true; this.hat = kind; this.player.setCap(makeFineCap(kind)).scale.setScalar(1.12); this.bill.clear(); this.bill.add(makeFineBill(kind)); this.player.wear({ capped: true }); /* big hair lies flat under it */ },
  // Where the camera sits for a spot, a heading and a tilt. boom: how far back, or as far as there's room for
  camTarget(p = this.player.pos, yaw = this.camYaw, pitch = this.camPitch, boom) { const cp = Math.cos(pitch), h = 1.45 - (this.low || 0), D = this.outside ? 4.6 : 3.5; const s = 0.55, fx = Math.sin(yaw), fz = Math.cos(yaw); const look = new THREE.Vector3(p.x - fz * s * 0.6, p.y + h, p.z + fx * s * 0.6); let d = D; const low = this.outside && p.y < -0.25 && this.street?.local.sunk, blk = this.outside ? (this.high || this.within ? inside : (x, z, y) => hitsBuilding(x, z) || (low && low(x, z, y))) : this.world?.blocked, hit = (q) => blk?.(look.x - fx * cp * q, look.z - fz * cp * q, p.y + h + Math.sin(pitch) * q + 0.25); for (let q = 0.6; q <= D; q += 0.35) if (hit(q)) { let a = q - 0.35, b = q; for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (hit(m)) b = m; else a = m; } d = Math.max(0.9, a - 0.3); break; } const room = d; d = boom ?? d; const pos = new THREE.Vector3(look.x - fx * cp * d - fz * s * 0.5, p.y + h + Math.sin(pitch) * d + 0.25, look.z - fz * cp * d + fx * s * 0.5), tn = this.outside && !this.high && this.street?.plaza.tunnel(p.x, p.z);
    if (tn) { const dir = fx > 0 ? 1 : -1, c = (v) => clamp(v, tn.z0, tn.z1), q = 3.1; look.lerp(new THREE.Vector3(p.x + dir * 0.6, p.y + 1.25, c(p.z)), tn.k); pos.lerp(new THREE.Vector3(Math.max(tn.x0, p.x - dir * q), tn.y, c(p.z - fz * q)), tn.k); } // down the Vault passage the camera stays between the walls, looking along it
    return { pos, look, room }; },
  // The spot, heading, tilt and distance are each eased on their own and the camera is worked out from those, so it stays steady while you walk and turn.
  // Coming out of a scene it starts from wherever the scene left it and drifts into place.
  follow(dt) {
    const p = this.player.pos, v = this.view ||= { p: new THREE.Vector3(), off: new THREE.Vector3(), aim: new THREE.Vector3(), at: -9 }, cut = this.snap || !this.lookAtV, fresh = cut || v.at < ticks - 1, e = (r) => (fresh ? 1 : ease(dt, r));
    v.p.lerp(p, e(11)); if (fresh) { v.yaw = this.camYaw; v.pitch = this.camPitch; } v.yaw += angDiff(v.yaw, this.camYaw) * e(24); v.pitch = lerp(v.pitch, this.camPitch, e(24));
    const room = this.camTarget(p, v.yaw, v.pitch).room; v.d = lerp(v.d ?? room, room, e(room < v.d ? 13 : 4)); const T = this.camTarget(v.p, v.yaw, v.pitch, v.d);
    const y0 = T.pos.y, roof = this.outside && !this.high && this.street.ceil(p.x, p.z); let y = y0; if (roof) y = Math.min(y, roof - 0.62); if (this.outside && !this.high) for (const s of shades) if (Math.hypot(T.pos.x - s.x, T.pos.z - s.z) < s.r + 0.35 && y > s.y - 0.4 && y < s.y + 1.1) y = s.y - 0.4; const earth = this.outside && !this.world && this.away > 0 ? this.street.groundY(T.pos.x, T.pos.z, p.y + 0.6) : -99; y = Math.max(y, earth + 0.45); v.dip = lerp(v.dip || 0, y - y0, e(9)); T.pos.y = Math.max(T.pos.y + v.dip, earth + 0.2); if (this.outside && p.y < -0.25 && inTown(p.x, p.z)) this.street.local.keep(T.pos);
    if (cut) { v.off.set(0, 0, 0); v.aim.set(0, 0, 0); } else if (fresh) { v.off.copy(camera.position).sub(T.pos); v.aim.copy(this.lookAtV).sub(T.look); } const g0 = 1 - ease(dt, 5.5); if (!fresh) { v.off.multiplyScalar(g0); v.aim.multiplyScalar(g0); } this.snap = false; v.at = ticks;
    camera.position.copy(T.pos).add(v.off); this.lookAtV = T.look.add(v.aim); camera.fov = lerp(camera.fov, this.fov + (this.kick || 0), cut ? 1 : ease(dt, 8)); camera.lookAt(this.lookAtV);
  },
  // A soft cut: whatever is on screen now melts into the next shot
  cut(seconds = 0.35) { draw(); dissolve.hold(seconds); },
  squashDog(pos) { if (this.sorry || this.flat) return; const p = this.player.pos, a = Math.atan2(pos.x - p.x, pos.z - p.z); this.control = false; ground(); const s = Math.sin(this.camYaw - a) > 0 ? -1 : 1; this.sorry = { t: 0, pos, yaw: a + s * 1.35 }; sfx.splat(); sfx.squeak(); ui.alert(['PANCAKE POODLE', 'YOU FLATTENED A DOODLE', 'THAT DOG HAS AN AGENT'][(this.nDog = (this.nDog ?? -1) + 1) % 3]); this.after(0.7, () => this.money.fee(MONEY.vet, 'Vet bill')); },
  // by: another player did it (others.js), and that costs you what falls out of your pocket instead of a heart and a bill
  flatten(kind, by) {
    if (this.flat) return; ground(); const p = this.player; this.control = false; this.flat = { t: 0, up: false }; p.pose('star'); sfx.splat(); ui.flash(); if (!by) this.money.hurt(); const l = by || HIT_LINES[kind]; setTimeout(() => { ui.alert(l[Math.floor(Math.random() * l.length)]); }, 1250); navigator.vibrate?.(120);
  },
};
input.onView = () => { if (g.control || g.driving || g.seat) g.setView(!g.fp); }; let ticks = 0;

const muteBtn = document.querySelector('#mute'); const toggleMute = (m) => { setMuted(m); if (m) hush(); muteBtn.setAttribute('aria-pressed', String(m)); muteBtn.setAttribute('aria-label', m ? 'Unmute sound' : 'Mute sound'); };
// Speech bubbles stay off the player, and off the dogs most of all
ui.keep = () => { const p = g.player.group.getWorldPosition(new THREE.Vector3()), L = g.fp && (g.control || g.seat) ? [] : [{ x: p.x, y: p.y + (g.petting ? 0.95 : 1.2), z: p.z, r: 0.42, w: g.control ? 1.2 : 2.5 }]; if (g.outside && !g.world) L.push(...g.npcs.keep(g)); return g.keep ? L.concat(g.keep) : L; };
// Up to two things to do with whoever is standing there: E for the first, Q for the second
let pets = []; const petBtns = [...document.querySelectorAll('#pets button')], doPet = (i) => { if ((g.control || g.taps || g.wheels?.on) && !document.body.classList.contains('paused')) pets[i]?.run(g); }; petBtns.forEach((b, i) => { b.onclick = () => { b.blur(); doPet(i); }; }); addEventListener('keydown', (e) => { const i = ['KeyE', 'KeyQ'].indexOf(e.code); if (i >= 0 && !e.repeat) doPet(i); });
const outdoors = () => { const l = [...(g.wheels?.offers() || []), ...(g.dealer?.offers() || []), ...(g.pumps?.offers() || []), ...g.npcs.charlie.offers(), ...g.scooter.offers(), ...g.npcs.pets(), ...(g.offers?.() || []), ...(g.bino?.offers() || [])]; l.splice(1, 0, ...(g.tour?.offers() || [])); return l.slice(0, 2); }; // the bus won't wait, so it's never pushed off the list
const showPets = () => { document.body.classList.toggle('scene', !!g.petting); pets = g.taps ? g.taps : g.outside && !g.world && g.wheels?.on && g.driving ? g.wheels.offers() : g.outside && !g.world && g.control ? outdoors() : g.world?.offers && g.control ? g.world.offers(g).slice(0, 2) : []; petBtns.forEach((b, i) => { const o = pets[i]; b.classList.toggle('on', !!o); if (o && b.dataset.l !== o.label) { b.dataset.l = o.label; b.dataset.icon = o.icon || 'paw'; b.querySelector('span').textContent = o.label; } }); };
muteBtn.onclick = () => { toggleMute(!isMuted()); muteBtn.blur(); }; addEventListener('keydown', (e) => { if (e.code === 'KeyM') toggleMute(!isMuted()); }); toggleMute(isMuted());


// Objective glow: soft column plus ground ring, and an orange low-poly arrow that floats by the player
const glow = new THREE.Group(); { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float t; void main(){ float a=pow(1.-u.y,1.8)*(.5+.12*sin(t*3.)); gl_FragColor=vec4(1.,.44,.1,a);} ' }); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 7, 10, 1, true), m); c.position.y = 3.5; const r = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 10), new THREE.MeshBasicMaterial({ color: '#ff7a2a', transparent: true, opacity: 0.85, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.1; glow.add(c, r); glow.userData = { m, r }; } glow.visible = false;
const arrow = new THREE.Group(); { const sh = new THREE.Shape([[0, 0.42], [0.3, 0.06], [0.12, 0.06], [0.12, -0.34], [-0.12, -0.34], [-0.12, 0.06], [-0.3, 0.06]].map((p) => new THREE.Vector2(...p))); const ge = paint(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }), '#ff7a1a', 0.1); const am = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, emissive: '#ff5a00', emissiveIntensity: 0.55, transparent: true, opacity: 0.9, depthTest: false }); const m = new THREE.Mesh(ge, am); m.renderOrder = 9; m.rotation.x = Math.PI / 2; arrow.add(m); arrow.userData.m = am; } arrow.visible = false;

function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; g.fov = w < h ? 68 : 58; camera.updateProjectionMatrix(); g.menu?.stale(); } addEventListener('resize', resize);

// Down in the road crew's hole, the dirt walls stop you until you jump out
function wallStop(q, x0, z0) { if (q.y > -0.6) return; const up = (x, z) => g.street.groundY(x, z, q.y) > q.y + 0.9; if (!up(q.x, q.z)) return; if (!up(q.x, z0)) q.z = z0; else if (!up(x0, q.z)) q.x = x0; else { q.x = x0; q.z = z0; } }
const WALK = [5.6, 3.1], RUN = [9.6, 4.8]; // metres a second, outside and in
function playerMove(dt) {
  const p = g.player, W = g.world, inX = input.x, inY = input.y, mag = Math.min(1, Math.hypot(inX, inY));
  g.lookAround(); input.dragging = Math.max(0, input.dragging - dt);
  const n0 = g.outside ? 0 : 1, sprint = input.run && mag > 0.4, SC = g.scoot, max = SC ? SC.top(dt, mag) : (sprint ? RUN : WALK)[n0]; g.vel = lerp(g.vel || 0, mag * max, ease(dt, SC ? (mag * max > g.vel ? SC.pull || 1.7 : 2.6) : g.vel > WALK[n0] ? 5 : 9)); g.kick = lerp(g.kick || 0, SC ? clamp(g.vel / 9.5, 0, 1) * 6 + SC.k * 9 : clamp((g.vel - WALK[n0]) / (RUN[n0] - WALK[n0]), 0, 1) * 8, ease(dt, 6)); const px = p.pos.x, pz = p.pos.z; let moving = g.vel > 0.15;
  if (mag > 0.05) { const a = g.camYaw + Math.atan2(-inX, inY); if (SC) { const tr = dt * (SC.turn?.(g.vel) ?? 3.6); g.head = (g.head ?? a) + clamp(angDiff(g.head ?? a, a) * (1 - Math.exp(-dt * 6)), -tr, tr); p.group.rotation.y = g.head; } else { g.head = a; p.group.rotation.y += angDiff(p.group.rotation.y, a) * (1 - Math.exp(-dt * 12)); } if (!input.dragging && inY > -0.35) g.camYaw += angDiff(g.camYaw, a) * (1 - Math.exp(-dt * (SC ? 2 : 1.25))) * Math.min(1, Math.abs(inX) * 1.2 + 0.1); }
  // On the ground the street's simple outlines guide you. In the air or up on something, the real shapes do: over, onto or under whatever there's room for
  const low = () => p.pos.y < g.street.groundY(p.pos.x, p.pos.z, p.pos.y) + 0.35, up = !W && (g.air || !low()); let wall = false;
  const bump = (x0, z0) => { if (W) return W.collide(p.pos, 0.32); collide(p.pos, 0.32, g.within, up); if (up || g.within) wall = slide(p.pos, x0, z0) || wall; wallStop(p.pos, x0, z0); };
  if (g.kip) swing(dt, bump); else if (moving) { const a = g.head ?? p.group.rotation.y, n = Math.max(1, Math.ceil(g.vel * dt / 0.2)); for (let i = 0; i < n; i++) { const x0 = p.pos.x, z0 = p.pos.z; p.pos.x += Math.sin(a) * g.vel * dt / n; p.pos.z += Math.cos(a) * g.vel * dt / n; bump(x0, z0); } if (SC && Math.hypot(p.pos.x - px, p.pos.z - pz) < g.vel * dt * 0.6) { SC.crash?.(g.vel); g.vel *= 1 - Math.min(1, dt * 9); } }
  if (g.outside) { const q = g.street.road.project(p.pos.x, p.pos.z); if (g._s !== undefined && Math.abs(q.s - g._s) > 1.2) { g._dir = Math.sign(q.s - g._s); g._s = q.s; } g._s ??= q.s; const no = !W && out(p.pos.x, p.pos.z, p.pos.y); if (no) { if (!out(p.pos.x, pz, p.pos.y)) p.pos.z = pz; else if (!out(px, p.pos.z, p.pos.y)) p.pos.x = px; else { p.pos.x = px; p.pos.z = pz; } if (g.away > 0) tooFar(no); } }
  // Moving cars and strollers: land on one and it carries you. Jump off and you keep its speed until you land.
  if (g.air && g.drift) { const x0 = p.pos.x, z0 = p.pos.z; p.pos.x += g.drift[0] * dt; p.pos.z += g.drift[1] * dt; bump(x0, z0); }
  const deck = g.outside && !W ? g.npcs.under(p.pos, g.ride) : null;
  // Jump: high enough to clear a G wagon, and you can land on parked cars
  const earth = g.outside ? Math.max(g.street.groundY(p.pos.x, p.pos.z, p.pos.y), g.away > 0 ? roof(p.pos.x, p.pos.z, p.pos.y) : -99) : 0, perch = up ? footing(p.pos.x, p.pos.z, p.pos.y + 0.32) : -99, gy = g.outside ? Math.max(earth, perch > earth + 0.35 ? perch : -99, carTop(p.pos.x, p.pos.z, p.pos.y) || -99, deck ? deck.y : -99) : 0;
  // A ledge just out of reach: hands on it and up you go
  if (up && g.air && !g.kip && wall && mag > 0.4 && g.vy < 3.5) { const a = g.head ?? p.group.rotation.y, x = p.pos.x + Math.sin(a) * 0.5, z = p.pos.z + Math.cos(a) * 0.5, h = top(x, z, p.pos.y + 1.15), v = Math.sqrt(44 * Math.max(0, h - p.pos.y + 0.12)); if (h > p.pos.y + 0.3 && v > g.vy && fits(x, z, h) && lid(p.pos.x, p.pos.z, p.pos.y + BODY, h + BODY) > 90) { g.vy = v; sfx.jump(); } }
  if (input.jump && !g.air) { g.air = true; g.vy = g.outside ? 11.2 : 6; sfx.jump(); if (!SC) p.pose('jump'); } input.jump = false;
  if (!g.air && p.pos.y > gy + 0.35) { g.air = true; g.vy = 0; }
  if (g.air) { g.vy -= 22 * dt; let y = p.pos.y + g.vy * dt; if (up && g.vy > 0) { const over = lid(p.pos.x, p.pos.z, p.pos.y + BODY - 0.1, y + BODY); if (over < 90) { y = Math.min(y, Math.max(p.pos.y, over - BODY)); if (g.kip) g.vy += 22 * dt; else if (SC || mag < 0.4 || !eave(p.pos.x, y, p.pos.z, g.head ?? p.group.rotation.y)) g.vy = 0; } } p.pos.y = y; if (g.vy <= 0 && p.pos.y <= gy) { p.pos.y = gy; land(); g.within = !W && gy < earth + 0.35 ? landedIn(p.pos.x, p.pos.z, 0.32) : null; g.sq = 1; sfx.land(); if (deck && gy === deck.y) { if (g.rode !== deck.o) { g.rode = deck.o; const l = RIDE_LINES[deck.o.kind]; ui.alert(l[(g.nRide = (g.nRide ?? -1) + 1) % l.length]); } } else { if (g.drift) g.grace = Math.max(g.grace || 0, 0.9); g.drift = null; } } } else p.pos.y = lerp(p.pos.y, gy, 1 - Math.exp(-dt * 16));
  if (!W && !up && g.within) g.within = landedIn(p.pos.x, p.pos.z, 0.32, g.within); if (W || (!g.air && gy < earth + 1)) g.high = false; else if (!g.air && perch >= gy) g.high = true;
  g.ride = !g.air && deck && deck.y >= gy - 0.001 ? deck.o : null; if (!g.air && !g.ride) g.drift = null;
  g.sq = Math.max(0, (g.sq || 0) - dt * 5); const q = Math.sin(g.sq * Math.PI) * 0.16, st = g.air ? clamp(g.vy * 0.012, -0.05, 0.12) : 0; p.flat.scale.set(1 + q * 0.7 - st * 0.5, 1 - q + st, 1 + q * 0.7 - st * 0.5);
  SC?.ride(dt); p.update(dt, g.air || SC ? 0 : g.vel);
}
// Head against the underside of a roof you're pushing towards: if its edge is close behind you, swing out from under it, up, and over
function eave(x, y, z, a) {
  const s = Math.sin(a), c = Math.cos(a); for (let d = 0.1; d < 1; d += 0.1) {
    const ox = x - s * d, oz = z - c * d; if (!fits(ox, oz, y - 0.08)) return false; if (lid(ox, oz, y + BODY - 0.1, y + 4) < 90) continue;
    for (let i = 0.3; i < 0.75; i += 0.15) { const h = top(ox + s * i, oz + c * i, y + 2.3); if (h < y + 0.5 || !fits(ox + s * i, oz + c * i, h, 0.2)) continue; const e = d + 0.12, q = fits(x - s * e, z - c * e, y - 0.08) ? e : d; g.kip = { x: x - s * q, z: z - c * q, h, s, c, t: 0 }; g.vy = Math.sqrt(44 * (h - y + 0.25)); sfx.jump(); return true; } return false;
  } return false;
}
function swing(dt, bump) { const k = g.kip, q = g.player.pos, x0 = q.x, z0 = q.z; if (!g.air || (k.t += dt) > 1.6) { g.kip = null; return; } if (q.y < k.h + 0.02) { if (g.vy < 0) { g.kip = null; return; } const e = 1 - Math.exp(-dt * 16); q.x += (k.x - q.x) * e; q.z += (k.z - q.z) * e; } else { q.x += k.s * 3.4 * dt; q.z += k.c * 3.4 * dt; } bump(x0, z0); }
function land() { g.kip = null; g.air = false; g.vy = 0; if (g.player.poseName === 'jump') g.player.pose(null); }
const RIDE_LINES = { car: ['VALET SURFING', 'UBER POOL, ROOF SEAT', 'CARPOOL LANE UNLOCKED'], stroller: ['FREE RIDE. FIVE KIDS. NO BRAKES.', 'STROLLER SURFING'] };
// The water's edge, and the end of the road
const FAR_LINES = { water: ['THE PACIFIC IS 58 DEGREES', 'NOT IN THESE SHOES', 'SALT WATER RUINS LINEN'], edge: ['THAT’S ANOTHER ZIP CODE', 'BEYOND HERE, THEY RENT', 'TURN BACK. NO VALET OUT THERE'] };
function tooFar(k) { if ((g.nFar || 0) > g.now) return; g.nFar = g.now + 14; const l = FAR_LINES[k]; ui.alert(l[(g.iFar = (g.iFar ?? -1) + 1) % l.length]); }
g.tooFar = tooFar;
function ground() { const p = g.player, y = !g.world && Math.max(g.street.groundY(p.pos.x, p.pos.z, p.pos.y), g.away > 0 ? roof(p.pos.x, p.pos.z, p.pos.y) : -99), h = g.high ? footing(p.pos.x, p.pos.z, p.pos.y + 0.32) : -99; land(); g.ride = g.drift = null; p.flat.scale.set(1, 1, 1); if (!g.world) p.pos.y = Math.max(y, h); }

// Stepped on a dog: drop to one knee and apologize until it pops back into shape
const SORRY = ['Oh no. Sorry! I’m so sorry, buddy.', 'Sorry, sorry, sorry. Who’s a good pancake?', 'I am SO sorry. You’re still very handsome.', 'Sorry, little guy! Didn’t see you down there.'];
function updateSorry(dt) {
  const f = g.sorry, p = g.player, d = f.pos; f.t += dt; const dx = d.x - p.pos.x, dz = d.z - p.pos.z, l = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, dz); p.group.rotation.y += angDiff(p.group.rotation.y, yaw) * ease(dt, 17);
  if (l < 0.85) { p.pos.x -= dx / l * dt * 1.5; p.pos.z -= dz / l * dt * 1.5; } if (f.t > 0.35 && !f.k) { f.k = true; p.pose('kneel'); bubble(p.group, SORRY[(g.nSorry = (g.nSorry ?? -1) + 1) % SORRY.length], { who: g.first, y: 1.55, t: 2.6 }); } p.update(dt, 0);
  const a = f.yaw, cx = (p.pos.x + d.x) / 2, cz = (p.pos.z + d.z) / 2, k = f.t < 2.6 ? 1 - Math.exp(-dt * 6) : 1 - Math.exp(-dt * 8), T = g.camTarget(); const pos = f.t < 2.6 ? new THREE.Vector3(cx + Math.sin(a) * 2.9, 1.35, cz + Math.cos(a) * 2.9) : T.pos, look2 = f.t < 2.6 ? new THREE.Vector3(cx, 0.7, cz) : T.look; camera.position.lerp(pos, k); g.lookAtV = (g.lookAtV || look2.clone()).lerp(look2, k); camera.lookAt(g.lookAtV);
  if (f.t > 2.6 && f.k === true) { f.k = 2; p.pose(null); } if (f.t > 3) { g.sorry = null; g.control = true; g.grace = 2.5; g.vel = 0; }
}
function firstPerson(dt) {
  const p = g.player, e = g.eye || (g.eye = new THREE.Vector3()), v = (g.fpv ||= { at: -9 }), k = v.at < ticks - 1 ? 1 : ease(dt, 30); if (k === 1) { v.yaw = g.camYaw; v.pitch = g.camPitch; v.y = p.pos.y; } v.at = ticks; const ahead = g.scoot?.back ? g.camYaw + angDiff(g.camYaw, p.group.rotation.y) * 0.85 * clamp((g.vel || 0) / 6, 0, 1) : g.camYaw; v.yaw += angDiff(v.yaw, ahead) * k; /* on the motorcycle you look where it's pointing */ v.pitch = lerp(v.pitch, g.camPitch, k); v.y = lerp(v.y, p.pos.y, g.air ? 1 : ease(dt, 18)); v.dip = lerp(v.dip || 0, g.outside && !g.world ? dip(p.pos.x, p.pos.z) : 0, ease(dt, 14));
  const SC = g.scoot, a = 0.2 - v.pitch - (SC?.nod || 0), back = SC?.back || 0, sx = Math.sin(v.yaw), sz = Math.cos(v.yaw), h = p.group.rotation.y; e.set(p.pos.x + sx * 0.1 - Math.sin(h) * back, v.y + v.dip + (SC ? SC.eye ?? 0.3 : 0) + 1.6 * (look.h || 1) - (g.low || 0) + Math.sin(p.ph * 2) * 0.03 * p.amp, p.pos.z + sz * 0.1 - Math.cos(h) * back); if (SC?.back) { const o = -Math.sin(SC.roll) * 1.15; e.x += Math.cos(h) * o; e.z -= Math.sin(h) * o; e.y -= (1 - Math.cos(SC.roll)) * 1.15; } /* your head leans over with the bike */ camera.position.copy(e); camera.fov = lerp(camera.fov, g.fov + 8 + (g.kick || 0), ease(dt, 12)); (g.lookAtV ||= new THREE.Vector3()).set(e.x + sx * Math.cos(a) * 3, e.y + Math.sin(a) * 3, e.z + sz * Math.cos(a) * 3); camera.lookAt(g.lookAtV); if (SC?.back) camera.rotateZ(-SC.roll * 0.4);
}

// Run over: completely flat, then peeled up like paper, then popped back into 3D
function updateFlat(dt) {
  const f = g.flat, p = g.player, q = p.flat; f.t += dt; const t = f.t; p.update(dt, 0); const TH = 0.012;
  if (t < 1.9) { const k = clamp(t / 0.07, 0, 1), w = 1 + Math.exp(-t * 7) * Math.sin(t * 34) * 0.16; q.rotation.x = -Math.PI / 2; q.position.set(0, 0.1, 0.85); q.scale.set(1.16 * w, 1.1 / w, lerp(1, TH, k)); }
  else if (t < 2.7) { if (!f.up) { f.up = true; sfx.peel(); } const k = smooth((t - 1.9) / 0.8); q.rotation.x = -Math.PI / 2 * (1 - k); q.position.set(0, lerp(0.1, 0, k), lerp(0.85, 0, k)); q.rotation.y = Math.sin(t * 16) * 0.35 * k; }
  else if (t < 3.15) { if (f.up !== 2) { f.up = 2; sfx.pop(); p.pose(null); } const k = (t - 2.7) / 0.45, s = 1 + Math.exp(-k * 5) * Math.cos(k * 14) * -1; q.rotation.set(0, q.rotation.y * 0.8, 0); q.position.set(0, 0, 0); q.scale.set(lerp(1.16, 1, k), lerp(1.1, 1, k), Math.max(TH, s)); }
  else { q.scale.set(1, 1, 1); q.rotation.set(0, 0, 0); q.position.set(0, 0, 0); g.flat = null; g.control = true; g.grace = 2.2; g.vel = 0; g.npcs.clearHazards(); if (g.money.dead()) g.money.die(); }
  const T = g.camTarget(), hi = t < 1.9 ? smooth(t / 0.4) : 1 - smooth((t - 1.9) / 0.9); const top = new THREE.Vector3(p.pos.x - Math.sin(g.camYaw) * 1.7, 4.3, p.pos.z - Math.cos(g.camYaw) * 1.7); camera.position.lerp(T.pos.lerp(top, hi), 1 - Math.exp(-dt * 8)); g.lookAtV = (g.lookAtV || T.look.clone()).lerp(T.look.lerp(new THREE.Vector3(p.pos.x, 0.1, p.pos.z), hi), 1 - Math.exp(-dt * 10)); camera.lookAt(g.lookAtV);
}

function updateObjective(dt, now) {
  const o = g.objective, car = g.driving, show = !!o && (g.control || g.flat || g.sorry || car); const host = g.world?.scene || scene; if (glow.parent !== host) host.add(glow); if (arrow.parent !== host) host.add(arrow); glow.visible = !!o; arrow.visible = false;
  if (o) {
    glow.position.set(o.x, o.y || 0, o.z); glow.scale.set(1, g.world ? 0.4 : 1, 1); /* low indoors, so it never washes over a face */ glow.userData.m.uniforms.t.value = now; glow.userData.r.scale.setScalar(1 + Math.sin(now * 3) * 0.08);
    // Follow waypoints around buildings; skip any the player has already passed
    const p = g.player.pos; const D = (a) => Math.hypot(a.x - p.x, a.z - p.z); while (g.via?.length) { const w = g.via[0], nx = g.via[1] || o; if (D(w) < (w.r || 5) || D(nx) < Math.hypot(nx.x - w.x, nx.z - w.z) * 0.8) g.via.shift(); else break; }
    const tg = g.via?.[0] || o, dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz);
    // At the wheel the arrow rides over the roof, and the glow steps aside once you're close enough to see the lines
    if (car) { glow.visible = d > 9; if (d > 8) { const a = Math.atan2(dx, dz), y = g.fp ? 1.9 : car.h + 0.75; arrow.visible = true; arrow.position.set(p.x + Math.sin(car.a) * (g.fp ? 5 : 0), y, p.z + Math.cos(car.a) * (g.fp ? 5 : 0)); arrow.rotation.y = a; arrow.userData.m.opacity = 0.9; arrow.scale.setScalar(1.7); } }
    else if (show && d > (g.outside ? 7 : 3.5) && !g.fp) { arrow.visible = true; const a = Math.atan2(dx, dz); arrow.position.set(p.x + Math.sin(a) * 1.25, p.y + 0.5 + Math.sin(now * 4) * 0.05, p.z + Math.cos(a) * 1.25); arrow.rotation.y = a; arrow.userData.m.opacity = 0.6; arrow.scale.setScalar(0.9); }
    if (show && !car && g.fp && d > 6) { arrow.visible = true; const a = Math.atan2(dx, dz); arrow.position.set(p.x + Math.sin(g.camYaw) * 2.4, 0.75, p.z + Math.cos(g.camYaw) * 2.4); arrow.rotation.y = a; arrow.userData.m.opacity = 0.8; arrow.scale.setScalar(0.8); }
    if (g.control && !g.air && !g.high && g.reachR && D(o) < g.reachR.r) { const r = g.reachR; g.reachR = null; r.res(); }
  }
}

const pace = createPace(renderer, resize); g.pace = pace;
function frame(t) { requestAnimationFrame(frame); const dt = pace.step(t, !!(g.ready || g.renderOverride)); if (dt) g.menu?.on ? g.menu.tick(dt) : g.inv?.on ? g.inv.tick(dt) : tickGame(dt); }
// Shadows are drawn on a grid. Moving that grid in whole squares keeps their edges from crawling as you walk
const SX = new THREE.Vector3(0, 1, 0).cross(SUN).normalize(), SY = SUN.clone().cross(SX), SQ = 60 / sun.shadow.mapSize.x;
function aimSun(x, z, y = 0) { const p = sun.target.position.set(x, y > -0.3 ? 0 : y, z), a = Math.round(p.dot(SX) / SQ) * SQ, b = Math.round(p.dot(SY) / SQ) * SQ, c = p.dot(SUN); p.set(0, 0, 0).addScaledVector(SX, a).addScaledVector(SY, b).addScaledVector(SUN, c); sun.position.copy(p).addScaledVector(SUN, 60); }
function draw() { scenery(); g.map?.draw(); }
function scenery() { const host = g.world?.scene || scene; if (g.renderOverride) renderer.render(g.renderOverride.scene, g.renderOverride.cam); else if (g.ready) { if (host === scene) settle(scene); renderer.render(host, camera); lift(); } }
const busyUI = () => el.choices.childElementCount > 0 || [el.ask, el.begin, el.shop].some((q) => q.classList.contains('on'));
function tickGame(dt) {
  ticks++; const now = (g.now = (g.now || 0) + dt);
  const sf = g.shotFn; if (sf) { sf.t += dt; const k = Math.min(1, sf.t / sf.dur), stop = sf.fn(k, sf.t, dt); if ((stop || k >= 1) && g.shotFn === sf) { g.shotFn = null; sf.r(); } }
  if (g.ready) {
    for (const t of [...g.timers]) { t.t -= dt; if (t.t < 0) { g.timers.splice(g.timers.indexOf(t), 1); t.fn(); } } for (const f of [...g.everyFrame]) f(dt);
    g.grace = Math.max(0, (g.grace || 0) - dt);
    if (!g.control && (g.air || g.ride)) ground(); if (g.flat) updateFlat(dt); else if (g.sorry) updateSorry(dt); else if (g.petting) updatePet(g, dt); else if (g.driving) g.driving.tick(dt); else if (g.seat) { g.vel = 0; g.seat(dt); } else if (g.control) { playerMove(dt); const tn = !g.fp && g.outside && !g.high && g.street.plaza.tunnel(g.player.pos.x, g.player.pos.z); if (tn) g.camYaw += angDiff(g.camYaw, Math.sin(g.camYaw) > 0 ? Math.PI / 2 : -Math.PI / 2) * (1 - Math.exp(-dt * 5 * tn.k)); if (tn && g.vel > 0.5) g.player.pos.z += clamp((tn.lane - g.player.pos.z) * 3, -1, 1) * dt * 1.5 * tn.k; g.fp ? firstPerson(dt) : g.follow(dt); } else { if (!sf || g.player.poseName) g.player.update(dt, 0); g.vel = 0; }
    if (g.outside && !g.world) { if (!(g.away > 330)) g.npcs.update(dt, g); g.cruise?.update(dt); g.beach?.update(dt); g.train?.update(dt); g.dealer?.update(dt); g.smush.tick(dt); } g.wheels?.update(dt); g.others?.tick(dt); if (g.world) g.world.update(dt);
    const eyes = g.fp && (g.control || !!g.seat); g.player.mesh.visible = !eyes; if (g.player.cap) g.player.cap.visible = g.player.mesh.visible; g.bill.visible = (g.hasHat && eyes) || (g.bill.visible && !!g.world && g.hasHat && !g.control && !g.player.group.visible); updateObjective(dt, now); const playing = g.control || !!g.flat || !!g.sorry || !!g.petting || !!g.driving || !!g.seat; document.body.classList.toggle('play', playing); document.body.classList.toggle('driving', !!g.driving); document.body.classList.toggle('scooting', !!g.scoot); lookMode(busyUI() || g.map?.on || g.roadwork.state.busy ? 'free' : playing ? 'play' : 'hold'); if (!playing) input.lookX = input.lookY = 0; showPets();
    const p = g.sunAt || (g.shotFn && !g.world ? camera.position : g.player.pos); aimSun(p.x, p.z, g.world ? 0 : p.y); const eye = camera.position; g.street.sky.position.set(eye.x, Math.min(0, eye.y), eye.z); if (!g.world) { g.street.cloud.position.x = eye.x + 480; g.away = away(eye.x, eye.z); g.coast.update(dt, eye, eye); g.farTown?.update(); }
  }
  g.map?.tick(dt); const host = g.world?.scene || scene; if (camera.parent !== host) host.add(camera); camera.updateProjectionMatrix();
  g.sound?.update(dt); draw(); if (g.onDrawn) { const f = g.onDrawn; g.onDrawn = null; f(canvas); } dissolve.draw(dt); if (g.ready && !g.renderOverride) updateBubbles(camera, dt);
}

function parkedCars() {
  // The Lucky's valet line-up, nose in, gaps to weave through
  const line = [['gwagon', '#17181b', -18.2], ['jaguar', '#1d4a33', -14.6], ['benz', '#c9ced2', -11.1], ['f8', '#d3202a', -5.4], ['rolls', '#1c2a4a', -1.8], ['targa', '#f3eee2', 1.8], ['corvette', '#2b3542', 19], ['lambo', '#8fc31f', 22.8]];
  const all = [], put = (t, c, x, z, r, o) => { const m = makeCar(t, c, { parked: true, ...o }); m.group.position.set(x, 0, z); m.group.rotation.y = r; scene.add(m.group); all.push(m.group); const n = 3, top = new THREE.Box3().setFromObject(m.group).max.y; for (let i = 0; i < n; i++) { const k = (i / (n - 1) - 0.5) * (m.half * 2 - 1.6); addCircle(x + Math.sin(r) * k, z + Math.cos(r) * k, m.hw * 0.92).top = top * (i === 2 ? 0.66 : 0.96); } parked(m, x, z, r); m.group.position.y = dip(x, z); };
  for (const [t, c, x] of line) { const q = g.street.road.at(g.street.near(x), 6.5); put(t, c, x, q.z, 0.12, { s: t === 'gwagon' ? 1.08 : 1 }); }
  const R = g.street.road; const cols = ['#e9e6df', '#1d1f22', '#8e9aa5', '#27466b', '#6b2a30', '#cfd3d0', '#3f5a4a']; let i = 0;
  for (let s = R.project(-36, 6).s; s < R.length - 90; s += 10.8) for (const d of [6.5, -6.5]) { i++; if ((i * 7) % 5 > 2 || (s > DIG.s - 24 && s < DIG.s + 30)) continue; const q = R.at(s + (d > 0 ? 0 : 4), d); if (d > 0 && (driveway(q.x, 4) || mouth(q.x, 2.5))) continue; const c = g.street.circle.project(q.x, q.z); if (Math.abs(c.d) < 9 || (d > 0 && Math.abs(s - R.project(g.street.places.honorDoor.x, g.street.places.honorDoor.z).s) < 10)) continue; const P = stall(R, stallAt(R.project(q.x, q.z).s), Math.sign(d)); const [t, hue] = i % 9 === 4 ? ['corvette', '#2b3542'] : i % 9 === 7 ? ['targa', '#f3eee2'] : i % 11 === 8 ? ['f8', '#d3202a'] : i % 13 === 6 ? ['pagoda', '#b9cdd1'] : [['benz', 'audi', 'gwagon', 'x5m', 'benz', 'range', 'm4', 'audi', 'x5m', 'maserati', 'range'][(i * 4) % 11], cols[(i * 5) % 7]]; put(t, hue, P.x, P.z, P.a); }
  for (const c of [...g.street.village.cars, ...g.street.point.cars, ...g.street.carpark.cars]) put(...c);
  // Fold the whole line-up into a few big meshes, one lot per stretch of road, so forty parked cars cost about as much to draw as four
  const lots = new Map(), bake = (o) => { const q = o.geometry.clone().applyMatrix4(o.matrixWorld); if (q.index) return null; for (const k in q.attributes) if (!['position', 'normal', 'color'].includes(k)) q.deleteAttribute(k); return q.attributes.color && q.attributes.normal ? q : null; };
  for (const c of all) { c.updateMatrixWorld(true); const lot = Math.floor(c.position.x / 55), gone = []; c.traverse((o) => { if (!o.isMesh || (o.material !== MAT_SHINY && o.material !== MAT_GLOW)) return; const q = bake(o); if (!q) return; const k = lot + (o.material === MAT_GLOW ? 'g' : ''); if (!lots.has(k)) lots.set(k, []); lots.get(k).push(q); gone.push(o); }); for (const o of gone) { o.geometry.dispose(); o.removeFromParent(); } }
  for (const [k, l] of lots) scene.add(mesh(l, k.endsWith('g') ? MAT_GLOW : MAT_SHINY, !k.endsWith('g'), !k.endsWith('g')));
  // Valets, either side of the red carpet. Enzo, by the stand, runs the show
  g.valets = [];
  for (const [x, z, r] of [[-6.3, 12.1, 2.6], [-9.95, 13.05, -2.4]]) { const v = makePerson({ skin: r > 0 ? '#b9805a' : '#e8b48c', hair: 'fade', hairColor: '#241a17', topColor: '#fdfaf2', vest: '#b8322c', bottomColor: '#17171a', shoeColor: '#111', tie: '#111', smile: true }); v.pos.set(x, 0, z); v.group.rotation.y = r; v.pose(r > 0 ? 'wave' : 'hold', 1); scene.add(v.group); g.valets.push(v); g.everyFrame.add((dt) => { if (g.outside && g.player.pos.x > -60) v.update(dt, 0); }); addCircle(x, z, 0.32).who = true; }
}

async function boot() {
  resize(); await Promise.race([Promise.all(['Yellowtail', 'Permanent Marker', 'Barlow Condensed', 'Elsie Swash Caps', 'Coast Village Sign'].map((f) => document.fonts.load(`700 40px "${f}"`, 'Lucky’s'))), wait(1800)]).catch(() => {});
  g.street = createStreet(scene); g.coast = createCoast(scene, mobile, g.street); g.away = 0; { const q = params.has('at') ? params.get('at').split(',').map(Number) : (again && old.p) || [0, 5]; g.coast.ready(q[0], q[1], 4000); } parkedCars(); g.player = makePerson(look); scene.add(g.player.group);
  // New clothes: whatever you've put on since you landed, over what you flew in. A shirt gets tucked in if there's a belt to show off
  g.outfit = {}; g.player.wear = (o) => { Object.assign(g.outfit, o); const p = makePerson({ ...look, ...g.outfit, tuck: !!g.leather?.belt }); g.player.mesh.geometry.dispose(); g.player.mesh.geometry = p.mesh.geometry; g.player.dress?.(g.outfit); if (g.leather?.belt) wearBelt(g); };
  g.player.recolorPants = (c) => g.player.wear({ bottom: 'pants', kurta: false, bottomColor: c });
  g.bill = new THREE.Group(); g.bill.position.set(0, 0.148, -0.02); g.bill.rotation.set(0.1, Math.PI, 0); g.bill.scale.setScalar(1.12); g.bill.visible = false; camera.add(g.bill);
  g.npcs = new NPCs(scene, g.street); g.npcs.solo = idOf(T) === 'BLAKE'; g.npcs.cast(old.ages); g.npcs.seen = { ...(again && old.met) }; g.roadwork = createRoadwork(g, again && old.works); g.everyFrame.add((dt) => g.away > 60 || g.npcs.visits.tick(dt, g)); g.everyFrame.add((dt) => g.roadwork.update(dt)); g.everyFrame.add((dt) => g.street.east.update(dt, camera.position)); g.homesick = createHomesick(g); g.everyFrame.add((dt) => g.away > 60 || g.homesick.update(dt)); g.scooter = createScooter(g); g.everyFrame.add((dt) => g.scooter.update(dt)); g.npcs.charlie = createCharlie(g); g.everyFrame.add((dt) => g.npcs.charlie.update(dt)); g.everyFrame.add((dt) => { g.street.plaza.update(dt, g); g.street.stores.update(dt, g); g.street.local.update(dt, g); }); g.money = createMoney(g, again ? old.money : null); g.everyFrame.add((dt) => g.money.update(dt)); createCheat(g); g.smush = createSmush(g); g.cruise = createCruise(g, mobile); g.beach = createBeach(g, mobile); g.train = createTrain(g); g.farTown = createFar(g); g.wheels = createWheels(g, again && old.wheels); g.dealer = createDealer(g); g.signs = createSigns(g); g.trip = createTrip(g, again ? old : {}); countPlays(mobile ? 'phone' : 'computer', () => g.trip.step); g.everyFrame.add((dt) => g.trip.update(dt)); setPlayerVoice([g.first, g.name], g.fem, idOf(T)); warmVoices(); g.player.pos.set(4, 0, 5);
  // The market's doors stand open: picture the room behind them once, and keep it for the first time you walk in
  { const D = g.street.plaza.doorway, m = makeDoorway(renderer, g.shop = makeMarket(), { eye: [0.2, 1.55, 4.6], min: [-5.6, 0, -8], max: [5, 4.1, 7.15], door: [0.2, D.y, 7] }, D.w, D.h), l = spill(2.6, 2.4); m.position.set(D.x, D.y, D.z); m.rotation.y = l.rotation.y = D.ry; l.position.set(D.x, 0.075, D.z).add(new THREE.Vector3(0, 0, 1.3).applyAxisAngle(new THREE.Vector3(0, 1, 0), D.ry)); scene.add(m, l); }
  // Upload the whole street behind the black screen so the cut from montage to cab doesn't hitch
  if (!(again && old.step !== 'intro' && old.p) && params.get('skip') !== '2') { g.cab = makeCab(look); scene.add(g.cab.group); g.cab.room.visible = true; g.cab.group.add(g.cab.arm); }
  camera.position.set(12, 2, 6); camera.lookAt(-60, 1, 0); renderer.compile(scene, camera); scene.traverse((o) => { if (o.isMesh) { o.userData.fc = o.frustumCulled; o.frustumCulled = false; } }); renderer.render(scene, camera); scene.traverse((o) => { if (o.isMesh) o.frustumCulled = o.userData.fc; }); dissolve.warm(); if (g.cab) g.cab.group.visible = false;
  g.gulls = createGulls(g); g.everyFrame.add((dt) => g.gulls.update(dt)); g.map = createMap(g, renderer); g.map.warm();
  g.sound = createSoundscape(g); setHome(T.country); g.menu = createMenu(g, renderer, { mute: () => toggleMute(!isMuted()), going: () => { const s = g.trip.step || (again && old.step); return !!s && s !== 'intro'; }, redraw: draw }); g.bino = createBino(g); g.tour = createTour(g); g.plane = createPlane(g); g.others = createOthers(g, mobile); g.inv = createInventory(g, renderer, draw); requestAnimationFrame(frame);
  if (again && old.step !== 'intro' && old.p) return comeBack();
  g.trip.start(); if (!params.has('skip')) await playIntro(g);
  if (!params.has('task') && !params.has('at')) g.npcs.visits.greet('nicholas', -1.6, 10.6);
  g.ready = true; if (params.get('skip') !== '2') await dropOff(g); else { g.player.pos.set(4.2, 0, 5.2); g.camYaw = -0.9; g.snap = true; ui.fade(false); g.player.group.visible = true; }
  if (params.has('at')) { const [x, z] = params.get('at').split(',').map(Number); g.player.pos.set(x, g.street.groundY(x, z), z); g.control = true; g.camYaw = +(params.get('yaw') || -1.57); g.snap = true; ui.fade(false); if (params.has('haz')) g.npcs.enabled = true; return; }
  runTasks(g, +(params.get('task') || 0));
}
// You left mid-trip: same person, same spot, same bag. The street waits behind the welcome until you tap, which also lets sound start
async function comeBack() {
  const p = g.player, [x, z, yaw, y] = old.p; p.pos.set(x, g.street.groundY(x, z, y), z); collide(p.pos, 0.32); p.pos.y = g.street.groundY(p.pos.x, p.pos.z, y); p.group.rotation.y = g.camYaw = yaw; dress(g, old); g.homesick.recall(old.said); g.trip.start();
  g.ready = g.snap = true; camera.fov = g.fov; g.follow(0.016); ui.fade(0.6, 500); await ui.begin(name, 'Welcome back to Montecito', 'Keep going', () => g.trip.startOver()); g.snap = true; ui.fade(old.step === 'drink', 350); runTasks(g, 0, old);
}
window.__g = g; window.__tick = tickGame; boot();
