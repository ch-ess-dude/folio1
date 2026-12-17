import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ExamDateForm } from '@/components/ExamDateForm'
import { COUNTDOWN_WARN_DAYS, countdownLabel, daysUntil } from '@/lib/countdown'
import { formatShort } from '@/lib/dates'
import { cn } from '@/lib/utils'
import type { Prep } from '@/types'

/**
 * Optional feature: the exam countdown in a prep's header.
 * "37 days to the exam", in warm red at 14 days or fewer. Click it to change
 * the date; with no date set, it offers "Add exam date".
 */
export function ExamCountdown({ prep }: { prep: Prep }) {
  const [open, setOpen] = useState(false)
  const days = prep.examDate ? daysUntil(prep.examDate) : null
  const close = days !== null && days >= 0 && days <= COUNTDOWN_WARN_DAYS

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          '-ml-2 inline-flex min-h-11 flex-wrap items-center gap-x-2 rounded-md px-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          prep.examDate ? (close ? 'text-warn' : 'text-foreground') : 'text-muted-foreground hover:text-foreground',
        )}
        aria-label={prep.examDate ? `${countdownLabel(prep.examDate)}, ${formatShort(prep.examDate)}. Change the exam date` : 'Add an exam date'}
      >
        <CalendarDays className="size-4" aria-hidden="true" />
        {prep.examDate ? (
          <>
            <span>
              {days !== null && days > 1 ? (
                <><span className="font-mono tabular-nums">{days}</span> days to the exam</>
              ) : (
                countdownLabel(prep.examDate)
              )}
            </span>
            <span className="text-muted-foreground">· {formatShort(prep.examDate)}</span>
          </>
        ) : (
          <span className="underline decoration-border underline-offset-4">Add exam date</span>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto">
        <ExamDateForm prep={prep} idPrefix="header" onDone={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  )
}
