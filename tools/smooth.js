// How smooth is it, really? Watches live frames in a visible tab: gaps between frames, CPU and GPU time, and how evenly the camera moves.
// const m = await import('/tools/smooth.js'); m.watch(); ... m.report([[0, 4], [4, 8]])  Ranges are intro beats, or seconds with report(ranges, 's')
let F = [], stop = null;
export function watch() {
  const g = window.__g, gl = g.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), raf = window.requestAnimationFrame, pend = []; let prev = 0; F = []; const t0 = performance.now();
  window.requestAnimationFrame = (fn) => raf.call(window, (t) => {
    if (fn.name !== 'frame') return fn(t);
    for (let i = 0; i < pend.length; i++) { const [q, f] = pend[i]; if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { f.gpu = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); pend.splice(i--, 1); } }
    const q = ext && gl.createQuery(); if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q); const n0 = g.renderer.info.render.frame, a = performance.now(); fn(t); const b = performance.now(); if (q) gl.endQuery(ext.TIME_ELAPSED_EXT); if (g.renderer.info.render.frame === n0) { if (q) gl.deleteQuery(q); F.skipped = (F.skipped || 0) + 1; return; }
    const c = g.renderOverride?.cam || g.camera, f = { t, d: t - prev, cpu: b - a, beat: g.beat?.() ?? null, s: (t - t0) / 1000, p: c.matrixWorld.elements.slice(12, 15), z: c.matrixWorld.elements.slice(8, 11), calls: g.renderer.info.render.calls, tris: g.renderer.info.render.triangles }; prev = t; F.push(f); if (q) pend.push([q, f]);
  }); stop = () => { window.requestAnimationFrame = raf; };
}
export const end = () => stop?.();
const q = (a, k) => { const s = a.filter((v) => v !== undefined).sort((x, y) => x - y); return s.length ? +s[Math.min(s.length - 1, Math.floor(s.length * k))].toFixed(1) : null; };
export function report(ranges, by = 'beat') {
  return { skipped: F.skipped || 0, rows: ranges.map(([a, b]) => {
    const l = F.filter((f) => f[by] !== null && f[by] >= a && f[by] < b), d = l.slice(1).map((f) => f.d), v = [], w = [];
    // Speed of the camera over screen time, frame by frame, compared with its neighbours: 0 is perfectly even
    for (let i = 1; i < l.length; i++) { v.push(Math.hypot(...l[i].p.map((x, j) => x - l[i - 1].p[j])) / l[i].d); w.push(Math.acos(Math.min(1, l[i].z.reduce((s, x, j) => s + x * l[i - 1].z[j], 0))) / l[i].d); }
    const rough = (u) => { const r = []; for (let i = 2; i < u.length - 2; i++) { const m = (u[i - 2] + u[i - 1] + u[i + 1] + u[i + 2]) / 4; if (m > 1e-6) r.push(Math.abs(u[i] - m) / m * 100); } return q(r, 0.5); };
    return { [by]: `${a}-${b}`, frames: l.length, gap: [q(d, 0.5), q(d, 0.95), q(d, 1)], late: d.filter((x) => x > q(d, 0.5) * 1.5).length, cpu: [q(l.map((f) => f.cpu), 0.5), q(l.map((f) => f.cpu), 1)], gpu: [q(l.map((f) => f.gpu), 0.5), q(l.map((f) => f.gpu), 0.95)], unevenPct: [rough(v), rough(w)], calls: l[l.length >> 1]?.calls, ktris: Math.round((l[l.length >> 1]?.tris || 0) / 1000) };
  }) };
}
