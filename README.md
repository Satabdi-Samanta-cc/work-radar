# WorkRadar

A manager's morning view of their team's work. In under two minutes, a manager can see **what matters today, what happened, what needs action and who is blocked**, without checking Slack, Jira, GitHub and email one by one.

This is a demo with sample data. The demo user is **Priya Nair**, Engineering Manager of the Checkout team (8 engineers), with 12 fictional work items.

**Live site:** https://work-radar-sigma.vercel.app (click "Log in as Priya Nair")

## What it does

- **Dashboard:** an AI-written daily briefing, four counts, Needs attention, Top work today, Who is blocked, What happened today.
- **Priority feed:** every open item ranked by a priority score, with the reason shown. Filter by view and by source.
- **Search:** by word, person or ticket ID (for example `refund`, `Ben`, `CHK-482`).
- **Item details:** summary, why it matters, next step, a score breakdown, the original messages, and a follow-up message draft.
- **Assign, Mark done, Snooze** (1 hour, this afternoon, tomorrow 9am, next Monday), with Undo. Lists and counts update at once. Snoozed items are woken by the user.
- **Source links:** every item links to its original message. In this demo the links are `example.com` samples and open a preview page.
- **Notifications** with an unread count, **Settings** (notification types, sources on/off, light/dark/system) and **Profile**, plus empty, error and no-results states.

### How the priority score works (maximum 100)

| Factor | Points |
|---|---|
| Type | Incident 40, Blocker 30, Decision 25, Request 20, Review 15, Update 5 |
| Priority | P1 30, P2 15, P3 5 |
| Due | today 15, tomorrow 8 |
| Time blocked | 1 point per 4 hours, up to 15 |
| Customer impact | 10 |

The score is plain code (`src/lib/logic.ts`). **AI never ranks anything.**

### What AI does (and does not do)

Claude writes only the **daily briefing** and **follow-up drafts**, from the item data. It never ranks, sends or changes anything. It is called from a server route (`/api/ai`) using `ANTHROPIC_API_KEY`. If there is no key, or the call fails, the app shows a rule-based briefing and a template draft, so it works fully without a key. The route is rate limited: 8 AI calls per visitor per hour and 300 per day for the whole site.

## Built with

Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Supabase (Postgres, anonymous sign-in, Row Level Security) and Vercel. Font: Plus Jakarta Sans.

## Run it on your computer

You need Node.js 20 or newer.

```bash
npm install
cp .env.example .env.local     # then fill in the values (see below)
npm run dev                    # opens on http://localhost:3000
```

Other commands: `npm run build` (production build), `npm run lint`.

### Environment variables

Put these in `.env.local` (never commit that file) and, for the live site, in Vercel under **Project > Settings > Environment Variables**.

| Name | Where to find it | Needed? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase: Project Settings > API | Yes |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase: Project Settings > API Keys (the publishable key) | Yes |
| `ANTHROPIC_API_KEY` | console.anthropic.com > API keys | Optional. Without it the rule-based briefing and template drafts are used. |

### Database

The schema and sample data are in `supabase/migrations/` and `supabase/seed.sql`. In Supabase, turn on **Authentication > Sign In / Providers > Allow anonymous sign-ins**.

Security rules (Row Level Security):

- Everyone signed in can **read** the sample items and messages. Nobody can change them.
- Each visitor can **read and change only their own** rows (their Done, Assign and Snooze changes, and their settings).
- Signed-out visitors can read nothing.

Dates in the sample data are stored as offsets from today ("yesterday 16:40"), so the demo never goes stale.

## Project layout

```
src/app/            one folder per screen (login, dashboard, feed, items/[id], search,
                    source/[itemId]/[messageId], notifications, settings, profile) and api/ai
src/lib/logic.ts    score, lists, notifications, search (plain code, no AI)
src/lib/persistence.ts   everything that talks to Supabase
src/lib/store.tsx   app state (actions, Undo, settings, AI calls)
supabase/           migrations and seed data
reference/ (not in this repo)  the PRD, approved design screenshots and original prototype
```

See [AI_WORKFLOW.md](AI_WORKFLOW.md) for how this was built with AI, decisions and trade-offs.
