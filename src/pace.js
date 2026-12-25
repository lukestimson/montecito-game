// Frame timing. A screen refreshes on an even beat, but browsers report it a little unevenly and heavy scenes miss a beat now and then.
// Each frame counts as a whole number of refreshes, so everything moves in equal steps. If a computer can't keep up, the picture gets a touch softer instead of stuttering.
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
export function createPace(renderer, resize) {
  let prev = 0, P = 1 / 60, owe = 0, fastest = 1, n = 0, late = 0, bad = 0, cuts = 0, every = 1, turn = 0; const gaps = [];
  return {
    // Seconds to move the game forward by, or 0 to sit this refresh out
    step(now, drawing) {
      if (every > 1 && drawing && turn++ % every) return 0; const d = (now - prev) / 1000; prev = now; if (!(d > 0.0005)) return 0;
      if (d < 0.05) { gaps.push(d); if (gaps.length > 31) gaps.shift(); P = mid(gaps); if (gaps.length > 20 && P < fastest) fastest = P; }
      const k = Math.max(1, Math.round((d + owe) / P)), dt = k * P; owe = Math.max(-P, Math.min(P, owe + d - dt));
      // One second at a time: if a fifth of the frames come late, twice in a row, draw fewer pixels
      if (drawing && d < 0.25) { n++; if (d > fastest * every * 1.5) late++; if (n >= 70) { bad = late / n > 0.2 ? bad + 1 : 0; n = late = 0; if (bad > 1) { bad = 0; const r = renderer.getPixelRatio(); if (cuts < 3 && r > 1.05) { cuts++; renderer.setPixelRatio(Math.max(1, r * 0.82)); resize(); } else if (every === 1 && fastest < 0.012) { every = 2; gaps.length = 0; } } } }
      return Math.min(dt, 0.05);
    },
    get state() { return { refresh: Math.round(1 / P), fastest: Math.round(1 / fastest), cuts, every }; },
  };
}
