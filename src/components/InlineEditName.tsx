import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Check, Pencil, X } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Text that can be renamed in place: shows the name and a pencil button;
 * editing swaps in an input. Enter saves, Esc cancels.
 * `validate` returns an error message, or undefined if the name is fine.
 */
export function InlineEditName({
  value,
  onSave,
  validate,
  maxLength,
  label,
  children,
  inputClassName,
}: {
  value: string
  onSave: (next: string) => void
  validate: (next: string) => string | undefined
  maxLength: number
  label: string // e.g. "Rename subject Physics"
  children: ReactNode // how the name looks when not editing
  inputClassName?: string
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const [error, setError] = useState<string>()
  const inputRef = useRef<HTMLInputElement>(null)
  const pencilRef = useRef<HTMLButtonElement>(null)
  const errorId = useId()

  useEffect(() => {
    if (editing) inputRef.current?.select()
  }, [editing])

  function start() {
    setDraft(value)
    setError(undefined)
    setEditing(true)
  }

  function stop() {
    setEditing(false)
    // put keyboard focus back where it was (after React shows the button again)
    requestAnimationFrame(() => pencilRef.current?.focus())
  }

  function save(e?: FormEvent) {
    e?.preventDefault()
    if (draft.trim() === value.trim()) return stop() // nothing changed
    const problem = validate(draft)
    if (problem) {
      setError(problem)
      inputRef.current?.focus()
      return
    }
    onSave(draft)
    stop()
  }

  if (!editing) {
    return (
      <span className="group/edit inline-flex min-w-0 items-center gap-1">
        {children}
        <button
          ref={pencilRef}
          type="button"
          onClick={start}
          aria-label={label}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-70 transition-[color,opacity] hover:text-foreground hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Pencil className="size-3.5" aria-hidden="true" />
        </button>
      </span>
    )
  }

  return (
    <form onSubmit={save} className="w-full min-w-0">
      <div className="flex items-center gap-1">
        <input
          ref={inputRef}
          value={draft}
          maxLength={maxLength}
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(e) => {
            setDraft(e.target.value)
            if (error && !validate(e.target.value)) setError(undefined)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              stop()
            }
          }}
          className={cn(
            'h-11 min-w-0 flex-1 rounded-md border border-input bg-surface-raised px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive',
            inputClassName,
          )}
        />
        <button type="submit" aria-label="Save name" className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-primary hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Check className="size-4" aria-hidden="true" />
        </button>
        <button type="button" onClick={stop} aria-label="Cancel renaming" className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      {error && <p id={errorId} className="mt-1 text-sm text-warn">{error}</p>}
    </form>
  )
}
