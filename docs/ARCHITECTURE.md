# My Screen List — Architecture

> How the app is built and why. Behaviour lives in `REQUIREMENTS.md`; setup in `README.md`.
> Last updated: 2026-12-17 (added decision 13: front-end choice).

## 1. Big picture
One Next.js app on one always-on Railway service, with one SQLite file on a Railway volume. No separate API, worker or database server.

```
Phone / desktop browser
        │  HTTPS
        ▼
Railway service (Node ≥ 22.13)
  Next.js 15 — pages (server components) + server actions (app/actions.ts)
  middleware.ts — rewrites friend share links /s/<token>/…
  instrumentation.ts → lib/jobs.ts — hourly timer (daily refresh, weekly email)
        │                         │
        ▼                         ▼
SQLite file (/data/app.db)   TVMaze · TMDB · Resend
```

## 2. Technologies and platforms
| Piece | Choice | Used for |
|---|---|---|
| Framework | Next.js 15 (App Router, TypeScript, server actions) | Pages and all writes |
| UI | React 19, Tailwind 4 | Phone-first dark UI |
| Drag and drop | dnd-kit | Reordering watchlists (touch, mouse, keyboard) |
| Database | SQLite via Node's built-in `node:sqlite` | All data, one file |
| Hosting | Railway (service + volume mounted at `/data`) | Runs the app, keeps the DB between deploys |
| TV data | TVMaze (no key) | TV search, episodes, status |
| Movie data | TMDB (API Read Access Token) | Movie search, "where to watch", network logos |
| Email | Resend | Weekly release email |
| Source control | GitHub | Railway deploys from it |
| Tests | `node --test` (`lib/status.test.ts`), `next build` | Status rules, type checks |

## 3. Code map
- `app/` — one folder per page; `actions.ts` holds every server action; `tile.tsx`, `collapse.tsx`, `submit.tsx` are shared UI.
- `lib/db.ts` — opens SQLite and creates tables on first use (no migration tool).
- `lib/sources.ts` — the only file that calls TVMaze/TMDB.
- `lib/status.ts` — pure rules (status inference, suggested order); unit tested.
- `lib/titles.ts`, `lists.ts`, `watches.ts` — reads/writes per area.
- `lib/jobs.ts` — refresh + email scheduler. `lib/auth.ts` — owner cookie + `viewer()`.

## 4. Architecture decisions
| # | Decision | Why | Trade-off |
|---|---|---|---|
| 1 | SQLite file, not Postgres | Single user, zero cost, no extra service | One server only; back up the file by hand |
| 2 | `node:sqlite` (built in) | No native package to compile | Needs Node ≥ 22.13 |
| 3 | Server actions, no REST API | Less code; forms work without client JS | Not reusable by other apps |
| 4 | In-app hourly timer, not Railway cron | A cron service can't reach the SQLite volume | Jobs only run while the app is up; misses catch up next hour |
| 5 | One password + HMAC-signed cookie | One owner; no accounts to manage | Changing `APP_PASSWORD` logs everyone out |
| 6 | Friends via secret share link, read-only | No friend accounts; link can be replaced or turned off | Anyone with the link can view |
| 7 | TVMaze for TV, TMDB for movies | TVMaze is free with full episode lists; TMDB has movies and providers | Two sources to keep in step |
| 8 | Infer "Renewed" from episodes (`lib/status.ts`) | TVMaze has no Renewed status | Depends on TVMaze listing next-season episodes |
| 9 | Watches keyed by season/number, not episode id | Refresh re-creates episode rows | Renumbered episodes can lose a tick |
| 10 | Only open seasons send episodes | Huge shows (~10,000 episodes) were slow | One extra tap to open old seasons |
| 11 | Optimistic drag reorder, full order saved | Feels instant on a phone | Last write wins |
| 12 | Fold-open state and some filters in `localStorage` | Per-device memory without DB writes | Not synced between devices |
| 13 | Next.js + React + Tailwind front end, not plain HTML/JS (as in draftBoard) | Screens mostly show data, so the server builds pages directly with no API to write; React unlocks dnd-kit for touch drag-and-drop; Tailwind speeds phone-first styling. No live multi-user updates needed (draftBoard's reason for plain JS + SSE) | More dependencies and a build step to keep current |

When a decision changes, edit its row (don't add a second one) and bump "Last updated".
