# Street Rider 3D — Multiplayer Bike Racing

## What is included
- Three.js 3D motorcycle and road scene
- Keyboard and mobile touch controls
- Rider name and race-room joining
- Live player position and leaderboard sync through Socket.IO
- Solo demo mode if no multiplayer server is configured

## 1. Publish the game frontend on GitHub Pages
Upload these files to the root of a GitHub repository:
- `index.html`
- `style.css`
- `game.js`

Then open **Settings → Pages → Deploy from a branch → main → /(root) → Save**.

## 2. Deploy the multiplayer server separately
GitHub Pages is static hosting and cannot run the Node.js multiplayer server.
Deploy the `server` folder to any Node.js hosting provider that supports persistent WebSocket connections.

In the server's deployment settings, use:
- Build/install command: `npm install`
- Start command: `npm start`

The server listens on the `PORT` environment variable supplied by the host.

## 3. Connect frontend to your server
After deploying the server, copy its HTTPS URL. Open `game.js` and replace:
```js
const SERVER_URL = "https://YOUR-MULTIPLAYER-SERVER.example.com";
```
with your actual server URL, for example:
```js
const SERVER_URL = "https://your-app.example-host.com";
```
Commit the changed `game.js` to GitHub Pages and reload the game.

## 4. Play with friends
1. Open the GitHub Pages game URL on each device.
2. Enter a rider name.
3. Enter the same room name on every device (e.g. `PUNE-RACE`).
4. Tap **JOIN MULTIPLAYER**.
5. Use W / Up arrow to accelerate, A/D or arrows to steer, S / Down arrow to brake.
6. On mobile, use the on-screen controls.

## Notes
- Three.js and Socket.IO client are loaded from public CDNs, so an internet connection is needed.
- Online multiplayer requires the separate Node server. If `SERVER_URL` is not configured, the game runs in solo demo mode.
- This is a playable prototype, not a finished commercial racing simulator: it currently synchronizes riders and distances, but does not yet include collision physics, laps, matchmaking, anti-cheat, or persistent accounts.
- The server currently allows cross-origin connections for easy setup. For a public production game, restrict CORS to your exact GitHub Pages origin and add validation/rate limits.
