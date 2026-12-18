import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { AddItemInput } from '@/components/AddItemInput'
import { InlineEditName } from '@/components/InlineEditName'
import { chapterSummary, minutesThisWeek, toHours } from '@/lib/stats'
import { validateChapter, validateSubject } from '@/lib/validate'
import { useFolio } from '@/state/useFolio'
import type { Chapter, Subject } from '@/types'
import { ChapterRow } from './ChapterRow'
import { tasksFor } from '@/lib/tasks'
import { TaskList } from '@/components/tasks/TaskList'
import { useQuickAdd } from '@/components/tasks/QuickAddTask'

export type ChapterSort = 'entered' | 'weakest'

/**
 * Sort chapters. "entered": the order you added them.
 * "weakest": lowest confidence first; unrated chapters last; ties go to the
 * one you studied longest ago (never studied counts as oldest).
 */
export function sortChapters(chapters: Chapter[], sort: ChapterSort, entries: Parameters<typeof chapterSummary>[1]) {
  const byEntered = [...chapters].sort((a, b) => a.createdAt - b.createdAt)
  if (sort === 'entered') return byEntered
  const info = new Map(byEntered.map((c) => [c.id, chapterSummary(c, entries)]))
  return byEntered.sort((a, b) => {
    const ia = info.get(a.id)!
    const ib = info.get(b.id)!
    const ca = ia.confidence ?? 6 // unrated sorts after 5
    const cb = ib.confidence ?? 6
    if (ca !== cb) return ca - cb
    return (ia.lastDate ?? '').localeCompare(ib.lastDate ?? '')
  })
}

/** One subject on the Chapters page: header (rename / delete) + its chapters + "add chapter". */
export function SubjectSection({ subject, sort }: { subject: Subject; sort: ChapterSort }) {
  const { data, getData, renameSubject, deleteSubject, restoreSubject, addChapter } = useFolio()
  const chapters = sortChapters(
    data.chapters.filter((c) => c.subjectId === subject.id),
    sort,
    data.entries,
  )
  const hasSessions = data.entries.some((e) => e.subjectId === subject.id)
  const subjectTasks = tasksFor(data, subject.id, null)
  const quickAdd = useQuickAdd({ prepId: subject.prepId, subjectId: subject.id, chapterId: null }, `the whole of ${subject.name}`)
  const weekMinutes = minutesThisWeek(data.entries.filter((e) => e.subjectId === subject.id))

  function handleDelete() {
    const removed = deleteSubject(subject.id)
    if (!removed) return
    toast(`Deleted ${removed.subject.name}`, {
      duration: 6000,
      action: { label: 'Undo', onClick: () => restoreSubject(removed.subject, removed.chapters) },
    })
  }

  function handleAdd(name: string): string | undefined {
    // getData(), not data: during a multi-line paste, data is a render behind
    const r = validateChapter(name, subject.id, getData())
    if (!r.ok) return r.errors.name
    addChapter(subject.id, name)
    return undefined
  }

  return (
    <section aria-labelledby={`subj-${subject.id}`} className="border-b border-border py-8">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id={`subj-${subject.id}`} className="min-w-0">
          <InlineEditName
            value={subject.name}
            maxLength={40}
            label={`Rename subject ${subject.name}`}
            validate={(name) => validateSubject(name, subject.prepId, data, subject.id).errors.name}
            onSave={(name) => renameSubject(subject.id, name)}
            inputClassName="font-display text-xl"
          >
            <span className="font-display text-2xl font-semibold">{subject.name}</span>
          </InlineEditName>
        </h2>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>
            <span className="font-mono tabular-nums text-foreground">{chapters.length}</span>{' '}
            {chapters.length === 1 ? 'chapter' : 'chapters'} ·{' '}
            <span className="font-mono tabular-nums text-foreground">{toHours(weekMinutes)}</span> h this week
          </span>
          {quickAdd.button}
          {!hasSessions && (
            <button
              type="button"
              onClick={handleDelete}
              aria-label={`Delete subject ${subject.name} and its chapters`}
              className="inline-flex size-11 items-center justify-center rounded-md opacity-70 transition-[color,opacity] hover:text-destructive hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* tasks for the whole subject, e.g. "Make a formula sheet" */}
      {(subjectTasks.length > 0 || quickAdd.open) && (
        <div className="mt-2 mb-3 max-w-[560px]">
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Whole subject</p>
          <TaskList tasks={subjectTasks} collapseDone label={`To do for the whole of ${subject.name}`} />
          {quickAdd.input && <div className="mt-1">{quickAdd.input}</div>}
        </div>
      )}

      {chapters.length > 0 ? (
        <ul className="mt-2 divide-y divide-border border-t border-border">
          {chapters.map((c) => <ChapterRow key={c.id} chapter={c} />)}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">No chapters yet.</p>
      )}

      <div className="mt-4 max-w-[480px]">
        <AddItemInput
          label={`Add a chapter to ${subject.name}`}
          placeholder="Add a chapter (paste a list to add several)"
          maxLength={80}
          onAdd={handleAdd}
        />
      </div>
    </section>
  )
}
