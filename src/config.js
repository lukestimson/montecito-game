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

// Faherty Montecito. The shirt and the flannel are real, with prices from their site, 25 December 2026.
// The board isn't sold online: a local shaper makes the ones in the shop, so its price here is our own guess.
export const FAHERTY = {
  url: 'https://fahertybrand.com',
  all: '/collections/mens-shirts',
  note: 'Faherty, 1155 Coast Village Road',
  hello: 'Hey, welcome to Faherty. Everything in here feels like a Sunday.',
  sold: 'Oh, that’s so you.',
  wave: 'Beach is that way. Good luck out there.',
  bye: 'Come back whenever. We’re on beach time.',
  tour: ['That mural goes all the way up the stairs. It took a while. So do the stairs.', 'Those are all real waves. The surfers are only mostly real.', 'A local guy shapes those. He says they’re for everybody. He’s being nice.'], // by the stairs, the photos, the board rack
  items: [
    { kind: 'linen', short: 'Linen Shirt', name: 'Short-Sleeve Palma Linen Shirt', price: 168, handle: 'ss-mesa-shirt-blue-basketweave', line: 'That’s the Palma. It’s linen. It wrinkles so you don’t have to.' },
    { kind: 'flannel', short: 'Flannel', name: 'Timberline Lightweight Flannel', price: 148, handle: 'timberline-brushed-twill-shirt-alpine-moss-plaid', line: 'The Timberline flannel. For when it drops to sixty-one.' },
    { kind: 'board', short: 'Surfboard', name: 'Local Shaper’s Twin Fin', price: 950, note: 'Shaped in town, sold in the shop only. Price is our guess.', page: 'https://stores.fahertybrand.com/ca/santa-barbara/mtc86/', line: 'He’ll want to know how it rides. Lie to him.' },
  ],
};

// Money. start: what you land with. every: seconds between bundles of cash turning up on the sidewalk. heal: seconds to get a heart back.
// clinic: where you wake up if you run out of hearts, and which way you face
export const MONEY = { start: 300, every: [25, 45], heal: 75, clinic: [71, -17.6, 0] };

// Parking cars at Lucky's. time: seconds before the last car. wage: for turning up. A tip is `tip` plus up to `fast` for hurrying and `straight` for lining it up, less `dent` for every scrape.
// Enzo and the guests are made up. Each guest turns up in one of their own cars: [type in cars.js, color, what it's called]
export const VALET = {
  time: 120, wage: 1500, tip: 700, fast: 1100, straight: 600, dent: 450, least: 150,
  hello: 'You can drive, yeah? Great. That’s the whole interview.',
  again: 'Back for more? Good. Nobody else showed up.',
  rules: 'Park it in the orange space. Bring me the keys. Don’t find out how fast it goes.',
  clean: ['Not a scratch. Who are you?', 'Beautiful. I almost cried.', 'Perfect. Now act like it was hard.'],
  dented: ['That was there before. We agree it was there before.', 'I didn’t see that. The owner is going to see that.'],
  slow: 'There you are. I was about to file a report.',
  good: 'That’s the shift. You’re a natural. Don’t let it go to your head.',
  rough: 'That’s the shift. I’m told the insurance is very good.',
  quit: 'Leaving early? Fine. The cars will remember.',
  dents: { car: ['THAT’LL BUFF OUT', 'IT’S A LEASE. PROBABLY.', 'NOBODY SAW THAT', 'MONTECITO KISS'], curb: ['CURB CHECK', 'THAT WAS THE CURB'] },
  guests: [
    { who: 'Mitzi', cars: [['rolls', '#e9e2d0', 'Rolls-Royce'], ['audi', '#7a1f2b', 'burgundy sedan']], lines: ['Don’t adjust the seat. It knows me.', 'If it smells like gardenias, that’s me.'], look: { fem: true, skin: '#f0c9ab', hair: 'bob', hairColor: '#e6e2da', topColor: '#d43f7a', bottom: 'wide', bottomColor: '#fbf6ea', shoeColor: '#c9a86c', earrings: '#f2c14e', glasses: '#26211f', lips: '#c4304c', h: 0.95 } },
    { who: 'Trent', cars: [['cybertruck', '#c3c9cd', 'Cybertruck'], ['lambo', '#e8862a', 'Lamborghini']], lines: ['It drives itself. Mostly into things.', 'If it talks to you, don’t answer. It learns.'], look: { skin: '#e8b48c', hair: 'short', hairColor: '#6b4a30', topColor: '#7f8a95', under: '#20242c', vest: '#2b3542', bottomColor: '#3a3f4a', shoeColor: '#f4f4f0', sole: '#d9d9d2', h: 1.02 } },
    { who: 'Dr. Lowell', cars: [['f8', '#d3202a', 'Ferrari'], ['maserati', '#27466b', 'Maserati']], lines: ['I do noses all day. I’ll notice a scratch.', 'Zero to sixty in three seconds. The speed limit is twenty-five.'], look: { skin: '#c98f66', hair: 'swoop', hairColor: '#2a211d', topColor: '#fbf8f0', bottomColor: '#cbb791', belt: '#7a4526', shoeColor: '#7a4526', smile: true, h: 1.05 } },
    { who: 'Bev', cars: [['gwagon', '#f1efe9', 'G-Wagon'], ['range', '#3f5a4a', 'Range Rover']], lines: ['The goldfish crackers come with the seats.', 'There’s a surfboard, a cello and a trampoline in there. Good luck.'], look: { fem: true, skin: '#e8b48c', hair: 'long', hairColor: '#c99a56', topColor: '#8fa878', bottomColor: '#20242c', shoeColor: '#f4f4f0', sole: '#d9d9d2', glasses: '#26211f', h: 1.0 } },
  ],
};

// The realtor next to Honor Market. The office is real, Paige and Warren are made up, and so is every price.
export const OFFICE = {
  name: 'The Keaty Team',
  hello: 'Welcome to The Keaty Team. Nothing here is cheap. That’s the good news.',
  save: 'Come back with ten percent. I’ll pretend I have other offers.',
  sold: 'Congratulations. You’re a local. Start complaining about parking.',
  bye: 'Door’s always open. The listings aren’t.',
  warren: ['It’s not small. It’s intimate.', 'No, the ocean view is implied.', 'Yes, that’s the price. No, that’s not the phone number.'],
};

// The homes you can buy. You pay `down`, ten percent, and the bank does the rest.
export const HOMES = [
  { id: 'studio', short: 'Studio', name: 'The Studio over Tre Lune', address: '1151 Coast Village Road', price: 895000, down: 89500, note: 'One room, three arched windows, a balcony for one', line: 'The studio over Tre Lune. You’ll never cook again. You’ll smell it, but you won’t cook.' },
  { id: 'flat', short: 'Apartment', name: 'The Village Apartment', address: '1220 Coast Village Road', price: 1450000, down: 145000, note: 'Up the twin stairs. Big glass, marble island, wall for a surfboard', line: 'The village apartment. Walk to coffee, walk to dinner, valet to both.' },
  { id: 'townhouse', short: 'Townhouse', name: 'The Townhouse', address: '1284 Coast Village Circle', price: 2950000, down: 295000, note: 'Fireplace, beams, a courtyard with its own fountain', line: 'The townhouse at 1284. Courtyard, fountain, and a neighbor with a lot of blue caps.' },
];

// Who can land in Montecito. A new trip starts as one of them at random, or as whoever you pick under Esc > Select character.
// loop: takes the long way round the planet. miles: how far, by their own count. place: how the globe names it, if not by country. bio: one line for the pick screen.
export const TRAVELERS = [
  { country: 'KENYA', city: 'Nairobi', code: 'NBO', lon: 36.8, lat: -1.3, hello: 'Sasa', names: { m: 'Kevin Otieno', f: 'Wanjiku Kamau' }, bio: { m: 'Learned to cross the road in Nairobi. Fears nothing.', f: 'Nine cousins, one suitcase, no patience.' }, flag: ['#1a1a1a', '#b3282d', '#2f7a43'] },
  { country: 'KOREA', city: 'Seoul', code: 'ICN', lon: 127, lat: 37.5, hello: 'Annyeong', names: { m: 'Min-jun Kim', f: 'Ji-woo Park' }, bio: { m: 'Has never been late. Has never relaxed.', f: 'Packed four sunscreens and a backup.' }, flag: ['#f5f5f2', '#c8343c', '#2a4d8f'] },
  { country: 'INDIA', city: 'Mumbai', code: 'BOM', lon: 72.9, lat: 19.1, hello: 'Namaste', names: { m: 'Arjun Sharma', f: 'Priya Patel' }, bio: { m: 'Would bargain with a parking meter.', f: 'Rates every cup of tea out of ten.' }, flag: ['#f0913a', '#faf6ea', '#2f8a4a'] },
  { country: 'LA', place: 'Los Angeles', city: 'Los Angeles', code: 'LAX', lon: -118.4, lat: 33.9, loop: true, miles: '25,000', hello: 'Heyyy', names: { m: 'Chad Remington', f: 'Crystal Monroe' }, bio: { m: 'The chin arrives first. Chad is right behind it.', f: 'Named after the crystals. Charged by the moon.' }, flag: ['#2f8a4a', '#f2c14e', '#c8343c'] },
];
