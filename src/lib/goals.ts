/**
 * Study targets. Each prep has a daily target (e.g. 3 h/day). Optionally it
 * can have a different target for each day of the week: lighter on days
 * with school, classes or practice, heavier at the weekend, 0 for a rest day.
 *
 * The weekly target is the 7 daily targets added up. "This week" is the last
 * 7 days, and any 7 days in a row contain each weekday exactly once, so the
 * weekly target is simply the sum.
 */
import type { Prep } from '../types.ts'
import { parseLocal } from './dates.ts'

/** Weekday order for the UI, Monday first. Values are Date.getDay() numbers (0 = Sunday). */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const
export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** The 7 daily targets, indexed by Date.getDay() (0 = Sunday). */
export function dayGoals(prep: Prep): number[] {
  return prep.dayGoals && prep.dayGoals.length === 7 ? prep.dayGoals : Array(7).fill(prep.dailyGoalHours)
}

/** Does this prep use different targets on different days? */
export function hasCustomDays(prep: Prep): boolean {
  return !!prep.dayGoals && new Set(prep.dayGoals).size > 1
}

/** Target hours for one date ("2026-12-17" is a Thursday → Thursday's target). */
export function goalForDate(prep: Prep, dateStr: string): number {
  return dayGoals(prep)[parseLocal(dateStr).getDay()]
}

/** The weekly target in hours: the 7 daily targets added up. */
export function weeklyGoalHours(prep: Prep): number {
  return dayGoals(prep).reduce((a, b) => a + b, 0)
}

/** 3 → "3", 2.5 → "2.5", 22.5 → "22.5" (no trailing ".0"). */
export function fmtHours(h: number): string {
  return String(Math.round(h * 10) / 10)
}

/**
 * A short description of the targets:
 * "3 h/day", "2 h on weekdays · 5 h at weekends", or "varies by day".
 */
export function describeGoals(prep: Prep): string {
  const g = dayGoals(prep)
  if (new Set(g).size === 1) return `${fmtHours(g[0])} h/day`
  const weekdays = g.slice(1, 6)
  const weekend = [g[6], g[0]]
  if (new Set(weekdays).size === 1 && new Set(weekend).size === 1) {
    return `${fmtHours(weekdays[0])} h on weekdays · ${fmtHours(weekend[0])} h at weekends`
  }
  return 'varies by day'
}

/**
 * Check the per-day targets typed in the form (indexed by getDay()).
 * Each must be 0–12 in steps of 0.5 (0 = a rest day), and at least one day must be above 0.
 * Returns an error per day, plus `all` for the "at least one day" rule.
 */
export function validateDayGoals(values: (string | number)[]): Record<string, string> {
  const errors: Record<string, string> = {}
  const nums = values.map((v) => Number(String(v).trim() === '' ? NaN : v))
  nums.forEach((n, day) => {
    if (!(n >= 0 && n <= 12 && Number.isInteger(n * 2))) errors[day] = '0–12 hours, in half hours.'
  })
  if (Object.keys(errors).length === 0 && nums.every((n) => n === 0)) {
    errors.all = 'Set a target above 0 for at least one day.'
  }
  return errors
}
