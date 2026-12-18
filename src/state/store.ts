/**
 * Pure "actions": each takes the current FolioData and returns a NEW
 * FolioData (it never changes the old one). React re-renders when it gets a
 * new object, and pure functions are easy to test and explain.
 *
 * Validation happens before these are called (lib/validate.ts). These
 * functions only tidy names (cleanName) and build the records.
 */
import type { Chapter, Confidence, Entry, FolioData, Prep, Subject, Task } from '../types.ts'
import { makeId } from '../lib/ids.ts'
import { cleanName } from '../lib/validate.ts'

/* ---------- Preps ---------- */

export interface NewPrepInput {
  name: string
  dailyGoalHours: number
  /** Optional: subjects and chapters from the onboarding wizard. */
  subjects?: { name: string; chapters: { name: string; startConfidence: Confidence | null }[] }[]
}

/** Create a prep (and, optionally, its subjects and chapters) in one step. */
export function createPrep(data: FolioData, input: NewPrepInput): { data: FolioData; id: string } {
  const now = Date.now()
  const prep: Prep = {
    id: makeId('p'),
    name: cleanName(input.name),
    dailyGoalHours: input.dailyGoalHours,
    createdAt: now,
  }
  const subjects: Subject[] = []
  const chapters: Chapter[] = []
  // createdAt goes up by 1 ms per item so "as entered" order survives sorting and undo
  let tick = 0
  for (const s of input.subjects ?? []) {
    const subject: Subject = { id: makeId('s'), prepId: prep.id, name: cleanName(s.name), createdAt: now + tick++ }
    subjects.push(subject)
    for (const c of s.chapters) {
      chapters.push({
        id: makeId('c'),
        prepId: prep.id,
        subjectId: subject.id,
        name: cleanName(c.name),
        startConfidence: c.startConfidence,
        createdAt: now + tick++,
      })
    }
  }
  return {
    id: prep.id,
    data: {
      ...data,
      preps: [...data.preps, prep],
      subjects: [...data.subjects, ...subjects],
      chapters: [...data.chapters, ...chapters],
    },
  }
}

export function updatePrep(
  data: FolioData,
  id: string,
  patch: Partial<Pick<Prep, 'name' | 'dailyGoalHours' | 'dayGoals' | 'examDate'>>,
): FolioData {
  const clean = patch.name === undefined ? patch : { ...patch, name: cleanName(patch.name) }
  return { ...data, preps: data.preps.map((p) => (p.id === id ? { ...p, ...clean } : p)) }
}

/** Delete a prep and everything inside it. */
export function deletePrep(data: FolioData, id: string): FolioData {
  return {
    ...data,
    preps: data.preps.filter((p) => p.id !== id),
    subjects: data.subjects.filter((s) => s.prepId !== id),
    chapters: data.chapters.filter((c) => c.prepId !== id),
    entries: data.entries.filter((e) => e.prepId !== id),
    tasks: (data.tasks ?? []).filter((t) => t.prepId !== id),
  }
}

/* ---------- Subjects ---------- */

export function addSubject(data: FolioData, prepId: string, name: string): { data: FolioData; id: string } {
  const subject: Subject = { id: makeId('s'), prepId, name: cleanName(name), createdAt: Date.now() }
  return { id: subject.id, data: { ...data, subjects: [...data.subjects, subject] } }
}

export function renameSubject(data: FolioData, id: string, name: string): FolioData {
  return { ...data, subjects: data.subjects.map((s) => (s.id === id ? { ...s, name: cleanName(name) } : s)) }
}

/** Only allowed when the subject has no sessions (the UI checks first). */
export function deleteSubject(data: FolioData, id: string): FolioData {
  return {
    ...data,
    subjects: data.subjects.filter((s) => s.id !== id),
    chapters: data.chapters.filter((c) => c.subjectId !== id),
  }
}

/** Undo for deleteSubject: put the subject and its chapters back exactly as they were. */
export function restoreSubject(data: FolioData, subject: Subject, chapters: Chapter[]): FolioData {
  if (data.subjects.some((s) => s.id === subject.id)) return data
  return { ...data, subjects: [...data.subjects, subject], chapters: [...data.chapters, ...chapters] }
}

/* ---------- Chapters ---------- */

export function addChapter(
  data: FolioData,
  subjectId: string,
  name: string,
  startConfidence: Confidence | null = null,
): { data: FolioData; id: string } {
  const subject = data.subjects.find((s) => s.id === subjectId)
  if (!subject) return { data, id: '' }
  const chapter: Chapter = {
    id: makeId('c'),
    prepId: subject.prepId,
    subjectId,
    name: cleanName(name),
    startConfidence,
    createdAt: Date.now(),
  }
  return { id: chapter.id, data: { ...data, chapters: [...data.chapters, chapter] } }
}

export function updateChapter(
  data: FolioData,
  id: string,
  patch: Partial<Pick<Chapter, 'name' | 'startConfidence'>>,
): FolioData {
  const clean = patch.name === undefined ? patch : { ...patch, name: cleanName(patch.name) }
  return { ...data, chapters: data.chapters.map((c) => (c.id === id ? { ...c, ...clean } : c)) }
}

/** Only allowed when the chapter has no sessions (the UI checks first). */
export function deleteChapter(data: FolioData, id: string): FolioData {
  return { ...data, chapters: data.chapters.filter((c) => c.id !== id) }
}

/** Undo for deleteChapter. */
export function restoreChapter(data: FolioData, chapter: Chapter): FolioData {
  if (data.chapters.some((c) => c.id === chapter.id)) return data
  return { ...data, chapters: [...data.chapters, chapter] }
}

/* ---------- Entries (study sessions) ---------- */

export type NewEntry = Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>

export function addEntry(data: FolioData, input: NewEntry): { data: FolioData; id: string } {
  const now = Date.now()
  const entry: Entry = { ...input, note: input.note.trim(), id: makeId('e'), createdAt: now, updatedAt: now }
  return { id: entry.id, data: { ...data, entries: [...data.entries, entry] } }
}

export function updateEntry(data: FolioData, id: string, patch: Partial<NewEntry>): FolioData {
  return {
    ...data,
    entries: data.entries.map((e) => (e.id === id ? { ...e, ...patch, updatedAt: Date.now() } : e)),
  }
}

export function deleteEntry(data: FolioData, id: string): FolioData {
  return { ...data, entries: data.entries.filter((e) => e.id !== id) }
}

/** Undo for delete: put the exact same entry back (same id and timestamps). */
export function restoreEntry(data: FolioData, entry: Entry): FolioData {
  if (data.entries.some((e) => e.id === entry.id)) return data
  return { ...data, entries: [...data.entries, entry] }
}

/* ---------- Tasks (to-do list) ---------- */

export type NewTask = Pick<Task, 'prepId' | 'subjectId' | 'chapterId' | 'text'> & {
  done?: boolean
  fromSession?: boolean
}

export function addTask(data: FolioData, input: NewTask, now = Date.now()): { data: FolioData; id: string } {
  const task: Task = {
    id: makeId('t'),
    prepId: input.prepId,
    subjectId: input.subjectId,
    chapterId: input.chapterId,
    text: cleanName(input.text),
    done: input.done ?? false,
    doneAt: input.done ? now : null,
    ...(input.fromSession ? { fromSession: true } : {}),
    createdAt: now,
  }
  return { id: task.id, data: { ...data, tasks: [...(data.tasks ?? []), task] } }
}

/** Tick a task off, or un-tick it. */
export function toggleTask(data: FolioData, id: string, now = Date.now()): FolioData {
  return {
    ...data,
    tasks: (data.tasks ?? []).map((t) =>
      t.id === id ? { ...t, done: !t.done, doneAt: t.done ? null : now } : t,
    ),
  }
}

export function deleteTask(data: FolioData, id: string): FolioData {
  return { ...data, tasks: (data.tasks ?? []).filter((t) => t.id !== id) }
}

/** Undo for deleteTask. */
export function restoreTask(data: FolioData, task: Task): FolioData {
  if ((data.tasks ?? []).some((t) => t.id === task.id)) return data
  return { ...data, tasks: [...(data.tasks ?? []), task] }
}
