# My Screen List — Build Specification

> Self-contained spec for building the app. Keep it true to the code (see `CLAUDE.md`).
> Last updated: 2026-12-14 (initial decisions: stack, sharing, phone-first, phases).

## 1. Overview
A private, **phone-first** web app (works on desktop too) that tracks the TV shows and movies I watch across streaming and cable, and manages several ordered watchlists so I don't forget anything.

## 2. Users
- **Owner (me):** one account, full edit access. Login via Supabase Auth (email magic link).
- **Friends:** read-only access through a **secret share link** (`/s/<token>`). No friend accounts. Owner can regenerate the token to revoke old links.

## 3. Features
1. **My Shows** — search TV (TVMaze) and movies (TMDB), including upcoming titles, and add them to My Shows. Every other feature uses this list.
2. **Details** — overview, genres, network/platform, "where to watch" (TMDB providers), seasons and episodes with air dates, and status.
3. **Status groups** — My Shows grouped as Upcoming, Airing, Renewed, Ended/Cancelled, To Be Determined. TVMaze has no "Renewed" value, so the app infers it: Ended or between seasons, with a future episode or season announced = Renewed.
4. **Watchlists** — multiple named lists (e.g. "Alone", "With wife"). Drag and drop to reorder, and it must work by touch on phones.
5. **Suggested order** — rule-based, no AI. Preferences per list: prefer fully-dropped seasons; alternate genres (e.g. comedy/suspense); finish shows before starting new ones. A "Suggest order" button re-sorts the list, and the user can still drag afterwards.
6. **Watched tracking** — mark episodes or movies watched with a date, a 1–5 rating and a short review.
7. **Weekly email** — upcoming releases for the next 7 days, sent to the email address in Settings.
8. **Daily refresh** — re-fetch status and episodes for every title in My Shows.

## 4. Look and feel
- Tile grid with poster and title, 2 columns on phones and more on desktop.
- Bottom tab bar on phones: My Shows · Lists · Upcoming · Settings.

## 5. Tech stack
| Piece | Choice |
|---|---|
| App | Next.js (App Router, TypeScript), Tailwind |
| Hosting + scheduled jobs | Vercel (Cron: daily refresh, weekly email) |
| Database + auth | Supabase (Postgres, Row Level Security) |
| Email | Resend |
| Drag and drop | dnd-kit (touch support) |
| Data | TVMaze (no key), TMDB (API key) |

**Env vars:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `TMDB_API_KEY`, `RESEND_API_KEY`, `CRON_SECRET`.

## 6. Data (tables)
- `titles` — id, source (tvmaze|tmdb), source_id, kind (tv|movie), name, poster_url, status, genres, next_air_date, data (json), refreshed_at
- `episodes` — id, title_id, season, number, name, air_date
- `lists` — id, name, prefs (json), position
- `list_items` — list_id, title_id, position
- `watches` — id, title_id, episode_id (nullable), watched_on, rating, review
- `settings` — email, share_token

## 7. Build phases
1. Search + add + tiles + details
2. Watchlists + drag and drop
3. Watched tracking + reviews
4. Daily refresh + weekly email
5. Share link + suggested order

## 8. Acceptance checklist
- [ ] Can search and add a TV show and a movie from a phone
- [ ] Details show seasons/episodes and status
- [ ] Can create two lists and reorder them by touch
- [ ] Can mark watched with rating/review
- [ ] Weekly email arrives listing the next 7 days
- [ ] Share link shows everything read-only; regenerating it kills the old link
