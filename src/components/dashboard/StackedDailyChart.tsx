import { Bar, BarChart, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { formatShort } from '@/lib/dates'
import { formatDuration, type DayBar } from '@/lib/stats'
import type { Prep } from '@/types'

/**
 * The Overview's "Minutes per day": 7 bars, oldest → today, each split into
 * one coloured block per prep (--chart-1…5). Today's label is brighter.
 */
export function StackedDailyChart({
  days,
  preps,
}: {
  days: DayBar[]
  preps: { prep: Prep; colour: string }[]
}) {
  // Recharts wants one flat object per bar: { label: "Mon", p_abc: 45, p_def: 30 }
  const rows = days.map((d) => ({ ...d, ...d.byPrep }))
  const config = Object.fromEntries(preps.map(({ prep, colour }) => [prep.id, { label: prep.name, color: colour }])) satisfies ChartConfig
  const top = Math.max(60, ...days.map((d) => d.minutes))
  const summary =
    'Minutes studied per day across all preps, last 7 days: ' +
    days.map((d) => `${d.label} ${d.minutes}`).join(', ') + '.'

  return (
    <figure aria-label={summary} className="min-w-0">
      <figcaption className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <span className="text-sm text-muted-foreground">Minutes per day, by prep</span>
        {/* legend: a colour swatch per prep */}
        <span className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {preps.map(({ prep, colour }) => (
            <span key={prep.id} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2.5 rounded-sm" style={{ background: colour }} />
              {prep.name}
            </span>
          ))}
        </span>
      </figcaption>
      <ChartContainer config={config} className="aspect-auto h-56 w-full">
        <BarChart data={rows} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            className="font-mono"
            tick={({ x, y, payload, index }) => (
              <text
                x={x}
                y={y}
                dy={12}
                textAnchor="middle"
                className="font-mono text-xs"
                fill={days[index]?.isToday ? 'var(--foreground)' : 'var(--muted-foreground)'}
              >
                {payload.value}
              </text>
            )}
          />
          <YAxis domain={[0, Math.ceil(top / 30) * 30]} tickLine={false} axisLine={false} width={36} className="font-mono" tickCount={4} />
          <ChartTooltip
            cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const d = payload[0].payload as DayBar
              return (
                <div className="rounded-md border border-border bg-surface-raised px-3 py-2 text-xs shadow-sm">
                  <p className="text-muted-foreground">{formatShort(d.date)}</p>
                  {preps.filter(({ prep }) => d.byPrep[prep.id]).map(({ prep, colour }) => (
                    <p key={prep.id} className="mt-1 flex items-center gap-2">
                      <span aria-hidden="true" className="size-2 rounded-sm" style={{ background: colour }} />
                      {prep.name} <span className="ml-auto pl-3 font-mono tabular-nums">{formatDuration(d.byPrep[prep.id])}</span>
                    </p>
                  ))}
                  <p className="mt-1 border-t border-border pt-1 font-mono tabular-nums">{formatDuration(d.minutes)}</p>
                </div>
              )
            }}
          />
          {preps.map(({ prep, colour }, i) => (
            <Bar
              key={prep.id}
              dataKey={prep.id}
              stackId="day"
              fill={colour}
              maxBarSize={40}
              isAnimationActive={false}
              // round only the top block of each stack
              radius={i === preps.length - 1 ? [3, 3, 0, 0] : 0}
            />
          ))}
        </BarChart>
      </ChartContainer>
    </figure>
  )
}
