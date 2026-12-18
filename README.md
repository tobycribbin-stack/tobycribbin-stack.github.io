# Grim Canopy VR: getting it onto Quest and the Meta Horizon Store

This folder has everything the game needs:

| File | What it is |
|---|---|
| index.html | The game |
| three.module.min.js | The 3D engine (three.js r160, MIT licence: THREE-LICENSE.txt) |
| manifest.webmanifest | Tells the Quest the app's name, icon and start page |
| sw.js | Saves the game on the headset so it starts fast and works offline |
| icons/ | App icons (192 and 512 px) |
| .well-known/assetlinks.json | Proves the store app and the website belong to you (filled in during step 4) |
| .nojekyll | Makes GitHub Pages serve the .well-known folder |
| lib/photon-realtime.js | Photon multiplayer (used when the game runs on your own website or as the store app) |
| skin/ | Face and belly pictures for your monkey |
| Reflector.js, RoundedBoxGeometry.js | Mirror and rounded shapes (three.js add-ons, MIT licence) |

**Multiplayer:** inside claude.ai the game uses Claude's rooms. On your own website and in the store app it uses your Photon app
(App ID is in index.html as PHOTON_APP_ID; free plan = 20 players online at once). Join codes and Infection work the same in both.

You need: a free GitHub account, a Meta developer account, and a computer with Node.js installed.
Meta's developer rules may require an adult to own the developer account.

---

## Step 1: Put the game online (free, about 10 minutes)

1. Make a GitHub account.
2. Create a new **public** repository named exactly `YOURNAME.github.io` (your GitHub username).
   It has to be this name so the game sits at the root of the site. Step 4 needs that.
3. Upload **everything in this folder** (including the hidden `.well-known` folder and `.nojekyll`).
   Tip: GitHub Desktop is the easiest way to include hidden files.
4. Repository **Settings → Pages → Deploy from branch → main**. Wait a minute or two.
5. Your game is now at `https://YOURNAME.github.io/`

## Step 2: Play it in VR right now

Put on your Quest 2 or 3, open the **Meta Quest Browser**, go to `https://YOURNAME.github.io/`,
and press **Enter VR**. That's it: no store needed to play or to share with friends.

## Step 3: Create the app on the Meta Developer Dashboard

1. Go to https://developers.meta.com/horizon/ and sign up or log in.
2. Create an organisation (Meta asks for verification here).
3. **Create a New App → Meta Horizon Store**, name it "Grim Canopy VR".

## Step 4: Turn the website into a Quest app (APK)

On your computer, install Java (JDK 17), then Meta's Bubblewrap CLI (follow Meta's install command on the page below).

```
mkdir grim-canopy-apk
cd grim-canopy-apk
bubblewrap init --manifest=https://YOURNAME.github.io/manifest.webmanifest --metaquest
```

When it asks:
- **Package name:** `com.YOURNAME.grimcanopy` (never change it after the first upload)
- **Display mode:** immersive / WebXR
- **Signing key:** create a new one. **Back up the key file and password.** You can't update the app without them.

Then:

```
bubblewrap build
bubblewrap fingerprint list
```

Copy the SHA-256 fingerprint, paste it into `.well-known/assetlinks.json` along with your package name,
and push that change to GitHub. This removes the browser address bar from the app.

## Step 5: Test the APK on your headset

Turn on Developer Mode for your Quest (in the Meta Horizon phone app), plug it in, and run:

```
adb install app-release-signed.apk
```

It shows up under **Apps → Unknown Sources**.

## Step 6: Submit to the store

Upload the APK from the Developer Dashboard, or use `ovr-platform-util`. Then fill in:
- Store art (cover images, screenshots, a trailer is optional)
- A short and long description
- A privacy policy link (a simple page saying the game collects no data is fine, if that stays true)
- The age rating questionnaire. Pick "horror / frightening content".

Meta reviews every app against its "VRCs" (performance, comfort and content rules). The game has to start quickly
and run smoothly. If it's rejected, they tell you why and you can fix it and resubmit.

Meta's official guide: https://developers.meta.com/horizon/documentation/web/pwa-packaging/

---

## Updating the game later

Change the files and push to GitHub. The app loads the website, so players get the update automatically.
Also change `grim-canopy-v1` in sw.js to `v2` (then `v3`...) so headsets download the new version.
