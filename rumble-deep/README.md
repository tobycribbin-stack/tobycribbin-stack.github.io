# Rumble Deep
An original VR (and desktop) cave game: mining, horror, and Be the Monster, with rooms and voice chat.

## Put it online
Upload every file in this folder together into one folder of your GitHub Pages site.
VR and the mic only work from an https link, so opening index.html from your PC will not work.

## Play in VR
Open the link in the Quest browser, type your name, host or join a room (say yes to the mic), then press ENTER VR.
Names turn green while someone is talking. X on the left controller mutes you.

As the monster: grip a body to pick it up. Grip an arm or head and pull (or squeeze the trigger) until it tears.
(Rooms and the mic are set up on the menu before you go into VR.)

## Moving in VR
No crouching: your height is measured when you start. Press your hands down at about belly height and pull back.

## Lobby
Computer (left of spawn): join or host rooms, skin colour, name, voice test. Mirror (right of spawn). Portals to the Monster Shop and Cosmetic Shop. Green EXIT portals leave any mode.

## Sandbox
Talk to Splat in the lobby. Q (or Y on the left controller) opens the menu: play as any monster, spawn NPCs and monsters, slow motion, god mode. Hold R (or grip in VR) to pick up NPCs and bodies.

## Easy things to change
- Brightness: `toneMappingExposure` near the top of core.js (0.72 now; lower is darker)
- VR arm reach and height: `armP` and `eyeT` in game.js
- Monster speed, price and tricks: the `MONS` list in chars.js
- Hats, fur, wings and prices: the `SHOP` list in chars.js

## Be the Monster lobby
Walking into Be the Monster takes you to a lobby. Either a game is already on (watch it on the big TV, or spectate) or a map vote is open. After each round everyone comes back and votes again. The host runs it; solo, you do.
- `places.js` builds the four voting maps: Factory, Backrooms, Canyon and Forest. `MAPS` in `map.js` holds their settings. The cave is used for mining and horror.
- `art/map1..4.webp` are the pictures on the voting boards.
- Coins: every kill as the monster pays 2,000 straight away, killing everyone pays 5,000 more, and surviving a round (or escaping Horror) pays 5,000. Set in `PAY` in game.js.
- Rounds last 2 minutes. Apes win if anyone survives the clock, the monster wins by killing everyone. There are no exit portals inside these maps, only in the lobby.

## Gumdrop and Patches
Gumdrop (blue) and Patches (yellow face) are cut from the owner's own pictures. Patches walks with the left joystick, like Old Sledge. A crouches (apes only notice him when he is right next to them), and the trigger pushes spikes out of that hand. On a computer: right click for spikes, X to crouch.
- Old Sledge walks with the left joystick too (A crouches). Swing his hammers and whoever they hit is smashed to pieces, or slam the ground to smash everyone close by. On a computer, click to slam.
- Cinder and Barb walk with the left joystick. Cinder: A crouches. Barb: A shoots three spikes from his right hand (hold to keep shooting), B crouches. On a computer: right click shoots, X crouches.

## Wardrobe
`wardrobe.js`: a screen in the lobby and in the Be the Monster lobby with buttons down the side (monsters, hats, face, hands, back, fur, trails). Press one you own to put it on, press it again to take it off. Press one you do not own to see it on the stand, then BUY. In VR you press it with a finger, or point and pull the trigger.

## Maps and monsters
Fourteen voting maps: Factory, Backrooms (15 x 11 rooms in four zones), Canyon, Forest, Facility, School, Jungle (treehouses, bridges, bouncy leaves) and the scary ones: Asylum, Haunted Mansion, Graveyard, Endless Halls (a hotel). Also Crystal Caves, Old Mines and Block World (one metre blocks you can climb). `rooms.js` furnishes the indoor ones, `worlds.js` builds the last four, `places.js` the rest. Pictures for the vote are `art/map1..14.webp`.
Coins only come from playing. Monsters that follow you do not earn anything.

## The Brute and The Smelter
Full 3D models (`art/brute.glb`, `art/smelter.glb`) with their own idle, walk, run, attack and roar moves. `beasts.js` loads them.
The Smelter's hands melt into weapons. VR: A spear, B hammers, Y grapple hook, press the same button again for normal hands. Swing the spear and hammers. Hold the right trigger to fire the hook: it pulls you to walls and pulls apes to you, let go to drop. Click the left stick for the sandbox menu and the right stick for the torch. On a computer: 1, 2, 3, then click.

## Jingles and Half-Dead
Full colour models (`art/jingles.glb`, `art/halfdead.glb`), loaded by `beasts.js`. Each has three powers on A, B and Y in VR, or 1, 2 and 3 on a computer. Click the left stick for the sandbox menu while playing as them.
- Jingles: spring punch (6 metres), surprise box (he pops out when an ape comes near), swap places with an ape you point at. His bells jingle when he runs.
- Half-Dead: play dead (apes ignore him until they are close, then he grabs), lunge, steal an arm (reach further for 30 seconds). He leaves a blood trail.
The code is the block marked JINGLES AND HALF-DEAD in `game.js`. Wait times are the `AB.cd[...]=` numbers, in seconds.

## Overload
No legs, runs on his fists (`art/overload.glb`). VR: hold A for the laser (aim with your right hand, overheats after 3 seconds), hold B for the grapple hook (aim with your left hand), Y for the shockwave. Computer: hold 1 or right click, hold 2, press 3. When the game controls him he stops, glows for a second, then fires at where you were. The code is above `abT` in `game.js`.
