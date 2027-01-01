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
No crouching: your height is measured when you start. Stand up and the ape stands up too, or click the left stick to stand tall while sitting. Press your hands down at about belly height and pull back.
It works like Gorilla Tag (`vrHands` in game.js). A hand on the floor is planted: pull and you move as fast as it pulls, push down and your arm lifts your body, and if you push fast you fly off when your arm runs out. One hand or two. While running, every stroke throws you forward and a little up, so you bound along off the ground (`RUN.up0`, `up`, `up1`: how high), and a push that goes mostly down is a proper jump. Hands that cannot reach the floor (sitting, short arms) get longer until they can (`RC`). B jumps too.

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
- The Dredger (hook) and Glare (laser eye): left joystick walks, hold A or the right trigger to fire, B crouches. Skewer: stab with your hands, swing hard to throw the body off, A crouches. On a computer: hold right click to fire, click to stab, X crouches.
- After the map vote there is a mode vote. **1 Monster**: survive 2 minutes. **Infection**: whoever is caught becomes a monster too (2,500 coins if everyone gets infected). **Shapeshifter**: the monster looks like an ape; A (Q on a computer) changes it back and forth. In that mode fire with the trigger and crouch with B.
- Nothing invisible stops you: the outdoor maps end in a cliff you can climb and fall off, and the woods can be walked through.
- Widebrow, Nan and The Wailer move with your arms like the other legless ones (cut from pictures, `art/wide|nan|wail`).

## Wardrobe
`wardrobe.js`: a screen in the lobby and in the Be the Monster lobby with buttons down the side (monsters, hats, face, hands, back, fur, trails). Press one you own to put it on, press it again to take it off. Press one you do not own to see it on the stand, then BUY. In VR you press it with a finger, or point and pull the trigger.

## Maps and monsters
Fourteen voting maps: Factory, Backrooms (15 x 11 rooms in four zones), Canyon, Forest, Facility, School, Jungle (treehouses, bridges, bouncy leaves) and the scary ones: Asylum, Haunted Mansion, Graveyard, Endless Halls (a hotel). Also Crystal Caves, Old Mines and Block World (one metre blocks you can climb). `rooms.js` furnishes the indoor ones, `worlds.js` builds the last four, `places.js` the rest. Pictures for the vote are `art/map1..14.webp`.
Coins only come from playing. Monsters that follow you do not earn anything.

## Mod Shop and mod menu
`mods.js`. The blue portal in the lobby goes to the Mod Shop, where each panel on the wall sells one mod (Long Arms is first, 2,000 coins). A opens the mod menu on your left hand in VR: touch a row with your right hand, or point and pull the trigger, to switch a mod on or off. On a computer: M opens it, 1 to 8 switch. Mods only work while you are an ape, and Fly does not work inside a round. Names and prices are in `MODS`.
A no longer jumps in VR: you jump by pushing off with your arms. With the jetpack on, hold A in the air to fly.

## Big areas
`arenas.js` joins the maze squares into big halls and fields (about three quarters of every map) and puts something special in them: a furnace, a reactor, a temple, a bell tower, castles in Block World. `TALL` is how high the indoor ones are.
Votes go through every map before one comes back, and MORE MAPS in the lobby shows the next three.

## New versions
Change the number in `version.json` with every upload. The page asks for it first and loads every file with that number, so nobody plays old files. The number shows on the menu and when VR starts. A new .js file must be added to the list in index.html.

## HORRIFIC (shooting mode)

- `horrific.js` holds everything: the lobby, both arenas, guns, levels, bots and matches. Go through the red HORRIFIC portal in the lobby.
- Three NPCs start a match: War (two armies, 8 against 8 alone on a computer, 6 against 6 online, 5 against 5 on a Quest, first to 50), 1v1 (first to 5), 2v2 (first to 12). Friends standing in the HORRIFIC lobby join, bots fill the other places.
- The 18 guns, their prices, levels, powers, models, effects and sounds are in `guns.js` (`GUNS`). Coins and XP are in `PAY`.
- VR: right trigger shoots, A reloads, Y swaps guns. Computer: click, right click to aim, R, Q.

## Ranks

- `RANKS` in game.js. Only a fingerprint of each secret code is stored, never the code. Players type theirs on the RANK tab of the lobby computer.

## The War map

- `war.js` builds the battlefield on a 1 metre grid: trenches, bunkers, bomb holes, the broken house, the tank. Change `front()` to move the front trench and `CR` for the bomb holes.
- Grenades (`NK`), fire bombs, smoke, planes (`air`), bombs from far away (`art`) and the big guns in the bunkers (`NEST`) are in `horrific.js`.
- Four kills without dying calls the planes. Ammo boxes and red cross boxes are in the trenches.

## The main lobby

- `lobby.js` paints the ground and adds the stone paths, grass, flowers, lamps, trees, waterfalls and the big name sign. Change `PATHS` to move a path.

## How running feels

- `RUN` in game.js. `boost` is how much faster than your hand you go (1 is exactly your hand), `max` is the top speed, `hold` and `stop` are how fast you stop.

## Tanks

- One for each army in War, behind the front trench. The model is `tank()` in `war.js`, the driving is `Z.drive` in `horrific.js`. `THP` is how much it can take, `SHELL` is the big gun. A destroyed tank comes back after 45 seconds.
