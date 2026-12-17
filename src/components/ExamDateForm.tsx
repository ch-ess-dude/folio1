import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { validateExamDate } from '@/lib/countdown'
import { formatShort, todayLocal } from '@/lib/dates'
import { useFolio } from '@/state/useFolio'
import type { Prep } from '@/types'

/** Set, change or remove a prep's exam date. Used in the header popover and in Prep settings. */
export function ExamDateForm({ prep, idPrefix, onDone }: { prep: Prep; idPrefix: string; onDone?: () => void }) {
  const { updatePrep } = useFolio()
  const [value, setValue] = useState(prep.examDate ?? '')
  const [error, setError] = useState<string>()
  const inputId = `${idPrefix}-exam-date`

  function save(e: FormEvent) {
    e.preventDefault()
    const problem = validateExamDate(value)
    if (problem) return setError(problem)
    updatePrep(prep.id, { examDate: value || undefined })
    toast(value ? `Exam date set to ${formatShort(value)}.` : 'Exam date removed.')
    onDone?.()
  }

  return (
    <form onSubmit={save} noValidate>
      <label htmlFor={inputId} className="text-sm font-medium">Exam date</label>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Input
          id={inputId}
          type="date"
          min={todayLocal()}
          value={value}
          onChange={(e) => { setValue(e.target.value); setError(undefined) }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className="w-44 font-mono tabular-nums"
        />
        <Button type="submit" variant="outline" size="sm">Save</Button>
        {prep.examDate && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            onClick={() => {
              updatePrep(prep.id, { examDate: undefined })
              setValue('')
              toast('Exam date removed.')
              onDone?.()
            }}
          >
            Remove
          </Button>
        )}
      </div>
      {error && <p id={`${inputId}-error`} className="mt-1 text-sm text-warn">{error}</p>}
    </form>
  )
}
