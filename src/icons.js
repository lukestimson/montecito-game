// Extra pictures for the two action buttons. The first few live in index.html; these are added to both buttons here, each shown by its data-icon name.
const LINE = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';
const ICONS = {
  bulb: '<path d="M12 1.800a7 7 0 0 0-4 12.700V17h8v-2.500a7 7 0 0 0-4-12.700zM8.500 18.500h7v1.500h-7zM9.800 21.200h4.400v1.500H9.800z"/>',
  sofa: '<path d="M5 5h14v5.200a3 3 0 0 0-1.800 2.800v.8H6.800V13A3 3 0 0 0 5 10.200zM1.800 11.800h3.200v4h14v-4h3.200V19H20v2h-2.200v-2H6.200v2H4v-2H1.800z"/>',
  apple: '<path d="M12.700 6.200C12.500 4 13.700 2.200 16 1.800c.2 2.300-1.200 4-3.300 4.400zM12 7.600c1.200-.8 2.600-1.200 4-1 2.900.4 4.500 3 4.300 6-.3 4.600-3.300 9.200-6 9.200-.9 0-1.400-.4-2.300-.4s-1.400.4-2.300.4c-2.700 0-5.700-4.600-6-9.200-.2-3 1.400-5.600 4.300-6 1.400-.2 2.800.2 4 1z"/>',
  pan: '<path fill-rule="evenodd" d="M9 6a7.500 7.500 0 1 0 6.700 10.900L23 13.200l-1.200-2.400-5.300 2.700A7.500 7.500 0 0 0 9 6zm-.6 4a3.600 3.600 0 1 1 0 7.200 3.600 3.600 0 0 1 0-7.200z"/>',
  bin: '<path d="M9 2h6v2h5v2.500H4V4h5zM5.500 8h13l-1.200 14H6.700z"/>',
  sock: `<path ${LINE} d="M12 3v14M6 11l6 6 6-6M4 21h16"/>`,
  up: `<path ${LINE} d="M12 21V6M5.500 12 12 5.500l6.500 6.500M4 2.500h16"/>`,
  bino: '<path fill-rule="evenodd" d="M4.500 3h5v3h5V3h5l3 11.500a4.500 4.500 0 1 1-8.700 1.500V15h-3.600v1a4.500 4.500 0 1 1-8.700-1.500zM6 13.500a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600zm12 0a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600z"/>',
  plane: '<path d="M1.500 12.500 22.500 2l-5 18.500-5.600-4.600-3.200 4.600-.9-6.500L19 5.500 6 12.800z"/>',
  bike: '<g fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.500" cy="16" r="4"/><circle cx="18.500" cy="16" r="4"/><path d="M5.500 16 9 8.500h6.500L18.500 16M9 8.500 12 16h-6.500M12 16l3.500-7.500-.8-3H18M7 6.500h3.600"/></g>',
  door: '<path d="M5 2h11v2.500h-8.500v15H16V22H5zM15 7.500 21.500 12 15 16.500v-3h-5v-3h5z"/>',
  party: '<path d="M3 21.500 8 8l8 8zM13 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM19.500 9l.8 2.200 2.200.8-2.200.8-.8 2.200-.8-2.200-2.200-.8 2.200-.8zM18 2.500h2.500V5H18z"/>',
  moto: '<path fill-rule="evenodd" d="M5.200 11.800a4.700 4.700 0 1 0 4.600 5.700h3.600l2.500-4.300.9 1.400a4.700 4.700 0 1 0 1.900-1.200L16.300 8.500 18.800 7V4.800l-4.300.7-1 2 .9 1.700-3.400 1.600-6.500-2.600L2 8.900l3.900 2.900zM5.200 14.200a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600zm14 0a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600z"/>',
  bus: '<path fill-rule="evenodd" d="M4 2.500h16l1.500 2V18H20v3h-3.500v-3h-9v3H4v-3H2.500V4.500zM5 6v5.500h6V6zm8 0v5.500h6V6zM6.500 13.500a1.400 1.400 0 1 0 0 2.800 1.400 1.400 0 0 0 0-2.800zm11 0a1.400 1.400 0 1 0 0 2.800 1.400 1.400 0 0 0 0-2.800z"/>',
};
for (const b of document.querySelectorAll('#pets button')) b.insertAdjacentHTML('afterbegin', Object.entries(ICONS).map(([k, d]) => `<svg class="${k}" viewBox="0 0 24 24">${d}</svg>`).join(''));
{ const s = document.createElement('style'); s.textContent = Object.keys(ICONS).map((k) => `#pets [data-icon="${k}"] .${k}`).join(', ') + ' { display: block; }'; document.head.append(s); }
