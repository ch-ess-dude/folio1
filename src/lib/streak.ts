/**
 * Revision streak (optional feature, SPEC Part 13 #2): how many days in a
 * row you've studied, in any prep.
 *
 * A streak isn't broken until a whole day passes with nothing logged: if you
 * studied yesterday but not yet today, the streak still counts (and the
 * sidebar nudges you to keep it going).
 */
import type { Entry } from '../types.ts'
import { addDays, todayLocal } from './dates.ts'

export interface Streak {
  current: number
  longest: number
  studiedToday: boolean
}

export function getStreak(entries: Entry[], now: Date = new Date()): Streak {
  const days = new Set(entries.map((e) => e.date))
  const today = todayLocal(now)
  const studiedToday = days.has(today)

  // count back from today (or from yesterday, if today has nothing yet)
  let current = 0
  let day = studiedToday ? today : addDays(today, -1)
  while (days.has(day)) {
    current++
    day = addDays(day, -1)
  }

  // the longest run anywhere: walk the dates in order and count consecutive ones
  let longest = 0
  let run = 0
  let prev = ''
  for (const d of [...days].sort()) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1
    longest = Math.max(longest, run)
    prev = d
  }

  return { current, longest, studiedToday }
}
