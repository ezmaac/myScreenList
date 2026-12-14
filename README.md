# My Screen List

Phone-first tracker for TV shows and movies, with drag-and-drop watchlists and weekly release emails. Spec: `docs/REQUIREMENTS.md`.

## Run locally
1. Install Node 22.13 or newer.
2. Create `.env.local` containing `APP_PASSWORD=<pick one>` and `TMDB_API_KEY=<TMDB API Read Access Token>`.
3. Run `npm install`, then `npm run dev`, then open http://localhost:3000.

## Deploy on Railway
1. Railway → **New Project → Deploy from GitHub repo** → pick this repo. It detects Node automatically.
2. Service → **Variables**: add `APP_PASSWORD`, `TMDB_API_KEY`, and `DB_PATH=/data/app.db`.
3. Service → right-click → **Attach Volume**, mount path `/data`. This keeps the database between deploys.
4. Service → **Settings → Networking → Generate Domain**. Open that link on your phone (Share → Add to Home Screen).

Back up the database by downloading `/data/app.db` (automated backup comes in a later phase).
