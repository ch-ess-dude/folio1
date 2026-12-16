/**
 * F6: smart alerts. Phase 5 fills this from lib/alerts.ts (at most 3 rows).
 * aria-live="polite" means screen readers announce alerts when they change,
 * without interrupting the user.
 */
export function AlertsPanel() {
  return (
    <section aria-labelledby="alerts-title" className="border-b border-border py-6">
      <h2 id="alerts-title" className="sr-only">Alerts</h2>
      <ul aria-live="polite" className="divide-y divide-border">
        <li className="flex items-center gap-3 py-2 text-sm">
          {/* tone dot: info for now; warn / good arrive with the alert rules */}
          <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-muted-foreground" />
          Log your first session to start getting insights.
        </li>
      </ul>
    </section>
  )
}
