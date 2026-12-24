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
| Jump | Space, or the orange button on phones. High enough to clear strollers and land on car roofs | You |
| Hosting | Public GitHub repo `montecito-game`, played from a GitHub Pages link | You |

## Tech

- Three.js + Vite. No image, model or audio files: everything is generated in code, so it loads fast on phones.
- Road, building footprints and shop positions come from OpenStreetMap, in real metres (`src/data/street.json`).
- Static world merged into a few meshes; each character is one skinned mesh (one draw call).

| File | Job |
|---|---|
| `src/main.js` | Boot, game loop, camera, state |
| `src/geo.js` | Faceted geometry helpers |
| `src/street.js` | Road, buildings, trees, signs, collisions |
| `src/landmarks.js` | Lucky's, Honor Bar and Los Arroyos exteriors, modeled from photos and Street View |
| `src/honorbar.js` | Honor Bar interior |
| `src/tanto.js` | Tanto and Pavo |
| `src/people.js` | Character builder and animation |
| `src/cars.js` | Vehicles |
| `src/npcs.js` | Walkers, obstacles, cameos, traffic |
| `src/interiors.js` | Lucky's, Baja Vault |
| `src/intro.js` | Travel montage and Uber arrival |
| `src/tasks.js` | Task sequence |
| `src/ui.js`, `src/input.js`, `src/audio.js` | HUD, controls, synthesized sound |

## Iteration 1 (this build)

1. Montage (phone scan, feet boarding, window time lapse, route title, passport stamp) → blacked-out BMW X5 M Uber drop-off → camera swings in → "Saturday, 5pm – Montecito" fades.
2. **Enter Lucky's** through the valet line-up: green Jaguar, G wagon, red Ferrari and friends.
3. **Order a drink**: auto-sit at the bar, smiling bartender, margarita / martini / piña colada, shaker, cut to leaving.
4. **Honor Bar**: up the corner steps, through the octagon tower, sit at the bar, order the chicken sandwich.
5. **Baja Vault**: side gate → door → dark room, one bulb, piles of blue caps → leave or take the Surfing Cowboy hat → look at it → put it on, blue bill in frame.
6. Off-task: pulsing deep-orange edges, glow at the objective, arrow in the same color. Completed tasks get a pen stroke.
7. Obstacles: dog-walking mom, stroller families, G wagons and Maseratis that drift onto the sidewalk, silver Cybertrucks with a Halloween skeleton in the bed. Each gets a pop-up warning.
8. Cameos: Tanto and Pavo cruising the south sidewalk, Gene Montesano's roll-up with jeans, Terry Pillow, Brenda, Rob Lowe + security, Ellen and Portia.
9. Los Arroyos exterior: white parapet, black awning, walled patio, tiled wing with Compass and Belrose. Exterior only for now.
10. Mute and first-person buttons, top right.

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
| 8 | Terry Pillow's leather goods | Homer, 1129 | Step inside, smell the bridle leather, choose a belt or a dog leash. |

**More obstacles:** drunk golf cart with heckling passengers; ladies' power-walk group; paparazzi chasing the wrong person; valet sprinting with keys; leaf blower fog; e-bike kids; lost Tesla on Autopilot.

**Your call on #4:** your note reads as the *player* peeing on the hats. I've written it as the poodle, which keeps the joke. Say the word to switch.

**Polish list:** real clips as optional intro shots, Montecito Fire truck cameo, night falling as you walk west, final photo-card ending with your hat and stats.

## Credits

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
