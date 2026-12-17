import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { ExamDateForm } from '@/components/ExamDateForm'
import { InlineEditName } from '@/components/InlineEditName'
import { validatePrep } from '@/lib/validate'
import { useFolio } from '@/state/useFolio'
import type { Prep } from '@/types'

/** Rename the prep, change its daily target or exam date, or delete it (typed confirmation). */
export function PrepSettings({ prep }: { prep: Prep }) {
  const { data, updatePrep, deletePrep } = useFolio()
  const navigate = useNavigate()
  const [goal, setGoal] = useState(String(prep.dailyGoalHours))
  const [goalError, setGoalError] = useState<string>()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [typed, setTyped] = useState('')

  const sessions = data.entries.filter((e) => e.prepId === prep.id).length

  function saveGoal(e: FormEvent) {
    e.preventDefault()
    const r = validatePrep(prep.name, goal, data, prep.id)
    if (r.errors.dailyGoalHours) return setGoalError(r.errors.dailyGoalHours)
    setGoalError(undefined)
    updatePrep(prep.id, { dailyGoalHours: Number(goal) })
    toast(`Daily target set to ${Number(goal)} h (${Number(goal) * 7} h a week).`)
  }

  function handleDelete() {
    deletePrep(prep.id)
    toast(`Deleted ${prep.name}.`)
    navigate('/app')
  }

  return (
    <section aria-labelledby="prep-settings" className="py-10">
      <h2 id="prep-settings" className="font-display text-2xl font-semibold">Prep settings</h2>

      <dl className="mt-4 divide-y divide-border border-y border-border">
        <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:items-center">
          <dt className="text-sm text-muted-foreground">Name</dt>
          <dd className="min-w-0">
            <InlineEditName
              value={prep.name}
              maxLength={40}
              label={`Rename ${prep.name}`}
              validate={(name) => validatePrep(name, prep.dailyGoalHours, data, prep.id).errors.name}
              onSave={(name) => updatePrep(prep.id, { name })}
            >
              <span className="text-sm">{prep.name}</span>
            </InlineEditName>
          </dd>
        </div>

        <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:items-start">
          <dt className="pt-3 text-sm text-muted-foreground">
            <Label htmlFor="settings-goal" className="font-normal text-muted-foreground">Daily target</Label>
          </dt>
          <dd>
            <form onSubmit={saveGoal} noValidate className="flex flex-wrap items-center gap-3">
              <Input
                id="settings-goal"
                type="number"
                inputMode="decimal"
                min={0.5}
                max={12}
                step={0.5}
                value={goal}
                onChange={(e) => {
                  setGoal(e.target.value)
                  setGoalError(undefined)
                }}
                aria-invalid={goalError ? true : undefined}
                aria-describedby={goalError ? 'settings-goal-error' : undefined}
                className="w-24 font-mono tabular-nums"
              />
              <span className="text-sm text-muted-foreground">
                h/day = <span className="font-mono tabular-nums text-foreground">{(Number(goal) || 0) * 7}</span> h a week
              </span>
              <Button type="submit" variant="outline" size="sm" disabled={Number(goal) === prep.dailyGoalHours}>
                Save
              </Button>
            </form>
            {goalError && <p id="settings-goal-error" className="mt-1 text-sm text-warn">{goalError}</p>}
          </dd>
        </div>

        <div className="py-3">
          <ExamDateForm key={prep.examDate ?? 'none'} prep={prep} idPrefix="settings" />
          <p className="mt-1 text-xs text-muted-foreground">Optional. Shows a countdown on the dashboard.</p>
        </div>
      </dl>

      <Dialog open={confirmOpen} onOpenChange={(o) => { setConfirmOpen(o); setTyped('') }}>
        <DialogTrigger asChild>
          <Button variant="ghost" className="mt-6 -ml-4 text-muted-foreground hover:text-destructive">
            Delete this prep…
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Delete {prep.name}?</DialogTitle>
            <DialogDescription>
              This deletes its subjects, chapters and{' '}
              {sessions === 1 ? '1 session' : `${sessions} sessions`} from this browser. It can’t be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="confirm-prep">Type “{prep.name}” to confirm</Label>
            <Input id="confirm-prep" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button
              className="bg-destructive text-primary-foreground hover:bg-destructive/90"
              disabled={typed.trim().toLowerCase() !== prep.name.toLowerCase()}
              onClick={handleDelete}
            >
              Delete prep
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
