import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { PenLine, Pencil, Timer, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ConfidencePips } from '@/components/ConfidencePips'
import { formatDay } from '@/lib/dates'
import { filterEntries, groupByDay, hasActiveFilters, NO_FILTERS, sortNewestFirst, type HistoryFilters as Filters } from '@/lib/history'
import { formatDuration } from '@/lib/stats'
import { cn } from '@/lib/utils'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useFolio } from '@/state/useFolio'
import type { Entry } from '@/types'
import { HistoryFilters } from './HistoryFilters'

const EXIT_MS = 150 // matches the row's exit animation

/**
 * F2 + F3 + F4: saved sessions, newest first, grouped by day.
 * `scopePrepId` limits it to one prep (prep dashboard); leave it out for all preps (Overview).
 * `highlightId` is the entry that was just added or edited: it flashes briefly.
 */
export function HistoryList({
  scopePrepId,
  highlightId,
  onEdit,
  onLog,
}: {
  scopePrepId?: string
  highlightId?: string
  onEdit: (entry: Entry) => void
  onLog: () => void
}) {
  const { data, deleteEntry, restoreEntry } = useFolio()
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [leaving, setLeaving] = useState<string | null>(null) // row playing its exit animation
  const search = useDebouncedValue(filters.search, 150)

  const scoped = useMemo(
    () => (scopePrepId ? data.entries.filter((e) => e.prepId === scopePrepId) : data.entries),
    [data.entries, scopePrepId],
  )
  const shown = useMemo(
    () => sortNewestFirst(filterEntries(scoped, { ...filters, search }, data)),
    [scoped, filters, search, data],
  )
  const groups = groupByDay(shown)
  const active = hasActiveFilters(filters)

  const nameOf = (list: { id: string; name: string }[], id: string) => list.find((x) => x.id === id)?.name ?? '—'

  function handleDelete(entry: Entry) {
    // let the row shrink and fade first (skipped if the user prefers reduced motion)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setLeaving(entry.id)
    setTimeout(() => {
      setLeaving(null)
      const removed = deleteEntry(entry.id)
      if (!removed) return
      toast('Deleted', {
        duration: 6000,
        action: { label: 'Undo', onClick: () => restoreEntry(removed) },
      })
    }, reduce ? 0 : EXIT_MS)
  }

  return (
    <section aria-labelledby="history-title" className="py-10">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h2 id="history-title" className="font-display text-2xl font-semibold">History</h2>
        {scoped.length > 0 && (
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {active ? (
              <>
                Showing <span className="font-mono tabular-nums text-foreground">{shown.length}</span> of{' '}
                <span className="font-mono tabular-nums">{scoped.length}</span> sessions
                <button
                  type="button"
                  onClick={() => setFilters(NO_FILTERS)}
                  className="ml-3 min-h-11 text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Clear filters
                </button>
              </>
            ) : (
              <>
                <span className="font-mono tabular-nums text-foreground">{scoped.length}</span>{' '}
                {scoped.length === 1 ? 'session' : 'sessions'}
              </>
            )}
          </p>
        )}
      </div>

      {scoped.length === 0 ? (
        // empty state: nothing logged in this scope yet
        <div className="mt-6 border-t border-border pt-6">
          <p className="text-sm text-muted-foreground">Nothing logged yet. Your first session goes here.</p>
          <Button variant="outline" className="mt-4" onClick={onLog}>Log a past session</Button>
        </div>
      ) : (
        <>
          <div className="mt-6">
            <HistoryFilters
              filters={filters}
              onChange={(patch) => setFilters((f) => ({ ...f, ...patch }))}
              scopePrepId={scopePrepId}
            />
          </div>

          {groups.length === 0 ? (
            <p className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
              No sessions match.{' '}
              <button
                type="button"
                onClick={() => setFilters(NO_FILTERS)}
                className="text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Clear filters?
              </button>
            </p>
          ) : (
            <div className="mt-8 space-y-8">
              {groups.map((g) => (
                <section key={g.date} aria-label={formatDay(g.date)}>
                  {/* day header: "Today" / "Mon 14 Dec" and that day's total */}
                  <div className="flex items-baseline justify-between border-b border-border pb-2">
                    <h3 className="font-display text-xl font-semibold">{formatDay(g.date)}</h3>
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">{formatDuration(g.totalMinutes)}</span>
                  </div>
                  <ul className="divide-y divide-border">
                    {g.entries.map((e) => (
                      <li
                        key={e.id}
                        className={cn(
                          '-mx-2 flex items-start gap-3 rounded-md px-2 py-3',
                          'motion-safe:transition-[transform,opacity] motion-safe:duration-150 motion-safe:ease-[var(--ease-out-quart)]',
                          leaving === e.id && 'scale-[0.97] opacity-0',
                          e.id === highlightId && 'row-flash',
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium break-words">{nameOf(data.chapters, e.chapterId)}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {nameOf(data.subjects, e.subjectId)}
                            {!scopePrepId && <> · {nameOf(data.preps, e.prepId)}</>}
                          </p>
                          {e.note && <p className="mt-1 text-xs text-muted-foreground break-words italic">{e.note}</p>}
                          <div className="mt-2 flex items-center gap-3 sm:hidden">
                            <ConfidencePips value={e.confidence} showLabel={false} />
                            <span className="font-mono text-sm tabular-nums">{formatDuration(e.minutes)}</span>
                          </div>
                        </div>

                        <div className="hidden items-center gap-4 pt-0.5 sm:flex">
                          <ConfidencePips value={e.confidence} showLabel={false} />
                          <span className="w-16 text-right font-mono text-sm tabular-nums">{formatDuration(e.minutes)}</span>
                        </div>
                        <span
                          className="hidden pt-1 text-muted-foreground sm:block"
                          title={e.source === 'timer' ? 'Timed with the focus timer' : 'Logged by hand'}
                        >
                          {e.source === 'timer' ? <Timer className="size-3.5" aria-label="Timed" /> : <PenLine className="size-3.5" aria-label="Logged by hand" />}
                        </span>
                        <div className="-my-2 flex shrink-0">
                          <button
                            type="button"
                            onClick={() => onEdit(e)}
                            aria-label={`Edit session: ${nameOf(data.chapters, e.chapterId)}, ${formatDay(g.date)}`}
                            className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(e)}
                            aria-label={`Delete session: ${nameOf(data.chapters, e.chapterId)}, ${formatDay(g.date)}`}
                            className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}
