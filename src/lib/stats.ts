/**
 * Numbers derived from the entries (pure functions). Phase 5 adds weekly
 * stats, the weakest subject and chart data here.
 */
import type { Entry } from '../types.ts'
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
