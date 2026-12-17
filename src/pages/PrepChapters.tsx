import { useState } from 'react'
import { useParams } from 'react-router'
import { AddItemInput } from '@/components/AddItemInput'
import { PageHeader } from '@/components/PageHeader'
import { PrepMissing } from '@/components/PrepMissing'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { PrepSettings } from '@/components/chapters/PrepSettings'
import { SubjectSection, type ChapterSort } from '@/components/chapters/SubjectSection'
import { validateSubject } from '@/lib/validate'
import { useFolio } from '@/state/useFolio'

/**
 * "/app/p/:prepId/chapters": every subject and chapter in a prep, with
 * confidence, time studied and "last studied". Add, rename, rate, delete.
 */
export function PrepChapters() {
  const { prepId } = useParams()
  const { data, getData, addSubject } = useFolio()
  const [sort, setSort] = useState<ChapterSort>('entered')

  const prep = data.preps.find((p) => p.id === prepId)
  if (!prep) return <PrepMissing />

  const subjects = data.subjects
    .filter((s) => s.prepId === prep.id)
    .sort((a, b) => a.createdAt - b.createdAt)

  function handleAddSubject(name: string): string | undefined {
    const r = validateSubject(name, prep!.id, getData())
    if (!r.ok) return r.errors.name
    addSubject(prep!.id, name)
    return undefined
  }

  return (
    <>
      <PageHeader
        title="Chapters"
        eyebrow={prep.name}
        showWeek={false}
        actions={
          <ToggleGroup
            type="single"
            spacing={0}
            variant="outline"
            value={sort}
            onValueChange={(v) => v && setSort(v as ChapterSort)}
            aria-label="Sort chapters"
          >
            {(
              [
                ['entered', 'As entered'],
                ['weakest', 'Weakest first'],
              ] as const
            ).map(([value, label]) => (
              <ToggleGroupItem
                key={value}
                value={value}
                className="h-11 border-input px-4 text-muted-foreground data-[state=on]:bg-accent data-[state=on]:text-accent-foreground"
              >
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        }
      />

      {subjects.length === 0 && (
        <p className="pt-10 text-sm text-muted-foreground">No subjects yet. Add your first one below.</p>
      )}
      {subjects.map((s) => <SubjectSection key={s.id} subject={s} sort={sort} />)}

      <section aria-labelledby="add-subject" className="border-b border-border py-8">
        <h2 id="add-subject" className="text-sm font-medium">Add a subject</h2>
        <div className="mt-3 max-w-[480px]">
          <AddItemInput label="New subject name" placeholder="e.g. Physics" maxLength={40} onAdd={handleAddSubject} />
        </div>
      </section>

      <PrepSettings key={prep.id} prep={prep} />
    </>
  )
}
