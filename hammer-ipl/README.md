# THE HAMMER — IPL Edition

An auction of the greatest players in IPL history (2008–2026), then a
ball-by-ball T20 season decides who built the best side. Same engine,
multiplayer and season as the all-time Hammer, with two changes:

- **Player pool:** 293 IPL-only players, rated on their IPL careers
  against the IPL seasons they actually played. Each carries the
  franchise they're most associated with. 30 sets, marquee first:
  AB de Villiers, Kohli, Bumrah, Malinga, Rashid, Chahal, Buttler,
  Dhoni, Narine, Watson.
- **Squad format, picked on the home screen:**
  - **Playing XI** — 11 players, ₹90 Cr. Identical to the all-time game.
  - **Full squad** — 25 players, ₹120 Cr (the real IPL purse). The game
    picks each franchise's best XI from its squad for every match. You
    must always keep enough purse to fill your remaining slots at ₹75 L,
    shown as "Max bid" in the auction room.

Solo vs CPUs works with zero setup. Online rooms use the same Firebase
project as the all-time Hammer, under their own `iplrooms` node, so codes
from the two games never collide.

## Put it online (GitHub Desktop, ~5 minutes)

1. Unzip this folder somewhere permanent, e.g. `Documents\hammer-ipl`.
2. GitHub Desktop → **File → Add local repository** → pick the folder.
   It will say it isn't a repository yet → click **create a repository**
   → **Create repository**.
3. Click **Publish repository**. Name it `hammer-ipl` and untick
   **Keep this code private** (free GitHub Pages needs a public repo).
4. On github.com open the new repo → **Settings → Pages** → under
   **Build and deployment → Source** choose **GitHub Actions**.
5. Wait about a minute (watch the **Actions** tab). The game is live at
   `https://<your-username>.github.io/hammer-ipl/`.

From then on it's the usual rhythm: replace `src\App.jsx` → commit →
**Push origin** → live in a minute.

## Turn on multiplayer rooms (one-time)

Your existing Firebase project only allows the all-time game's `rooms`
node, so the IPL edition's rooms need one rule added:

1. console.firebase.google.com → your project → **Realtime Database →
   Rules**.
2. Inside `"rules": { ... }`, right after the closing `},` of the
   `"rooms"` block, paste:

   ```json
   "iplrooms": {
     "$code": {
       ".read": true,
       ".write": true,
       ".validate": "$code.matches(/^[A-Z]{4}$/)"
     }
   },
   ```

3. Click **Publish**. Leave everything else as it is.

`database.rules.json` in this folder shows the complete result for
reference. `src/firebase.js` already holds your project's config.

## Run it locally (optional)

```bash
npm install
npm run dev
```

## Notes

- **Host-authoritative:** the room creator's browser runs the auction.
  If the host closes the tab mid-auction, the room freezes.
- **Full-squad auctions are long:** up to 293 lots. Pass, Skip rest of
  set, and Auto-fill keep it moving; solo players can skip the auction
  entirely.
- **Only the XI plays:** in full-squad mode the bench never takes the
  field in the simulation. It matters only as options for the selector.
