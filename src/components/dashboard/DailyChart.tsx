import { Bar, Cell, ComposedChart, Scatter, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { formatShort } from '@/lib/dates'
import { goalForDate, hasCustomDays } from '@/lib/goals'
import { formatDuration, type DayBar } from '@/lib/stats'
import type { Prep } from '@/types'

const config = { minutes: { label: 'Minutes', color: 'var(--chart-1)' } } satisfies ChartConfig

/** A short dashed line across a bar at that day's target (nothing on a rest day). */
function TargetMark(props: { cx?: number; cy?: number; payload?: { target: number } }) {
  const { cx, cy, payload } = props
  if (cx === undefined || cy === undefined || !payload?.target) return null
  return (
    <line
      x1={cx - 20}
      x2={cx + 20}
      y1={cy}
      y2={cy}
      stroke="var(--foreground)"
      strokeOpacity={0.55}
      strokeWidth={1.5}
      strokeDasharray="4 3"
    />
  )
}

/**
 * F5 chart 1: minutes per day for the last 7 days, oldest → today.
 * Today's bar is amber, the others muted. The dashed mark on each bar is
 * that day's target (targets can differ by weekday).
 */
export function DailyChart({ days, prep }: { days: DayBar[]; prep: Prep }) {
  const rows = days.map((d) => ({ ...d, target: goalForDate(prep, d.date) * 60 }))
  const top = Math.max(60, ...rows.map((d) => Math.max(d.target, d.minutes)))
  const custom = hasCustomDays(prep)
  const summary =
    'Minutes studied per day, last 7 days, with the target for each day: ' +
    rows.map((d) => `${d.label} ${d.minutes} of ${d.target}`).join(', ') + '.'

  return (
    <figure aria-label={summary} className="min-w-0">
      <figcaption className="mb-4 text-sm text-muted-foreground">Minutes per day</figcaption>
      <ChartContainer config={config} className="aspect-auto h-52 w-full">
        <ComposedChart data={rows} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} className="font-mono" />
          <YAxis
            domain={[0, Math.ceil(top / 30) * 30]}
            tickLine={false}
            axisLine={false}
            width={36}
            className="font-mono"
            tickCount={4}
          />
          <ChartTooltip
            cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const d = payload[0].payload as DayBar & { target: number }
              return (
                <div className="rounded-md border border-border bg-surface-raised px-3 py-2 text-xs shadow-sm">
                  <p className="text-muted-foreground">{formatShort(d.date)}</p>
                  <p className="font-mono tabular-nums">{formatDuration(d.minutes)}</p>
                  <p className="text-muted-foreground">
                    target {d.target ? <span className="font-mono tabular-nums">{formatDuration(d.target)}</span> : 'rest day'}
                  </p>
                </div>
              )
            }}
          />
          <Bar dataKey="minutes" radius={[3, 3, 0, 0]} maxBarSize={36} isAnimationActive={false}>
            {rows.map((d) => (
              <Cell key={d.date} fill={d.isToday ? 'var(--primary)' : 'var(--chart-2)'} fillOpacity={d.isToday ? 1 : 0.55} />
            ))}
          </Bar>
          <Scatter dataKey="target" shape={TargetMark} isAnimationActive={false} legendType="none" />
        </ComposedChart>
      </ChartContainer>
      <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        <span aria-hidden="true" className="inline-block w-5 border-t border-dashed border-muted-foreground" />
        {custom ? (
          'each day’s target'
        ) : (
          <>daily target, <span className="font-mono tabular-nums">{rows[0]?.target ?? 0}</span> min</>
        )}
      </p>
    </figure>
  )
}
