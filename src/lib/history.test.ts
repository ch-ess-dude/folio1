/** Tests for history sorting, filters and grouping. Run with: npm test */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filterEntries, groupByDay, hasActiveFilters, NO_FILTERS, sortNewestFirst } from './history.ts'
import type { Entry, FolioData } from '../types.ts'

const now = new Date(2026, 11, 16, 10, 0)

function entry(id: string, date: string, createdAt: number, patch: Partial<Entry> = {}): Entry {
  return {
    id, date, createdAt, updatedAt: createdAt, prepId: 'p1', subjectId: 's1', chapterId: 'c1',
    minutes: 30, confidence: 3, note: '', source: 'manual', ...patch,
  }
}

const data: FolioData = {
  version: 2,
  preps: [
    { id: 'p1', name: 'JEE prep', dailyGoalHours: 4, createdAt: 0 },
    { id: 'p2', name: 'Board prep', dailyGoalHours: 2, createdAt: 0 },
  ],
  subjects: [
    { id: 's1', prepId: 'p1', name: 'Physics', createdAt: 0 },
    { id: 's2', prepId: 'p1', name: 'Chemistry', createdAt: 0 },
    { id: 's3', prepId: 'p2', name: 'English', createdAt: 0 },
  ],
  chapters: [
    { id: 'c1', prepId: 'p1', subjectId: 's1', name: 'Rotational motion', startConfidence: 3, createdAt: 0 },
    { id: 'c2', prepId: 'p1', subjectId: 's2', name: 'Electrochemistry', startConfidence: 2, createdAt: 0 },
    { id: 'c3', prepId: 'p2', subjectId: 's3', name: 'Poetry', startConfidence: 4, createdAt: 0 },
  ],
  entries: [
    entry('a', '2026-12-16', 1, { minutes: 45 }),
    entry('b', '2026-12-16', 2, { minutes: 30, subjectId: 's2', chapterId: 'c2', confidence: 2, note: 'Nernst equation' }),
    entry('c', '2026-12-01', 3, { confidence: 5 }), // 15 days ago
    entry('d', '2026-12-12', 4, { prepId: 'p2', subjectId: 's3', chapterId: 'c3', confidence: 4 }),
  ],
}

test('newest first: by date, then by createdAt', () => {
  assert.deepEqual(sortNewestFirst(data.entries).map((e) => e.id), ['b', 'a', 'd', 'c'])
})

test('a backdated entry sorts below newer days even if logged last', () => {
  const late = entry('z', '2026-12-10', 99)
  assert.deepEqual(sortNewestFirst([...data.entries, late]).map((e) => e.id), ['b', 'a', 'd', 'z', 'c'])
})

test('groups by day with a total for each day', () => {
  const groups = groupByDay(sortNewestFirst(data.entries))
  assert.deepEqual(groups.map((g) => [g.date, g.totalMinutes, g.entries.length]), [
    ['2026-12-16', 75, 2], ['2026-12-12', 30, 1], ['2026-12-01', 30, 1],
  ])
})

const ids = (patch: Partial<typeof NO_FILTERS>) =>
  filterEntries(data.entries, { ...NO_FILTERS, ...patch }, data, now).map((e) => e.id).sort().join('')

test('each filter on its own', () => {
  assert.equal(ids({}), 'abcd')
  assert.equal(ids({ search: 'ELECTRO' }), 'b') // chapter name, any case
  assert.equal(ids({ search: 'nernst' }), 'b') // note
  assert.equal(ids({ search: 'physics' }), 'ac') // subject name
  assert.equal(ids({ search: 'board' }), 'd') // prep name
  assert.equal(ids({ prepId: 'p2' }), 'd')
  assert.equal(ids({ subjectId: 's1' }), 'ac')
  assert.equal(ids({ range: '7' }), 'abd')
  assert.equal(ids({ range: '30' }), 'abcd')
  assert.equal(ids({ confidence: 'weak' }), 'b')
  assert.equal(ids({ confidence: 'okay' }), 'a')
  assert.equal(ids({ confidence: 'strong' }), 'cd')
})

test('filters combine with AND', () => {
  assert.equal(ids({ subjectId: 's1', range: '7' }), 'a')
  assert.equal(ids({ confidence: 'strong', range: '7' }), 'd')
  assert.equal(ids({ search: 'physics', confidence: 'weak' }), '')
})

test('active filter detection', () => {
  assert.equal(hasActiveFilters(NO_FILTERS), false)
  assert.equal(hasActiveFilters({ ...NO_FILTERS, search: '  ' }), false)
  assert.equal(hasActiveFilters({ ...NO_FILTERS, range: '7' }), true)
})
