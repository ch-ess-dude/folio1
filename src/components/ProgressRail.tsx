import { cn } from '@/lib/utils'

/**
 * A thin progress rail coloured by progress (SPEC F5): under 50% muted red,
 * 50–99% amber, 100%+ green. The fill grows with transform: scaleX, which is
 * cheaper to animate than width. `percent` can be over 100; the bar stops at full.
 */
export function ProgressRail({
  percent,
  label,
  className,
  thin,
}: {
  percent: number
  label: string
  className?: string
  thin?: boolean
}) {
  const shown = Math.min(100, Math.max(0, percent))
  const colour = percent >= 100 ? 'bg-good' : percent >= 50 ? 'bg-primary' : 'bg-warn'
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={shown}
      aria-valuetext={`${percent}%`}
      className={cn('overflow-hidden rounded-full bg-muted', thin ? 'h-1' : 'h-1.5', className)}
    >
      <div
        className={cn(
          'h-full origin-left motion-safe:transition-[transform,background-color] motion-safe:duration-500 motion-safe:ease-[var(--ease-out-expo)]',
          colour,
        )}
        style={{ transform: `scaleX(${shown / 100})` }}
      />
    </div>
  )
}
