# Cambio

A pass-and-play and online multiplayer Cambio card game with a Python Flask backend and a Next.js frontend.

## Quick start (local dev)

### 1. Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python server.py
```

The API runs at `http://localhost:5001`.

### 2. Frontend (development)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. Next.js proxies `/api` requests to the backend during development.

### 3. Test production build locally (single server)

```bash
chmod +x scripts/run-prod-local.sh
./scripts/run-prod-local.sh
```

Open `http://localhost:5001` — same setup as production (Flask serves the built frontend + API).

## Deploy online (recommended: Render)

The easiest path is **one deployment** — Flask serves both the game UI and the API. Friends use the same URL; room invite links look like `https://your-app.onrender.com?room=ABC123`.

### Step 1 — Push to GitHub

From the `cambio` folder:

```bash
git init
git add .
git commit -m "Cambio card game with online multiplayer"
gh repo create cambio --public --source=. --push
```

If `gh` isn’t logged in, run `gh auth login` first, or create a repo on GitHub manually and push.

### Step 2 — Deploy on Render

1. Go to [render.com](https://render.com) and sign up / log in.
2. **New → Blueprint** (or **New → Web Service** if you prefer manual setup).
3. Connect your GitHub repo.
4. If using the included `render.yaml` blueprint, confirm the **cambio** web service and deploy.
5. If setting up manually:
   - **Runtime:** Docker
   - **Root directory:** (repo root)
   - **Instance type:** Free
6. Wait for the build (~3–5 min). Render gives you a URL like `https://cambio-xxxx.onrender.com`.

**Note:** Free Render apps spin down after ~15 minutes of inactivity. The first visit after idle may take 30–60 seconds to wake up.

### Step 3 — Play with friends

1. You: **Create room** → **Copy link** → send to your friend.
2. Friend: open the link, enter their name, **Join room**.
3. You: **Start game** when everyone is in the lobby.
4. Each person plays from their own phone/browser on their turn.

No `NEXT_PUBLIC_API_URL` is needed when using the single-server Docker deploy — the frontend and API share the same domain.

## Alternative: Vercel + separate backend

Only use this if you want the frontend on Vercel and the API elsewhere.

1. Deploy the backend (Render/Railway) **without** `FRONTEND_DIST` — API only.
2. Deploy `frontend/` to Vercel with:
   ```
   NEXT_PUBLIC_API_URL=https://your-backend.onrender.com
   ```
3. Rebuild whenever the backend URL changes.

## How to play

1. Add 2–6 player names (local) or create/join an online room.
2. On your turn, draw a card from the deck.
3. Tap one of your cards to discard it, or use **Stick** on the discard pile.
4. Jack = swap any two cards on the table; Queen = peek one card.
5. Call **Cambio** when you think you have the lowest hand.

Before play begins, each player peeks at **2 of their cards** (standard Cambio opening).

## API

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/rooms` | Create online room |
| POST | `/api/rooms/:code/join` | Join room |
| GET | `/api/rooms/:code` | Lobby state |
| POST | `/api/rooms/:code/start` | Host starts game |
| POST | `/api/game/setup` | Start local game |
| GET | `/api/game/state` | Current game state |
| POST | `/api/turn/draw` | Draw a card |
| POST | `/api/turn/decide` | Discard a card |
| POST | `/api/turn/stick` | Stick discard on a card |
| POST | `/api/turn/action` | Jack swap or Queen peek |
| POST | `/api/turn/skip-action` | Skip special action |
| POST | `/api/turn/next` | End turn |
| POST | `/api/game/call-cambio` | Call Cambio |

Online requests require the `X-Player-Token` header (handled automatically by the frontend).
