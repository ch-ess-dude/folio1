# Folio — Study Tracker · Build Spec (v2)

**Ignite AI Buildathon 2026 · Track: B.3 BUILD — Education**
**Submission deadline: Sat 19 Dec 2026, 11:59 PM IST** (screening test is the next day, 20 Dec)

This file is the single source of truth for building the app with Claude Code.
Build it **phase by phase** (Part 8). Each phase ends in a working app and a Git commit.
Anything labelled **OPTIONAL** is extra. Build it only after F1–F6 work and are deployed.

> **v2 changes (16 Dec):** the single-page layout became a multi-page app. A landing page, a sidebar of
> **preps** (JEE prep, Board prep, SAT prep…), each with its own subjects, chapters, goal and dashboard,
> a focus-timer page, and an overall dashboard across all preps. Rules, dates, validation and the design
> system are unchanged from v1.

> **For Claude Code:** read this whole file before writing code. Build only the phase you're asked for.
> Explain what you built in plain language at the end of each phase, so the author can explain every line himself (rule B.9).
> Never put real personal details anywhere: no school, address, phone, email (rule B.6).

---

## 0. Buildathon rules this spec obeys

| Rule | What it means here |
|---|---|
| B.3 Education | Track study time and subjects. Inputs: date, subject, topic, minutes, confidence 1–5. A weekly hours goal. Dashboard: totals, charts, weakest subject, progress. Sample alerts for neglected subjects and falling short of the target. Optional: exam countdown, focus timer, revision streak. |
| B.4 F1–F6 | F1 Add an entry and reject invalid inputs · F2 Saved history, newest first, survives refresh · F3 Edit and delete · F4 Filter or search · F5 Goal and dashboard (numbers, a chart, progress) · F6 Smart alerts (at least 2 messages that change, at least 1 based on dates) |
| B.5 Technical | Works on laptop and mobile. No login. Browser storage only (`localStorage`). No secrets in code. **"This week" = the last 7 days including today.** Sample or made-up data only. |
| B.6 Content | General study tips only. Label the app as an educational demo. No personal info in code, README, screenshots or video. |
| B.7 Submit | Public GitHub repo with a README and regular commits · a live link that opens without login (test it in a private window) · a 2–3 minute video (YouTube Unlisted or Drive "anyone with link"), no unlicensed music or images |
| B.9 Honesty | Name every AI tool and library in the README and the submission form. The author must be able to explain all of it. |

### How v2 maps onto the rules

| Rule input | In Folio v2 |
|---|---|
| date | the session's local date (manual log), or the day the timer started |
| subject | a subject inside the chosen prep |
| topic | **the chapter** (inside that subject) |
| minutes | typed (manual log) or measured by the focus timer, then editable |
| confidence 1–5 | asked at the end of every session; also set per chapter during onboarding |
| weekly hours goal | each prep stores a **daily target**; the app always shows it as a weekly goal too (4 h/day → 28 h/week). All goal maths uses the weekly number over the last 7 days. |
| focus timer (optional in B.3) | a core part of v2: the main way to log a session |

### Where the data lives (state this in the app, README and video)

**Everything the user enters, and the sample data, is stored only in that person's own browser (`localStorage`).**
- No server, no database, no account, no login. Nothing is sent anywhere.
- Data survives refresh and restart, but stays on that device and that browser. A phone and a laptop each have their own separate data.
- Clearing browser data, or using a private/incognito window, starts empty. That's expected; the app explains it.
- Vercel only serves the app's static files. It never sees anyone's entries.
- In the app: a line in the sidebar footer (and on the landing page), *"Educational demo · Your data is stored only in this browser."*, plus a small ⓘ popover explaining the points above.

**Not visible in the screenshots:** B.1–B.2, Annexure C (optional enhancement marks) and B.11–B.12 (deadline lock and pre-submission checklist). **Read those sections on the LMS before Phase 8.**

---

## 1. Product

**Problem.** Students preparing for several exams lose track of where their hours actually go. They over-study the comfortable subjects and quietly neglect the weak ones, and each exam has its own syllabus, so one flat list of "subjects" doesn't fit.

**User.** A Class 9–12 student juggling school boards and one or more competitive exams (JEE, NEET, SAT…), studying in sessions of 20 minutes to 2 hours.

**One line.** *Folio is a study journal that notices what you're avoiding.*

**Key idea: preps.** A **prep** is one thing you're studying for ("JEE prep", "Board prep", "SAT prep"). Each prep has its own subjects → chapters → confidence, its own daily target, and its own dashboard. An overall dashboard adds them all up.

**Core loop.** Start a session (pick prep → subject → chapter) → focus timer → wrap up (minutes, confidence, what you got done) → see the prep's week (hours, goal, weakest subject) → get nudged (alerts) → next session.

**No AI.** Folio uses no AI at runtime. (Uploading a syllabus for automatic parsing was considered and dropped: it would need AI. It's a personal idea for later, not part of this build.)

---

## 2. Tech stack

**React + TypeScript + Vite · React Router · Tailwind CSS v4 + shadcn/ui · deployed on Vercel · data in `localStorage`.**

Node.js is only the development toolchain. The deployed app is static files. **No backend, no API routes, no database.**

| Piece | Use |
|---|---|
| Node.js LTS (20+) + npm | dev server, packages, build |
| Vite | dev server and production build |
| React 19 + TypeScript | UI components; types catch data-shape bugs |
| **React Router (`react-router`)** | the pages (landing, overview, prep pages, focus). Added in v2. |
| Tailwind CSS v4 | styling; tokens are CSS variables (Part 7) |
| shadcn/ui (Radix) | Button, Input, Label, Select, ToggleGroup, Popover, Dialog, Sheet, Progress, Tooltip, Sonner, Chart, Badge, Separator |
| Recharts (through shadcn `chart`) | dashboard charts |
| lucide-react | icons |
| Fontsource | Cormorant Garamond, Sora, JetBrains Mono (self-hosted) |
| clsx + tailwind-merge | the `cn()` class helper |

**Deliberately not used:** react-hook-form / zod (a plain `validate()` is easier to explain), Redux / Zustand (one React context is enough), date libraries (our helpers are ~40 lines), Next.js (no server), any AI SDK.

**Phase 1 notes (as built):** Fontsource doesn't publish *Cormorant Garant*, so the display face is **Cormorant Garamond** (same family). The shadcn CLI added Geist, `next-themes` and an npm package called `cn`; all three were removed. TypeScript 7 dropped `baseUrl`, so the `@/` alias uses `paths` only.

### File structure

```
folio/
├── index.html
├── vercel.json                    # rewrite every path to /index.html (needed for client-side routes)
├── src/
│   ├── main.tsx                   # fonts + CSS, mounts <App/>
│   ├── App.tsx                    # <FolioProvider> + the router (route table, Part 4)
│   ├── index.css                  # Tailwind + design tokens (Part 7)
│   ├── types.ts                   # Prep, Subject, Chapter, Entry, ActiveSession, FolioData
│   ├── lib/
│   │   ├── dates.ts               # LOCAL date helpers (critical, see 3.4)
│   │   ├── ids.ts                 # makeId("e") → "e_lq3k9x_4f2a"
│   │   ├── storage.ts             # localStorage read/write, try/catch, versioned keys
│   │   ├── validate.ts            # entry / prep / subject / chapter validation (pure)
│   │   ├── stats.ts               # weekly totals, weakest subject, per-day minutes (pure)
│   │   ├── alerts.ts              # smart alert rules (pure)
│   │   ├── sample.ts              # fictional demo data generator
│   │   └── utils.ts               # cn()
│   ├── state/
│   │   ├── store.ts               # pure "actions": (data, input) → new data
│   │   ├── FolioProvider.tsx      # holds the data in useState, saves to localStorage
│   │   └── useFolio.ts            # the context + useFolio() hook
│   ├── layouts/
│   │   └── AppLayout.tsx          # sidebar + page outlet; redirects to /focus while a session runs
│   ├── pages/
│   │   ├── Landing.tsx            # "/"
│   │   ├── Overview.tsx           # "/app"        overall dashboard
│   │   ├── NewPrep.tsx            # "/app/new"    onboarding wizard
│   │   ├── PrepDashboard.tsx      # "/app/p/:prepId"
│   │   ├── PrepChapters.tsx       # "/app/p/:prepId/chapters"
│   │   ├── Focus.tsx              # "/focus"      timer + wrap-up, no sidebar
│   │   └── NotFound.tsx
│   └── components/
│       ├── ui/                    # shadcn (generated, restyled)
│       ├── Sidebar.tsx
│       ├── StorageInfo.tsx        # ⓘ popover
│       ├── StartSessionDialog.tsx # prep → subject → chapter picker, "+ Add new"
│       ├── LogSessionForm.tsx     # F1 manual log + F3 edit
│       ├── HistoryList.tsx        # F2 + F3
│       ├── HistoryFilters.tsx     # F4
│       ├── WeekSummary.tsx        # F5 numbers + goal + progress
│       ├── DailyChart.tsx         # F5
│       ├── SubjectChart.tsx       # F5
│       ├── AlertsPanel.tsx        # F6
│       ├── ConfidencePicker.tsx   # 1–5 segmented control (used everywhere)
│       └── TimerRing.tsx          # SVG ring for the focus page
├── public/favicon.svg
├── README.md
└── SPEC.md
```

**State pattern:** `FolioProvider` holds one `FolioData` object in `useState`, loads it from localStorage once, and writes it back in a `useEffect` whenever it changes. Every change goes through a small pure function in `state/store.ts` (e.g. `addChapter(data, input) → newData`), so the logic is testable and easy to explain. Components call `useFolio()` to get `data` and the actions. Derived numbers come from `lib/stats.ts` via `useMemo`.

---

## 3. Data model and rules

### 3.1 Types

```ts
type Confidence = 1 | 2 | 3 | 4 | 5

interface Prep {
  id: string             // "p_…"
  name: string           // "JEE prep" — 2–40 chars, unique (case-insensitive)
  dailyGoalHours: number // 0.5–12, step 0.5: the target for every day
  dayGoals?: number[]    // optional per-weekday targets (0–12, step 0.5; index = getDay(), 0 = Sunday). Weekly goal = sum of the 7
  examDate?: string      // OPTIONAL feature, YYYY-MM-DD
  createdAt: number
}

interface Subject {
  id: string             // "s_…"
  prepId: string
  name: string           // 2–40 chars, unique within the prep
  createdAt: number
}

interface Chapter {
  id: string             // "c_…"
  prepId: string
  subjectId: string
  name: string           // 2–80 chars, unique within the subject
  startConfidence: Confidence | null  // set in onboarding; null if added mid-session
  createdAt: number
}

interface Entry {        // one study session
  id: string             // "e_…"
  prepId: string
  subjectId: string
  chapterId: string
  date: string           // LOCAL calendar date, YYYY-MM-DD
  minutes: number        // integer 1–600
  confidence: Confidence // how it felt at the end of the session
  note: string           // "what did you get done?" — optional, ≤ 140 chars
  source: "timer" | "manual"
  createdAt: number      // tie-breaker for sorting
  updatedAt: number
}

interface ActiveSession { // the running focus timer (at most one)
  prepId: string; subjectId: string; chapterId: string
  startedAt: number       // ms timestamp
  pausedAt: number | null // set while paused
  pausedMs: number        // total paused time so far
  targetMinutes: number | null // 25 / 45 / 60 / 90, or null = open-ended
  returnTo: string        // route to go back to after wrap-up
}

interface FolioData {
  version: 2
  preps: Prep[]; subjects: Subject[]; chapters: Chapter[]; entries: Entry[]
}
```

**Current confidence of a chapter** = the confidence of its most recent entry, or `startConfidence` if it has no entries, or "not rated".

**Deleting:** deleting a prep deletes its subjects, chapters and entries (behind a Dialog where you type the prep's name). A subject or chapter that has entries can't be deleted, only renamed (the Chapters page explains why). Entries are deleted with undo (F3).

### 3.2 Storage

Keys: `folio.v2.data` (FolioData) and `folio.v2.session` (ActiveSession or absent). Both handled in `lib/storage.ts`.
Every read and write is wrapped in `try/catch`; corrupt or missing data falls back to empty defaults and never crashes. The `version` field allows a later migration. (Phase 1's `folio.v1.*` keys were never written, so there's nothing to migrate.)

### 3.3 IDs

`makeId(prefix)` → `${prefix}_${Date.now().toString(36)}_${4 random base-36 chars}`.

### 3.4 Dates: the bug that ruins most submissions

**Never use `new Date().toISOString().slice(0,10)` for "today".** That gives the UTC date. In IST, between 12:00 AM and 5:30 AM it returns *yesterday*.

`lib/dates.ts` provides (each takes an optional `now` so tests can fake the clock):
- `todayLocal(now?)` → `YYYY-MM-DD` from `getFullYear / getMonth / getDate`
- `toDateStr(date)` → `YYYY-MM-DD` of a Date in local time
- `parseLocal("2026-12-16")` → a Date at local midnight (never `new Date("2026-12-16")`, which is UTC)
- `addDays(dateStr, n)` → dateStr
- `daysBetween(a, b)` → integer, rounded (survives daylight-saving changes)
- `lastNDays(n, now?)` → array of dateStr, oldest first, **including today**
- `isInLastNDays(dateStr, n, now?)` → `0 ≤ daysBetween(dateStr, today) ≤ n−1`
- `isInThisWeek(dateStr, now?)` → `isInLastNDays(dateStr, 7, now)`
- `formatDay(dateStr, now?)` → "Today" / "Yesterday" / "Mon 14 Dec"

**"This week" is exactly `lastNDays(7)`**, per rule B.5. Label it "Last 7 days" in the UI.

### 3.5 Validation (all pure functions in `lib/validate.ts`)

Each returns `{ ok: boolean, errors: Record<field, message> }`.

**`validateEntry(input, data, editingId?)`** (F1)

| Field | Rule | Error message |
|---|---|---|
| prep | required; exists | "Choose what you're studying for." |
| subject | required; belongs to that prep | "Choose a subject." |
| chapter | required; belongs to that subject | "Choose a chapter." |
| date | required; real date; not in the future; not more than 365 days ago | "Pick the day you studied." / "That date is in the future." / "Keep it within the last year." |
| minutes | required; whole number; 1–600 | "Minutes must be a whole number between 1 and 600." |
| confidence | required; integer 1–5 | "Rate how confident you feel (1–5)." |
| note | ≤ 140 characters | "Keep the note under 140 characters." |
| extra guard | one day's total across **all preps** ≤ 960 minutes (16 h), ignoring the entry being edited | "That would make over 16 hours on one day. Check the minutes." |

**`validatePrep(name, dailyGoalHours, data, editingId?)`**: name 2–40 chars, not only symbols/numbers, unique → "Give it a name (2–40 characters)." / "You already have a prep called that." · goal 0.5–12 in steps of 0.5 → "Daily target must be between 0.5 and 12 hours."

**`validateSubject` / `validateChapter`**: 2–40 / 2–80 chars, not only symbols/numbers, unique within the parent → "Name the subject (2–40 characters)." / "Name the chapter (2–80 characters)." / "That's already on the list."

---

## 4. Pages and navigation

### 4.1 Route table

| Route | Page | Sidebar? |
|---|---|---|
| `/` | Landing | no |
| `/app` | Overview (overall dashboard) | yes |
| `/app/new` | New prep (onboarding wizard) | yes |
| `/app/p/:prepId` | Prep dashboard | yes |
| `/app/p/:prepId/chapters` | Prep chapters | yes |
| `/focus` | Focus timer + wrap-up | **no** |
| `*` | Not found (link back to `/app`) | — |

`vercel.json` rewrites all paths to `/index.html` so refreshing `/app/p/…` doesn't 404 on Vercel.
An unknown `prepId` shows "That prep doesn't exist (maybe it was deleted)" with a link to `/app`.

### 4.2 Landing (`/`)

Styled like the home screen of a chat app, without any AI:

```
                       FOLIO
      A study journal that notices what you're avoiding.

   ┌──────────────────────────────────────────────┐
   │ What are you preparing for?   e.g. JEE prep  │  →   (Enter or arrow)
   └──────────────────────────────────────────────┘
        [ JEE prep ] [ NEET prep ] [ Board exams ] [ SAT ]     ← quick-fill chips

                 [ Start tracking ]   or   Try with sample data

     Educational demo · Your data is stored only in this browser. ⓘ
```

- The box is a real input: typing a name and pressing Enter goes to `/app/new?name=JEE%20prep` with step 1 pre-filled. The chips fill the box.
- **Start tracking** → `/app/new` if there are no preps yet, otherwise `/app`. If preps exist, the button reads **Continue** and a small line shows "2 preps · 14.5 h this week".
- **Try with sample data** loads the fictional sample (Part 5, F5) and opens `/app`. Hidden once any data exists.
- The landing page keeps a quiet, centred composition: the wordmark in Cormorant at display size, nothing else competing.
- Not on the landing page: an upload button (dropped, see Part 1).

### 4.3 App shell (sidebar)

```
┌───────────────┬────────────────────────────────────────┐
│ FOLIO         │  page header (title · "Last 7 days")   │
│               │                                        │
│ ▸ Overview    │  page content                          │
│               │                                        │
│ PREPS         │                                        │
│ ● JEE prep    │                                        │
│    Dashboard  │                                        │
│    Chapters   │                                        │
│ ○ Board prep  │                                        │
│ + New prep    │                                        │
│               │                                        │
│ [▶ Start session]                                      │
│ Educational demo · stored in this browser ⓘ            │
│ Sample data · Clear all                                │
└───────────────┴────────────────────────────────────────┘
```

- Desktop (≥ 1024px): fixed sidebar, 264px wide, separated by a hairline border (no filled panel).
- Mobile: a top bar with the wordmark and a menu button that opens the sidebar in a shadcn `Sheet` (left). A sticky bottom **"▶ Start session"** button.
- The prep you're inside is expanded to show its two links; others collapse to one line with a small amount-this-week figure in mono.
- **Start session** opens `StartSessionDialog` (Part 5, F7). On a prep page, the prep is pre-selected.
- Utility links: **Load sample data** (only when there is no data) and **Clear all** (Dialog: type "clear" to enable).

### 4.4 Prep dashboard (`/app/p/:prepId`)

Sections in order (one column on mobile, two columns from 1024px for the bottom pair):
1. Header: prep name (Cormorant), "Last 7 days · Wed 16 Dec", buttons **Start session** and **Log past session**.
2. Alerts for this prep (F6).
3. This week (F5): hours vs weekly goal, progress, sessions, avg confidence, active days, weakest subject, daily chart, subject chart. Daily target is edited inline here.
4. History for this prep (F2–F4), with the manual log form opening in a Dialog (F1/F3).

### 4.5 Prep chapters (`/app/p/:prepId/chapters`)

- Every subject as a section with a ruled header: subject name, hours this week, chapter count.
- Under it, open rows: chapter name · current confidence (5 pips + label) · total time · last studied ("6 days ago" / "never") · actions (Start session here ▶, rename, delete if it has no entries).
- **+ Add chapter** at the end of each subject (inline input + confidence picker). **+ Add subject** at the bottom.
- Rename the prep and change its daily target here (a small "Prep settings" area), and **Delete prep** (Dialog, type the name).
- Sort chapters: as entered (default) or weakest first (toggle).

### 4.6 Overview (`/app`)

- Empty state (no preps): "Nothing to track yet. Create your first prep." + New prep button + Load sample data.
- **All preps, last 7 days:** total hours in a sentence ("21.5 h across 3 preps"), sessions, active days.
- **Split by prep:** one open row per prep, showing name · hours · its own progress rail vs its weekly goal · link to its dashboard.
- **Minutes per day, stacked by prep** (7 bars).
- **Top alerts across all preps** (max 3, each prefixed with the prep name).
- **All history** (F2–F4) with an extra **Prep** filter.

### 4.7 Focus (`/focus`)

The only page without the sidebar. It hides everything else so the session is less distracting.

```
 JEE prep · Physics
 Rotational motion                                   [ Pause ]  [ End session ]

        ┌───────────┐
        │  ◯ ring   │      Target  25 · 45 · 60 · 90 · Open
        │  23:41    │      Started 4:12 PM
        └───────────┘
```

- Heading: prep · subject on one line, chapter large below it (Cormorant).
- **Ring timer** (left on desktop, top on mobile). Counts **up**. With a target, the ring fills towards it and shows "Target reached" quietly when passed (it keeps counting). With "Open", the ring completes once per hour.
- **Pause / Resume**, **End session**, and a small **Discard** link (Dialog to confirm).
- **Survives refresh and hidden tabs:** the time is always `now − startedAt − pausedMs`, never a tick counter. The running session lives in `folio.v2.session`.
- `document.title` shows the time ("23:41 · Folio") so it's visible from other tabs.
- **Lock:** while a session is running, every `/app…` route redirects to `/focus` (done in `AppLayout`). A browser can't block other tabs or apps; Folio only locks itself. Say so honestly in the video.
- **Wrap-up** (same page, replaces the timer after End session):
  - Minutes (pre-filled from the timer, rounded; editable, 1–600)
  - Date (pre-filled with the day the timer started; editable)
  - Confidence 1–5 (required)
  - "What did you get done?" (optional, ≤ 140 chars)
  - **Save session** → validates (3.5), saves the entry with `source: "timer"`, clears the session, toast "Logged 45 min of Physics · Rotational motion.", returns to `returnTo`.
  - If the timer shows under 5 minutes: explain that sessions under 5 minutes aren't saved, and offer "Edit minutes" or "Discard".

---

## 5. Features and acceptance tests

### F1 — Log an entry (rejects invalid inputs)

Two ways in, same validation (`validateEntry`):
- **Focus wrap-up** (4.7).
- **Log past session** form (`LogSessionForm`, in a Dialog): prep (pre-filled on a prep page) → subject → chapter (each a `Select`, each with "+ Add new…"), date (`type="date"`, default today, `max` today), minutes (`inputmode="numeric"` + chips 25 · 45 · 60 · 90), confidence (`ConfidencePicker`: 1 "Lost" · 2 "Shaky" · 3 "Okay" · 4 "Solid" · 5 "Could teach it"), note.

**Behaviour:** on submit, run validation. If it fails, show each message under its field (`aria-describedby`, `aria-invalid="true"`), move focus to the first invalid field, and save nothing. Errors clear as soon as the field becomes valid. On success, save, close, and toast. Keep the prep/subject/chapter for the next manual log.

**Acceptance tests**
- [ ] Empty submit → errors on every required field, nothing saved
- [ ] Minutes = 0, 3, 601, 45.5, "abc" → each rejected
- [ ] Tomorrow's date → rejected (also by typing it in on desktop)
- [ ] A chapter name of only spaces when adding a new chapter → rejected
- [ ] A valid entry appears at the top of History and the dashboard updates immediately

### F2 — Saved history (newest first, survives refresh)

- Sort by `date` descending, then `createdAt` descending.
- Group under day headers ("Today", "Yesterday", "Mon 14 Dec"), each with that day's total ("2 h 15 m").
- Row: subject · chapter · duration · confidence pips · note (muted, one line) · timer/manual icon · edit · delete. On the Overview, the prep name is shown too.
- Empty state: "Nothing logged yet. Your first session goes here." + Start session.
- **Acceptance:** [ ] add 3 entries → refresh → all 3 there, in order · [ ] a backdated entry sorts below newer days

### F3 — Edit and delete

- **Edit** opens `LogSessionForm` filled in, titled "Edit session", button "Save changes". The 16-hour check ignores the entry being edited. After saving, the row briefly highlights.
- **Delete** removes the entry at once with a Sonner toast "Deleted · **Undo**" (6 s). Undo puts it back. No `confirm()` / `alert()`.
- **Acceptance:** [ ] edit minutes → dashboard total changes · [ ] delete → undo → back in the same position · [ ] delete → wait → refresh → still gone

### F4 — Filter or search

- Search box (topic = chapter name, subject name and note; case-insensitive; 150 ms debounce).
- Subject select (All / one subject). On the Overview, also a Prep select.
- Range chips: Last 7 days · Last 30 days · All time.
- Confidence chips: All · Weak (1–2) · Okay (3) · Strong (4–5).
- Filters combine (AND). "Showing 6 of 41 sessions" + "Clear filters" when any filter is active. No match: "No sessions match. Clear filters?"
- Filters affect History only. Dashboards always show the last 7 days.

### F5 — Goal and dashboard (per prep, plus overall)

**Goal.** Each prep has a daily target (`dailyGoalHours`), optionally different per weekday (`dayGoals`: lighter on school or practice days, 0 = rest day). The weekly target is the 7 days added up (any 7 days in a row contain each weekday once). The dashboard shows "of 22.5 h (2.5 h on weekdays · 5 h at weekends)"; tap it → a popover with "Same every day / Different by day" (logic in `lib/goals.ts`). This answers the brief's "study hours per week" goal while keeping daily targets realistic.

**Numbers** (for `lastNDays(7)`, this prep only):
- Hours studied (1 decimal) vs weekly goal
- Progress %, capped at 100% on the bar but true in text ("112%")
- Sessions · average confidence **weighted by minutes** · active days out of 7

**Weakest subject** (within the prep), as the brief asks: **the subject with the lowest average recorded confidence** (the plain average of its sessions' 1–5 ratings).
- A tie goes to the subject with fewer minutes studied. Subjects with no sessions aren't compared (nothing recorded yet).
- Show the reason: "Science: average confidence 1.5 across 2 sessions".
- Put the formula in the README.

**Charts** (shadcn `Chart` + Recharts):
1. **Minutes per day** (`DailyChart`): 7 vertical bars, oldest → today, labelled Mon/Tue…; today's bar in the accent colour, others muted; a dashed line at the daily target. On the Overview, bars are stacked by prep (`--chart-1…5`).
2. **Hours by subject** (`SubjectChart`): horizontal bars, sorted, value at the end of each bar.
- Each chart sits in a `figure` with an `aria-label` summary. Grid lines off or hairline `--border`; axis numbers in JetBrains Mono.

**Progress bar.** Thin rail. Under 50% muted red, 50–99% amber, ≥ 100% accent + a quiet "Goal met".

**Sample data** (`lib/sample.ts`): two fictional preps over the last 14 days: "JEE prep" (Physics, Chemistry, Mathematics; ~25 entries; Chemistry deliberately neglected for 6 days; two chapters rated 2 about 4–8 days ago) and "Board prep" (English, Computer Science; ~8 entries). Enough to show every alert.

### F6 — Smart alerts (≥ 2 changing messages, ≥ 1 date-based)

`lib/alerts.ts` exports `getAlerts(data, prepId | null, now)` → `{ id, tone: "warn"|"info"|"good", text, prepId }[]`, sorted by priority, **at most 3 shown**. With `prepId = null` (Overview), rules run per prep and the text is prefixed with the prep name. Every rule is a pure function.

| # | Rule | Trigger | Example | Date-based? |
|---|---|---|---|---|
| A0 | No data | prep has no entries | "Start your first session to get insights." | |
| A1 | Neglected subject | a subject with past entries but none for ≥ 3 days | "You haven't studied Science for 3 days. Time to revise it!" (wording from the brief) | ✅ |
| A2 | Goal shortfall | hours this week (last 7 days) < weekly target | "You're 7 hours short of this week's target (10 h)." Remaining = target − this week's total. | |
| A3 | Revision due | an entry with confidence ≤ 2, 3–10 days ago, and no later entry on that chapter | "Revisit Electrochemistry (rated 2, 5 days ago)." | ✅ |
| A8 | Never started | a chapter rated ≤ 2 at onboarding with no entries, prep older than 2 days | "Thermodynamics is rated Shaky and hasn't had a session yet." | ✅ |
| A4 | Nothing today | after 6 PM local and no entry today (in any prep) | "Nothing logged today yet. Even one session keeps the week honest." | ✅ (time) |
| A7 | Lopsided week | one subject > 60% of the prep's minutes this week (≥ 3 h logged) | "Mathematics took 68% of this week. Balance it out?" | |
| A6 | Goal met | hours ≥ weekly goal | "Weekly goal met. Spend extra time on your weakest subject: Chemistry." | |

**Priority:** A0 > A1 > A9 > A2 > A3 > A8 > A4 > A7 > A6 (A9 = optional exam countdown alert; A5 "on pace" was dropped because A2 now always shows the hours remaining).
In the demo, alerts must visibly change when you add or delete an entry, or change the goal.
Tips are general study advice only; nothing medical (rule B.6).

### F7 — Start a session (picker) and focus timer

`StartSessionDialog`, a short stepped dialog:
1. **Which prep?** (skipped when started from a prep page). List of preps as large radio rows.
2. **Which subject?** Subjects of that prep + "+ Add new subject" (inline input, `validateSubject`).
3. **Which chapter?** Chapters of that subject, each showing its confidence pips and "last studied", + "+ Add new chapter" (inline input, `validateChapter`; `startConfidence` stays null, since confidence is asked at wrap-up).
4. **Target** chips 25 · 45 · 60 · 90 · Open (default 45), then **Start** → saves `ActiveSession` and navigates to `/focus`.

Back buttons on every step; keyboard: arrows + Enter. Starting from a chapter row (4.5) skips to step 4.

**Acceptance:** [ ] start → refresh → timer still running with the right time · [ ] switch tabs 2 min → time is right · [ ] while running, visiting `/app` redirects to `/focus` · [ ] end → wrap-up → save → entry is in History with `source: timer` · [ ] under 5 min → can't save, can discard

### F8 — Onboarding: new prep wizard (`/app/new`)

Steps, with a progress line "Step 2 of 4" at the top and Back / Next buttons:
1. **Name & target.** Prep name (pre-filled from `?name=`), daily target hours (default 3). Optional quick-start subject presets by name: JEE → Physics, Chemistry, Mathematics · NEET → Physics, Chemistry, Biology · Boards → English, Physics, Chemistry, Mathematics · SAT → Reading & Writing, Math. Presets fill step 2; nothing is fetched or parsed.
2. **Subjects.** Add subjects (chips with remove ×). At least 1, at most 12.
3. **Chapters.** For each subject, add chapters (inline list). At least 1 chapter in total. A subject can be left empty and filled later on the Chapters page.
4. **Where you stand.** Every chapter with a `ConfidencePicker`. "Set all to…" helper. A chapter can be left as "Not started yet" (null).
5. **Create** → writes prep + subjects + chapters in one action, toast "JEE prep is ready.", goes to its dashboard.

The wizard keeps its draft in component state (closing the tab mid-wizard loses the draft; that's acceptable and explained by a line in the wizard).

---

## 6. Screen rules (layout)

- **Mobile-first.** Base styles target 360px wide; no horizontal scroll at 360px.
- Desktop sidebar from 1024px. Content max width 960px inside the main area.
- **No card grids.** Sections are separated by ruled lines and generous vertical space. Rows are open rows with hairline dividers.
- The hours figure sits inside a sentence ("14.5 h of 28 h"), Cormorant at `text-6xl` on mobile. Not the hero-metric template.
- Body text max 65 characters per line. Touch targets ≥ 44×44px.

---

## 7. Design system: register and tokens (unchanged from v1)

**Register:** `daily` (grounded, warm, editorial: a typeset journal that happens to be interactive). Dashboard numbers borrow from `precision` (monospace numbers, signal without noise). The **focus page** leans further toward quiet: fewer elements, more space, slower motion.

**Type:** Cormorant Garamond (display: page titles, the big hours figure, day headers, the timer's chapter name) · Sora (body, labels, inputs, buttons) · JetBrains Mono (numbers only). Never Inter, Roboto or Arial.

**Colour:** committed warm dark, a single amber accent; every neutral tinted, no pure black/white.

### 7.1 Tokens

The full token set is in `src/index.css` (shadcn variable names, OKLCH values): `--background oklch(14% 0.008 60)`, `--foreground oklch(88% 0.01 60)`, `--primary oklch(72% 0.14 85)` (amber), `--muted-foreground oklch(66% 0.012 60)`, `--border oklch(26% 0.008 60)`, `--input oklch(36% 0.01 60)`, `--destructive`/`--warn oklch(62% 0.14 30)`, `--good oklch(70% 0.11 150)`, `--surface-raised oklch(22% 0.009 60)`, `--chart-1…5`, `--radius 0.5rem`, fonts `--font-display / --font-sans / --font-mono`, easings `--ease-out-expo cubic-bezier(0.16,1,0.3,1)` and `--ease-out-quart cubic-bezier(0.25,1,0.5,1)`. Dark only. **`index.css` is the source of truth for values.**

### 7.2 Components (shadcn → Folio)

| Need | Component | Notes |
|---|---|---|
| Text, date, number fields | `Input` + `Label` | `--surface-raised` bg, `--input` border, 44px tall, visible focus ring |
| Prep / subject / chapter pickers | `Select`, or radio rows in the start dialog | menu uses `--popover` |
| Confidence 1–5 | `ToggleGroup type="single"` in `ConfidencePicker` | 44px segments; selected = amber fill, dark text; label shown below |
| Chips (minutes, targets, filters, presets) | `ToggleGroup` / `Badge` | pill, hairline border; active = `--accent` tint |
| Buttons | `Button` | default solid amber with dark text; `ghost` / `link` secondary |
| Progress | `Progress` | 6px rail, colour by progress, animate `transform` |
| Toasts + undo | `Sonner` | bottom-center, raised surface, offset above the mobile sticky button |
| Clear all / delete prep / discard session | `Dialog` | typed confirmation for clear all and delete prep |
| Mobile sidebar | `Sheet` | from the left |
| Storage explainer | `Popover` | ⓘ |
| Timer ring | custom SVG (`TimerRing`) | 2px track in `--border`, amber arc, `stroke-dashoffset`; time in JetBrains Mono |
| Alerts | custom rows | tone dot + `text-sm`, hairline dividers; not shadcn `Alert`, no side stripes |

Don't use shadcn `Card` for sections.

### 7.3 Motion

- New history row fades in from 8px below (200ms, ease-out-expo). Deleting: scale 0.97 + fade (150ms, ease-out-quart).
- Progress fill: `transform: scaleX()` 500ms ease-out-expo. Goal met: one gentle pulse (1 → 1.03 → 1, 300ms).
- Page changes: content fades in (150ms). Wizard steps slide 8px horizontally.
- Timer ring: the arc moves smoothly once per second (linear). Entering focus: everything except the ring fades in after a 120ms delay.
- Name transition properties (no `transition: all`). Respect reduced motion (`motion-safe:`).

### 7.4 Banned

Purple gradients · glassmorphism · gradient text · coloured side-stripe borders · the hero-metric template · grids of identical cards · bounce/elastic easing · Inter/Roboto/Arial · confetti.

### 7.5 Accessibility

Semantic landmarks (`header / nav / main / section / form / ul`), every input labelled, contrast ≥ 4.5:1, visible focus, `aria-live="polite"` on toasts, alerts and the wrap-up result, charts with text alternatives, the timer exposes its time as text (not only the ring), and everything works by keyboard alone (including the start dialog and wizard).

---

## 8. Build phases (one phase = one or more commits)

| Phase | When | What | Suggested commits |
|---|---|---|---|
| 1 ✅ | Wed | Scaffold, tokens, fonts, single-page skeleton | `chore: scaffold vite + react + tailwind + shadcn` · `style: design tokens and page layout` |
| 2 | Wed | SPEC v2. Router + `vercel.json`, landing page, app shell + sidebar, data layer (types, dates, ids, storage, validate, store, provider). A minimal "new prep" (name + target only) so the sidebar works. Date tests. | `docs: spec v2 multi-prep design` · `feat: local date helpers, storage and validation` · `feat: routing, landing page and sidebar` |
| 3 | Thu | F8 onboarding wizard (subjects, chapters, confidence) + Chapters page | `feat(F8): new prep onboarding` · `feat: chapters page` |
| 4 | Thu | F1 manual log, F2 history, F3 edit/delete/undo, F4 filters (on the prep dashboard) | `feat(F1)…` `feat(F2)…` `feat(F3)…` `feat(F4)…` |
| 5 | Fri AM | F5 prep dashboard + charts + goal, F6 alerts, sample data. **Deploy and test: F1–F6 complete.** | `feat(F5)…` `feat(F6)…` `feat: sample data` |
| 6 | Fri | F7 start dialog, focus timer, wrap-up, focus lock | `feat(F7): focus timer and session wrap-up` |
| 7 | Fri PM | Overview (overall dashboard, stacked chart, cross-prep alerts and history) | `feat: overall dashboard` |
| 8 | Sat | Motion, mobile polish, accessibility pass, test checklist, README, video. **Submit by Saturday evening.** | `style: motion and mobile polish` · `docs: README` |
| 9 | — | OPTIONAL extras (Part 12) | |

If time runs short, cut in this order: Phase 7's stacked chart → Overview history (keep per-prep) → wizard presets → focus "Open" mode. **Never cut F1–F6.**

**Deploy:** push to a public GitHub repo and import on Vercel as soon as Phase 2 is committed; every push then redeploys.

---

## 9. Test checklist (before submitting)

- [ ] The live link opens in a **private window**, no login, no console errors; refreshing on `/app/p/<id>` works (no 404)
- [ ] Works on a real phone and a laptop; no horizontal scroll at 360px
- [ ] Every F1 invalid case is rejected (manual form and wrap-up)
- [ ] Refresh keeps everything, including a running timer; "Clear all" empties it (Dialog, not `confirm()`)
- [ ] `npm run build` passes with no TypeScript errors
- [ ] Vercel Deployment Protection is off for production
- [ ] An entry dated exactly 6 days ago counts in "Last 7 days"; one from 7 days ago doesn't
- [ ] Fake the clock (pass `now` / override `todayLocal`) to the next day and check that today's bar moves
- [ ] Alerts change when you: log the neglected subject · delete entries · raise the goal
- [ ] Two preps keep separate subjects, goals and dashboards; the Overview adds them up
- [ ] Keyboard only: create a prep, start/end a session, log, edit, delete, undo, filter
- [ ] Nothing personal anywhere: search the repo for your name, school and email
- [ ] The README names every AI tool and library

---

## 10. Deploy

Vercel (free Hobby plan): import the GitHub repo → preset **Vite** (build `npm run build`, output `dist`) → no environment variables → Deploy. Rename the project for a clean subdomain. **Project → Settings → Deployment Protection: Vercel Authentication off for production.** `vercel.json` (already in the repo) rewrites all routes to `/index.html`.

---

## 11. README template

```markdown
# Folio — a study journal that notices what you're avoiding

Ignite AI Buildathon 2026 · Education track · Educational demo, not advice.

**Live:** <link> · **Video:** <link>

## Problem
## Who it's for
## How it works
Preps (JEE, Boards, SAT…) → subjects → chapters. Focus timer or manual log. A dashboard per prep and one overall.
## Features
- F1 Log a session (timer wrap-up or manual form) with validation
- F2 History, newest first, saved in your browser
- F3 Edit and delete (with undo)
- F4 Search and filters
- F5 Weekly goal and dashboards: hours, progress, weakest subject, charts
- F6 Smart alerts: neglected subjects, pace, revision due, nothing logged today
- Focus timer, onboarding wizard, overall dashboard
## How "weakest subject" is calculated
## How "this week" works (last 7 days including today)
## Tech
React + TypeScript (Vite), React Router, Tailwind CSS, shadcn/ui, Recharts. Static files on Vercel. **All data is stored only in your browser (localStorage); there's no server or database.**
## Run locally
`npm install` then `npm run dev` (Node.js 20+).
## AI tools and libraries used
- Claude (Anthropic), via Claude Code: used to plan the spec and help write code, which I reviewed, tested and can explain.
- React, React Router, Vite, TypeScript, Tailwind CSS, shadcn/ui (Radix UI), Recharts, lucide-react, Sonner, clsx, tailwind-merge (MIT)
- Fonts via Fontsource: Cormorant Garamond, Sora, JetBrains Mono (SIL Open Font License)
## Data and privacy
All data is sample/fictional and stays in your browser. No login, no server, no tracking.
## What I'd add next
```

---

## 12. Video script (2:45)

| Time | Show | Say (roughly) |
|---|---|---|
| 0:00 | Title / landing | First name, class, "Education track". |
| 0:15 | Landing → new prep wizard | The problem; why one flat subject list doesn't fit JEE + boards. Create "JEE prep": subjects, chapters, where you stand. |
| 0:50 | Start session → focus → wrap-up | The picker, the timer (refresh: it survives), end → confidence → saved. |
| 1:15 | Prep dashboard | Invalid manual entry → errors. Edit, delete, undo. Filter by "Weak". Change the target → progress and alerts change. Load sample data → neglected-subject alert. |
| 1:50 | Overview | Hours split across preps. |
| 2:05 | Code, briefly | Data lives only in the browser; the local-date bug and fix; the weakest-subject formula; one challenge. |
| 2:35 | Closing | What you'd add next (syllabus upload is a good honest "next"). |

---

## 13. OPTIONAL enhancements (only after core is deployed)

1. **Exam countdown** per prep (`examDate`): "JEE · 37 days" in the prep header; `--warn` at ≤ 14 days; a date-based alert.
2. **Revision streak**: consecutive days with a session (any prep), shown in the sidebar.
3. **Study heatmap**: 12-week grid on the Overview, amber by minutes.
4. **Export/import JSON** of `FolioData`.
5. **Keyboard shortcuts**: `S` start session, `L` log past session, `/` search, `Esc` close.
6. **Subject colours**: muted OKLCH hues per subject in charts and pips.
7. **Light "paper" theme** toggle.
8. **Installable PWA** (`vite-plugin-pwa`).
9. **Syllabus upload** (personal idea; would need AI parsing; not for the buildathon).

---

## 14. Rules for Claude Code sessions

- Follow Part 7 exactly. If a design choice isn't covered, decide in the `daily` register and say why.
- Stack is fixed per Part 2. Don't add libraries without asking. Never add a backend, API route, database or AI SDK.
- Use shadcn components restyled to Part 7, not the default grey-card look.
- Don't commit or push. The author reviews, then commits from his own Git account.
- Never put personal details in any file.
- Keep functions small and commented so the author can explain them in the video.
