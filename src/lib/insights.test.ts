/** Tests for the dashboard numbers (F5), alerts (F6) and sample data. Run with: npm test */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getAlerts } from './alerts.ts'
import { buildSampleData } from './sample.ts'
import { dailyMinutes, overallStats, subjectMinutes, weakestSubject, weekStats, weightedConfidence } from './stats.ts'
import { validateEntry } from './validate.ts'
import type { Confidence, Entry, FolioData } from '../types.ts'

// Thursday 17 Dec 2026, 10:00 AM in India (tests run with TZ=Asia/Kolkata)
const NOW = new Date(2026, 11, 17, 10, 0)
const EVENING = new Date(2026, 11, 17, 19, 0)
const DAY = 24 * 60 * 60 * 1000

/** A tiny prep: Physics and Chemistry, one chapter each, created 20 days ago. */
function tiny(goal = 1): FolioData {
  const created = NOW.getTime() - 20 * DAY
  return {
    version: 2,
    preps: [{ id: 'p', name: 'Test prep', dailyGoalHours: goal, createdAt: created }],
    subjects: [
      { id: 'phy', prepId: 'p', name: 'Physics', createdAt: created },
      { id: 'chem', prepId: 'p', name: 'Chemistry', createdAt: created },
    ],
    chapters: [
      { id: 'kin', prepId: 'p', subjectId: 'phy', name: 'Kinematics', startConfidence: 3, createdAt: created },
      { id: 'mole', prepId: 'p', subjectId: 'chem', name: 'Mole concept', startConfidence: 3, createdAt: created },
    ],
    entries: [],
  }
}
let n = 0
function entry(chapterId: 'kin' | 'mole', date: string, minutes: number, confidence: Confidence): Entry {
  const subjectId = chapterId === 'kin' ? 'phy' : 'chem'
  return {
    id: `e${n++}`, prepId: 'p', subjectId, chapterId, date, minutes, confidence, note: '',
    source: 'manual', createdAt: n, updatedAt: n,
  }
}

test('confidence is weighted by minutes', () => {
  assert.equal(weightedConfidence([entry('kin', '2026-12-17', 90, 4), entry('kin', '2026-12-17', 30, 2)]), 3.5)
  assert.equal(weightedConfidence([]), null)
})

test('week stats: hours, true percent, sessions, active days', () => {
  const d = tiny(1) // 7 h a week
  d.entries = [
    entry('kin', '2026-12-17', 300, 4),
    entry('kin', '2026-12-16', 200, 3),
    entry('mole', '2026-12-16', 100, 3),
    entry('mole', '2026-12-10', 600, 1), // 7 days ago: NOT this week
  ]
  const s = weekStats(d, 'p', NOW)
  assert.equal(s.minutes, 600)
  assert.equal(s.sessions, 3)
  assert.equal(s.activeDays, 2)
  assert.equal(s.weeklyGoalHours, 7)
  assert.equal(s.percent, 143) // not capped
})

test('weakest subject: the lowest average recorded confidence', () => {
  const d = tiny()
  d.entries = [
    entry('kin', '2026-12-15', 30, 2), // Physics: (2 + 4) / 2 = 3.0
    entry('kin', '2026-12-16', 300, 4),
    entry('mole', '2026-12-15', 60, 2), // Chemistry: 2.0, lowest
  ]
  const w = weakestSubject(d, 'p')!
  assert.equal(w.name, 'Chemistry')
  assert.equal(w.reason, 'Chemistry: average confidence 2.0 across 1 session')
  // log a confident Chemistry session: now Physics is weakest
  d.entries.push(entry('mole', '2026-12-17', 30, 5), entry('mole', '2026-12-17', 30, 5))
  assert.equal(weakestSubject(d, 'p')!.name, 'Physics')
})

test('weakest subject: a tie goes to fewer minutes; unstudied subjects are not compared', () => {
  const d = tiny()
  d.entries = [entry('kin', '2026-12-15', 30, 3), entry('mole', '2026-12-15', 90, 3)]
  assert.equal(weakestSubject(d, 'p')!.name, 'Physics') // both 3.0; Physics had less time
  d.entries = [entry('mole', '2026-12-15', 90, 4)]
  assert.equal(weakestSubject(d, 'p')!.name, 'Chemistry') // Physics has no sessions yet
  assert.equal(weakestSubject(tiny(), 'p'), null)
})

test('chart data: 7 days oldest first, today last; subjects sorted', () => {
  const d = tiny()
  d.entries = [entry('kin', '2026-12-17', 30, 3), entry('mole', '2026-12-11', 90, 3), entry('kin', '2026-12-11', 20, 3)]
  const days = dailyMinutes(d.entries, 'p', NOW)
  assert.deepEqual(days.map((x) => x.minutes), [110, 0, 0, 0, 0, 0, 30])
  assert.equal(days[6].isToday, true)
  assert.equal(days[6].label, 'Thu')
  assert.deepEqual(subjectMinutes(d, 'p', NOW).map((x) => x.name), ['Chemistry', 'Physics'])
})

test('A0: a prep with no sessions', () => {
  assert.deepEqual(getAlerts(tiny(), 'p', NOW).map((a) => a.rule), ['A0'])
})

test('A1 and A2 react to adding and deleting an entry; A6 to the goal', () => {
  const d = tiny(1) // goal 7 h a week
  d.entries = [entry('kin', '2026-12-17', 120, 3), entry('mole', '2026-12-14', 60, 3)]
  let alerts = getAlerts(d, 'p', NOW)
  // exactly 3 days without Chemistry
  assert.equal(alerts[0].text, 'You haven’t studied Chemistry for 3 days. Time to revise it!')
  // 3 h of 7 h: worked out from this week's total
  assert.ok(alerts.some((a) => a.text === 'You’re 4 hours short of this week’s target (7 h).'))

  // 2 days is not yet neglected
  d.entries[1] = entry('mole', '2026-12-15', 60, 3)
  assert.ok(!getAlerts(d, 'p', NOW).some((a) => a.rule === 'A1'))

  // log Chemistry today: goal met, the shortfall disappears
  d.entries.push(entry('mole', '2026-12-17', 300, 3))
  alerts = getAlerts(d, 'p', NOW)
  assert.ok(!alerts.some((a) => a.rule === 'A2'))
  assert.ok(alerts.some((a) => a.rule === 'A6'))

  // delete it again: 4 hours short again
  d.entries.pop()
  assert.ok(getAlerts(d, 'p', NOW).some((a) => a.text === 'You’re 4 hours short of this week’s target (7 h).'))

  // raise the goal to 2 h/day: 14 h, so 11 hours short
  d.preps[0].dailyGoalHours = 2
  assert.ok(getAlerts(d, 'p', NOW).some((a) => a.text === 'You’re 11 hours short of this week’s target (14 h).'))
})

test('the brief’s example: a 10 h week with 3 h logged is 7 hours short, even for a brand-new prep', () => {
  const d = tiny()
  d.preps[0].createdAt = NOW.getTime() // created today
  d.preps[0].dayGoals = [2, 1, 1, 1, 1.5, 1.5, 2] // Sun … Sat = 10 h
  d.entries = [entry('kin', '2026-12-17', 180, 3)]
  assert.ok(getAlerts(d, 'p', NOW).some((a) => a.text === 'You’re 7 hours short of this week’s target (10 h).'))
})

test('A3 revision due, A8 never started, A4 evening', () => {
  const d = tiny(1)
  d.chapters.push({ id: 'thermo', prepId: 'p', subjectId: 'chem', name: 'Thermodynamics', startConfidence: 2, createdAt: 0 })
  d.entries = [entry('mole', '2026-12-15', 60, 2), entry('kin', '2026-12-16', 400, 4), entry('mole', '2026-12-12', 30, 2)]
  // Mole concept's LATEST session (2 days ago) is rated 2 but is too recent for A3 (3–10 days)
  assert.ok(!getAlerts(d, 'p', NOW).some((a) => a.rule === 'A3'))
  d.entries = [entry('mole', '2026-12-13', 60, 2), entry('kin', '2026-12-16', 400, 4)] // no later session on Mole concept
  const texts = getAlerts(d, 'p', NOW).map((a) => a.text)
  assert.ok(texts.includes('Revisit Mole concept (rated 2, 4 days ago).'))

  // A8 on its own (A1 and A3 would otherwise fill the 3 slots)
  const fresh = tiny(1)
  fresh.chapters.push({ id: 'thermo', prepId: 'p', subjectId: 'chem', name: 'Thermodynamics', startConfidence: 2, createdAt: 0 })
  fresh.entries = [entry('kin', '2026-12-16', 420, 4)]
  assert.ok(getAlerts(fresh, 'p', NOW).some((a) => a.text === 'Thermodynamics is rated Shaky and hasn’t had a session yet.'))

  // after 6 PM with nothing today, and nothing more important
  const quiet = tiny(1)
  quiet.entries = [entry('kin', '2026-12-16', 420, 4)]
  assert.ok(getAlerts(quiet, 'p', EVENING).some((a) => a.rule === 'A4'))
  assert.ok(!getAlerts(quiet, 'p', NOW).some((a) => a.rule === 'A4')) // 10 AM: too early
})

test('at most 3 alerts, most important first; Overview prefixes the prep name', () => {
  const sample = buildSampleData(NOW)
  const jee = sample.preps.find((p) => p.name === 'JEE prep')!
  const alerts = getAlerts(sample, jee.id, NOW)
  assert.equal(alerts.length, 3)
  assert.deepEqual(alerts.map((a) => a.rule), ['A1', 'A2', 'A3'])
  assert.equal(alerts[0].text, 'You haven’t studied Chemistry for 6 days. Time to revise it!')
  assert.equal(alerts[1].text, 'You’re 9.5 hours short of this week’s target (22.5 h).')
  assert.match(getAlerts(sample, null, NOW)[0].text, /^JEE prep: You haven’t studied Chemistry/)
})

test('sample data: valid entries, Chemistry weakest, Board prep meets its goal', () => {
  const sample = buildSampleData(NOW)
  for (const e of sample.entries) {
    const r = validateEntry({ ...e, minutes: String(e.minutes) }, { ...sample, entries: sample.entries.filter((x) => x.id !== e.id) }, undefined, NOW)
    assert.ok(r.ok, `${e.date} ${e.minutes}: ${JSON.stringify(r.errors)}`)
  }
  const [jee, board] = sample.preps
  assert.equal(sample.entries.filter((e) => e.prepId === jee.id).length, 25)
  assert.equal(weakestSubject(sample, jee.id, NOW)!.name, 'Chemistry')
  const jeeRules = getAlerts({ ...sample, entries: sample.entries }, jee.id, NOW).map((a) => a.rule)
  assert.ok(jeeRules.includes('A1'))
  assert.equal(weekStats(sample, board.id, NOW).percent, 100)
  // the optional exam countdown: Board prep's exam is 12 days away
  const boardAlerts = getAlerts(sample, board.id, NOW)
  assert.equal(boardAlerts[0].rule, 'A9')
  assert.equal(boardAlerts[0].text, '12 days to the exam. No chapter is rated below Okay: keep revising.')
  assert.ok(!getAlerts(sample, jee.id, NOW).some((a) => a.rule === 'A9')) // 40 days: too far for an alert
  assert.ok(getAlerts(sample, board.id, NOW).some((a) => a.rule === 'A6'))
})

test('overview: totals add up across preps; a shared day counts once', () => {
  const d = tiny(1)
  d.preps.push({ id: 'q', name: 'Second prep', dailyGoalHours: 2, createdAt: d.preps[0].createdAt + 1 })
  d.subjects.push({ id: 'eng', prepId: 'q', name: 'English', createdAt: 0 })
  d.chapters.push({ id: 'poe', prepId: 'q', subjectId: 'eng', name: 'Poetry', startConfidence: null, createdAt: 0 })
  d.entries = [
    entry('kin', '2026-12-17', 60, 4),
    { ...entry('kin', '2026-12-17', 120, 2), prepId: 'q', subjectId: 'eng', chapterId: 'poe' },
    { ...entry('kin', '2026-12-15', 30, 3), prepId: 'q', subjectId: 'eng', chapterId: 'poe' },
    entry('mole', '2026-12-01', 500, 3), // long ago: not counted
  ]
  const o = overallStats(d, NOW)
  assert.equal(o.minutes, 210)
  assert.equal(o.sessions, 3)
  assert.equal(o.activeDays, 2)
  assert.deepEqual(o.preps.map((p) => [p.prep.name, p.minutes, p.weeklyGoalHours]), [['Test prep', 60, 7], ['Second prep', 150, 14]])
  assert.equal(o.preps[1].colour, 'var(--chart-2)')
  // the stacked chart's data splits each day by prep
  assert.deepEqual(dailyMinutes(d.entries, null, NOW)[6].byPrep, { p: 60, q: 120 })
})

test('A9 exam alert: names the weakest chapter, warns at 14 days or fewer', () => {
  const d = tiny(1)
  d.entries = [entry('kin', '2026-12-17', 60, 2), entry('mole', '2026-12-16', 60, 1)]
  d.preps[0].examDate = '2026-12-27' // 10 days
  const a9 = getAlerts(d, 'p', NOW).find((a) => a.rule === 'A9')!
  assert.equal(a9.text, '10 days to the exam. 2 chapters are still rated 1–2; start with Mole concept.')
  assert.equal(a9.tone, 'warn')
  d.preps[0].examDate = '2027-01-10' // 24 days: a quieter note
  assert.equal(getAlerts(d, 'p', NOW).find((a) => a.rule === 'A9')!.tone, 'info')
  d.preps[0].examDate = '2027-02-20' // too far away
  assert.ok(!getAlerts(d, 'p', NOW).some((a) => a.rule === 'A9'))
})
