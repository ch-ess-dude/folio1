/**
 * Numbers derived from the entries (pure functions): weekly totals, chapter
 * summaries, the weakest subject and the chart data. Every function that
 * depends on "today" takes an optional `now`, so tests can fix the date.
 */
import type { Chapter, Confidence, Entry, FolioData } from '../types.ts'
import { isInLastNDays, isInThisWeek, lastNDays, weekdayLabel } from './dates.ts'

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
  const weeklyGoalHours = (prep?.dailyGoalHours ?? 0) * 7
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
  score: number
  confidence: number
  minutes14: number
  /** "Chemistry: low confidence (2.1) and only 1.5 h in 2 weeks" */
  reason: string
}

/**
 * The weakest subject in a prep (SPEC F5), over the last 14 days:
 *   conf      = minute-weighted confidence of the subject's entries,
 *               else the average current confidence of its rated chapters, else 3
 *   hoursNorm = subject's minutes ÷ the top subject's minutes (0 if nobody studied)
 *   score     = conf × 0.6 + hoursNorm × 5 × 0.4      → lowest score is weakest
 * A subject with NO minutes in 14 days (that has past entries, or is older than
 * 3 days) wins automatically: "not touched in 14 days".
 * Returns null when the prep has no subjects or no entries at all.
 */
export function weakestSubject(data: FolioData, prepId: string, now: Date = new Date()): WeakestSubject | null {
  const subjects = data.subjects.filter((s) => s.prepId === prepId)
  const prepEntries = data.entries.filter((e) => e.prepId === prepId)
  if (subjects.length === 0 || prepEntries.length === 0) return null

  const recent = prepEntries.filter((e) => isInLastNDays(e.date, 14, now))
  const rows = subjects.map((s) => {
    const own = recent.filter((e) => e.subjectId === s.id)
    const minutes14 = own.reduce((sum, e) => sum + e.minutes, 0)
    let conf = weightedConfidence(own)
    if (conf === null) {
      const rated = data.chapters
        .filter((c) => c.subjectId === s.id)
        .map((c) => currentConfidence(c, data.entries))
        .filter((c): c is Confidence => c !== null)
      conf = rated.length ? rated.reduce((a, b) => a + b, 0) / rated.length : 3
    }
    const everStudied = prepEntries.some((e) => e.subjectId === s.id)
    const olderThan3Days = now.getTime() - s.createdAt > 3 * 24 * 60 * 60 * 1000
    return { s, conf, minutes14, untouched: minutes14 === 0 && (everStudied || olderThan3Days) }
  })

  const top = Math.max(...rows.map((r) => r.minutes14))
  const scored = rows.map((r) => {
    const hoursNorm = top > 0 ? r.minutes14 / top : 0
    return { ...r, hoursNorm, score: r.conf * 0.6 + hoursNorm * 5 * 0.4 }
  })

  // untouched subjects come first, then the lowest score
  scored.sort((a, b) => Number(b.untouched) - Number(a.untouched) || a.score - b.score)
  const w = scored[0]

  let why: string
  if (w.untouched) why = 'not touched in 14 days'
  else if (w.minutes14 === 0) why = 'no sessions yet' // a new subject, never studied
  else {
    const parts: string[] = []
    if (w.conf < 3) parts.push(`low confidence (${w.conf.toFixed(1)})`)
    if (w.hoursNorm < 0.5) parts.push(`only ${toHours(w.minutes14)} h in 2 weeks`)
    why = parts.length ? parts.join(' and ') : `lowest mix of confidence (${w.conf.toFixed(1)}) and hours`
  }

  return {
    subjectId: w.s.id,
    name: w.s.name,
    score: w.score,
    confidence: w.conf,
    minutes14: w.minutes14,
    reason: `${w.s.name}: ${why}`,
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

/** Minutes per subject this week, most first (for the subject chart). Subjects with 0 are left out. */
export function subjectMinutes(data: FolioData, prepId: string, now: Date = new Date()) {
  const week = data.entries.filter((e) => e.prepId === prepId && isInThisWeek(e.date, now))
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
