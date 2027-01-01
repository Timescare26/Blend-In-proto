# Blend In
Node 18+.  `npm install` then `npm start`, open http://localhost:2567
A match needs 2 players (change with MIN_PLAYERS). Test alone with two tabs.
## Playing across different internet connections
`localhost` and `192.168.x.x` addresses work only on your own computer or Wi-Fi. Host the game online:
1. Push this folder to a GitHub repository.
2. On render.com choose New > Blueprint and pick the repository (render.yaml does the setup).
3. Everyone, including you, opens the https://….onrender.com address Render gives you (not BlendIn.exe).

Rooms live in server memory, so run one instance. A free instance sleeps when idle and takes about a minute to wake.

Windows exe: `npm run exe` rebuilds BlendIn.exe after you edit the code.
