# My Screen List

Phone-first tracker for TV shows and movies, with drag-and-drop watchlists and weekly release emails. Spec: `docs/REQUIREMENTS.md` · Architecture: `docs/ARCHITECTURE.md` · How to use: `docs/USER_GUIDE.md`.

## Run locally
1. Install Node 22.13 or newer.
2. Create `.env.local` containing `APP_PASSWORD=<pick one>` and `TMDB_API_KEY=<TMDB API Read Access Token>`.
3. Run `npm install`, then `npm run dev`, then open http://localhost:3000.

## Deploy on Railway
1. Railway → **New Project → Deploy from GitHub repo** → pick this repo. It detects Node automatically.
2. Service → **Variables**: add `APP_PASSWORD`, `TMDB_API_KEY`, `DB_PATH=/data/app.db`, `TZ` (your time zone, e.g. `America/New_York`) and `RESEND_API_KEY` (below).
3. Service → right-click → **Attach Volume**, mount path `/data`. This keeps the database between deploys.
4. Service → **Settings → Networking → Generate Domain**. Open that link on your phone (Share → Add to Home Screen).

## Weekly email (Resend)
1. Sign up at resend.com → **API Keys → Create API Key** → copy it into Railway as `RESEND_API_KEY`.
2. Without a verified domain, Resend only sends to the email you signed up with, so save that address in the app's **Settings** tab, then tap **Send it now** to test.
3. To send to any address: Resend → **Domains → Add Domain**, follow its DNS steps, then set `EMAIL_FROM` (e.g. `My Screen List <tv@yourdomain.com>`).

The daily refresh and weekly email (day and time set in the app's Settings) run inside the app; no Railway cron needed.

Back up the database by downloading `/data/app.db` (automated backup comes in a later phase).
