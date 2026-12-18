import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ArrowLeft, ChevronRight, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ConfidencePips } from '@/components/ConfidencePips'
import { formatAgo } from '@/lib/dates'
import { chapterSummary } from '@/lib/stats'
import { cn } from '@/lib/utils'
import { validateChapter, validateSubject } from '@/lib/validate'
import { openCount, tasksFor } from '@/lib/tasks'
import { useFolio } from '@/state/useFolio'
import type { StartPick } from './useStartSession'

const TARGETS: [number | null, string][] = [[25, '25'], [45, '45'], [60, '60'], [90, '90'], [null, 'Open']]
type Step = 'prep' | 'subject' | 'chapter' | 'target'

/**
 * F7: "Start session" as a short stepped dialog:
 * which prep → which subject → which chapter → target → Start.
 * Steps already known (from the page you're on) are skipped.
 */
export function StartSessionDialog({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial: StartPick
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {/* rendered only while open, so it starts fresh each time */}
        {open && <Steps initial={initial} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function firstStep(p: StartPick): Step {
  if (!p.prepId) return 'prep'
  if (!p.subjectId) return 'subject'
  if (!p.chapterId) return 'chapter'
  return 'target'
}

function Steps({ initial, onClose }: { initial: StartPick; onClose: () => void }) {
  const { data, getData, addSubject, addChapter, setSession } = useFolio()
  const navigate = useNavigate()
  const location = useLocation()

  // with only one prep there's nothing to choose
  const onlyPrep = data.preps.length === 1 ? data.preps[0].id : undefined
  const [pick, setPick] = useState<StartPick>({ ...initial, prepId: initial.prepId ?? onlyPrep })
  const [step, setStep] = useState<Step>(firstStep({ ...initial, prepId: initial.prepId ?? onlyPrep }))
  const [target, setTarget] = useState<number | null>(45)
  const startedAt = useRef(step) // the first step shown has no Back button

  const prep = data.preps.find((p) => p.id === pick.prepId)
  const subject = data.subjects.find((s) => s.id === pick.subjectId)
  const chapter = data.chapters.find((c) => c.id === pick.chapterId)

  const back = () => {
    if (step === 'target') setStep('chapter')
    else if (step === 'chapter') setStep('subject')
    else if (step === 'subject') setStep('prep')
  }

  function start() {
    if (!pick.prepId || !pick.subjectId || !pick.chapterId) return
    setSession({
      prepId: pick.prepId,
      subjectId: pick.subjectId,
      chapterId: pick.chapterId,
      startedAt: Date.now(),
      pausedAt: null,
      pausedMs: 0,
      targetMinutes: target,
      returnTo: location.pathname, // come back here after the wrap-up
      endedAt: null,
    })
    onClose()
    navigate('/focus')
  }

  const titles: Record<Step, string> = {
    prep: 'What are you studying for?',
    subject: 'Which subject?',
    chapter: 'Which chapter?',
    target: 'How long are you aiming for?',
  }

  return (
    <>
      <DialogHeader>
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
          {[prep?.name, step !== 'subject' ? subject?.name : undefined, step === 'target' ? chapter?.name : undefined]
            .filter(Boolean)
            .join(' · ') || 'Start a session'}
        </p>
        <DialogTitle className="font-display text-3xl font-semibold">{titles[step]}</DialogTitle>
        <DialogDescription className="sr-only">Pick what you’re about to study, then start the timer.</DialogDescription>
      </DialogHeader>

      <div key={step} className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-2 motion-safe:duration-200">
        {step === 'prep' && data.preps.length === 0 && (
          <div>
            <p className="text-sm text-muted-foreground">Create a prep first: it holds the subjects and chapters you study.</p>
            <Button className="mt-4" onClick={() => { onClose(); navigate('/app/new') }}>New prep</Button>
          </div>
        )}
        {step === 'prep' && data.preps.length > 0 && (
          <OptionList label="Preps">
            {data.preps.map((p) => (
              <Option key={p.id} onClick={() => { setPick({ prepId: p.id }); setStep('subject') }}>
                {p.name}
              </Option>
            ))}
          </OptionList>
        )}

        {step === 'subject' && prep && (
          <>
            <OptionList label="Subjects">
              {data.subjects
                .filter((s) => s.prepId === prep.id)
                .sort((a, b) => a.createdAt - b.createdAt)
                .map((s) => (
                  <Option key={s.id} onClick={() => { setPick({ prepId: prep.id, subjectId: s.id }); setStep('chapter') }}>
                    {s.name}
                  </Option>
                ))}
            </OptionList>
            <AddInline
              label="New subject"
              maxLength={40}
              onAdd={(name) => {
                const r = validateSubject(name, prep.id, getData())
                if (!r.ok) return r.errors.name
                const id = addSubject(prep.id, name)
                setPick({ prepId: prep.id, subjectId: id })
                setStep('chapter')
              }}
            />
          </>
        )}

        {step === 'chapter' && subject && (
          <>
            <OptionList label="Chapters">
              {data.chapters
                .filter((c) => c.subjectId === subject.id)
                .sort((a, b) => a.createdAt - b.createdAt)
                .map((c) => {
                  const s = chapterSummary(c, data.entries)
                  const toDo = openCount(tasksFor(data, c.subjectId, c.id))
                  return (
                    <Option key={c.id} onClick={() => { setPick({ ...pick, chapterId: c.id }); setStep('target') }}>
                      <span>
                        <span className="block break-words">{c.name}</span>
                        <span className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                          <ConfidencePips value={s.confidence} />
                          <span>{s.lastDate ? `last ${formatAgo(s.lastDate)}` : 'not studied yet'}</span>
                          {toDo > 0 && (
                            <span className="text-foreground">
                              <span className="font-mono tabular-nums">{toDo}</span> to do
                            </span>
                          )}
                        </span>
                      </span>
                    </Option>
                  )
                })}
            </OptionList>
            <AddInline
              label="New chapter"
              maxLength={80}
              onAdd={(name) => {
                const r = validateChapter(name, subject.id, getData())
                if (!r.ok) return r.errors.name
                // confidence is asked at the end of the session, so it starts unrated
                const id = addChapter(subject.id, name)
                setPick({ ...pick, chapterId: id })
                setStep('target')
              }}
            />
          </>
        )}

        {step === 'target' && (
          <div>
            <div role="group" aria-label="Target minutes" className="flex flex-wrap gap-2">
              {TARGETS.map(([value, text]) => (
                <button
                  key={text}
                  type="button"
                  aria-pressed={target === value}
                  onClick={() => setTarget(value)}
                  className={cn(
                    'inline-flex h-11 min-w-14 items-center justify-center rounded-full border px-4 font-mono text-sm tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    target === value
                      ? 'border-primary/50 bg-accent text-accent-foreground'
                      : 'border-border text-muted-foreground hover:border-input hover:text-foreground',
                  )}
                >
                  {text}
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {target ? `The ring fills over ${target} minutes. It keeps counting if you go past it.` : 'No target: the timer just counts up.'}
            </p>
            <Button size="lg" className="mt-6 w-full" onClick={start} autoFocus>Start</Button>
          </div>
        )}
      </div>

      {step !== startedAt.current && (
        <Button variant="ghost" className="-ml-4 justify-self-start" onClick={back}>
          <ArrowLeft aria-hidden="true" /> Back
        </Button>
      )}
    </>
  )
}

/** A list of large option rows. Up/Down arrows move between them. */
function OptionList({ label, children }: { label: string; children: ReactNode }) {
  function onKeyDown(e: KeyboardEvent<HTMLUListElement>) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const buttons = [...e.currentTarget.querySelectorAll('button')]
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const next = buttons[(i + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]
    next?.focus()
    e.preventDefault()
  }
  return (
    <ul aria-label={label} onKeyDown={onKeyDown} className="max-h-[45dvh] divide-y divide-border overflow-y-auto border-y border-border">
      {children}
    </ul>
  )
}

function Option({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-12 w-full items-center gap-3 px-1 py-3 text-left text-base transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
      >
        <span className="min-w-0 flex-1">{children}</span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
    </li>
  )
}

/** "+ New subject / chapter": a link that turns into a one-line input. */
function AddInline({
  label,
  maxLength,
  onAdd,
}: {
  label: string
  maxLength: number
  onAdd: (name: string) => string | undefined // returns an error message, or nothing when added
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [error, setError] = useState<string>()

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Plus className="size-4" aria-hidden="true" /> {label}
      </button>
    )
  }
  return (
    <form
      className="mt-3"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        const problem = onAdd(name)
        if (problem) setError(problem)
      }}
    >
      <label htmlFor="start-add" className="text-sm font-medium">{label}</label>
      <div className="mt-2 flex gap-2">
        <Input
          id="start-add"
          autoFocus
          value={name}
          maxLength={maxLength}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'start-add-error' : undefined}
          onChange={(e) => { setName(e.target.value); setError(undefined) }}
        />
        <Button type="submit" variant="outline">Add</Button>
      </div>
      {error && <p id="start-add-error" className="mt-1 text-sm text-warn">{error}</p>}
    </form>
  )
}
