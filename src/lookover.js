// Looking over something big before you buy it: it turns in front of you, comes in other colors, and somebody's very happy when you say yes. Cars at the dealership, bikes at Mad Dogs & Englishmen.
import * as THREE from 'three';
import { lerp, smooth } from './geo.js';
import { clearBubbles } from './ui.js';
import { sfx } from './audio.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); let n = 0;
// o: { S: name, price, about, colors; x, y, z, a: where it is and which way it faces; i: the color it's in; paint(i); near: how far back to stand; up: how high to look; who, sold, short: what they say; say(text) }
// Comes back with the color you bought it in, or null
export async function lookOver(g, ui, o) {
  const pl = g.player, cam = g.camera, C = o.S.colors; g.control = false; g.vel = 0; ui.bars(true); clearBubbles(); pl.group.visible = false; const tidy = () => { ui.shop(null); ui.bars(false); pl.group.visible = true; }; g.temp.push(tidy);
  const c0 = cam.position.clone(), l0 = V3(0, 0, -4).applyQuaternion(cam.quaternion).add(c0), f0 = cam.fov, L = V3(); let t = 0, k = 0, got = null;
  const aim = (dt) => { t += dt; k = Math.min(1, k + dt / 0.9); const tall = cam.aspect < 1, low = innerHeight < 480, a = o.a + (o.from || 0) + Math.sin(t * 0.32 + 0.5) * (o.swing || 0.85), R = o.near * (tall ? 1.4 : 1), m = smooth(k), P = V3(o.x + Math.sin(a) * R, o.y + o.up + (tall ? 0.33 : 0.21) * R * (o.high || 1), o.z + Math.cos(a) * R), side = tall ? 0 : (low ? 0.14 : 0.17) * R; o.keep?.(P); cam.position.lerpVectors(c0, P, m); L.set(o.x + Math.cos(a) * side, o.y + o.up - (tall ? 0.16 * R : 0), o.z - Math.sin(a) * side); L.lerpVectors(l0, L.clone(), m); g.lookAtV = L.clone(); cam.fov = lerp(f0, tall ? 58 : 48, m); cam.lookAt(L); };
  for (;;) {
    ui.shop({ name: o.S.name, price: o.S.price, note: o.S.about }, {}); const i = await g.hold(ui.choose([{ label: 'I’ll take it', swatch: C[o.i] }, { label: 'Another color', swatch: C[(o.i + 1) % C.length] }, { label: 'Not today' }]), aim);
    if (i === 1) { o.i = (o.i + 1) % C.length; o.paint(o.i); sfx.whoosh(); continue; } if (i !== 0) break;
    if (!g.money.buy(o.S.price)) { o.say(o.short[n++ % o.short.length]); continue; }
    sfx.coin(); ui.alert(`ONE ${(o.S.short || o.S.name.replace(/^The /, '')).toUpperCase()}, SOLD`, true); ui.shop(null); o.say(o.sold[n++ % o.sold.length], 3.6); got = C[o.i]; await g.hold(new Promise((r) => setTimeout(r, 3000)), aim); break;
  }
  tidy(); g.temp.splice(g.temp.indexOf(tidy), 1); g.snap = true; return got;
}
