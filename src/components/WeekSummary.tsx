import { useState, type FormEvent } from 'react'
import { Check, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DailyChart } from '@/components/dashboard/DailyChart'
import { SubjectChart } from '@/components/dashboard/SubjectChart'
import { ProgressRail } from '@/components/ProgressRail'
import { dailyMinutes, subjectMinutes, toHours, weakestSubject, weekStats } from '@/lib/stats'
import { validatePrep } from '@/lib/validate'
import { useFolio } from '@/state/useFolio'
import type { Prep } from '@/types'

/**
 * F5: a prep's week at a glance (the last 7 days including today):
 * hours vs the weekly goal (editable inline), a progress rail, sessions,
 * confidence, active days, the weakest subject and the two charts.
 */
export function WeekSummary({ prep }: { prep: Prep }) {
  const { data } = useFolio()
  const stats = weekStats(data, prep.id)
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

      {weakest && (
        <p className="mt-6 max-w-[60ch] text-sm">
          <span className="text-muted-foreground">Weakest subject · </span>
          {weakest.reason}
        </p>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <DailyChart days={dailyMinutes(data.entries, prep.id)} dailyGoalHours={prep.dailyGoalHours} />
        <SubjectChart rows={subjectMinutes(data, prep.id)} />
      </div>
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

/** "h of 21 h (3 h/day)": tap the daily target to change it; Enter saves, Esc cancels. */
function GoalEditor({ prep }: { prep: Prep }) {
  const { getData, updatePrep } = useFolio()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(String(prep.dailyGoalHours))
  const [error, setError] = useState<string>()
  const weekly = prep.dailyGoalHours * 7

  function save(e: FormEvent) {
    e.preventDefault()
    const r = validatePrep(prep.name, value, getData(), prep.id)
    if (r.errors.dailyGoalHours) {
      setError(r.errors.dailyGoalHours)
      return
    }
    updatePrep(prep.id, { dailyGoalHours: Number(value) })
    setEditing(false)
    toast(`Daily target set to ${Number(value)} h.`)
  }

  if (!editing) {
    return (
      <span className="text-muted-foreground">
        h of <span className="font-mono tabular-nums text-foreground">{weekly % 1 ? weekly.toFixed(1) : weekly}</span> h{' '}
        <button
          type="button"
          onClick={() => { setValue(String(prep.dailyGoalHours)); setError(undefined); setEditing(true) }}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-1 text-sm underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Daily target ${prep.dailyGoalHours} hours. Change it`}
        >
          <span>
            (<span className="font-mono tabular-nums">{prep.dailyGoalHours}</span> h/day)
          </span>
          <Pencil className="size-3" aria-hidden="true" />
        </button>
      </span>
    )
  }

  return (
    <form onSubmit={save} noValidate className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <label htmlFor="goal-input">h this week · daily target</label>
      <Input
        id="goal-input"
        autoFocus
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => { setValue(e.target.value); setError(undefined) }}
        onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setEditing(false) } }}
        className="w-20 font-mono tabular-nums"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'goal-error' : undefined}
      />
      <span>h/day</span>
      <Button type="submit" size="icon" variant="outline" aria-label="Save daily target">
        <Check aria-hidden="true" />
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
      {error && <p id="goal-error" className="basis-full text-warn">{error}</p>}
    </form>
  )
}
