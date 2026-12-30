// What a player is allowed to say about themselves. Nobody can type anything: a player is one of the game's own characters, in the game's own clothes, on one of the game's own vehicles.
// The game checks with the same rules, so whatever gets this far is safe to draw.
export const WHO = { KENYA: 'mf', KOREA: 'mf', INDIA: 'mf', LA: 'mf', BLAKE: 'm' };
const HEX = /^#[0-9a-f]{6}$/i, WORD = /^[a-z][a-z0-9_-]{0,19}$/i, FLAGS = ['kurta', 'coat', 'capped', 'tuck'], HUES = ['topColor', 'under', 'trim', 'bottomColor', 'shoeColor', 'sole', 'vest', 'sash', 'scarf', 'shuka', 'tie', 'jacket', 'zip', 'stripe', 'popped', 'belt', 'cuff'], WORDS = ['shirt', 'sleeves', 'bottom', 'shoes'];
const int = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
export const KINDS = ['car', 'bike', 'scooter', 'moto'];
// { who, f, o: what they've put on since they landed, h: hat, v: [kind, type, color] they're on, or the one they left, at: where they left it [x, y, z in cm, heading, nose up, lean in thousandths], or null while they're on it }
export function cleanMeta(m) {
  if (!m || typeof m !== 'object' || !Object.hasOwn(WHO, m.who)) return null; const f = m.f === 1 ? 1 : 0; if (!WHO[m.who].includes(f ? 'f' : 'm')) return null; const o = {}, s = m.o && typeof m.o === 'object' ? m.o : {};
  for (const k of FLAGS) if (typeof s[k] === 'boolean') o[k] = s[k]; for (const k of HUES) if (s[k] === null || (typeof s[k] === 'string' && HEX.test(s[k]))) o[k] = s[k]; for (const k of WORDS) if (s[k] === null || (typeof s[k] === 'string' && WORD.test(s[k]))) o[k] = s[k];
  const out = { who: m.who, f, o, h: typeof m.h === 'string' && WORD.test(m.h) ? m.h : null, v: null, at: null }, v = m.v, at = m.at;
  if (Array.isArray(v) && KINDS.includes(v[0]) && WORD.test(String(v[1])) && HEX.test(String(v[2]))) { out.v = [v[0], String(v[1]), String(v[2])]; if (Array.isArray(at) && at.length === 6 && at.every((n) => int(n, -500000, 500000))) out.at = at.slice(); }
  return out;
}
// Where somebody is, in whole numbers: [clock ms, x, y, z in cm, heading in hundredths, what they're doing (0 out of sight, 1 on foot, 2 on wheels), speed in cm a second, steering in hundredths, nose up and lean in thousandths, which pose, flags (1 in the air, 2 run over, 4 standing still, 8 can't be hit)]
const LIMITS = [[0, 4e9], [-500000, 500000], [-20000, 20000], [-500000, 500000], [-400, 400], [0, 2], [-6000, 6000], [-100, 100], [-1600, 1600], [-1600, 1600], [0, 99], [0, 15]];
export const okState = (s) => s.length === LIMITS.length && s.every((n, i) => int(n, ...LIMITS[i]));
export const EMOTES = 4, MOST = 1000000; // how many gestures there are, and the most one bag can hold
