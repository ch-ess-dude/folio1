import { useId, useRef, useState, type ClipboardEvent, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

/**
 * An input + "Add" button for quickly building lists (subjects, chapters).
 * - Enter (or the button) adds the typed name.
 * - Pasting several lines adds each line, so a whole chapter list from your
 *   syllabus can go in at once.
 * `onAdd` returns an error message, or undefined when the item was added.
 */
export function AddItemInput({
  label,
  placeholder,
  maxLength,
  onAdd,
  disabled,
  autoFocus,
}: {
  label: string
  placeholder: string
  maxLength: number
  onAdd: (name: string) => string | undefined
  disabled?: boolean
  /** focus the box as soon as it appears (when a button just opened it) */
  autoFocus?: boolean
}) {
  const [value, setValue] = useState('')
  const [message, setMessage] = useState<{ text: string; error: boolean }>()
  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = useId()
  const msgId = useId()

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const problem = onAdd(value)
    if (problem) {
      setMessage({ text: problem, error: true })
    } else {
      setValue('')
      setMessage(undefined)
    }
    inputRef.current?.focus()
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData('text')
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    if (lines.length < 2) return // a normal single-line paste
    e.preventDefault()
    let added = 0
    for (const line of lines) if (!onAdd(line)) added++
    const skipped = lines.length - added
    setValue('')
    setMessage({
      text: skipped ? `Added ${added}, skipped ${skipped} (duplicates or invalid names).` : `Added ${added}.`,
      error: added === 0,
    })
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor={inputId} className="sr-only">{label}</label>
      <div className="flex gap-2">
        <Input
          ref={inputRef}
          id={inputId}
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          autoComplete="off"
          disabled={disabled}
          autoFocus={autoFocus}
          aria-invalid={message?.error || undefined}
          aria-describedby={message ? msgId : undefined}
          onChange={(e) => {
            setValue(e.target.value)
            if (message) setMessage(undefined)
          }}
          onPaste={handlePaste}
        />
        <Button type="submit" variant="outline" disabled={disabled} className="shrink-0">
          <Plus aria-hidden="true" /> Add
        </Button>
      </div>
      <p id={msgId} aria-live="polite" className={message?.error ? 'mt-1.5 text-sm text-warn' : 'mt-1.5 text-sm text-muted-foreground'}>
        {message?.text}
      </p>
    </form>
  )
}
