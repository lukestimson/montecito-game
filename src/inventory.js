// Your things (press I, or the shirt in the corner): you, standing there, with a slot for everything you can wear or carry, and two boxes for the rest.
// Drag something onto yourself to put it on, drag it back to take it off, or just tap it. At home a third box appears: the closet.
import * as THREE from 'three';
import { cyl, xf, mesh, smooth, lerp } from './geo.js';
import { ui, el, holdWaits } from './ui.js';
import { input, lookMode } from './input.js';
import { hold, sfx } from './audio.js';
import { typing } from './cheat.js';
import { munch } from './eat.js';
import { FOODS, carryTogo } from './larder.js';
import { SLOTS, bring, count, equip, fits, isWear, list, model, name, store, unequip, worn } from './things.js';

const PAPER = '#efe4cd', V3 = THREE.Vector3, $ = (s, r = document) => r.querySelector(s), SIZE = 144;
const GHOST = { hat: 'M4 15c0-6 3.500-9 8-9s8 3 8 9zM2 15h20v2.500H2z', top: 'M8 3 2 6.500l2 5 3-1V21h10V10.500l3 1 2-5L16 3c-1 2-7 2-8 0z', legs: 'M6 3h12l1.500 18H14L12 9l-2 12H4.500z', waist: 'M2 9h20v6H2zM9 7.500h6v9H9zM11 10v4h2v-4z', R: 'M7 11V5.500a1.250 1.250 0 0 1 2.500 0V10h.8V3.500a1.250 1.250 0 0 1 2.500 0V10h.8V4.500a1.250 1.250 0 0 1 2.500 0V11h.8V7a1.250 1.250 0 0 1 2.500 0v8c0 4-2.600 7-6.400 7-3 0-4.800-1.300-6.200-3.800L3 14c-.7-1.300 1-2.500 2.100-1.400z', arm: 'M12 1c3.500 4 4.500 8 4.500 12 0 4-1.500 7.500-3 10h-3C9 20.500 7.500 17 7.500 13 7.500 9 8.500 5 12 1z' };

export function createInventory(g, renderer, redraw) {
  const root = document.createElement('div'); root.id = 'inv'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Your things');
  const slot = (k) => `<button class="slot" data-slot="${k}" aria-label="${SLOTS[k]}"><svg viewBox="0 0 24 24" ${k === 'L' ? 'style="transform:scaleX(-1)"' : ''}><path fill-rule="evenodd" d="${GHOST[k] || GHOST.R}"/></svg><small>${SLOTS[k]}</small></button>`, bag = (k, t) => `<section data-bag="${k}"><h3>${t}<span class="pages"><button aria-label="Back">‹</button><button aria-label="More">›</button></span></h3><div class="grid"></div></section>`;
  root.innerHTML = `<div class="me"><div class="eq">${['hat', 'top', 'legs', 'waist'].map(slot).join('')}</div><div class="eq">${['R', 'L', 'arm'].map(slot).join('')}</div></div><div class="bags">${bag('wear', 'Clothing')}${bag('stuff', 'Items')}${bag('home', 'Closet')}<footer><p><b></b><span></span><button hidden></button></p><button class="x">Done<kbd>I</kbd></button></footer></div>`; document.body.append(root);
  const btn = document.createElement('button'); btn.id = 'pack'; btn.title = 'Your things (I)'; btn.setAttribute('aria-label', 'Your things'); btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M8.500 4 3 7l1.800 4.500L7 10.800V20h10v-9.200l2.200.7L21 7l-5.500-3c-1 2.200-6 2.200-7 0z"/></svg><kbd>I</kbd>'; document.body.append(btn);
  const me = $('.me', root), [cap, note, use] = $('p', root).children, ghost = new Image(); ghost.id = 'ghost'; ghost.draggable = false; document.body.append(ghost);
  let on = false, closet = false, done = null, was = null, tex = null, spin = 0, push = 0, pop = 0, drag = null, page = {}, picked = null, thumbs = new Map(), want = [], pose = 0;

  // ---------- The picture ----------
  // The street you left, dimmed and soft, with you in front of it
  const u = { t: { value: null }, px: { value: new THREE.Vector2() } }, back = new THREE.Scene(), flat = new THREE.Camera(), size = new THREE.Vector2();
  { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform vec2 px; void main() { vec3 c = vec3(0.); for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) c += texture2D(t, v + vec2(float(i), float(j)) * px).rgb; c /= 25.; gl_FragColor = vec4(mix(vec3(dot(c, vec3(.3, .6, .1))), c, .7) * .42 + vec3(.05, .032, .022), 1.); }' })); q.frustumCulled = false; back.add(q); }
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 40), sun = new THREE.DirectionalLight('#ffd3a0', 2.7); S.fog = new THREE.Fog('#ffffff', 1e4, 1e5); S.add(new THREE.HemisphereLight('#fff0df', '#b3968a', 2.2)); sun.position.set(-2.4, 4.6, 4.2); sun.castShadow = true; sun.shadow.mapSize.setScalar(1024); Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 2.4, bottom: -1.4, near: 0.5, far: 12 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.target.position.set(0, 0.8, 0); S.add(sun, sun.target);
  const stage = mesh([xf(cyl(0.62, 0.64, 0.05, 20, '#e9d9bd', 0.02), 0, -0.026, 0), xf(cyl(0.65, 0.65, 0.026, 20, '#c8683c', 0.03), 0, -0.05, 0)]); S.add(stage);
  // Small pictures of everything, taken on the game's own canvas just before it's drawn over
  const T = new THREE.Scene(), tc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 30); T.background = new THREE.Color(PAPER); T.add(new THREE.HemisphereLight('#fff6ea', '#b39c8a', 2.5)); { const l = new THREE.DirectionalLight('#ffe0bd', 2.5); l.position.set(-3, 4, 5); T.add(l); }
  function shoot(id) {
    const { o, turn, clip, box } = model(g, id), hub = new THREE.Group(); hub.add(o); T.add(hub); hub.rotation.set(turn[0], turn[1], turn[2] || 0); hub.updateMatrixWorld(true); const b = new THREE.Box3(), c = new V3(), s = new V3();
    if (box) b.set(new V3(-box[0], box[1][0], -0.2), new V3(box[0], box[1][1], 0.2)); else b.setFromObject(hub, true); b.getCenter(c); b.getSize(s); const r = Math.max(s.x, s.y) / 2 * 1.13; Object.assign(tc, { left: -r, right: r, top: r, bottom: -r }); tc.position.set(c.x, c.y, c.z + 10); tc.updateProjectionMatrix();
    if (clip) renderer.clippingPlanes = [new THREE.Plane(new V3(0, 1, 0), -clip[0]), new THREE.Plane(new V3(0, -1, 0), clip[1])]; const n = SIZE, dpr = renderer.getPixelRatio(), H = renderer.domElement.height; renderer.setViewport(0, 0, n / dpr, n / dpr); renderer.setScissor(0, 0, n / dpr, n / dpr); renderer.setScissorTest(true); renderer.render(T, tc); renderer.setScissorTest(false); renderer.clippingPlanes = [];
    const k = document.createElement('canvas'); k.width = k.height = n; k.getContext('2d').drawImage(renderer.domElement, 0, H - n, n, n, 0, 0, n, n); T.remove(hub); o.traverse((m) => m.geometry?.dispose()); renderer.setViewport(0, 0, innerWidth, innerHeight); return k.toDataURL();
  }
  const pic = (id) => { if (!thumbs.has(id)) { thumbs.set(id, ''); want.push(id); } return thumbs.get(id); };

  function borrow() { // you, off the street for a minute
    const p = g.player; was = { parent: p.group.parent, pos: p.pos.clone(), q: p.group.rotation.clone(), vis: p.group.visible, mesh: p.mesh.visible, cap: p.cap?.visible, pose: p.poseName, show: p.board?.show, scale: p.flat.scale.clone(), fp: p.flat.position.clone(), fq: p.flat.quaternion.clone(), reach: p.reach, amp: p.amp };
    S.add(p.group); p.pos.set(0, 0, 0); p.group.rotation.set(0, spin, 0); p.group.visible = true; p.mesh.visible = true; p.flat.scale.set(1, 1, 1); p.flat.position.set(0, 0, 0); p.flat.quaternion.identity(); p.reach = null; p.amp = 0; p.pose(null, true);
  }
  function giveBack() { const p = g.player, w = was; was = null; w.parent.add(p.group); p.pos.copy(w.pos); p.group.rotation.copy(w.q); p.group.visible = w.vis; p.mesh.visible = w.mesh; p.flat.scale.copy(w.scale); p.flat.position.copy(w.fp); p.flat.quaternion.copy(w.fq); p.reach = w.reach; p.amp = w.amp; if (p.board) p.board.show = w.show || false; p.pose(w.pose, true); p.pos.copy(w.pos); p.group.rotation.copy(w.q); }
  function snap() { redraw(); renderer.getDrawingBufferSize(size); if (!tex || tex.image.width !== size.x || tex.image.height !== size.y) { tex?.dispose(); tex = new THREE.FramebufferTexture(size.x, size.y); tex.minFilter = tex.magFilter = THREE.LinearFilter; u.t.value = tex; } u.px.value.set(2.2 / size.x, 2.2 / size.y); renderer.copyFramebufferToTexture(tex); }

  // ---------- The boxes ----------
  const tapWord = (id, where) => { const [k] = id.split(':'); return k === 'food' ? '' : where === 'home' ? 'Tap or drag it out to take it with you' : closet && where !== 'eq' ? 'Tap to put it in the closet, or drag it onto you' : Object.values(worn(g)).includes(id) ? (id === 'top:own' ? 'What you landed in' : isWear(id) ? 'Tap to take it off' : 'Tap to put it away') : isWear(id) ? 'Tap to put it on, or drag it onto you' : 'Tap to carry it, or drag it onto you'; };
  function tell(id, where, words) { picked = id; cap.textContent = id ? name(id) : ''; note.textContent = words || (id ? tapWord(id, where) : closet ? 'Drag things in and out of the closet' : 'Drag things onto you to wear them'); const k = id?.split(':')[0], act = k === 'food' && g.control ? 'Eat it' : id === 'bag:bino' && g.bino?.can() ? 'Use them' : null; use.hidden = !act; use.textContent = act || ''; }
  function fill(sec, ids) {
    const grid = $('.grid', sec), k = sec.dataset.bag, cols = +getComputedStyle(root).getPropertyValue(`--${k}c`) || 5, rows = +getComputedStyle(root).getPropertyValue(`--${k}r`) || 2, n = cols * rows, last = Math.max(0, Math.ceil(ids.length / n) - 1), W = Object.values(worn(g)); page[k] = Math.min(page[k] || 0, last); $('.pages', sec).hidden = !last; $('.pages', sec).children[0].disabled = !page[k]; $('.pages', sec).children[1].disabled = page[k] === last; grid.style.setProperty('--c', cols); grid.textContent = '';
    for (let i = 0; i < n; i++) { const id = ids[page[k] * n + i], b = document.createElement(id ? 'button' : 'i'); b.className = 'cell'; if (id) { b.dataset.id = id; b.dataset.where = k; b.setAttribute('aria-label', name(id)); b.classList.toggle('on', W.includes(id)); const src = pic(id); if (src) b.innerHTML = `<img src="${src}" alt="" draggable="false">`; const c = count(g, id); if (c > 1) b.insertAdjacentHTML('beforeend', `<em>${c}</em>`); } grid.append(b); }
  }
  function paint() {
    const W = worn(g), L = list(g); for (const b of root.querySelectorAll('.slot')) { const id = W[b.dataset.slot]; b.querySelector('img')?.remove(); b.classList.toggle('full', !!id); if (id) { b.dataset.id = id; b.dataset.where = 'eq'; const src = pic(id); if (src) b.insertAdjacentHTML('beforeend', `<img src="${src}" alt="" draggable="false">`); } else delete b.dataset.id; b.setAttribute('aria-label', SLOTS[b.dataset.slot] + (id ? ': ' + name(id) : ', empty')); }
    const [a, b, c] = root.querySelectorAll('section'); fill(a, L.filter(isWear)); fill(b, L.filter((id) => !isWear(id))); c.hidden = !closet; if (closet) fill(c, list(g, true));
  }
  function act(fn, id) { const no = fn(); if (no) { tell(id, null, no); sfx.click(); shake = 0.3; } else { sfx.rustle(); sfx.pop(); pop = 1; tell(id && [...list(g), ...list(g, true)].includes(id) ? id : null, list(g, true).includes(id) ? 'home' : 'eq'); } if (g.player.cap) g.player.cap.visible = true; if (g.player.board) g.player.board.show = true; g.player.mesh.visible = true; paint(); }
  let shake = 0;
  const tap = (id, where) => { if (id.startsWith('food')) return tell(id, where); act(() => (where === 'home' ? bring(g, id) : closet && where !== 'eq' ? store(g, id) : Object.values(worn(g)).includes(id) ? unequip(g, id) : equip(g, id)), id); };
  function drop(id, from, t) { // t: whatever is under your finger
    const s = t?.closest('.slot')?.dataset.slot, sec = t?.closest('section')?.dataset.bag, body = t?.closest('.me'); if (body || s) { if (s && !fits(id, s)) return act(() => `That doesn’t go there. Try ${SLOTS[Object.keys(SLOTS).find((k) => fits(id, k))]?.toLowerCase() || 'eating it'}.`, id); if (from === 'eq' && !s) return; return act(() => equip(g, id, s), id); }
    if (sec === 'home') { if (from !== 'home') act(() => store(g, id), id); } else if (sec) { if (from === 'home') act(() => bring(g, id), id); else if (from === 'eq') act(() => unequip(g, id), id); }
  }

  // ---------- Hands on ----------
  const over = (e) => { ghost.style.display = 'none'; const t = document.elementFromPoint(e.clientX, e.clientY); ghost.style.display = ''; return t; };
  root.addEventListener('pointerdown', (e) => { if (drag) return; const b = e.target.closest('[data-id]'); if (b) drag = { id: b.dataset.id, where: b.dataset.where, x: e.clientX, y: e.clientY, p: e.pointerId, b, live: false }; else if (e.target.closest('.me') && !e.target.closest('.slot')) drag = { turn: true, x: e.clientX, p: e.pointerId }; else return; try { root.setPointerCapture(e.pointerId); } catch { /* already let go */ } e.preventDefault(); });
  root.addEventListener('pointermove', (e) => {
    if (!drag) { const b = e.target.closest?.('[data-id]'); if (e.pointerType === 'mouse' && b && picked !== b.dataset.id) tell(b.dataset.id, b.dataset.where); return; } if (e.pointerId !== drag.p) return; if (drag.turn) { push = (e.clientX - drag.x) * 0.012; spin += push; drag.x = e.clientX; return; }
    if (!drag.live && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7) { drag.live = true; ghost.src = thumbs.get(drag.id) || ''; ghost.classList.add('on'); drag.b.classList.add('gone'); root.classList.add('dragging'); tell(drag.id, drag.where); for (const q of root.querySelectorAll('.slot')) q.classList.toggle('yes', fits(drag.id, q.dataset.slot)); }
    if (drag.live) { ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-60%) rotate(-4deg)`; const t = over(e); for (const q of root.querySelectorAll('.slot, section, .me')) q.classList.toggle('hot', !!t && q.contains(t) && (!t.closest('.slot') || q.matches('.slot'))); }
  });
  const end = (e, dropped) => { if (!drag || e.pointerId !== drag.p) return; const d = drag; drag = null; if (d.turn) return; ghost.classList.remove('on'); root.classList.remove('dragging'); d.b.classList.remove('gone'); for (const q of root.querySelectorAll('.hot, .yes')) q.classList.remove('hot', 'yes'); if (!dropped) return; if (d.live) { const t = over(e); drop(d.id, d.where, t); } else tap(d.id, d.where); };
  root.addEventListener('pointerup', (e) => end(e, true)); root.addEventListener('pointercancel', (e) => end(e, false));
  root.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.id) { if (!e.detail) tap(b.dataset.id, b.dataset.where); return; } if (b.closest('.pages')) { const k = b.closest('section').dataset.bag; page[k] = (page[k] || 0) + (b.previousElementSibling ? 1 : -1); paint(); } }); // a keyboard's Enter comes through as a click with no count
  $('.x', root).onclick = () => M.close(); btn.onclick = () => { btn.blur(); M.open(); };
  use.onclick = () => { const id = picked; M.close(); if (id === 'bag:bino') g.bino.use(); else if (id?.startsWith('food')) eatOut(g, id.slice(5)); };

  // ---------- Open and shut ----------
  const free = () => !on && g.ready && !g.menu?.on && !g.map?.on && !g.flat && !g.sorry && !g.petting && !g.scoot && !g.renderOverride && (g.control || (g.seat && !g.taps?.some((o) => o.busy))) && !el.ask.classList.contains('on') && !el.choices.childElementCount;
  const M = { get on() { return on; }, free,
    // home: standing at the dresser, so the closet is open too. Resolves once you're done
    open(home = false) { if (on || (!home && !free())) return null; on = true; closet = home; spin = 0.32; push = 0; pop = 0; snap(); borrow(); if (g.player.board) g.player.board.show = true; if (g.player.cap) g.player.cap.visible = true; holdWaits(true); if (g.driving) hold(true); input.rest(); lookMode('free'); document.body.classList.add('packing'); root.classList.toggle('closet', home); root.classList.add('on'); paint(); tell(null); sfx.rustle(); return new Promise((r) => { done = r; }); },
    close() { if (!on) return; on = false; if (drag) { drag = null; ghost.classList.remove('on'); } giveBack(); root.classList.remove('on', 'dragging'); document.body.classList.remove('packing'); holdWaits(false); if (g.driving) hold(false); input.rest(true); g.trip.write?.(); g.snap = true; sfx.click(); const d = done; done = null; d?.(); },
    tick(dt) {
      if (want.length) { for (const id of want.splice(0, 5)) thumbs.set(id, shoot(id)); paint(); }
      const p = g.player; if (!drag?.turn) { push *= Math.exp(-dt * 4); spin += push; } pop = Math.max(0, pop - dt * 3.2); shake = Math.max(0, shake - dt); p.group.rotation.y = spin + (shake ? Math.sin(shake * 60) * 0.05 : 0); p.group.scale.setScalar(1 + Math.sin(pop * Math.PI) * 0.03); p.update(dt, 0); if (p.cap) p.cap.visible = true;
      renderer.setViewport(0, 0, innerWidth, innerHeight); renderer.render(back, flat); const r = me.getBoundingClientRect(), auto = renderer.autoClear, h = (p.o.h || 1) * 1.98, top = h + (p.board ? 0.12 : 0); renderer.autoClear = false; renderer.clearDepth(); cam.aspect = r.width / r.height; const f = Math.tan(cam.fov / 2 * Math.PI / 180), d = Math.max((top + 0.34) / 2 / f, 0.95 / f / cam.aspect); cam.position.set(0, h * 0.5 + 0.28, d); cam.lookAt(0, h * 0.5 - 0.02, 0); cam.updateProjectionMatrix(); renderer.setViewport(r.left, innerHeight - r.bottom, r.width, r.height); renderer.render(S, cam); renderer.setViewport(0, 0, innerWidth, innerHeight); renderer.autoClear = auto;
    },
  };
  addEventListener('resize', () => { if (!on) return; giveBack(); snap(); borrow(); paint(); });
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; if (!on) { if (e.code === 'KeyI' && !e.repeat && !typing()) { if (M.open()) e.stopImmediatePropagation(); } return; } e.stopImmediatePropagation();
    if ((e.code === 'Escape' || e.code === 'KeyI') && !e.repeat) { e.preventDefault(); M.close(); } else if (e.code === 'Tab') { const l = [...root.querySelectorAll('button')].filter((b) => !b.disabled && b.offsetParent), i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? l.length - 1 : 1) + l.length) % l.length]?.focus(); }
  }, true);
  g.everyFrame.add(() => { const v = free(); if (v !== btn.on) { btn.on = v; btn.classList.toggle('on', v); } }); return M;
}

// Leftovers, wherever you happen to be standing
export async function eatOut(g, kind) {
  const i = g.togo?.indexOf(kind) ?? -1; if (i < 0 || !g.control) return; const p = g.player, cam = g.camera, M = g.money, a = p.group.rotation.y; g.control = false; g.vel = 0; g.togo.splice(i, 1); carryTogo(g); const eye = new V3(p.pos.x, p.pos.y + 1.5, p.pos.z), look = new V3(eye.x + Math.sin(a) * 2, eye.y - 0.35, eye.z + Math.cos(a) * 2), aim = () => { cam.position.copy(eye); cam.fov = cam.aspect < 1 ? 64 : 52; cam.lookAt(look); }; g.cut(0.3); aim(); p.group.visible = false;
  await munch(g, kind, aim); const hurt = M.hearts < 3; if (hurt) M.hearts++; ui.say(null, FOODS[kind].ate + (hurt ? ' One heart back.' : ''), 4200); p.group.visible = true; g.cut(0.3); g.settle(); g.snap = true; g.control = true; g.grace = 2; g.trip.write?.();
}
