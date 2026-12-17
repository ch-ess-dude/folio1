import { useState } from 'react'
import { useParams } from 'react-router'
import { PenLine } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AlertsPanel } from '@/components/AlertsPanel'
import { HistoryList } from '@/components/history/HistoryList'
import { LogSessionDialog } from '@/components/log/LogSessionDialog'
import { PageHeader } from '@/components/PageHeader'
import { PrepMissing } from '@/components/PrepMissing'
import { WeekSummary } from '@/components/WeekSummary'
import { minutesThisWeek } from '@/lib/stats'
import { useFolio } from '@/state/useFolio'
import type { Entry } from '@/types'

/**
 * "/app/p/:prepId": one prep's dashboard: alerts, this week, and history.
 * "Log past session" and the history's edit buttons share one dialog.
 * Phase 5 fills in the charts, weakest subject and alerts.
 */
export function PrepDashboard() {
  const { prepId } = useParams()
  const { data } = useFolio()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Entry>()
  const [highlightId, setHighlightId] = useState<string>()

  const prep = data.preps.find((p) => p.id === prepId)
  if (!prep) return <PrepMissing />

  function openLog() {
    setEditing(undefined)
    setDialogOpen(true)
  }
  function openEdit(entry: Entry) {
    setEditing(entry)
    setDialogOpen(true)
  }

  return (
    <>
      <PageHeader
        title={prep.name}
        actions={
          <Button variant="outline" onClick={openLog}>
            <PenLine aria-hidden="true" /> Log past session
          </Button>
        }
      />
      <AlertsPanel />
      <WeekSummary minutes={minutesThisWeek(data.entries, prep.id)} dailyGoalHours={prep.dailyGoalHours} />
      <HistoryList scopePrepId={prep.id} highlightId={highlightId} onEdit={openEdit} onLog={openLog} />

      <LogSessionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        fixedPrepId={prep.id}
        editing={editing}
        onSaved={(id) => {
          // re-key the highlight so the flash replays even for the same row
          setHighlightId(undefined)
          requestAnimationFrame(() => setHighlightId(id))
          setTimeout(() => setHighlightId((h) => (h === id ? undefined : h)), 2000)
        }}
      />
    </>
  )
}
