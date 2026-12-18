import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Pause, Play, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { TimerRing } from '@/components/session/TimerRing'
import { WrapUp } from '@/components/session/WrapUp'
import { SessionTasks } from '@/components/tasks/SessionTasks'
import { elapsedMs, end, formatClock, pause, resume, ringProgress } from '@/lib/timer'
import { cn } from '@/lib/utils'
import { useFolio } from '@/state/useFolio'

const TARGETS: [number | null, string][] = [[25, '25'], [45, '45'], [60, '60'], [90, '90'], [null, 'Open']]

/**
 * "/focus": the focus timer (SPEC 4.7). No sidebar, nothing else on screen.
 * While a session runs, AppLayout sends every /app page here (the "lock").
 * The time is worked out from the stored start time on every update, so a
 * refresh, a hidden tab or a sleeping laptop can't make it drift.
 */
export function Focus() {
  const { data, session, setSession } = useFolio()
  const navigate = useNavigate()
  const [now, setNow] = useState(() => Date.now())
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  // Re-read the clock 4× a second, and straight away when the tab becomes visible again.
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const id = setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])

  const ms = session ? elapsedMs(session, now) : 0
  const clock = formatClock(ms)

  // Show the time in the tab title, so it's visible from other tabs.
  useEffect(() => {
    if (!session || session.endedAt) return
    const before = document.title
    document.title = `${session.pausedAt ? 'Paused' : clock} · Folio`
    return () => { document.title = before }
  }, [session, clock])

  if (!session) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5 text-center">
        <h1 className="font-display text-4xl font-semibold">No session running</h1>
        <p className="text-muted-foreground">Start one from any prep, or from the sidebar.</p>
        <Button asChild variant="outline"><Link to="/app">Back to Folio</Link></Button>
      </div>
    )
  }

  const prep = data.preps.find((p) => p.id === session.prepId)
  const subject = data.subjects.find((s) => s.id === session.subjectId)
  const chapter = data.chapters.find((c) => c.id === session.chapterId)
  const paused = session.pausedAt !== null
  const reached = session.targetMinutes !== null && ms >= session.targetMinutes * 60_000

  function discard() {
    const back = session?.returnTo || '/app'
    setSession(null)
    setConfirmDiscard(false)
    toast('Session discarded. Nothing was saved.')
    navigate(back)
  }

  const startedLabel = new Date(session.startedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

  return (
    <div className="mx-auto flex min-h-dvh max-w-[960px] flex-col px-5 py-8 sm:px-8 lg:py-14">
      <header className="motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
          {prep?.name ?? '—'} · {subject?.name ?? '—'}
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold leading-tight text-balance break-words sm:text-5xl">
          {chapter?.name ?? 'Unknown chapter'}
        </h1>
      </header>

      <main className="mt-10 flex-1 lg:mt-16">
        {session.endedAt ? (
          <WrapUp session={session} onDiscard={() => setConfirmDiscard(true)} />
        ) : (
          <div className="grid items-start gap-10 lg:grid-cols-[auto_1fr] lg:gap-20">
            {/* the ring with the time inside */}
            <TimerRing progress={ringProgress(ms, session.targetMinutes)} paused={paused} className="mx-auto lg:mx-0">
              <span
                role="timer"
                aria-live="off"
                aria-label={`Time studied ${clock}`}
                className={cn('font-mono text-5xl tabular-nums transition-opacity', paused && 'opacity-50')}
              >
                {clock}
              </span>
              <span className="mt-2 text-sm text-muted-foreground" aria-live="polite">
                {paused ? 'Paused' : reached ? 'Target reached' : session.targetMinutes ? `of ${session.targetMinutes} min` : 'Open session'}
              </span>
            </TimerRing>

            {/* controls; they fade in just after the ring (SPEC 7.3) */}
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:delay-150 motion-safe:fill-mode-backwards motion-safe:duration-500">
              <div className="flex flex-wrap gap-3">
                {paused ? (
                  <Button size="lg" variant="outline" onClick={() => setSession(resume(session, Date.now()))}>
                    <Play aria-hidden="true" /> Resume
                  </Button>
                ) : (
                  <Button size="lg" variant="outline" onClick={() => setSession(pause(session, Date.now()))}>
                    <Pause aria-hidden="true" /> Pause
                  </Button>
                )}
                <Button size="lg" onClick={() => setSession(end(session, Date.now()))}>
                  <Square aria-hidden="true" className="size-3.5 fill-current" /> End session
                </Button>
              </div>

              <div>
                <p className="mb-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">Target</p>
                <div role="group" aria-label="Target minutes" className="flex flex-wrap gap-2">
                  {TARGETS.map(([value, text]) => (
                    <button
                      key={text}
                      type="button"
                      aria-pressed={session.targetMinutes === value}
                      onClick={() => setSession({ ...session, targetMinutes: value })}
                      className={cn(
                        'inline-flex h-11 min-w-12 items-center justify-center rounded-full border px-3.5 font-mono text-sm tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        session.targetMinutes === value
                          ? 'border-primary/50 bg-accent text-accent-foreground'
                          : 'border-border text-muted-foreground hover:border-input hover:text-foreground',
                      )}
                    >
                      {text}
                    </button>
                  ))}
                </div>
              </div>

              <SessionTasks session={session} chapterName={chapter?.name ?? 'this chapter'} />

              <p className="text-sm text-muted-foreground">
                Started <span className="font-mono tabular-nums text-foreground">{startedLabel}</span>. The rest of
                Folio is locked until you end this session. It keeps time even if you close the tab.
              </p>

              <button
                type="button"
                onClick={() => setConfirmDiscard(true)}
                className="min-h-11 text-sm text-muted-foreground underline-offset-4 hover:text-destructive hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Discard session
              </button>
            </div>
          </div>
        )}
      </main>

      <Dialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Discard this session?</DialogTitle>
            <DialogDescription>
              <span className="font-mono tabular-nums">{clock}</span> of study won’t be saved.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmDiscard(false)}>Keep going</Button>
            <Button className="bg-destructive text-primary-foreground hover:bg-destructive/90" onClick={discard}>
              Discard
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
