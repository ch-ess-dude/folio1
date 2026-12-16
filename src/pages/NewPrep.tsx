import { useRef, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageHeader } from '@/components/PageHeader'
import { validatePrep } from '@/lib/validate'
import { useFolio } from '@/state/useFolio'

/**
 * "/app/new": create a prep.
 * Phase 2: step 1 only (name + daily target), so the sidebar has something
 * to show. Phase 3 turns this into the full wizard: subjects → chapters →
 * where you stand.
 */
export function NewPrep() {
  const { data, createPrep } = useFolio()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const [name, setName] = useState(params.get('name') ?? '') // pre-filled from the landing box
  const [goal, setGoal] = useState('3')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const nameRef = useRef<HTMLInputElement>(null)
  const goalRef = useRef<HTMLInputElement>(null)

  const goalNumber = Number(goal)
  const weekly = goalNumber > 0 ? goalNumber * 7 : 0

  /** Re-check one field as you type, but only to CLEAR an error that's showing. */
  function recheck(field: 'name' | 'dailyGoalHours', nextName: string, nextGoal: string) {
    if (!errors[field]) return
    const r = validatePrep(nextName, nextGoal, data)
    if (!r.errors[field]) setErrors(({ [field]: _gone, ...rest }) => rest)
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const r = validatePrep(name, goal, data)
    if (!r.ok) {
      setErrors(r.errors)
      // move focus to the first field with a problem
      ;(r.errors.name ? nameRef : goalRef).current?.focus()
      return
    }
    const id = createPrep({ name, dailyGoalHours: goalNumber })
    toast(`${name.trim()} is ready.`)
    navigate(`/app/p/${id}`)
  }

  return (
    <>
      <PageHeader title="New prep" eyebrow="Step 1 · Name and target" showWeek={false} />

      <form onSubmit={handleSubmit} noValidate className="max-w-[480px] space-y-8 py-10">
        <p className="max-w-[60ch] text-sm text-muted-foreground">
          A prep is one thing you’re studying for: JEE, your boards, the SAT. Each prep gets its own
          subjects, chapters, target and dashboard.
        </p>

        <div className="grid gap-2">
          <Label htmlFor="name">What are you preparing for?</Label>
          <Input
            ref={nameRef}
            id="name"
            value={name}
            maxLength={40}
            autoComplete="off"
            placeholder="e.g. JEE prep"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? 'name-error' : undefined}
            onChange={(e) => {
              setName(e.target.value)
              recheck('name', e.target.value, goal)
            }}
          />
          {errors.name && <p id="name-error" className="text-sm text-warn">{errors.name}</p>}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="goal">Daily target (hours)</Label>
          <div className="flex items-center gap-4">
            <Input
              ref={goalRef}
              id="goal"
              type="number"
              inputMode="decimal"
              min={0.5}
              max={12}
              step={0.5}
              value={goal}
              className="w-28 font-mono tabular-nums"
              aria-invalid={errors.dailyGoalHours ? true : undefined}
              aria-describedby={errors.dailyGoalHours ? 'goal-error goal-hint' : 'goal-hint'}
              onChange={(e) => {
                setGoal(e.target.value)
                recheck('dailyGoalHours', name, e.target.value)
              }}
            />
            <p id="goal-hint" className="text-sm text-muted-foreground">
              = <span className="font-mono tabular-nums text-foreground">{weekly}</span> h a week
            </p>
          </div>
          {errors.dailyGoalHours && (
            <p id="goal-error" className="text-sm text-warn">{errors.dailyGoalHours}</p>
          )}
        </div>

        <Button type="submit">Create prep</Button>
      </form>
    </>
  )
}
