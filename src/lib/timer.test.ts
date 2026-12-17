/** Tests for the focus timer maths. Run with: npm test */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { elapsedMs, end, formatClock, pause, reopen, resume, ringProgress, wrapUpMinutes } from './timer.ts'
import type { ActiveSession } from '../types.ts'

const MIN = 60_000
const t0 = 1_000_000_000_000
const start: ActiveSession = {
  prepId: 'p', subjectId: 's', chapterId: 'c', startedAt: t0, pausedAt: null, pausedMs: 0,
  targetMinutes: 45, returnTo: '/app', endedAt: null,
}

test('elapsed time comes from the clock, not from ticks', () => {
  assert.equal(elapsedMs(start, t0 + 10 * MIN), 10 * MIN)
  // a "refresh" is just reading the same stored session later: still right
  assert.equal(elapsedMs(JSON.parse(JSON.stringify(start)), t0 + 25 * MIN), 25 * MIN)
})

test('paused time does not count', () => {
  const paused = pause(start, t0 + 10 * MIN)
  assert.equal(elapsedMs(paused, t0 + 30 * MIN), 10 * MIN) // frozen while paused
  const resumed = resume(paused, t0 + 30 * MIN) // 20 min paused
  assert.equal(resumed.pausedMs, 20 * MIN)
  assert.equal(elapsedMs(resumed, t0 + 45 * MIN), 25 * MIN)
})

test('ending freezes the clock; reopening carries on without counting the gap', () => {
  const ended = end(start, t0 + 40 * MIN)
  assert.equal(elapsedMs(ended, t0 + 90 * MIN), 40 * MIN)
  const back = reopen(ended, t0 + 50 * MIN) // 10 min on the wrap-up screen
  assert.equal(elapsedMs(back, t0 + 55 * MIN), 45 * MIN)
})

test('ending while paused ends at the pause', () => {
  const ended = end(pause(start, t0 + 12 * MIN), t0 + 60 * MIN)
  assert.equal(elapsedMs(ended, t0 + 99 * MIN), 12 * MIN)
})

test('clock text', () => {
  assert.equal(formatClock(0), '00:00')
  assert.equal(formatClock(23 * MIN + 45_000), '23:45')
  assert.equal(formatClock(62 * MIN + 5_000), '1:02:05')
})

test('ring fills towards the target, or once an hour when open-ended', () => {
  assert.equal(ringProgress(22.5 * MIN, 45), 0.5)
  assert.equal(ringProgress(90 * MIN, 45), 1) // target passed: stays full
  assert.equal(ringProgress(15 * MIN, null), 0.25)
  assert.equal(ringProgress(75 * MIN, null), 0.25) // second lap
})

test('wrap-up minutes round to the nearest minute', () => {
  assert.equal(wrapUpMinutes(44 * MIN + 29_000), 44)
  assert.equal(wrapUpMinutes(44 * MIN + 31_000), 45)
})
