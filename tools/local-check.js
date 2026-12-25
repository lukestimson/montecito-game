// Looks around Local in its own terms: u left to right along the front, n out toward the road. const O = await import('/tools/local-check.js'); on a ?skip=2&at=-400,55&yaw=0 page
import { look, at, T } from './scene.js';
const L = () => window.__g.street.local, g = () => window.__g;
export const eye = async (from, to, fov = 50) => { const a = L().at(from[0], from[2]), b = L().at(to[0], to[2]); look([a[0], from[1], a[1]], [b[0], to[1], b[1]], fov); await T(300); return 1; };
export const stand = async (u, n, turn = Math.PI, pitch = 0.2) => { look(); const q = L().at(u, n); await at(q[0], q[1], Math.atan2(L().at(0, 1)[0] - L().at(0, 0)[0], L().at(0, 1)[1] - L().at(0, 0)[1]) + turn, pitch); return g().player.pos.toArray(); };
// Walk with the real controls: up the way you face for so many seconds
export const walk = async (s, x = 0, y = 1) => { const n = Math.round(s * 60); for (let i = 0; i < n; i++) { g().input.x = x; g().input.y = y; window.__tick(1 / 60); if (i % 20 === 0) await T(4); } g().input.x = g().input.y = 0; const p = g().player.pos, A = L().at(0, 0), U = [L().at(1, 0)[0] - A[0], L().at(1, 0)[1] - A[1]], N = [L().at(0, 1)[0] - A[0], L().at(0, 1)[1] - A[1]], dx = p.x - A[0], dz = p.z - A[1]; return [dx * U[0] + dz * U[1], dx * N[0] + dz * N[1], p.y].map((v) => +v.toFixed(2)); };
