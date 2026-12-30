// Everybody else who's playing right now. You see them walk, jump, drive and ride past with their name over their head, you can wave, and you can run each other over.
// Get run over and some of your money lands on the street in a bag with your face on it. First to it keeps it, and that includes you.
// The room they meet in is server/room. If it can't be reached, or it's shut for the day, you have the street to yourself and nothing else changes.
import * as THREE from 'three';
import { angDiff, clamp, lerp, loft, mesh, smooth, textPlane, xf, cyl, MAT } from './geo.js';
import { TRAVELERS, idOf } from './config.js';
import { makePerson, TRAVELER_LOOKS } from './people.js';
import { isCap, makeFineCap } from './caps.js';
import { makeCar } from './cars.js';
import { steering } from './drive.js';
import { openUp, takeSeat } from './wheelman.js';
import { BIKES, makeBicycle, sitOn } from './ebike.js';
import { makeScooter } from './tbone.js';
import { makeBike, seat as motoSeat } from './cbr.js';
import { collide } from './street.js';
import { cash } from './money.js';
import { input } from './input.js';
import { ui } from './ui.js';
import { sfx } from './audio.js';
import { cleanMeta, okState, MOST } from '../server/room/rules.js';

const params = new URLSearchParams(location.search), play = params.has('play'), test = ['from', 'f', 'skip', 'task', 'at'].some((k) => params.has(k)) && !play; // a test link keeps to itself, unless it says play
const TO = test ? '' : location.hostname === 'lukestimson.github.io' ? 'wss://montecito-game.pages.dev/play' : import.meta.env.DEV && play ? `ws://${location.hostname}:8791/play` : '';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ease = (dt, r) => 1 - Math.exp(-dt * r), rnd = (a, b) => a + (b - a) * Math.random(), $ = (s) => document.querySelector(s), now = () => performance.now(), X = V3(1, 0, 0), Y = V3(0, 1, 0), Z = V3(0, 0, 1);
const POSE = [null, 'wave', 'cheer', 'point', 'star', 'spin', 'sit', 'stool', 'petdog', 'kneel', 'shake', 'phone', 'hold', 'rage', 'think']; // the ones worth showing somebody else
const EMOTES = [{ name: 'Wave', says: 'Hi!', pose: () => 'wave', t: 2.6 }, { name: 'Cheer', says: 'Woo!', pose: () => 'cheer', t: 2.2 }, { name: 'Dance', says: '♪ ♫', pose: (t) => (Math.floor(t / 0.32) % 2 ? 'cheer' : 'star'), t: 4, turn: (t) => Math.sin(t * 5) * 0.6 }, { name: 'This way', says: 'This way!', pose: () => 'point', t: 2.4 }];
const AIR = 1, FLAT = 2, STILL = 4, SAFE = 8, BAG = 180;
const nameOf = (m, n) => { const T = TRAVELERS.find((t) => idOf(t) === m.who); return (T?.names[m.f ? 'f' : 'm'] || 'Somebody').split(' ')[0] + (n > 1 ? ` ${n}` : ''); }, lookOf = (m) => ({ ...TRAVELER_LOOKS[m.who][m.f ? 'f' : 'm'], ...m.o });

// ---------- Signs over people's heads ----------
const SIGN = "'Coast Village Sign', 'Barlow Condensed', sans-serif", UI = "'Barlow Condensed', 'Avenir Next Condensed', 'Arial Narrow', sans-serif", ctx = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d'); }, probe = ctx(4, 4), textures = new Map();
function texture(key, w, h, draw) { let q = textures.get(key); if (!q) { const x = ctx(w, h); draw(x, w, h); const t = new THREE.CanvasTexture(x.canvas); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.anisotropy = 4; q = { t, w, h }; textures.set(key, q); if (textures.size > 80) { const [k, o] = textures.entries().next().value; o.t.dispose(); textures.delete(k); } } return q; }
const slip = (x, l, t, w, h, fill) => { x.fillStyle = fill; x.beginPath(); x.moveTo(l + w * 0.01, t); x.lineTo(l + w, t + h * 0.05); x.lineTo(l + w * 0.985, t + h); x.lineTo(l, t + h * 0.95); x.closePath(); x.fill(); };
const nameTag = (s) => { probe.font = `400 60px ${SIGN}`; const w = Math.ceil(probe.measureText(s).width) + 44; return texture('n' + s, w, 84, (x) => { slip(x, 0, 2, w, 80, 'rgba(251,243,226,.92)'); x.font = `400 60px ${SIGN}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1d1613'; x.fillText(s, w / 2, 45); }); };
const shout = (s) => { probe.font = `700 70px ${UI}`; const w = Math.ceil(probe.measureText(s).width) + 64; return texture('s' + s, w, 124, (x) => { slip(x, 0, 2, w, 94, '#ff7a1a'); x.beginPath(); x.moveTo(w / 2 - 18, 90); x.lineTo(w / 2, 122); x.lineTo(w / 2 + 18, 90); x.fill(); x.font = `700 70px ${UI}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(s, w / 2, 51); }); };
// A face you'd know anywhere, on a coin
function face(x, cx, cy, r, m) {
  const o = lookOf(m), hair = o.hairColor || '#4a3228', long = ['long', 'bombshell', 'bob', 'braid', 'afro', 'pony'].includes(o.hair); x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = '#f8ebc8'; x.fill(); x.lineWidth = r * 0.13; x.strokeStyle = '#ff6a1a'; x.stroke(); x.beginPath(); x.arc(cx, cy, r * 0.93, 0, 7); x.clip();
  const el = (a, b, w, h, c) => { x.fillStyle = c; x.beginPath(); x.ellipse(cx + a * r, cy + b * r, w * r, h * r, 0, 0, 7); x.fill(); }; if (long) el(0, 0.02, o.hair === 'afro' ? 0.74 : 0.6, o.hair === 'afro' ? 0.68 : 0.78, hair); el(0, 1.02, 0.82, 0.42, o.topColor || '#f4f1ea'); x.fillStyle = o.skin; x.fillRect(cx - r * 0.15, cy + r * 0.3, r * 0.3, r * 0.38); el(0, 0, 0.42, 0.52, o.skin);
  x.fillStyle = hair; x.beginPath(); x.ellipse(cx, cy - r * 0.14, r * 0.46, r * 0.46, 0, Math.PI, 0); x.quadraticCurveTo(cx + r * 0.1, cy - r * 0.32, cx - r * 0.46, cy - r * 0.14); x.fill(); if (o.beard) { x.fillStyle = o.beard; x.beginPath(); x.ellipse(cx, cy + r * 0.2, r * 0.4, r * 0.34, 0, 0, Math.PI); x.fill(); }
  if (o.shades) { x.fillStyle = o.shades; x.fillRect(cx - r * 0.36, cy - r * 0.1, r * 0.31, r * 0.19); x.fillRect(cx + r * 0.05, cy - r * 0.1, r * 0.31, r * 0.19); x.fillRect(cx - r * 0.1, cy - r * 0.07, r * 0.2, r * 0.05); } else for (const s of [1, -1]) { el(s * 0.17, -0.01, 0.085, 0.1, '#fff'); el(s * 0.17, 0, 0.05, 0.065, '#1d1613'); }
  x.strokeStyle = '#7a2f26'; x.lineWidth = r * 0.055; x.lineCap = 'round'; x.beginPath(); x.arc(cx, cy + r * 0.14, r * 0.16, 0.35, Math.PI - 0.35); x.stroke(); x.restore();
}
const bagTag = (m, name, n) => { const s = `${name} ${cash(n)}`; probe.font = `400 54px ${SIGN}`; const w = Math.max(250, Math.ceil(probe.measureText(s).width) + 40); return texture(`b${s}${JSON.stringify(m.o)}`, w, 260, (x) => { face(x, w / 2, 92, 82, m); slip(x, 0, 178, w, 76, 'rgba(47,107,44,.95)'); x.font = `400 54px ${SIGN}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fbf3e2'; x.fillText(s, w / 2, 219); }); };
const sprite = () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false })); s.center.set(0.5, 0); s.visible = false; s.renderOrder = 4; return s; };
const show = (s, q, h) => { if (s.material.map !== q.t) { s.material.map = q.t; s.material.needsUpdate = true; } s.scale.set(h * q.w / q.h, h, 1); s.visible = true; };

// ---------- The bag ----------
let SACK = null, RING = null; const sack = () => {
  SACK ||= mesh([loft([{ y: 0, x: 0.2, z: 0.18 }, { y: 0.05, x: 0.29, z: 0.26 }, { y: 0.2, x: 0.32, z: 0.28 }, { y: 0.36, x: 0.22, z: 0.19 }, { y: 0.45, x: 0.08, z: 0.08 }, { y: 0.53, x: 0.15, z: 0.14 }, { y: 0.58, x: 0.13, z: 0.12 }], '#d8b36a'), xf(cyl(0.1, 0.1, 0.05, 8, '#8a4f2a'), 0, 0.445, 0)]).geometry; RING ||= new THREE.RingGeometry(0.5, 0.66, 14).rotateX(-Math.PI / 2);
  const G = new THREE.Group(), it = new THREE.Group(), m = new THREE.Mesh(SACK, MAT), r = new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ color: '#8be06a', transparent: true, opacity: 0.65, depthWrite: false })); m.castShadow = true; it.add(m); for (const s of [1, -1]) { const d = textPlane('$', 0.27, { color: '#2f6b2c', weight: 900, pad: 6 }); d.position.set(0, 0.2, s * 0.297); d.rotation.set(s * -0.08, s > 0 ? 0 : Math.PI, 0, 'YXZ'); it.add(d); } r.position.y = 0.05; it.scale.setScalar(1.25); G.add(it, r); G.userData = { it, r }; return G;
};

// ---------- What they're on ----------
const E = new THREE.Euler(), Q = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P1 = V3(), AXLE = -0.7, BOX = new THREE.Box3();
// c: where it is, as they last said. Every one of these can be ridden, or stand by itself where it was left
function makeRide([kind, type, color]) {
  let o, sit = null, L = V3(), R = V3(); const api = { kind, sit(p) { api.on(p); }, off() { sit?.off?.(); sit = null; } };
  if (kind === 'car') {
    o = makeCar(type, color); openUp(o); const hubs = steering(o), G = o.group; let v0 = 0;
    Object.assign(api, { half: o.half, hw: o.hw, on(p) { G.userData.still = true; sit = takeSeat({ player: p, hands: {} }, o); if (!sit) p.group.visible = false; },
      ride(p, c, dt) { G.position.set(c.x, c.y, c.z); G.rotation.set(0, c.a, 0); o.inner.rotation.set(c.nose, 0, c.lean); o.roll(c.v * dt); for (const h of hubs) h.rotation.y = -c.st * 0.66 * 0.85; p.pos.set(c.x, c.y, c.z); p.group.rotation.set(0, c.a, 0); const push = dt > 0 ? clamp((c.v - v0) / dt, -14, 9) : 0; v0 = c.v; if (sit) sit.tick(dt, { st: c.st, push, lean: clamp(-c.v * c.v * Math.tan(c.st * 0.66) / 2.6, -9, 9) }); else p.update(dt, 0); },
      stand(a) { G.userData.still = false; G.position.set(a[0], a[1], a[2]); G.rotation.set(0, a[3], 0); o.inner.rotation.set(a[4], 0, a[5]); for (const h of hubs) h.rotation.y = 0; } });
  } else if (kind === 'bike') {
    if (!BIKES[type]) throw new Error('no such bike'); o = makeBicycle(type, color); const G = o.group;
    Object.assign(api, { half: 0.85, hw: 0.3, on(p) { o.stand.visible = false; sit = sitOn(p, o); },
      ride(p, c, dt) { const h = p.o.h || 1, y = o.saddle.y + 0.075 * h - 0.84 * h; G.position.set(c.x, c.y, c.z); G.rotation.set(c.air ? -0.1 : 0, c.a, c.lean, 'YXZ'); p.pos.copy(G.position); p.group.rotation.set(0, c.a, 0); p.flat.position.set(-Math.sin(c.lean) * y, Math.cos(c.lean) * y, o.saddle.z + 0.02); p.flat.rotation.set(0, 0, c.lean); o.roll(c.v * dt); o.steer(clamp(c.turn * 0.14, -0.4, 0.4)); G.updateMatrixWorld(true); sit.tick(); p.update(dt, 0); },
      stand(a) { G.position.set(a[0], a[1], a[2]); G.rotation.set(0, a[3], -0.09, 'YXZ'); o.stand.visible = true; o.steer(0.35); } });
  } else if (kind === 'scooter') {
    o = makeScooter(); const G = o.group;
    Object.assign(api, { half: 0.85, hw: 0.3, on(p) { p.pose('scoot'); sit = { off() { p.reach = null; p.flat.position.set(0, 0, 0); p.flat.rotation.set(0, 0, 0); p.pose(null); } }; },
      ride(p, c, dt) { G.position.set(c.x, c.y, c.z); G.rotation.set(c.air ? -0.1 : 0, c.a, c.lean, 'YXZ'); p.pos.copy(G.position); p.group.rotation.set(0, c.a, 0); p.flat.position.set(-Math.sin(c.lean) * 0.315, 0.315, -0.13); p.flat.rotation.set(0, 0, c.lean); for (const w of o.wheels) w.rotation.x += c.v * dt / 0.19; G.updateMatrixWorld(true); p.reach = { L: o.bar(1, L), R: o.bar(-1, R) }; p.update(dt, 0); }, stand() { G.visible = false; } });
  } else {
    o = makeBike(); const G = o.group; o.stand.visible = false;
    // Charlie's: up on the back wheel first, then over into the bend, the same as when he rides it
    Object.assign(api, { half: 0.95, hw: 0.32, on(p) { p.pose('moto'); sit = { off() { p.reach = null; p.flat.position.set(0, 0, 0); p.flat.rotation.set(0, 0, 0); p.pose(null); } }; },
      ride(p, c, dt) { Q1.setFromAxisAngle(X, c.nose); Q2.setFromAxisAngle(Z, c.lean); Q.copy(Q1).multiply(Q2); const put = (x, y, z, out) => out.set(x, y, z).applyQuaternion(Q2).add(P1.set(0, 0, -AXLE)).applyQuaternion(Q1).add(P1.set(0, 0, AXLE)), q = motoSeat(p.o.h); p.pos.set(c.x, c.y, c.z); p.group.rotation.set(0, c.a, 0); put(0, q.y, q.z, p.flat.position); p.flat.quaternion.copy(Q); put(0, 0, 0, G.position).applyAxisAngle(Y, c.a).add(p.pos); G.quaternion.setFromAxisAngle(Y, c.a).multiply(Q); o.roll(c.v * dt); o.turn(clamp(c.turn * 0.12, -0.35, 0.35)); o.mph(c.v); G.updateMatrixWorld(true); p.reach = { L: o.bar(1, L), R: o.bar(-1, R) }; p.update(dt, 0); }, stand() { G.visible = false; } });
  }
  o.group.userData.wild = true; o.group.updateMatrixWorld(true); api.o = o; api.group = o.group; api.top = BOX.setFromObject(o.group).max.y - o.group.position.y; return api;
}
const scrap = (G) => { G.removeFromParent(); G.traverse((q) => { if (q.geometry && q.geometry !== SACK && q.geometry !== RING) q.geometry.dispose(); }); };

export function createOthers(g, mobile) {
  const { scene, camera } = g, all = new Map(), bags = new Map(), S = { all, bags, on: false, dots: () => [], tick() {} }; if (!TO) return S;
  const NEAR = mobile ? 110 : 170, SHOWN = mobile ? 12 : 24, mine = sprite(); scene.add(mine); let ws = null, me = null, since = 0, tries = 0, again = null, shut = 0;

  // ---------- The line to the room ----------
  const say = (o) => { if (ws?.readyState === 1 && me) ws.send(JSON.stringify(o)); };
  const drop = () => { for (const r of all.values()) lose(r); all.clear(); for (const b of bags.values()) scrapBag(b); bags.clear(); S.on = false; me = null; badge(); };
  const later = (s) => { clearTimeout(again); again = setTimeout(connect, s * 1000); };
  function connect() {
    clearTimeout(again); again = null; if (ws || document.hidden || !begun()) return; if (Date.now() < shut) return later(Math.min(3600, (shut - Date.now()) / 1000 + 1)); let w; try { w = new WebSocket(TO); } catch { return later(120); } ws = w; heard = pinged = now(); told = ''; said = null;
    w.onopen = () => { if (ws === w) tell(); }; w.onmessage = (e) => { heard = now(); if (ws !== w || e.data === 'pong') return; let q; try { q = JSON.parse(e.data); } catch { return; } hear(q); };
    w.onclose = (e) => { if (ws !== w) return; ws = null; drop(); if (asleep || document.hidden) return; if (e.code === 4003) { const d = new Date(); shut = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) + rnd(5, 600) * 1000; return later(3600); } later([3, 8, 20, 60, 180][Math.min(4, tries++)] * rnd(0.8, 1.3)); };
  }
  const leave = () => { const w = ws; ws = null; clearTimeout(again); if (w) { w.onclose = null; w.close(1000); } drop(); };
  let heard = 0, pinged = 0, told = '', said = null, moved = now(), asleep = false, wait = 0, metaIn = 0, ticked = 0, hid = 0;
  const begun = () => g.ready && (play || (!!g.trip?.step && g.trip.step !== 'intro')) && !$('#begin').classList.contains('on');
  // Once a second: keep the line open, notice when it's gone quiet, and let go of it when you've wandered off
  setInterval(() => {
    const t = now(); if (document.hidden) { hid ||= t; if (ws && t - hid > 20000) leave(); return; } hid = 0; if (!ws) { if (!again && !asleep && begun()) connect(); return; }
    if (t - pinged > 25000 && ws.readyState === 1) { pinged = t; ws.send('ping'); } if (t - heard > 70000) { const w = ws; ws = null; w.onclose = null; w.close(); drop(); return later(3); }
    if (t - moved > 600000) { asleep = true; return leave(); } if (t - ticked > 700) shield(); // the menu's open, so nobody can run you over
  }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) shield(); else { hid = 0; if (!ws && !asleep) connect(); } }); addEventListener('pagehide', () => { if (ws) leave(); }); addEventListener('pageshow', (e) => { if (e.persisted) connect(); });
  const shield = () => { if (!said || said[11] & SAFE || !all.size) return; said = [Math.round(now()), ...said.slice(1)]; said[6] = 0; said[11] |= SAFE | STILL; say(said); said.shield = true; };

  // ---------- What you tell them ----------
  const i100 = (n) => Math.round(n * 100), i1000 = (n) => clamp(Math.round(n * 1000), -1600, 1600), hex = (c) => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c : typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : '#c9ced2');
  const aboard = () => { const D = g.driving, SC = g.scoot; return D?.car ? ['car', D.car.type, hex(D.car.color)] : SC && SC === g.scooter ? ['scooter', 'tbone', '#d2202a'] : SC ? (g.wheels?.on ? ['bike', g.wheels.on.type, hex(g.wheels.on.color)] : ['moto', 'cbr', '#d8232c']) : null; };
  const about = () => { const o = { ...g.outfit, ...(g.leather?.belt && { tuck: true }) }; let v = aboard(), at = null; if (!v) { const w = g.wheels?.own.find((q) => q !== g.wheels.on && q.at && q.m); if (w) { const G = w.m.o.group, n = w.m.o.inner?.rotation; v = [w.kind === 'bike' ? 'bike' : 'car', w.type, hex(w.color)]; at = [i100(G.position.x), i100(G.position.y), i100(G.position.z), Math.round(G.rotation.y * 1000), i1000(n?.x || 0), i1000(n?.z || 0)]; } } return { who: idOf(g.T), f: g.fem ? 1 : 0, o, h: g.hasHat ? g.hat || 'cowboy' : null, v, at }; };
  function tell() { if (ws?.readyState !== 1) return; const m = cleanMeta(about()), k = JSON.stringify({ m }); if (!m || k === told) return; told = k; ws.send(k); }
  const seen = () => g.outside && !g.world && !g.seat && (g.driving || (g.player.group.visible && g.player.group.parent === scene));
  function state() {
    const p = g.player, D = g.driving, SC = g.scoot, safe = !g.control && !D && !g.flat ? SAFE : g.grace > 0 || now() - since < 6000 || (g.map?.on) ? SAFE : 0, t = Math.round(now()); if (!seen()) return [t, i100(p.pos.x), 0, i100(p.pos.z), 0, 0, 0, 0, 0, 0, 0, SAFE];
    if (D?.car) { const c = D.car, I = c.inner, G = c.group; return [t, i100(G.position.x), i100(G.position.y + I.position.y * G.scale.x), i100(G.position.z), wrap(D.a), 2, clamp(i100(D.v), -6000, 6000), clamp(i100((D.st || 0) / 0.66), -100, 100), i1000(I.rotation.x), i1000(I.rotation.z), 0, safe]; }
    let nose = 0, lean = 0; if (SC) { E.setFromQuaternion(p.flat.quaternion, 'XYZ'); nose = E.x; lean = E.z; } return [t, i100(p.pos.x), clamp(i100(p.pos.y), -20000, 20000), i100(p.pos.z), wrap(p.group.rotation.y), SC ? 2 : 1, clamp(i100(g.flat ? 0 : g.vel || 0), -6000, 6000), 0, i1000(nose), i1000(lean), SC || emoting ? 0 : Math.max(0, POSE.indexOf(p.poseName)), (g.air ? AIR : 0) | (g.flat ? FLAT : 0) | safe];
  }
  const wrap = (a) => i100(angDiff(0, a)), same = (a, b) => a && a.every((n, i) => i === 0 || (i === 11 ? (n & ~STILL) === (b[i] & ~STILL) : Math.abs(n - b[i]) <= (i === 8 || i === 9 ? 3 : 1)));
  // Ten times a second when somebody's near enough to see it, less when they're far off, and not a word when you're alone or standing still
  function send(dt) {
    wait -= dt; if ((metaIn -= dt) < 0) { metaIn = 0.4; tell(); } const s = state(), idle = same(said, s); if (!idle) { moved = now(); if (asleep) { asleep = false; connect(); } } if (!me) return; if (!all.size) { said = null; return; }
    if (idle && said[11] & STILL && !said.shield) return; let d = 1e9; for (const r of all.values()) if (r.last && r.last[5]) d = Math.min(d, Math.hypot(r.last[1] - s[1], r.last[3] - s[3]) / 100); const turned = !said || said[5] !== s[5] || (said[11] ^ s[11]) & (FLAT | AIR); if (wait > 0 && !turned) return; wait = !s[5] ? 2 : d < 150 ? 0.1 : d < 400 ? 0.25 : 1; tell(); if (idle && !said.shield) s[11] |= STILL; said = s; say(s);
  }

  // ---------- What they tell you ----------
  const add = ([id, n, m]) => { m = cleanMeta(m); if (!m || !Number.isInteger(id)) return; const r = { id, n, m, name: nameOf(m, n), q: [], off: null, gap: 100, c: null, last: null, flat: -1, em: null, hurt: 0, turn: 0, k: '' }; all.set(id, r); return r; };
  function hear(q) {
    if (q.hi) { drop(); me = { id: q.hi.id, n: q.hi.n }; since = now(); tries = 0; S.on = true; for (const o of q.hi.all) add(o); for (const b of q.hi.bags) lay(b); said = null; wait = 0; badge(); if (all.size) greet(); return; } if (!me) return;
    if (q.s) for (const [id, ...s] of q.s) { const r = all.get(id); if (r && okState(s)) heardFrom(r, s); }
    if (q.in) { const r = add(q.in); said = null; wait = 0; badge(); if (r) greet(r); } if (q.m) { const r = all.get(q.m[0]), m = cleanMeta(q.m[2]); if (r && m) { r.m = m; r.n = q.m[1]; r.name = nameOf(m, r.n); } } if (q.out) { const r = all.get(q.out); if (r) { lose(r); all.delete(q.out); badge(); } }
    if (q.e) { const r = all.get(q.e[0]); if (r && EMOTES[q.e[1]]) { r.em = { e: EMOTES[q.e[1]], t: 0 }; if (r.av) sfx.pop(r.av.pos); } }
    if (q.h) struck(q.h[0]); if (q.b) { lay(q.b); if (q.b[5] === me.id) fell(q.b[1]); } if (q.g) taken(q.g);
  }
  function heardFrom(r, s) {
    const t = now(), off = t - s[0], b = r.q.at(-1), p = { t: s[0], x: s[1] / 100, y: s[2] / 100, z: s[3] / 100, a: s[4] / 100, mode: s[5], v: s[6] / 100, st: s[7] / 100, nose: s[8] / 1000, lean: s[9] / 1000, pose: POSE[s[10]] || null, fl: s[11] }; r.last = s;
    if (r.off === null || Math.abs(off - r.off) > 2500) { r.off = off; r.q.length = 0; } else r.off = off < r.off ? lerp(r.off, off, 0.5) : r.off + (off - r.off) * 0.02; if (b && s[0] <= b.t) return;
    if (b && r.q.length) { const d = s[0] - b.t, far = Math.hypot(p.x - b.x, p.z - b.z); if (far > 8 + Math.max(Math.abs(p.v), Math.abs(b.v)) * d / 1000 * 2.5 || !b.mode !== !p.mode) { r.q.length = 0; r.jump = true; } else if (b.fl & STILL && d > 160) r.q.push({ ...b, t: s[0] - 100 }); /* stood there all this time, then set off */ else if (!(p.fl & STILL)) r.gap = lerp(r.gap, clamp(d, 90, 1100), d > r.gap ? 0.5 : 0.1); }
    r.q.push(p); if (r.q.length > 30) r.q.shift(); if (p.fl & FLAT && !(b?.fl & FLAT) && r.flat < 0) { r.flat = 0; r.splat = true; }
  }
  // Where they were a moment ago, worked out between the two reports either side of it. That small delay is what makes everybody move smoothly
  function follow(r, dt) {
    const Q0 = r.q; if (!Q0.length) return; const t = now() - r.off - (r.gap * 1.3 + 60); while (Q0.length > 2 && Q0[1].t <= t) Q0.shift(); const a = Q0[0], b = Q0[1] || a, k = b === a ? 0 : clamp((t - a.t) / (b.t - a.t), 0, 1), was = r.c, w = k < 1 ? a : b, c = { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k), a: a.a + angDiff(a.a, b.a) * k, v: b === a && t - a.t > 400 ? 0 : lerp(a.v, b.v, k), st: lerp(a.st, b.st, k), nose: lerp(a.nose, b.nose, k), lean: lerp(a.lean, b.lean, k), mode: w.mode, pose: w.pose, fl: w.fl, air: !!(w.fl & AIR) };
    const rate = was && !r.jump && dt > 0 ? clamp(angDiff(was.a, c.a) / dt, -4, 4) : 0; r.turn = lerp(r.turn, rate, ease(dt, 8)); c.turn = r.turn; r.jump = false; r.c = c;
  }

  // ---------- Drawing them ----------
  function lose(r) { shed(r); if (r.ride) { scrap(r.ride.group); r.ride = null; r.rk = ''; } }
  function shed(r) { r.ride?.off(); if (r.motor) { const i = g.motors.indexOf(r.motor); if (i >= 0) g.motors.splice(i, 1); r.motor = null; } if (r.av) { scrap(r.av.group); r.av = null; } for (const s of ['tag', 'yell']) if (r[s]) { r[s].removeFromParent(); r[s].material.dispose(); r[s] = null; } r.k = ''; r.sat = false; }
  function build(r) {
    r.k = lookKey(r); const p = makePerson(lookOf(r.m)); p.group.userData = {}; /* smush.js and the binoculars look for people the street put there, and these aren't */ if (r.m.h && isCap(r.m.h)) p.setCap(makeFineCap(r.m.h)).scale.setScalar(1.12);
    p.group.visible = false; scene.add(p.group); r.av = p; r.tag = sprite(); r.yell = sprite(); scene.add(r.tag, r.yell); r.sat = false;
  }
  const lookKey = (r) => JSON.stringify([r.m.who, r.m.f, r.m.o, r.m.h]), rideKey = (r) => (r.m.v ? r.m.v.join() : '');
  function draw(r, dt, built) {
    const c = r.c, eye = camera.position; r.d = c?.mode ? Math.hypot(c.x - eye.x, c.z - eye.z) : 1e9; const at = r.m.at, pd = at ? Math.hypot(at[0] / 100 - eye.x, at[2] / 100 - eye.z) : 1e9, want = r.near && c?.mode, car = r.m.v && (at ? pd < NEAR : want);
    if (r.av && r.k !== lookKey(r)) shed(r); if (!want && r.av && !r.near) shed(r);
    if (r.ride && r.rk !== rideKey(r)) { if (r.sat) { r.ride.off(); r.sat = false; } scrap(r.ride.group); r.ride = null; r.rk = ''; } if (r.ride && !car && Math.min(r.d, pd) > NEAR + 25) { if (r.sat) { r.ride.off(); r.sat = false; } scrap(r.ride.group); r.ride = null; r.rk = ''; }
    // One new thing a frame, so a crowd arriving never makes the picture stick
    if (!built && want && !r.av) { build(r); return true; } if (!built && car && !r.ride && r.rk !== rideKey(r)) { r.rk = rideKey(r); try { r.ride = makeRide(r.m.v); r.ride.group.visible = false; scene.add(r.ride.group); } catch (e) { r.ride = null; if (import.meta.env.DEV) console.warn('No such ride', r.m.v, e); } return true; }
    const R = r.ride, riding = c?.mode === 2 && R && r.av && !at;
    if (r.sat && !riding) { R?.off(); r.sat = false; r.av?.group.rotation.set(0, c?.a || 0, 0); if (r.motor) { const i = g.motors.indexOf(r.motor); if (i >= 0) g.motors.splice(i, 1); r.motor = null; } }
    if (R && at) { if (r.stood !== at || !R.group.visible) { r.stood = at; R.group.visible = true; R.stand([at[0] / 100, at[1] / 100, at[2] / 100, at[3] / 1000, at[4] / 1000, at[5] / 1000]); } } else { r.stood = null; if (R && !riding && !(R.group.visible && r.m.v && c?.mode === 1 && (r.off1 = (r.off1 || 0) + dt) < 1.2)) R.group.visible = false; if (riding) r.off1 = 0; }
    const p = r.av; if (!p) return false; p.group.visible = !!want && (c.mode === 1 || riding || !r.m.v); if (!want) { r.tag.visible = r.yell.visible = false; return false; } let top = 1.86 * (p.o.h || 1);
    if (riding) {
      if (!r.sat) { p.flat.scale.set(1, 1, 1); p.flat.rotation.set(0, 0, 0); r.flat = -1; R.sit(p); r.sat = true; r.motor = { g: R.group, v: 0, ev: R.kind !== 'car' && R.kind !== 'moto', boost: 0 }; g.motors.push(r.motor); } R.group.visible = true; R.ride(p, c, dt); r.motor.v = R.kind === 'car' ? Math.max(0.5, Math.abs(c.v)) : Math.abs(c.v); top = R.kind === 'car' ? Math.max(R.top, 1.5) : R.kind === 'scooter' ? top + 0.32 : top + 0.12;
    } else {
      p.pos.set(c.x, c.y, c.z); p.group.rotation.set(0, c.a, 0); if (r.flat >= 0) top = squash(r, p, dt); else { const em = r.em; let pose = c.air ? 'jump' : c.pose; if (em) pose = em.e.pose(em.t); if (p.poseName !== pose) p.pose(pose); p.flat.rotation.y = em?.e.turn ? em.e.turn(em.t) : lerp(p.flat.rotation.y, 0, ease(dt, 10)); p.update(dt, c.air ? 0 : Math.abs(c.v)); }
    }
    if (r.em && (r.em.t += dt) > r.em.e.t) r.em = null; const d = Math.hypot(r.d, eye.y - c.y), h = clamp(d * 0.03, 0.17, 1.05), y = c.y + top + 0.12; if (d < 130) { show(r.tag, nameTag(r.name), h); r.tag.position.set(c.x, y, c.z); r.tag.material.opacity = clamp((130 - d) / 20, 0, 1); } else r.tag.visible = false; if (r.em && d < 90) { show(r.yell, shout(r.em.e.says), h * 1.6 * pop(r.em.t)); r.yell.position.set(c.x, y + h * 1.12, c.z); } else r.yell.visible = false; return false;
  }
  const pop = (t) => { const k = clamp(t / 0.22, 0, 1); return 0.4 + 0.6 * (k + Math.sin(k * Math.PI) * 0.35); };
  // The same three beats as when it happens to you: flat, peeled up like paper, pop
  function squash(r, p, dt) {
    const q = p.flat, t = (r.flat += dt); if (r.splat) { r.splat = false; sfx.splat(p.pos); } if (p.poseName !== 'star' && t < 2.7) p.pose('star'); p.update(dt, 0);
    if (t < 1.9) { const w = 1 + Math.exp(-t * 7) * Math.sin(t * 34) * 0.16; q.rotation.set(-Math.PI / 2, 0, 0); q.position.set(0, 0.1, 0.85); q.scale.set(1.16 * w, 1.1 / w, lerp(1, 0.012, clamp(t / 0.07, 0, 1))); return 0.5; }
    if (t < 2.7) { if (r.beat !== 1) { r.beat = 1; sfx.peel(p.pos); } const k = smooth((t - 1.9) / 0.8); q.rotation.set(-Math.PI / 2 * (1 - k), Math.sin(t * 16) * 0.35 * k, 0); q.position.set(0, lerp(0.1, 0, k), lerp(0.85, 0, k)); return lerp(0.5, 1.9, k); }
    if (t < 3.15) { if (r.beat !== 2) { r.beat = 2; sfx.pop(p.pos); p.pose(null); } const k = (t - 2.7) / 0.45; q.rotation.set(0, q.rotation.y * 0.8, 0); q.position.set(0, 0, 0); q.scale.set(lerp(1.16, 1, k), lerp(1.1, 1, k), Math.max(0.012, 1 - Math.exp(-k * 5) * Math.cos(k * 14))); return 1.9; }
    q.scale.set(1, 1, 1); q.rotation.set(0, 0, 0); q.position.set(0, 0, 0); r.flat = -1; r.beat = 0; return 1.9;
  }

  // ---------- Running people over ----------
  function mow() {
    const SC = g.scoot, p = g.player, D = g.driving || SC?.D || (SC && { x: p.pos.x, z: p.pos.z, a: p.group.rotation.y, v: g.vel || 0, ground: p.pos.y, hold: g.air, car: { hw: 0.3, half: 0.85 } }); if (!D?.car || D.hold || Math.abs(D.v) < 2.4) return; const s = Math.sin(D.a), k = Math.cos(D.a), t = now();
    for (const r of all.values()) { const c = r.c; if (c?.mode !== 1 || r.flat >= 0 || c.fl & (FLAT | SAFE) || t - r.hurt < 6500 || !r.av || Math.abs(c.y - D.ground) > 0.9) continue; const x = c.x - D.x, z = c.z - D.z; if (Math.abs(x * k - z * s) > D.car.hw + 0.16 || Math.abs(x * s + z * k) > D.car.half + 0.16) continue; r.hurt = t; r.flat = 0; r.splat = true; r.em = null; D.kick?.(); if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(70); ui.alert(`YOU FLATTENED ${r.name.toUpperCase()}`, true); say({ h: r.id }); }
  }
  let owed = 0, hitBy = '';
  const open = () => g.ready && g.control && g.outside && !g.world && !g.flat && !g.driving && !g.scoot && !g.petting && !g.menu?.on && !g.inv?.on;
  function struck(by) {
    if (!open()) return; const r = all.get(by), who = r ? r.name : 'Somebody'; hitBy = who; stopEmote(); const W = who.toUpperCase(); g.flatten('player', [`${W} RAN YOU OVER`, `FLATTENED BY ${W}`, `${W} DIDN’T EVEN HONK`]);
    owed = g.money.cash > 0 ? clamp(Math.round(g.money.cash * rnd(0.02, 0.1)), 1, MOST) : 0; if (owed) g.after(0.3, () => say({ d: owed })); // two to ten percent of what you've got on you
  }
  function fell(n) { if (!owed) return; owed = 0; n = Math.min(n, g.money.cash); g.money.change(-n); g.money.burst(g.player.pos, 14, true); sfx.rustle(); g.trip.write?.(); ui.hint(`${hitBy} knocked ${cash(n)} out of your pocket. Get to the bag first and it’s yours again`, 5200); }

  // ---------- Money bags ----------
  function lay([i, n, x, y, z, o, k, m, age]) {
    m = cleanMeta(m); if (!m || bags.has(i) || !Number.isInteger(n) || n < 1 || n > MOST) return; const at = { x: x / 100, y: y / 100, z: z / 100 }; collide(at, 0.5); const G = sack(), gy = g.street.groundY(at.x, at.z, at.y + 0.6), T = sprite(), own = me && o === me.id; G.position.set(at.x, gy, at.z); G.userData.wild = true; scene.add(G, T); const b = { i, n, G, T, m, name: own ? 'Your' : nameOf(m, k), own, x: at.x, y: gy, z: at.z, t: 0, end: now() + (BAG - age / 1000) * 1000, asked: 0 }; bags.set(i, b);
  }
  const scrapBag = (b) => { scrap(b.G); b.T.removeFromParent(); b.T.material.dispose(); };
  function taken([i, who, n]) {
    const b = bags.get(i); if (!b) return; bags.delete(i); scrapBag(b); if (!who) return; if (who === me.id) { g.money.change(n); g.money.burst(b, 14); sfx.coin(); sfx.rustle(); ui.alert(b.own ? `GOT YOUR ${cash(n)} BACK` : `${b.name.toUpperCase()}’S ${cash(n)}. YOURS NOW`, true); g.trip.write?.(); } else { const r = all.get(who); if (b.own) ui.hint(`${r ? r.name : 'Somebody'} picked up your ${cash(n)}`, 4200); if (r?.av) sfx.coin(); }
  }
  function sacks(dt) {
    const p = g.player.pos, eye = camera.position, t = now(), can = g.outside && !g.world && (g.control || g.driving) && !g.flat;
    for (const b of [...bags.values()]) {
      if (t > b.end) { bags.delete(b.i); scrapBag(b); continue; } b.t += dt; const { it, r } = b.G.userData, d = Math.hypot(b.x - p.x, b.z - p.z), e = Math.hypot(b.x - eye.x, b.z - eye.z, b.y - eye.y), k = clamp(b.t / 0.35, 0, 1), left = (b.end - t) / 1000; it.rotation.y += dt * 1.1; it.position.y = 0.1 + Math.sin(b.t * 2.4) * 0.05 + Math.sin(k * Math.PI) * 0.9; r.scale.setScalar(1 + Math.sin(b.t * 2.4) * 0.07); b.G.scale.setScalar(Math.max(0.01, k * clamp(left, 0, 1))); b.G.visible = e < 220;
      if (e < 160) { const h = clamp(e * 0.085, 0.62, 3); show(b.T, bagTag(b.m, b.own ? 'Your' : `${b.name}’s`, b.n), h * k * clamp(left, 0, 1) || 0.01); b.T.position.set(b.x, b.y + 1.05 + Math.sin(b.t * 2.4) * 0.06, b.z); } else b.T.visible = false;
      /* it lies there two seconds before anybody can have it, so the car that did it doesn't swallow it whole */ const reach = g.driving ? 2.1 : g.scoot ? 1.5 : 1.15; if (can && t > b.end - (BAG - 2) * 1000 && d < reach && Math.abs(p.y - b.y) < 1.6 && t - b.asked > 700) { b.asked = t; say(state()); say({ g: b.i }); }
    }
  }

  // ---------- Saying hi ----------
  const btn = $('#hey'), num = btn.querySelector('b'), tray = $('#emotes'); let emoting = null, shut2 = 0, greeted = false; tray.append(...EMOTES.map((e, i) => { const b = document.createElement('button'); b.innerHTML = `<kbd>${i + 1}</kbd><span></span>`; b.querySelector('span').textContent = e.name; b.onclick = () => { b.blur(); emote(i); }; return b; }));
  function badge() { num.textContent = all.size; document.body.classList.toggle('company', all.size > 0); if (!all.size) menu(false); }
  const menu = (v) => { tray.classList.toggle('on', v); btn.setAttribute('aria-expanded', String(v)); shut2 = v ? 6 : 0; };
  function greet(r) { if (greeted) return; greeted = true; const n = all.size; g.after(2.5, () => { if (all.size && g.control) ui.hint(`${r ? `${r.name} is here too` : n === 1 ? 'Somebody else is here' : `${n} other people are here`}. ${input.touch ? 'Tap the hand' : 'Press G'} to say hi`, 6000); else greeted = false; }); }
  const free = () => all.size > 0 && (g.control || g.driving) && !g.flat && !g.petting && !g.map?.on && !g.menu?.on && !g.inv?.on && !document.body.classList.contains('paused');
  function emote(i) { menu(false); const e = EMOTES[i]; if (!e || !free() || (emoting && emoting.t < 0.7)) return; say({ e: i }); sfx.pop(); stopEmote(); emoting = { e, t: 0, walk: !g.driving && !g.scoot }; }
  function stopEmote() { const em = emoting; emoting = null; mine.visible = false; if (!em?.walk) return; const p = g.player; if (em.e.turn) p.flat.rotation.y = 0; if (p.poseName === em.pose) p.pose(null); }
  btn.onclick = () => { btn.blur(); if (free()) menu(!tray.classList.contains('on')); };
  addEventListener('keydown', (e) => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'KeyG' && free()) menu(!tray.classList.contains('on')); else if (tray.classList.contains('on') && !$('#choices').childElementCount && /^(Digit|Numpad)[1-4]$/.test(e.code)) emote(+e.code.slice(-1) - 1); });
  function gesture(dt) {
    if (shut2 > 0 && (shut2 -= dt) <= 0) menu(false); const em = emoting; if (!em) return; const p = g.player; if ((em.t += dt) > em.e.t || g.flat || !(g.control || g.driving) || g.world || (em.walk && (g.scoot || g.driving))) return stopEmote(); if (em.walk) { if (g.air) em.pose = null; /* wait for the ground */ else if (em.pose && p.poseName && p.poseName !== em.pose) return stopEmote(); else { p.pose((em.pose = em.e.pose(em.t))); if (em.e.turn) p.flat.rotation.y = em.e.turn(em.t); } }
    if (g.fp) { mine.visible = false; return; } const d = p.pos.distanceTo(camera.position), h = clamp(d * 0.03, 0.17, 1); show(mine, shout(em.e.says), h * 1.6 * pop(em.t)); mine.position.set(p.pos.x, p.pos.y + (g.driving ? 1.85 : g.scoot ? 2.15 : 1.86 * (p.o.h || 1)) + 0.15, p.pos.z);
  }

  Object.assign(S, {
    emote, connect, leave, state, dots: () => [...[...bags.values()].map((b) => ({ sack: true, x: b.x, z: b.z })), ...[...all.values()].filter((r) => r.c?.mode).map((r) => ({ id: r.id, name: r.name, x: r.c.x, z: r.c.z, a: r.c.a, v: r.c.mode === 2 ? r.m.v : null }))],
    tick(dt) {
      ticked = now(); gesture(dt); send(dt); if (!all.size && !bags.size) return; const eye = camera.position, l = [...all.values()]; for (const r of l) follow(r, dt);
      const inside = !g.outside || !!g.world; l.sort((a, b) => dist(a, eye) - dist(b, eye)).forEach((r, i) => { r.near = !inside && i < SHOWN && dist(r, eye) < (r.av ? NEAR + 15 : NEAR); }); if (!inside) { let built = false; for (const r of l) built = draw(r, dt, built) || built; mow(); } sacks(dt);
    },
  }); return S;
}
const dist = (r, e) => (r.c?.mode ? Math.hypot(r.c.x - e.x, r.c.z - e.z) : 1e9);
