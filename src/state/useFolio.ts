/**
 * The shared React context. FolioProvider (FolioProvider.tsx) fills it;
 * any component calls useFolio() to read the data and call actions.
 */
import { createContext, useContext } from 'react'
import type { ActiveSession, Chapter, Confidence, Entry, FolioData, Prep, Subject, Task } from '@/types'
import type { NewEntry, NewPrepInput, NewTask } from './store'

export interface FolioContextValue {
  data: FolioData
  /** The very latest data, even mid-event (e.g. while a pasted list is being added). */
  getData: () => FolioData
  session: ActiveSession | null

  createPrep: (input: NewPrepInput) => string
  updatePrep: (id: string, patch: Partial<Pick<Prep, 'name' | 'dailyGoalHours' | 'dayGoals' | 'examDate'>>) => void
  deletePrep: (id: string) => void

  addSubject: (prepId: string, name: string) => string
  renameSubject: (id: string, name: string) => void
  deleteSubject: (id: string) => { subject: Subject; chapters: Chapter[] } | undefined // for undo
  restoreSubject: (subject: Subject, chapters: Chapter[]) => void

  addChapter: (subjectId: string, name: string, startConfidence?: Confidence | null) => string
  updateChapter: (id: string, patch: Partial<Pick<Chapter, 'name' | 'startConfidence'>>) => void
  deleteChapter: (id: string) => Chapter | undefined // for undo
  restoreChapter: (chapter: Chapter) => void

  addEntry: (input: NewEntry) => string
  updateEntry: (id: string, patch: Partial<NewEntry>) => void
  deleteEntry: (id: string) => Entry | undefined // returns the deleted entry, for undo
  restoreEntry: (entry: Entry) => void

  addTask: (input: NewTask) => string
  toggleTask: (id: string) => void
  deleteTask: (id: string) => Task | undefined // for undo
  restoreTask: (task: Task) => void

  setSession: (session: ActiveSession | null) => void
  replaceAll: (data: FolioData) => void // used by "Load sample data"
  clearAll: () => void
}

export const FolioContext = createContext<FolioContextValue | null>(null)

export function useFolio(): FolioContextValue {
  const value = useContext(FolioContext)
  if (!value) throw new Error('useFolio() must be used inside <FolioProvider>')
  return value
}
