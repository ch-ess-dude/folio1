import { getAlerts, type AlertTone } from '@/lib/alerts'
import { cn } from '@/lib/utils'
import { useFolio } from '@/state/useFolio'

const DOT: Record<AlertTone, string> = {
  warn: 'bg-warn',
  info: 'bg-muted-foreground',
  good: 'bg-good',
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
        {alerts.map((a) => (
          <li
            key={a.id}
            className="flex items-start gap-3 py-2.5 text-sm motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300"
          >
            <span aria-hidden="true" className={cn('mt-1.5 size-2 shrink-0 rounded-full', DOT[a.tone])} />
            <span className="sr-only">{TONE_LABEL[a.tone]}: </span>
            <span className="max-w-[70ch]">{a.text}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
