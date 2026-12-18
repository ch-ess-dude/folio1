import { Link, NavLink, useParams } from 'react-router'
import { Play, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useStartSession } from './session/useStartSession'
import { cn } from '@/lib/utils'
import { minutesThisWeek, toHours } from '@/lib/stats'
import { liveTasks, openCount } from '@/lib/tasks'
import { useFolio } from '@/state/useFolio'
import { StorageInfo } from './StorageInfo'
import { ClearAllDialog } from './ClearAllDialog'
import { LoadSampleButton } from './LoadSampleButton'
import { StreakLine } from './StreakLine'

/**
 * The app's navigation: Overview, one entry per prep, "+ New prep", and the
 * storage line. The prep you're inside expands to show its Dashboard and
 * Chapters links. Used in a fixed column on desktop and in a Sheet on mobile.
 * onNavigate lets the mobile Sheet close itself when a link is clicked.
 */
export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { data } = useFolio()
  const { prepId } = useParams()
  const startSession = useStartSession()
  const openTasks = openCount(liveTasks(data))

  // A nav link: a small amber dot marks where you are (no coloured side stripes).
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'group flex min-h-11 items-center gap-3 rounded-md px-3 text-sm transition-colors',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
    )
  const dot = (isActive: boolean) => (
    <span
      aria-hidden="true"
      className={cn(
        'size-1.5 shrink-0 rounded-full transition-colors',
        isActive ? 'bg-primary' : 'bg-transparent group-hover:bg-border',
      )}
    />
  )

  return (
    <div className="flex h-full flex-col px-3 py-6">
      <Link
        to="/"
        onClick={onNavigate}
        className="mb-8 self-start rounded-md px-3 font-display text-2xl font-semibold tracking-[0.18em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        FOLIO
      </Link>

      <nav aria-label="Main" className="flex-1 overflow-y-auto">
        <NavLink to="/app" end onClick={onNavigate} className={linkClass}>
          {({ isActive }) => (
            <>
              {dot(isActive)}
              Overview
            </>
          )}
        </NavLink>
        <NavLink to="/app/todo" onClick={onNavigate} className={linkClass}>
          {({ isActive }) => (
            <>
              {dot(isActive)}
              <span className="flex-1">To-do</span>
              {openTasks > 0 && (
                <span className="font-mono text-xs tabular-nums text-muted-foreground" aria-label={`${openTasks} to do`}>
                  {openTasks}
                </span>
              )}
            </>
          )}
        </NavLink>

        <p className="mt-8 mb-2 px-3 text-xs uppercase tracking-[0.16em] text-muted-foreground">Preps</p>
        <ul className="space-y-0.5">
          {data.preps.map((prep) => {
            const inside = prep.id === prepId
            return (
              <li key={prep.id}>
                <NavLink to={`/app/p/${prep.id}`} end onClick={onNavigate} className={linkClass}>
                  {({ isActive }) => (
                    <>
                      {dot(isActive)}
                      <span className={cn('min-w-0 flex-1 truncate', inside && 'text-foreground')}>
                        {prep.name}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {toHours(minutesThisWeek(data.entries, prep.id))} h
                      </span>
                    </>
                  )}
                </NavLink>
                {inside && (
                  <ul className="mb-2 ml-[1.3rem] border-l border-border pl-2">
                    <li>
                      <NavLink to={`/app/p/${prep.id}`} end onClick={onNavigate} className={linkClass}>
                        Dashboard
                      </NavLink>
                    </li>
                    <li>
                      <NavLink to={`/app/p/${prep.id}/chapters`} onClick={onNavigate} className={linkClass}>
                        Chapters
                      </NavLink>
                    </li>
                  </ul>
                )}
              </li>
            )
          })}
        </ul>

        <NavLink to="/app/new" onClick={onNavigate} className={linkClass}>
          {({ isActive }) => (
            <>
              <Plus aria-hidden="true" className={cn('size-3.5', isActive && 'text-primary')} />
              New prep
            </>
          )}
        </NavLink>
      </nav>

      <StreakLine className="mx-3 mt-6" />

      {data.preps.length > 0 && (
        <Button
          className="mx-3 mt-6"
          onClick={() => {
            onNavigate?.() // close the mobile menu first
            startSession(prepId ? { prepId } : {})
          }}
        >
          <Play aria-hidden="true" className="fill-current" /> Start session
        </Button>
      )}

      <div className="mt-6 border-t border-border px-3 pt-4 text-xs text-muted-foreground">
        <p className="flex items-center gap-1">
          <span>Educational demo · Your data is stored only in this browser.</span>
          <StorageInfo />
        </p>
        {data.preps.length > 0 ? (
          <ClearAllDialog />
        ) : (
          <LoadSampleButton className="-ml-4 h-11 px-4 text-xs" onDone={onNavigate} />
        )}
      </div>
    </div>
  )
}
