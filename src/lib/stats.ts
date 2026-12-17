/**
 * Numbers derived from the entries (pure functions). Phase 5 adds weekly
 * stats, the weakest subject and chart data here.
 */
import type { Chapter, Confidence, Entry } from '../types.ts'
import { isInThisWeek } from './dates.ts'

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
