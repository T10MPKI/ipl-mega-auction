# IPL Mega Auction Online (Multiplayer Node.js + Socket.IO)

A full-stack, real-time multiplayer IPL Mega Auction website with `/room` & `/room/:code` invite links, **333 integrated IPL/Domestic/International players** (updated with **November 2026 / IPL 2027 Retentions & Trades**, all unlocked to buy), 3-tab stats, live Wikipedia bio/photo fetching, smart AI bots, and an automated Post-Auction Team Rating & Best XI Engine.

## Deploy Live for Free on Render (3 Steps)
1. Upload this folder to a new GitHub repository.
2. Go to [render.com](https://render.com) -> **New > Web Service** -> select your GitHub repo.
3. Render automatically reads `render.yaml` (or set **Build Command:** `npm install` and **Start Command:** `npm start`, **Instance Type:** Free) and deploys your live site at `https://your-app-name.onrender.com/room`.

## Run Locally
```bash
npm install
npm start
```
Then open `http://localhost:3000/room` in your browser.

## Two frontends, one rules engine
- `studio/` — **IPL Studio** (iplstudio.in), the default site: storefront-style home, square edges, monochrome UI.
- `public/` — the classic site. Run it with `SITE=classic npm start` (or set `SITE=classic` on Render).

Both use the same `server.js` (bids, increments, reserve guard, overseas cap, passes, accelerated round, trades, match sheet, ratings) and the same `public/app.js` game client.
