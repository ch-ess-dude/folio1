# Folio — a study journal that notices what you're avoiding

**Folio** is my solution to the **StudySprint — Smart Study Planner** problem statement
(Ignite AI Buildathon 2026, Education track). It's a browser-based study tracker: you log study
sessions, and it turns them into clear feedback, a weekly target and reminders about the subjects
you've been neglecting.

- **Live app:** (https://folio1-gamma.vercel.app)(no login, opens straight away)
- **Video (2–3 min):** _add your YouTube Unlisted / Google Drive link here_

> Educational demo. Everything you enter stays in your own browser. All data shown in screenshots
> and the video is fictional sample data.

---

## The problem

Students often don't know where their study time goes. The subjects they find hard quietly get the
least attention, revision slips, and by the time they notice, the exam is close. A to-do list doesn't
help: it doesn't know what you actually studied or how confident you felt.

## Who it's for

School students preparing for one or more exams at once (boards, JEE, NEET, SAT…), who want an honest
picture of their week without signing up for anything.

## How it works

1. **Create a prep** (for example "JEE prep"): add its subjects and chapters, and rate how confident you
   feel about each chapter. Presets fill in common subjects for you. Each prep has its own target and dashboard.
2. **Log sessions**, either with the **focus timer** or by hand afterwards: date, subject, chapter (topic),
   minutes and confidence 1–5.
3. **Read the dashboard**: hours this week against your target, a chart per day and per subject, your
   weakest subject, and smart alerts that change as soon as your data changes.

**Fastest way to try it:** open the live link and press **Try with sample data**. It loads two fictional
preps covering the last 14 days, so every chart and alert has something to show.

## Screenshots

| Prep dashboard | Tap a day on the chart | Focus timer | Phone |
|---|---|---|---|
| ![Prep dashboard](docs/screenshots/dashboard.png) | ![Day details](docs/screenshots/day-detail.png) | ![Focus timer](docs/screenshots/focus.png) | ![Phone view](docs/screenshots/mobile.png) |

---

## Features

### The six required features

| # | Feature | In Folio |
|---|---|---|
| F1 | **Add an entry** | "Log past session" form: prep, subject, chapter, date, minutes, confidence 1–5, optional note. Invalid input is rejected with a clear message next to the field, and focus jumps to the first problem. |
| F2 | **Saved history** | Every session, newest first, grouped by day with a daily total. Saved in the browser, so it survives refresh and reopening. |
| F3 | **Edit and delete** | Edit any session in the same form; delete with a 6-second **Undo**. Totals, charts, progress and alerts update immediately. |
| F4 | **Filter and search** | Search box (chapter, subject, prep or note), plus filters for prep, subject, date range (last 7 days / 30 days / all time) and confidence (weak / okay / strong). |
| F5 | **Goal and dashboard** | A study target per prep: the same every day, or **different by weekday** (lighter on school or practice days, 0 for a rest day). The dashboard shows hours this week vs the weekly target, a progress bar, sessions, average confidence, active days, the weakest subject, a minutes-per-day chart and an hours-by-subject chart. |
| F6 | **Smart alerts** | Up to 3 alerts, most important first, recalculated on every change. Several are date-based (see below). |

### Validation (F1)

| Field | Rule |
|---|---|
| Prep, subject, chapter | Required. New subjects and chapters can be added from the form. |
| Date | Required, a real date, not in the future, not more than a year ago. |
| Minutes | Required, a whole number from 1 to 600. Blank, 0, negative, decimal and text values are rejected. |
| Confidence | Required, 1–5 (1 Lost · 2 Shaky · 3 Okay · 4 Solid · 5 Could teach it). |
| Note | Optional, up to 140 characters. |
| Per day | At most 16 hours logged on one date, across all preps. |

### Optional extras

- **Focus timer**: pick prep → subject → chapter → target length (25 / 45 / 60 / 90 min or open). A
  full-screen ring timer with pause and resume. It keeps correct time through refreshes, closed tabs and
  a sleeping laptop, because it stores *when* it started instead of counting seconds. While a session
  runs, the rest of the app is locked so you stay focused. Ending it asks how it went and saves the session.
- **Exam countdown**: set an exam date per prep and see "37 days to the exam" (turns red at 14 days or
  fewer). Within 30 days, an alert names your weakest chapters.
- **Revision streak**: days in a row with at least one session, plus your best streak.
- **Tap a day on the chart**: see that day's total against its target, its subjects and its sessions.
- **Overview**: every prep together, with minutes per day stacked by prep, alerts from all preps and the
  full history.
- **To-do list**: write down what needs doing and file it under a prep, a subject and (optionally) a
  chapter. Tasks show up in three places:
  - on the **To-do** page, all together under prep → subject → chapter headings, with a prep filter and
    "Hide done";
  - under their chapter on the prep's **Chapters** page;
  - next to the **focus timer** when you start a session on that chapter (plus the tasks for the whole
    subject). Tick them off as you go and they're crossed out. Anything else you write in "What did you
    get done?" at the end of the session is added to the list as done.
  When you pick a chapter to study, it shows how many tasks are still open on it.

---

## How the numbers are worked out

### "This week"
**The last 7 days, including today** (today and the 6 days before it), as the brief defines it. Dates
are handled in the device's local time, never UTC, so a session logged at 1 AM in India lands on the
right day.

### Weekly target
Each prep has a target for each day of the week. **Weekly target = the 7 daily targets added up.**
Any 7 days in a row contain each weekday exactly once, so this always matches "this week".
Progress = hours this week ÷ weekly target. The text shows the true percentage (for example 112%),
and the bar stops at full. The bar is red under 50%, amber from 50% and green once the target is met.

### Weakest subject
**The subject with the lowest average recorded confidence**: the average of the 1–5 ratings from
its sessions. A tie goes to the subject with fewer minutes studied (it has had less attention).
Subjects with no sessions yet aren't compared, because nothing has been recorded for them.
The dashboard shows the reason, for example "Average confidence 3.0 across 5 sessions", and a button
to start revising it.

### Smart alerts
At most 3 are shown, in this order of importance:

| Rule | When it shows | Example | Uses dates? |
|---|---|---|---|
| No data | the prep has no sessions yet | "Start your first session to get insights." | |
| Neglected subject | a subject studied before, but not for 3 days or more | "You haven't studied Science for 3 days. Time to revise it!" | ✅ |
| Exam soon | the exam is 30 days away or less | "12 days to the exam. 2 chapters are still rated 1–2; start with Poetry." | ✅ |
| Short of target | hours this week are below the weekly target | "You're 7 hours short of this week's target (10 h)." | |
| Revision due | a chapter rated 1–2 three to ten days ago, with no session on it since | "Revisit Electrochemistry (rated 2, 8 days ago)." | ✅ |
| Never started | a chapter rated 1–2 at setup that hasn't had a session yet | "Thermodynamics is rated Shaky and hasn't had a session yet." | ✅ |
| Nothing today | after 6 PM with nothing logged today | "Nothing logged today yet. Even one session keeps the week honest." | ✅ |
| Lopsided week | one subject took more than 60% of the week (3+ hours logged) | "Mathematics took 68% of this week. Balance it out?" | |
| Target met | hours this week reach the weekly target | "Weekly goal met. Spend extra time on your weakest subject: Chemistry." | |

Add a recent Science session and the Science alert disappears. Delete it and the alert comes back.
Change the target and the "short of target" alert updates straight away.

---

## Data and privacy

- **Everything is stored only in your browser** (`localStorage`). There is no server, no database, no
  account and no tracking. Nothing you type leaves your device.
- The host (Vercel) only serves the app's files. It never sees your entries.
- Data is per browser: your phone and your laptop keep separate data, and a private window starts empty.
- **Clear all data** (in the sidebar) removes everything after you type "clear" to confirm.
- No passwords, API keys or other secrets exist in this project.

## Accessibility and mobile

- Works from a 360px-wide phone screen up to a desktop. On phones, the sidebar becomes a menu and
  **Start session** is a sticky button at the bottom.
- Touch targets are at least 44px. Every control works with the keyboard and has a visible focus ring.
- Text and chart colours meet WCAG contrast (chart bars at least 3:1). Alerts use an icon shape as
  well as a colour, and charts have text descriptions for screen readers.
- Animations are switched off for people who set "reduce motion" on their device.

---

## How I built it

- **Stack:** React + TypeScript, built with Vite. Styling with Tailwind CSS and components from
  shadcn/ui (built on Radix UI). Charts with Recharts.
- **Structure:** all the logic (dates, validation, stats, alerts, timer, streak, countdown, to-do list) lives in
  plain functions in `src/lib/` that take data in and give an answer back, with no screen code. That
  makes them easy to test and to explain. The screens in `src/pages/` and `src/components/` only display
  those answers.
- **Tests:** 55 automated tests (Node's built-in test runner) check the dates, validation, history
  filters, dashboard numbers, every alert rule, the timer, the streak, the countdown and the to-do list.

### A problem I solved: dates that were a day off
JavaScript's usual way of turning a date into text (`toISOString`) uses UTC time. India is 5 hours
30 minutes ahead of UTC, so a session logged before 5:30 AM was saved under *yesterday's* date. That
quietly broke "this week" and the daily chart. I replaced it with helpers that always use the device's
local date (`src/lib/dates.ts`), and wrote tests that run at 1:30 AM India time to prove it.

## Run it locally

You need Node.js 22.18 or newer (the tests run TypeScript files directly, which older versions can't).

```bash
npm install
npm run dev      # start the app at http://localhost:5173
npm test         # run the 55 tests
npm run build    # type-check and build for production
```

## AI tools, libraries and other tools used

**AI tools**
- **Claude Code** (by Anthropic, using the Claude Opus model): I used it to plan the build, write and
  refactor code, write tests, check the app in a browser and draft this README. I designed the app's
  flow, made the product decisions, tested it on my phone and reviewed every change.

**Libraries**
- React and React DOM (user interface)
- React Router (pages and navigation)
- TypeScript (type checking)
- Tailwind CSS, with `@tailwindcss/vite` and `tw-animate-css` (styling and animations)
- shadcn/ui component code, built on Radix UI (`radix-ui`) (dialogs, menus, popovers, select boxes)
- Recharts (charts)
- Sonner (pop-up messages with Undo)
- Lucide React (icons)
- `class-variance-authority`, `clsx`, `tailwind-merge` (combining style classes)
- Fontsource fonts: Cormorant Garamond, Sora and JetBrains Mono (open-source fonts, SIL Open Font License)

**Other tools**
- Vite (development server and build), Oxlint (code checks), Node.js test runner
- Vercel (hosting), Git and GitHub, Visual Studio Code

## What I'd add next

- **A revision coach based on spaced repetition** (the method behind apps like Anki): give every chapter
  a "next review" date that comes sooner when your confidence is low, and answer questions like "What
  should I study now?" from your own data.
- **Export and import** your data as a file, so you can move it between devices.
- **A light "paper" theme** for studying in daylight.
- **Syllabus upload**: turn a syllabus PDF into subjects and chapters automatically.
