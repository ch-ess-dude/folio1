/**
 * The onboarding wizard's draft: everything typed so far, kept in React state
 * until "Create prep" saves it in one go.
 */
import type { Confidence } from '@/types'
import { makeId } from '@/lib/ids'
import { cleanName } from '@/lib/validate'

export interface DraftChapter { key: string; name: string; confidence: Confidence | null }
export interface DraftSubject { key: string; name: string; chapters: DraftChapter[] }
export interface Draft { name: string; goal: string; subjects: DraftSubject[] }

export const MAX_SUBJECTS = 12

/** Quick-start subject lists. Plain lists typed in here: nothing is fetched or parsed. */
export const PRESETS = [
  { id: 'jee', label: 'JEE', subjects: ['Physics', 'Chemistry', 'Mathematics'], match: /\bjee\b/i },
  { id: 'neet', label: 'NEET', subjects: ['Physics', 'Chemistry', 'Biology'], match: /\bneet\b/i },
  { id: 'boards', label: 'Boards', subjects: ['English', 'Physics', 'Chemistry', 'Mathematics'], match: /board/i },
  { id: 'sat', label: 'SAT', subjects: ['Reading & Writing', 'Math'], match: /\bsat\b/i },
] as const

export type Preset = (typeof PRESETS)[number]

/** "JEE prep" → the JEE preset (used to pre-fill subjects from the landing page). */
export function presetForName(name: string): Preset | undefined {
  return PRESETS.find((p) => p.match.test(name))
}

export function newSubject(name: string): DraftSubject {
  return { key: makeId('d'), name: cleanName(name), chapters: [] }
}

export function newChapter(name: string): DraftChapter {
  return { key: makeId('d'), name: cleanName(name), confidence: null }
}

/**
 * Switch to a preset's subjects. Subjects with the same name keep their
 * chapters, so changing your mind doesn't throw away typing.
 */
export function applyPreset(subjects: DraftSubject[], preset: Preset): DraftSubject[] {
  return preset.subjects.map(
    (name) => subjects.find((s) => s.name.toLowerCase() === name.toLowerCase()) ?? newSubject(name),
  )
}

/** Is this preset exactly what's in the subject list right now? */
export function isPresetActive(subjects: DraftSubject[], preset: Preset): boolean {
  return (
    subjects.length === preset.subjects.length &&
    preset.subjects.every((name, i) => subjects[i]?.name === name)
  )
}

export function chapterCount(draft: Draft): number {
  return draft.subjects.reduce((sum, s) => sum + s.chapters.length, 0)
}
