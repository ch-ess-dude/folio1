import { Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { ConfidenceFilter, HistoryFilters as Filters, RangeFilter } from '@/lib/history'
import { useFolio } from '@/state/useFolio'

const RANGES: [RangeFilter, string][] = [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['all', 'All time']]
const CONFIDENCES: [ConfidenceFilter, string][] = [
  ['all', 'All'], ['weak', 'Weak (1–2)'], ['okay', 'Okay (3)'], ['strong', 'Strong (4–5)'],
]

/** A row of pill buttons where exactly one is selected (aria-pressed for screen readers). */
function Chips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: [T, string][]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={cn(
            'min-h-11 rounded-full border px-3.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            value === v
              ? 'border-primary/50 bg-accent text-accent-foreground'
              : 'border-border text-muted-foreground hover:border-input hover:text-foreground',
          )}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

/**
 * F4: search + subject (+ prep on the Overview) + range + confidence.
 * `scopePrepId` set = we're inside one prep, so its subjects are offered
 * and there's no prep picker.
 */
export function HistoryFilters({
  filters,
  onChange,
  scopePrepId,
}: {
  filters: Filters
  onChange: (patch: Partial<Filters>) => void
  scopePrepId?: string
}) {
  const { data } = useFolio()
  const prepForSubjects = scopePrepId ?? (filters.prepId !== 'all' ? filters.prepId : undefined)
  const subjects = prepForSubjects
    ? data.subjects.filter((s) => s.prepId === prepForSubjects).sort((a, b) => a.createdAt - b.createdAt)
    : []

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor="history-search" className="sr-only">Search sessions</label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id="history-search"
            type="search"
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            placeholder="Search chapter, subject or note"
            className="pl-9"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onChange({ search: '' })}
              aria-label="Clear search"
              className="absolute top-0 right-0 inline-flex size-11 items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {!scopePrepId && (
          <Select value={filters.prepId} onValueChange={(prepId) => onChange({ prepId, subjectId: 'all' })}>
            <SelectTrigger aria-label="Filter by prep" className="w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="all">All preps</SelectItem>
              {data.preps.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
        )}

        {subjects.length > 0 && (
          <Select value={filters.subjectId} onValueChange={(subjectId) => onChange({ subjectId })}>
            <SelectTrigger aria-label="Filter by subject" className="w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="all">All subjects</SelectItem>
              {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <Chips label="Date range" options={RANGES} value={filters.range} onChange={(range) => onChange({ range })} />
        <Chips label="Confidence" options={CONFIDENCES} value={filters.confidence} onChange={(confidence) => onChange({ confidence })} />
      </div>
    </div>
  )
}
