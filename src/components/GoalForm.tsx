import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { WEEK_ORDER, WEEKDAY_SHORT, dayGoals, fmtHours, hasCustomDays, validateDayGoals } from '@/lib/goals'
import { cn } from '@/lib/utils'
import { validatePrep } from '@/lib/validate'
import { useFolio } from '@/state/useFolio'
import type { Prep } from '@/types'

type Mode = 'same' | 'days'

/**
 * Set a prep's study target: the same every day, or different per weekday
 * (lighter on school or practice days, 0 for a rest day). The weekly target
 * is the 7 days added up. Used in the dashboard popover and in Prep settings.
 */
export function GoalForm({ prep, idPrefix, onDone }: { prep: Prep; idPrefix: string; onDone?: () => void }) {
  const { getData, updatePrep } = useFolio()
  const [mode, setMode] = useState<Mode>(hasCustomDays(prep) ? 'days' : 'same')
  const [daily, setDaily] = useState(String(prep.dailyGoalHours))
  const [days, setDays] = useState<string[]>(dayGoals(prep).map(String))
  const [errors, setErrors] = useState<Record<string, string>>({})

  const weekly =
    mode === 'same'
      ? (Number(daily) || 0) * 7
      : days.reduce((sum, v) => sum + (Number(v) || 0), 0)

  function switchMode(next: Mode) {
    // carry the current value across, so switching never loses what you typed
    if (next === 'days' && mode === 'same' && Number(daily) > 0) setDays(Array(7).fill(daily))
    setMode(next)
    setErrors({})
  }

  function save(e: FormEvent) {
    e.preventDefault()
    if (mode === 'same') {
      const problem = validatePrep(prep.name, daily, getData(), prep.id).errors.dailyGoalHours
      if (problem) return setErrors({ daily: problem })
      updatePrep(prep.id, { dailyGoalHours: Number(daily), dayGoals: undefined })
      toast(`Target set to ${fmtHours(Number(daily))} h a day (${fmtHours(Number(daily) * 7)} h a week).`)
    } else {
      const problems = validateDayGoals(days)
      if (Object.keys(problems).length) return setErrors(problems)
      const values = days.map(Number)
      // keep dailyGoalHours as the rounded average, so it still makes sense on its own
      const avg = Math.min(12, Math.max(0.5, Math.round((weekly / 7) * 2) / 2))
      updatePrep(prep.id, { dailyGoalHours: avg, dayGoals: values })
      toast(`Targets saved: ${fmtHours(weekly)} h a week.`)
    }
    setErrors({})
    onDone?.()
  }

  const tab = (value: Mode, label: string) => (
    <button
      type="button"
      role="radio"
      aria-checked={mode === value}
      onClick={() => switchMode(value)}
      className={cn(
        'h-11 flex-1 rounded-md px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        mode === value ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {label}
    </button>
  )

  return (
    <form onSubmit={save} noValidate className="grid gap-4">
      <div role="radiogroup" aria-label="Target type" className="flex gap-1 rounded-lg border border-border p-1">
        {tab('same', 'Same every day')}
        {tab('days', 'Different by day')}
      </div>

      {mode === 'same' ? (
        <div className="grid gap-1">
          <label htmlFor={`${idPrefix}-daily`} className="text-sm font-medium">Hours a day</label>
          <div className="flex items-center gap-3">
            <Input
              id={`${idPrefix}-daily`}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={daily}
              onChange={(e) => { setDaily(e.target.value); setErrors({}) }}
              aria-invalid={errors.daily ? true : undefined}
              aria-describedby={errors.daily ? `${idPrefix}-daily-error` : undefined}
              className="w-20 font-mono tabular-nums"
            />
            <span className="text-sm text-muted-foreground">h/day</span>
          </div>
          {errors.daily && <p id={`${idPrefix}-daily-error`} className="text-sm text-warn">{errors.daily}</p>}
        </div>
      ) : (
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Hours each day</legend>
          <p className="-mt-1 mb-1 text-xs text-muted-foreground">Lighter on school or practice days. 0 = rest day.</p>
          <div className="grid grid-cols-7 gap-1.5">
            {WEEK_ORDER.map((day) => (
              <div key={day} className="grid justify-items-center gap-1">
                <label htmlFor={`${idPrefix}-day-${day}`} className="text-xs text-muted-foreground">
                  {WEEKDAY_SHORT[day]}
                </label>
                <Input
                  id={`${idPrefix}-day-${day}`}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={days[day]}
                  onChange={(e) => {
                    const v = e.target.value
                    setDays((d) => d.map((x, i) => (i === day ? v : x)))
                    setErrors({})
                  }}
                  aria-invalid={errors[day] ? true : undefined}
                  className="h-11 w-full min-w-0 px-1 text-center font-mono tabular-nums"
                />
              </div>
            ))}
          </div>
          {(Object.keys(errors).some((k) => k !== 'all') || errors.all) && (
            <p className="text-sm text-warn" role="alert">
              {errors.all ?? 'Each day takes 0–12 hours, in half hours (e.g. 1.5).'}
            </p>
          )}
        </fieldset>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          = <span className="font-mono tabular-nums text-foreground">{fmtHours(weekly)}</span> h a week
        </p>
        <Button type="submit" variant="outline">Save target</Button>
      </div>
    </form>
  )
}
