# My Screen List — Build Specification

> Self-contained spec for building the app. Keep it true to the code (see `CLAUDE.md`).
> Last updated: 2026-12-15 (hide caught up keeps shows with a next date; mark all seasons watched on show page; pressed/saving feedback on buttons).

## 1. Overview
A private, **phone-first** web app (works on desktop too) that tracks the TV shows and movies I watch across streaming and cable, and manages several ordered watchlists so I don't forget anything.

## 2. Users
- **Owner (me):** full edit access. Logs in with one password (`APP_PASSWORD`), with a show/hide toggle. A signed, httpOnly cookie keeps them logged in for a year. Every page except `/login` requires it.
- **Friends:** read-only access through a **secret share link** (`/s/<token>`). No friend accounts. Settings → "Create share link" / "Make a new link" (old links stop working) / "Turn off sharing".
  - `middleware.ts` rewrites `/s/<token>/…` to the normal page with an `x-share-token` header; `viewer()` (`lib/auth.ts`) checks it against `share_token` and returns read-only mode. A share link wins over the owner cookie, so the owner can preview it.
  - Friends get tabs My Shows · Upcoming · Lists, title details, and list pages, including the owner's watched ticks, ratings and reviews. No forms, no Search or Settings (those go to `/login`). All server actions still require the owner cookie.

## 3. Features
1. **My Shows** — search TV (TVMaze) and movies (TMDB), including upcoming titles, and add them to My Shows. Every other feature uses this list.
2. **Details** — overview, genres, network/platform, "where to watch" (TMDB providers), seasons and episodes with air dates, and status.
3. **Status groups** — My Shows grouped, in this order: Airing now, Upcoming, Renewed, Waiting for news, Released movies, Ended / Cancelled. Each section folds open/closed by tapping its heading; the choice is remembered on that device. A "Sort: Next date | A–Z" toggle orders the tiles inside every section (saved as `shows_sort`). A filter (`?show=`) shows **All**, **Unwatched** (has an aired episode or released movie not yet watched) or **Caught up** (everything else, including titles with nothing out yet). TVMaze has no "Renewed" value, so the app infers it from the episode list (`lib/status.ts`):
   - TV: no aired episodes → Upcoming; a future episode in the latest aired season → Airing; any episode (dated or TBA) in a later season → Renewed; otherwise Ended if TVMaze says Ended, else Waiting for news.
   - Movie: release date missing or in the future → Upcoming, else Released.
   - Status is saved when a title is added, and the daily refresh re-computes it. Each tile shows the next air date.
4. **Watchlists** — multiple named lists (e.g. "Alone", "With wife"). A title can be in many lists, and only titles in My Shows can be added.
   - **Lists tab:** create a list by name. Each list shows its name, title count and the first 4 posters.
   - **List page:** numbered rows (poster, name, next date or status), top = watch first. "Sort once: Next date | Oldest | A–Z" rewrites the order in one tap (Oldest = earliest premiere/release first; no date = last); dragging still works after. Drag the ☰ handle to reorder; it works by touch, mouse and keyboard, and the page still scrolls normally. The new order shows instantly and is saved. ✕ removes a row. ✓✓ (shows with an aired unwatched episode) asks to confirm, then marks every aired episode of every season watched (specials excluded; keeps existing ratings). "Hide caught up & waiting for news" hides started titles with nothing left to watch AND no next date (a show with a next release date stays visible; remembered on that device); hidden rows keep their place and numbering, and dragging the visible ones still saves the full order. "+ Add from My Shows" adds to the bottom. Tap the name to rename. "Delete this list" asks to confirm and keeps the shows in My Shows.
   - **Details page:** one chip per list ("+ Name" / "✓ Name") to add or remove the title.
   - Removing a title from My Shows removes it from every list.
5. **Suggested order** — rule-based, no AI (`suggestOrder` in `lib/status.ts`). On a list page, "✨ Suggest order" has three checkboxes (saved per list, all on by default) and a button that rewrites the order; dragging still works after.
   - Tiers, top to bottom: started but unfinished (if "finish shows I've started") → ready to watch → season still airing (if "prefer fully-released seasons") → nothing to watch (caught up, or nothing out yet). Ties keep the current order.
   - "Alternate genres": within a tier, the next pick avoids the previous title's main (first) genre when possible.
6. **Watched tracking** — on the details page:
   - **Episodes:** tap the circle to tick/untick an aired episode (dated today). "✓ Mark season N watched" ticks every aired episode in it (keeps existing ratings). "✓✓ Mark all seasons watched" (shown while anything aired is unwatched) opens a confirm button, then ticks every aired episode of every season (specials excluded). Tap an episode's name to open its editor (one at a time) to set the date, a 1–5 rating (– = none) and a short review (max 1000 chars). Unaired, TBA and unnumbered episodes can't be ticked. Season header shows "x/y watched".
   - **Show / movie:** one rating + review for the whole title. For movies this box is the watch itself ("✓ Mark watched" with a date).
   - "Clear" or unticking removes the watch **and** its rating/review.
   - **Seasons:** only open seasons send their episodes (big shows like Jeopardy! have ~10,000). Open by default: seasons with upcoming/TBA episodes and the season you're up to; tap a closed season to open it.
   - **Progress** on My Shows tiles and list rows: "▶ S2E4" (first aired unwatched episode), "✓ Caught up", or "✓ Watched" (movie). Nothing shows until something is watched.
7. **Weekly email** — on the day and from the hour chosen in Settings (default Monday 8am, server time zone `TZ`): episodes and movies releasing in the next 7 days, grouped by day, sent via Resend to the address saved in Settings. Sent once on that day (`last_email` setting). "Send it now" in Settings sends it immediately and shows any error.
8. **Daily refresh** — an hourly timer inside the app (`instrumentation.ts` → `lib/jobs.ts`; no Railway cron, because a cron service can't reach the SQLite volume) re-fetches every title not refreshed in 20 hours, one at a time, 0.6 s apart. A failed title keeps its old data and is retried next hour. "Refresh everything now" in Settings refreshes all.
9. **Upcoming tab** — the next 30 days of episodes and movie releases from My Shows, grouped by day: poster, name, episode, and the network logo (TMDB; falls back to the first streaming service's logo, then the network name). Tap to open the title.

## 4. Look and feel
- Tile grid with poster and title, 2 columns on phones and more on desktop.
- Dark theme. Bottom tab bar: My Shows · Upcoming · Lists · Search · Settings.
- Search: one box searches TVMaze (TV) and TMDB (top 10 movies) together. Each result has "+ Add", or "✓ In My Shows" if already added. Adding opens the details page.
- Details: poster, status badge, next date, network/release, runtime, genres, "Watch on" (TMDB, US region by default), summary, collapsible seasons (seasons with upcoming episodes are open), and "Remove from My Shows".
- **Button feedback:** every button and fold-open header visibly presses in when tapped. Buttons that save (Settings, sort buttons, Suggest order, Mark all seasons) dim while saving and the tapped one gets a ring and "…".

## 5. Tech stack
| Piece | Choice |
|---|---|
| App | Next.js 15 (App Router, TypeScript, server actions), Tailwind 4 |
| Hosting + scheduled jobs | Railway (one always-on service; an in-app hourly timer runs the daily refresh and weekly email) |
| Database | SQLite via Node's built-in `node:sqlite` (Node ≥ 22.13), one file on a Railway volume |
| Auth | Single owner password (`APP_PASSWORD`) + signed cookie |
| Email | Resend |
| Drag and drop | dnd-kit (touch support) |
| Data | TVMaze (no key), TMDB (API key) |

**Env vars:** `APP_PASSWORD` (owner password), `TMDB_API_KEY` (TMDB **API Read Access Token**), `DB_PATH` (default `data/app.db`; `/data/app.db` on Railway), `WATCH_REGION` (default `US`), `RESEND_API_KEY` (weekly email), `EMAIL_FROM` (default `My Screen List <onboarding@resend.dev>`, which can only send to your Resend account's own email), `TZ` (e.g. `America/New_York`; dates and the Monday 8am send use it).

## 6. Data (tables)
Tables are created automatically on first use (`lib/db.ts`). Built so far:
- `titles` — id, source (tvmaze|tmdb), source_id (unique with source), kind (tv|movie), name, poster_url, status, genres (json), next_air_date, data (json: summary, network, premiered, runtime, providers, logo…), refreshed_at, added_at
- `episodes` — id, title_id (deleted with its title), season, number, name, air_date
- `lists` — id, name (shown in creation order)
- `list_items` — list_id, title_id (primary key together; deleted with their list or title), position (1 = top)

- `watches` — title_id, season, number (primary key together; deleted with their title), watched_on, rating (1–5 or null), review. Keyed by season/number, not episode id, because a refresh re-creates episode rows. season = number = 0 is the whole title.

- `settings` — key, value. Keys: `email`, `email_day` (0 = Sunday), `email_hour` (0–23), `last_email` (date), `shows_sort` (date|title), `share_token`, `prefs:list:<id>` (json, suggested-order checkboxes; deleted with the list). 

## 7. Build phases
1. Search + add + tiles + details + owner login ✅
2. Watchlists + drag and drop ✅
3. Watched tracking + reviews ✅
4. Daily refresh + weekly email ✅
5. Share link + suggested order ✅

## 8. Acceptance checklist
- [x] Owner password login; wrong password is rejected
- [x] Can search and add a TV show and a movie from a phone
- [x] Details show seasons/episodes, status and where to watch
- [x] Status rules pass `npm test`
- [x] Can create lists, add titles, and reorder them by touch (order survives a reload)
- [x] Can mark watched with rating/review
- [x] Weekly email arrives listing the next 7 days
- [x] Share link shows everything read-only; regenerating it kills the old link
