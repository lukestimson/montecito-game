// A crowd of pretend players for trying out the room: node tools/play-crowd.js ws://localhost:8791/play [how many] [seconds] [x,z]
// They walk, drive, ride and wave in circles around a point (Coast Village Road by default). Needs the room running (see server/room/wrangler.jsonc).
const [url = 'ws://localhost:8791/play', n = '6', secs = '60', at = '0,8'] = process.argv.slice(2), [cx, cz] = at.split(',').map(Number), origin = url.includes('localhost') ? 'http://localhost:5187' : 'https://lukestimson.github.io';
const WHO = [['KENYA', 0], ['LA', 1], ['KOREA', 1], ['BLAKE', 0], ['INDIA', 0], ['LA', 0], ['KENYA', 1], ['KOREA', 0], ['INDIA', 1]], RIDES = [null, ['car', 'cabrio', '#f28dba'], null, ['bike', 'cruiser', '#5fa8a0'], null, ['scooter', 'tbone', '#d8232c'], ['moto', 'cbr', '#d8232c'], ['car', 'gwagon', '#17181b']];
const got = { s: 0, in: 0, out: 0, m: 0, e: 0, b: 0, g: 0, h: 0, bytes: 0 }, codes = {};
for (let i = 0; i < Number(n); i++) setTimeout(() => {
  const ws = new WebSocket(url, { headers: { origin } }), [who, f] = WHO[i % WHO.length], v = RIDES[i % RIDES.length], r = v ? 14 + i : 3 + (i % 5) * 1.3, sp = v ? 8 : 2.2, t0 = Date.now(), ph = i * 1.7; let k = 0, tick, down = 0;
  ws.onopen = () => {
    ws.send(JSON.stringify({ m: { who, f, o: i % 3 === 2 ? { topColor: '#d8232c' } : {}, h: i % 4 === 3 ? 'vault' : null, v, at: null } })); setInterval(() => ws.readyState === 1 && ws.send('ping'), 25000);
    tick = setInterval(() => { const t = Date.now() - t0, a = ph + t / 1000 * sp / r, flat = Date.now() < down; ws.send(JSON.stringify([t, Math.round((cx + Math.cos(a) * r) * 100), 0, Math.round((cz + Math.sin(a) * r) * 100), Math.round((Math.atan2(-Math.sin(a), Math.cos(a))) * 100), v ? 2 : 1, flat ? 0 : Math.round(sp * 100), v ? -20 : 0, 0, 0, 0, flat ? 6 : 0])); if (++k % 80 === 0) ws.send(JSON.stringify({ e: i % 4 })); }, 100);
  };
  ws.onmessage = ({ data }) => { got.bytes += data.length; if (data === 'pong') return; const q = JSON.parse(data); for (const key of Object.keys(q)) if (key in got) got[key]++; if (q.h) { down = Date.now() + 1800; setTimeout(() => ws.send(JSON.stringify({ d: 500 + i * 111 })), 350); } };
  ws.onclose = (e) => { clearInterval(tick); codes[e.code] = (codes[e.code] || 0) + 1; }; ws.onerror = () => { codes.error = (codes.error || 0) + 1; };
}, i * 60);
setTimeout(() => { console.log(JSON.stringify({ players: n, seconds: secs, got, closed: codes })); process.exit(); }, Number(secs) * 1000);
