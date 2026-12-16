import { useParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { PrepMissing } from '@/components/PrepMissing'
import { useFolio } from '@/state/useFolio'

/**
 * "/app/p/:prepId/chapters": subjects → chapters with confidence.
 * Phase 3 builds this page (add, rename, delete, confidence, prep settings).
 */
export function PrepChapters() {
  const { prepId } = useParams()
  const { data } = useFolio()
  const prep = data.preps.find((p) => p.id === prepId)
  if (!prep) return <PrepMissing />

  const subjects = data.subjects.filter((s) => s.prepId === prep.id)

  return (
    <>
      <PageHeader title="Chapters" eyebrow={prep.name} showWeek={false} />
      {subjects.length === 0 ? (
        <p className="py-10 text-sm text-muted-foreground">
          No subjects yet. Adding subjects and chapters comes in the next step.
        </p>
      ) : (
        subjects.map((s) => (
          <section key={s.id} className="border-b border-border py-8">
            <h2 className="font-display text-2xl font-semibold">{s.name}</h2>
            <ul className="mt-3 divide-y divide-border text-sm">
              {data.chapters
                .filter((c) => c.subjectId === s.id)
                .map((c) => <li key={c.id} className="py-3">{c.name}</li>)}
            </ul>
          </section>
        ))
      )}
    </>
  )
}
