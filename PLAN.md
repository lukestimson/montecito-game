# Coast Village — implementation plan

A minimal, cartoonish low-poly walk down Coast Village Road, Montecito. Saturday, 5pm. Desktop and mobile browser.

## Decisions

| Topic | Decision | Source |
|---|---|---|
| Camera | Third-person 3D, with a first-person toggle (V key / eye button) | You |
| Names | Real names throughout | You |
| Vault | Accurate, 1284 Coast Village Circle shown | You |
| First run | Fewer tasks, polished. All others kept for iteration 2, in detail below | You |
| Style | Angular, faceted 3D. Big heads and eyes, tapered limbs, exaggerated signs and cars | Your reference image |
| Intro | Animated in-engine, 10–12 s, one template re-skinned for each of the three origins | You |
| Character | Random on every reload: Kenya / Korea / India, man or woman, with a typical name. No pick screen | You |
| Getting hit | Vehicles and strollers flatten you completely, like paper, then you pop back up | You |
| Dogs | Walking into one flattens the dog. You kneel and say sorry | You |
| Copper | Brenda walks him near the player all game. Walk up and press "Pet Copper" (E, or tap). He is the one dog that can't be flattened | You |
| Riding | Land on a moving car or stroller and you ride it instead of getting flattened | You |
| Skip | Every task has a skip button (X key) that crosses it off and moves on | You |
| Jump | Space, or the orange button on phones. High enough to clear strollers and land on car roofs | You |
| Vault pop-up | The Vault is a pop-up shop modeled on the real stand, selling the three real caps at real prices | You |
| Shop link | Small product card with the real link and 20% off. The code goes in `SHOP.code` in `src/config.js`; until then the card says "Code coming soon" and links to the full-price page | You |
| Hosting | Public GitHub repo `montecito-game`, played from a GitHub Pages link | You |

## Tech

- Three.js + Vite. No model or audio files: everything is generated in code, so it loads fast on phones. The one image is the campaign photo in the Vault (95 KB).
- Road, building footprints and shop positions come from OpenStreetMap, in real metres (`src/data/street.json`).
- Static world merged into a few meshes; each character is one skinned mesh (one draw call).

| File | Job |
|---|---|
| `src/main.js` | Boot, game loop, camera, state |
| `src/geo.js` | Faceted geometry helpers |
| `src/street.js` | Road, buildings, trees, signs, collisions |
| `src/landmarks.js` | Lucky's, Honor Bar and Los Arroyos exteriors, modeled from photos and Street View |
| `src/honorbar.js` | Honor Bar interior |
| `src/luckysbar.js` | Lucky's Montecito interior: bar room and fireplace dining room, from photos of this location |
| `src/market.js` | Honor Market interior |
| `src/plaza.js` | Alley, motor court, garage, Baja Vault door, 1284 entry patio and fountain |
| `src/storefronts.js` | Tre Lune, Homer, Montesano Market & Deli, Portico Gallery and neighbors, from Street View and photos |
| `src/signs.js` | Corner street signs and the wooden Coast Village Road median sign |
| `src/roadwork.js` | Freeway construction crew |
| `src/kid.js` | Hudson and the dropped ice cream |
| `src/copper.js` | Copper, Brenda, and petting him |
| `src/tanto.js` | Tanto and Pavo |
| `src/people.js` | Character builder and animation |
| `src/cars.js` | Vehicles |
| `src/npcs.js` | Walkers, obstacles, cameos, traffic |
| `src/vault.js` | Baja Vault pop-up shop |
| `src/caps.js` | The three real caps in detail, from the product photos |
| `src/img/campaign.jpg` | Campaign photo for the easel, cropped to 608 × 760 |
| `src/data/baja.json` | Traced outlines of the logos, box print and throw pattern |
| `src/interiors.js` | Drinks, sandwich |
| `src/voices.js` | Character voices, using the voices built into the player's device |
| `src/homesick.js` | Comments comparing Montecito with home |
| `src/intro.js` | Travel montage and Uber arrival |
| `src/tasks.js` | Task sequence |
| `src/ui.js`, `src/input.js`, `src/audio.js` | HUD, controls, synthesized sound |

## Iteration 1 (this build)

1. Montage (phone scan, feet boarding, window time lapse, route title, passport stamp) → blacked-out BMW X5 M Uber drop-off → camera swings in → "Saturday, 5pm – Montecito" fades.
2. **Enter Lucky's** through the valet line-up: green Jaguar, G wagon, red Ferrari and friends.
3. **Order a drink**: auto-sit at the bar, smiling bartender, margarita / martini / piña colada, shaker, cut to leaving.
4. **Help the kid**: pick up his dropped ice cream, pat him on the head, he smiles and runs off.
5. **Honor Bar**: up the corner steps, through the octagon tower, sit at the bar, order the chicken sandwich.
6. **Honor Market**: buy a porcelain poodle, a beige book or a mini Porsche.
7. **Baja Vault**: down the alley, across the motor court, side gate, door. Inside is the Baja Montecito pop-up: fringed umbrella, round table with the Surf & Saddle throw, white table, the real campaign photo on an easel, a wall of stacked boxes, two Moroccan straw globe lights that throw woven shadows, and the denim girl selling caps. Pick up the Wool Montecito, Dual Tone Surfing Cowboy or Jeff Shelton cap, look it over, take it or put it back. The one you take is worn for the rest of the game.
8. **See what's blocking the road**: a crew is digging it up for a new freeway while locals complain. Then free roam.
9. Off-task: pulsing deep-orange edges, glow at the objective, arrow in the same color. Completed tasks get a pen stroke.
10. Obstacles: dog-walking mom, stroller families, G wagons and Maseratis that drift onto the sidewalk, silver Cybertrucks with a Halloween skeleton in the bed. Each gets a pop-up warning.
11. Cameos: Tanto and Pavo cruising the south sidewalk, Brenda walking Copper, Gene Montesano's roll-up with jeans, Terry Pillow, Rob Lowe + security, Ellen and Portia.
12. Los Arroyos exterior: white parapet, black awning, walled patio, tiled wing with Compass and Belrose. Exterior only for now.
13. Places to wander into: Homer (1129) and the 1284 entry patio with its tiled fountain.
14. Occasional thoughts and comments about Montecito versus Nairobi, Seoul or Mumbai, including place-specific ones.
15. Mute and first-person buttons, top right.

## Iteration 2 (every remaining task, in walking order from Lucky's)

Task positions follow the real street, east to west. Each run picks a random set but always keeps this order.

| # | Task | Where | Detail |
|---|---|---|---|
| 1 | Save the old man who has fallen | Outside Los Arroyos, 1280 | Hold to help him up. He dusts off his blazer and tips you with a Werther's. Montecito Fire rolls up a beat too late, very handsome. |
| 2 | Pick up bread at Jeannine's | Basket outside, 1253 | Grab a loaf from the basket; you carry it visibly. |
| 3 | Feed the man in the big M&M shirt | On the sidewalk past Jeannine's | Hand over the bread. He eats, thanks you, says "Mashallah," gets up and walks off with dignity. |
| 4 | Montecito Collective | 1250 | Say hi to one of three tiny poodles (tap to pet), then the poodle pees on the hats. Clerk gasps, you back out slowly. |
| 5 | Pet the massive golden retriever | Between 1250 and 1212 | Dog is car-sized. Hold to pet, tail knocks over a café table. Friendly owner chats too long. |
| 6 | Kayak the flood | Random dip in the road | "Hey, come on and join me." → Join → paddle circles mid-road until he lets you out. |
| 7 | Pressed juice at Montesano Market | 1150 | Choose a juice, the total climbs to $27, tip screen starts at 30%. |
| 8 | Terry Pillow's leather goods | Homer, 1129 (the shop is already walk-in) | Smell the bridle leather, choose a belt or a dog leash. |

**More obstacles:** drunk golf cart with heckling passengers; ladies' power-walk group; paparazzi chasing the wrong person; valet sprinting with keys; leaf blower fog; e-bike kids; lost Tesla on Autopilot.

**Your call on #4:** your note reads as the *player* peeing on the hats. I've written it as the poodle, which keeps the joke. Say the word to switch.

**Polish list:** real clips as optional intro shots, Montecito Fire truck cameo, night falling as you walk west, final photo-card ending with your hat and stats.

## Credits

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
