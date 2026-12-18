import { useState } from 'react'
import { ListPlus } from 'lucide-react'
import { AddItemInput } from '@/components/AddItemInput'
import { TASK_MAX, validateTask } from '@/lib/tasks'
import { useFolio } from '@/state/useFolio'

interface Place {
  prepId: string
  subjectId: string
  chapterId: string | null
}

/** The add-a-task box for one fixed place (a chapter, or a whole subject). Pasting several lines adds each. */
export function TaskInput({
  place,
  label,
  placeholder = 'Add a task, e.g. Do exercise 4.2',
  autoFocus,
}: { place: Place; label: string; placeholder?: string; autoFocus?: boolean }) {
  const { getData, addTask } = useFolio()
  return (
    <AddItemInput
      label={label}
      placeholder={placeholder}
      maxLength={TASK_MAX}
      autoFocus={autoFocus}
      onAdd={(text) => {
        const r = validateTask({ ...place, text }, getData())
        if (!r.ok) return r.errors.text ?? Object.values(r.errors)[0]
        addTask({ ...place, text })
        return undefined
      }}
    />
  )
}

/** A small "add task" icon button that opens a TaskInput for one place. */
export function useQuickAdd(place: Place, name: string) {
  const [open, setOpen] = useState(false)
  const button = (
    <button
      type="button"
      aria-expanded={open}
      aria-label={`Add a task to ${name}`}
      onClick={() => setOpen((v) => !v)}
      className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-expanded:text-primary"
    >
      <ListPlus className="size-4" aria-hidden="true" />
    </button>
  )
  const input = open ? <TaskInput place={place} label={`New task for ${name}`} autoFocus /> : null
  return { button, input, open }
}
