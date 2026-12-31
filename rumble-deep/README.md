# Rumble Deep
An original VR (and desktop) cave game: mining, horror, and Be the Monster, with rooms and voice chat.

## Put it online
Upload every file in this folder together into one folder of your GitHub Pages site.
VR and the mic only work from an https link, so opening index.html from your PC will not work.

## Play in VR
Open the link in the Quest browser, type your name, host or join a room (say yes to the mic), then press ENTER VR.
Names turn green while someone is talking. X on the left controller mutes you.

As the monster: hold grip on an arm, head or torso, pull until it tears, let go to throw it.
(Rooms and the mic are set up on the menu before you go into VR.)

## Sandbox
Talk to Splat in the lobby. Q (or Y on the left controller) opens the menu: play as any monster, spawn NPCs and monsters, slow motion, god mode. Hold R (or grip in VR) to pick up NPCs and bodies.

## Easy things to change
- Brightness: `toneMappingExposure` near the top of core.js (0.72 now; lower is darker)
- Arm length in VR: `REACH` in game.js (1.45 now)
- Monster speed, price and tricks: the `MONS` list in chars.js
- Hats, fur, wings and prices: the `SHOP` list in chars.js
