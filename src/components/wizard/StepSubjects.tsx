import { X } from 'lucide-react'
import { AddItemInput } from '@/components/AddItemInput'
import { validateName } from '@/lib/validate'
import { MAX_SUBJECTS, newSubject, type Draft } from './draft'

/** Step 2: the subjects in this prep. */
export function StepSubjects({
  draft,
  setDraft,
  error,
  clearError,
}: {
  draft: Draft
  setDraft: (update: (d: Draft) => Draft) => void
  error?: string
  clearError: () => void
}) {
  const full = draft.subjects.length >= MAX_SUBJECTS

  function add(name: string): string | undefined {
    // check against the LATEST list (several lines may be added in one paste)
    let problem: string | undefined
    setDraft((d) => {
      if (d.subjects.length >= MAX_SUBJECTS) {
        problem = `Up to ${MAX_SUBJECTS} subjects.`
        return d
      }
      const r = validateName(name, d.subjects.map((s) => s.name), 'subject')
      if (!r.ok) {
        problem = r.errors.name
        return d
      }
      return { ...d, subjects: [...d.subjects, newSubject(name)] }
    })
    if (!problem) clearError()
    return problem
  }

  function remove(key: string) {
    setDraft((d) => ({ ...d, subjects: d.subjects.filter((s) => s.key !== key) }))
  }

  return (
    <div className="space-y-6">
      <AddItemInput label="Add a subject" placeholder="e.g. Physics" maxLength={40} onAdd={add} disabled={full} />

      {draft.subjects.length > 0 ? (
        <ul className="divide-y divide-border border-y border-border" aria-label="Subjects">
          {draft.subjects.map((s) => (
            <li key={s.key} className="flex items-center justify-between gap-3 py-1 pl-1 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200">
              <span className="min-w-0 truncate">{s.name}</span>
              <span className="flex items-center gap-2">
                {s.chapters.length > 0 && (
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {s.chapters.length} ch
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => remove(s.key)}
                  aria-label={`Remove ${s.name}`}
                  className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No subjects yet.</p>
      )}

      <p className="text-xs text-muted-foreground">
        <span className="font-mono tabular-nums">{draft.subjects.length}</span> of {MAX_SUBJECTS}
      </p>
      {error && <p role="alert" className="text-sm text-warn">{error}</p>}
    </div>
  )
}
