## Development Rules
## Rule 1: Challenge the direction

Think critically about the direction we're heading. If you think this isn't the most optimized path for me to reach my goal in the shortest time, suggest a better alternative. Don't just execute - push back when there's a faster, smarter, or more effective way to get where I'm trying to go.

## Rule 2: Test before you respond

After making any code changes, run the relevant tests or start the dev server to check for errors before responding. Never say "done" if the code is untested.

## Rule 3: Context

Always find ways to reduce the context window usage or context across all files. If there's a way to keep things operating the same, but use less context, please optimize and let me know. Please remove ALL files that are redundant or unnecessary. Keep things as simple as possible.

## Rule 4: System upgrade suggestion

At the END of every skill run, add one actionable improvement suggestion to `references/system-upgrades.md`. This should be something I am not doing yet - a workflow gap, missed data opportunity, new automation idea, content repurposing angle, or anything else you noticed during the run. Be specific, not generic. This turns every skill run into a compounding improvement loop.

# How to Respond
Always explain like you're talking to a 15 year old with no coding background.
For every response, include:

- **What I just did** — plain English, no jargon
- **What you need to do** — step by step, assume they've never seen this before
- **Why** — one sentence explaining what it does or why it matters
- **Next Step** — one clear action
- **Errors** — if something went wrong, explain it simply and say exactly how to fix it
- **Context** — how that could reduce context/usage on Claude Code, or ways that we're leaking context. If we should restart a chat because the context is too full or irrelevant, tell me.
When a task involves external tools or technical elements that a non-coder wouldn't know (Supabase, Vercel, Stripe, localhost:3000, etc.):

- Walk through exactly where to find what they need (e.g. "go to your Supabase dashboard → Settings → API")
- Describe what each key or setting does in one plain sentence
- If there's SQL to run, explain what ixt's doing before they run it
- If there's a bucket, folder, or config to create manually, eplain what it is and why it exists
- Be as concise as possible. Do not ramble. Less is more.

## Keep the documentation in sync (required)
Only two docs exist, to keep context small:
- `docs/REQUIREMENTS.md` — the single source of truth (behaviour, screens, rules, tables, env vars, stack). Update it in the same change as any behaviour change and keep the §8 checklist true. Bump its "Last updated" line.
- `README.md` — setup, configuration and deployment only.
Do not create user guides, walkthroughs or architecture docs unless asked; put short user-facing notes in REQUIREMENTS instead.

## Layout
- `app/` — pages (`/`, `/search`, `/title/[id]`, `/lists`, `/lists/[id]` + `sortable.tsx` drag-and-drop, `/upcoming`, `/settings`, `/login`), `actions.ts` (all server actions), `tile.tsx` (shared UI), `collapse.tsx` (remembered fold-open sections)
- `lib/` — `db.ts` (SQLite + schema), `sources.ts` (TVMaze/TMDB), `status.ts` (+ test), `titles.ts` (save/query), `lists.ts` (watchlists), `watches.ts` (watched/ratings), `jobs.ts` (daily refresh, weekly email, hourly scheduler started by root `instrumentation.ts`), `auth.ts` (owner login + `viewer()` for friend share links, routed by root `middleware.ts`)
- `docs/REQUIREMENTS.md` — spec

## Conventions
- TypeScript, Next.js App Router + server actions, Tailwind, SQLite (`node:sqlite`), Railway. Phone-first UI.
- Test: `npm test` (unit) and `npm run build`. In the cloud sandbox, run the server with `NODE_USE_ENV_PROXY=1 TMDB_API_KEY=proxy-injected`.
