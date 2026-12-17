import { useRef, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ConfidencePicker } from '@/components/ConfidencePicker'
import { todayLocal } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { validateChapter, validateEntry, validateSubject, type EntryInput } from '@/lib/validate'
import { useFolio } from '@/state/useFolio'
import type { Confidence, Entry } from '@/types'
import { PickOrAdd } from './PickOrAdd'

const MINUTE_CHIPS = [25, 45, 60, 90]

/** Field order, so focus can jump to the FIRST problem. */
const FIELD_ORDER = ['prepId', 'subjectId', 'chapterId', 'date', 'minutes', 'confidence', 'note'] as const
const FIELD_IDS: Record<string, string> = {
  prepId: 'log-prep', subjectId: 'log-subject', chapterId: 'log-chapter', date: 'log-date',
  minutes: 'log-minutes', confidence: 'log-confidence', note: 'log-note',
}

/**
 * Remembers the last prep/subject/chapter logged by hand, so logging two
 * sessions of the same chapter in a row is quick (SPEC F1).
 * A plain module variable: it resets on page refresh, which is fine.
 */
let lastPick = { prepId: '', subjectId: '', chapterId: '' }

/**
 * F1 + F3: "Log past session" and "Edit session" in a dialog.
 * Pass `editing` to edit an entry; otherwise it logs a new one.
 * `fixedPrepId` pre-selects the prep (on a prep's own pages) and hides the picker.
 */
export function LogSessionDialog({
  open,
  onOpenChange,
  fixedPrepId,
  editing,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  fixedPrepId?: string
  editing?: Entry
  onSaved?: (entryId: string) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl font-semibold">
            {editing ? 'Edit session' : 'Log a past session'}
          </DialogTitle>
          <DialogDescription>
            {editing ? 'Change anything, then save.' : 'For a session you didn’t time. All fields except the note are required.'}
          </DialogDescription>
        </DialogHeader>
        {/* rendered only while open, so the form starts fresh every time */}
        {open && (
          <LogSessionForm
            fixedPrepId={editing?.prepId ?? fixedPrepId}
            editing={editing}
            onDone={(id) => {
              onOpenChange(false)
              if (id) onSaved?.(id)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function LogSessionForm({
  fixedPrepId,
  editing,
  onDone,
}: {
  fixedPrepId?: string
  editing?: Entry
  onDone: (entryId?: string) => void
}) {
  const { data, getData, addEntry, updateEntry, addSubject, addChapter } = useFolio()
  const formRef = useRef<HTMLFormElement>(null)

  // Starting values: the entry being edited, or the last pick (if it still fits this prep)
  const [form, setForm] = useState<EntryInput>(() => {
    if (editing) return { ...editing, minutes: String(editing.minutes) }
    const prepId = fixedPrepId ?? lastPick.prepId ?? ''
    const reuse = lastPick.prepId === prepId
    return {
      prepId,
      subjectId: reuse ? lastPick.subjectId : '',
      chapterId: reuse ? lastPick.chapterId : '',
      date: todayLocal(),
      minutes: '',
      confidence: null,
      note: '',
    }
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  // Always the latest values, even if several changes happen before React re-renders
  // (otherwise a later change could be built on stale values and undo an earlier one).
  const latest = useRef(form)

  const subjects = data.subjects
    .filter((s) => s.prepId === form.prepId)
    .sort((a, b) => a.createdAt - b.createdAt)
  const chapters = data.chapters
    .filter((c) => c.subjectId === form.subjectId)
    .sort((a, b) => a.createdAt - b.createdAt)

  /**
   * Change some fields. If errors are showing, re-check and drop the ones
   * that are now fixed (errors only clear once the field is valid; new
   * errors only appear when you press the button).
   */
  function change(patch: Partial<EntryInput>) {
    const next = { ...latest.current, ...patch }
    latest.current = next
    setForm(next)
    if (Object.keys(errors).length === 0) return
    const r = validateEntry(next, getData(), editing?.id)
    setErrors((prev) => {
      const kept: Record<string, string> = {}
      for (const field of Object.keys(prev)) if (r.errors[field]) kept[field] = r.errors[field]
      return kept
    })
  }

  /** Focus a field by name; for the confidence group, its first segment. */
  function focusField(field: string) {
    const el = formRef.current?.querySelector<HTMLElement>(`#${FIELD_IDS[field]}`)
    if (!el) return
    const target = el.matches('input, button') ? el : el.querySelector<HTMLElement>('button')
    target?.focus()
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const form = latest.current
    const r = validateEntry(form, getData(), editing?.id)
    if (!r.ok) {
      setErrors(r.errors)
      const first = FIELD_ORDER.find((f) => r.errors[f])
      if (first) focusField(first)
      return // nothing is saved
    }

    const values = {
      subjectId: form.subjectId,
      chapterId: form.chapterId,
      date: form.date,
      minutes: Number(form.minutes),
      confidence: form.confidence as Confidence,
      note: form.note.trim(),
    }
    const subject = data.subjects.find((s) => s.id === form.subjectId)!.name
    const chapter = data.chapters.find((c) => c.id === form.chapterId)!.name

    if (editing) {
      updateEntry(editing.id, values)
      toast('Changes saved.')
      onDone(editing.id)
    } else {
      const id = addEntry({ ...values, prepId: form.prepId, source: 'manual' })
      lastPick = { prepId: form.prepId, subjectId: form.subjectId, chapterId: form.chapterId }
      toast(`Logged ${values.minutes} min of ${subject} · ${chapter}.`)
      onDone(id)
    }
  }

  const err = (field: string) =>
    errors[field] ? { 'aria-invalid': true as const, 'aria-describedby': `${FIELD_IDS[field]}-error` } : {}
  const errorText = (field: string) =>
    errors[field] && (
      <p id={`${FIELD_IDS[field]}-error`} className="text-sm text-warn">{errors[field]}</p>
    )

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="grid gap-5">
      {/* prep: only when it isn't already known from the page */}
      {!fixedPrepId && (
        <div className="grid gap-2">
          <Label htmlFor="log-prep">Studying for</Label>
          <Select
            value={form.prepId || undefined}
            onValueChange={(prepId) => change({ prepId, subjectId: '', chapterId: '' })}
          >
            <SelectTrigger id="log-prep" className="w-full" {...err('prepId')}>
              <SelectValue placeholder="Choose a prep…" />
            </SelectTrigger>
            <SelectContent position="popper">
              {data.preps.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
          {errorText('prepId')}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <PickOrAdd
          id="log-subject"
          label="Subject"
          placeholder={form.prepId ? 'Choose…' : 'Choose a prep first'}
          newLabel="New subject"
          options={subjects}
          value={form.subjectId}
          disabled={!form.prepId}
          maxLength={40}
          error={errors.subjectId}
          onChange={(subjectId) => change({ subjectId, chapterId: '' })}
          onCreate={(name) => {
            const r = validateSubject(name, form.prepId, getData())
            return r.ok ? { id: addSubject(form.prepId, name) } : { error: r.errors.name }
          }}
        />
        <PickOrAdd
          id="log-chapter"
          label="Chapter"
          placeholder={form.subjectId ? 'Choose…' : 'Choose a subject first'}
          newLabel="New chapter"
          options={chapters}
          value={form.chapterId}
          disabled={!form.subjectId}
          maxLength={80}
          error={errors.chapterId}
          onChange={(chapterId) => change({ chapterId })}
          onCreate={(name) => {
            const r = validateChapter(name, form.subjectId, getData())
            return r.ok ? { id: addChapter(form.subjectId, name) } : { error: r.errors.name }
          }}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-[auto_1fr]">
        <div className="grid gap-2">
          <Label htmlFor="log-date">Date</Label>
          <Input
            id="log-date"
            type="date"
            max={todayLocal()}
            value={form.date}
            onChange={(e) => change({ date: e.target.value })}
            className="font-mono tabular-nums sm:w-44"
            {...err('date')}
          />
          {errorText('date')}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="log-minutes">Minutes</Label>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              id="log-minutes"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={form.minutes}
              onChange={(e) => change({ minutes: e.target.value })}
              className="w-20 font-mono tabular-nums"
              {...err('minutes')}
            />
            {MINUTE_CHIPS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={String(form.minutes) === String(m)}
                aria-label={`${m} minutes`}
                onClick={() => change({ minutes: String(m) })}
                className={cn(
                  'inline-flex h-11 min-w-11 items-center justify-center rounded-full border px-3 font-mono text-sm tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  String(form.minutes) === String(m)
                    ? 'border-primary/50 bg-accent text-accent-foreground'
                    : 'border-border text-muted-foreground hover:border-input hover:text-foreground',
                )}
              >
                {m}
              </button>
            ))}
          </div>
          {errorText('minutes')}
        </div>
      </div>

      <div className="grid gap-2">
        <span className="text-sm font-medium" id="log-confidence-label">How confident do you feel now?</span>
        <ConfidencePicker
          id="log-confidence"
          label="How confident do you feel now?"
          value={form.confidence as Confidence | null}
          onChange={(confidence) => change({ confidence })}
          invalid={!!errors.confidence}
          describedBy={errors.confidence ? 'log-confidence-error' : undefined}
        />
        {errorText('confidence')}
      </div>

      <div className="grid gap-2">
        <div className="flex items-baseline justify-between">
          <Label htmlFor="log-note">What did you get done? <span className="font-normal text-muted-foreground">(optional)</span></Label>
          <span className={cn('font-mono text-xs tabular-nums', form.note.length > 140 ? 'text-warn' : 'text-muted-foreground')}>
            {form.note.length}/140
          </span>
        </div>
        <Input
          id="log-note"
          value={form.note}
          maxLength={160}
          autoComplete="off"
          placeholder="e.g. 12 torque problems from the module"
          onChange={(e) => change({ note: e.target.value })}
          {...err('note')}
        />
        {errorText('note')}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={() => onDone()}>Cancel</Button>
        <Button type="submit">{editing ? 'Save changes' : 'Log session'}</Button>
      </div>
    </form>
  )
}
