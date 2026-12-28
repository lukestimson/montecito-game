// Sunny Rose. A few steps down the sidewalk, then a pirouette, an arabesque, a leap and a curtsy. She takes it very seriously.
import * as THREE from 'three';
import { box, blob, ico, loft, xf, mesh, angDiff, lerp, clamp, smooth, HEX, OCT } from './geo.js';
import { makePerson } from './people.js';
import { bubble } from './ui.js';
import { linger } from './linger.js';

const LINES = ['The world is my studio.', 'That was a triple. You may clap.', 'I don’t smile. I’m in character.', 'The crosswalk is my barre.', 'I have rehearsal at four. This is also rehearsal.'];

// Where everything goes in each position. Arms: how far forward, how far out. foot: 1 is all the way up on her toes
const P = {
  plie: { spine: [0, 0, 0], armL: [-0.55, 0, 0.42], foreL: [-0.55, 0, -0.55], legL: [-0.62, 0, 0.42], shinL: [1.1, 0, -0.1], footL: 0, footR: 0, y: -0.112 },
  spin: { spine: [0, 0, 0], armL: [-0.95, 0, 0.5], foreL: [-0.55, 0, -0.95], legL: [0, 0, 0], shinL: [0, 0, 0], legR: [-0.35, 0, -1.0], shinR: [0.5, 0, 1.62], footL: 1, footR: 1, y: 0.085 },
  arabesque: { spine: [0.2, 0, 0], head: [-0.24, 0, 0], armL: [-1.95, 0, 0.1], foreL: [-0.04, 0, 0], armR: [0.1, 0, -1.35], foreR: [-0.05, 0, 0], legL: [0, 0, 0], shinL: [0, 0, 0], legR: [1.32, 0, -0.06], shinR: [0.04, 0, 0], footL: 1, footR: 1, y: 0.085 },
  gather: { spine: [0.08, 0, 0], armL: [-0.2, 0, 0.7], foreL: [-0.2, 0, -0.1], legL: [-0.7, 0, 0.1], shinL: [1.25, 0, 0], footL: 0, footR: 0, y: -0.14 },
  leap: { spine: [0.02, 0, 0], head: [-0.12, 0, 0], armL: [-1.8, 0, 0.25], foreL: [-0.05, 0, 0], armR: [-0.1, 0, -1.4], foreR: [-0.05, 0, 0], legL: [-1.32, 0, 0.04], shinL: [0.05, 0, 0], legR: [1.22, 0, -0.04], shinR: [0.1, 0, 0], footL: 1, footR: 1, y: 0 },
  fifth: { spine: [-0.04, 0, 0], head: [-0.08, 0, 0], armL: [-0.28, 0, 2.5], foreL: [-0.1, 0, 0.62], legL: [0, 0, -0.03], shinL: [0, 0, 0], footL: 1, footR: 1, y: 0.085 },
  curtsy: { spine: [0.3, 0, 0], head: [0.24, 0, 0], armL: [0.1, 0, 1.05], foreL: [-0.1, 0, 0.12], armR: [0.1, 0, -1.05], foreR: [-0.1, 0, -0.12], legL: [-0.75, 0, 0.12], shinL: [1.0, 0, 0], legR: [0.1, 0, 0.1], shinR: [0.85, 0, 0], footL: 0, footR: 0.8, y: -0.108 },
};
for (const q of Object.values(P)) { q.head ||= [0, 0, 0]; for (const b of ['arm', 'fore', 'leg', 'shin']) q[b + 'R'] ||= [q[b + 'L'][0], 0, -q[b + 'L'][2]]; }
// The dance: [starts at, position]. Three turns, then one more under raised arms
const DANCE = [[0, 'plie'], [0.5, 'spin'], [2.1, 'arabesque'], [3.25, 'gather'], [3.55, 'leap'], [4.1, 'plie'], [4.4, 'fifth'], [5.5, 'curtsy']], LONG = 6.7;
const BONES = ['spine', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR'];

export function makeSunny() {
  const skin = '#f8d6bd', hc = '#ecc968', hl = '#f8e29a', K = '#f4a9bd', K2 = '#fbd0da', K3 = '#fde6eb', p = makePerson({ fem: true, skin, hair: 'none', mouth: false, feet: false, hairColor: hc, browColor: '#b8934a', tilt: 0, eye: '#5f93a8', lid: '#efc3a8', topColor: K, sleeves: 'short', bottomColor: K3, h: 0.83, w: 0.68, arms: 0.84 });
  // Hair, parted in the middle, a rose over one ear. The long part swings out when she turns
  const cap = [loft([{ y: 0.262, x: 0.166, z: 0.156, oz: -0.014 }, { y: 0.33, x: 0.175, z: 0.172, oz: -0.014 }, { y: 0.41, x: 0.13, z: 0.133, oz: -0.012 }, { y: 0.438, x: 0.05, z: 0.06 }], hc, OCT, 0.07)];
  for (const s of [1, -1]) cap.push(xf(box(0.125, 0.06, 0.045, s > 0 ? hc : hl, 0.06), s * 0.066, 0.318, 0.138, s * 0.22, 0.22, s * -0.42), loft([{ y: -0.2, x: 0.01, z: 0.014, ox: s * 0.142, oz: 0.07 }, { y: -0.08, x: 0.024, z: 0.03, ox: s * 0.158, oz: 0.062 }, { y: 0.15, x: 0.024, z: 0.045, ox: s * 0.166, oz: 0.045 }, { y: 0.31, x: 0.026, z: 0.05, ox: s * 0.15, oz: 0.04 }], hl, HEX, 0.06));
  cap.push(xf(blob(0.042, '#e8557f', 0.12, 1, 0.12), 0.168, 0.325, 0.075), xf(blob(0.026, '#f78fae', 0.1, 0, 0.1), 0.192, 0.332, 0.09), ...[-0.6, 0.7].map((r) => xf(box(0.05, 0.022, 0.008, '#5e9a56', 0.05), 0.172, 0.3 + r * 0.03, 0.045 - r * 0.03, 1.3, 0, r)));
  // Not a smile. Not a frown
  cap.push(xf(box(0.066, 0.0105, 0.01, '#b9635f', 0), 0, 0.071, 0.142)); p.bone('head').add(mesh(cap));
  const hair = mesh([loft([{ y: -0.66, x: 0.05, z: 0.016, oz: -0.03 }, { y: -0.5, x: 0.118, z: 0.034, oz: -0.032 }, { y: -0.2, x: 0.142, z: 0.05, oz: -0.036 }, { y: 0.02, x: 0.155, z: 0.075, oz: -0.02 }, { y: 0.1, x: 0.13, z: 0.07, oz: 0 }], hc, OCT, 0.08), ...[-0.085, 0, 0.085].map((x, i) => loft([{ y: -0.6 - (i % 2) * 0.1, x: 0.012, z: 0.01, ox: x * 0.9, oz: -0.05 }, { y: -0.35, x: 0.032, z: 0.02, ox: x, oz: -0.068 }, { y: 0, x: 0.034, z: 0.03, ox: x, oz: -0.078 }], hl, HEX, 0.06))]); hair.position.set(0, 0.24, -0.075); p.bone('head').add(hair);
  // Tutu: four stiff layers of net, each one ruffled the other way
  const N = 22, ring = (o) => Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2, r = (i + o) % 2 ? 1 : 0.9; return [Math.sin(a) * r, Math.cos(a) * r]; }), tutu = mesh([[0.345, -0.052, K2, 0], [0.33, -0.036, K3, 1], [0.305, -0.018, K2, 0], [0.27, 0.0, K, 1]].map(([r, y, c, o]) => loft([{ y: y - 0.004, x: r, z: r * 0.96 }, { y: y + 0.006, x: r, z: r * 0.96 }, { y: y + 0.03, x: 0.115, z: 0.09 }], c, ring(o), 0.05))); tutu.position.y = -0.01; p.bone('spine').add(tutu);
  p.bone('spine').add(mesh([loft([{ y: 0.012, x: 0.112, z: 0.084 }, { y: 0.045, x: 0.1, z: 0.078 }], '#e8557f', OCT, 0.03), xf(blob(0.02, '#e8557f', 0.1, 0), 0, 0.03, 0.09), xf(box(0.05, 0.02, 0.01, '#f78fae', 0.04), 0.03, 0.03, 0.09, 0, 0, 0.4), xf(box(0.05, 0.02, 0.01, '#f78fae', 0.04), -0.03, 0.03, 0.09, 0, 0, -0.4)]));
  // Slippers on real ankles, ribbons crossed up the shin
  const feet = {}; for (const [q, s] of [['L', 1], ['R', -1]]) { const f = mesh([loft([{ y: -0.075, x: 0.03, z: 0.09, oz: 0.045 }, { y: -0.05, x: 0.035, z: 0.1, oz: 0.045 }, { y: -0.012, x: 0.031, z: 0.052, oz: 0.004 }, { y: 0.012, x: 0.027, z: 0.03 }], K, HEX, 0.03), xf(ico(0.012, 0, '#e8557f'), 0, -0.018, 0.06)]); f.position.set(0, -0.39, 0); const g = p.bone('shin' + q); g.add(f, mesh([0, 1, 2].flatMap((i) => [1, -1].map((d) => xf(box(0.082, 0.01, 0.084, '#e8557f', 0), 0, -0.335 + i * 0.04, 0, 0, 0, d * 0.32))))); feet[q] = f; }
  // cur: where she is now, k: how much of it is dance and how much is just walking
  const cur = Object.fromEntries(BONES.map((b) => [b, [0, 0, 0]])), D = { t: -1, k: 0, y: 0, up: [0, 0], turn: 0, whirl: 0, hop: 0 }; p.dance = D;
  p.after = (dt) => {
    const on = D.t >= 0, t = D.t; let pose = P.plie; if (on) for (const [at, name] of DANCE) if (t >= at) pose = P[name]; if (on && t > LONG - 0.35) pose = null;
    D.k += ((on && pose ? 1 : 0) - D.k) * (1 - Math.exp(-dt * 10)); const e = 1 - Math.exp(-dt * (pose === P.leap ? 16 : 9)); if (pose) { for (const b of BONES) for (let i = 0; i < 3; i++) cur[b][i] = lerp(cur[b][i], pose[b][i], e); D.y = lerp(D.y, pose.y, e); D.up[0] = lerp(D.up[0], pose.footL, e); D.up[1] = lerp(D.up[1], pose.footR, e); }
    if (D.k > 0.01) for (const b of BONES) { const r = p.bone(b).rotation, q = cur[b]; r.set(lerp(r.x, q[0], D.k), lerp(r.y, q[1], D.k), lerp(r.z, q[2], D.k)); }
    // Turns: three on one leg, one more with her arms up
    const a = on ? smooth(clamp((t - 0.55) / 1.55, 0, 1)) * 3 + smooth(clamp((t - 4.45) / 0.95, 0, 1)) : 0, was = D.turn; D.turn = a * Math.PI * 2; D.whirl = lerp(D.whirl, clamp((on ? D.turn - was : 0) / Math.max(dt, 0.001) / 13, 0, 1), 1 - Math.exp(-dt * 7)); D.hop = on ? Math.sin(clamp((t - 3.5) / 0.62, 0, 1) * Math.PI) * 0.34 : 0;
    p.lift(D.y * D.k + D.hop); ['L', 'R'].forEach((q, i) => { feet[q].rotation.x = D.k * (D.up[i] * 1.12 - (1 - D.up[i]) * (cur['leg' + q][0] + cur['shin' + q][0])); }); /* soles flat on the floor unless she's up on her toes */ hair.rotation.x = 0.03 + D.whirl * 0.62 + D.hop * 0.7 - (cur.spine[0] + cur.head[0]) * D.k * 0.4; tutu.scale.set(1 + D.whirl * 0.07, 1, 1 + D.whirl * 0.07); tutu.position.y = -0.01 + D.whirl * 0.012;
  }; return p;
}

export function createSunny(npcs) {
  const { scene, st } = npcs, R = st.road, p = makeSunny(), D = p.dance, S = { s: 0, dir: -1, side: 1, a: null, hold: 0 }; scene.add(p.group); let i = 0, gap = 1.6, line = 0, a;
  return { walk: S, p, show(on) { p.group.visible = on; a = undefined; S.hold = line = 0; D.t = -1; D.k = 0; gap = 1.6; }, keep: () => [{ x: p.pos.x, y: 1.3, z: p.pos.z, r: D.t >= 0 ? 0.6 : 0.36, w: 1.3 }],
    update(dt, g, pl) {
      const near = S.a === null ? 99 : Math.hypot(p.pos.x - pl.x, p.pos.z - pl.z), on = D.t >= 0, chat = linger(S, dt, near, !!g.petting, g.control, 4.6, 24), v = on || chat ? 0 : 0.95; S.a = 0;
      if (on) { D.t += dt; if (D.t > LONG) { D.t = -1; gap = chat ? 2.6 : 4.2; } } else if ((gap -= dt) < 0) D.t = 0;
      S.s += S.dir * (v + (!chat && D.hop > 0.01 ? 1.7 : 0)) * dt; const h = npcs.heading(R, S.s, S.side * 11.2, S.dir); a ??= h.a; a += angDiff(a, chat ? Math.atan2(pl.x - h.x, pl.z - h.z) : h.a) * Math.min(1, dt * 4); p.pos.set(h.x, 0, h.z); p.update(dt, v); p.group.rotation.y = a + D.turn;
      if (g.control && pl.y < 1) { const r = 0.55 + D.k * 0.2, ex = pl.x - h.x, ez = pl.z - h.z, d = Math.hypot(ex, ez) || 1; if (d < r) { pl.x += ex / d * (r - d); pl.z += ez / d * (r - d); } }
      if ((line -= dt) > 0 || !g.control || near > 7 || (on && D.t < 5.6)) return; bubble(p.group, LINES[i++ % LINES.length], { who: 'Sunny Rose', y: 1.85, t: 3.4, wait: near > 5 }); line = 5.5;
    } };
}
