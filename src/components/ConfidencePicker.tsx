import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { CONFIDENCE_LABELS, CONFIDENCE_LEVELS, toConfidence } from '@/lib/confidence'
import { cn } from '@/lib/utils'
import type { Confidence } from '@/types'

/**
 * The 1–5 confidence control (a shadcn ToggleGroup: arrow keys move between
 * the five segments). The word for the chosen level shows underneath.
 * Clicking the selected segment again clears it (value → null), which the
 * onboarding wizard uses for "not started yet".
 */
export function ConfidencePicker({
  value,
  onChange,
  id,
  label,
  invalid,
  describedBy,
  className,
}: {
  value: Confidence | null
  onChange: (value: Confidence | null) => void
  id?: string
  label: string // accessible name, e.g. "Confidence in Rotational motion"
  invalid?: boolean
  describedBy?: string
  className?: string
}) {
  return (
    <div className={cn('w-full max-w-[280px]', className)}>
      <ToggleGroup
        id={id}
        type="single"
        spacing={0}
        variant="outline"
        value={value ? String(value) : ''}
        onValueChange={(v) => onChange(toConfidence(v))}
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={cn('w-full rounded-md', invalid && '[&>button]:border-destructive')}
      >
        {CONFIDENCE_LEVELS.map((level) => (
          <ToggleGroupItem
            key={level}
            value={String(level)}
            aria-label={`${level}: ${CONFIDENCE_LABELS[level]}`}
            className={cn(
              'h-11 min-w-0 flex-1 border-input font-mono tabular-nums text-muted-foreground',
              'hover:bg-accent hover:text-foreground',
              'data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground',
            )}
          >
            {level}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p className="mt-1.5 h-4 text-xs text-muted-foreground" aria-hidden="true">
        {value ? CONFIDENCE_LABELS[value] : 'Not rated'}
      </p>
    </div>
  )
}
