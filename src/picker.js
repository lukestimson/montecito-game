// Select character: everybody who can land in Montecito, each in a stucco niche under a tile roof.
// Point at one and they step out onto a tiled disc, hold their arms out and turn slowly. The names and buttons are ordinary page buttons laid over the picture.
import * as THREE from 'three';
import { TRAVELERS, idOf } from './config.js';
import { box, blob, cyl, xf, mesh, paint, clamp, lerp, smooth, angDiff, pick, rr, MAT } from './geo.js';
import { makePerson, TRAVELER_LOOKS } from './people.js';
import { fit } from './fit.js';

const CAST = TRAVELERS.flatMap((T) => Object.keys(T.names).map((k) => ({ T, k, fem: k === 'f', name: T.names[k], first: T.names[k].split(' ')[0], bio: T.bio[k] })));
const CW = 1.86, TALL = 2.1, TILT = 0.15, ROW = (TALL + 0.14) * Math.cos(TILT) + 1.56 * Math.sin(TILT) + 0.05, BACK = -0.42, OUT = 0.86, WALL = '#f6eee0', CLAY = '#c8683c', TILE = ['#2f6f8f', '#f2c14e', '#f6eee0', '#c8452f', '#3f8f7c'], $ = (s, r = document) => r.querySelector(s);
const NICHE = { KENYA: '#c9705a', KOREA: '#6f8fb8', INDIA: '#e0a03c', LA: '#7fb8a4', BLAKE: '#4d5a6b' };

export function createPicker(renderer) {
  const root = $('#pick'), cells = $('.cells', root), bio = $('p', root), go = $('.go', root), back = $('.back', root), note = $('small', root), S = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80); S.background = new THREE.Color('#f0a57c');
  S.fog = new THREE.Fog('#ffffff', 1e4, 1e5); S.add(new THREE.HemisphereLight('#fff0df', '#b3968a', 2.1)); // the same kinds of light as the street, so no shader has to be built twice
  const sun = new THREE.DirectionalLight('#ffd3a0', 2.7); sun.position.set(-6, 5.6, 15); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; S.add(sun, sun.target);
  let who = null, house = null, at = 0, over = -1, plan = '', shown = -2, done = null, me = 0;

  // ---------- The wall ----------
  function build(cols, rows, H) {
    house?.traverse((o) => o.geometry?.dispose()); house?.removeFromParent(); house = new THREE.Group(); S.add(house); const L = [], far = 26;
    const spot = (i) => { const r = Math.floor(i / cols), n = Math.min(cols, CAST.length - r * cols); return [(i - r * cols - (n - 1) / 2) * CW, -r * H]; };
    // One big sheet of stucco with an arch cut out of it for everybody
    const top = TALL + 0.18, sheet = new THREE.Shape([[-far, top], [-far, -rows * H - 9], [far, -rows * H - 9], [far, top]].map((p) => new THREE.Vector2(...p))), hw = 0.6, sh = 1.42;
    CAST.forEach((c, i) => {
      const [x, y] = spot(i), hole = [[-hw, 0], [hw, 0]]; for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI; hole.push([Math.cos(a) * hw, sh + Math.sin(a) * hw]); } sheet.holes.push(new THREE.Path(hole.map(([u, v]) => new THREE.Vector2(x + u, y + v))));
      L.push(xf(box(hw * 2.2, sh + hw + 0.2, 0.06, NICHE[idOf(c.T)], 0.02), x, y + (sh + hw) / 2, BACK - 0.36));
      // A tile border round the arch, and a row of tiles along the front of the ledge
      for (let k = 0; k <= 12; k++) { const a = k / 12 * Math.PI; L.push(xf(box(0.15, 0.09, 0.03, TILE[k % 2 ? 0 : 1], 0.05), x + Math.cos(a) * (hw + 0.055), y + sh + Math.sin(a) * (hw + 0.055), 0.012, 0, 0, a + Math.PI / 2)); } for (const s of [-1, 1]) for (let k = 0; k < 8; k++) L.push(xf(box(0.09, 0.165, 0.03, TILE[k % 2 ? 0 : 1], 0.05), x + s * (hw + 0.055), y + 0.09 + k * 0.172, 0.012));
    });
    const wall = new THREE.ExtrudeGeometry(sheet, { depth: 0.75, bevelEnabled: false }); wall.translate(0, 0, -0.75); L.push(paint(wall, WALL, 0));
    for (let r = 0; r < rows; r++) {
      const y = -r * H, n = Math.min(cols, CAST.length - r * cols), w = n * CW + 0.24; L.push(xf(box(w, 0.13, 1.62, CLAY, 0.03), 0, y - 0.075, 0.74)); for (let i = 0; i < Math.round(w / 0.31); i++) for (let j = 0; j < 5; j++) L.push(xf(box(0.295, 0.02, 0.305, CLAY, 0.1), -w / 2 + 0.155 + i * w / Math.round(w / 0.31), y - 0.006, 0.12 + j * 0.31));
      for (let i = 0; i < Math.round(w / 0.17); i++) L.push(xf(box(0.15, 0.1, 0.02, TILE[(i * 3) % 5], 0.06), -w / 2 + 0.085 + i * w / Math.round(w / 0.17), y - 0.075, 1.556));
    }
    // The roof line: rows of barrel tile, with bougainvillea spilling over it
    for (let i = 0; i < far * 2 / 0.3; i++) { const x = -far + i * 0.3; L.push(xf(cyl(0.15, 0.17, 0.75, 7, pick(['#c8683c', '#b95a32', '#d67c4c', '#c06038']), 0.06), x, top + 0.09, 0.22, 0, 1.12), xf(cyl(0.15, 0.17, 0.75, 7, pick(['#b95a32', '#c8683c', '#d2754a']), 0.06), x + 0.15, top + 0.3, -0.36, 0, 1.12)); } L.push(xf(box(far * 2, 0.12, 0.3, '#8a5a3c', 0.03), 0, top - 0.02, 0.12));
    for (const s of [-1, 1]) for (let v = 0; v < 9; v++) { const x0 = s * (cols * CW / 2 + 0.25 + v * 0.42), len = rr(0.7, 2.7) * (v % 3 ? 0.75 : 1); let x = x0; for (let d = -0.3; d < len; d += 0.085) { x += rr(-0.035, 0.035); const w = 0.2 * (1 - d / len * 0.7); for (let k = 0; k < 2; k++) L.push(xf(blob(rr(0.05, 0.1), pick(k ? ['#d43f8a', '#e0559c', '#c2327a', '#ea6fae'] : ['#5f8a4c', '#4f7a40', '#d43f8a']), 0.3, 0), x + rr(-w, w), top + 0.12 - d, rr(0.06, 0.14) + (d < 0 ? 0.55 : k * 0.07), rr(0, 6))); } }
    house.add(mesh(L));
    who.forEach((p, i) => { const [x, y] = spot(i); p.x = x; p.y = y; p.disc.position.set(x, y + 0.012, OUT); p.man.pos.set(x, y, p.man.pos.z); });
    const w = cols * CW / 2 + 2, m = Object.assign(sun.shadow.camera, { left: -w, right: w, top: TALL + 1.5, bottom: -rows * H - 0.5, near: 1, far: 40 }); m.updateProjectionMatrix(); sun.target.position.set(0, 0, 0);
  }
  function people() {
    who = CAST.map((c, i) => {
      const man = makePerson(TRAVELER_LOOKS[idOf(c.T)][c.k]), slices = []; man.pos.z = BACK; man.group.rotation.y = 0; S.add(man.group);
      for (let k = 0; k < 12; k++) { const g = new THREE.CylinderGeometry(0.4, 0.42, 0.03, 1, 1, false, k * Math.PI / 6, Math.PI / 6); slices.push(paint(g, TILE[k % 2 ? 2 : (i % 2 ? 0 : 3)], 0.05)); } slices.push(xf(cyl(0.13, 0.13, 0.036, 12, '#f2c14e', 0.04), 0, 0.001, 0)); const disc = mesh(slices, MAT, false); S.add(disc);
      const b = document.createElement('button'); b.innerHTML = `<span><b>${c.name}</b><i>${c.T.city}</i></span>`; b.setAttribute('aria-label', `${c.name}, ${c.T.city}. ${c.bio}`); cells.append(b);
      b.onpointerenter = (e) => { if (e.pointerType !== 'touch') over = i; }; b.onpointerleave = () => { if (over === i) over = -1; }; b.onfocus = () => { if (b.matches(':focus-visible')) at = i; };
      b.onclick = (e) => { if (at === i && !e.detail && b.dataset.on) return choose(); at = i; b.dataset.on = '1'; }; // from the keyboard, Enter a second time is a yes
      return { c, man, disc, b, x: 0, y: 0, out: 0, turn: 0 };
    });
  }

  // ---------- Fitting it to the screen ----------
  // The names keep their size, so the people get whatever room is left: try every sensible number of columns and take the one that draws them biggest
  function layout() {
    if (!who) people(); const W = innerWidth, H = innerHeight, rem = parseFloat(getComputedStyle(document.documentElement).fontSize), head = $('h2', root).getBoundingClientRect(), bar = $('.bar', root).getBoundingClientRect(), y0 = head.bottom + 0.4 * rem, y1 = bar.top - 0.5 * rem, plate = (fit.short ? 3 : 3.3) * rem, side = 0.5 * rem; let best = null;
    for (const cols of [9, 5, 3]) { const rows = Math.ceil(CAST.length / cols), s = Math.min((W - side * 2) / (cols * CW + 0.2), ((y1 - y0) / rows - plate) / ROW); if (!best || s > best.s * 1.02) best = { cols, rows, s }; }
    const c = Math.cos(TILT), sn = Math.sin(TILT), s = Math.max(18, Math.min(best.s, H * 0.3)), h = (ROW + plate / s) / c, key = [best.cols, best.rows, h.toFixed(2)].join(); if (key !== plan) { plan = key; build(best.cols, best.rows, h); }
    // Centre the rows in the space between the title and the bar
    const mid = (y0 + y1) / 2, cy = TALL - best.rows * h / 2; cam.left = -W / 2 / s; cam.right = W / 2 / s; cam.top = mid / s; cam.bottom = -(H - mid) / s; cam.position.set(0, cy + sn * 30, c * 30); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    for (const p of who) { const up = (y, z) => mid - ((y - cy) * c - z * sn) * s, X = W / 2 + p.x * s, a = up(p.y + TALL, 0), b = up(p.y - 0.14, 1.56) + s * 0.03, w = CW * s; Object.assign(p.b.style, { left: X - w / 2 + 'px', top: a + 'px', width: w + 'px', height: b - a + plate + 'px' }); p.b.style.setProperty('--plate', plate + 'px'); }
  }

  const look = () => (over >= 0 ? over : at), choose = () => done?.(CAST[at]);
  function label() { const i = look(), c = CAST[i], key = i * 100 + at; if (key === shown) return; shown = key; bio.innerHTML = `<b>${c.name}.</b> ${c.bio}`; go.textContent = at === me ? `Stay ${CAST[at].first}` : `Play as ${CAST[at].first}`; who.forEach((p, k) => { p.b.classList.toggle('at', k === at); p.b.classList.toggle('up', k === i); p.b.setAttribute('aria-pressed', String(k === at)); if (k !== at) delete p.b.dataset.on; }); }
  go.onclick = () => choose(); back.onclick = () => done?.(null);

  return {
    // now: who you are. lose: a trip is under way. Resolves to the one you picked, or null
    open(now, lose) {
      me = at = Math.max(0, CAST.findIndex((c) => idOf(c.T) === now.country && c.fem === !!now.fem)); over = -1; shown = -2; note.textContent = lose ? 'This starts a new trip and leaves this one behind.' : ''; note.hidden = !lose; root.classList.add('on'); document.body.classList.add('picking'); layout(); label(); who.forEach((p) => { p.out = p.turn = 0; p.man.pose(null); }); who[at].b.focus({ preventScroll: true });
      return new Promise((r) => { done = (c) => { done = null; root.classList.remove('on'); document.body.classList.remove('picking'); r(c); }; });
    },
    shut() { done?.(null); }, layout, get on() { return !!done; }, get at() { return CAST[at]; },
    key(e) {
      const cols = +plan.split(',')[0], n = CAST.length, d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols, KeyD: 1, KeyA: -1, KeyS: cols, KeyW: -cols }[e.code]; if (!d) return; e.preventDefault(); over = -1;
      let i = at + d; if (Math.abs(d) === 1) i = (i + n) % n; else if (i < 0 || i >= n) i = d > 0 && Math.floor(at / cols) < Math.floor((n - 1) / cols) ? n - 1 : at; at = i; who[i].b.focus({ preventScroll: true });
    },
    tick(dt) {
      if (!who) return; label(); const up = look();
      who.forEach((p, i) => {
        const m = p.man, on = i === up, was = p.out; p.out = clamp(p.out + (on ? 1 : -1) * dt * 2.1, 0, 1); const k = smooth(p.out); m.pos.z = lerp(BACK, OUT, k); m.group.scale.setScalar(1 + k * 0.05);
        if (on && p.out > 0.9) p.turn += dt * 0.95 * smooth((p.out - 0.9) / 0.1); else if (!on) p.turn += angDiff(p.turn, 0) * (1 - Math.exp(-dt * 9)); m.group.rotation.y = p.disc.rotation.y = p.turn;
        const pose = on && p.out > 0.72 ? 'spin' : null; if (m.poseName !== pose) m.pose(pose); m.update(dt, p.out !== was ? 1.9 : 0);
      });
    },
    draw() { renderer.render(S, cam); },
  };
}
