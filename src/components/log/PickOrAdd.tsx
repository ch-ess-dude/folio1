import { useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select'

const NEW = '__new__'

/**
 * A dropdown with a "+ New …" option at the bottom. Choosing it swaps the
 * dropdown for a small input; "Add" creates the item (via onCreate) and
 * selects it. Used for subject and chapter in the session form.
 */
export function PickOrAdd({
  id,
  label,
  placeholder,
  newLabel,
  options,
  value,
  onChange,
  onCreate,
  error,
  disabled,
  maxLength,
}: {
  id: string
  label: string
  placeholder: string
  newLabel: string // "New subject"
  options: { id: string; name: string }[]
  value: string
  onChange: (id: string) => void
  onCreate: (name: string) => { id?: string; error?: string } // returns the new id, or an error
  error?: string
  disabled?: boolean
  maxLength: number
}) {
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [addError, setAddError] = useState<string>()
  const errorId = `${id}-error`

  // This sits inside the session form, so it can't be a <form> itself
  // (forms can't be nested); Enter in the input is handled by hand instead.
  function add(e?: FormEvent) {
    e?.preventDefault()
    const r = onCreate(name)
    if (r.error) return setAddError(r.error)
    setAdding(false)
    setName('')
    setAddError(undefined)
    if (r.id) onChange(r.id)
  }

  if (adding) {
    return (
      <div className="grid gap-2">
        <Label htmlFor={id}>{newLabel}</Label>
        <div className="flex gap-2">
          <Input
            id={id}
            autoFocus
            value={name}
            maxLength={maxLength}
            autoComplete="off"
            aria-invalid={addError ? true : undefined}
            aria-describedby={addError ? errorId : undefined}
            onChange={(e) => {
              setName(e.target.value)
              setAddError(undefined)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') add(e)
              if (e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation() // don't close the whole dialog
                setAdding(false)
              }
            }}
          />
          <Button type="button" variant="outline" onClick={() => add()}>Add</Button>
          <Button type="button" variant="ghost" size="icon" aria-label="Cancel" onClick={() => setAdding(false)}>
            <X aria-hidden="true" />
          </Button>
        </div>
        {addError && <p id={errorId} className="text-sm text-warn">{addError}</p>}
      </div>
    )
  }

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Select
        value={value || undefined}
        onValueChange={(v) => (v === NEW ? setAdding(true) : onChange(v))}
        disabled={disabled}
      >
        <SelectTrigger
          id={id}
          className="w-full"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent position="popper">
          {options.map((o) => (
            <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>
          ))}
          {options.length > 0 && <SelectSeparator />}
          <SelectItem value={NEW} className="text-primary">+ {newLabel}…</SelectItem>
        </SelectContent>
      </Select>
      {error && <p id={errorId} className="text-sm text-warn">{error}</p>}
    </div>
  )
}
