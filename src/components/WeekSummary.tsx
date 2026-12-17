import { useState } from 'react'
import { Pencil, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useStartSession } from '@/components/session/useStartSession'
import { DayDetail } from '@/components/dashboard/DayDetail'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { GoalForm } from '@/components/GoalForm'
import { DailyChart } from '@/components/dashboard/DailyChart'
import { SubjectChart } from '@/components/dashboard/SubjectChart'
import { ProgressRail } from '@/components/ProgressRail'
import { dailyMinutes, subjectMinutes, toHours, weakestSubject, weekStats } from '@/lib/stats'
import { describeGoals, fmtHours, goalForDate, weeklyGoalHours } from '@/lib/goals'
import { formatDay } from '@/lib/dates'
import { useFolio } from '@/state/useFolio'
import type { Prep } from '@/types'

/**
 * F5: a prep's week at a glance (the last 7 days including today):
 * hours vs the weekly goal (editable inline), a progress rail, sessions,
 * confidence, active days, the weakest subject and the two charts.
 * Tapping a day on the daily chart switches the subject chart to that day
 * and lists its sessions; tapping it again goes back to the week.
 */
export function WeekSummary({ prep }: { prep: Prep }) {
  const { data } = useFolio()
  const startSession = useStartSession()
  const stats = weekStats(data, prep.id)
  const days = dailyMinutes(data.entries, prep.id)
  // the day tapped on the chart (null = the whole week); ignored once it leaves the 7-day window
  const [selected, setSelected] = useState<string | null>(null)
  const day = days.some((d) => d.date === selected) ? selected : null
  const weakest = weakestSubject(data, prep.id)
  const met = stats.percent >= 100

  return (
    <section aria-labelledby="week-title" className="border-b border-border py-10">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="week-title" className="font-display text-2xl font-semibold">This week</h2>
        <p className="text-xs uppercase tracking-widest text-muted-foreground">Last 7 days</p>
      </div>

      {/* The hours figure sits inside a sentence, not as a standalone "hero metric". */}
      <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-2">
        <span className="font-display text-6xl font-medium leading-none">{toHours(stats.minutes)}</span>
        <GoalEditor prep={prep} />
      </div>

      <div className="mt-5 flex items-center gap-4">
        <ProgressRail percent={stats.percent} label="Progress towards this week’s goal" className="flex-1" />
        <span className="shrink-0 text-sm">
          <span className="font-mono tabular-nums">{stats.percent}%</span>
          {met && (
            <span key="met" className="ml-2 inline-block text-good motion-safe:animate-[goal-pulse_300ms_var(--ease-out-quart)]">
              Goal met
            </span>
          )}
        </span>
      </div>

      {/* the supporting numbers, in one quiet line */}
      <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm">
        <Stat label="Sessions" value={String(stats.sessions)} />
        <Stat label="Avg confidence" value={stats.avgConfidence === null ? '–' : stats.avgConfidence.toFixed(1)} hint="weighted by minutes" />
        <Stat label="Active days" value={`${stats.activeDays}/7`} />
      </dl>

      {/* the weakest subject is one of the brief's four must-haves, so it gets real weight */}
      {weakest && (
        <div className="mt-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-t border-border pt-6">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Weakest subject</p>
            <p className="mt-1 font-display text-3xl font-semibold leading-tight break-words">{weakest.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Average confidence <span className="font-mono tabular-nums text-foreground">{weakest.confidence.toFixed(1)}</span>{' '}
              across <span className="font-mono tabular-nums">{weakest.sessions}</span> {weakest.sessions === 1 ? 'session' : 'sessions'}
            </p>
          </div>
          <Button variant="outline" onClick={() => startSession({ prepId: prep.id, subjectId: weakest.subjectId })}>
            <Play aria-hidden="true" /> Revise {weakest.name}
          </Button>
        </div>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <DailyChart days={days} prep={prep} selected={day} onSelect={setSelected} />
        <SubjectChart
          rows={subjectMinutes(data, prep.id, undefined, day ?? undefined)}
          caption={day ? `Hours by subject · ${formatDay(day)}` : undefined}
          emptyText={day ? 'Nothing logged on this day.' : undefined}
        />
      </div>

      {day && (
        <DayDetail
          date={day}
          entries={data.entries.filter((e) => e.prepId === prep.id && e.date === day)}
          targetMinutes={goalForDate(prep, day) * 60}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  )
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground" title={hint}>{label}</dt>
      <dd className="mt-0.5 font-mono text-base tabular-nums">{value}</dd>
    </div>
  )
}

/** "h of 22.5 h (2.5 h on weekdays · 5 h at weekends) ✎": click to change the targets. */
function GoalEditor({ prep }: { prep: Prep }) {
  const [open, setOpen] = useState(false)
  return (
    <span className="text-muted-foreground">
      h of <span className="font-mono tabular-nums text-foreground">{fmtHours(weeklyGoalHours(prep))}</span> h{' '}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-1 text-left text-sm underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Study target: ${describeGoals(prep)}. Change it`}
        >
          <span>({describeGoals(prep)})</span>
          <Pencil className="size-3 shrink-0" aria-hidden="true" />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[min(22rem,calc(100vw-2rem))]">
          <GoalForm prep={prep} idPrefix="dash" onDone={() => setOpen(false)} />
        </PopoverContent>
      </Popover>
    </span>
  )
}
