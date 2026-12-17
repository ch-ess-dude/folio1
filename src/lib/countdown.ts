/**
 * Exam countdown (optional feature, SPEC Part 13 #1). Each prep can have an
 * exam date; the dashboard shows "37 days to the exam" and turns warm-red
 * at 14 days or fewer.
 */
import { addDays, daysBetween, isValidDateStr, todayLocal } from './dates.ts'

export const COUNTDOWN_WARN_DAYS = 14

/** Days from today to the exam: 0 = today, negative = already happened. */
export function daysUntil(examDate: string, now: Date = new Date()): number {
  return daysBetween(todayLocal(now), examDate)
}

/** "Exam today", "Exam tomorrow", "37 days to the exam", "Exam was 3 days ago". */
export function countdownLabel(examDate: string, now: Date = new Date()): string {
  const d = daysUntil(examDate, now)
  if (d === 0) return 'Exam today'
  if (d === 1) return 'Exam tomorrow'
  if (d > 1) return `${d} days to the exam`
  return d === -1 ? 'Exam was yesterday' : `Exam was ${-d} days ago`
}

/**
 * An exam date must be a real date, today or later, and at most 3 years away.
 * An empty value is allowed: it means "no exam date".
 */
export function validateExamDate(value: string, now: Date = new Date()): string | undefined {
  if (value.trim() === '') return undefined
  if (!isValidDateStr(value)) return 'Enter a real date.'
  const today = todayLocal(now)
  if (value < today) return 'The exam date can’t be in the past.'
  if (value > addDays(today, 3 * 365)) return 'Pick a date within the next 3 years.'
  return undefined
}
