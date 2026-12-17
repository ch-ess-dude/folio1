import { X } from 'lucide-react'
import { AddItemInput } from '@/components/AddItemInput'
import { validateName } from '@/lib/validate'
import { newChapter, type Draft } from './draft'

/** Step 3: chapters under each subject. Pasting a list adds one chapter per line. */
export function StepChapters({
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
  function add(subjectKey: string, name: string): string | undefined {
    // check against the LATEST list (several lines may be added in one paste)
    let problem: string | undefined
    setDraft((d) => {
      const subject = d.subjects.find((s) => s.key === subjectKey)
      if (!subject) return d
      const r = validateName(name, subject.chapters.map((c) => c.name), 'chapter')
      if (!r.ok) {
        problem = r.errors.name
        return d
      }
      return {
        ...d,
        subjects: d.subjects.map((s) =>
          s.key === subjectKey ? { ...s, chapters: [...s.chapters, newChapter(name)] } : s,
        ),
      }
    })
    if (!problem) clearError()
    return problem
  }

  function remove(subjectKey: string, chapterKey: string) {
    setDraft((d) => ({
      ...d,
      subjects: d.subjects.map((s) =>
        s.key === subjectKey ? { ...s, chapters: s.chapters.filter((c) => c.key !== chapterKey) } : s,
      ),
    }))
  }

  return (
    <div className="space-y-10">
      <p className="max-w-[60ch] text-sm text-muted-foreground">
        Tip: paste a list (one chapter per line) to add them all at once. A subject can stay empty
        and be filled in later from the Chapters page.
      </p>

      {draft.subjects.map((subject) => (
        <section key={subject.key} aria-labelledby={`h-${subject.key}`}>
          <div className="flex items-baseline justify-between gap-4 border-b border-border pb-2">
            <h3 id={`h-${subject.key}`} className="font-display text-2xl font-semibold">{subject.name}</h3>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {subject.chapters.length} {subject.chapters.length === 1 ? 'chapter' : 'chapters'}
            </span>
          </div>

          {subject.chapters.length > 0 && (
            <ul className="divide-y divide-border">
              {subject.chapters.map((c) => (
                <li key={c.key} className="flex items-center justify-between gap-3 pl-1 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200">
                  <span className="min-w-0 py-2 text-sm">{c.name}</span>
                  <button
                    type="button"
                    onClick={() => remove(subject.key, c.key)}
                    aria-label={`Remove ${c.name}`}
                    className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-3">
            <AddItemInput
              label={`Add a chapter to ${subject.name}`}
              placeholder={`Add a chapter to ${subject.name}`}
              maxLength={80}
              onAdd={(name) => add(subject.key, name)}
            />
          </div>
        </section>
      ))}

      {error && <p role="alert" className="text-sm text-warn">{error}</p>}
    </div>
  )
}
