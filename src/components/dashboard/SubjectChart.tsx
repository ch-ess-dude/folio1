import { Bar, BarChart, LabelList, XAxis, YAxis } from 'recharts'
import { ChartContainer, type ChartConfig } from '@/components/ui/chart'
import { toHours } from '@/lib/stats'

const config = { minutes: { label: 'Minutes', color: 'var(--chart-2)' } } satisfies ChartConfig

/** F5 chart 2: hours per subject this week (or on the selected day), as horizontal bars, most first, value at the end. */
export function SubjectChart({
  rows,
  caption = 'Hours by subject · this week',
  emptyText = 'No sessions in the last 7 days.',
}: {
  rows: { id: string; name: string; minutes: number }[]
  caption?: string
  emptyText?: string
}) {
  if (rows.length === 0) {
    return (
      <figure className="min-w-0">
        <figcaption className="mb-4 text-sm text-muted-foreground">{caption}</figcaption>
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      </figure>
    )
  }
  const summary = `${caption}: ` + rows.map((r) => `${r.name} ${toHours(r.minutes)} hours`).join(', ')
  const data = rows.map((r) => ({ ...r, hours: toHours(r.minutes) }))

  return (
    <figure aria-label={summary} className="min-w-0">
      <figcaption className="mb-4 text-sm text-muted-foreground">{caption}</figcaption>
      <ChartContainer config={config} className="aspect-auto w-full" style={{ height: rows.length * 44 + 8 }}>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 48, left: 0, bottom: 0 }} barCategoryGap={10}>
          <XAxis type="number" hide domain={[0, 'dataMax']} />
          <YAxis
            type="category"
            dataKey="name"
            tickLine={false}
            axisLine={false}
            width={112}
            tick={{ fill: 'var(--foreground)', fontSize: 13 }}
          />
          <Bar dataKey="minutes" fill="var(--chart-2)" radius={3} isAnimationActive={false}>
            <LabelList
              dataKey="hours"
              position="right"
              offset={8}
              formatter={(v) => `${v} h`}
              className="fill-muted-foreground font-mono text-xs"
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </figure>
  )
}
