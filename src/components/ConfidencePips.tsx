import { CONFIDENCE_LABELS, CONFIDENCE_LEVELS } from '@/lib/confidence'
import { cn } from '@/lib/utils'
import type { Confidence } from '@/types'

/**
 * Five small dots showing a confidence level (read-only). Filled dots are
 * amber; weak ratings (1–2) tint toward the warning colour. The word
 * ("Shaky") is shown too, so the colour isn't the only signal.
 */
export function ConfidencePips({
  value,
  showLabel = true,
  className,
}: {
  value: Confidence | null
  showLabel?: boolean
  className?: string
}) {
  const weak = value !== null && value <= 2
  const text = value ? `${value} of 5, ${CONFIDENCE_LABELS[value]}` : 'Not rated'

  return (
    <span className={cn('inline-flex items-center gap-2', className)} role="img" aria-label={`Confidence: ${text}`}>
      <span className="inline-flex gap-1" aria-hidden="true">
        {CONFIDENCE_LEVELS.map((level) => (
          <span
            key={level}
            className={cn(
              'size-1.5 rounded-full',
              value !== null && level <= value ? (weak ? 'bg-warn' : 'bg-primary') : 'bg-border',
            )}
          />
        ))}
      </span>
      {showLabel && (
        <span aria-hidden="true" className={cn('text-xs', weak ? 'text-warn' : 'text-muted-foreground')}>
          {value ? CONFIDENCE_LABELS[value] : 'Not rated'}
        </span>
      )}
    </span>
  )
}
