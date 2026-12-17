import { cn } from '@/lib/utils'

/**
 * The focus timer's ring: a hairline track with an amber arc on top.
 * The arc is one SVG circle whose dash is as long as the circumference;
 * shifting the dash (stroke-dashoffset) shows `progress` (0–1) of it.
 */
export function TimerRing({
  progress,
  paused,
  children,
  className,
}: {
  progress: number
  paused?: boolean
  children?: React.ReactNode // the time, shown in the middle
  className?: string
}) {
  const size = 280
  const stroke = 3
  const r = (size - stroke) / 2
  const circumference = 2 * Math.PI * r

  return (
    <div className={cn('relative aspect-square w-full max-w-[280px]', className)}>
      <svg viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
          className={cn(
            'motion-safe:transition-[stroke-dashoffset,opacity] motion-safe:duration-1000 motion-safe:ease-linear',
            paused && 'opacity-40',
          )}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  )
}
