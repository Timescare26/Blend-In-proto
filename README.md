# Blend In — browser deployment

This folder contains the browser-playable version of Blend In and its Colyseus multiplayer server.

## Run locally

Requirements: Node.js 22.

```bash
npm ci
npm start
```

Then open:

`http://localhost:2567`

The game needs the Node.js server running. Opening `public/index.html` directly or uploading only the `public` folder to static hosting will not provide multiplayer.

## Publish online with Render

1. Create a GitHub repository (for example, `blend-in`).
2. Upload the contents of this folder to the repository root. `server.js`, `package.json`, `package-lock.json`, `render.yaml`, and `public/` should be at the root.
3. In Render, choose **New → Blueprint** and connect the GitHub repository.
4. Render reads `render.yaml`, installs dependencies with `npm ci`, and starts the server with `npm start`.
5. After deployment, open the HTTPS URL Render gives you. Share that URL with other players.

The browser client derives its Colyseus WebSocket URL from the page origin, so a hosted HTTPS page connects using secure WebSockets automatically.

## Multiplayer notes

- The server must remain running for players to join.
- Rooms and match state are stored in server memory. Keep this deployment to one server instance; do not scale it horizontally without adding shared room/state infrastructure.
- A match requires at least 2 players by default. You can change this with the `MIN_PLAYERS` environment variable.
- Render's free web service may sleep while idle, so the first connection after inactivity can take time to wake it.
- Test with two devices on genuinely different internet connections before sharing widely.

## Windows executable

`BlendIn.exe` is not needed for browser hosting. Keep it separately if you still want to run the Windows desktop version.
