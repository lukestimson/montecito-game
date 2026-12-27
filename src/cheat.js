// For testing: type the secret word on a keyboard while you play and a million dollars lands in your pocket.
// The word itself isn't written down here, only its fingerprint.
import { sfx } from './audio.js';
import { ui } from './ui.js';

const LENGTH = 7, PRINT = 'a2229f588f0056c98ec46403cb28cdb09e9743d41809a71046fbf71ecb65d4f1', GIFT = 1000000;
export function createCheat(g) {
  let typed = ''; const hash = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('coast village:' + s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
  addEventListener('keydown', async (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || !/^Key[A-Z]$/.test(e.code) || g.menu?.on || !g.ready || !globalThis.crypto?.subtle) return; typed = (typed + e.code[3].toLowerCase()).slice(-LENGTH);
    if (typed.length < LENGTH || (await hash(typed)) !== PRINT) return; typed = ''; g.money.change(GIFT); g.money.burst(g.player.pos, 26, true); sfx.coin(); ui.alert('OLD MONEY'); g.trip.write?.();
  });
}
