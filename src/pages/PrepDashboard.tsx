import { useParams } from 'react-router'
import { AlertsPanel } from '@/components/AlertsPanel'
import { HistoryList } from '@/components/HistoryList'
import { PageHeader } from '@/components/PageHeader'
import { PrepMissing } from '@/components/PrepMissing'
import { WeekSummary } from '@/components/WeekSummary'
import { minutesThisWeek } from '@/lib/stats'
import { useFolio } from '@/state/useFolio'

/**
 * "/app/p/:prepId": one prep's dashboard.
 * Phase 2: layout with real hours and goal. Phases 4–5 add logging, history,
 * charts and alerts.
 */
export function PrepDashboard() {
  const { prepId } = useParams()
  const { data } = useFolio()
  const prep = data.preps.find((p) => p.id === prepId)
  if (!prep) return <PrepMissing />

  return (
    <>
      <PageHeader title={prep.name} />
      <AlertsPanel />
      <WeekSummary minutes={minutesThisWeek(data.entries, prep.id)} dailyGoalHours={prep.dailyGoalHours} />
      <HistoryList />
    </>
  )
}
