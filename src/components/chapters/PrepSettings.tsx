import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { GoalForm } from '@/components/GoalForm'
import { ExamDateForm } from '@/components/ExamDateForm'
import { InlineEditName } from '@/components/InlineEditName'
import { validatePrep } from '@/lib/validate'
import { useFolio } from '@/state/useFolio'
import type { Prep } from '@/types'

/** Rename the prep, change its study target or exam date, or delete it (typed confirmation). */
export function PrepSettings({ prep }: { prep: Prep }) {
  const { data, updatePrep, deletePrep } = useFolio()
  const navigate = useNavigate()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [typed, setTyped] = useState('')

  const sessions = data.entries.filter((e) => e.prepId === prep.id).length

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

        <div className="grid gap-2 py-3 sm:grid-cols-[10rem_1fr] sm:items-start">
          <dt className="pt-3 text-sm text-muted-foreground">Study target</dt>
          <dd className="max-w-md">
            <GoalForm key={JSON.stringify([prep.dailyGoalHours, prep.dayGoals])} prep={prep} idPrefix="settings" />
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
