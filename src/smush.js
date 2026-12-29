// Running people over. They go flat as a crepe, stay that way until the car's off them, then peel up, pop back into shape and tell you about it.
// Children, and anybody pushing one, sail clean over the car instead. Nobody is ever hurt. You are, financially: a medical bill for everybody you hit, and a vet bill for the dogs.
import * as THREE from 'three';
import { angDiff, clamp, lerp, smooth } from './geo.js';
import { MONEY } from './config.js';
import { cash } from './money.js';
import { ui } from './ui.js';
import { sfx } from './audio.js';

const LINES = ['FLATTER THAN A CREPE AT JEANNINE’S', 'THAT WAS A NEIGHBOR', 'RIGHT OF WAY: THEIRS', 'THEY’RE FINE. THEY’RE FLAT, BUT THEY’RE FINE.', 'SPEED BUMP, WITH FEELINGS', 'THEY KNOW A LAWYER', 'LAMINATED'], DOGS = ['PANCAKE POODLE', 'THAT DOG HAS AN AGENT', 'SIT. STAY. FLAT.'], w = new THREE.Vector3();

export function createSmush(g) {
  const down = [], near = [], up = new Map(), N = g.npcs; let look = 0, n = 0;
  const root = (o) => { while (o.parent && o.parent !== g.scene) { if (o.userData.car) return null; o = o.parent; } return o.parent && !o.userData.car ? o : null; }; // whoever's inside a car is out of reach
  // Everybody and every dog within a street's width, looked up a few times a second
  const scan = (D) => { near.length = 0; g.scene.traverseVisible((o) => { const p = o.userData.person || o.userData.dog; if (!p || o === g.player.group || !root(o)) return; o.getWorldPosition(w); if (Math.hypot(w.x - D.x, w.z - D.z) < 17) { const P = o.userData.person || null, r = root(o), s = N.list.find((e) => e.kind === 'stroller' && e.root === r); near.push({ o, person: P, hop: r.userData.hop || (s ? r : P && (P.o.h || 1) < 0.88 ? P.flat : null) }); } }); };
  // Whose walk is on hold while they're down
  const owner = (d) => {
    if (d.root.userData.own) return d.root.userData.own;
    const P = d.person, wk = P && N.walkers.find((q) => q.p === P); if (wk) return { set: (v) => { wk.down = v; if (!v) { wk.fume = 2.6; wk.calm = 6; } } }; const T = N.tbone; if (T?.group && (T.group === d.root || d.root === T.p?.group)) return { set: (v) => { T.down = v; } }; const C = N.charlie; if (C && (d.root === C.group || d.root === C.man.group)) return { set: (v) => { C.down = v; } };
    let best = null, bd = 6; for (const V of N.visits.out) { const W = N.guests[V.k].walk, q = N.st.road.at(W.s, W.side * 11.2), l = Math.hypot(q.x - w.x, q.z - w.z); if (l < bd) { bd = l; best = V; } } if (best) return { set: (v) => { best.down = v; } }; const e = N.list.find((q) => q.objs.includes(d.root)); return e ? { set: (v) => { e.down = v; } } : null;
  };
  function squash(o, person, D) {
    o.getWorldPosition(w); const r = root(o), d = { o, person, root: r, t: 0, off: 0, up: 0, at: r.position.clone(), a: r.rotation.y }; d.own = owner(d); d.own?.set(true);
    if (person) { d.pose = person.poseName; d.reach = person.reach; person.reach = null; person.pose('star', 1); } else d.s = o.scale.clone(); down.push(d); sfx.splat({ x: w.x, y: 0, z: w.z }); if (!person) sfx.squeak(w); navigator.vibrate?.(70); D.kick?.(); const fee = person ? MONEY.medical : MONEY.vet, l = person ? LINES : DOGS; ui.alert(`${l[n++ % l.length]} −${cash(fee)}`, true); g.money.fee(fee, person ? 'Medical bill' : 'Vet bill');
  }
  const over = (D, o, pad, any) => { o.getWorldPosition(w); if (!any && Math.abs(w.y - D.ground) > 0.8) return false; const x = w.x - D.x, z = w.z - D.z, s = Math.sin(D.a), c = Math.cos(D.a); return Math.abs(x * c - z * s) < D.car.hw + pad && Math.abs(x * s + z * c) < D.car.half + pad; };
  function drive(D, dt) { if ((look -= dt) < 0) { look = 0.3; scan(D); } for (const q of near) if (q.hop && q.o.parent) { const v = up.get(q.hop); if (over(D, q.o, 0.7 + Math.abs(D.v) * 0.24, true)) { if (!v) sfx.whoosh?.(); up.set(q.hop, { y: v?.y || 0, on: 0.25 }); } }
    if (Math.abs(D.v) < 1.1) return; for (const q of near) if (!q.hop && q.o.visible && q.o.parent && !down.some((d) => d.o === q.o) && over(D, q.o, q.person ? 0.12 : 0.04)) squash(q.o, q.person, D); }
  // The same three beats as when it happens to you: flat, peeled up like paper, pop
  function tick(dt) {
    const D = g.driving || g.scoot?.D; if (D && !D.hold) drive(D, dt); for (const [o, v] of up) { v.on -= dt; v.y = lerp(v.y, v.on > 0 ? 2.35 : 0, Math.min(1, dt * (v.on > 0 ? 13 : 7))); if (v.on < 0 && v.y < 0.01) { o.position.y = 0; up.delete(o); } else o.position.y = v.y; }
    for (let i = down.length - 1; i >= 0; i--) {
      const d = down[i], p = d.person; d.t += dt; d.root.position.x = d.at.x; d.root.position.z = d.at.z; if (!d.o.parent || !d.root.parent) { d.own?.set(false); down.splice(i, 1); continue; } if (d.t < 1.4 || (D && over(D, d.o, 0.5))) d.off = 0; else d.off += dt; const t = d.off, q = p ? p.flat : d.o;
      if (p) {
        d.root.rotation.y = d.a; if (t < 0.45) { const k = clamp(d.t / 0.07, 0, 1), s = 1 + Math.exp(-d.t * 7) * Math.sin(d.t * 34) * 0.16; q.rotation.set(-Math.PI / 2, 0, 0); q.position.set(0, 0.09, 0.85); q.scale.set(1.16 * s, 1.1 / s, lerp(1, 0.012, k)); }
        else if (t < 1.25) { if (!d.up) { d.up = 1; sfx.peel(d.at); } const k = smooth((t - 0.45) / 0.8); q.rotation.set(-Math.PI / 2 * (1 - k), Math.sin(t * 16) * 0.35 * k, 0); q.position.set(0, lerp(0.09, 0, k), lerp(0.85, 0, k)); }
        else if (t < 1.7) { if (d.up < 2) { d.up = 2; sfx.pop(d.at); p.pose('rage'); } const k = (t - 1.25) / 0.45; q.rotation.set(0, q.rotation.y * 0.8, 0); q.position.set(0, 0, 0); q.scale.set(lerp(1.16, 1, k), lerp(1.1, 1, k), Math.max(0.012, 1 - Math.exp(-k * 5) * Math.cos(k * 14))); }
        else { q.scale.set(1, 1, 1); q.rotation.set(0, 0, 0); q.position.set(0, 0, 0); if (D) d.root.rotation.y = d.a += angDiff(d.a, Math.atan2(D.x - d.at.x, D.z - d.at.z)) * Math.min(1, dt * 6); if (t > 3.1) { p.pose(d.pose || null); p.reach = d.reach; d.own?.set(false); down.splice(i, 1); continue; } } p.update(dt, 0); // fists out, for a moment
      } else { const b = d.s; if (t < 0.5) q.scale.set(b.x * 1.45, b.y * 0.05, b.z * 1.45); else if (t < 1) { if (!d.up) { d.up = 1; sfx.pop(d.at); } const k = (t - 0.5) / 0.5; q.scale.set(b.x, b.y * (1 - Math.exp(-k * 5) * Math.cos(k * 14) * 0.9), b.z); } else { q.scale.copy(b); d.own?.set(false); down.splice(i, 1); } }
    }
  }
  return { tick, down };
}
