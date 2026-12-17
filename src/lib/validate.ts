/**
 * Validation rules (SPEC 3.5). Pure functions: they only look at their inputs
 * and return { ok, errors }. They never touch the screen or storage, so they
 * are easy to test and to explain.
 */
import type { FolioData, ValidationResult } from '../types.ts'
import { daysBetween, isValidDateStr, todayLocal } from './dates.ts'

/** Trim and collapse inner spaces: "  Rotational   motion " → "Rotational motion". */
export function cleanName(name: string): string {
  return name.trim().replace(/\s+/g, ' ')
}

/** A name needs at least one letter (in any script), so "123" or "!!" is rejected. */
function hasLetter(text: string): boolean {
  return /\p{L}/u.test(text)
}

function isValidName(name: string, min: number, max: number): boolean {
  const clean = cleanName(name)
  return clean.length >= min && clean.length <= max && hasLetter(clean)
}

const same = (a: string, b: string) => cleanName(a).toLowerCase() === cleanName(b).toLowerCase()

function result(errors: Record<string, string>): ValidationResult {
  return { ok: Object.keys(errors).length === 0, errors }
}

/* ---------- Study session (F1) ---------- */

export interface EntryInput {
  prepId: string
  subjectId: string
  chapterId: string
  date: string
  minutes: string | number // the raw form value, so "abc" and "45.5" can be rejected
  confidence: number | null
  note: string
}

export const MAX_MINUTES_PER_DAY = 960 // 16 hours

export function validateEntry(
  input: EntryInput,
  data: FolioData,
  editingId?: string,
  now: Date = new Date(),
): ValidationResult {
  const errors: Record<string, string> = {}

  // prep → subject → chapter must exist and belong together
  const prep = data.preps.find((p) => p.id === input.prepId)
  const subject = data.subjects.find((s) => s.id === input.subjectId && s.prepId === input.prepId)
  const chapter = data.chapters.find(
    (c) => c.id === input.chapterId && c.subjectId === input.subjectId,
  )
  // each is checked on its own, so an empty form shows every missing field
  if (!prep) errors.prepId = "Choose what you're studying for."
  if (!subject) errors.subjectId = 'Choose a subject.'
  if (!chapter) errors.chapterId = 'Choose a chapter.'

  // date: real, not in the future, within the last year
  if (!input.date || !isValidDateStr(input.date)) {
    errors.date = 'Pick the day you studied.'
  } else {
    const ago = daysBetween(input.date, todayLocal(now)) // negative = future
    if (ago < 0) errors.date = 'That date is in the future.'
    else if (ago > 365) errors.date = 'Keep it within the last year.'
  }

  // minutes: a whole number 1–600 (any positive amount, up to 10 hours in one session). Number("") is 0 and Number("abc") is NaN; both fail.
  const minutesText = String(input.minutes).trim()
  const minutes = Number(minutesText)
  const minutesOk =
    minutesText !== '' && Number.isInteger(minutes) && minutes >= 1 && minutes <= 600
  if (!minutesOk) errors.minutes = 'Minutes must be a whole number between 1 and 600.'

  // confidence: 1–5
  const c = input.confidence
  if (c === null || !Number.isInteger(c) || c < 1 || c > 5) {
    errors.confidence = 'Rate how confident you feel (1–5).'
  }

  if (input.note.trim().length > 140) errors.note = 'Keep the note under 140 characters.'

  // extra guard: no more than 16 hours on one day, across ALL preps
  if (minutesOk && !errors.date) {
    const sameDayTotal = data.entries
      .filter((e) => e.date === input.date && e.id !== editingId)
      .reduce((sum, e) => sum + e.minutes, 0)
    if (sameDayTotal + minutes > MAX_MINUTES_PER_DAY) {
      errors.minutes = 'That would make over 16 hours on one day. Check the minutes.'
    }
  }

  return result(errors)
}

/* ---------- Prep, subject, chapter ---------- */

export function validatePrep(
  name: string,
  dailyGoalHours: string | number,
  data: FolioData,
  editingId?: string,
): ValidationResult {
  const errors: Record<string, string> = {}

  if (!isValidName(name, 2, 40)) errors.name = 'Give it a name (2–40 characters).'
  else if (data.preps.some((p) => p.id !== editingId && same(p.name, name))) {
    errors.name = 'You already have a prep called that.'
  }

  const goal = Number(String(dailyGoalHours).trim() || NaN)
  // multiples of 0.5 only: goal × 2 must be a whole number
  if (!(goal >= 0.5 && goal <= 12 && Number.isInteger(goal * 2))) {
    errors.dailyGoalHours = 'Daily target must be between 0.5 and 12 hours.'
  }

  return result(errors)
}

/**
 * The shared rule for subject and chapter names: length, at least one letter,
 * and not a duplicate of a sibling (ignoring case and extra spaces).
 * Takes plain strings, so the onboarding wizard can check its draft lists too.
 */
export function validateName(
  name: string,
  siblings: string[],
  kind: 'subject' | 'chapter',
): ValidationResult {
  const max = kind === 'subject' ? 40 : 80
  const errors: Record<string, string> = {}
  if (!isValidName(name, 2, max)) errors.name = `Name the ${kind} (2–${max} characters).`
  else if (siblings.some((s) => same(s, name))) errors.name = "That's already on the list."
  return result(errors)
}

export function validateSubject(
  name: string,
  prepId: string,
  data: FolioData,
  editingId?: string,
): ValidationResult {
  const siblings = data.subjects.filter((s) => s.prepId === prepId && s.id !== editingId)
  return validateName(name, siblings.map((s) => s.name), 'subject')
}

export function validateChapter(
  name: string,
  subjectId: string,
  data: FolioData,
  editingId?: string,
): ValidationResult {
  const siblings = data.chapters.filter((c) => c.subjectId === subjectId && c.id !== editingId)
  return validateName(name, siblings.map((c) => c.name), 'chapter')
}
