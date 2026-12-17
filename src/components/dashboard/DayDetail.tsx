import { Clock, PenLine, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ConfidencePips } from '@/components/ConfidencePips'
import { formatDay, formatShort } from '@/lib/dates'
import { formatDuration } from '@/lib/stats'
import { useFolio } from '@/state/useFolio'
import type { Entry } from '@/types'

/**
 * What one day looked like, shown when a bar is tapped: total vs the day's
 * target, and that day's sessions. "Back to week" (or tapping the day again)
 * returns to the weekly overview. aria-live announces the change.
 */
export function DayDetail({
  date,
  entries,
  targetMinutes,
  showPrep,
  onClose,
}: {
  date: string
  entries: Entry[] // already limited to this day (and prep, if any)
  targetMinutes?: number
  showPrep?: boolean
  onClose: () => void
}) {
  const { data } = useFolio()
  const total = entries.reduce((sum, e) => sum + e.minutes, 0)
  const name = <T extends { id: string; name: string }>(list: T[], id: string) => list.find((x) => x.id === id)?.name ?? '—'
  const sorted = [...entries].sort((a, b) => b.createdAt - a.createdAt)

  return (
    <div
      aria-live="polite"
      className="mt-8 border-t border-border pt-6 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-300"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-semibold">
            {formatDay(date)}
            {formatDay(date) !== formatShort(date) && (
              <span className="ml-2 font-sans text-sm font-normal text-muted-foreground">{formatShort(date)}</span>
            )}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            <span className="font-mono tabular-nums text-foreground">{total ? formatDuration(total) : '0 m'}</span>
            {targetMinutes !== undefined && (
              <>
                {' '}of{' '}
                {targetMinutes > 0 ? (
                  <span className="font-mono tabular-nums">{formatDuration(targetMinutes)}</span>
                ) : (
                  'a rest day'
                )}
                {targetMinutes > 0 && total >= targetMinutes && <span className="ml-2 text-good">Target met</span>}
              </>
            )}
            {' · '}
            <span className="font-mono tabular-nums">{entries.length}</span> {entries.length === 1 ? 'session' : 'sessions'}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X aria-hidden="true" /> Back to week
        </Button>
      </div>

      {sorted.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">Nothing logged on this day.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border border-y border-border">
          {sorted.map((e) => (
            <li key={e.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-3">
              <div className="min-w-0">
                <p className="break-words">{name(data.chapters, e.chapterId)}</p>
                <p className="text-sm text-muted-foreground">
                  {name(data.subjects, e.subjectId)}
                  {showPrep && <> · {name(data.preps, e.prepId)}</>}
                  {e.note && <> · <span className="italic">{e.note}</span></>}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <ConfidencePips value={e.confidence} showLabel={false} className="hidden sm:flex" />
                <span className="font-mono text-sm tabular-nums">{formatDuration(e.minutes)}</span>
                {e.source === 'timer' ? (
                  <Clock className="size-3.5 text-muted-foreground" aria-label="Timed session" />
                ) : (
                  <PenLine className="size-3.5 text-muted-foreground" aria-label="Logged by hand" />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
