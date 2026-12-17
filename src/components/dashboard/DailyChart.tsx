import { Bar, Cell, ComposedChart, Scatter, XAxis, YAxis } from 'recharts'
import { ChartContainer, type ChartConfig } from '@/components/ui/chart'
import { goalForDate, hasCustomDays } from '@/lib/goals'
import type { DayBar } from '@/lib/stats'
import type { Prep } from '@/types'
import { DayAxis } from './DayAxis'

const config = { minutes: { label: 'Minutes', color: 'var(--chart-1)' } } satisfies ChartConfig

/** A short dashed line across a bar at that day's target (nothing on a rest day). */
function TargetMark(props: { cx?: number; cy?: number; payload?: { target: number } }) {
  const { cx, cy, payload } = props
  if (cx === undefined || cy === undefined || !payload?.target) return null
  return (
    <line x1={cx - 20} x2={cx + 20} y1={cy} y2={cy} stroke="var(--foreground)" strokeOpacity={0.6} strokeWidth={1.5} strokeDasharray="4 3" />
  )
}

/**
 * F5 chart 1: minutes per day for the last 7 days, oldest → today.
 * Today's bar is amber, the others solid brown (5.4:1 contrast). The dashed
 * mark is each day's target. Tap a bar or its day label to see that day.
 */
export function DailyChart({
  days,
  prep,
  selected,
  onSelect,
}: {
  days: DayBar[]
  prep: Prep
  selected: string | null
  onSelect: (date: string | null) => void
}) {
  const rows = days.map((d) => ({ ...d, target: goalForDate(prep, d.date) * 60 }))
  const top = Math.max(60, ...rows.map((d) => Math.max(d.target, d.minutes)))
  const summary =
    'Minutes studied per day, last 7 days, with the target for each day: ' +
    rows.map((d) => `${d.label} ${d.minutes} of ${d.target}`).join(', ') + '.'

  return (
    <figure aria-label={summary} className="min-w-0">
      <figcaption className="mb-4 text-sm text-muted-foreground">Minutes per day · tap a day for details</figcaption>
      <ChartContainer config={config} className="aspect-auto h-48 w-full">
        <ComposedChart data={rows} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          {/* the day labels are the buttons below the chart (DayAxis) */}
          <XAxis dataKey="label" hide />
          <YAxis domain={[0, Math.ceil(top / 30) * 30]} tickLine={false} axisLine={false} width={36} className="font-mono" tickCount={4} />
          <Bar
            dataKey="minutes"
            radius={[3, 3, 0, 0]}
            maxBarSize={36}
            isAnimationActive={false}
            className="cursor-pointer"
            onClick={(_, i) => onSelect(rows[i].date === selected ? null : rows[i].date)}
          >
            {rows.map((d) => (
              <Cell
                key={d.date}
                fill={d.isToday ? 'var(--primary)' : 'var(--chart-2)'}
                // the selected day gets an outline, so no bar ever loses contrast
                stroke={d.date === selected ? 'var(--foreground)' : 'none'}
                strokeWidth={2}
              />
            ))}
          </Bar>
          <Scatter dataKey="target" shape={TargetMark} isAnimationActive={false} legendType="none" />
        </ComposedChart>
      </ChartContainer>
      <DayAxis days={days} selected={selected} onSelect={onSelect} />
      <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        <span aria-hidden="true" className="inline-block w-5 border-t border-dashed border-muted-foreground" />
        {hasCustomDays(prep) ? (
          'each day’s target'
        ) : (
          <>daily target, <span className="font-mono tabular-nums">{rows[0]?.target ?? 0}</span> min</>
        )}
      </p>
    </figure>
  )
}
