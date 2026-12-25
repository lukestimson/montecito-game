// Switches worth changing in one place.
export const CONFIG = {
  showAddress: true, // paints "1284" on the wall at the Baja Vault
};

// The real caps for sale in the Baja Vault. Prices are from bajamontecito.co (24 December 2026).
export const SHOP = {
  url: 'https://bajamontecito.co',
  off: 20, // percent off, friends and family
  code: 'VAULT20', // your Shopify discount code. The game shows it, and every link applies it at checkout. Ends January 31, 2027: set it to '' when it does
  all: '/collections/all', // where "Shop all" goes
  caps: [
    { kind: 'wool', short: 'Wool Montecito', name: 'The Wool Montecito Cap', price: 88, handle: 'montecito-wool-cap', line: 'Wool. For those brutal sixty-degree winters.' },
    { kind: 'cowboy', short: 'Surfing Cowboy', name: 'The Dual Tone Surfing Cowboy Cap', price: 68, handle: 'the-dual-tone-surfing-cowboy-cap', line: 'A cowboy with a surfboard. So, everyone’s dad here.' },
    { kind: 'shelton', short: 'Jeff Shelton', name: 'The Jeff Shelton Passion Tile Cap', price: 68, handle: 'jeff-shelton-passion-tile-cap', line: 'Jeff Shelton drew that tile. Yes, that Jeff Shelton.' },
  ],
};

// What Homer sells you in his shop. Best sellers, prices and links are from homermaker.com (25 December 2026).
export const HOMER = {
  url: 'https://www.homermaker.com',
  all: '/collections/all',
  note: 'Homer, 1129 Coast Village Road',
  hello: 'Three things everybody leaves with. Go on, pick one up.',
  sold: 'Good. Now go scuff it up. It only gets better.',
  bye: 'No rush. Leather is patient.',
  items: [
    { kind: 'belt', short: 'Garrison Belt', name: 'Garrison Leather Belt', price: 265, handle: 'garrison-belt-1-1-2-inch-width', line: 'The Garrison belt. It’ll hold up your pants and your reputation.' },
    { kind: 'mini', short: 'Terry Tote Mini', name: 'Terry Tote Mini', price: 950, handle: 'terry-tote-mini', line: 'The Terry Tote Mini. Fits a phone, your keys, and one very small secret.' },
    { kind: 'kelley', short: 'Kelley Tote', name: 'Kelley Tote', price: 1100, handle: 'kelley-tote', line: 'The Kelley Tote. That’s suede. Don’t breathe on it. Okay, breathe on it.' },
  ],
};

// One of these is picked at random for every new trip.
export const TRAVELERS = [
  { country: 'KENYA', city: 'Nairobi', code: 'NBO', lon: 36.8, lat: -1.3, hello: 'Sasa', names: { m: 'Kevin Otieno', f: 'Wanjiku Kamau' }, flag: ['#1a1a1a', '#b3282d', '#2f7a43'] },
  { country: 'KOREA', city: 'Seoul', code: 'ICN', lon: 127, lat: 37.5, hello: 'Annyeong', names: { m: 'Min-jun Kim', f: 'Ji-woo Park' }, flag: ['#f5f5f2', '#c8343c', '#2a4d8f'] },
  { country: 'INDIA', city: 'Mumbai', code: 'BOM', lon: 72.9, lat: 19.1, hello: 'Namaste', names: { m: 'Arjun Sharma', f: 'Priya Patel' }, flag: ['#f0913a', '#faf6ea', '#2f8a4a'] },
];
