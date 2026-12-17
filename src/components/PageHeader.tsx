import type { ReactNode } from 'react'
import { formatShort, todayLocal } from '@/lib/dates'

/**
 * The top of every app page: a Cormorant title, the window it describes
 * ("Last 7 days · Wed 16 Dec") and room for action buttons on the right.
 */
export function PageHeader({
  title,
  eyebrow,
  actions,
  meta,
  showWeek = true,
}: {
  title: string
  eyebrow?: string
  actions?: ReactNode
  /** extra line under the title, e.g. the exam countdown */
  meta?: ReactNode
  showWeek?: boolean
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b border-border pt-8 pb-6 lg:pt-12">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-xs uppercase tracking-[0.16em] text-muted-foreground">{eyebrow}</p>
        )}
        <h1 className="font-display text-4xl font-semibold leading-tight text-balance break-words sm:text-5xl">
          {title}
        </h1>
        {showWeek && (
          <p className="mt-2 text-sm text-muted-foreground">
            Last 7 days <span aria-hidden="true">·</span>{' '}
            <time dateTime={todayLocal()} className="font-mono tabular-nums">
              {formatShort(todayLocal())}
            </time>
          </p>
        )}
        {meta && <div className="mt-1">{meta}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}
