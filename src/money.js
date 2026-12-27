// Your wallet, your three hearts, and the cash people drop on Coast Village Road.
import * as THREE from 'three';
import { box, cyl, xf, mesh, clamp, MAT } from './geo.js';
import { collide, hitsBuilding } from './street.js';
import { HOMES, MONEY } from './config.js';
import { ui, wait } from './ui.js';
import { sfx } from './audio.js';

export const cash = (n) => '$' + Math.round(n).toLocaleString('en-US');
const rnd = (a, b) => a + (b - a) * Math.random(), $ = (s) => document.querySelector(s), V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- What it looks like on the ground ----------
const GREEN = ['#7fae6a', '#74a561', '#8ab876'], EDGE = '#d9e6c6', BAND = '#f0d9a0';
const wad = (x, y, z, ry = 0, i = 0) => [xf(box(0.4, 0.1, 0.19, EDGE, 0.03), x, y, z, ry), xf(box(0.404, 0.018, 0.194, GREEN[i % 3], 0.03), x, y + 0.045, z, ry), xf(box(0.404, 0.018, 0.194, GREEN[(i + 1) % 3], 0.03), x, y - 0.045, z, ry), xf(box(0.09, 0.108, 0.2, BAND, 0.02), x, y, z, ry), xf(cyl(0.045, 0.045, 0.012, 8, '#4f7f42', 0), x + Math.cos(ry) * 0.125, y + 0.054, z - Math.sin(ry) * 0.125, ry)];
const stack = () => [...wad(0, 0.05, -0.1, 0.05, 0), ...wad(0.01, 0.05, 0.11, -0.07, 1), ...wad(-0.02, 0.152, 0.01, 0.12, 2), ...wad(0.03, 0.254, 0, -0.32, 1)];
// The big one: a gym bag somebody forgot to zip up
const duffel = () => {
  const NAVY = '#27466b', l = [];
  l.push(xf(box(0.86, 0.26, 0.44, NAVY, 0.05), 0, 0.14, 0), xf(box(0.9, 0.12, 0.36, '#1f3957', 0.05), 0, 0.1, 0)); for (const s of [1, -1]) l.push(xf(cyl(0.2, 0.2, 0.05, 8, '#1f3957'), s * 0.44, 0.15, 0, 0, 0, Math.PI / 2), xf(box(0.05, 0.3, 0.47, '#e9d9b4'), s * 0.22, 0.14, 0), xf(box(0.86, 0.07, 0.09, '#1f3957'), 0, 0.29, s * 0.21, 0, s * 0.5));
  l.push(...wad(-0.2, 0.29, 0, 0.3, 0), ...wad(0.2, 0.3, 0.03, -0.25, 1), ...wad(0.02, 0.36, -0.03, 1.2, 2), ...wad(0, 0.42, 0.04, 0.1, 0), ...wad(-0.32, 0.36, 0.05, 1.5, 1)); for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * Math.PI; l.push(xf(box(0.12, 0.03, 0.045, '#e9d9b4'), Math.cos(a) * 0.22, 0.24 - Math.sin(a) * 0.12, s * (0.25 + Math.sin(a) * 0.05), 0, 0, -(a + Math.PI / 2))); }
  return l;
};
const beam = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float t; void main(){ float a=pow(1.-u.y,2.2)*(.34+.06*sin(t*2.4)); gl_FragColor=vec4(.5,.95,.42,a);}' });
const RING = new THREE.MeshBasicMaterial({ color: '#8be06a', transparent: true, opacity: 0.6, depthWrite: false });

export function createMoney(g, old) {
  const { scene } = g, road = g.street.road, M = { cash: old?.cash ?? MONEY.start, hearts: old?.hearts ?? 3, homes: old?.homes || [], pick: old?.pick || null, found: old?.found || 0, shifts: old?.shifts || 0, best: old?.best || 0, jobs: old?.jobs || {}, off: false }, live = []; let next = 13, heal = 0, shown = M.cash, told = !!M.found, sale = 0;
  // ---------- On screen ----------
  const box0 = $('#cash'), num = box0.querySelector('b'), hearts = [...box0.querySelectorAll('.hearts svg')], goal = box0.querySelector('small'), bar = box0.querySelector('u'), earn = $('#earn'); let text = '', hint = '', at = -1;
  const home = (id) => HOMES.find((h) => h.id === id), aim = () => (M.pick && !M.homes.includes(M.pick) ? home(M.pick) : null);
  const draw = () => {
    const t = cash(shown); if (t !== text) num.textContent = text = t; hearts.forEach((h, i) => h.classList.toggle('gone', i >= M.hearts)); const A = aim(), n = A ? `${A.short}: ${cash(A.down)}` : ''; if (n !== hint) { goal.textContent = hint = n; box0.classList.toggle('goal', !!A); } const w = A ? Math.round(clamp(shown / A.down, 0, 1) * 200) / 2 : 0; if (w !== at) { at = w; bar.style.width = w + '%'; box0.classList.toggle('full', w >= 100); }
  };
  // A number that pops out beside the wallet: + for found, - for spent
  const pop = (n) => { const d = document.createElement('div'); d.className = n < 0 ? 'less' : ''; d.textContent = (n < 0 ? '−' : '+') + cash(Math.abs(n)); earn.append(d); setTimeout(() => d.remove(), 1900); box0.classList.remove('bump'); void box0.offsetWidth; box0.classList.add('bump'); };
  const change = (n) => { M.cash = Math.max(0, Math.round(M.cash + n)); if (n) pop(n); };

  // ---------- Loose bills: up into your pocket, or all over the street ----------
  const N = 26, bills = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.24, 0.11), new THREE.MeshStandardMaterial({ color: '#8fbf78', side: THREE.DoubleSide, roughness: 0.9, flatShading: true }), N), fly = [], o3 = new THREE.Object3D(); bills.frustumCulled = false; bills.visible = false; scene.add(bills);
  const burst = (p, n, out) => { for (let i = 0; i < n && fly.length < N; i++) { const a = rnd(0, 6.283), v = out ? rnd(1.6, 4.4) : rnd(0.2, 0.9); fly.push({ p: V3(p.x, (p.y || 0) + (out ? 0.3 : 0.45), p.z), v: V3(Math.cos(a) * v, out ? rnd(3.4, 6.2) : rnd(1.8, 3), Math.sin(a) * v), r: [rnd(0, 6), rnd(0, 6), rnd(0, 6)], w: rnd(4, 11), t: 0, out, life: out ? rnd(2, 3) : 0.62 }); } };
  const flutter = (dt) => {
    if (!fly.length) { bills.visible = false; return; } bills.visible = true; const me = g.player.pos; o3.scale.setScalar(0); o3.updateMatrix(); for (let i = fly.length; i < N; i++) bills.setMatrixAt(i, o3.matrix);
    for (let i = fly.length - 1; i >= 0; i--) { const b = fly[i]; b.t += dt; if (b.t > b.life) { fly.splice(i, 1); continue; } if (b.out) { b.v.y -= 9 * dt; b.v.multiplyScalar(1 - dt * 1.6); if (b.v.y < -1.1) b.v.y = -1.1; } b.p.addScaledVector(b.v, dt); if (!b.out) { const k = clamp(b.t / b.life, 0, 1) ** 2; b.p.lerp(V3(me.x, me.y + 0.95, me.z), k * 0.5); } if (b.p.y < 0.05) { b.p.y = 0.05; b.v.set(0, 0, 0); b.w = 0; } for (let j = 0; j < 3; j++) b.r[j] += b.w * dt * (0.5 + j * 0.3); }
    fly.forEach((b, i) => { o3.position.copy(b.p); b.w ? o3.rotation.set(...b.r) : o3.rotation.set(-Math.PI / 2, 0, b.r[2]); o3.scale.setScalar(Math.min(1, (b.life - b.t) * 4)); o3.updateMatrix(); bills.setMatrixAt(i, o3.matrix); }); bills.count = N; bills.instanceMatrix.needsUpdate = true;
  };

  // ---------- Cash on the ground ----------
  const S = mesh(stack()), B = mesh(duffel()), tube = new THREE.CylinderGeometry(0.42, 0.5, 2.6, 9, 1, true), ring = new THREE.RingGeometry(0.46, 0.6, 12); tube.translate(0, 1.3, 0); ring.rotateX(-Math.PI / 2);
  const free = (x, z) => { const q = V3(x, 0, z); collide(q, 0.6); return Math.hypot(q.x - x, q.z - z) < 0.01 && !hitsBuilding(x, z) && Math.abs(g.street.groundY(x, z)) < 0.25 && live.every((c) => Math.hypot(c.x - x, c.z - z) > 9); };
  const drop = (x, z, v) => { const m = new THREE.Group(), it = new THREE.Mesh((v >= 20000 ? B : S).geometry, MAT); it.castShadow = true; it.scale.setScalar(v >= 20000 ? 1.05 : 1.3); const r = new THREE.Mesh(ring, RING); r.position.y = 0.05; m.add(it, new THREE.Mesh(tube, beam), r); m.position.set(x, g.street.groundY(x, z), z); scene.add(m); live.push({ m, it, r, x, z, v, t: 0 }); return live.at(-1); };
  const worth = () => (Math.random() < 0.15 ? 20000 : Math.round((Math.random() < 0.75 ? rnd(10, 14) : rnd(14, 18)) * 10) * 100);
  const scatter = () => {
    const p = g.player.pos, pr = road.project(p.x, p.z); if (Math.abs(pr.d) > 20) return false; const w = g.travelDir(), side = pr.d >= 0 ? 1 : -1;
    for (let i = 0; i < 18; i++) { const s = pr.s + (Math.random() < 0.78 ? w : -w) * rnd(15, 36), d = (Math.random() < 0.8 ? side : -side) * rnd(10, 12.8); if (s < 50 || s > road.length - 14) continue; const q = road.at(s, d); if (free(q.x, q.z)) { drop(q.x, q.z, worth()); return true; } } return false;
  };
  const take = (c) => { live.splice(live.indexOf(c), 1); scene.remove(c.m); change(c.v); M.found++; burst(c.m.position, c.v >= 20000 ? 16 : 9); sfx.coin(); sfx.rustle(); if (c.v >= 20000) ui.alert('SOMEBODY’S GYM BAG'); else if (M.found === 1) ui.hint('Finders keepers. That’s how this town was built', 4200); g.trip.write?.(); };

  Object.assign(M, {
    live, drop, scatter, burst, home, aim, change, own: (id) => M.homes.includes(id), short: (n) => Math.max(0, n - M.cash),
    // Pay for something. story: a task sent you here, so if you can't afford a single thing on the shelf (least) it's a gift. Says so and returns false when you're short
    buy(n, { story, least = n } = {}) { if (M.cash >= n) { change(-n); return true; } if (story && M.cash < least) { ui.alert('ON THE HOUSE'); return true; } sfx.nope(); ui.alert(`${cash(M.short(n))} SHORT`); return false; },
    // A bill you can't argue with. Never takes more than you have
    fee(n, what) { const k = Math.min(M.cash, n); if (k) { change(-k); burst(g.player.pos, 18, true); sfx.rustle(); g.trip.write?.(); } ui.hint(k === n ? `${what}: ${cash(n)}` : `${what}: ${cash(n)}. ${k ? `You had ${cash(k)}. They took it` : 'You’re broke. They let it go'}`, 4200); },
    // Run over: a heart, and the medical bill
    hurt() { M.hearts = Math.max(0, M.hearts - 1); heal = 0; g.after(0.35, () => M.fee(MONEY.medical, 'Medical bill')); },
    dead: () => M.hearts <= 0,
    // Out of hearts. Cottage Urgent Care puts you back together, for a price. Mid-task they come to you, so you never lose your place
    async die() {
      if (M.dying) return; M.dying = true; g.control = false; g.npcs.clearHazards(); await ui.fade(true, 650); const n = Math.round(Math.min(M.cash * 0.25, 40000)), far = g.roaming && !g.world; sfx.alarm(); ui.marker(`You died<small>${far ? 'A little. Cottage Urgent Care put you back together.' : 'A little. Cottage Urgent Care came to you.'}<br>${n ? `That’ll be ${cash(n)}.` : 'They felt bad and didn’t charge you.'}</small>`);
      M.hearts = 3; heal = 0; if (far) g.exit(...MONEY.clinic); await wait(3400); ui.marker(''); if (n) { change(-n); sfx.coin(); } g.grace = 4; g.vel = 0; g.snap = true; g.control = true; M.dying = false; g.trip.write?.(); await ui.fade(false, 600);
    },
    rest() { M.hearts = 3; heal = 0; },
    save: () => ({ cash: M.cash, hearts: M.hearts, homes: M.homes, pick: M.pick, found: M.found, shifts: M.shifts, best: M.best, jobs: M.jobs }),
    update(dt) {
      const gap = M.cash - shown; shown = Math.abs(gap) < 1 ? M.cash : shown + gap * (1 - Math.exp(-dt * 7)); draw(); flutter(dt); if (g.control && M.hearts < 3 && (heal += dt) > MONEY.heal) { heal = 0; M.hearts++; }
      if (!g.outside || g.world) return; sale += dt; beam.uniforms.t.value = sale; const p = g.player.pos;
      for (const c of [...live]) { c.t += dt; const d = Math.hypot(c.x - p.x, c.z - p.z); c.it.rotation.y += dt * 1.15; c.it.position.y = 0.16 + Math.sin(c.t * 2.3) * 0.05; c.r.scale.setScalar(1 + Math.sin(c.t * 2.3) * 0.07); c.m.scale.setScalar(clamp(c.t * 3, 0.01, 1)); if (g.control && d < 1.05 && p.y - c.m.position.y < 1.3) { take(c); continue; } if (d > 95 || (c.t > 100 && d > 40)) { live.splice(live.indexOf(c), 1); scene.remove(c.m); } else if (!told && d < 16 && g.control) { told = true; ui.hint('Cash on the ground. Walk over it', 4200); } }
      if (!M.off && g.control && (next -= dt) < 0) next = live.length < 3 && scatter() ? rnd(...MONEY.every) : 4;
    },
  }); draw(); return M;
}
