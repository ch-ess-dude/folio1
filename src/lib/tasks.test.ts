/** Tests for the to-do list. Run with: npm test */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groupTasks, liveTasks, sortTasks, tasksForSession, validateTask } from './tasks.ts'
import { addTask, deletePrep, deleteTask, restoreTask, toggleTask } from '../state/store.ts'
import { deleteChapter, restoreChapter } from '../state/store.ts'
import type { FolioData } from '../types.ts'

const T0 = new Date(2026, 11, 17, 10, 0).getTime()

/** One prep with Physics (Kinematics, Optics) and Chemistry (no chapters). No tasks array, like old saved data. */
function base(): FolioData {
  return {
    version: 2,
    preps: [{ id: 'p', name: 'Test prep', dailyGoalHours: 1, createdAt: 1 }],
    subjects: [
      { id: 'phy', prepId: 'p', name: 'Physics', createdAt: 2 },
      { id: 'chem', prepId: 'p', name: 'Chemistry', createdAt: 3 },
    ],
    chapters: [
      { id: 'kin', prepId: 'p', subjectId: 'phy', name: 'Kinematics', startConfidence: 3, createdAt: 4 },
      { id: 'opt', prepId: 'p', subjectId: 'phy', name: 'Optics', startConfidence: 2, createdAt: 5 },
    ],
    entries: [],
  }
}

const add = (data: FolioData, text: string, chapterId: string | null, subjectId = 'phy', at = T0) =>
  addTask(data, { prepId: 'p', subjectId, chapterId, text }, at).data

test('validateTask: needs text, a subject from the prep, and a chapter from that subject', () => {
  const d = base()
  const ok = (over: object) => validateTask({ prepId: 'p', subjectId: 'phy', chapterId: 'kin', text: 'Do 2.3', ...over }, d)
  assert.equal(ok({}).ok, true)
  assert.equal(ok({ chapterId: null }).ok, true) // a subject-wide task
  assert.equal(ok({ text: '   ' }).errors.text, 'Write what needs doing.')
  assert.ok(ok({ text: 'x'.repeat(141) }).errors.text)
  assert.ok(ok({ subjectId: 'nope' }).errors.subjectId)
  assert.ok(ok({ subjectId: 'chem' }).errors.chapterId) // Kinematics isn't in Chemistry
  assert.ok(ok({ prepId: 'other' }).errors.prepId)
})

test('validateTask: the same open task can’t go on the same list twice (any case or spacing)', () => {
  const d = add(base(), 'Do exercise 2.3', 'kin')
  const r = validateTask({ prepId: 'p', subjectId: 'phy', chapterId: 'kin', text: '  do   EXERCISE 2.3 ' }, d)
  assert.equal(r.errors.text, 'That’s already on the list.')
  // fine on another chapter
  assert.equal(validateTask({ prepId: 'p', subjectId: 'phy', chapterId: 'opt', text: 'Do exercise 2.3' }, d).ok, true)
})

test('toggleTask ticks and un-ticks; sortTasks puts open first, then most recently done', () => {
  let d = add(base(), 'A', 'kin', 'phy', T0)
  d = add(d, 'B', 'kin', 'phy', T0 + 1)
  d = add(d, 'C', 'kin', 'phy', T0 + 2)
  const [a, b, c] = d.tasks!
  d = toggleTask(d, a.id, T0 + 10)
  d = toggleTask(d, c.id, T0 + 20)
  assert.deepEqual(sortTasks(d.tasks!).map((t) => t.text), ['B', 'C', 'A'])
  d = toggleTask(d, c.id, T0 + 30)
  const back = d.tasks!.find((t) => t.id === c.id)!
  assert.equal(back.done, false)
  assert.equal(back.doneAt, null)
  assert.ok(b)
})

test('tasksForSession: this chapter + subject-wide tasks; done only if ticked during the session', () => {
  let d = add(base(), 'Kinematics task', 'kin', 'phy', T0)
  d = add(d, 'Formula sheet', null, 'phy', T0 + 1)
  d = add(d, 'Optics task', 'opt', 'phy', T0 + 2)
  d = add(d, 'Chemistry task', null, 'chem', T0 + 3)
  d = add(d, 'Old done', 'kin', 'phy', T0 + 4)
  d = toggleTask(d, d.tasks!.at(-1)!.id, T0 + 5) // done before the session
  const session = { subjectId: 'phy', chapterId: 'kin', startedAt: T0 + 100 }
  assert.deepEqual(tasksForSession(d, session).map((t) => t.text), ['Kinematics task', 'Formula sheet'])
  d = toggleTask(d, d.tasks![0].id, T0 + 200) // ticked during the session: stays, crossed out
  assert.deepEqual(tasksForSession(d, session).map((t) => [t.text, t.done]), [['Formula sheet', false], ['Kinematics task', true]])
})

test('groupTasks: prep → subject → general + chapters, only places with tasks; filter and hide done', () => {
  let d = add(base(), 'Optics task', 'opt', 'phy', T0)
  d = add(d, 'Kinematics task', 'kin', 'phy', T0 + 1)
  d = add(d, 'Chemistry task', null, 'chem', T0 + 2)
  const g = groupTasks(d)
  assert.equal(g.length, 1)
  assert.deepEqual(g[0].subjects.map((s) => s.subject.name), ['Physics', 'Chemistry'])
  assert.deepEqual(g[0].subjects[0].chapters.map((c) => c.chapter.name), ['Kinematics', 'Optics']) // chapter order, not task order
  assert.equal(g[0].subjects[1].general[0].text, 'Chemistry task')

  d = toggleTask(d, d.tasks![2].id, T0 + 3)
  assert.deepEqual(groupTasks(d, { hideDone: true })[0].subjects.map((s) => s.subject.name), ['Physics'])
  assert.deepEqual(groupTasks(d, { prepId: 'someone-else' }), [])
})

test('a deleted chapter hides its tasks, and Undo brings them back; deleting a prep removes them', () => {
  let d = add(base(), 'Optics task', 'opt')
  const optics = d.chapters.find((c) => c.id === 'opt')!
  d = deleteChapter(d, 'opt')
  assert.equal(liveTasks(d).length, 0)
  d = restoreChapter(d, optics)
  assert.equal(liveTasks(d).length, 1)
  assert.equal(deletePrep(d, 'p').tasks!.length, 0)
})

test('deleteTask + restoreTask put back the same task', () => {
  let d = add(base(), 'A', 'kin')
  const task = d.tasks![0]
  d = deleteTask(d, task.id)
  assert.equal(d.tasks!.length, 0)
  d = restoreTask(d, task)
  assert.deepEqual(d.tasks, [task])
})

test('a note from a focus session is saved as a done task', () => {
  const d = addTask(base(), { prepId: 'p', subjectId: 'phy', chapterId: 'kin', text: 'Finished 7.2', done: true, fromSession: true }, T0).data
  assert.deepEqual([d.tasks![0].done, d.tasks![0].doneAt, d.tasks![0].fromSession], [true, T0, true])
})

test('sample data: 12 tasks, all filed under real places, some done', async () => {
  const { buildSampleData } = await import('./sample.ts')
  const d = buildSampleData(new Date(T0))
  assert.equal(d.tasks!.length, 12)
  assert.equal(liveTasks(d).length, 12) // every prep, subject and chapter exists
  assert.equal(d.tasks!.filter((t) => t.done).length, 3)
})
