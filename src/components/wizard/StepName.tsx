import type { KeyboardEvent as ReactKeyboardEvent, RefObject } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { PRESETS, applyPreset, isPresetActive, type Draft } from './draft'

/** Step 1: the prep's name, its daily target, and an optional subject template. */
export function StepName({
  draft,
  setDraft,
  errors,
  nameRef,
  goalRef,
  clearError,
  onEnter,
}: {
  draft: Draft
  setDraft: (update: (d: Draft) => Draft) => void
  errors: Record<string, string>
  nameRef: RefObject<HTMLInputElement | null>
  goalRef: RefObject<HTMLInputElement | null>
  clearError: (field: string) => void
  onEnter: () => void // Enter in a field = Next
}) {
  const enterToNext = (e: ReactKeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      onEnter()
    }
  }

  const goal = Number(draft.goal)
  const weekly = goal > 0 ? goal * 7 : 0

  return (
    <div className="space-y-8">
      <div className="grid gap-2">
        <Label htmlFor="name">What are you preparing for?</Label>
        <Input
          ref={nameRef}
          id="name"
          value={draft.name}
          maxLength={40}
          autoComplete="off"
          placeholder="e.g. JEE prep"
          onKeyDown={enterToNext}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? 'name-error' : undefined}
          onChange={(e) => {
            const name = e.target.value
            setDraft((d) => ({ ...d, name }))
            clearError('name')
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
            value={draft.goal}
            className="w-28 font-mono tabular-nums"
            onKeyDown={enterToNext}
            aria-invalid={errors.dailyGoalHours ? true : undefined}
            aria-describedby={errors.dailyGoalHours ? 'goal-error goal-hint' : 'goal-hint'}
            onChange={(e) => {
              const value = e.target.value
              setDraft((d) => ({ ...d, goal: value }))
              clearError('dailyGoalHours')
            }}
          />
          <p id="goal-hint" className="text-sm text-muted-foreground">
            = <span className="font-mono tabular-nums text-foreground">{weekly}</span> h a week. You can set
            lighter days (school, practice) later.
          </p>
        </div>
        {errors.dailyGoalHours && (
          <p id="goal-error" className="text-sm text-warn">{errors.dailyGoalHours}</p>
        )}
      </div>

      <fieldset>
        <legend className="text-sm font-medium">Start from a subject list <span className="font-normal text-muted-foreground">(optional)</span></legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {PRESETS.map((preset) => {
            const active = isPresetActive(draft.subjects, preset)
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => setDraft((d) => ({ ...d, subjects: applyPreset(d.subjects, preset) }))}
                className={cn(
                  'min-h-11 rounded-full border px-4 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'border-primary/50 bg-accent text-accent-foreground'
                    : 'border-border text-muted-foreground hover:border-input hover:text-foreground',
                )}
              >
                {preset.label}
              </button>
            )
          })}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {draft.subjects.length > 0
            ? `Subjects so far: ${draft.subjects.map((s) => s.name).join(', ')}. You can change them next.`
            : 'Or add your own subjects in the next step.'}
        </p>
      </fieldset>
    </div>
  )
}
