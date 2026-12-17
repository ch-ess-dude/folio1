import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, PenLine, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AlertsPanel } from '@/components/AlertsPanel'
import { DayDetail } from '@/components/dashboard/DayDetail'
import { StackedDailyChart } from '@/components/dashboard/StackedDailyChart'
import { HistoryList } from '@/components/history/HistoryList'
import { LoadSampleButton } from '@/components/LoadSampleButton'
import { LogSessionDialog } from '@/components/log/LogSessionDialog'
import { PageHeader } from '@/components/PageHeader'
import { ProgressRail } from '@/components/ProgressRail'
import { dailyMinutes, overallStats, toHours } from '@/lib/stats'
import { getStreak } from '@/lib/streak'
import { goalForDate } from '@/lib/goals'
import { useFolio } from '@/state/useFolio'
import type { Entry } from '@/types'

/**
 * "/app": the overall dashboard across every prep (SPEC 4.6):
 * alerts from all preps, total hours this week, a row per prep with its own
 * progress, minutes per day stacked by prep, and the full history.
 */
export function Overview() {
  const { data } = useFolio()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Entry>()
  const [highlightId, setHighlightId] = useState<string>()
  // the day tapped on the chart (null = the whole week)
  const [selected, setSelected] = useState<string | null>(null)

  if (data.preps.length === 0) {
    return (
      <>
        <PageHeader title="Overview" showWeek={false} />
        <section className="py-16">
          <p className="max-w-[48ch] font-display text-2xl leading-snug">
            Nothing to track yet. Create your first prep: one for each exam you’re studying for.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button asChild>
              <Link to="/app/new"><Plus aria-hidden="true" /> New prep</Link>
            </Button>
            <LoadSampleButton variant="ghost" label="or load sample data" />
          </div>
        </section>
      </>
    )
  }

  const o = overallStats(data)
  const days = dailyMinutes(data.entries, null)
  const day = days.some((d) => d.date === selected) ? selected : null
  const streak = getStreak(data.entries)
  const n = data.preps.length

  function openLog() {
    setEditing(undefined)
    setDialogOpen(true)
  }

  return (
    <>
      <PageHeader
        title="Overview"
        actions={
          <Button variant="outline" onClick={openLog}>
            <PenLine aria-hidden="true" /> Log past session
          </Button>
        }
      />

      {/* null = every prep; each alert starts with its prep's name */}
      <AlertsPanel prepId={null} />

      <section aria-labelledby="all-week" className="border-b border-border py-10">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="all-week" className="font-display text-2xl font-semibold">All preps</h2>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Last 7 days</p>
        </div>

        <p className="mt-6 flex flex-wrap items-baseline gap-x-3">
          <span className="font-display text-6xl font-medium leading-none">{toHours(o.minutes)}</span>
          <span className="text-muted-foreground">
            h across <span className="font-mono tabular-nums text-foreground">{n}</span> {n === 1 ? 'prep' : 'preps'}
          </span>
        </p>

        <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Sessions</dt>
            <dd className="mt-0.5 font-mono text-base tabular-nums">{o.sessions}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Avg confidence</dt>
            <dd className="mt-0.5 font-mono text-base tabular-nums">{o.avgConfidence === null ? '–' : o.avgConfidence.toFixed(1)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Active days</dt>
            <dd className="mt-0.5 font-mono text-base tabular-nums">{o.activeDays}/7</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Streak</dt>
            <dd className="mt-0.5 font-mono text-base tabular-nums">
              {streak.current} {streak.current === 1 ? 'day' : 'days'}
              {streak.longest > streak.current && (
                <span className="ml-2 font-sans text-xs text-muted-foreground">best {streak.longest}</span>
              )}
            </dd>
          </div>
        </dl>

        {/* split by prep: one open row each, not cards */}
        <h3 className="mt-10 text-sm text-muted-foreground">By prep</h3>
        <ul className="mt-2 divide-y divide-border border-y border-border">
          {o.preps.map(({ prep, colour, minutes, weeklyGoalHours, percent }) => (
            <li key={prep.id}>
              <Link
                to={`/app/p/${prep.id}`}
                className="group grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:grid-cols-[auto_minmax(8rem,14rem)_1fr_auto_auto] sm:gap-x-5"
              >
                <span aria-hidden="true" className="size-2.5 rounded-sm" style={{ background: colour }} />
                <span className="truncate font-medium transition-colors group-hover:text-primary">{prep.name}</span>
                <span className="col-span-3 col-start-1 row-start-2 sm:col-span-1 sm:col-start-auto sm:row-start-auto">
                  <ProgressRail percent={percent} thin label={`${prep.name}: progress towards its weekly goal`} />
                </span>
                <span className="text-right text-sm text-muted-foreground">
                  <span className="font-mono tabular-nums text-foreground">{toHours(minutes)}</span> of{' '}
                  <span className="font-mono tabular-nums">{weeklyGoalHours % 1 ? weeklyGoalHours.toFixed(1) : weeklyGoalHours}</span> h
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="hidden size-4 text-muted-foreground transition-[color,transform] group-hover:translate-x-0.5 group-hover:text-primary sm:block"
                />
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-10">
          <StackedDailyChart days={days} preps={o.preps} selected={day} onSelect={setSelected} />
        </div>

        {day && (
          <DayDetail
            date={day}
            entries={data.entries.filter((e) => e.date === day)}
            targetMinutes={data.preps.reduce((sum, p) => sum + goalForDate(p, day) * 60, 0)}
            showPrep
            onClose={() => setSelected(null)}
          />
        )}
      </section>

      <HistoryList
        highlightId={highlightId}
        onEdit={(entry) => { setEditing(entry); setDialogOpen(true) }}
        onLog={openLog}
      />

      <LogSessionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSaved={(id) => {
          setHighlightId(undefined)
          requestAnimationFrame(() => setHighlightId(id))
          setTimeout(() => setHighlightId((h) => (h === id ? undefined : h)), 2000)
        }}
      />
    </>
  )
}
