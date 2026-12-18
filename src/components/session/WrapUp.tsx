import { useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ConfidencePicker } from '@/components/ConfidencePicker'
import { toDateStr, todayLocal } from '@/lib/dates'
import { elapsedMs, reopen, wrapUpMinutes } from '@/lib/timer'
import { cn } from '@/lib/utils'
import { validateEntry } from '@/lib/validate'
import { tasksForSession } from '@/lib/tasks'
import { TaskList } from '@/components/tasks/TaskList'
import { useFolio } from '@/state/useFolio'
import type { ActiveSession, Confidence } from '@/types'

/**
 * After "End session": minutes (from the timer, editable), date, confidence
 * and a note. Saving runs the same validateEntry() as the manual form, saves
 * the entry with source "timer", clears the session and goes back.
 */
export function WrapUp({ session, onDiscard }: { session: ActiveSession; onDiscard: () => void }) {
  const { data, getData, addEntry, addTask, setSession } = useFolio()
  const navigate = useNavigate()
  const measured = wrapUpMinutes(elapsedMs(session, Date.now()))

  const [minutes, setMinutes] = useState(String(measured))
  const [date, setDate] = useState(toDateStr(new Date(session.startedAt))) // the day it started
  const [confidence, setConfidence] = useState<Confidence | null>(null)
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)

  const chapter = data.chapters.find((c) => c.id === session.chapterId)
  const subject = data.subjects.find((s) => s.id === session.subjectId)
  const tooShort = measured < 1
  const tasks = tasksForSession(data, session)

  const input = () => ({
    prepId: session.prepId, subjectId: session.subjectId, chapterId: session.chapterId,
    date, minutes, confidence, note,
  })

  /** Errors only clear once fixed (same behaviour as the manual form). */
  function recheck(patch: Partial<ReturnType<typeof input>>) {
    if (Object.keys(errors).length === 0) return
    const r = validateEntry({ ...input(), ...patch }, getData())
    setErrors((prev) => Object.fromEntries(Object.keys(prev).filter((f) => r.errors[f]).map((f) => [f, r.errors[f]])))
  }

  function save(e: FormEvent) {
    e.preventDefault()
    const r = validateEntry(input(), getData())
    if (!r.ok) {
      setErrors(r.errors)
      const first = ['chapterId', 'date', 'minutes', 'confidence', 'note'].find((f) => r.errors[f])
      const el = formRef.current?.querySelector<HTMLElement>(`#wrap-${first}`)
      ;(el?.matches('input') ? el : el?.querySelector<HTMLElement>('button'))?.focus()
      return
    }
    addEntry({
      prepId: session.prepId, subjectId: session.subjectId, chapterId: session.chapterId,
      date, minutes: Number(minutes), confidence: confidence as Confidence, note: note.trim(), source: 'timer',
    })
    // What you wrote also goes on the to-do list as done, under this chapter,
    // unless it's just the name of a task you already ticked off.
    const text = note.trim()
    const alreadyTicked = tasks.some((t) => t.done && t.text.toLowerCase() === text.toLowerCase())
    if (text && !alreadyTicked) {
      addTask({ prepId: session.prepId, subjectId: session.subjectId, chapterId: session.chapterId, text, done: true, fromSession: true })
    }
    setSession(null)
    toast(`Logged ${Number(minutes)} min of ${subject?.name ?? 'a subject'} · ${chapter?.name ?? 'a chapter'}.`)
    navigate(session.returnTo || '/app')
  }

  const errorText = (field: string) =>
    errors[field] && <p id={`wrap-${field}-error`} className="text-sm text-warn">{errors[field]}</p>
  const errAttrs = (field: string) =>
    errors[field] ? { 'aria-invalid': true as const, 'aria-describedby': `wrap-${field}-error` } : {}

  return (
    <form ref={formRef} onSubmit={save} noValidate className="grid max-w-[460px] gap-6">
      <div aria-live="polite">
        <h2 className="font-display text-3xl font-semibold">How did it go?</h2>
        {tooShort ? (
          <p className="mt-2 text-sm text-warn">
            That was under a minute, so there’s nothing to save yet. Change the minutes if the
            timer missed some time, or discard it.
          </p>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            The timer measured <span className="font-mono tabular-nums text-foreground">{measured}</span> minutes.
          </p>
        )}
      </div>
      {errors.chapterId && (
        <p className="text-sm text-warn">This chapter no longer exists (it may have been deleted in another tab). Discard this session.</p>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="wrap-minutes">Minutes</Label>
          <Input
            id="wrap-minutes"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={minutes}
            onChange={(e) => { setMinutes(e.target.value); recheck({ minutes: e.target.value }) }}
            className="w-24 font-mono tabular-nums"
            {...errAttrs('minutes')}
          />
          {errorText('minutes')}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="wrap-date">Date</Label>
          <Input
            id="wrap-date"
            type="date"
            max={todayLocal()}
            value={date}
            onChange={(e) => { setDate(e.target.value); recheck({ date: e.target.value }) }}
            className="font-mono tabular-nums"
            {...errAttrs('date')}
          />
          {errorText('date')}
        </div>
      </div>

      <div className="grid gap-2">
        <span className="text-sm font-medium">How confident do you feel now?</span>
        <ConfidencePicker
          id="wrap-confidence"
          label="How confident do you feel now?"
          value={confidence}
          onChange={(v) => { setConfidence(v); recheck({ confidence: v }) }}
          invalid={!!errors.confidence}
          describedBy={errors.confidence ? 'wrap-confidence-error' : undefined}
        />
        {errorText('confidence')}
      </div>

      {tasks.length > 0 && (
        <div className="grid gap-1">
          <span className="text-sm font-medium">Tick off what you finished</span>
          <TaskList tasks={tasks} label="Tasks for this chapter" />
        </div>
      )}

      <div className="grid gap-2">
        <div className="flex items-baseline justify-between">
          <Label htmlFor="wrap-note">What did you get done? <span className="font-normal text-muted-foreground">(optional)</span></Label>
          <span className={cn('font-mono text-xs tabular-nums', note.length > 140 ? 'text-warn' : 'text-muted-foreground')}>{note.length}/140</span>
        </div>
        <Input
          id="wrap-note"
          value={note}
          maxLength={160}
          autoComplete="off"
          placeholder="e.g. finished exercise 7.2"
          onChange={(e) => { setNote(e.target.value); recheck({ note: e.target.value }) }}
          {...errAttrs('note')}
        />
        {errorText('note')}
        {!errors.note && (
          <p className="text-xs text-muted-foreground">Anything else you got done. It’s added to your to-do list as done.</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-2">
        <Button type="submit" size="lg">Save session</Button>
        <Button type="button" variant="ghost" onClick={() => setSession(reopen(session, Date.now()))}>
          Back to timer
        </Button>
        <Button type="button" variant="ghost" className="text-muted-foreground hover:text-destructive" onClick={onDiscard}>
          Discard
        </Button>
      </div>
    </form>
  )
}
