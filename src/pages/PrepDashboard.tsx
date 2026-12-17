import { useState } from 'react'
import { useParams } from 'react-router'
import { PenLine, Play } from 'lucide-react'
import { useStartSession } from '@/components/session/useStartSession'
import { Button } from '@/components/ui/button'
import { AlertsPanel } from '@/components/AlertsPanel'
import { HistoryList } from '@/components/history/HistoryList'
import { LogSessionDialog } from '@/components/log/LogSessionDialog'
import { ExamCountdown } from '@/components/ExamCountdown'
import { PageHeader } from '@/components/PageHeader'
import { PrepMissing } from '@/components/PrepMissing'
import { WeekSummary } from '@/components/WeekSummary'
import { useFolio } from '@/state/useFolio'
import type { Entry } from '@/types'

/**
 * "/app/p/:prepId": one prep's dashboard: alerts, this week, and history.
 * "Log past session" and the history's edit buttons share one dialog.
 */
export function PrepDashboard() {
  const { prepId } = useParams()
  const { data } = useFolio()
  const startSession = useStartSession()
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
        meta={<ExamCountdown prep={prep} />}
        actions={
          <>
            {/* on phones the sticky bottom button does this, so it's shown once */}
            <Button className="hidden lg:inline-flex" onClick={() => startSession({ prepId: prep.id })}>
              <Play aria-hidden="true" className="fill-current" /> Start session
            </Button>
            <Button variant="outline" onClick={openLog}>
              <PenLine aria-hidden="true" /> Log past session
            </Button>
          </>
        }
      />
      <AlertsPanel prepId={prep.id} />
      <WeekSummary prep={prep} />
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
