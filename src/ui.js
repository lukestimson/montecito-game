import * as THREE from 'three';
import { speak, spokenTime, speaking, quiet } from './voices.js';
import { SHOP } from './config.js';
const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const el = { fade: $('#fade'), flash: $('#flash'), marker: $('#marker'), stamp: $('#stamp'), task: $('#task'), alert: $('#alert'), bubbles: $('#bubbles'), say: $('#say'), choices: $('#choices'), off: $('#offtask'), bars: $('#bars'), hint: $('#hint'), skip: $('#skip'), begin: $('#begin'), shop: $('#shop'), fresh: $('#fresh'), ask: $('#ask') };

let sayT = 0, alertAt = 0, said = [];
export const ui = {
  fade(on, ms = 350) { el.fade.style.transitionDuration = ms + 'ms'; el.fade.style.opacity = +on; return wait(ms); },
  flash() { el.flash.style.transition = 'none'; el.flash.style.opacity = 0.9; requestAnimationFrame(() => requestAnimationFrame(() => { el.flash.style.transition = 'opacity .25s'; el.flash.style.opacity = 0; })); },
  marker(t, low) { el.marker.innerHTML = t ? `<div>${t}</div>` : ''; el.marker.className = low ? 'low' : ''; },
  // Sound needs one tap before a browser allows it, so the trip starts with one
  // Pass `fresh` when there's a trip to come back to: it adds a Start over button
  begin(name, sub, label = 'Tap to begin', fresh) {
    const b = el.begin, f = el.fresh; [name, sub, label].forEach((t, i) => { b.children[i].textContent = t; }); b.classList.add('on'); f.classList.toggle('on', !!fresh); f.onclick = fresh || null; b.focus({ preventScroll: true });
    return new Promise((res) => { const go = (e) => { if (e.type === 'keydown' && (e.target === f || e.code === 'KeyM' || e.code === 'Tab' || e.metaKey || e.ctrlKey || e.altKey)) return; removeEventListener('keydown', go); b.onclick = null; b.classList.remove('on'); f.classList.remove('on'); b.blur(); res(); }; b.onclick = go; addEventListener('keydown', go); });
  },
  // Are you sure? Resolves true only on the first button
  ask() {
    const a = el.ask, [yes, no] = a.querySelectorAll('button'); a.classList.add('on'); no.focus({ preventScroll: true });
    return new Promise((res) => { const end = (v) => { removeEventListener('keydown', key); a.onclick = null; a.classList.remove('on'); no.blur(); res(v); }, key = (e) => { if (e.code === 'Escape') end(false); }; addEventListener('keydown', key); a.onclick = (e) => { if (e.target === yes) end(true); else if (e.target === no || e.target === a) end(false); }; });
  },
  bars(on) { el.bars.classList.toggle('on', on); },
  async stamp(a, b) { el.stamp.innerHTML = `${a}<span>${b || ''}</span>`; el.stamp.classList.add('on'); await wait(4200); el.stamp.classList.remove('on'); },
  async task(text, label = 'NEW TASK') { const t = el.task; t.classList.remove('on', 'done', 'skipped', 'can', 'tucked'); await wait(200); t.querySelector('b').textContent = text; t.querySelector('small').textContent = label; t.classList.add('on'); },
  async taskDone() { el.task.classList.remove('tucked'); el.task.classList.add('done'); await wait(1500); el.task.classList.remove('on'); await wait(400); },
  async taskSkip() { el.task.classList.remove('can', 'tucked'); el.task.classList.add('skipped'); await wait(950); el.task.classList.remove('on'); await wait(350); },
  alert(text) { const n = performance.now(); if (n - alertAt < 1200) return; alertAt = n; const a = el.alert; a.classList.remove('on'); void a.offsetWidth; a.textContent = text; a.classList.add('on'); },
  async say(who, text, ms) { const id = ++sayT, s = el.say; said = [who, text]; s.children[0].textContent = who || ''; s.children[1].textContent = text; s.classList.toggle('thought', who === null); s.classList.add('on'); if (who) speak(who, text); await wait(Math.max(ms || 1100 + text.length * 42, who ? spokenTime(text, who) * 1000 : 0)); if (id === sayT) s.classList.remove('on'); },
  hint(t, ms = 5000) { el.hint.textContent = t; el.hint.classList.toggle('on', !!t); clearTimeout(this._h); this._h = setTimeout(() => el.hint.classList.remove('on'), ms); },
  // Quiet product card with the real shop link. Pass nothing to hide it
  shop(o) {
    const s = el.shop; s.classList.toggle('on', !!o); if (!o) return; const cash = (n) => '$' + (n % 1 ? n.toFixed(2) : n), page = `/products/${o.handle}`;
    s.children[0].textContent = o.name; s.children[1].innerHTML = `<s>${cash(o.price)}</s> ${cash(o.price * (1 - SHOP.off / 100))}`; s.children[2].textContent = `Friends & family, ${SHOP.off}% off. ` + (SHOP.code ? `Code ${SHOP.code}` : 'Code coming soon');
    s.children[3].textContent = SHOP.url.replace('https://', '') + ' ↗'; s.children[3].href = SHOP.url + (SHOP.code ? `/discount/${encodeURIComponent(SHOP.code)}?redirect=${encodeURIComponent(page)}` : page);
  },
  cancelChoice() { this._done?.(-1); },
  choose(list) {
    this.cancelChoice();
    return new Promise((res) => {
      el.choices.innerHTML = '';
      const done = this._done = (i) => { this._done = null; removeEventListener('keydown', key); el.choices.innerHTML = ''; res(i); };
      const key = (e) => { const i = +e.key - 1; if (i >= 0 && i < list.length) done(i); };
      list.forEach((c, i) => { const b = document.createElement('button'); b.style.animationDelay = i * 70 + 'ms'; b.innerHTML = `${c.svg || ''}${c.label}<kbd>${i + 1}</kbd>`; b.onclick = () => done(i); el.choices.append(b); });
      addEventListener('keydown', key); document.body.style.setProperty('--pick', el.choices.offsetHeight + 'px');
    });
  },
};

// Speech bubbles pinned above heads
const live = new Set(), v = new THREE.Vector3(), eye = new THREE.Vector3();
export function bubble(obj, text, o = {}) {
  const d = document.createElement('div'); d.className = 'bubble' + (o.think ? ' think' : ''); d.innerHTML = (o.who ? `<b>${o.who}</b>` : '') + text; el.bubbles.append(d);
  // Out loud too, quieter with distance. Small talk waits for whoever is already speaking to finish; warnings and scripted lines don't
  obj.getWorldPosition(v); const far = document.body.classList.contains('play') ? v.distanceTo(eye) : 0; const talk = () => { obj.getWorldPosition(v); speak(o.voice || o.who, text, { p: { x: v.x, y: v.y + 1.5, z: v.z }, vol: o.think ? 0.8 : 1 }); }, hold = (o.wait ?? far > 6) && speaking() ? 6 : 0; if (far < 30 && !hold) talk(); if (hold) d.style.display = 'none';
  const b = { d, obj, y: o.y || 2.1, t: Math.max(o.t || 4.5, spokenTime(text, o.voice || o.who)), hold, talk, shut() { live.delete(b); d.style.opacity = 0; setTimeout(() => d.remove(), 250); quiet(o.voice || o.who, text); } }; live.add(b); return b;
}

// Tap a text box to put it away, along with its voice. The task card folds down to its checkbox, and another tap opens it again.
// This works off taps on the scene behind, so a drag that starts on a box still looks around.
const over = (d, e) => { const r = d.getBoundingClientRect(), m = 6; return r.width && e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m; };
function boxAt(e) {
  for (const b of [...live].reverse()) if (b.d.style.opacity !== '0' && over(b.d, e)) return b.shut;
  if (el.say.classList.contains('on') && over(el.say, e)) return () => { sayT++; el.say.classList.remove('on'); quiet(...said); };
  return el.task.classList.contains('on') && over(el.task, e) ? () => el.task.classList.toggle('tucked') : null;
}
const downs = new Map(), scene = $('#c');
scene.addEventListener('pointerdown', (e) => { const shut = boxAt(e); if (shut) downs.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp, shut }); });
scene.addEventListener('pointerup', (e) => { const d = downs.get(e.pointerId); downs.delete(e.pointerId); if (d && e.timeStamp - d.t < 600 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14) d.shut(); });
scene.addEventListener('pointercancel', (e) => downs.delete(e.pointerId));
// Is anyone within r metres of p mid-sentence?
export const chatNear = (p, r) => el.say.classList.contains('on') || [...live].some((b) => b.obj.parent && b.obj.getWorldPosition(v).distanceTo(p) < r);
export function clearBubbles() { for (const b of live) b.d.remove(); live.clear(); }
let card = null, cardT = 0;
export function updateBubbles(cam, dt) {
  cam.getWorldPosition(eye); if ((cardT -= dt) < 0) { cardT = 0.25; const t = document.querySelector('#task'), r = t.getBoundingClientRect(); card = t.classList.contains('on') ? { x: r.right, y: r.bottom + (t.classList.contains('can') ? 42 : 8) } : null; }
  for (const b of live) {
    if (b.hold > 0 && b.obj.parent) { b.hold -= dt; if (speaking()) { if (b.hold <= 0) { b.d.remove(); live.delete(b); } continue; } b.hold = 0; b.d.style.display = ''; b.talk(); }
    b.t -= dt; if (b.t < 0 || !b.obj.parent) { b.d.remove(); live.delete(b); continue; }
    b.obj.getWorldPosition(v); v.y += b.y; v.project(cam);
    const vis = v.z < 1 && Math.abs(v.x) < 1.25; b.d.style.opacity = vis && b.t > 0.25 ? 1 : 0;
    const w = b.d.offsetWidth, h = b.d.offsetHeight;
    const x = Math.max(8, Math.min(innerWidth - w - 8, (v.x * 0.5 + 0.5) * innerWidth - w / 2)), y = Math.max(card && x < card.x ? card.y : 96, Math.min(innerHeight - h - 60, (-v.y * 0.5 + 0.5) * innerHeight - h - 14));
    b.d.style.transform = `translate(${x}px,${y}px)`;
  }
}

const G = (glass, extra = '') => `<svg viewBox="0 0 60 60"><g stroke="#1d1613" stroke-width="2" stroke-linejoin="round">${glass}${extra}</g></svg>`;
export const DRINKS = [
  { label: 'Margarita', color: '#cfe07a', svg: G('<path d="M10 14 L50 14 L42 27 L34 32 L34 50 L42 54 L18 54 L26 50 L26 32 L18 27 Z" fill="#fff"/><path d="M13 18 L47 18 L41 27 L30 31 L19 27 Z" fill="#cfe07a"/>', '<path d="M42 6 L54 12 L44 20 Z" fill="#7fae3c"/>') },
  { label: 'Martini', color: '#e8efe6', svg: G('<path d="M8 12 L52 12 L32 36 L32 50 L42 54 L18 54 L28 50 L28 36 Z" fill="#fff"/><path d="M13 17 L47 17 L30 35 Z" fill="#dfe9d9"/>', '<path d="M40 5 L24 26" /><circle cx="29" cy="20" r="4.5" fill="#7f9a3c"/>') },
  { label: 'Piña colada', color: '#ffe9a3', svg: G('<path d="M18 16 L42 16 L38 30 L42 42 L34 50 L40 55 L20 55 L26 50 L18 42 L22 30 Z" fill="#ffe9a3"/>', '<path d="M34 16 L44 3" /><path d="M30 10 L52 14 L46 2 Z" fill="#ef6a4a"/>') },
];
export { wait };
