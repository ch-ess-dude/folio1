/**
 * The shapes of everything Folio stores (SPEC 3.1).
 * A "prep" is one thing you study for (JEE prep, Board prep…). It owns
 * subjects, subjects own chapters, and every study session (Entry) points at
 * one prep + subject + chapter.
 */

export type Confidence = 1 | 2 | 3 | 4 | 5

export interface Prep {
  id: string // "p_…"
  name: string // "JEE prep"
  dailyGoalHours: number // the target for every day, unless dayGoals says otherwise
  /** Optional: a different target per weekday, indexed by Date.getDay() (0 = Sunday). Weekly = sum. */
  dayGoals?: number[]
  examDate?: string // OPTIONAL feature, YYYY-MM-DD
  createdAt: number
}

export interface Subject {
  id: string // "s_…"
  prepId: string
  name: string
  createdAt: number
}

export interface Chapter {
  id: string // "c_…"
  prepId: string
  subjectId: string
  name: string
  startConfidence: Confidence | null // set during onboarding; null = not rated yet
  createdAt: number
}

export interface Entry {
  id: string // "e_…"
  prepId: string
  subjectId: string
  chapterId: string
  date: string // LOCAL calendar date, YYYY-MM-DD
  minutes: number // whole number, 1–600
  confidence: Confidence
  note: string // "what did you get done?" (optional, may be "")
  source: 'timer' | 'manual'
  createdAt: number
  updatedAt: number
}

/** The focus timer that is currently running (there is at most one). */
export interface ActiveSession {
  prepId: string
  subjectId: string
  chapterId: string
  startedAt: number // ms timestamp
  pausedAt: number | null // set while paused
  pausedMs: number // total paused time so far
  targetMinutes: number | null // null = open-ended
  returnTo: string // route to go back to after wrap-up
  endedAt?: number | null // set when "End session" is pressed: the clock stops, wrap-up shows
}

/**
 * A to-do item, filed under a prep and subject, and optionally a chapter
 * (chapterId null = about the whole subject, e.g. "Make a formula sheet").
 */
export interface Task {
  id: string // "t_…"
  prepId: string
  subjectId: string
  chapterId: string | null
  text: string // 1–120 characters
  done: boolean
  doneAt: number | null // when it was ticked off
  /** true when it came from "What did you get done?" at the end of a focus session */
  fromSession?: boolean
  createdAt: number
}

/** Everything saved under one localStorage key. */
export interface FolioData {
  version: 2
  preps: Prep[]
  subjects: Subject[]
  chapters: Chapter[]
  entries: Entry[]
  /** Added after the first release, so older saved data may not have it: read it with allTasks(). */
  tasks?: Task[]
}

/** What every validate…() function returns. */
export interface ValidationResult {
  ok: boolean
  errors: Record<string, string> // field name → message
}
