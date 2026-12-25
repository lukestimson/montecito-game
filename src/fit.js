// One size for the whole interface, picked for the screen it's on. style.css is written in rem, so the root size is the only dial.
// A phone showing the desktop site (the way to fill a TV over screen mirroring) lays the page out 980 wide whatever its real size: the text has to shrink to suit a TV,
// while anything a thumb has to find stays the size it is on the phone. --p is one of the phone's own pixels.
const root = document.documentElement, lim = (v, a, b) => Math.min(b, Math.max(a, v)), forced = +new URLSearchParams(location.search).get('tv'); // ?tv=1.33 to try it on a computer
export const fit = { k: 1, p: 1, tv: false, short: false };
export function measure() {
  const W = innerWidth, H = innerHeight, wide = W > H, lo = Math.min(screen.width, screen.height), hi = Math.max(screen.width, screen.height), zoom = visualViewport?.scale || 1;
  const phone = navigator.maxTouchPoints > 0 && lo < 500, p = forced || (phone && W > (wide ? hi : lo) * 1.01 ? lim(zoom < 0.97 ? 1 / zoom : W / (wide ? hi : lo), 1, 3) : 1);
  const k = wide ? (H > 1000 ? Math.min(2, H / 1000) : lim(H / 650, 0.66, 1)) : p * lim(W / p / 390, 0.82, 1);
  Object.assign(fit, { k, p, tv: p > 1 && wide, short: wide && H < 540 });
  root.style.fontSize = 16 * k + 'px'; root.style.setProperty('--p', p + 'px');
  for (const [c, on] of [['tv', fit.tv], ['short', fit.short], ['narrow', W / k <= 600], ['slim', W / k <= 760 && !fit.short]]) root.classList.toggle(c, on);
}
measure(); addEventListener('resize', measure);
