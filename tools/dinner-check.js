// Plays the Los Arroyos task up to a chosen moment on a ?skip=2&task=3&dinner=arroyos page. const D = await import('/tools/dinner-check.js')
import { go } from './vault-check.js';
let n = 0, last = null; const g = () => window.__g;
// Counts camera shots from the moment you reach the patio, so shot(12, 0.5) is half a second into the twelfth
export async function start() { const P = g().street.places.arroyosDoor; await go((g) => g.objective, 900); n = 0; last = null; g().player.pos.set(P.x - 0.8, 0, P.z + 0.3); g().camYaw = 1.6; g().snap = true; return shot(1, 0.3); }
export async function shot(k, t = 0.3, choose) { for (let i = 0; i < 9000; i++) { const f = g().shotFn; if (f && f !== last) { last = f; n++; } const b = document.querySelectorAll('#choices button'); if (b.length && choose !== undefined) { b[choose].click(); await null; } if (n > k || (n === k && f && f.t >= t)) break; window.__tick(1 / 60); if (i % 30 === 0) await new Promise((r) => setTimeout(r, 2)); else for (let q = 0; q < 5; q++) await null; } return JSON.stringify([n, g().shotFn?.t, g().shotFn?.dur, !!g().world, g().control]); }
export const count = () => n;
// Walk up to a door on your own (not the task): await D.free('arroyosDoor'), then D.until(() => ...)
export async function until(fn, max = 6000, choose) { for (let i = 0; i < max; i++) { if (fn()) return i; const b = document.querySelectorAll('#choices button'); if (b.length && choose !== undefined) b[choose].click(); window.__tick(1 / 60); if (i % 20 === 0) await new Promise((r) => setTimeout(r, 4)); else for (let q = 0; q < 5; q++) await null; } return -1; }
export async function free(door) { const P = g().street.places[door]; await until(() => g().objective && g().control, 1500); await until(() => false, 90); g().player.pos.set(P.x + 0.2, P.y || 0, P.z + 0.2); g().snap = true; const a = await until(() => !g().control, 200), b = await until(() => !!g().world, 900); return JSON.stringify([a, b, g().world?.sound, !!g().objective]); }
