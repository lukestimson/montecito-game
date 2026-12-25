// Gets you to the Vault door and through it on a ?skip=2&task=5 page. const V = await import('/tools/vault-check.js')
export const go = async (f, n = 3000) => { const g = window.__g; for (let i = 0; i < n && !f(g); i++) { window.__tick(1 / 60); if (i % 20 === 0) await new Promise((r) => setTimeout(r, 4)); else for (let k = 0; k < 4; k++) await null; } return JSON.stringify([g.control, g.shotFn?.t, g.shotFn?.dur, !!g.world]); };
export async function door() { const g = window.__g; await go((g) => g.objective, 600); g.player.pos.set(-73.9, 0, 71.65); await go((g) => g.objective && g.objective.x < -80 && g.control, 600); g.player.pos.set(-82.7, 0, 71.65); g.camYaw = -1.57; g.snap = true; await go((g) => !g.control && g.shotFn?.dur === 0.9 && g.shotFn.t > 0.86, 600); await go((g) => g.shotFn && g.shotFn.t < 0.6 && g.shotFn.t > 0.3, 100); return go((g) => true); }
export const opening = (t = 0.45) => go((g) => g.shotFn?.dur === 1.1 && g.shotFn.t > t, 400);
export async function inside() { await go((g) => g.world, 1200); return go(() => document.querySelector('#choices button'), 1500); }
export const run = (s) => { let n = Math.round(s * 60); return go(() => n-- <= 0, 5000); };
