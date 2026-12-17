# AI workflow log

A running record of how WorkRadar was built with AI assistance.

## Tools used
- **Claude Code** (Claude Sonnet 5.5) in VS Code: planning, writing code, running the app, taking screenshots, testing.
- **Playwright** (headless Chromium): opened every screen at 1280px and 390px wide to compare with the approved design, and ran click-through tests.
- Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Supabase, Vercel, GitHub CLI.

## Main prompts
1. Brief from the product manager: build WorkRadar from the PRD, the design screenshots and the working prototype; stack, scoring rules, security rules, build order with pauses after steps 2 and 5.
2. "Yes" to the plan (install Git, reuse the existing Supabase project).

## Step 1 and 2: setup and screens (done)
**What AI generated**
- Project scaffold, all 9 routes, the scoring and list rules, the state store, and the CSS.
- Sample data converted from the prototype so that days and times are *offsets from today* (for example "yesterday 16:40"). The demo never goes stale, because real dates are worked out when the page opens.

**Decisions and changes made along the way**
- The prototype CSS was ported almost line for line into `globals.css` (exact colours, spacing, radii), instead of being re-expressed in Tailwind utilities. This keeps the look identical to the approved design. Tailwind is installed and used for its base reset.
- The prototype switched to the mobile layout with JavaScript; this is now a CSS media query (max-width 860px), which works without JavaScript and avoids a flash on load.
- The greeting follows the time of day (the design always said "Good morning").
- The "Refund flow" item lists only GitHub and Jira as sources (as in the design) even though one message came from Slack, so the sample data allows a source list that differs from the message list.
- Turned off Next.js "Cache Components" (a scaffold default): it forbids reading the clock while pre-rendering, and this app is fully interactive and client-side.
- Following the brief over the PRD: changes are saved in Supabase (step 4), not only in the browser.

**Trade-offs**
- Pages load their data in the browser after login, so each page shows "Loading" for a moment. Simple and fast to build; the cost is no server-rendered content, which does not matter for a private demo behind a login.
- Until step 3 and 4, a visitor's changes live in `localStorage`.

## Step 3 and 4: Supabase (done)
**What AI generated**
- Four tables (`items`, `messages`, `user_changes`, `user_prefs`), the Row Level Security rules, and the seed data. The seed SQL is *generated from the same `sample.ts` file the app used before*, so the database and the original design data cannot drift apart.
- A data layer (`src/lib/persistence.ts`) that is the only file talking to Supabase.

**Security checks run (by impersonating each kind of visitor in SQL)**
- Signed-out: cannot read items. Signed-in: can read all 12 items, cannot update items, cannot delete messages, cannot insert a row as another user, sees only their own rows.
- Supabase's own advisor flagged a helper function it had installed (`rls_auto_enable`); execute rights were revoked from public roles.

**What I (the product manager) had to do**
- Switch on *Allow anonymous sign-ins* in the Supabase dashboard (cannot be done from the connector).

**Decisions and trade-offs**
- **Log out hides the app but keeps the anonymous identity** in the browser, so logging back in as Priya shows the same changes. If it created a new anonymous user on each login, every login would start from scratch, and abandoned anonymous users would pile up.
- Saves go through a **queue**, so a quick Undo then Done can never reach the database out of order. A failed save shows a message instead of failing silently.
- If the database cannot be reached, the app shows a banner and falls back to the built-in sample data (nothing is saved) rather than a blank page.
- Supabase limits anonymous sign-ups to about 30 an hour per network address. This does not affect normal visitors, but it did block repeated automated test runs for a while.

## Step 5: AI (done)
**What AI generated**
- `/api/ai`: a server route that calls the Claude API (`claude-haiku-5-5`) for the **daily briefing** and **follow-up drafts** only.
- The route reads the item data itself with the visitor's own login. The browser sends only "briefing" or "draft for item X", so the browser cannot make Claude say things about invented data.
- Claude's answer is checked: every briefing bullet must point at a real item, or it is dropped; an unusable answer falls back to the rule-based briefing.
- Rate limit in the database (a function nobody can call around): 8 AI calls per visitor per hour and 300 per day site-wide. A per-visitor limit alone would not stop someone creating endless anonymous visitors.

**What stays out of AI's hands**
- Ranking and every list are plain code (`src/lib/logic.ts`). Claude cannot send anything or change any data; it returns text only.

**How it was tested without spending money or exposing a key**
- A small fake Claude service on my computer returned a good answer, an answer with an invented item, a failure, and I tested: no key, signed-out calls (rejected with 401), and the rate limit. After the key was added, the **real** Claude API was tested too: a real briefing and a real draft both worked, and the text only used facts from the items.

**Decisions and trade-offs**
- One briefing is written automatically per browser session; after that the visitor presses a button. This keeps cost predictable.
- Without `ANTHROPIC_API_KEY` everything still works (rule-based briefing, template drafts), so the live site never breaks if the key is missing or credit runs out.

**A real bug found by the live Claude test**
- The first real briefing failed: Claude returned JSON with a stray quote mark, which the code could not read, so the app quietly showed the rule-based briefing. The fake Claude I tested with never made that mistake. Fix: the briefing now uses Claude's structured "tool" output, which always returns data in the agreed shape. Lesson: a fake service proves the fallbacks work, but only the real service shows how the real answers look.

**A real bug found by testing**
- In development, the startup data load ran twice and the slower copy could overwrite a setting the visitor had just clicked (the theme sometimes flipped back). The load now runs once, and an older load can never overwrite newer state.

## Step 6 to 8: GitHub, Vercel and live testing (done)
**What AI did**
- Set up Git, scanned every file for secrets before committing (none found; only `.env.example` with names is in the repo), created the public repository `work-radar` and pushed.
- Re-ran the full test suite against the live site: 38 of 38 checks pass at desktop and phone widths, no browser console errors, and a real Claude briefing and draft work on the live site.

**What I (the product manager) did**
- Imported the repository on Vercel and copied the three environment variables from `.env.local` into Vercel myself, so no key ever passed through the AI chat.

**Decisions and trade-offs**
- Public repository: it shows the work, and is safe because all secrets live only in `.env.local` and Vercel. The Supabase "publishable" key is designed to be public; the data is protected by Row Level Security, not by hiding that key.
- A change is saved in the background. If someone hard-reloads the page in the first second after clicking, the save may not finish. Normal navigation inside the app is not affected.
- Left for later (out of scope for the MVP): live integrations with Slack, Jira, GitHub and email, real sign-in, push and email notifications.