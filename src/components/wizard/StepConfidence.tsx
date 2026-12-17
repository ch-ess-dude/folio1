import { ConfidencePicker } from '@/components/ConfidencePicker'
import { CONFIDENCE_LABELS, CONFIDENCE_LEVELS } from '@/lib/confidence'
import type { Confidence } from '@/types'
import type { Draft } from './draft'

/**
 * Step 4: "Where you stand". Rate every chapter before you start, so the
 * dashboard knows your weak spots from day one. Unrated = not started yet.
 */
export function StepConfidence({
  draft,
  setDraft,
}: {
  draft: Draft
  setDraft: (update: (d: Draft) => Draft) => void
}) {
  function setOne(subjectKey: string, chapterKey: string, confidence: Confidence | null) {
    setDraft((d) => ({
      ...d,
      subjects: d.subjects.map((s) =>
        s.key !== subjectKey
          ? s
          : { ...s, chapters: s.chapters.map((c) => (c.key === chapterKey ? { ...c, confidence } : c)) },
      ),
    }))
  }

  function setAll(confidence: Confidence | null) {
    setDraft((d) => ({
      ...d,
      subjects: d.subjects.map((s) => ({ ...s, chapters: s.chapters.map((c) => ({ ...c, confidence })) })),
    }))
  }

  const withChapters = draft.subjects.filter((s) => s.chapters.length > 0)

  return (
    <div className="space-y-10">
      <div>
        <p className="max-w-[60ch] text-sm text-muted-foreground">
          How confident are you in each chapter today? Leave a chapter unrated if you haven’t started it.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Set every chapter at once">
          <span className="mr-1 text-xs uppercase tracking-[0.16em] text-muted-foreground">Set all</span>
          {CONFIDENCE_LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setAll(level)}
              aria-label={`Set all chapters to ${level}, ${CONFIDENCE_LABELS[level]}`}
              className="inline-flex size-11 items-center justify-center rounded-full border border-border font-mono text-sm tabular-nums text-muted-foreground transition-colors hover:border-input hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {level}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setAll(null)}
            className="min-h-11 rounded-full px-3 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Clear
          </button>
        </div>
      </div>

      {withChapters.map((subject) => (
        <section key={subject.key} aria-labelledby={`c-${subject.key}`}>
          <h3 id={`c-${subject.key}`} className="border-b border-border pb-2 font-display text-2xl font-semibold">
            {subject.name}
          </h3>
          <ul className="divide-y divide-border">
            {subject.chapters.map((c) => (
              <li key={c.key} className="grid gap-2 py-4 sm:grid-cols-[1fr_auto] sm:items-start sm:gap-6">
                <span className="pt-2.5 text-sm">{c.name}</span>
                <ConfidencePicker
                  value={c.confidence}
                  onChange={(v) => setOne(subject.key, c.key, v)}
                  label={`Confidence in ${c.name}`}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
