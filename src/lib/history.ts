/**
 * History logic (SPEC F2 + F4), as pure functions:
 * sort newest first → filter → group under day headers.
 */
import type { Confidence, Entry, FolioData } from '../types.ts'
import { isInLastNDays } from './dates.ts'

export type RangeFilter = '7' | '30' | 'all'
export type ConfidenceFilter = 'all' | 'weak' | 'okay' | 'strong'

export interface HistoryFilters {
  search: string
  prepId: string // 'all' or a prep id (only used on the Overview)
  subjectId: string // 'all' or a subject id
  range: RangeFilter
  confidence: ConfidenceFilter
}

export const NO_FILTERS: HistoryFilters = {
  search: '',
  prepId: 'all',
  subjectId: 'all',
  range: 'all',
  confidence: 'all',
}

/** True if any filter differs from "show everything". */
export function hasActiveFilters(f: HistoryFilters): boolean {
  return (
    f.search.trim() !== '' ||
    f.prepId !== 'all' ||
    f.subjectId !== 'all' ||
    f.range !== 'all' ||
    f.confidence !== 'all'
  )
}

/** Newest first: by date, then by when it was logged (createdAt) as a tie-breaker. */
export function sortNewestFirst(entries: Entry[]): Entry[] {
  return [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
}

function matchesConfidence(c: Confidence, f: ConfidenceFilter): boolean {
  if (f === 'weak') return c <= 2
  if (f === 'okay') return c === 3
  if (f === 'strong') return c >= 4
  return true
}

/**
 * Apply every filter (they combine with AND). The search box matches the
 * chapter ("topic"), subject, prep name and note, ignoring case.
 */
export function filterEntries(
  entries: Entry[],
  f: HistoryFilters,
  data: FolioData,
  now: Date = new Date(),
): Entry[] {
  const q = f.search.trim().toLowerCase()
  const nameOf = (list: { id: string; name: string }[], id: string) =>
    list.find((x) => x.id === id)?.name.toLowerCase() ?? ''

  return entries.filter((e) => {
    if (f.prepId !== 'all' && e.prepId !== f.prepId) return false
    if (f.subjectId !== 'all' && e.subjectId !== f.subjectId) return false
    if (f.range !== 'all' && !isInLastNDays(e.date, Number(f.range), now)) return false
    if (!matchesConfidence(e.confidence, f.confidence)) return false
    if (q) {
      const haystack = [
        nameOf(data.chapters, e.chapterId),
        nameOf(data.subjects, e.subjectId),
        nameOf(data.preps, e.prepId),
        e.note.toLowerCase(),
      ].join(' ')
      if (!haystack.includes(q)) return false
    }
    return true
  })
}

export interface DayGroup {
  date: string
  totalMinutes: number
  entries: Entry[]
}

/** Group already-sorted entries under their day, keeping the order. */
export function groupByDay(sorted: Entry[]): DayGroup[] {
  const groups: DayGroup[] = []
  for (const e of sorted) {
    const last = groups[groups.length - 1]
    if (last && last.date === e.date) {
      last.entries.push(e)
      last.totalMinutes += e.minutes
    } else {
      groups.push({ date: e.date, totalMinutes: e.minutes, entries: [e] })
    }
  }
  return groups
}
