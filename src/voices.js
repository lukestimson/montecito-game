// Character voices: every line is a short recording (public/voices), read by a voice made up for that character. See tools/voices.
// A line with no recording stays a silent bubble; nothing ever falls back to a computer voice.
import { audible, duck, get, load, place, play } from './audio.js';
import { clean, lineKey } from './linekey.js';

const you = { names: [], id: '' }, dur = {}, raw = new Map(), J = (f) => get(f).then((b) => JSON.parse(new TextDecoder().decode(b))); let cast = {}, now = null, job = 0, soon = 0, line = null;
const known = J('voices/lines.json').then((c) => { cast = c; for (const w in c) Object.assign(dur, c[w]); }).catch(() => {});
const id = (who, text) => { const k = lineKey(you.names.includes(who) ? you.id : who, text); return k in dur ? k : null; };
export const setPlayerVoice = (names, fem, country) => { you.names = names; you.id = `${country} ${fem ? 'f' : 'm'}`; };
// Fetch what this trip can use in the background, a few small files at a time, so lines start the moment they're said
export async function warmVoices() {
  await known; if (navigator.connection?.saveData) return; const q = Object.keys(cast).filter((w) => w === you.id || !/^(KENYA|KOREA|INDIA|LA|BLAKE) /.test(w)).sort((a, b) => (b === you.id) - (a === you.id)).flatMap((w) => Object.keys(cast[w]));
  const lane = async () => { for (let k; (k = q.shift());) if (!raw.has(k)) await get(`voices/${k}.mp3`).then((b) => raw.set(k, b)).catch(() => {}); }; await Promise.all([lane(), lane(), lane()]);
}
// How long a line takes, so bubbles stay up until it's finished: the real length if it's recorded, a reading guess if not
export const spokenTime = (text, who) => { const k = who && id(who, text); return k ? dur[k] + 0.6 : 0.9 + clean(text).length * 0.05; };

// Is a line playing, or about to?
export const speaking = () => !!now || performance.now() < soon;
// p: where the speaker stands. ambient: someone in the background, who won't talk over a line that's already going
export async function speak(who, text, { p = null, vol = 1, ambient = false } = {}) {
  if (!audible() || !text || document.hidden) return; const k = id(who, text); if (!k || (ambient && now)) return;
  const mine = ++job, asked = performance.now(); line = k; soon = asked + 500; const b = await load(`voices/${k}.mp3`, raw.get(k)); if (!b || mine !== job || !audible() || performance.now() - asked > 1500) return;
  const q = p ? place(p, 5, 32) : { v: 1, pan: 0 }, v = vol * (0.25 + 0.75 * q.v) * (q.v > 0 ? 1 : 0); now?.stop(0.06); const h = now = play(b, { v, pan: q.pan * 0.7, to: 'voice' }); soon = 0; if (!h) return; duck(true);
  h.src.onended = () => { if (now === h) { now = null; duck(false); } };
}
// Stop one line, if it's the one being said
export const quiet = (who, text) => { if (line && line === id(who, text)) hush(); };
export function hush() { job++; soon = 0; line = null; now?.stop(0.08); now = null; duck(false); }
