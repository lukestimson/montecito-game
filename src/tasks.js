// The evening, in order. Each step is plain async code so new tasks are easy to slot in.
import * as THREE from 'three';
import { ui as base, bubble, clearBubbles, wait as pause, DRINKS, COCKTAILS } from './ui.js';
import { sfx } from './audio.js';
import { lerp, smooth, mesh, xf, box, cyl, cone, MAT_SHINY, MAT_GLOW, clamp } from './geo.js';
import { makeHonor } from './honorbar.js';
import { makeArroyosBar, makeTacos } from './arroyosbar.js';
import { makeLuckys } from './luckysbar.js';
import { makeDrink, makeSandwich, makeCocktail, LIPS } from './interiors.js';
import { makeVault } from './vault.js';
import { SHOP, HOMES } from './config.js';
import { makePerson, seatY } from './people.js';
import { makeMarket, makeTote, dogStatue, fancyBook, miniPorsche } from './market.js';
import { makeKid, makeCone } from './kid.js';
import { hush, speak, spokenTime } from './voices.js';
import { createDoors } from './doors.js';
import { carryBag } from './carry.js';
import { homerVisit, own as wear } from './homer.js';
import { input } from './input.js';
import { fahertyVisit, ownFaherty } from './faherty.js';
import { jamesVisit } from './james.js';
import { madDogsVisit } from './bikeshop.js';
import { homeVisit, SPOTS } from './homes.js';
import { officeVisit } from './office.js';
import { cash } from './money.js';
import { createPumps } from './pumps.js';
import { upsVisit } from './ups.js';
import { createValet } from './valet.js';
import { cadarioVisit } from './cadario.js';
import { TOPS, dressAs } from './closet.js';
import { boxUp, carryTogo, groceries, toGo } from './larder.js';
import { fromPlate } from './eat.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- Skipping ----------
// Every await in a task goes through guard(). Skipping bumps `run`, so the old script simply never wakes up again.
let run = 0, can = false, step = null, busy = false;
const guard = (p) => { const r = run; return new Promise((res) => Promise.resolve(p).then((v) => { if (r === run) res(v); })); };
const wrap = (o, only) => new Proxy(o, { get(t, k) { const f = t[k]; return typeof f !== 'function' || (only && !only.includes(k)) ? (typeof f === 'function' ? f.bind(t) : f) : (...a) => { const v = f.apply(t, a); return v?.then ? guard(v) : v; }; } });
const ui = wrap(base), wait = (ms) => guard(pause(ms)), own = (g) => wrap(g, ['shot', 'hold', 'reach']), per = (dt, f) => 1 - (1 - f) ** (dt * 60), card = document.querySelector('#task');
const setCan = (v) => { can = v; card.classList.toggle('can', v); };

let shown = []; async function newTask(text, label) { shown = [text, label]; sfx.task(); await ui.task(text, label); setCan(!label); }
async function finish(g) { setCan(false); g.trip.mark(STEPS[STEPS.findIndex((s) => s.id === step.id) + 1]?.id || 'roam'); sfx.pen(); setTimeout(sfx.done, 500); await ui.taskDone(); }

// Red X on the card, tidy up whatever was going on, then on to the next one
async function skip(g) {
  if (g.shift) { g.shift.quit(); return; } // on a shift the same button knocks off early
  if (!can || busy || !step || g.money.dying) return; busy = true; g.wheels?.park(); setCan(false); run++; const s = step, x = base.taskSkip(); sfx.pen(); sfx.nope();
  while (g.roadwork.state.busy) await pause(120);
  const inside = !!g.world || (!g.control && !g.flat && !g.sorry && !g.petting); if (inside) await base.fade(true, 260);
  g.shotFn = g.reachR = null; g.timers = []; base.cancelChoice(); base.say('', '', 1); base.bars(false); g.setObjective(null); hush(); clearBubbles(); for (const f of g.temp.splice(0)) f();
  for (const id of s.rest || []) g.skipped.add(id); const pl = g.player; if (!g.flat && !g.sorry && !g.petting) pl.pose(null); pl.reach = null; pl.group.visible = true; pl.group.scale.setScalar(1); g.street.vaultDoor.rotation.y = 0; g.street.honor.door.rotation.y = g.street.honor.ry; g.street.arroyos.door.rotation.y = g.street.arroyos.ry; for (const e of [...g.npcs.list]) if (e.cameo === 'gene') g.npcs.remove(e);
  const v = g.doors?.drop(); if (v) g.exit(v.out.x, v.out.z, v.out.yaw); else if (inside) s.out?.(g); if (!g.flat && !g.sorry && !g.petting) g.control = !s.stay; g.snap = true; await x; if (inside && !s.stay) base.fade(false); busy = false; s.done();
}
// A shift borrows the task card, and gives it back with whatever you were in the middle of
const quitBtn = (on) => { const b = card.querySelector('#nexttask'), t = on ? 'Quit the shift (X)' : 'Skip this task (X)'; b.firstChild.nodeValue = on ? 'Quit ' : 'Skip '; b.title = t; b.setAttribute('aria-label', t); };
const board = { async start(text, label) { sfx.task(); quitBtn(true); setCan(false); await base.task(text, label); setCan(true); }, text(t) { card.querySelector('b').textContent = t; }, label(t) { const e = card.querySelector('small'); if (e.textContent !== t) e.textContent = t; }, async end() { setCan(false); sfx.pen(); setTimeout(sfx.done, 500); await base.taskDone(); quitBtn(false); }, async back() { if (!shown[0]) return; await base.task(...shown); setCan(!shown[1]); } };
// Play one step until it finishes or gets skipped
const play = (g, s) => new Promise((done) => { step = { ...s, done }; const r = run; s.run(own(g)).then(() => { if (r === run) done(); }); });

// ---------- Sit at a bar, get served ----------
// The bill. Nobody gets thrown out over a drink: if you can't cover it, it's on the house
const tab = (g, n) => { sfx.coin(); g.money.buy(n, { story: true }); };
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, AT_BAR = -4.72;
async function barScene(g, room, o) {
  const { player } = g, cam = g.camera, seat = room.seat, tn = room.tender, st = room.swivel, sy = seatY(player, seat.top);
  g.control = false; g.setObjective(null); const p0 = player.pos.clone(), c0 = cam.position.clone(), q0 = cam.quaternion.clone(), r0 = player.group.rotation.y, side = p0.x < 0 ? -1 : 1, out = side * Math.PI / 2; player.pose(null);
  const aim = (pos, look) => { cam.position.copy(pos); cam.lookAt(look); }, glide = (from, qf, pos, look, k) => { aim(pos, look); const q = cam.quaternion.clone(); cam.position.lerpVectors(from, pos, k); cam.quaternion.slerpQuaternions(qf, q, k); }, A = V3(1.15, 1.95, -1.35), L = V3(-0.25, 1.32, -5), B = V3(side * 0.8, 1.72, -0.3), BL = V3(side * 0.1, 0.98, -2.95);
  // Round the side of the stool while it swivels out to meet you, back up to it, hop on, swivel in to the bar
  const W = V3(side * 0.66, 0, seat.z + 0.5), M = V3(side * 0.47, 0, seat.z), at = V3(), was = V3(), len = p0.distanceTo(W) + 0.55; let cam1 = 0; const watch = (dt) => { cam1 = Math.min(1, cam1 + dt / 1.1); glide(c0, q0, B, BL, smooth(cam1)); };
  await g.shot(clamp(len / 1.9, 0.6, 1.3), (k, t, dt) => { const s = smooth(k); was.copy(player.pos); at.lerpVectors(p0, W, s).lerp(V3(M.x + side * 0.08, 0, M.z), s * s); player.pos.copy(at); const dx = at.x - was.x, dz = at.z - was.z; if (k < 0.75 && Math.hypot(dx, dz) > 1e-4) player.group.rotation.y = turn(player.group.rotation.y, Math.atan2(dx, dz), per(dt, 0.25)); else player.group.rotation.y = turn(player.group.rotation.y, out, per(dt, 0.2)); st.rotation.y = lerp(Math.PI, side > 0 ? out : Math.PI * 1.5, smooth(k * 1.3 - 0.3)); player.update(dt, 1.7 * (1 - k * k)); watch(dt); });
  await g.shot(0.22, (k, t, dt) => { player.pos.x = lerp(M.x + side * 0.08, M.x, k); player.group.rotation.y = turn(player.group.rotation.y, out, per(dt, 0.35)); player.update(dt, 0.5); watch(dt); });
  player.pose('stool'); sfx.jump(); await g.shot(0.5, (k, t, dt) => { const s = smooth(k); player.group.rotation.y = out; player.pos.set(lerp(M.x, seat.x, smooth(k * 1.15 - 0.1)), sy * Math.min(1, s * 1.25) + Math.sin(k * Math.PI) * 0.07, seat.z); watch(dt); }); player.pos.set(seat.x, sy, seat.z); sfx.land();
  const c1 = cam.position.clone(), q1 = cam.quaternion.clone(); await g.shot(0.85, (k) => { const s = smooth(k); player.group.rotation.y = out + side * s * Math.PI / 2; st.rotation.y = player.group.rotation.y; glide(c1, q1, A, L, s); });
  const w0 = tn.pos.clone(), w1 = V3(-0.1, 0, AT_BAR), way = Math.atan2(w1.x - w0.x, w1.z - w0.z); room.walk = 1.6; await g.shot(1.35, (k, t, dt) => { tn.pos.lerpVectors(w0, w1, smooth(k)); tn.group.rotation.y = k > 0.8 ? lerp(way, 0, smooth((k - 0.8) / 0.2)) : turn(tn.group.rotation.y, way, per(dt, 0.3)); aim(A, L); }); room.walk = 0; tn.group.rotation.y = 0; tn.pose('wave'); setTimeout(() => { if (tn.poseName === 'wave') tn.pose(null); }, 1300);
  ui.say(o.tenderName, o.greet, 60000); const i = await g.hold(ui.choose(o.options), () => aim(A, L)); sfx.clink(); return i;
}

const intoLuckys = async (g) => { await ui.fade(true); const room = makeLuckys(); room.place = 'luckys'; g.enter(room, room.start.x, room.start.z, room.start.yaw); room.collide(g.player.pos, 0.3); sfx.door(); await ui.fade(false); };
async function enterLuckys(g) {
  g.control = true; await newTask('Enter Lucky’s'); g.setObjective(g.street.places.luckysDoor, [{ x: -8.2, z: 12.6, r: 1.7 }]); await g.reach(1.5); g.control = false; g.setObjective(null); await intoLuckys(g); await finish(g);
}

// The bartender shakes it in front of you, then slides it over. Two hands on the tin the whole way: up off the bar, shaken end to end over the shoulder, back down
async function shaken(g, room, dr) {
  const tn = room.tender, cam = g.camera, tin = mesh([xf(cyl(0.062, 0.046, 0.19, 10, '#d9dde0'), 0, -0.055, 0), xf(cyl(0.034, 0.064, 0.06, 10, '#c3cace'), 0, 0.07, 0), xf(cyl(0.03, 0.036, 0.05, 10, '#e9edef'), 0, 0.125, 0)], MAT_SHINY), UP = V3(0, 1, 0), axis = V3(), HOLD = V3(-0.66, 0.6, 0.42).normalize(), rest = V3(tn.pos.x + 0.02, 1.28, AT_BAR + 0.4), high = V3(tn.pos.x - 0.03, 1.42, AT_BAR + 0.33); room.scene.add(tin); tin.position.copy(rest);
  tn.reach = { L: V3(), R: V3() }; tn.pose('shake'); let on = false; const w = 25;
  await g.shot(2.7, (k, t) => { const s = smooth((t - 0.15) / 0.4) * (1 - smooth((t - 2.3) / 0.4)), q = Math.sin(t * w) * smooth((t - 0.45) / 0.15) * (1 - smooth((t - 2.15) / 0.15)); if (!on && t > 0.5) { on = true; sfx.shake(); }
    axis.copy(UP).lerp(HOLD, s).normalize(); tin.quaternion.setFromUnitVectors(UP, axis); tin.position.lerpVectors(rest, high, s).addScaledVector(axis, q * 0.06); tin.position.z += q * 0.045; tin.position.y += Math.abs(q) * 0.012; tn.reach.R.copy(tin.position).addScaledVector(axis, 0.135); tn.reach.L.copy(tin.position).addScaledVector(axis, -0.125);
    if (s < 0.6) { const f = 1 - s / 0.6; tn.reach.R.lerp(V3(tin.position.x - 0.075, tin.position.y + 0.03, tin.position.z), f); tn.reach.L.lerp(V3(tin.position.x + 0.075, tin.position.y - 0.02, tin.position.z), f); }
    cam.position.set(0.5, 1.6, -2.85 - k * 0.25); cam.lookAt(-0.1, 1.34, AT_BAR); cam.rotation.z += q * 0.006; });
  room.scene.remove(tin); tn.pose(null); const top = room.seat.top + 0.345; dr.scale.setScalar(1.25); room.scene.add(dr); g.player.group.visible = false; sfx.setdown(); sfx.pour();
  // One push and it slides the rest of the way itself
  tn.reach = { R: V3() }; await g.shot(1.3, (k) => { const s = 1 - (1 - k) ** 3; dr.position.set(lerp(-0.28, 0.06, s), top, lerp(-4.28, -3.52, s)); dr.rotation.y = s * 5; if (tn.reach) { tn.reach.R.set(dr.position.x - 0.02, top + 0.12, Math.min(dr.position.z - 0.08, -4.2)); if (k > 0.3) tn.reach = null; } cam.position.set(0.42, 1.52, -2.72); cam.lookAt(0, 1.24, -3.75); });
}
// Hands you a function that drinks: s is how far the glass has come up, tip how far it's tilted, grab how far your hand has got to it
function sipper(g, dr, lip, top) {
  const pl = g.player, d0 = dr.position.clone(), mouth = V3(), v = V3(); pl.group.visible = true; pl.pose('stool'); pl.reach = { R: V3() }; dr.rotation.y = 0;
  return (s, tip, grab = 1) => { pl.bone('head').localToWorld(mouth.set(0, 0.078, 0.158)); dr.rotation.x = 0.12 * s + tip * 0.5; v.copy(lip).applyEuler(dr.rotation); dr.position.lerpVectors(d0, mouth.sub(v), s); pl.reach.R.copy(v.set(0.05, 0.1, 0.02).applyEuler(dr.rotation)).add(dr.position); if (grab < 1) pl.reach.R.lerp(V3(0.24, top + 0.06, -3.36), 1 - smooth(grab)); return d0; };
}

async function drink(g) {
  if (!g.world) await intoLuckys(g); const room = g.world; g.control = true; await newTask('Order a drink'); g.setObjective({ x: 0, z: -2.2 }); await g.reach(0.95); await round(g, room); await finish(g); g.control = true;
}
// Back for another, on your own time: take the stool, or turn round and leave
async function luckysVisit(g) {
  await intoLuckys(g); const room = g.world, p = g.player.pos; g.control = true; ui.hint('Take the stool at the bar, or walk back out the way you came', 4500);
  const go = await when(g, () => (p.x > 7.2 ? 'out' : Math.hypot(p.x, p.z + 2.2) < 0.95 ? 'sit' : null)); ui.hint('', 1); g.control = false; if (go === 'sit') return round(g, room); await ui.fade(true); g.exit(g.street.places.luckysOut.x, 13, -Math.PI / 2); await ui.fade(false);
}
// Sit, order, drink, and out into the evening
async function round(g, room) {
  const pick = await barScene(g, room, { tenderName: 'Bartender', greet: 'Welcome to Lucky’s. What are we drinking?', options: DRINKS });
  const tn = room.tender, cam = g.camera; ui.say('Bartender', ['Salt? Honey, of course salt.', 'Shaken. I don’t care what James Bond’s doing.', 'Vacation in a glass. Coming right up.'][pick], 2300);
  const dr = makeDrink(pick), lip = V3(0, ...[[0.18, 0.088], [0.215, 0.098], [0.25, 0.062]][pick]).multiplyScalar(1.25); await shaken(g, room, dr); ui.say('Bartender', 'That’ll be $38. The view of the parking lot is free.', 2300); tab(g, 38);
  // Hand to the stem, up to the lips, tip, and back down. Still sitting.
  const sip = sipper(g, dr, lip, room.seat.top + 0.345); let wet = false;
  await g.shot(2.5, (k, t) => { sip(smooth((t - 0.35) / 0.65) * (1 - smooth((t - 2) / 0.5) * 0.45), smooth((t - 0.95) / 0.35) * (1 - smooth((t - 1.75) / 0.3)), t / 0.35); if (!wet && t > 1.1) { wet = true; sfx.sip(); } cam.position.set(1.2, 1.72, -4.35); cam.lookAt(0, 1.45, -3.1); }); g.player.reach = null;
  await ui.fade(true); g.player.pose(null); g.exit(g.street.places.luckysOut.x, 21, Math.PI); ui.bars(true); setTimeout(() => ui.fade(false), 60);
  await g.shot(2.9, (k, t, dt) => { g.player.pos.z = lerp(21, 14.2, k); g.player.pos.x = -8.2 + Math.sin(t * 2.6) * 0.18; g.player.group.rotation.y = Math.PI + Math.cos(t * 2.6) * 0.2; g.player.update(dt, 2.2); cam.position.set(-8.5, 1.05 + k * 0.5, 11.6 - k * 2.4); cam.lookAt(-8.2, 1.4 + (1 - k) * (1 - k) * 2.6, 21); });
  ui.bars(false); g.player.group.rotation.y = -Math.PI / 2 - 0.3; g.camYaw = -Math.PI / 2;
}

// Dinner is at one of two places, drawn once per trip. The other one is open too: walk in and order whenever you like
async function dinner(g) {
  await (g.dinner === 'arroyos' ? arroyos : honorBar)(g); g.after(5, () => g.outside && !g.world && g.control && ui.hint(`Still hungry? ${g.dinner === 'arroyos' ? 'The Honor Bar' : 'Los Arroyos'} is open too. Walk right in`, 6000));
}
async function honorBar(g) {
  const { street } = g, P = street.places; await newTask('Get a chicken sandwich at the Honor Bar'); g.setObjective(P.honorDoor, [{ ...P.honorSteps, r: 2 }]); g.npcs.enabled = true; g.npcs.hazT = 2.5; g.npcs.hazGap = 6;
  g.after(6, () => g.outside && g.npcs.cameo('rob', street.road, g.ps() + 32, 11.2, -1));
  await g.reach(1.15); await honorVisit(g); await finish(g); g.control = true;
}
// Up the steps, through the tower door, a drink from Luke, a word from Andrew, the sandwich, and back out
async function honorVisit(g) {
  const { street, player: pl } = g, H = street.honor, P = street.places; g.control = false; g.setObjective(null); g.npcs.clearHazards(); sfx.door(); const p0 = pl.pos.clone(), w = H.W(0, H.a + 0.35), yaw = H.ry + Math.PI;
  await g.shot(1.15, (k, t, dt) => { H.door.rotation.y = H.ry - smooth(k * 1.8) * 1.5; const s = smooth(clamp((k - 0.35) / 0.65, 0, 1)); pl.pos.set(lerp(p0.x, w[0], s), H.TH, lerp(p0.z, w[1], s)); pl.group.rotation.y = turn(pl.group.rotation.y, yaw, per(dt, 0.2)); pl.update(dt, k > 0.35 ? 1.6 : 0); g.follow(dt); if (k > 0.7) ui.fade(true, 250); });
  const room = makeHonor(), cam = g.camera, tn = room.tender, boss = room.boss, walk = (a, b) => { pl.group.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); return (k, dt) => { pl.pos.lerpVectors(a, b, k); pl.update(dt, 2); }; }; await ui.fade(true, 150); H.door.rotation.y = H.ry; g.enter(room, -8.3, -4.6, Math.PI / 2); ui.bars(true); setTimeout(() => ui.fade(false), 80);
  let step = walk(V3(-8.4, 0, -4.6), V3(-6.3, 0, -2.2)); await g.shot(2.1, (k, t, dt) => { step(k, dt); cam.fov = 58; cam.position.set(2.6 - k * 0.5, 1.72, -1.15 + k * 0.15); cam.lookAt(-6.2, 1.35, -4.9); });
  step = walk(V3(-5.4, 0, -1.5), V3(-0.1, 0, -1.9)); await g.shot(2, (k, t, dt) => { step(k, dt); cam.fov = g.fov + 4; cam.position.set(0.5 - k * 0.3, 1.95, 4.1 - k * 1.3); cam.lookAt(0.2, 1.75, -6); }); pl.pos.set(0.3, 0, -1.7); ui.bars(false);
  const i = await barScene(g, room, { tenderName: 'Luke', greet: 'Evening. Let me guess.', options: [{ label: 'The chicken sandwich' }, { label: 'Chicken sandwich, but casually' }, { label: 'Whatever Oprah’s having' }] }), face = () => { cam.position.set(0.72, 1.74, -2.55); cam.lookAt(-0.12, 1.5, -5); };
  ui.say('Luke', ['Thought so. And to drink?', 'Very casual. Nobody noticed. And to drink?', 'She’s having the chicken sandwich. And to drink?'][i], 60000); pl.group.visible = false; const c = await g.hold(ui.choose(COCKTAILS), face); sfx.clink();
  ui.say('Luke', ['Espresso martini. So, breakfast.', 'Egg white, hard shake. Trust me.', 'Spicy. You’ll feel that one in Carpinteria.'][c], 2600); pl.group.visible = true; const dr = makeCocktail(c); await shaken(g, room, dr);
  // The glass is at your lips when Andrew looks up from the back of the bar
  const top = room.seat.top + 0.345, sip = sipper(g, dr, V3(0, ...LIPS[c]).multiplyScalar(1.25), top); let wet = false; boss.pos.set(1.45, 0.12, -5.55); boss.pose(null); boss.group.rotation.y = -1; const spot = tn.pos.clone();
  await g.shot(1.45, (k, t) => { sip(smooth((t - 0.35) / 0.65), smooth((t - 0.95) / 0.35), t / 0.35); if (!wet && t > 1.1) { wet = true; sfx.sip(); } cam.position.set(1.2, 1.72, -4.35); cam.lookAt(0, 1.45, -3.1); });
  const mad = 'Luke, I thought I fired you! What are you doing here?!', long = Math.max(3.2, spokenTime(mad, 'Andrew') + 0.35), at = Math.atan2(spot.x - boss.pos.x, spot.z - boss.pos.z), hd = tn.bone('head'); ui.say('Andrew', mad, long * 1000); boss.pose('rage'); const b0 = boss.pos.clone();
  tn.after = () => { hd.rotation.y = lerp(0, 1.05, smooth(tn.look || 0)); };
  await g.shot(long, (k, t, dt) => { sip(1, 0.55 - 0.35 * smooth(t / 0.6)); boss.group.rotation.y = at; if (t > long * 0.52 && boss.poseName !== 'point') boss.pose('point'); boss.pos.set(b0.x - smooth(k * 1.6) * 0.45, b0.y + Math.abs(Math.sin(t * 9)) * 0.04 * (1 - k), b0.z + smooth(k * 1.6) * 0.3); tn.look = clamp((t - 0.25) / 0.18, 0, 1); tn.pos.y = Math.max(0, Math.sin(clamp((t - 0.1) / 0.28, 0, 1) * Math.PI)) * 0.09; const z = smooth(t / 0.35); cam.position.set(lerp(-1.02, -0.92, k), 1.78, lerp(-1.72, -1.95, z)); cam.lookAt(0.44, 1.32, -5.2); cam.fov = lerp(g.fov, g.fov - 13, z); cam.rotation.z += Math.sin(t * 46) * 0.006 * Math.max(0, 1 - t / 0.5); });
  // Luke has an answer, but not a job
  tn.look = 1; ui.say('Luke', 'Technically, I’m volunteering.', 2400); boss.pose('cross'); pl.group.visible = false; dr.visible = false; await g.shot(2.3, (k, t) => { tn.look = 1 - smooth((t - 0.5) / 0.4); cam.fov = g.fov - 14; cam.position.set(0.35, 1.7, -2.75); cam.lookAt(0.18, 1.5, -5); });
  sfx.whoosh(); await g.shot(0.75, (k) => { tn.pos.y = -1.5 * smooth(k * 1.15); cam.position.set(0.35, 1.7, -2.75); cam.lookAt(0.18, 1.5 - 0.12 * smooth(k), -5); }); tn.after = null; cam.fov = g.fov;
  // The sandwich comes up from under the bar all by itself
  const s = makeSandwich(); s.scale.setScalar(1.7); room.scene.add(s); pl.reach = null; dr.visible = true; dr.rotation.set(0, 0, 0); dr.position.set(0.46, top, -3.62); let down = false;
  await g.shot(1.7, (k) => { const u = smooth(k / 0.4), q = 1 - (1 - clamp((k - 0.4) / 0.6, 0, 1)) ** 3; if (!down && k > 0.42) { down = true; sfx.setdown(); } s.position.set(0, lerp(0.8, 1.2, u) - 0.075 * smooth((k - 0.36) / 0.12), lerp(-4.42, -3.72, q)); s.rotation.y = -0.6 + q * 0.9; cam.position.set(0.1, 1.78, -2.75); cam.lookAt(0.03, 1.2, -3.78); });
  const over = () => { cam.position.set(0.1, 1.78, -2.75); cam.lookAt(0.03, 1.2, -3.78); }, S = s.userData.slices, CR = ['#e2a552', '#c98238', '#7fae3f']; await fromPlate(g, [[S[2], [[], S[2]]]], CR, over); const boxed = await toGo(g, ui, over); if (!boxed) await fromPlate(g, [[S[1], [[], S[1]]], [S[0], [[], S[0]]]], CR, over); if (boxed) { sfx.paper(); s.visible = false; }
  pl.group.visible = true; pl.pose('stool'); tab(g, 56); ui.say(g.name, `Worth the ${g.T.miles || '9,000'} miles.`, 1900); await g.shot(1.6, () => { cam.position.set(1.2, 1.85, -4.6); cam.lookAt(0, 1.7, -3); });
  await ui.fade(true); pl.pose(null); const d = H.W(0, H.a + 0.9), o = P.honorOut; g.exit(d[0], d[1], H.ry); if (boxed) boxUp(g, 'sandwich'); ui.bars(true); H.door.rotation.y = H.ry - 1.4; setTimeout(() => ui.fade(false), 80); const e = H.W(1.6, 14.2);
  await g.shot(3, (k, t, dt) => { const q = H.W(0, lerp(H.a + 0.9, 9, k)); pl.pos.set(q[0], street.groundY(q[0], q[1]), q[1]); pl.group.rotation.y = H.ry; pl.update(dt, 2); H.door.rotation.y = H.ry - 1.4 * (1 - smooth(k * 2)); cam.position.set(e[0], 1.7 + k * 0.2, e[1]); const l = H.W(0, 3 + k * 5); cam.lookAt(l[0], lerp(5.4, 1.5, smooth(k)), l[1]); });
  pl.pos.set(o.x, 0, o.z); g.camYaw = 1.85; pl.group.rotation.y = 1.85; g.snap = true; ui.bars(false);
}

async function arroyos(g) {
  const { street } = g, P = street.places; await newTask('Order Diego’s Tacos at Los Arroyos'); g.setObjective(P.arroyosDoor, P.arroyosVia); g.npcs.enabled = true; g.npcs.hazT = 2.5; g.npcs.hazGap = 6;
  g.after(6, () => g.outside && g.npcs.cameo('rob', street.road, g.ps() + 32, g.pd() >= 0 ? 11.2 : -11.2, -1)); await g.reach(1.15); await arroyosVisit(g); await finish(g); g.control = true;
}
// Across the patio, a stool at the bar, Diego, Diego's Tacos, and back out into the evening
async function arroyosVisit(g) {
  const { street, player: pl, camera: cam } = g, R = street.arroyos, P = street.places, at = (x, z, y = 0) => { const q = R.W(x, z); return V3(q[0], y, q[1]); }, tall = cam.aspect < 1, mine = g.temp.length; g.control = false; g.setObjective(null); g.npcs.clearHazards(); ui.bars(true);
  { const p0 = pl.pos.clone(), d = at(-6.45, 2.1), c0 = cam.position.clone(), q0 = cam.quaternion.clone(), eye = at(-10.2, tall ? 4.5 : 4.9, 1.75), look = at(-6.6, 1.9, 1.35), l0 = V3(), via = at(-8.6, 2, 1.3), yaw = Math.atan2(d.x - p0.x, d.z - p0.z); let heard = false;
    await g.shot(2.3, (k, t, dt) => { const s = clamp(k * 1.12, 0, 1); pl.pos.lerpVectors(p0, d, s); pl.group.rotation.y = turn(pl.group.rotation.y, s > 0.86 ? R.ry + Math.PI : yaw, per(dt, 0.14)); pl.update(dt, s < 1 ? 2 : 0); R.door.rotation.y = R.ry + smooth((k - 0.34) * 2.4) * 1.45; if (!heard && k > 0.36) { heard = true; sfx.door(); } cam.position.copy(eye); cam.lookAt(tall ? l0.lerpVectors(via, look, smooth(k * 1.2)) : look); const q = cam.quaternion.clone(), e = smooth(t / 0.9); cam.position.lerpVectors(c0, eye, e); cam.quaternion.slerpQuaternions(q0, q, e); if (k > 0.8) ui.fade(true, 260); }); }
  await ui.fade(true, 150); R.door.rotation.y = R.ry; const room = makeArroyosBar(), tn = room.tender, walk = (a, b) => { pl.group.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); return (k, dt) => { pl.pos.lerpVectors(a, b, k); pl.update(dt, 2); }; }; g.enter(room, -2.6, 4.9, Math.PI); setTimeout(() => ui.fade(false), 80);
  let step = walk(V3(-2.65, 0, 5.1), V3(-1.5, 0, 1.6)); await g.shot(2, (k, t, dt) => { step(k, dt); cam.fov = 58; cam.position.set(1.9 - k * 0.5, 1.72, -1.7 + k * 0.2); cam.lookAt(-1.9, 1.35, 4.4); });
  step = walk(V3(-1.3, 0, 1.2), V3(-0.35, 0, -1.7)); await g.shot(1.9, (k, t, dt) => { step(k, dt); cam.fov = g.fov + 2; cam.position.set(0.7 - k * 0.25, 1.95, 4.3 - k * 1.4); cam.lookAt(0.05, 1.62, -6); }); ui.bars(false);
  const i = await barScene(g, room, { tenderName: 'Diego', greet: 'Hola, welcome to Los Arroyos. You look hungry.', options: [{ label: 'Diego’s Tacos' }, { label: 'Diego’s Tacos, extra spicy' }, { label: 'Whatever Diego’s having' }] }), hot = i === 1, line = ['Great choice. I’m Diego.', 'Okay. We’ll call your mother.', 'I’m Diego. I’m having tacos.'][i], T = spokenTime(line, 'Diego');
  tn.pose(null); ui.say('Diego', line, (T + 0.2) * 1000); pl.group.visible = false; await g.shot(T + 0.1, (k) => { cam.fov = g.fov - 10 * smooth(k * 1.4); cam.position.set(0.5, 1.7, -2.5); cam.lookAt(-0.08, 1.52, -5); }); cam.fov = g.fov;
  // Over to the pass. The kitchen has opinions about spicy
  const px = room.px, a0 = tn.pos.clone(), a1 = V3(px - 0.35, 0, -5.8), top = room.seat.top + 0.345, plate = makeTacos(hot), rest = V3(px - 0.2, 1.21, -6.72), B = V3(0.55, 1.78, -2.7), BL = V3(1.75, 1.42, -6.7); plate.scale.setScalar(1.45); room.walk = 1.7; tn.reach = null;
  await g.shot(1.15, (k, t, dt) => { const s = smooth(k); tn.pos.lerpVectors(a0, a1, s); tn.group.rotation.y = turn(tn.group.rotation.y, k < 0.75 ? Math.atan2(a1.x - a0.x, a1.z - a0.z) : Math.PI, per(dt, 0.2)); room.fire = lerp(0.25, 0.5, s); cam.position.copy(B); cam.lookAt(lerp(0.9, BL.x, s), BL.y, lerp(-5.4, BL.z, s)); }); room.walk = 0;
  let boom = false; await g.shot(hot ? 1.9 : 1.5, (k, t, dt) => { const f = smooth((t - 0.25) / 0.18) * (1 - smooth((t - (hot ? 1.35 : 0.95)) / 0.35)); room.fire = 0.4 + f * (hot ? 2.1 : 1.05); if (!boom && t > 0.25) { boom = true; sfx.whoosh(); room.chef.pose(hot ? 'rage' : 'push'); } if (t > (hot ? 1.2 : 0.8) && !plate.parent) { room.scene.add(plate); plate.position.copy(rest); sfx.setdown(); } tn.group.rotation.y = turn(tn.group.rotation.y, Math.PI, per(dt, 0.2)); tn.pos.z = a1.z + f * (hot ? 0.3 : 0.08); cam.position.copy(B); cam.lookAt(BL); cam.rotation.z += Math.sin(t * 40) * 0.005 * f * (hot ? 1.6 : 0.6); }); room.chef.pose('push');
  // Both hands under the plate, back to you, down on the stone and a push
  tn.reach = { L: V3(), R: V3() }; const grip = () => { const y = tn.group.rotation.y, c = Math.cos(y), n = Math.sin(y); tn.reach.L.set(plate.position.x + c * 0.27, plate.position.y - 0.01, plate.position.z - n * 0.27); tn.reach.R.set(plate.position.x - c * 0.27, plate.position.y - 0.01, plate.position.z + n * 0.27); }, front = V3(), b1 = V3(-0.05, 0, AT_BAR); grip();
  await g.shot(0.5, (k, t, dt) => { const s = smooth(k); front.set(tn.pos.x + Math.sin(tn.group.rotation.y) * 0.42, 1.24, tn.pos.z + Math.cos(tn.group.rotation.y) * 0.42); plate.position.lerpVectors(rest, front, s); grip(); room.fire = lerp(0.4, 0.25, k); cam.position.copy(B); cam.lookAt(BL); }); room.walk = 1.6; const b0 = tn.pos.clone();
  await g.shot(1.25, (k, t, dt) => { const s = smooth(k); tn.pos.lerpVectors(b0, b1, s); tn.group.rotation.y = turn(tn.group.rotation.y, k < 0.55 ? Math.atan2(b1.x - b0.x, b1.z - b0.z) : 0, per(dt, 0.17)); front.set(tn.pos.x + Math.sin(tn.group.rotation.y) * 0.42, 1.24, tn.pos.z + Math.cos(tn.group.rotation.y) * 0.42); plate.position.copy(front); plate.rotation.y = tn.group.rotation.y; grip(); cam.position.lerpVectors(B, V3(0.62, 1.8, -2.55), s); cam.lookAt(lerp(BL.x, 0, s), lerp(BL.y, 1.3, s), lerp(BL.z, -4.6, s)); }); room.walk = 0; const f0 = plate.position.clone(); let down = false;
  await g.shot(1.35, (k, t, dt) => { tn.group.rotation.y = turn(tn.group.rotation.y, 0, per(dt, 0.2)); const s = smooth(k / 0.34), q = 1 - (1 - clamp((k - 0.36) / 0.6, 0, 1)) ** 3; plate.position.set(lerp(f0.x, 0, Math.max(s, q)), lerp(f0.y, top, s), lerp(lerp(f0.z, -4.16, s), -3.68, q)); plate.rotation.y = lerp(plate.rotation.y, 0, per(dt, 0.2)); if (!down && k > 0.33) { down = true; sfx.setdown(); } if (tn.reach) { grip(); if (k > 0.55) tn.reach = null; } const e = smooth(k * 1.3); cam.position.set(lerp(0.62, 0.12, e), lerp(1.8, 1.74, e), lerp(-2.55, -2.78, e)); cam.lookAt(lerp(0, 0.02, e), lerp(1.3, 1.14, e), lerp(-4.6, -3.76, e)); });
  await g.shot(0.7, (k) => { cam.position.set(0.12, 1.74 - k * 0.05, -2.78 - k * 0.08); cam.lookAt(0.02, 1.14, -3.76); });
  // The first one goes up to your mouth, three bites, gone
  const taco = plate.userData.tacos[1], big = 1.45 * 1.05, lip = V3(0, 0.05 * big, 0.076 * big), segs = taco.userData.segs; room.scene.attach(taco); const sip = sipper(g, taco, lip, top); let ate = 0;
  await g.shot(2.75, (k, t) => { if (ate < 3 && t > 1.05 + ate * 0.52) { sfx.bite(); segs[ate++].visible = false; lip.z -= 0.052 * big; } const chew = Math.max(0, Math.sin((t - 1.05) / 0.52 * Math.PI * 2)) * (ate && ate < 3 ? 1 : 0); sip(smooth((t - 0.3) / 0.65) * (1 - smooth((t - 2.2) / 0.5) * 0.6) - chew * 0.05, 0, t / 0.32); cam.position.set(1.15, 1.7, -4.25); cam.lookAt(0, 1.46, -3.1); }); taco.visible = false; pl.reach = null;
  if (hot) { // extra spicy
    const breath = mesh([0, 1, 2, 3, 4].flatMap((n) => { const a = n * 1.257, r = n ? 0.035 : 0; return [xf(cone(0.055 - (n ? 0.012 : 0), 0.5 - (n % 2) * 0.12, 5, ['#ff5a06', '#ff8a14', '#f53d00', '#ffb020', '#ff6a0a'][n], 0.05), Math.sin(a) * r, Math.cos(a) * r, 0.26, 0, Math.PI / 2)]; }), MAT_GLOW, false, false), glow = new THREE.PointLight('#ff8a30', 0, 4, 1.5), head = pl.bone('head'); breath.position.set(0, 0.07, 0.14); glow.position.set(0, 0.1, 0.5); head.add(breath, glow); g.temp.push(() => { breath.removeFromParent(); glow.removeFromParent(); }); pl.pose('stool'); let roar = 0;
    await g.shot(2.6, (k, t, dt) => { const f = smooth((t - 0.45) / 0.12) * (1 - smooth((t - 2.05) / 0.3)); if (t > 0.45 + roar * 0.75 && roar < 2) { roar++; sfx.whoosh(); } breath.scale.set(f * (1 + Math.sin(t * 31) * 0.18), f * (1 + Math.cos(t * 27) * 0.18), Math.max(0.01, f * (1.15 + Math.sin(t * 22) * 0.2))); breath.rotation.z = t * 9; glow.intensity = f * 9; head.rotation.x = -0.12 * f + Math.sin(t * 38) * 0.03 * f; cam.position.set(tall ? 2.1 : 1.7, 1.75, -4.1); cam.lookAt(-0.05, 1.5, tall ? -3.12 : -3.35); cam.rotation.z += Math.sin(t * 43) * 0.006 * f; }); breath.removeFromParent(); glow.removeFromParent(); }
  const boxed = await toGo(g, ui, () => { cam.position.set(0.12, 1.69, -2.86); cam.lookAt(0.02, 1.14, -3.76); pl.group.visible = false; }); if (boxed) { sfx.paper(); for (const n of [0, 2]) plate.userData.tacos[n].visible = false; }
  if (!boxed) { pl.group.visible = false; await fromPlate(g, [0, 2].map((n) => { const o = plate.userData.tacos[n], q = o.userData.segs; return [o, [q[0], q[1], q[2]]]; }), ['#efcb7d', '#c43a25', '#7fae3f'], () => { cam.position.set(0.12, 1.69, -2.86); cam.lookAt(0.02, 1.14, -3.76); }); }
  pl.group.visible = true; pl.pose('stool'); tab(g, 24); const end = 'Worth every hour in the middle seat.', E = spokenTime(end, g.name); ui.say(g.name, end, (E + 0.2) * 1000); await g.shot(Math.max(1.8, E), (k) => { cam.position.set(1.15 - k * 0.1, 1.78, -4.45); cam.lookAt(0, 1.62, -3); });
  await ui.fade(true); for (const f of g.temp.splice(mine)) f(); pl.pose(null); const o = P.arroyosOut, w0 = at(-6.4, 2.0), w1 = at(-10.2, 2.6), w2 = V3(o.x, 0, o.z), eye = at(-13.7, 9.2, 2.35); g.exit(w0.x, w0.z, R.ry); if (boxed) boxUp(g, 'tacos'); ui.bars(true); R.door.rotation.y = R.ry + 1.45; setTimeout(() => ui.fade(false), 80);
  await g.shot(3.2, (k, t, dt) => { const s = k * 1.02, h = 0.62; s < h ? pl.pos.lerpVectors(w0, w1, s / h) : pl.pos.lerpVectors(w1, w2, Math.min(1, (s - h) / (1 - h))); const a = s < h ? Math.atan2(w1.x - w0.x, w1.z - w0.z) : Math.atan2(w2.x - w1.x, w2.z - w1.z); pl.group.rotation.y = t < 0.05 ? a : turn(pl.group.rotation.y, a, per(dt, 0.14)); pl.update(dt, 2); R.door.rotation.y = R.ry + 1.45 * (1 - smooth(k * 2)); cam.position.copy(eye); const l = at(lerp(-6.4, -11, smooth(k)), 1.8); cam.lookAt(l.x, lerp(4.6, 1.3, smooth(k * 1.2)), l.z); });
  pl.pos.set(o.x, 0, o.z); g.camYaw = pl.group.rotation.y = o.yaw; g.snap = true; ui.bars(false);
}

// Gene rolls up on whichever side of the road you ate on
const JEANS = '#3a5f94';
async function gene(g) {
  const { player, camera: cam, street } = g, R = street.road, s = g.ps(), at = (a, d, y) => { const q = R.at(a, d); return V3(q.x, y, q.z); };
  g.control = false; ui.bars(true); ui.alert('GREEN JAG. WHITE BEARD. IT’S GENE!'); let stopped, go; const arrived = new Promise((r) => (stopped = r)); const side = g.pd() >= 0 ? 1 : -1, e = g.npcs.geneDrive(R, s + 38 * side, -side, (q, leave) => { go = leave; stopped(); });
  const c = at(s - 2.6 * side, 15.6 * side, 1.95), l = at(s + 1.5 * side, 3 * side, 1.15), c0 = cam.position.clone(), look = V3(); const h = at(s, 2 * side, 0), yaw = Math.atan2(h.x - player.pos.x, h.z - player.pos.z); let k0 = 0;
  const frame = (dt) => { k0 = Math.min(1, k0 + dt * 1.3); const k = smooth(k0); cam.position.lerpVectors(c0, c, k); const car = e.root.position; look.lerp(V3(lerp(l.x, car.x, 0.45), 1.2, lerp(l.z, car.z, 0.45)), look.lengthSq() ? per(dt, 0.12) : 1); cam.lookAt(look); cam.fov = lerp(cam.fov, 44, per(dt, 0.06)); player.group.rotation.y += Math.atan2(Math.sin(yaw - player.group.rotation.y), Math.cos(yaw - player.group.rotation.y)) * per(dt, 0.12); };
  await g.hold(arrived, frame); const b = bubble(e.gene.group, 'I just made some fresh Tre Lune x Lucky jeans. Want some?', { who: 'Gene Montesano', y: 1.9, t: 60 }); const i = await g.hold(ui.choose([{ label: 'Sure' }, { label: 'I’m good' }]), frame); b.t = 0;
  if (i === 0) {
    const p = mesh([xf(box(0.34, 0.16, 0.18, '#3a5f94'), 0, 0.42, 0), xf(box(0.15, 0.7, 0.16, '#3a5f94', 0.1), 0.09, 0, 0, 0, 0, 0.08), xf(box(0.15, 0.7, 0.16, '#3a5f94', 0.1), -0.09, 0, 0, 0, 0, -0.08), xf(box(0.36, 0.04, 0.2, '#c98a55'), 0, 0.5, 0)]); const a = V3(); e.gene.group.getWorldPosition(a); a.y += 1.2; g.scene.add(p); g.temp.push(() => g.scene.remove(p)); sfx.whoosh(); player.pose('push');
    await g.shot(0.85, (k, t, dt) => { frame(dt); const q = player.pos; p.position.set(lerp(a.x, q.x, k), lerp(a.y, 1.5, k) + Math.sin(k * Math.PI) * 2, lerp(a.z, q.z, k)); p.rotation.z += dt * 9; p.rotation.x += dt * 5; });
    g.scene.remove(p); sfx.splat(); player.pose(null); player.recolorPants(JEANS); g.jeans = true; g.stow('jeans'); ui.alert('FREE JEANS. PERFECT FIT.'); bubble(e.gene.group, 'Looks better on you than the mannequin!', { who: 'Gene Montesano', y: 1.9, t: 3 });
  } else bubble(e.gene.group, 'Suit yourself, kid.', { who: 'Gene Montesano', y: 1.9, t: 3 });
  await g.shot(1.6, (k, t, dt) => frame(dt)); go(); sfx.honk(); await g.shot(1, (k, t, dt) => frame(dt)); ui.bars(false); g.camYaw = 1.85; g.camPitch = 0.2; g.lookAtV = look.clone(); g.control = true;
}

async function vault(g) {
  const { street, player } = g, P = street.places; g.control = true; await newTask('Check inventory at the Baja Vault'); g.setObjective(P.vaultGate, [...P.alley, ...P.through]);
  g.npcs.hazT = 16; g.npcs.hazGap = 0; g.after(0.5, () => g.outside && g.npcs.cameo('ellen', street.circle, street.circle.length - 66, 5.9, 1));
  if (!street.plaza.tunnel(player.pos.x, player.pos.z)) { await g.reach(1.7); ui.cancelChoice(); g.control = false; g.npcs.clearHazards(); sfx.door(); await g.shot(0.5, () => g.follow(0.016)); g.control = true; } ui.hint('Down the side passage, past the bins', 3500); g.setObjective(P.vaultDoor); await g.reach(1.15); ui.hint('', 1); await vaultVisit(g); await finish(g); g.control = true;
}
async function vaultVisit(g) {
  const { street, player, camera: cam } = g, P = street.places, mine = g.temp.length; g.npcs.clearHazards();
  g.control = false; g.setObjective(null); player.group.visible = false; const c0 = cam.position.clone(), q0 = cam.quaternion.clone(), D = street.plaza.vaultDoorAt, eye = V3(D.x + 1.9, 1.5, D.z - 0.05), at = V3(D.x - 1, 1.2, D.z); cam.position.copy(eye); cam.lookAt(at); const q1 = cam.quaternion.clone();
  // Walk up, a moment to see the monogram catch the light, then in
  await g.shot(0.9, (k) => { cam.position.lerpVectors(c0, eye, smooth(k)); cam.quaternion.slerpQuaternions(q0, q1, smooth(k)); }); await g.shot(0.9, (k) => { cam.position.set(eye.x, eye.y, eye.z + Math.sin(k * Math.PI) * 0.05); cam.lookAt(at); }); sfx.door(); await g.shot(1.1, (k) => { street.vaultDoor.rotation.y = -smooth(k) * 1.45; cam.position.set(eye.x - k * 0.9, 1.5, eye.z); cam.lookAt(at); if (k > 0.75) ui.fade(true, 200); });
  // Inside: a pop-up shop. Pick up a cap, look it over, wear it home. The card links to the real one
  const room = makeVault(), tall = cam.aspect < 1, { girl } = room, say = (text, t) => bubble(girl.group, text, { who: 'Baja girl', y: 1.62, t }), look = V3(0, 0, 0); let T = 0, worn = -1; g.world = room; cam.fov = tall ? 72 : 57; g.temp.push(() => ui.shop(null));
  // Look around a little. The mouse or trackpad tilts the view; arrows, WASD, the joystick or a drag take it further. Let go and it settles back
  const { input: I } = g, aim = { x: 0, y: 0, vx: 0, vy: 0, dx: 0, dy: 0, idle: 0 }, UP = V3(0, 1, 0), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), cv = document.querySelector('#c'), box = document.querySelector('#choices'); let open = false, over = -1, tapped = -1, ptr = null; I.lookX = I.lookY = 0; document.body.classList.add('peek');
  const peek = (dt) => {
    const C = I.cursor, mouse = C.on && !I.touch, mx = mouse ? clamp(C.x / innerWidth * 2 - 1, -1, 1) : 0, my = mouse ? clamp(C.y / innerHeight * 2 - 1, -1, 1) : 0; if (I.lookX || I.lookY) { aim.idle = 0; aim.dx = clamp(aim.dx - I.lookX * 0.003, -0.5, 0.5); aim.dy = clamp(aim.dy - I.lookY * 0.0024, -0.24, 0.24); I.lookX = I.lookY = 0; } else if ((aim.idle += dt) > 1.4) { const f = Math.exp(-dt * 1.6); aim.dx *= f; aim.dy *= f; }
    const tx = clamp(-mx * 0.3 - I.x * 0.5 + aim.dx, -0.56, 0.56), ty = clamp(-my * 0.15 + I.y * 0.25 + aim.dy, -0.27, 0.27), w = 7; aim.vx += ((tx - aim.x) * w * w - aim.vx * 2 * w) * dt; aim.vy += ((ty - aim.y) * w * w - aim.vy * 2 * w) * dt; aim.x += aim.vx * dt; aim.y += aim.vy * dt;
  };
  const capAt = (x, y) => { ndc.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(ndc, cam); return room.under(ray.ray); }, btn = (i) => SHOP.caps.findIndex((o) => o.kind === room.kinds[i]), choose = (i) => box.children[btn(i)]?.click();
  const point = () => { if (!open) return; const C = I.cursor; if (over >= 0) room.lift(over); else if (I.touch) room.lift(tapped); else { const i = C.on && document.elementFromPoint(C.x, C.y) === cv ? capAt(C.x, C.y) : -1; room.lift(i); cv.style.cursor = i >= 0 ? 'pointer' : ''; } };
  { const on = (el, k, f) => { el.addEventListener(k, f); g.temp.push(() => el.removeEventListener(k, f)); }, which = (e) => { const i = [...box.children].indexOf(e.target.closest?.('button')); over = i >= 0 && SHOP.caps[i] ? room.kinds.indexOf(SHOP.caps[i].kind) : -1; };
    on(box, 'pointerover', (e) => { if (e.pointerType === 'mouse') which(e); }); on(box, 'pointerout', () => { over = -1; }); on(box, 'focusin', (e) => { if (e.target.matches(':focus-visible')) which(e); }); on(box, 'focusout', () => { over = -1; });
    on(cv, 'pointerdown', (e) => { ptr = [e.clientX, e.clientY]; }); on(cv, 'pointerup', (e) => { if (!open || !ptr || Math.hypot(e.clientX - ptr[0], e.clientY - ptr[1]) > 12) return; const i = capAt(e.clientX, e.clientY); if (e.pointerType === 'mouse' || (i >= 0 && i === tapped)) { if (i >= 0) choose(i); } else tapped = i; }); g.temp.push(() => { document.body.classList.remove('peek'); cv.style.cursor = ''; }); }
  // One slow look across the room, then the camera rests, so the weave and fringe don't shimmer. A narrow phone keeps panning to fit all three caps in
  const frame = (dt) => { T += dt; const s = tall ? Math.sin(T * 0.36 - 0.5) : -0.5 + 0.62 * smooth(clamp(T / 6, 0, 1)); cam.position.set(0.12 + s * (tall ? 0.3 : 0.42), 1.52, 3.14 - 0.12 * smooth(clamp(T / 6, 0, 1))); cam.lookAt(look.set(0.14 + s * (tall ? 0.62 : 0.3), tall ? 0.98 : 1.03, -0.4)); }, pan = (dt) => { peek(dt); point(); frame(tall ? dt * Math.max(0, 1 - Math.hypot(aim.x, aim.y) * 6) : dt); cam.rotateOnWorldAxis(UP, aim.x); cam.rotateX(aim.y); }, stroll = (s) => g.shot(s, (k, t, dt) => pan(dt));
  // On a phone held sideways her bubble would cover the cap, so while the card is up she only says it out loud
  const chat = (text, t) => (innerHeight < 480 ? speak('Baja girl', text) : say(text, t));
  pan(0); girl.pose('loungewave'); await ui.fade(false, 500); const HI = 'Hello there, you found the secret Baja Montecito Vault. Can I offer you a cap?', hi = spokenTime(HI, 'Baja girl'); let met = false; say(HI, hi + 0.2); g.after(hi * 0.6, () => { if (!met) girl.pose('loungegive'); }); g.after(hi + 0.4, () => { if (!met) say(`Three caps, ${SHOP.off}% off for friends and family. You look like family.`, 60); });
  ui.hint(I.touch ? 'Drag to look around. Tap a cap to lift it' : 'Move the mouse to look around. Click a cap to try it on', 5200); await stroll(hi * 0.62);
  for (;;) {
    const c = await g.hold(ui.choose([...SHOP.caps.map((o) => ({ label: `${o.short} $${o.price}` })), { label: worn < 0 ? 'Just looking' : 'Head out' }]), (dt) => { open = true; pan(dt); }); open = false; met = true; over = tapped = -1; cv.style.cursor = ''; ui.hint('', 1); clearBubbles(); ui.shop(null); if (!SHOP.caps[c]) { room.lift(-1); break; }
    const o = SHOP.caps[c], slot = room.kinds.indexOf(o.kind), hat = room.heroes[slot], { home, ry: h0 } = room.caps[slot], from = hat.position.clone(), qa = cam.quaternion.clone(); room.take(slot); document.body.classList.remove('peek'); girl.pose('lounge'); frame(0);
    const cp = cam.position.clone(), cq = cam.quaternion.clone(), fw = V3(0, 0, -1).applyQuaternion(cq), up = V3(0, 1, 0).applyQuaternion(cq), hold = cp.clone().addScaledVector(fw, tall ? 0.98 : 0.8).addScaledVector(up, tall ? 0 : innerHeight < 480 ? 0.0 : -0.07), yaw = Math.atan2(-fw.x, -fw.z), stay = () => { cam.position.copy(cp); cam.quaternion.copy(cq); };
    const light = new THREE.PointLight('#fff1dc', 1.5, 2.2, 1.4); light.position.copy(cp).addScaledVector(up, 0.42).addScaledVector(fw, 0.1); room.scene.add(light); sfx.pop(); let spin = 0; hat.rotation.order = 'YXZ';
    // Front first, then a slow turn past the script, the clasp and the other side
    const turn = (dt) => { spin += dt; const q = Math.max(0, spin - 1.6) * 0.62; stay(); hat.position.copy(hold); hat.position.y += Math.sin(spin * 1.6) * 0.006; hat.rotation.set(0.2, yaw + q - Math.sin(q) * 0.55, 0); };
    await g.shot(0.75, (k) => { const s = smooth(k); stay(); cam.quaternion.slerpQuaternions(qa, cq, s); hat.position.lerpVectors(from, hold, s); hat.position.y += Math.sin(s * Math.PI) * 0.12; hat.rotation.set(0.2 * s, lerp(h0, yaw, s), 0); });
    ui.shop(o); chat(o.line, 4); const take = await g.hold(ui.choose([{ label: 'I’ll take it' }, { label: 'Put it back' }]), turn); clearBubbles(); const deal = (p) => Math.round(p * (1 - SHOP.off / 100));
    if (take === 0 && g.money.buy(deal(o.price), { story: step?.id === 'vault' && worn < 0, least: deal(Math.min(...SHOP.caps.map((q) => q.price))) })) {
      sfx.coin(); const r0 = hat.rotation.y % (Math.PI * 2), p0 = hat.position.clone(), top = cp.clone().addScaledVector(up, 0.26).addScaledVector(fw, 0.02), r1 = yaw + Math.PI + (r0 - yaw > Math.PI ? Math.PI * 2 : 0);
      await g.shot(0.75, (k) => { stay(); const s = smooth(k); hat.position.lerpVectors(p0, top, s); hat.position.addScaledVector(up, Math.sin(s * Math.PI) * 0.16); hat.rotation.set(0.2 * (1 - s), lerp(r0, r1, s), 0); });
      sfx.snap(); worn = c; g.giveHat(o.kind); g.bill.visible = true; hat.position.copy(home); hat.rotation.set(0, h0, 0); room.scene.remove(light); girl.pose('loungewave'); chat('Suits you. Tell no one where you got it.', 5); await g.shot(1.3, (k, t) => { stay(); cam.rotateX(Math.sin(t * 4) * 0.02 * (1 - k)); }); girl.pose('lounge'); ui.shop(o);
    } else { ui.shop(null); const p0 = hat.position.clone(), r0 = hat.rotation.y; sfx.pop(); await g.shot(0.6, (k) => { const s = smooth(k); stay(); hat.position.lerpVectors(p0, home, s); hat.position.y += Math.sin(s * Math.PI) * 0.12; hat.rotation.set(0.2 * (1 - s), lerp(r0, h0 + Math.round((r0 - h0) / (Math.PI * 2)) * Math.PI * 2, s), 0); }); hat.rotation.set(0, h0, 0); room.scene.remove(light); sfx.setcap(); }
    room.take(-1); document.body.classList.add('peek'); Object.assign(aim, { x: 0, y: 0, vx: 0, vy: 0, dx: 0, dy: 0 }); I.lookX = I.lookY = 0; const p1 = cam.position.clone(), q1 = cam.quaternion.clone(); await g.shot(0.4, (k, t, dt) => { pan(dt); cam.position.lerpVectors(p1, cam.position.clone(), smooth(k)); cam.quaternion.slerpQuaternions(q1, cam.quaternion.clone(), smooth(k)); });
  }
  if (worn < 0) { girl.pose('loungegive'); say('Just looking. Sure. That’s what the last guy said.', 2.4); await stroll(2.2); }
  for (const f of g.temp.splice(mine)) f(); await ui.fade(true); clearBubbles(); g.world = null; street.vaultDoor.rotation.y = 0; player.pos.set(P.vaultDoor.x + 1.9, 0, P.vaultDoor.z); player.group.rotation.y = g.camYaw = Math.PI / 2; player.group.visible = true; if (worn >= 0) g.setView(true); await ui.fade(false);
  if (worn >= 0) { ui.hint(g.input.touch ? 'Tap the eye to switch views' : 'Press V to switch views', 5000); g.after(5, () => g.setView(false)); }
}

// ---------- A small tragedy on the sidewalk ----------
async function iceCream(g) {
  const { street, player: pl, camera: cam } = g, R = street.road, s0 = street.near(-43), k = makeKid(), q = R.at(s0, 11.9), f = R.at(s0 - 0.75, 11.1), V = (v, y = 0) => V3(v.x, y, v.z); g.scene.add(k.group, k.splat); k.group.position.set(q.x, 0, q.z); k.splat.position.set(f.x, 0, f.z); k.group.rotation.y = Math.atan2(f.x - q.x, f.z - q.z);
  let away = 0, cryT = 0; const tick = (dt) => { k.update(dt, away ? 5.5 : 0); const d = Math.hypot(pl.pos.x - q.x, pl.pos.z - q.z); cryT -= dt; if (!k.happy && g.outside && d < 22 && cryT < 0) { cryT = 4.5; if (g.control) bubble(k.group, ['Waaaah! My ice cream!', 'It was strawberry!', 'It was fourteen dollars!'][(k.n = (k.n ?? -1) + 1) % 3], { who: 'Hudson', y: 1.4, t: 3 }); } if (away) { away += dt; k.group.position.x += Math.sin(k.group.rotation.y) * 5.5 * dt; k.group.position.z += Math.cos(k.group.rotation.y) * 5.5 * dt; if (away > 7) bye(); } }, bye = () => { g.everyFrame.delete(tick); g.scene.remove(k.group, k.splat); }; g.everyFrame.add(tick); g.temp.push(bye);
  g.control = true; g.npcs.enabled = true; g.npcs.hazT = 9; await newTask('Rescue the fallen ice cream'); g.setObjective({ x: f.x, z: f.z }, []); await g.reach(1.5);
  g.control = false; g.setObjective(null); g.npcs.clearHazards(); ui.bars(true); const p0 = pl.pos.clone(), y0 = pl.group.rotation.y, c0 = cam.position.clone(), st = R.at(s0 - 1.45, 11.0), turn = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t, face = Math.atan2(q.x - st.x, q.z - st.z), tall = cam.aspect < 1, side = R.at(s0 - 0.9, tall ? 7.1 : 7.9), look = V3((q.x + st.x) / 2, 0.95, (q.z + st.z) / 2), lk = V3();
  const shotA = (t = 1, y = 1.35, z = 1) => { cam.position.lerpVectors(c0, V3(lerp(look.x, side.x, z), y, lerp(look.z, side.z, z)), t); lk.lerpVectors(V3(pl.pos.x, 1.3, pl.pos.z), look, t); cam.lookAt(lk); cam.fov = lerp(cam.fov, tall ? 76 : 50, 0.1); };
  await g.shot(0.9, (t, _, dt) => { const e = smooth(t); pl.pos.set(lerp(p0.x, st.x, e), 0, lerp(p0.z, st.z, e)); pl.group.rotation.y = turn(y0, face, e); pl.update(dt, 1.6 * (1 - t)); shotA(e); });
  // Kneel, scoop it up, dust it off
  pl.pose('kneel'); await g.shot(0.75, (t, _, dt) => { pl.update(dt, 0); shotA(1, 1.2); }); const cone = makeCone(), hand = pl.bone('foreR'), a = V(f, 0.12), b = V3(); k.cone.visible = false; g.scene.add(cone); g.temp.push(() => cone.removeFromParent()); sfx.pop();
  await g.shot(0.55, (t, _, dt) => { pl.update(dt, 0); hand.getWorldPosition(b); b.y -= 0.12; cone.position.lerpVectors(a, b, smooth(t)); cone.position.y += Math.sin(t * Math.PI) * 0.25; cone.rotation.y = t * 7; shotA(1, 1.2); });
  hand.add(cone); cone.position.set(0, -0.32, 0.09); cone.rotation.set(1.3, 0, 0); pl.pose('give'); bubble(pl.group, 'Good as new. This sidewalk gets washed twice a day.', { who: g.first, y: 2.05, t: 3 }); await g.shot(2.5, (t, _, dt) => { pl.update(dt, 0); shotA(1, 1.25); });
  // Hand it over, pat on the head
  k.cheer(); k.who.pose('hold'); k.who.bone('foreR').add(cone); cone.scale.setScalar(1.35); cone.position.set(0, -0.36, 0.1); sfx.clink(); pl.pose('pat'); const step2 = V3(lerp(st.x, q.x, 0.62), 0, lerp(st.z, q.z, 0.62)), s1 = pl.pos.clone(); let tapT = 0;
  await g.shot(1.9, (t, _, dt) => { pl.pos.lerpVectors(s1, step2, smooth(t * 3)); pl.update(dt, 0); tapT -= dt; if (t > 0.25 && tapT < 0) { tapT = 0.35; sfx.step(); } k.group.position.y = -Math.abs(Math.sin(t * 17)) * 0.015; shotA(1, 1.3, 0.8); });
  // The smile
  bubble(k.group, `Thank you, ${g.fem ? 'lady' : 'mister'}!`, { who: 'Hudson', y: 1.4, t: 2 }); const kf = k.group.rotation.y, cs = R.at(s0 + 0.55, 10.4), ca = Math.atan2(cs.x - q.x, cs.z - q.z), hd = Math.atan2(Math.sin(ca - kf), Math.cos(ca - kf)), near = V3(q.x + Math.sin(ca) * 1.45, 1.1, q.z + Math.cos(ca) * 1.45), c1 = cam.position.clone(); pl.pose(null);
  await g.shot(1.9, (t, _, dt) => { pl.update(dt, 0); cam.position.lerpVectors(c1, near, smooth(t * 2.2)); cam.fov = lerp(cam.fov, 50, 0.08); cam.lookAt(q.x, lerp(0.95, 0.98, t), q.z); k.who.bone('head').rotation.y = clamp(hd, -0.9, 0.9) * smooth(t * 2.5); });
  k.who.pose('cheer'); const run2 = R.at(s0 + 30, 11.9), away0 = Math.atan2(run2.x - q.x, run2.z - q.z), wide = R.at(s0 - 4.6, 10.2), c2 = cam.position.clone(); sfx.whoosh(); away = 0.01; await g.shot(1.7, (t, _, dt) => { k.group.rotation.y = turn(kf, away0, smooth(t * 5)); pl.group.rotation.y = turn(face, away0, smooth(t * 2)); pl.pose(t > 0.3 ? 'wave' : null); pl.update(dt, 0); cam.position.lerpVectors(c2, V(wide, 1.9), smooth(t * 1.6)); cam.lookAt(lerp(q.x, k.group.position.x, 0.8), 1, lerp(q.z, k.group.position.z, 0.8)); });
  pl.pose(null); ui.bars(false); g.temp.length = 0; g.camYaw = pl.group.rotation.y; g.control = true; await finish(g);
}

// ---------- Honor Market ----------
const BAG = 12; export const GOODS = [{ label: 'Porcelain poodle', price: '$340', cost: 340, make: () => dogStatue('poodle'), line: 'Great choice. He’s from Portugal. He doesn’t like children.' }, { label: '“Beige: A Life”', price: '$195', cost: 195, make: () => fancyBook('BEIGE\nA LIFE', '#cdb491', '#3b2d20'), line: 'Stunning. Nobody has ever opened one.' }, { label: 'Mini Porsche', price: '$1,250', cost: 1250, make: () => miniPorsche('#d3241d'), line: 'Smart. It’s the only one you can park on this street.' }, { label: 'Groceries', price: '$94', cost: 94, make: () => groceries(), line: 'Six strawberries, oat milk and an egg with a name. You’re basically a farmer.' }];
const PACK = [[[0, 0.35, 0], 0.64], [[Math.PI / 2, 0, 0], 0.95], [[Math.PI / 2, Math.PI, 0], 0.72], [[0, 0, 0], 0.95]]; // how each one sits in the bag: turn, size
// One of them in its Honor Market bag, in your hand
export function holdGood(g, i) { const tote = makeTote(), it = GOODS[i].make(), at = tote.fit(it, ...PACK[i]); tote.put(it, at); tote.open(1); carryBag(g, tote); g.bag = i; }
// Back from a break: everything you had on you
export function dress(g, o) {
  g.closet = o.closet || null; g.larder = o.larder || []; g.togo = o.togo || []; if (o.hat) g.giveHat(o.hat); if (o.jeans) { g.player.recolorPants(JEANS); g.jeans = true; g.stow('jeans'); } if (o.shirt) ownFaherty(g, o.shirt); g.signed = !!o.signed; g.apples = o.apples; g.egg = o.egg || null; g.metGene = !!o.gene;
  if (GOODS[o.bag]) holdGood(g, o.bag);
  const L = o.leather; if (L) { if (L.belt) wear(g, 'belt'); if (L.R) wear(g, L.R, 'R'); if (L.L) wear(g, L.L, 'L'); } if (g.togo.length) carryTogo(g); if (TOPS[g.closet?.on]?.on) dressAs(g, g.closet.on); if (o.board) ownFaherty(g, 'board'); g.fahertyDone = !!o.faherty;
}
// Wait for something to be true, checked every frame
const when = (g, fn) => { const r = run; return new Promise((res) => { const f = () => { if (r !== run) return g.everyFrame.delete(f); const v = fn(); if (v) { g.everyFrame.delete(f); res(v); } }; g.everyFrame.add(f); }); };
// The doors are open, so just walk on through. The first room was already built for the view through them
async function intoMarket(g) {
  const { player: pl } = g, D = g.street.plaza.doorway, p0 = pl.pos.clone(), yaw = Math.atan2(D.x - p0.x, D.z - p0.z); ui.fade(true, 420); await g.shot(0.45, (k, t, dt) => { pl.pos.set(lerp(p0.x, D.x, k * 0.8), p0.y, lerp(p0.z, D.z, k * 0.8)); pl.group.rotation.y = turn(pl.group.rotation.y, yaw, per(dt, 0.25)); pl.update(dt, 2.4); g.follow(dt); });
  const room = g.shop || makeMarket(); g.shop = null; room.place = 'market'; g.enter(room, 0.2, 6.1, Math.PI); sfx.shopbell(); await ui.fade(false); return room;
}
async function market(g) {
  const { street, player: pl } = g, P = street.places, d = Math.min(...[P.honorOut, P.arroyosOut].map((o) => Math.hypot(pl.pos.x - o.x, pl.pos.z - o.z))); if (!g.metGene && d < 9 && !g.skipped.has('gene')) { // Gene needs an open curb to pull up to, so only right after dinner, and not if you skipped it
    await gene(g); g.metGene = true; }
  g.control = true; await newTask('Buy something tasteful at Honor Market'); g.setObjective(P.marketDoor, P.alley); await g.reach(1.25); await marketVisit(g); await finish(g); g.control = true;
}
// free: you wandered in on your own, so you can also just look around and walk back out
async function marketVisit(g, free) {
  const { street, player: pl, camera: cam } = g, P = street.places; g.control = false; g.setObjective(null); g.npcs.clearHazards(); const room = await intoMarket(g), leave = async () => { await ui.fade(true); ui.bars(false); g.exit(P.marketOut.x, P.marketOut.z, P.marketOut.yaw); await ui.fade(false); };
  g.control = true;
  for (;;) {
    if (!free) { ui.hint('Browse. Try not to breathe on anything.', 3500); g.setObjective(room.spot); await g.reach(0.8); }
    else { ui.hint('Shop at the marble table, or walk back out the red doors', 4500); let far = false; const go = await when(g, () => { const p = pl.pos, d = Math.hypot(p.x - room.spot.x, p.z - room.spot.z); if (d > 1.5 || !g.shopped) far = true; return p.z > 6.45 ? 'out' : far && d < 0.8 ? 'buy' : null; }); if (go === 'out') { ui.hint('', 1); g.control = false; return leave(); } g.shopped = true; }
    ui.hint('', 1); g.control = false; g.setObjective(null); if (await shopTable(g, room, free)) return leave(); g.control = true; g.camYaw = pl.group.rotation.y = 0; g.snap = true;
  }
}
// One round at the table. True once something's in the bag
async function shopTable(g, room, free) {
  const { player: pl, camera: cam } = g;
  const c0 = cam.position.clone(), q0 = cam.quaternion.clone(), r0 = pl.group.rotation.y, p0 = pl.pos.clone(), tall = cam.aspect < 1, A = V3(tall ? -0.55 : -0.3, 1.88, 1.5), L = V3(1.7, tall ? 0.8 : 0.98, 1.5), aim = () => { cam.position.copy(A); cam.lookAt(L); cam.fov = tall ? 77 : 52; }; ui.bars(true);
  await g.shot(0.9, (k, t, dt) => { const s = smooth(k); pl.pos.set(lerp(p0.x, 0.45, s), 0, lerp(p0.z, 2.75, s)); pl.group.rotation.y = r0 + Math.atan2(Math.sin(1.9 - r0), Math.cos(1.9 - r0)) * s; pl.update(dt, 1); aim(); const q1 = cam.quaternion.clone(); cam.position.lerpVectors(c0, A, s); cam.quaternion.slerpQuaternions(q0, q1, s); });
  room.clerk.pose('wave'); ui.say('Margaux', 'Hiii. Everything on this table is a necessity.', 60000); const i = await g.hold(ui.choose([...GOODS.map((o) => ({ label: `${o.label} ${o.price}` })), ...(free ? [{ label: 'Just looking' }] : [])]), aim), it = GOODS[i]; room.clerk.pose('hold');
  if (!it) { ui.say('', '', 1); ui.bars(false); return false; }
  // It floats up for inspection, gets rung up, and goes in the bag
  const obj = room.hero[i], from = obj.position.clone(), up = V3(0.62, 1.52, 1.5), ry = obj.rotation.y; sfx.pop(); ui.say('Margaux', it.line, 3400); await g.shot(3.2, (k, t) => { const s = smooth(k * 3); obj.position.lerpVectors(from, up, s); obj.rotation.set(i === 1 ? 1.05 * s : 0, ry + t * (i === 1 ? 0 : 2.1), 0); if (i === 1) obj.rotation.set(1.1 * s, lerp(ry, -Math.PI / 2, s), 0, 'YXZ'); aim(); });
  if (!g.money.buy(it.cost + BAG, { story: !free, least: 195 + BAG })) { const p1 = obj.position.clone(), e1 = obj.rotation.clone(); await g.shot(0.6, (k) => { const s = smooth(k); obj.position.lerpVectors(p1, from, s); obj.rotation.set(e1.x * (1 - s), lerp(e1.y, ry, s), 0, e1.order); aim(); }); obj.position.copy(from); obj.rotation.set(0, ry, 0, 'XYZ'); sfx.setdown(); ui.bars(false); return false; } // back on the table
  sfx.coin(); ui.say('Margaux', `That’s ${it.price}. The bag is another twelve.`, 2700);
  // A flat bag drops onto the empty spot and pops open, then the thing you bought is lowered in, right way round, with its top showing
  const tote = makeTote(), stand = V3(1.42, 1 + tote.H, from.z), s0 = obj.scale.x, e0 = obj.rotation.clone(), q0b = obj.quaternion.clone(), [rot, size] = PACK[i], keep = [obj.position.clone(), s0], at = tote.fit(obj, rot, size); obj.position.copy(keep[0]); obj.rotation.copy(e0); obj.scale.setScalar(s0);
  tote.rotation.y = -Math.PI / 2; tote.open(0); room.scene.add(tote); const face = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), -Math.PI / 2), q1b = face.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot))), home = V3(stand.x - at.z, 1 + at.y, stand.z + at.x); let pop = false;
  await g.shot(0.7, (k) => { tote.position.set(stand.x, stand.y + (1 - Math.min(1, k * 2.4)) ** 2 * 0.5, stand.z); const o = clamp((k - 0.4) / 0.45, 0, 1); if (o > 0 && !pop) { pop = true; sfx.paper(); } tote.open(1 - (1 - o) ** 3 + Math.sin(o * Math.PI) * 0.12); aim(); }); tote.open(1);
  await g.shot(1.5, (k) => { const a = smooth(k / 0.5), b = smooth((k - 0.5) / 0.4), over = home.y + 0.42; obj.position.set(lerp(up.x, home.x, a), lerp(up.y, over, a) + (home.y - over) * b, lerp(up.z, home.z, a)); obj.quaternion.slerpQuaternions(q0b, q1b, a); obj.scale.setScalar(lerp(s0, size, a)); if (b > 0.1 && pop) { pop = false; sfx.rustle(); } tote.body.scale.y = 1 - Math.sin(clamp((k - 0.86) / 0.14, 0, 1) * Math.PI) * 0.035; aim(); });
  tote.body.scale.y = 1; obj.quaternion.setFromEuler(new THREE.Euler(...rot)); tote.put(obj, at); await g.shot(0.55, (k) => { tote.grip(smooth(k)); aim(); });
  sfx.snap(); carryBag(g, tote); g.bag = i; ui.say(g.name, 'It’s an investment.', 1800); await g.shot(2.2, (k, t, dt) => { pl.group.rotation.y = lerp(1.9, -0.75, smooth(k * 2.4)); pl.update(dt, 0); cam.position.set(-0.95, 1.5, 4.75); cam.lookAt(0.4, 1.02, 2.75); });
  return true;
}

// ---------- The running order. Add a task by adding a line. ----------
// rest: later tasks that are really more of this one, so skipping it skips them too. out: where you end up if you skip while inside somewhere or mid-scene. stay: the next task picks up from the same black screen.
const outAt = (f) => (g) => { const p = f(g.street.places); g.exit(p.x, p.z, p.yaw ?? -Math.PI / 2); };
const byLuckys = outAt((P) => ({ x: P.luckysOut.x, z: 13 }));
const STEPS = [
  { id: 'enter', run: enterLuckys, rest: ['drink'], out: byLuckys, start: (P) => P.playerStart },
  { id: 'drink', run: drink, out: byLuckys, start: (P) => P.luckysOut },
  { id: 'icecream', run: iceCream, out: () => {}, start: (P) => P.luckysOut },
  { id: 'honor', run: dinner, rest: ['gene'], out: (g) => outAt((P) => (g.dinner === 'arroyos' ? P.arroyosOut : { ...P.honorOut, yaw: 1.85 }))(g), start: (P) => P.luckysOut },
  { id: 'market', run: market, out: outAt((P) => P.marketOut), start: (P) => P.honorOut },
  { id: 'vault', run: vault, out: outAt((P) => ({ ...P.vaultGate, yaw: Math.PI / 2 })), start: (P) => P.marketOut },
  { id: 'road', run: seeRoad, need: (g) => !g.roadwork.state.done, out: () => {}, start: (P) => P.vaultGate },
  { id: 'house', run: house, rest: ['buy'], out: outAt((P) => P.officeOut), start: (P) => P.alley[0] },
  { id: 'faherty', run: faherty, out: outAt((P) => P.fahertyOut), start: (P) => P.fahertyStart },
  { id: 'buy', run: saveUp, need: (g) => !g.money.homes.length, out: outAt((P) => P.officeOut), start: (P) => P.officeOut },
  { id: 'home', run: goHome, need: (g) => g.money.homes.length, out: (g) => { const o = SPOTS[g.money.homes.at(-1)].out; g.exit(o.x, o.z, o.yaw); }, start: (P) => P.officeOut },
];

// back: the saved trip, when you're picking one up again
export async function runTasks(g, from = 0, back) {
  let list = STEPS.slice(from);
  if (back) { // Trips saved before Faherty or the homes opened pick those up as their next stops
    const n = Math.max(0, STEPS.findIndex((s) => s.id === back.step)), old = !back.money, done = back.step === 'roam', add = [done && !back.faherty && 'faherty', ...(old && done ? ['house', 'buy', 'home'] : []), old && back.step === 'faherty' && 'house'];
    list = STEPS.filter((s, i) => (!done && i >= n) || add.includes(s.id)); g.npcs.enabled = done || n > 1; g.back = list[0]?.id === back.step || !list.length ? back : null;
  } g.dinner = new URLSearchParams(location.search).get('dinner') || back?.dinner || (Math.random() < 0.5 ? 'arroyos' : 'honor');
  g.skipped = new Set(back?.skipped); const O = g.street.places; g.temp = []; card.querySelector('#nexttask').onclick = (e) => { e.currentTarget.blur(); skip(g); }; addEventListener('keydown', (e) => { if (e.code === 'KeyX' && !e.repeat) skip(g); });
  if (back) g.control = true; else if (from) { const p = STEPS[from].start(O); g.player.pos.set(p.x, 0, p.z); g.control = true; } // ?skip=2&task=1..6 jumps ahead for testing
  else { ui.stamp('Saturday, 5pm – Montecito', `${g.name}, from ${g.T.city}`); await pause(1500); ui.hint(g.input.touch ? 'Joystick to walk, orange button to jump' : 'WASD to walk, Shift to run, Space to jump, move the mouse to look around', 6500); g.after(10, () => ui.hint(g.input.touch ? 'Tap a text box to hide it' : 'Esc opens the menu and brings the cursor back', 4500)); }
  // Every door you can go through stays open, any time you feel like it. A task that's on its way to one gets there first
  const HS = g.street.stores.homer, SP = g.street.stores.spots, homer = { out: { x: SP.homerOut[0], z: SP.homerOut[1], yaw: SP.homerRy }, run: () => homerVisit(own(g), ui) };
  const valet = (g.valet = createValet(g)), pumps = (g.pumps = createPumps(g)), CD = g.street.local.cadario;
  g.visit = (run, ...a) => { const p = g.player; g.doors.go({ out: { x: p.pos.x, z: p.pos.z, yaw: p.group.rotation.y }, run: () => run(own(g), ui, ...a) }); };
  g.offers = () => (HS.inside(g.player.pos) && !g.doors.visit && !g.air && !g.ride && (g.objective || g.roaming) ? [{ label: 'Shop Homer', icon: 'bag', run: () => g.doors.go(homer) }] : valet.near() && !g.doors.visit && !g.air && !g.ride && (g.roaming || (g.objective && !['enter', 'drink'].includes(step?.id))) ? [{ label: 'Work a valet shift', icon: 'key', run: () => g.doors.go({ out: { ...O.luckysOut, z: 13, yaw: -Math.PI / 2 }, run: () => valet.shift(board) }) }] : pumps.near() && !g.doors.visit && !g.air && !g.ride && (g.roaming || (g.objective && !['enter', 'drink'].includes(step?.id))) ? [{ label: 'Work the pumps', icon: 'pump', run: () => g.doors.go({ out: { x: pumps.boss.pos.x - 1.5, z: pumps.boss.pos.z + 1.2, yaw: 2.2 }, run: () => pumps.shift(board) }) }] : CD.near(g.player.pos) && !g.doors.visit && !g.air && !g.ride && (g.objective || g.roaming) ? [{ label: 'Order the spaghetti', icon: 'fork', run: () => g.doors.go({ out: CD.out, run: () => cadarioVisit(own(g), ui) }) }] : []);
  g.doors = createDoors(g, [{ at: O.marketDoor, r: 1, out: O.marketOut, run: () => marketVisit(own(g), true) }, { at: O.honorDoor, r: 1, out: { ...O.honorOut, yaw: 1.85 }, run: () => honorVisit(own(g)) }, { at: O.arroyosDoor, r: 1.1, out: O.arroyosOut, run: () => arroyosVisit(own(g)) }, { at: O.luckysDoor, r: 1.5, out: { ...O.luckysOut, z: 13, yaw: -Math.PI / 2 }, run: () => luckysVisit(own(g)) }, { at: O.vaultDoor, r: 1.15, out: { ...O.vaultGate, yaw: Math.PI / 2 }, busy: () => step?.id === 'vault', run: () => vaultVisit(own(g)) }, { at: O.fahertyDoor, r: 1.15, out: O.fahertyOut, run: () => fahertyVisit(own(g), ui, when, true) }, { at: O.jamesDoor, r: 1.1, out: O.jamesOut, run: () => jamesVisit(own(g), ui, when) }, { at: g.street.maddogs.door, r: 1.1, out: g.street.maddogs.out, run: () => madDogsVisit(own(g), ui, when) },
    { at: O.officeDoor, r: 1, out: O.officeOut, run: () => officeVisit(own(g), ui, when, true) }, { at: g.street.local.ups.door, r: 0.9, out: g.street.local.ups.out, run: () => upsVisit(own(g), ui, when, board) }, ...HOMES.map((h) => ({ at: SPOTS[h.id].door, r: 0.95, out: SPOTS[h.id].out, shut: () => !g.money.own(h.id) && `Not your door yet. ${h.short}: ${cash(h.down)} down at Sotheby’s`, run: () => homeVisit(own(g), ui, when, h.id) }))]); g.everyFrame.add(() => g.doors.update());
  for (const s of list) { if (g.skipped.has(s.id) || (s.need && !s.need(g))) continue; g.trip.mark(s.id); await play(g, s); if (s.id === 'faherty') g.fahertyDone = true; } g.trip.mark('roam'); roam(g);
}

async function seeRoad(g) {
  g.npcs.enabled = true; const rw = g.roadwork, P = g.street.places; g.control = true; await newTask('See what’s blocking the road');
  g.setObjective(rw.spot(9.6, rw.east - 3.5), fromVault(P).map((w) => ({ r: 2, ...w }))); await g.reach(4); g.setObjective(null); await finish(g);
}

// Joins a path at whichever point is closest to you. If you're nowhere near it you don't need it
const along = (p, W, r = 9) => { const d = W.map((w) => Math.hypot(w.x - p.x, w.z - p.z)), n = Math.min(...d); return n < r ? W.slice(d.indexOf(n)).map((w) => ({ r: 2, ...w })) : []; }, fromVault = (P) => [P.vaultGate, ...[...P.through].reverse(), ...P.alley];

// ---------- A place of your own ----------
async function house(g) {
  g.npcs.enabled = true; g.control = true; const P = g.street.places; await newTask('Find a place to live'); g.setObjective(P.officeDoor, [...along(g.player.pos, fromVault(P)), ...P.officeVia]); await g.reach(1.1); await officeVisit(g, ui, when); await finish(g); g.control = true;
}
// Every door on the road stays open while the money comes in. The wallet keeps count, and once you've got the ten percent it's back to the office
async function saveUp(g) {
  const M = g.money, P = g.street.places, free = () => g.control && g.outside && !g.world && !g.doors.visit; g.npcs.enabled = g.roaming = true; g.control = true; M.pick ||= HOMES[0].id; await newTask('Save up for your new home'); ui.hint(M.cash < M.aim().down ? 'Cash keeps turning up on the sidewalk. Go for a walk' : '', 5000);
  while (!M.homes.length) {
    await when(g, () => free() && (M.homes.length || M.cash >= M.aim().down)); if (M.homes.length) break; ui.alert('YOU’VE GOT THE DOWN PAYMENT'); ui.hint('Back to Sotheby’s, next to Honor Market', 5500);
    const o = P.officeDoor, p = g.player.pos; g.setObjective(o, Math.hypot(p.x - o.x, p.z - o.z) > 5 ? P.officeVia : []); await g.reach(1.1); await officeVisit(g, ui, when); g.control = true;
  }
  await finish(g);
}
async function goHome(g) {
  const id = g.money.homes.at(-1), P = g.street.places, S = SPOTS[id], p = g.player.pos; g.npcs.enabled = g.roaming = true; g.control = true; await newTask('Go home'); const out = [...P.officeVia].reverse(), yard = [...P.alley, ...P.through.slice(0, 3), { x: -83.4, z: 60.4 }, { x: -87, z: 60.6 }, { x: -91, z: 61.2 }];
  const via = id === 'townhouse' ? along(p, [...out, ...yard], 12) : along(p, out), last = via.at(-1) || p; if (id === 'studio') via.push(...P.fahertyVia(last)); if (id === 'flat') { const q = g.street.road.project(S.out.x, S.out.z), e = g.street.road.at(q.s, 11.2); via.push({ x: e.x, z: e.z, r: 4 }); }
  g.setObjective(S.door, via.length ? via : id === 'townhouse' ? yard : []); if (!input.touch) ui.hint('Hold Shift to run', 4000); await g.reach(1); await homeVisit(g, ui, when, id, true, () => finish(g)); g.control = true;
}

async function faherty(g) {
  g.npcs.enabled = true; g.control = true; const P = g.street.places; await newTask('Get a new look at Faherty'); const p = g.player.pos, lead = along(p, fromVault(P));
  g.setObjective(P.fahertyDoor, [...lead, ...P.fahertyVia(lead.at(-1) || p)]); if (!input.touch && Math.hypot(p.x - P.fahertyDoor.x, p.z - P.fahertyDoor.z) > 60) ui.hint('Hold Shift to run', 5000); await g.reach(1.25); await fahertyVisit(g, ui, when); await finish(g); g.control = true;
}

async function roam(g) {
  g.npcs.enabled = g.roaming = true; g.control = true; await newTask('Wander Coast Village Road', 'FREE ROAM'); ui.alert('MONTECITO, SURVIVED');
  const again = () => { const M = g.npcs.seen, n = ['terry', 'rob', 'ellen'].filter((k) => (M[k] || 0) < 2).sort((a, b) => (M[a] || 0) - (M[b] || 0))[0]; if (!n) return; /* everyone famous has been by twice */ if (g.outside && g.control) { const d = g.travelDir(); const s = g.ps() + d * 34; if (!g.npcs.about.some((k) => Math.abs(g.npcs.guests[k].walk.s - s) < 12) && s > 8 && s < g.street.road.length - 8) g.npcs.cameo(n, g.street.road, s, g.pd() >= 0 ? 11.3 : -11.3, -d); } g.after(38, again); }; g.after(6, again);
  await wait(7000); ui.hint(g.input.touch ? 'Menu, top right, to land as someone new' : 'Press Esc to land as someone new', 7000);
}
