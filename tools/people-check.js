// Every way people can meet on the sidewalk, one after another. Each number is a count of frames where someone stood inside someone else
export async function run(kinds = ['brenda', 'wayne', 'andreas', 'ryan', 'nicholas', 'dogs', 'car', 'car', 'car', 'stroller', 'stroller'], s0 = 118) {
  const S = window.S, C = window.C, g = window.__g, N = g.npcs, R = N.st.road, res = []; N.hazT = 9999; for (const k in N.next) N.next[k] = 9999; const was = g.flatten; g.flatten = () => {};
  for (const k of kinds) {
    S.look(); await S.on(s0, 8, 1); if (N.star) { N.guests[N.star].show(false); N.star = null; } N.clearHazards();
    if (N.guests[k]) { N.star = k; Object.assign(N.guests[k].walk, { s: s0 + 22, dir: -1, side: 1, a: null }); N.guests[k].show(true); N.add(N.strollers(R, s0 - 17, 1, 1)); } else N.add(k === 'dogs' ? N.dogMom(R, s0 + 20, 11, -1) : k === 'car' ? N.rogueCar(R, s0 + 32, -1, 1) : N.strollers(R, s0 + 20, -1, 1));
    for (let i = 0; i < 5; i++) Object.assign(N.walkers[i], { s: s0 - 7 + i * 4.5, side: 1, o: N.walkers[i].d, dir: i % 2 ? 1 : -1, goal: undefined }); const r = JSON.parse(await C.watch(k === 'car' ? 8 : 16)); res.push(`${k}: walkers ${r.walkers}, regular ${r.regular}, stroller ${r.stroller}, dogs ${r.dogs}, car ${r.car}, closest ${r.deepest.toFixed(2)}`);
  }
  g.flatten = was; return res.join('\n');
}
