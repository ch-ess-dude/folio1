import { Flame } from 'lucide-react'
import { getStreak } from '@/lib/streak'
import { cn } from '@/lib/utils'
import { useFolio } from '@/state/useFolio'

/**
 * Optional feature: the revision streak, days in a row with at least one
 * session in any prep. Lives in the sidebar. If today has nothing yet, the
 * streak still stands, with a nudge to keep it going.
 */
export function StreakLine({ className }: { className?: string }) {
  const { data } = useFolio()
  if (data.entries.length === 0) return null
  const { current, longest, studiedToday } = getStreak(data.entries)

  return (
    <div className={cn('text-sm', className)} aria-live="polite">
      <p className="flex items-center gap-2">
        <Flame
          aria-hidden="true"
          className={cn('size-4', current > 0 ? 'text-primary' : 'text-muted-foreground')}
        />
        {current > 0 ? (
          <span>
            <span className="font-mono tabular-nums">{current}</span>-day streak
          </span>
        ) : (
          <span className="text-muted-foreground">No streak right now</span>
        )}
        {longest > current && (
          <span className="text-xs text-muted-foreground">
            · best <span className="font-mono tabular-nums">{longest}</span>
          </span>
        )}
      </p>
      {!studiedToday && (
        <p className="mt-1 pl-6 text-xs text-muted-foreground">
          {current > 0 ? 'Log a session today to keep it going.' : 'One session today starts a new one.'}
        </p>
      )}
    </div>
  )
}
