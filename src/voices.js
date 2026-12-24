// Character voices. Uses the voices already on the player's device, so there is nothing to download:
// each character lists the voices that suit them best, then a pitch and speed so they still sound distinct anywhere.
import { isMuted } from './audio.js';

const M = ['Reed', 'Eddy', 'Rocko', 'Daniel', 'Aaron', 'Alex', 'Tom', 'Fred', 'Microsoft Guy', 'Microsoft Mark', 'Microsoft David', 'Google UK English Male', 'Arthur'], F = ['Samantha', 'Shelley', 'Flo', 'Sandy', 'Allison', 'Ava', 'Microsoft Aria', 'Microsoft Jenny', 'Microsoft Zira', 'Google US English', 'Karen', 'Google UK English Female'];
const v = (list, pitch, rate, f) => ({ list: [...list, ...(f ? F : M)], pitch, rate, f });
const CAST = {
  // Old men
  Tanto: v(['Grandpa', 'Ralph', 'Albert'], 0.72, 0.9), 'Gene Montesano': v(['Rocko', 'Grandpa', 'Ralph'], 0.88, 1), 'Terry Pillow': v(['Arthur', 'Daniel', 'Google UK English Male', 'Grandpa'], 0.8, 0.86),
  // Montecito ladies: high, nasal, fast
  Margot: v(['Sandy', 'Shelley'], 1.55, 1.18, 1), Bunny: v(['Flo', 'Kathy'], 1.75, 1.2, 1), Brenda: v(['Shelley', 'Samantha'], 1.45, 1.02, 1), Skye: v(['Samantha', 'Flo'], 1.3, 0.88, 1), Dottie: v(['Grandma', 'Kathy'], 1.15, 0.98, 1), Margaux: v(['Sandy', 'Flo'], 1.5, 1.04, 1), Candace: v(['Shelley', 'Sandy'], 1.7, 1.16, 1), Tiffani: v(['Kathy', 'Flo'], 1.4, 1.22, 1), Ellen: v(['Samantha', 'Kathy'], 1.02, 1.02, 1),
  'Baja girl': v(['Samantha', 'Ava', 'Allison'], 0.94, 0.92, 1),
  // Corporate men
  Preston: v(['Reed', 'Eddy', 'Daniel'], 0.86, 1.1), Chip: v(['Eddy', 'Reed'], 1.02, 1.2), 'Rob Lowe': v(['Reed', 'Tom', 'Alex'], 0.96, 1),
  // Everyone else
  Hudson: v(['Junior', 'Flo'], 1.85, 1.02),
  Pavo: v(['Eddy', 'Aaron', 'Alex'], 1, 0.96), 'Foreman Ray': v(['Rocko', 'Fred', 'Ralph'], 0.55, 0.96), Dale: v(['Rocko', 'Fred'], 0.78, 0.86), Bartender: v(['Reed', 'Aaron', 'Daniel'], 0.92, 1),
};
const you = { names: [], m: v(['Aaron', 'Eddy', 'Alex'], 1.12, 1.03), f: v(['Samantha', 'Ava'], 1.12, 1.03, 1), fem: false }, SILENT = ['Inventory', 'Baja Montecito', ''];
export const setPlayerVoice = (names, fem) => { you.names = names; you.fem = fem; };

const syn = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null; let all = [], busyTil = 0, job = 0, keep = null; const cache = new Map();
const load = () => { all = syn.getVoices().filter((q) => /^en/i.test(q.lang)); cache.clear(); }; if (syn) { load(); syn.addEventListener?.('voiceschanged', load); }
// Phones only allow speech after a tap has already started some
const wake = () => { removeEventListener('pointerdown', wake); removeEventListener('keydown', wake); if (syn) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; syn.speak(u); } }; addEventListener('pointerdown', wake); addEventListener('keydown', wake);
addEventListener('pagehide', () => hush());

function voiceFor(c) { if (cache.has(c)) return cache.get(c); const us = (q) => (/US/i.test(q.lang) ? 0 : 1); let hit = null; for (const n of c.list) { hit = all.filter((q) => q.name.startsWith(n)).sort((a, b) => us(a) - us(b))[0]; if (hit) break; } if (!all.length) return null; hit ||= all.find((q) => q.default) || all[0]; cache.set(c, hit); return hit; }
const clean = (t) => String(t).replace(/<[^>]+>/g, '').replace(/’/g, "'").replace(/½/g, ' and a half').replace(/\b[A-Z][A-Z'!-]{2,}\b/g, (w) => w.toLowerCase());
// How long a line takes out loud, so bubbles stay up until it's finished
export const spokenTime = (t) => 0.9 + clean(t).length * 0.064;

export function speak(who, text, { vol = 1, ambient = false } = {}) {
  if (!syn || isMuted() || SILENT.includes(who) || !text || document.hidden) return; const now = performance.now(); if (ambient && now < busyTil) return;
  const c = CAST[who] || (you.names.includes(who) ? (you.fem ? you.f : you.m) : null); if (!c) return; const id = ++job, said = clean(text);
  const go = () => { if (id !== job || isMuted()) return; const u = keep = new SpeechSynthesisUtterance(said), q = voiceFor(c); if (q) { u.voice = q; u.lang = q.lang; } else u.lang = 'en-US'; u.pitch = c.pitch; u.rate = c.rate; u.volume = Math.max(0.05, Math.min(1, vol)); u.onend = u.onerror = () => { if (id === job) busyTil = 0; }; syn.speak(u); };
  busyTil = now + spokenTime(text) * 1000 / c.rate; if (syn.speaking || syn.pending) { syn.cancel(); setTimeout(go, 70); } else go();
}
export function hush() { job++; busyTil = 0; syn?.cancel(); }
