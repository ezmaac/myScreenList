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
Four documents in `docs/` describe the app and **must be updated in the same change** whenever behaviour, screens, settings, data formats or rules change:

| Document | Audience | Update when… |
|---|---|---|
| `docs/REQUIREMENTS.md` | AI/developer rebuilding the app | Any behaviour, rule, screen, API route, schema column, env var, data-import rule or scoring weight changes. Keep the acceptance checklist (§13) true. |
| `docs/USER_GUIDE.md` | The user | Anything a user sees or does changes (screens, buttons, options, wording, phone layout, FAQ). |
| `docs/WALKTHROUGH.md` | When presenting the app | A screen or headline feature is added, removed or changes how it's demonstrated. |
| `docs/ARCHITECTURE.md` | Anyone wanting the big picture | Components, data storage/tables, dependencies, API route count, live-update approach, hosting or configuration change. |

Also update `README.md` when setup, configuration or deployment changes. Bump the "Last updated" date in each document you touch. Before finishing a change, re-read the relevant sections and confirm they still match the code.

## Layout
- TBD

## Conventions
- TBD
