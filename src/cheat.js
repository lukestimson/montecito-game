// For testing: type the secret word on a keyboard and a million dollars lands in your pocket.
// The word itself isn't written down here, only its fingerprint.
import { sfx } from './audio.js';
import { ui } from './ui.js';

const LENGTH = 7, PRINT = 'a2229f588f0056c98ec46403cb28cdb09e9743d41809a71046fbf71ecb65d4f1', GIFT = 1000000;
const BUSY = 'wasdeqtvmx'; // keys that do something in the game, so walking about while you type doesn't spoil it
const hash = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('coast village:' + s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
let typed = '', owed = 0, last = -1e9;
export const typing = () => performance.now() - last < 1600; // halfway through a word, so the letter that opens your pack doesn't
// Listens from the moment the page opens, and ahead of the menu. Typed too early, or with the menu up, it's paid as soon as you're back on the street
addEventListener('keydown', async (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || !globalThis.crypto?.subtle) return; const k = (/^Key[A-Z]$/.test(e.code) ? e.code[3] : e.key || '').toLowerCase(); if (!/^[a-z]$/.test(k) || BUSY.includes(k)) return;
  if (k !== 'i') last = performance.now(); typed = (typed + k).slice(-LENGTH); if (typed.length < LENGTH || (await hash(typed)) !== PRINT) return; typed = ''; owed++; sfx.coin();
}, true);
export function createCheat(g) {
  g.everyFrame.add(() => { if (!owed || !g.ready || !g.trip?.step || g.trip.step === 'intro') return; const n = owed; owed = 0; g.money.change(n * GIFT); g.money.burst(g.player.pos, 26, true); sfx.coin(); ui.alert('OLD MONEY'); g.trip.write?.(); });
}
