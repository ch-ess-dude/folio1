import { Bar, BarChart, Cell, ReferenceLine, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { formatDuration } from '@/lib/stats'
import { formatShort } from '@/lib/dates'
import type { DayBar } from '@/lib/stats'

const config = { minutes: { label: 'Minutes', color: 'var(--chart-1)' } } satisfies ChartConfig

/**
 * F5 chart 1: minutes per day for the last 7 days, oldest → today.
 * Today's bar is amber, the others muted; the dashed line is the daily target.
 */
export function DailyChart({ days, dailyGoalHours }: { days: DayBar[]; dailyGoalHours: number }) {
  const target = dailyGoalHours * 60
  const top = Math.max(target, ...days.map((d) => d.minutes))
  const summary =
    'Minutes studied per day, last 7 days: ' +
    days.map((d) => `${d.label} ${d.minutes}`).join(', ') +
    `. Daily target ${target} minutes.`

  return (
    <figure aria-label={summary} className="min-w-0">
      <figcaption className="mb-4 text-sm text-muted-foreground">Minutes per day</figcaption>
      <ChartContainer config={config} className="aspect-auto h-52 w-full">
        <BarChart data={days} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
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
              const d = payload[0].payload as DayBar
              return (
                <div className="rounded-md border border-border bg-surface-raised px-3 py-2 text-xs shadow-sm">
                  <p className="text-muted-foreground">{formatShort(d.date)}</p>
                  <p className="font-mono tabular-nums">{formatDuration(d.minutes)}</p>
                </div>
              )
            }}
          />
          <Bar dataKey="minutes" radius={[3, 3, 0, 0]} maxBarSize={36} isAnimationActive={false}>
            {days.map((d) => (
              <Cell key={d.date} fill={d.isToday ? 'var(--primary)' : 'var(--chart-2)'} fillOpacity={d.isToday ? 1 : 0.55} />
            ))}
          </Bar>
          <ReferenceLine
            y={target}
            stroke="var(--muted-foreground)"
            strokeDasharray="4 4"
            strokeOpacity={0.7}
            ifOverflow="extendDomain"
          />
        </BarChart>
      </ChartContainer>
      <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        <span aria-hidden="true" className="inline-block w-5 border-t border-dashed border-muted-foreground" />
        daily target, <span className="font-mono tabular-nums">{target}</span> min
      </p>
    </figure>
  )
}
