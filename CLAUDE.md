# Folio: notes for Claude Code

Read this first, then `SPEC.md` (the full build spec, v2). This file says **where the build is up
to** and **how to work on it**. Update the "Progress" section at the end of every phase.

## What this is
Folio is a study tracker for the Ignite AI Buildathon 2026 (Education track, rules B.3–B.9).
React 19 + TypeScript + Vite + React Router v8 + Tailwind v4 + shadcn/ui (Radix) + Recharts,
deployed as static files on Vercel. **All data lives in the browser's localStorage.** No backend,
no login, no AI at runtime. Deadline: **Sat 19 Dec 2026, 11:59 PM IST** (aim to submit Saturday evening).

## The official brief
The buildathon's problem statement is "StudySprint — Smart Study Planner". Folio is the app's own name (fine).
Judges will test the brief's literal examples: a weekly hours target, "You haven't studied Science for 3 days",
"You're 7 hours short of this week's target", weakest subject = lowest recorded confidence. Keep those exact.
The author chose daily targets (optionally per weekday) instead of a single weekly number; weekly = their sum.

## Rules (from SPEC.md Part 14, plus lessons so far)
- Build **one phase at a time**, only when asked. End each phase with a plain-language explanation
  so the author can explain every line in the video (rule B.9), plus suggested commit messages.
- **Never commit or push.** The author reviews and commits from his own account.
- **No personal details in any file** (name, school, email, phone, address). Sample data is fictional.
- Don't add libraries without asking. Never add a backend, API route, database or AI SDK.
- Follow the design system in SPEC.md Part 7 and the tokens in `src/index.css`: warm dark, one amber
  accent, Cormorant Garamond (display) / Sora (body) / JetBrains Mono (numbers only).
  No card grids, no side-stripe borders, no gradients, no glassmorphism, no `transition: all`.
  Touch targets ≥ 44px. Visible focus rings. Respect reduced motion.
- Before finishing a phase: `npm test` and `npm run build` must pass, and check the UI in a browser
  at 360px and desktop widths.

## Commands
- `npm install` · `npm run dev` · `npm run build` (runs `tsc -b`, so type errors fail the build)
- `npm test`: Node's built-in test runner on `src/lib/*.test.ts`, with `TZ=Asia/Kolkata` (no extra library)

## How the code is organised
- `src/types.ts`: Prep → Subject → Chapter → Entry (a study session), plus ActiveSession (the running timer).
- `src/lib/`: **pure logic** that is easy to test and explain.
  - `dates.ts`: LOCAL date helpers. Never use `toISOString()` for dates (it's UTC, so wrong in IST
    before 5:30 AM). "This week" = `lastNDays(7)` including today. Functions take an optional `now` for tests.
  - `validate.ts`: `validateEntry`, `validatePrep`, `validateName` (subjects and chapters).
  - `storage.ts`: localStorage keys `folio.v2.data` and `folio.v2.session`, wrapped in try/catch.
  - `history.ts`: sort newest first, filters, group by day.
  - `stats.ts`: totals, chapter summaries, `weekStats`, `weakestSubject` (lowest average recorded confidence), chart data.
  - `goals.ts`: daily target with optional per-weekday targets (`dayGoals`, index = getDay()); weekly = sum.
  - `alerts.ts`: `getAlerts(data, prepId | null, now)`, rules A0–A8, top 3 by priority.
  - `sample.ts`: `buildSampleData(now)`, two fictional preps; tests check it triggers the alerts.
  - `countdown.ts` (exam date: days left, label, validation) and `streak.ts` (days in a row with a
    session, any prep): the optional extras. A9 in `alerts.ts` is the exam alert (≤ 30 days).
  - `confidence.ts`: labels 1 Lost · 2 Shaky · 3 Okay · 4 Solid · 5 Could teach it.
  - Files in `lib/` import each other with **relative paths ending in `.ts`** (e.g. `./dates.ts`), so
    the tests can run in plain Node. App code elsewhere uses the `@/` alias.
- `src/state/`: `store.ts` holds pure actions `(data, input) → newData`. `FolioProvider.tsx` holds state
  and saves to localStorage. `useFolio.ts` is the context hook; `getData()` returns the very latest data.
- `src/pages/`: Landing, Overview, NewPrep (wizard), PrepDashboard, PrepChapters, Focus, NotFound.
- `src/lib/timer.ts`: the timer never counts ticks. It stores `startedAt`, `pausedAt`, `pausedMs` and `endedAt`
  and works out the elapsed time from the clock (`elapsedMs`), so it survives refreshes and sleep.
- `src/components/session/`: the start-session dialog (open it with `useStartSession()(pick)` from
  anywhere inside AppLayout), TimerRing (SVG) and WrapUp (the form after "End session").
- `src/layouts/AppLayout.tsx`: sidebar + page; redirects to `/focus` while a session is running.
- `src/components/`: `wizard/`, `chapters/`, `log/` (log/edit dialog), `history/`, shared pieces
  (ConfidencePicker, ConfidencePips, InlineEditName, AddItemInput, PageHeader, StorageInfo…).
  `components/ui/` = shadcn components, restyled (Button, Input, Select, Dialog, Toggle, Sheet…).

## Gotchas already solved (don't reintroduce them)
- **Stale state in fast updates.** When several changes can happen before React re-renders (pasting a
  list, quick clicks), build the next value from a ref (`latest.current` / `draftRef` / `getData()`),
  not from the render's state. The wizard, the log form and the Chapters page all do this.
- **Fontsource doesn't have Cormorant Garant**, so the app uses Cormorant Garamond.
- **The shadcn CLI** (`npx shadcn add …`) may stop to ask about overwriting `button.tsx`. Answer "no"
  (our button is restyled). It may also re-add an npm package called `cn` and import `cn` from it.
  Remove that package and import `cn` from `@/lib/utils` instead.
- **The big hours figure** (Cormorant) must not use `tabular-nums`: it shows "1 .0" with a gap.
- **Dates in the UI** use `formatDay` / `formatShort` / `formatAgo` from `lib/dates.ts`.

## Progress
| Phase | Status |
|---|---|
| 1 Scaffold, tokens, fonts | ✅ done |
| 2 Spec v2, routing, landing page, sidebar, data layer, date tests | ✅ done |
| 3 F8 onboarding wizard (subjects → chapters → confidence) + Chapters page | ✅ done |
| 4 F1 log past session, F2 history, F3 edit/delete with undo, F4 filters | ✅ done (20 tests pass) |
| 5 F5 dashboard (stats, weakest subject, goal editing, 2 charts), F6 alerts, sample data | ✅ done (37 tests pass) |
| 6 F7 start-session dialog, focus timer, wrap-up, focus lock | ✅ done |
| 7 Overview (overall dashboard across preps) | ✅ done (38 tests pass) |
| Extras: exam countdown (+ alert A9) and revision streak | ✅ done |
| Brief alignment (StudySprint statement): per-day targets, A1 at 3 days, A2 = hours short, weakest = lowest confidence, minutes 1–600 | ✅ done (46 tests pass) |
| Design pass: tap a day on the charts (DayAxis + DayDetail), chart contrast ≥ 3:1, alert icons, weakest-subject block | ✅ done |
| **8 Deploy, polish, README, video, submit** | **next** |

### Notes for Phase 8
- Deploy to Vercel first (`vercel.json` already rewrites every path to `index.html`), then run the
  SPEC Part 9 checklist in a private window, on a phone too.
- README from the SPEC Part 11 template: include the weakest-subject formula (`lib/stats.ts`),
  "this week = last 7 days including today", the alert rules, and name every AI tool and library.
- The build warns that the JS bundle is over 500 kB (mostly Recharts). Harmless; lazy-loading the
  charts is optional polish.
- `components/ProgressRail.tsx` is shared by the prep dashboard and the Overview.
- Charts: the day labels are HTML buttons (`dashboard/DayAxis.tsx`) lined up under the bars (`PLOT_INSET`
  must match the YAxis width 36 and right margin 4). Don't dim unselected bars: it drops them below 3:1
  contrast; the selected bar gets an outline instead. Bars use full-opacity colours (chart-2 = 5.4:1).
- README: list the optional extras (focus timer, exam countdown, revision streak) under B.10.
