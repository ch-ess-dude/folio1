/** Tests for the optional extras: exam countdown and revision streak. Run with: npm test */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { countdownLabel, daysUntil, validateExamDate } from './countdown.ts'
import { getStreak } from './streak.ts'
import type { Entry } from '../types.ts'

// Thursday 17 Dec 2026, 1:30 AM in India: early-morning dates are where UTC bugs show up
const NOW = new Date(2026, 11, 17, 1, 30)

test('countdown: days until the exam, in local dates', () => {
  assert.equal(daysUntil('2026-12-17', NOW), 0)
  assert.equal(daysUntil('2027-01-23', NOW), 37)
  assert.equal(countdownLabel('2026-12-17', NOW), 'Exam today')
  assert.equal(countdownLabel('2026-12-18', NOW), 'Exam tomorrow')
  assert.equal(countdownLabel('2027-01-23', NOW), '37 days to the exam')
  assert.equal(countdownLabel('2026-12-14', NOW), 'Exam was 3 days ago')
})

test('countdown: exam date validation', () => {
  assert.equal(validateExamDate('', NOW), undefined) // clearing is allowed
  assert.equal(validateExamDate('2026-12-17', NOW), undefined) // today is fine
  assert.equal(validateExamDate('2026-12-16', NOW), 'The exam date can’t be in the past.')
  assert.equal(validateExamDate('2026-02-30', NOW), 'Enter a real date.')
  assert.equal(validateExamDate('2031-01-01', NOW), 'Pick a date within the next 3 years.')
})

const on = (...dates: string[]) => dates.map((date) => ({ date }) as Entry)

test('streak: consecutive days ending today', () => {
  const s = getStreak(on('2026-12-17', '2026-12-16', '2026-12-16', '2026-12-15', '2026-12-13'), NOW)
  assert.deepEqual(s, { current: 3, longest: 3, studiedToday: true })
})

test('streak: still alive if you studied yesterday but not yet today', () => {
  assert.deepEqual(getStreak(on('2026-12-16', '2026-12-15'), NOW), { current: 2, longest: 2, studiedToday: false })
})

test('streak: broken after a full day off; longest remembers the best run', () => {
  const s = getStreak(on('2026-12-15', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'), NOW)
  assert.deepEqual(s, { current: 0, longest: 4, studiedToday: false })
  assert.deepEqual(getStreak([], NOW), { current: 0, longest: 0, studiedToday: false })
})

test('streak: runs across a month boundary', () => {
  const later = new Date(2027, 0, 2, 9, 0)
  assert.equal(getStreak(on('2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'), later).current, 4)
})
