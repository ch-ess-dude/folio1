import { toHours } from '@/lib/stats'

/**
 * F5: a prep's week at a glance. Phase 2 shows real hours vs the weekly goal.
 * Phase 5 adds the progress colours, inline goal editing, sessions,
 * confidence, active days, the weakest subject and the two charts.
 */
export function WeekSummary({ minutes, dailyGoalHours }: { minutes: number; dailyGoalHours: number }) {
  const weeklyGoal = dailyGoalHours * 7
  const pct = Math.min(100, (minutes / 60 / weeklyGoal) * 100)

  return (
    <section aria-labelledby="week-title" className="border-b border-border py-10">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="week-title" className="font-display text-2xl font-semibold">This week</h2>
        <p className="text-xs uppercase tracking-widest text-muted-foreground">Last 7 days</p>
      </div>

      {/* The hours figure sits inside a sentence, not as a standalone "hero metric". */}
      <p className="mt-6 flex flex-wrap items-baseline gap-x-3">
        <span className="font-display text-6xl font-medium leading-none tabular-nums">{toHours(minutes)}</span>
        <span className="text-muted-foreground">
          h of <span className="font-mono tabular-nums text-foreground">{weeklyGoal}</span> h{' '}
          <span className="text-sm">
            (<span className="font-mono tabular-nums">{dailyGoalHours}</span> h/day)
          </span>
        </span>
      </p>

      {/* thin rail; the fill grows with transform: scaleX (cheaper than animating width) */}
      <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div
          className="h-full origin-left bg-primary motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-[var(--ease-out-expo)]"
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>
    </section>
  )
}
