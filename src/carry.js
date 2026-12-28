// Things you've bought, in your hands. A bag hangs straight down from the hand, long side along the way you walk, swinging a little; it rests on the ground if you kneel.
import * as THREE from 'three';
import { lerp } from './geo.js';

const q = new THREE.Quaternion(), w = new THREE.Quaternion(), e = new THREE.Euler(), h = new THREE.Vector3(), lift = new THREE.Vector3();
// slot: L or R for a hand of its own, T for leftovers, which go in whichever hand is free, or share one
export function hang(g, slot, tote) {
  const pl = g.player, held = g.hands ||= {}; let sw = 0; held[slot]?.removeFromParent(); held[slot] = tote; tote.grip?.(1); settle(g);
  pl.after = (dt) => {
    if (g.flat) return; const a = pl.amp, k = pl.o.h || 1; sw = lerp(sw, Math.sin(pl.ph) * 0.13 * a - a * 0.05, Math.min(1, dt * 9));
    for (const s in held) { const t = held[s], arm = pl.bone('fore' + t.side), out = t.side === 'R' ? -1 : 1; arm.updateWorldMatrix(true, false); arm.getWorldQuaternion(q).invert(); w.setFromEuler(e.set(0, pl.group.rotation.y + out * Math.PI / 2, -out * sw, 'YXZ')); t.quaternion.copy(q).multiply(w); t.position.set(0, -0.3, 0.012); arm.localToWorld(h.copy(t.position)); const low = pl.pos.y + 0.006 - (h.y + t.floor * k); if (low > 0) t.position.add(lift.set(0, low / k, 0).applyQuaternion(q)); if (t.shares) t.position.add(lift.set(Math.sin(pl.group.rotation.y) * 0.02 + out * Math.cos(pl.group.rotation.y) * 0.13, 0, Math.cos(pl.group.rotation.y) * 0.02 - out * Math.sin(pl.group.rotation.y) * 0.13).applyQuaternion(q)); }
  };
}
// Who hangs from which hand
function settle(g) {
  const pl = g.player, held = g.hands ||= {}, T = held.T; if (held.L) held.L.side = 'L'; if (held.R) held.R.side = 'R'; if (T) { T.side = held.L && !held.R ? 'R' : 'L'; T.shares = !!(held.L && held.R); }
  for (const s in held) pl.bone('fore' + held[s].side).add(held[s]); pl.carry = !!held.R || T?.side === 'R'; pl.carryL = !!held.L || T?.side === 'L';
}
export function letGo(g, slot) { const held = g.hands ||= {}; held[slot]?.removeFromParent(); delete held[slot]; if (slot !== 'T' && g.leather) g.leather[slot] = null; settle(g); }
// tote: its middle top is where the hand goes. floor: how far down its base is. side: which hand. kind: Homer's name for it, so it's still there after a break
export function carryBag(g, tote, side = 'R', kind = null) { (g.leather ||= {})[side] = kind; hang(g, side, tote); }
