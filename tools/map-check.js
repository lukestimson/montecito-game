// Opens and shuts the paper map on its own, for looking at any moment of it.
// const K = await import('/tools/map-check.js'); await K.ready(); K.open(); await K.at(0.5) holds it half unfolded; K.go() lets it run
const zz = (ms) => new Promise((r) => setTimeout(r, ms)), G = () => window.__g;
export async function ready() { for (let i = 0; i < 150 && !(G()?.ready && G().map && G().control); i++) await zz(200); return { ready: !!G()?.ready, control: G().control, outside: G().outside }; }
export const open = () => { G().map.open(); return { on: G().map.on }; };
let real = null;
export async function at(t) { const M = G().map; real ||= M.tick; M.tick = (dt) => real(M.t < t - 0.004 ? Math.min(dt, (t - M.t) * 1.35) : 0); for (let i = 0; i < 100 && M.t < t - 0.01; i++) await zz(30); return M.t; }
export const go = () => { if (real) G().map.tick = real; real = null; };
export async function pace(sec = 2) { const l = []; let p = performance.now(); const end = p + sec * 1000; while (p < end) { await new Promise(requestAnimationFrame); const n = performance.now(); l.push(n - p); p = n; } l.sort((a, b) => a - b); return { frames: l.length, mid: +l[l.length >> 1].toFixed(1), p95: +l[Math.floor(l.length * 0.95)].toFixed(1), worst: +l.at(-1).toFixed(1) }; }
// Loads the page's map and holds it at a few moments in turn; call from a batch between screenshots
export async function start() { await ready(); open(); await zz(30); return G().map.t; }
