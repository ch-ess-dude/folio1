/**
 * The to-do list: pure helpers to check, filter, sort and group tasks.
 *
 * Tasks are filed under prep → subject → (optional) chapter. If a subject or
 * chapter is deleted, its tasks are simply not shown (liveTasks), so the
 * 6-second Undo on a delete brings them back with it.
 */
import type { ActiveSession, Chapter, FolioData, Prep, Subject, Task, ValidationResult } from '../types.ts'
import { cleanName } from './validate.ts'

export const TASK_MAX = 140 // same as the session note, since a note can become a task

/** Every task, including from data saved before the to-do list existed (no tasks array). */
export function allTasks(data: FolioData): Task[] {
  return data.tasks ?? []
}

/** Tasks whose prep, subject and chapter (if any) still exist. */
export function liveTasks(data: FolioData): Task[] {
  const preps = new Set(data.preps.map((p) => p.id))
  const subjects = new Set(data.subjects.map((s) => s.id))
  const chapters = new Set(data.chapters.map((c) => c.id))
  return allTasks(data).filter(
    (t) => preps.has(t.prepId) && subjects.has(t.subjectId) && (t.chapterId === null || chapters.has(t.chapterId)),
  )
}

/** To do first (oldest first, the order you wrote them), then done (most recently ticked first). */
export function sortTasks(tasks: Task[]): Task[] {
  const open = tasks.filter((t) => !t.done).sort((a, b) => a.createdAt - b.createdAt)
  const done = tasks.filter((t) => t.done).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0))
  return [...open, ...done]
}

export function openCount(tasks: Task[]): number {
  return tasks.filter((t) => !t.done).length
}

export interface TaskInput {
  prepId: string
  subjectId: string
  chapterId: string | null
  text: string
}

/**
 * A task needs text (1–140 characters, after tidying spaces), a prep, and a
 * subject in that prep. The chapter is optional, but must belong to that subject.
 * The same text can't be on the same chapter's to-do list twice.
 */
export function validateTask(input: TaskInput, data: FolioData): ValidationResult {
  const errors: Record<string, string> = {}
  const text = cleanName(input.text)
  if (!text) errors.text = 'Write what needs doing.'
  else if (text.length > TASK_MAX) errors.text = `Keep it under ${TASK_MAX} characters.`

  if (!data.preps.some((p) => p.id === input.prepId)) errors.prepId = 'Choose a prep.'
  const subject = data.subjects.find((s) => s.id === input.subjectId)
  if (!subject || subject.prepId !== input.prepId) errors.subjectId = 'Choose a subject.'
  if (input.chapterId !== null) {
    const chapter = data.chapters.find((c) => c.id === input.chapterId)
    if (!chapter || chapter.subjectId !== input.subjectId) errors.chapterId = 'Choose a chapter from this subject.'
  }

  if (!errors.text && !errors.subjectId) {
    const duplicate = liveTasks(data).some(
      (t) =>
        !t.done &&
        t.subjectId === input.subjectId &&
        t.chapterId === input.chapterId &&
        t.text.toLowerCase() === text.toLowerCase(),
    )
    if (duplicate) errors.text = 'That’s already on the list.'
  }
  return { ok: Object.keys(errors).length === 0, errors }
}

/** Tasks for one place: a whole subject (chapterId null) or one chapter. */
export function tasksFor(data: FolioData, subjectId: string, chapterId: string | null): Task[] {
  return sortTasks(liveTasks(data).filter((t) => t.subjectId === subjectId && t.chapterId === chapterId))
}

/**
 * What the focus timer shows: tasks for the session's chapter, plus the
 * subject-wide ones (no chapter). Done tasks only if ticked since the session
 * started, so earlier work doesn't clutter the list.
 */
export function tasksForSession(data: FolioData, session: Pick<ActiveSession, 'subjectId' | 'chapterId' | 'startedAt'>): Task[] {
  return sortTasks(
    liveTasks(data).filter(
      (t) =>
        t.subjectId === session.subjectId &&
        (t.chapterId === session.chapterId || t.chapterId === null) &&
        (!t.done || (t.doneAt ?? 0) >= session.startedAt),
    ),
  )
}

export interface TaskGroup {
  prep: Prep
  subjects: {
    subject: Subject
    general: Task[] // tasks for the whole subject
    chapters: { chapter: Chapter; tasks: Task[] }[]
  }[]
}

/**
 * The To-do page: every task under prep → subject → chapter headings, in the
 * order they were created. Places with no tasks are left out.
 * hideDone drops ticked tasks.
 */
export function groupTasks(data: FolioData, opts: { prepId?: string | null; hideDone?: boolean } = {}): TaskGroup[] {
  const tasks = liveTasks(data).filter((t) => (!opts.prepId || t.prepId === opts.prepId) && (!opts.hideDone || !t.done))
  const byCreated = <T extends { createdAt: number }>(a: T, b: T) => a.createdAt - b.createdAt
  const groups: TaskGroup[] = []
  for (const prep of [...data.preps].sort(byCreated)) {
    const subjects = data.subjects
      .filter((s) => s.prepId === prep.id)
      .sort(byCreated)
      .map((subject) => ({
        subject,
        general: sortTasks(tasks.filter((t) => t.subjectId === subject.id && t.chapterId === null)),
        chapters: data.chapters
          .filter((c) => c.subjectId === subject.id)
          .sort(byCreated)
          .map((chapter) => ({ chapter, tasks: sortTasks(tasks.filter((t) => t.chapterId === chapter.id)) }))
          .filter((c) => c.tasks.length > 0),
      }))
      .filter((s) => s.general.length > 0 || s.chapters.length > 0)
    if (subjects.length > 0) groups.push({ prep, subjects })
  }
  return groups
}
