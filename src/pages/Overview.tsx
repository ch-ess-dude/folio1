import { Link } from 'react-router'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/PageHeader'
import { minutesThisWeek, toHours } from '@/lib/stats'
import { useFolio } from '@/state/useFolio'

/**
 * "/app": the overall dashboard across every prep.
 * Phase 2: the empty state and a simple per-prep list.
 * Phase 7 adds the stacked chart, cross-prep alerts and full history.
 */
export function Overview() {
  const { data } = useFolio()

  if (data.preps.length === 0) {
    return (
      <>
        <PageHeader title="Overview" showWeek={false} />
        <section className="py-16">
          <p className="max-w-[48ch] font-display text-2xl leading-snug">
            Nothing to track yet. Create your first prep: one for each exam you’re studying for.
          </p>
          <Button asChild className="mt-6">
            <Link to="/app/new"><Plus aria-hidden="true" /> New prep</Link>
          </Button>
        </section>
      </>
    )
  }

  const total = minutesThisWeek(data.entries)

  return (
    <>
      <PageHeader title="Overview" />
      <section aria-labelledby="all-week" className="border-b border-border py-10">
        <h2 id="all-week" className="sr-only">All preps this week</h2>
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-display text-6xl font-medium leading-none tabular-nums">{toHours(total)}</span>
          <span className="text-muted-foreground">
            h across <span className="font-mono tabular-nums text-foreground">{data.preps.length}</span>{' '}
            {data.preps.length === 1 ? 'prep' : 'preps'}
          </span>
        </p>
      </section>

      <section aria-labelledby="split" className="py-10">
        <h2 id="split" className="font-display text-2xl font-semibold">By prep</h2>
        <ul className="mt-4 divide-y divide-border border-y border-border">
          {data.preps.map((prep) => {
            const minutes = minutesThisWeek(data.entries, prep.id)
            const goal = prep.dailyGoalHours * 7
            const pct = Math.min(100, (minutes / 60 / goal) * 100)
            return (
              <li key={prep.id}>
                <Link
                  to={`/app/p/${prep.id}`}
                  className="grid gap-2 py-4 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:grid-cols-[1fr_auto] sm:items-center sm:gap-6"
                >
                  <span className="font-medium">{prep.name}</span>
                  <span className="text-sm text-muted-foreground">
                    <span className="font-mono tabular-nums text-foreground">{toHours(minutes)}</span> of{' '}
                    <span className="font-mono tabular-nums">{goal}</span> h
                  </span>
                  <span className="h-1 overflow-hidden rounded-full bg-muted sm:col-span-2" aria-hidden="true">
                    <span className="block h-full origin-left bg-primary" style={{ transform: `scaleX(${pct / 100})` }} />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
