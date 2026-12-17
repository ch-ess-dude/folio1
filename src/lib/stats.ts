/**
 * Numbers derived from the entries (pure functions): weekly totals, chapter
 * summaries, the weakest subject and the chart data. Every function that
 * depends on "today" takes an optional `now`, so tests can fix the date.
 */
import type { Chapter, Confidence, Entry, FolioData } from '../types.ts'
import { isInThisWeek, lastNDays, weekdayLabel } from './dates.ts'
import { weeklyGoalHours as goalOf } from './goals.ts'

/** Total minutes in the last 7 days, for one prep, or all preps if prepId is omitted. */
export function minutesThisWeek(entries: Entry[], prepId?: string, now: Date = new Date()): number {
  return entries
    .filter((e) => (prepId === undefined || e.prepId === prepId) && isInThisWeek(e.date, now))
    .reduce((sum, e) => sum + e.minutes, 0)
}

/** 135 → "2.3" (hours, one decimal place). */
export function toHours(minutes: number): string {
  return (minutes / 60).toFixed(1)
}

/** 135 → "2 h 15 m", 45 → "45 m", 120 → "2 h". */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m} m`
  return m === 0 ? `${h} h` : `${h} h ${m} m`
}

/* ---------- chapters ---------- */

/**
 * How confident you are in a chapter RIGHT NOW: the rating from your most
 * recent session on it, or the rating you gave during onboarding if you
 * haven't studied it yet, or null ("not rated").
 */
export function currentConfidence(chapter: Chapter, entries: Entry[]): Confidence | null {
  const latest = latestEntry(entries.filter((e) => e.chapterId === chapter.id))
  return latest ? latest.confidence : chapter.startConfidence
}

/** The newest entry by date, then by creation time (or undefined if none). */
export function latestEntry(entries: Entry[]): Entry | undefined {
  let best: Entry | undefined
  for (const e of entries) {
    if (!best || e.date > best.date || (e.date === best.date && e.createdAt > best.createdAt)) best = e
  }
  return best // "YYYY-MM-DD" strings compare correctly as text
}

/** Everything the Chapters page shows for one chapter. */
export function chapterSummary(chapter: Chapter, entries: Entry[]) {
  const own = entries.filter((e) => e.chapterId === chapter.id)
  return {
    confidence: currentConfidence(chapter, entries),
    totalMinutes: own.reduce((sum, e) => sum + e.minutes, 0),
    lastDate: latestEntry(own)?.date ?? null,
    sessions: own.length,
  }
}

/* ---------- Phase 5: the prep dashboard (SPEC F5) ---------- */

/** Minute-weighted average confidence: a 90-minute session counts 3× a 30-minute one. */
export function weightedConfidence(entries: Entry[]): number | null {
  const minutes = entries.reduce((sum, e) => sum + e.minutes, 0)
  if (minutes === 0) return null
  return entries.reduce((sum, e) => sum + e.confidence * e.minutes, 0) / minutes
}

export interface WeekStats {
  minutes: number
  sessions: number
  avgConfidence: number | null
  activeDays: number // days out of 7 with at least one session
  weeklyGoalHours: number
  /** True progress, can go past 100 ("112%"). The bar caps it at 100. */
  percent: number
}

/** The numbers for one prep over the last 7 days, including today. */
export function weekStats(data: FolioData, prepId: string, now: Date = new Date()): WeekStats {
  const prep = data.preps.find((p) => p.id === prepId)
  const week = data.entries.filter((e) => e.prepId === prepId && isInThisWeek(e.date, now))
  const minutes = week.reduce((sum, e) => sum + e.minutes, 0)
  const weeklyGoalHours = prep ? goalOf(prep) : 0
  return {
    minutes,
    sessions: week.length,
    avgConfidence: weightedConfidence(week),
    activeDays: new Set(week.map((e) => e.date)).size,
    weeklyGoalHours,
    percent: weeklyGoalHours > 0 ? Math.round((minutes / 60 / weeklyGoalHours) * 100) : 0,
  }
}

export interface WeakestSubject {
  subjectId: string
  name: string
  confidence: number // the subject's average recorded confidence
  sessions: number
  minutes: number
  /** "Science: average confidence 1.5 across 2 sessions" */
  reason: string
}

/**
 * The weakest subject in a prep: the one with the LOWEST average confidence
 * recorded in its sessions (each session's 1–5 rating counts once).
 * A tie goes to the subject with fewer minutes studied (it has had less
 * attention). Subjects with no sessions aren't compared: there is no
 * recorded confidence yet. Returns null when the prep has no sessions.
 */
export function weakestSubject(data: FolioData, prepId: string): WeakestSubject | null {
  const rows = data.subjects
    .filter((s) => s.prepId === prepId)
    .map((s) => {
      const own = data.entries.filter((e) => e.subjectId === s.id)
      return {
        s,
        sessions: own.length,
        minutes: own.reduce((sum, e) => sum + e.minutes, 0),
        confidence: own.length ? own.reduce((sum, e) => sum + e.confidence, 0) / own.length : 0,
      }
    })
    .filter((r) => r.sessions > 0)
  if (rows.length === 0) return null

  rows.sort((a, b) => a.confidence - b.confidence || a.minutes - b.minutes || a.s.name.localeCompare(b.s.name))
  const w = rows[0]
  return {
    subjectId: w.s.id,
    name: w.s.name,
    confidence: w.confidence,
    sessions: w.sessions,
    minutes: w.minutes,
    reason: `${w.s.name}: average confidence ${w.confidence.toFixed(1)} across ${w.sessions} ${w.sessions === 1 ? 'session' : 'sessions'}`,
  }
}

export interface DayBar {
  date: string
  label: string // "Mon"
  minutes: number
  isToday: boolean
  /** minutes per prep, for the Overview's stacked bars */
  byPrep: Record<string, number>
}

/** Minutes for each of the last 7 days, oldest first (for the daily chart). */
export function dailyMinutes(entries: Entry[], prepId: string | null, now: Date = new Date()): DayBar[] {
  const days = lastNDays(7, now)
  const today = days[days.length - 1]
  return days.map((date) => {
    const own = entries.filter((e) => e.date === date && (prepId === null || e.prepId === prepId))
    const byPrep: Record<string, number> = {}
    for (const e of own) byPrep[e.prepId] = (byPrep[e.prepId] ?? 0) + e.minutes
    return {
      date,
      label: weekdayLabel(date),
      minutes: own.reduce((sum, e) => sum + e.minutes, 0),
      isToday: date === today,
      byPrep,
    }
  })
}

/**
 * Minutes per subject, most first (for the subject chart). Subjects with 0 are left out.
 * Covers this week, or only `onlyDate` when a day is selected on the daily chart.
 */
export function subjectMinutes(data: FolioData, prepId: string, now: Date = new Date(), onlyDate?: string) {
  const week = data.entries.filter(
    (e) => e.prepId === prepId && (onlyDate ? e.date === onlyDate : isInThisWeek(e.date, now)),
  )
  return data.subjects
    .filter((s) => s.prepId === prepId)
    .map((s) => ({
      id: s.id,
      name: s.name,
      minutes: week.filter((e) => e.subjectId === s.id).reduce((sum, e) => sum + e.minutes, 0),
    }))
    .filter((r) => r.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes)
}

/* ---------- Phase 7: the Overview, across every prep ---------- */

/** The colour for the nth prep in charts: --chart-1…5, repeating after 5. */
export function prepColour(index: number): string {
  return `var(--chart-${(index % 5) + 1})`
}

/** Totals for all preps over the last 7 days, plus one row per prep (in creation order). */
export function overallStats(data: FolioData, now: Date = new Date()) {
  const week = data.entries.filter((e) => isInThisWeek(e.date, now))
  const preps = [...data.preps]
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((prep, i) => {
      const s = weekStats(data, prep.id, now)
      return { prep, colour: prepColour(i), minutes: s.minutes, weeklyGoalHours: s.weeklyGoalHours, percent: s.percent }
    })
  return {
    minutes: week.reduce((sum, e) => sum + e.minutes, 0),
    sessions: week.length,
    activeDays: new Set(week.map((e) => e.date)).size, // a day counts once, whichever prep
    avgConfidence: weightedConfidence(week),
    preps,
  }
}
