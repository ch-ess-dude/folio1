/**
 * F2 + F3 + F4: saved sessions, grouped by day, newest first.
 * Phase 3 renders real entries; Phase 4 adds the search, filters, edit and delete.
 */
export function HistoryList() {
  return (
    <section aria-labelledby="history-title" className="border-t border-border py-10 lg:border-t-0">
      <h2 id="history-title" className="font-display text-2xl font-semibold">History</h2>
      {/* Empty state (copy from SPEC F2). The "Load sample data" button comes with sample.ts. */}
      <p className="mt-3 text-sm text-muted-foreground">
        Nothing logged yet. Your first session goes here.
      </p>
    </section>
  )
}
