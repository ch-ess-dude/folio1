import { Bar, BarChart, Cell, XAxis, YAxis } from 'recharts'
import { ChartContainer, type ChartConfig } from '@/components/ui/chart'
import type { DayBar } from '@/lib/stats'
import { DayAxis } from './DayAxis'
import type { Prep } from '@/types'

/**
 * The Overview's "Minutes per day": 7 bars, oldest → today, each split into
 * one coloured block per prep (--chart-1…5). Tap a bar or its day label
 * to see that day; the selected day gets an outline.
 */
export function StackedDailyChart({
  days,
  preps,
  selected,
  onSelect,
}: {
  days: DayBar[]
  preps: { prep: Prep; colour: string }[]
  selected: string | null
  onSelect: (date: string | null) => void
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
        <span className="text-sm text-muted-foreground">Minutes per day, by prep · tap a day for details</span>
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
      <ChartContainer config={config} className="aspect-auto h-52 w-full">
        <BarChart data={rows} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <XAxis dataKey="label" hide />
          <YAxis domain={[0, Math.ceil(top / 30) * 30]} tickLine={false} axisLine={false} width={36} className="font-mono" tickCount={4} />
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
              className="cursor-pointer"
              onClick={(_, idx) => onSelect(rows[idx].date === selected ? null : rows[idx].date)}
            >
              {rows.map((d) => (
                <Cell key={d.date} stroke={d.date === selected ? 'var(--foreground)' : 'none'} strokeWidth={2} />
              ))}
            </Bar>
          ))}
        </BarChart>
      </ChartContainer>
      <DayAxis days={days} selected={selected} onSelect={onSelect} />
    </figure>
  )
}
