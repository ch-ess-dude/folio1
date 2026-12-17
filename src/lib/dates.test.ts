/**
 * Tests for the date helpers and the entry rules. Run with: npm test
 * Uses Node's built-in test runner (no extra library). The npm script sets
 * TZ=Asia/Kolkata so the tests run in IST, where the UTC bug shows up.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  addDays, daysBetween, formatDay, isInThisWeek, isValidDateStr, lastNDays, parseLocal, todayLocal,
} from './dates.ts'
import { validateEntry, validatePrep } from './validate.ts'
import type { FolioData } from '../types.ts'

// 16 Dec 2026, 1:30 AM in India. At this moment it's still 15 Dec in UTC.
const earlyMorningIST = new Date(2026, 11, 16, 1, 30)

test('today is the LOCAL date, even just after midnight', () => {
  assert.equal(todayLocal(earlyMorningIST), '2026-12-16')
  // the classic bug, for comparison: UTC says it's still yesterday
  assert.equal(earlyMorningIST.toISOString().slice(0, 10), '2026-12-15')
})

test('parseLocal gives local midnight and rejects fake dates', () => {
  const d = parseLocal('2026-12-16')
  assert.equal(d.getHours(), 0)
  assert.equal(d.getDate(), 16)
  assert.equal(isValidDateStr('2026-02-31'), false)
  assert.equal(isValidDateStr('16/12/2026'), false)
  assert.equal(isValidDateStr('2028-02-29'), true) // leap year
})

test('addDays and daysBetween cross month and year boundaries', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02')
  assert.equal(addDays('2026-03-01', -1), '2026-02-28')
  assert.equal(daysBetween('2026-12-10', '2026-12-16'), 6)
  assert.equal(daysBetween('2026-12-16', '2026-12-10'), -6)
})

test('"this week" is the last 7 days including today', () => {
  const week = lastNDays(7, earlyMorningIST)
  assert.deepEqual(week, [
    '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16',
  ])
  assert.equal(isInThisWeek('2026-12-16', earlyMorningIST), true) // today
  assert.equal(isInThisWeek('2026-12-10', earlyMorningIST), true) // exactly 6 days ago: in
  assert.equal(isInThisWeek('2026-12-09', earlyMorningIST), false) // 7 days ago: out
  assert.equal(isInThisWeek('2026-12-17', earlyMorningIST), false) // future: out
})

test('the week moves when the clock moves to the next day', () => {
  const nextDay = new Date(2026, 11, 17, 0, 5) // 12:05 AM on 17 Dec
  assert.equal(lastNDays(7, nextDay).at(-1), '2026-12-17')
  assert.equal(isInThisWeek('2026-12-10', nextDay), false)
})

test('day labels for history headers', () => {
  assert.equal(formatDay('2026-12-16', earlyMorningIST), 'Today')
  assert.equal(formatDay('2026-12-15', earlyMorningIST), 'Yesterday')
  assert.equal(formatDay('2026-12-14', earlyMorningIST), 'Mon 14 Dec')
})

/* ---------- entry validation ---------- */

const data: FolioData = {
  version: 2,
  preps: [{ id: 'p1', name: 'JEE prep', dailyGoalHours: 4, createdAt: 0 }],
  subjects: [{ id: 's1', prepId: 'p1', name: 'Physics', createdAt: 0 }],
  chapters: [{ id: 'c1', prepId: 'p1', subjectId: 's1', name: 'Rotational motion', startConfidence: 3, createdAt: 0 }],
  entries: [],
}
const good = {
  prepId: 'p1', subjectId: 's1', chapterId: 'c1', date: '2026-12-16', minutes: '45', confidence: 3, note: '',
}
const check = (patch: object) => validateEntry({ ...good, ...patch }, data, undefined, earlyMorningIST)

test('a valid entry passes', () => {
  assert.equal(check({}).ok, true)
})

test('an empty form fails on every required field', () => {
  const r = check({ prepId: '', subjectId: '', chapterId: '', date: '', minutes: '', confidence: null })
  assert.deepEqual(Object.keys(r.errors).sort(), ['chapterId', 'confidence', 'date', 'minutes', 'prepId', 'subjectId'])
})

test('bad minutes are rejected; any whole number 1–600 is fine', () => {
  for (const minutes of ['0', '-5', '601', '45.5', 'abc', '']) {
    assert.equal(check({ minutes }).ok, false, `minutes=${minutes}`)
  }
  for (const minutes of ['1', '3', '600']) {
    assert.equal(check({ minutes }).ok, true, `minutes=${minutes}`)
  }
})

test('future and too-old dates are rejected', () => {
  assert.equal(check({ date: '2026-12-17' }).errors.date, 'That date is in the future.')
  assert.equal(check({ date: '2025-12-15' }).errors.date, 'Keep it within the last year.')
})

test('more than 16 hours on one day is rejected, ignoring the entry being edited', () => {
  const busy: FolioData = {
    ...data,
    entries: [{ ...good, id: 'e1', minutes: 600, confidence: 3, source: 'manual', createdAt: 0, updatedAt: 0 },
      { ...good, id: 'e2', minutes: 330, confidence: 3, source: 'manual', createdAt: 0, updatedAt: 0 }],
  }
  assert.equal(validateEntry(good, busy, undefined, earlyMorningIST).ok, false) // 930 + 45 > 960
  assert.equal(validateEntry(good, busy, 'e2', earlyMorningIST).ok, true) // editing e2: 600 + 45
})

test('prep names and daily targets', () => {
  assert.equal(validatePrep('JEE prep', 4, data).errors.name, 'You already have a prep called that.')
  assert.equal(validatePrep('  jee   PREP ', 4, data).ok, false) // case and spaces don't matter
  assert.equal(validatePrep('123', 4, data).ok, false) // needs a letter
  assert.equal(validatePrep('Board prep', 2.5, data).ok, true)
  assert.equal(validatePrep('Board prep', 2.3, data).ok, false) // steps of 0.5
  assert.equal(validatePrep('Board prep', 13, data).ok, false)
})

test('subject and chapter names', async () => {
  const { validateName } = await import('./validate.ts')
  assert.equal(validateName('Physics', ['physics '], 'subject').errors.name, "That's already on the list.")
  assert.equal(validateName('   ', [], 'chapter').errors.name, 'Name the chapter (2–80 characters).')
  assert.equal(validateName('##', [], 'chapter').ok, false)
  assert.equal(validateName('Organic chemistry', ['Physics'], 'subject').ok, true)
  assert.equal(validateName('x'.repeat(41), [], 'subject').ok, false)
})

test('"time ago" labels', async () => {
  const { formatAgo } = await import('./dates.ts')
  assert.equal(formatAgo('2026-12-16', earlyMorningIST), 'today')
  assert.equal(formatAgo('2026-12-15', earlyMorningIST), 'yesterday')
  assert.equal(formatAgo('2026-12-10', earlyMorningIST), '6 days ago')
})
