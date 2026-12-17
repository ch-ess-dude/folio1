import { CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react'
import { getAlerts, type AlertTone } from '@/lib/alerts'
import { cn } from '@/lib/utils'
import { useFolio } from '@/state/useFolio'

// a different SHAPE per tone, not just a colour, so it reads without colour vision (WCAG 1.4.1)
const ICON: Record<AlertTone, { Icon: LucideIcon; colour: string }> = {
  warn: { Icon: TriangleAlert, colour: 'text-warn' },
  info: { Icon: Info, colour: 'text-muted-foreground' },
  good: { Icon: CircleCheck, colour: 'text-good' },
}
const TONE_LABEL: Record<AlertTone, string> = { warn: 'Needs attention', info: 'Note', good: 'Good news' }

/**
 * F6: smart alerts (at most 3, most important first), from lib/alerts.ts.
 * They're recalculated on every render, so they change straight away when you
 * add or delete a session or change the goal.
 * aria-live="polite" means screen readers announce changes without interrupting.
 */
export function AlertsPanel({ prepId }: { prepId: string | null }) {
  const { data } = useFolio()
  const alerts = getAlerts(data, prepId)

  return (
    <section aria-labelledby="alerts-title" className="border-b border-border py-6">
      <h2 id="alerts-title" className="sr-only">Alerts</h2>
      <ul aria-live="polite" className="divide-y divide-border">
        {alerts.length === 0 && (
          <li className="py-2 text-sm text-muted-foreground">Nothing needs your attention right now.</li>
        )}
        {alerts.map((a) => {
          const { Icon, colour } = ICON[a.tone]
          return (
          <li
            key={a.id}
            className="flex items-start gap-3 py-2.5 text-sm motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300"
          >
            <Icon aria-hidden="true" className={cn('mt-0.5 size-4 shrink-0', colour)} />
            <span className="sr-only">{TONE_LABEL[a.tone]}: </span>
            <span className="max-w-[70ch]">{a.text}</span>
          </li>
          )
        })}
      </ul>
    </section>
  )
}
