import * as THREE from 'three';
import { speak, spokenTime, speaking, quiet } from './voices.js';
import { SHOP } from './config.js';
import { fit } from './fit.js';
const $ = (s) => document.querySelector(s);
// Waits stand still while the menu is open, then carry on with whatever they had left
const naps = new Set(); let held = false; const nap = (n) => { n.at = performance.now(); n.id = setTimeout(() => { naps.delete(n); n.r(); }, n.ms); };
const wait = (ms) => new Promise((r) => { const n = { ms, r }; naps.add(n); if (!held) nap(n); });
export function holdWaits(on) { if (on === held) return; held = on; for (const n of naps) if (on) { clearTimeout(n.id); n.ms = Math.max(0, n.ms - performance.now() + n.at); } else nap(n); }
export const el = { fade: $('#fade'), flash: $('#flash'), marker: $('#marker'), stamp: $('#stamp'), task: $('#task'), alert: $('#alert'), bubbles: $('#bubbles'), say: $('#say'), choices: $('#choices'), bars: $('#bars'), hint: $('#hint'), skip: $('#skip'), begin: $('#begin'), shop: $('#shop'), more: $('#more'), who: $('#who'), fresh: $('#fresh'), ask: $('#ask') };

let sayT = 0, alertAt = 0, said = [];
export const ui = {
  fade(on, ms = 350) { el.fade.style.transitionDuration = ms + 'ms'; el.fade.style.opacity = +on; return wait(ms); },
  flash() { el.flash.style.transition = 'none'; el.flash.style.opacity = 0.9; requestAnimationFrame(() => requestAnimationFrame(() => { el.flash.style.transition = 'opacity .25s'; el.flash.style.opacity = 0; })); },
  marker(t, low) { el.marker.innerHTML = t ? `<div>${t}</div>` : ''; el.marker.className = low ? 'low' : ''; },
  // Sound needs one tap before a browser allows it, so the trip starts with one
  // Under it: Select character, and Start over when there's a trip to come back to (pass `fresh`)
  begin(name, sub, label = 'Tap to begin', fresh) {
    const b = el.begin, f = el.fresh; [name, sub, label].forEach((t, i) => { b.children[i].textContent = t; }); b.classList.add('on'); el.more.classList.add('on'); f.hidden = !fresh; f.onclick = fresh || null; b.focus({ preventScroll: true });
    return new Promise((res) => { const go = (e) => { if (e.type === 'keydown' && (el.more.contains(e.target) || e.code === 'Escape' || e.code === 'KeyM' || e.code === 'Tab' || e.metaKey || e.ctrlKey || e.altKey)) return; removeEventListener('keydown', go); b.onclick = null; b.classList.remove('on'); el.more.classList.remove('on'); b.blur(); res(); }; b.onclick = go; addEventListener('keydown', go); });
  },
  // Are you sure? Resolves true only on the first button
  ask() {
    const a = el.ask, [yes, no] = a.querySelectorAll('button'); a.classList.add('on'); no.focus({ preventScroll: true });
    return new Promise((res) => { const end = (v) => { removeEventListener('keydown', key); a.onclick = null; a.classList.remove('on'); no.blur(); res(v); }, key = (e) => { if (e.code === 'Escape') end(false); }; addEventListener('keydown', key); a.onclick = (e) => { if (e.target === yes) end(true); else if (e.target === no || e.target === a) end(false); }; });
  },
  bars(on) { el.bars.classList.toggle('on', on); },
  hush() { if (el.say.classList.contains('on')) hideSay(); },
  // The button in the corner that leaves a scene. Pass what it does, or nothing to put it away
  leave(fn, touch) { el.skip.textContent = fn ? (touch ? 'Skip' : 'Skip (X)') : 'Skip intro'; el.skip.style.display = fn ? 'block' : 'none'; el.skip.onclick = fn ? () => { el.skip.blur(); fn(); } : null; },
  async stamp(a, b) { el.stamp.innerHTML = `${a}<span>${b || ''}</span>`; el.stamp.classList.add('on'); await wait(4200); el.stamp.classList.remove('on'); },
  async task(text, label = 'NEW TASK') { const t = el.task; t.classList.remove('on', 'done', 'skipped', 'can', 'tucked'); await wait(200); t.querySelector('b').textContent = text; t.querySelector('small').textContent = label; t.classList.add('on'); },
  async taskDone() { el.task.classList.remove('tucked'); el.task.classList.add('done'); await wait(1500); el.task.classList.remove('on'); await wait(400); },
  async taskSkip() { el.task.classList.remove('can', 'tucked'); el.task.classList.add('skipped'); await wait(950); el.task.classList.remove('on'); await wait(350); },
  alert(text, now) { const n = performance.now(); if (!now && n - alertAt < 1200) return; alertAt = n; const a = el.alert; a.classList.remove('on'); void a.offsetWidth; a.textContent = text; a.classList.add('on'); },
  async say(who, text, ms) { const id = ++sayT, s = el.say; said = [who, text]; s.children[0].textContent = who || ''; s.children[1].textContent = text; s.classList.toggle('thought', who === null); s.classList.add('on'); if (who) speak(who, text); await wait(Math.max(ms || 1100 + text.length * 42, who ? spokenTime(text, who) * 1000 : 0)); if (id === sayT) s.classList.remove('on'); },
  hint(t, ms = 5000) { // on a phone it shares its spot with whoever's talking, so it waits for them to finish
    clearTimeout(this._h); el.hint.classList.remove('on'); if (!t) return; let n = 0; const show = () => { if (n++ < 40 && document.body.classList.contains('touch') && el.say.classList.contains('on')) { this._h = setTimeout(show, 250); return; } el.hint.textContent = t; el.hint.classList.add('on'); this._h = setTimeout(() => el.hint.classList.remove('on'), ms); }; show();
  },
  // Quiet product card with the real shop link. Pass nothing to hide it
  keep: null, // what bubbles should stay off besides faces: () => [{ x, y, z, r, w }] in the world, w is how much it matters
  inside: null, // the room you're in, when the street outside its windows carries on: only people in the room get heard
  shop(o, S = SHOP) { // S: whose shop it is, from config.js. Without a url it's just a card
    const s = el.shop; s.classList.toggle('on', !!o); if (!o) return; const cash = (n) => '$' + (n % 1 ? n.toFixed(2) : n.toLocaleString('en-US')), link = (page) => S.url + (S.code ? `/discount/${encodeURIComponent(S.code)}?redirect=${encodeURIComponent(page)}` : page);
    s.children[0].textContent = o.name; s.children[1].innerHTML = S.off ? `<s>${cash(o.price)}</s> ${cash(o.price * (1 - S.off / 100))}` : cash(o.price); s.children[2].textContent = o.note || S.note || `Friends & family, ${S.off}% off. ` + (S.code ? `Code ${S.code}` : 'Code coming soon');
    s.children[3].hidden = s.children[4].hidden = !S.url; if (!S.url) return;
    s.children[3].textContent = S.url.replace(/^https:\/\/(www\.)?/, '') + ' ↗'; s.children[3].href = o.page || link(`/products/${o.handle}`); s.children[4].href = link(S.all);
  },
  cancelChoice() { this._done?.(-1); },
  choose(list) {
    this.cancelChoice();
    return new Promise((res) => {
      el.choices.innerHTML = '';
      const done = this._done = (i) => { this._done = null; removeEventListener('keydown', key); el.choices.innerHTML = ''; res(i); };
      const key = (e) => { const i = /^(Digit|Numpad)[1-9]$/.test(e.code) ? +e.code.slice(-1) - 1 : -1; if (i >= 0 && i < list.length) done(i); };
      list.forEach((c, i) => { const b = document.createElement('button'); b.style.animationDelay = i * 70 + 'ms'; b.innerHTML = `${c.svg || ''}${c.swatch ? `<i style="background:${c.swatch}"></i>` : ''}${c.label}<kbd>${i + 1}</kbd>`; b.onclick = () => done(i); el.choices.append(b); });
      addEventListener('keydown', key); document.body.style.setProperty('--pick', el.choices.offsetHeight + 'px');
    });
  },
};

// Speech bubbles pinned above heads
const live = new Set(), v = new THREE.Vector3(), eye = new THREE.Vector3();
export function bubble(obj, text, o = {}) {
  if (ui.inside) { let r = obj; while (r.parent) r = r.parent; if (r !== ui.inside) return { shut() {} }; }
  const d = document.createElement('div'); d.className = 'bubble' + (o.think ? ' think' : ''); d.innerHTML = (o.who ? `<b>${o.who}</b>` : '') + text; el.bubbles.append(d);
  // Out loud too, quieter with distance. Small talk waits for whoever is already speaking to finish; warnings and scripted lines don't
  obj.getWorldPosition(v); const far = document.body.classList.contains('play') ? v.distanceTo(eye) : 0; const talk = () => { obj.getWorldPosition(v); speak(o.voice || o.who, text, { p: { x: v.x, y: v.y + 1.5, z: v.z }, vol: o.think ? 0.8 : 1 }); }, hold = (o.wait ?? far > 6) && speaking() ? 6 : 0; if (far < 30 && !hold) talk(); if (hold) d.style.display = 'none';
  const b = { d, obj, y: o.y || 2.1, t: Math.max(o.t || 4.5, spokenTime(text, o.voice || o.who)), hold, talk, shut() { live.delete(b); d.style.opacity = 0; setTimeout(() => d.remove(), 250); quiet(o.voice || o.who, text); } }; live.add(b); return b;
}

// Tap a text box to put it away, along with its voice. The task card folds down to its checkbox, and another tap opens it again.
// This works off taps on the scene behind, so a drag that starts on a box still looks around.
const over = (d, e) => { const r = d.getBoundingClientRect(), m = 6; return r.width && e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m; };
function boxAt(e) {
  if (document.pointerLockElement) { const b = [...live].reverse().find((q) => q.d.style.opacity !== '0' && !q.hold); return el.say.classList.contains('on') ? hideSay : b ? b.shut : null; } // no cursor on screen while the mouse looks around: a click puts away the latest one
  for (const b of [...live].reverse()) if (b.d.style.opacity !== '0' && over(b.d, e)) return b.shut;
  if (el.say.classList.contains('on') && over(el.say, e)) return hideSay;
  return el.task.classList.contains('on') && over(el.task, e) ? () => el.task.classList.toggle('tucked') : null;
}
const hideSay = () => { sayT++; el.say.classList.remove('on'); quiet(...said); };
const downs = new Map(), scene = $('#c');
scene.addEventListener('pointerdown', (e) => { const shut = boxAt(e); e.box = !!shut; if (shut) downs.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp, shut }); });
scene.addEventListener('pointerup', (e) => { const d = downs.get(e.pointerId); downs.delete(e.pointerId); if (d && e.timeStamp - d.t < 600 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14) d.shut(); });
scene.addEventListener('pointercancel', (e) => downs.delete(e.pointerId));
// Is anyone within r metres of p mid-sentence?
export const chatNear = (p, r) => el.say.classList.contains('on') || [...live].some((b) => b.obj.parent && b.obj.getWorldPosition(v).distanceTo(p) < r);
export function clearBubbles() { for (const b of live) b.d.remove(); live.clear(); }
// Where a bubble goes: over the speaker's head if it can, otherwise to one side. It settles wherever it covers the least of what matters:
// faces, whatever the scene is about (ui.keep), the other bubbles, the task card and the buttons.
let fixed = [], fixedT = 0; const face = new THREE.Vector3(), lim = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
const UI = [['#task.on', 4], ['#view', 3], ['#mute', 3], ['#menu', 3], ['#cash', 3], ['#mini.on', 3], ['#say.on', 4], ['#choices button', 4], ['#pets .on', 3], ['#stick', 2], ['#jump', 2]];
function covered(x, y, w, h, list) { let c = 0; for (const q of list) { const a = Math.min(x + w, q[2]) - Math.max(x, q[0]), b = Math.min(y + h, q[3]) - Math.max(y, q[1]); if (a > 0 && b > 0) c += a * b / Math.min(w * h, (q[2] - q[0]) * (q[3] - q[1])) * q[4]; } return c; }
export function updateBubbles(cam, dt) {
  cam.getWorldPosition(eye); if (!live.size) return; const W = innerWidth, H = innerHeight, k = fit.k, m = 8 * k, gap = 13 * k, px = H / 2 / Math.tan(cam.fov * Math.PI / 360), again = (fixedT -= dt) < 0;
  if (again) { fixedT = 0.25; fixed = []; for (const [sel, w] of UI) for (const e of document.querySelectorAll(sel)) { const r = e.getBoundingClientRect(); if (r.width) fixed.push([r.left - m, r.top - m, r.right + m, r.bottom + m, w]); } }
  const spot = (x, y, z, r, w) => { const d = Math.hypot(x - eye.x, y - eye.y, z - eye.z); face.set(x, y, z).project(cam); const X = (face.x * 0.5 + 0.5) * W, Y = (0.5 - face.y * 0.5) * H, R = r * px / Math.max(0.3, d); return face.z < 1 ? [X - R, Y - R, X + R, Y + R, w] : null; };
  const keep = [...fixed, ...(ui.keep?.() || []).map((q) => spot(q.x, q.y, q.z, q.r, q.w)).filter(Boolean)];
  for (const b of live) {
    if (b.hold > 0 && b.obj.parent) { b.hold -= dt; if (speaking()) { if (b.hold <= 0) { b.d.remove(); live.delete(b); } continue; } b.hold = 0; b.d.style.display = ''; b.w = 0; b.talk(); }
    b.t -= dt; if (b.t < 0 || !b.obj.parent) { b.d.remove(); live.delete(b); continue; }
    b.obj.getWorldPosition(v); const own = spot(v.x, v.y + b.y - 0.42, v.z, 0.22, 5); v.y += b.y; v.project(cam);
    const vis = v.z < 1 && Math.abs(v.x) < 1.25; b.d.style.opacity = vis && b.t > 0.25 ? 1 : 0; if (!vis || !own) { b.ox = undefined; continue; }
    if (again || !b.w) { b.w = b.d.offsetWidth; b.h = b.d.offsetHeight; } const { w, h } = b, ax = (v.x * 0.5 + 0.5) * W, ay = (0.5 - v.y * 0.5) * H, fy = (own[1] + own[3]) / 2, all = [...keep, own];
    // [left, top, how much we'd rather not, side]
    const opts = [[ax - w / 2, ay - h - gap, 0, 0], [ax - w * 0.2, ay - h - gap, 0.06, 0], [ax - w * 0.8, ay - h - gap, 0.06, 0], [own[2] + gap, fy - h * 0.6, 0.14, 1], [own[0] - gap - w, fy - h * 0.6, 0.14, 2]];
    for (const i of [0, 1, 2]) { const x = lim(opts[i][0], m, W - w - m); let y = lim(opts[i][1], m, H); for (const q of fixed) if (q[1] < H * 0.4 && q[2] > x && q[0] < x + w && q[3] > y && q[1] < y + h) y = q[3]; opts.push([opts[i][0], y, opts[i][2] + 0.05, 0]); } // tucked in under the task card or the buttons
    let at = 0, low = 1e9; opts.forEach((o, i) => { const x = lim(o[0], m, W - w - m), y = lim(o[1], m, H - h - m * 3), c = covered(x, y, w, h, all) + o[2] + Math.hypot(x - o[0], y - o[1]) / H * 0.7 - (b.at === i ? 0.22 : 0); if (c < low) { low = c; at = i; } });
    const o = opts[at], e = b.ox === undefined ? 1 : 1 - Math.exp(-dt * 9); b.at = at; b.ox = (b.ox ?? 0) + (o[0] - ax - (b.ox ?? 0)) * e; b.oy = (b.oy ?? 0) + (o[1] - ay - (b.oy ?? 0)) * e;
    const x = lim(ax + b.ox, m, W - w - m), y = lim(ay + b.oy, m, H - h - m * 3), side = o[3]; if (b.side !== side) { b.side = side; b.d.classList.toggle('to-l', side === 1); b.d.classList.toggle('to-r', side === 2); }
    b.d.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; b.d.style.setProperty('--tail', (side ? lim(fy - y, 16 * k, h - 16 * k) : lim(ax - x, 18 * k, w - 18 * k)).toFixed(0) + 'px'); keep.push([x, y, x + w, y + h, 3]);
  }
}

const G = (glass, extra = '') => `<svg viewBox="0 0 60 60"><g stroke="#1d1613" stroke-width="2" stroke-linejoin="round">${glass}${extra}</g></svg>`;
export const DRINKS = [
  { label: 'Margarita', color: '#cfe07a', svg: G('<path d="M10 14 L50 14 L42 27 L34 32 L34 50 L42 54 L18 54 L26 50 L26 32 L18 27 Z" fill="#fff"/><path d="M13 18 L47 18 L41 27 L30 31 L19 27 Z" fill="#cfe07a"/>', '<path d="M42 6 L54 12 L44 20 Z" fill="#7fae3c"/>') },
  { label: 'Martini', color: '#e8efe6', svg: G('<path d="M8 12 L52 12 L32 36 L32 50 L42 54 L18 54 L28 50 L28 36 Z" fill="#fff"/><path d="M13 17 L47 17 L30 35 Z" fill="#dfe9d9"/>', '<path d="M40 5 L24 26" /><circle cx="29" cy="20" r="4.5" fill="#7f9a3c"/>') },
  { label: 'Piña colada', color: '#ffe9a3', svg: G('<path d="M18 16 L42 16 L38 30 L42 42 L34 50 L40 55 L20 55 L26 50 L18 42 L22 30 Z" fill="#ffe9a3"/>', '<path d="M34 16 L44 3" /><path d="M30 10 L52 14 L46 2 Z" fill="#ef6a4a"/>') },
];
// What Luke shakes at the Honor Bar
export const COCKTAILS = [
  { label: 'Espresso martini', svg: G('<path d="M10 14 L50 14 L34 34 L34 50 L42 54 L18 54 L26 50 L26 34 Z" fill="#fff"/><path d="M14 17 L46 17 L31 34 L29 34 Z" fill="#3a2016"/>', '<path d="M14 17 L46 17" stroke="#d9b98c" stroke-width="5"/>') },
  { label: 'Whiskey sour', svg: G('<path d="M14 14 L46 14 L43 52 L17 52 Z" fill="#fff"/><path d="M16 22 L44 22 L42 49 L18 49 Z" fill="#e2a43a"/>', '<path d="M16 21 L44 21" stroke="#fff4dc" stroke-width="7"/><circle cx="34" cy="18" r="4.5" fill="#7a1420"/>') },
  { label: 'Spicy margarita', svg: G('<path d="M14 14 L46 14 L43 52 L17 52 Z" fill="#fff"/><path d="M16 20 L44 20 L42 49 L18 49 Z" fill="#c9d86f"/>', '<path d="M14 14 L46 14" stroke="#c8452a" stroke-width="5"/><circle cx="44" cy="13" r="7" fill="#7fae3c"/>') },
];
export { wait };
