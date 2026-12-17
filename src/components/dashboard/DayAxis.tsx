import type { KeyboardEvent } from 'react'
import { formatShort } from '@/lib/dates'
import { formatDuration, type DayBar } from '@/lib/stats'
import { cn } from '@/lib/utils'

/** The chart's plot area starts after the 36px y-axis and ends 4px from the right edge. */
export const PLOT_INSET = 'pl-9 pr-1'

/**
 * The day labels under a daily chart, as real buttons lined up with the bars.
 * Tap a day to see just that day; tap it again to go back to the week.
 * Real buttons (not SVG) give 44px touch targets, keyboard access (Tab, and
 * ←/→ to move between days) and labels for screen readers.
 */
export function DayAxis({
  days,
  selected,
  onSelect,
}: {
  days: DayBar[]
  selected: string | null
  onSelect: (date: string | null) => void
}) {
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    const buttons = [...e.currentTarget.querySelectorAll('button')]
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
    buttons[(i + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length]?.focus()
    e.preventDefault()
  }

  return (
    <div role="group" aria-label="Pick a day to see it in detail" onKeyDown={onKeyDown} className={cn('grid grid-cols-7 gap-1', PLOT_INSET)}>
      {days.map((d) => {
        const on = d.date === selected
        return (
          <button
            key={d.date}
            type="button"
            aria-pressed={on}
            aria-label={`${formatShort(d.date)}${d.isToday ? ' (today)' : ''}: ${d.minutes ? formatDuration(d.minutes) : 'nothing logged'}`}
            onClick={() => onSelect(on ? null : d.date)}
            className={cn(
              'h-11 min-w-0 rounded-md font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              on
                ? 'bg-accent text-accent-foreground'
                : d.isToday
                  ? 'text-foreground hover:bg-muted'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            {d.label}
          </button>
        )
      })}
    </div>
  )
}
