import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/PageHeader'
import { StepName } from '@/components/wizard/StepName'
import { StepSubjects } from '@/components/wizard/StepSubjects'
import { StepChapters } from '@/components/wizard/StepChapters'
import { StepConfidence } from '@/components/wizard/StepConfidence'
import { chapterCount, newSubject, presetForName, type Draft } from '@/components/wizard/draft'
import { validatePrep } from '@/lib/validate'
import { cn } from '@/lib/utils'
import { useFolio } from '@/state/useFolio'

const STEPS = ['Name and target', 'Subjects', 'Chapters', 'Where you stand'] as const

/**
 * "/app/new": the onboarding wizard (SPEC F8).
 * 1 Name & target → 2 Subjects → 3 Chapters → 4 Where you stand → Create.
 * The draft lives in React state; nothing is saved until "Create prep".
 */
export function NewPrep() {
  const { data, createPrep } = useFolio()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  // Start from the name typed on the landing page; if it says "JEE prep",
  // pre-fill the JEE subjects too.
  const [draft, setDraftState] = useState<Draft>(() => {
    const name = params.get('name') ?? ''
    const preset = presetForName(name)
    return { name, goal: '3', subjects: preset ? preset.subjects.map(newSubject) : [] }
  })
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Apply updates to a ref straight away, so several quick updates in a row
  // (e.g. pasting 10 chapters) each see the previous one's result.
  const draftRef = useRef(draft)
  function setDraft(update: (d: Draft) => Draft) {
    draftRef.current = update(draftRef.current)
    setDraftState(draftRef.current)
  }

  const nameRef = useRef<HTMLInputElement>(null)
  const goalRef = useRef<HTMLInputElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  // When the step changes, move keyboard/screen-reader focus to its heading.
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    headingRef.current?.focus()
  }, [step])

  const clearError = (field: string) =>
    setErrors((e) => {
      if (!e[field]) return e
      const { [field]: _removed, ...rest } = e
      return rest
    })

  /** Check the current step; returns true if it's OK to move on. */
  function checkStep(): boolean {
    const d = draftRef.current
    if (step === 0) {
      const r = validatePrep(d.name, d.goal, data)
      setErrors(r.errors)
      if (!r.ok) (r.errors.name ? nameRef : goalRef).current?.focus()
      return r.ok
    }
    if (step === 1 && d.subjects.length === 0) {
      setErrors({ subjects: 'Add at least one subject.' })
      return false
    }
    if (step === 2 && chapterCount(d) === 0) {
      setErrors({ chapters: 'Add at least one chapter.' })
      return false
    }
    setErrors({})
    return true
  }

  function next() {
    if (!checkStep()) return
    if (step < STEPS.length - 1) {
      setStep(step + 1)
      window.scrollTo({ top: 0 })
    } else {
      create()
    }
  }

  function back() {
    setErrors({})
    setStep(step - 1)
    window.scrollTo({ top: 0 })
  }

  function create() {
    const d = draftRef.current
    const id = createPrep({
      name: d.name,
      dailyGoalHours: Number(d.goal),
      subjects: d.subjects.map((s) => ({
        name: s.name,
        chapters: s.chapters.map((c) => ({ name: c.name, startConfidence: c.confidence })),
      })),
    })
    toast(`${d.name.trim()} is ready.`)
    navigate(`/app/p/${id}`)
  }

  const isLast = step === STEPS.length - 1

  return (
    <>
      <PageHeader title={draft.name.trim() || 'New prep'} eyebrow="New prep" showWeek={false} />

      <div className="max-w-[640px] py-8">
        {/* step indicator: "Step 2 of 4" + a 4-segment rail */}
        <div className="mb-8">
          <div className="flex gap-1.5" aria-hidden="true">
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={cn(
                  'h-1 flex-1 rounded-full transition-colors duration-300',
                  i <= step ? 'bg-primary' : 'bg-muted',
                )}
              />
            ))}
          </div>
          <p className="mt-3 text-xs uppercase tracking-[0.16em] text-muted-foreground">
            Step <span className="font-mono">{step + 1}</span> of <span className="font-mono">{STEPS.length}</span>
          </p>
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="mt-1 font-display text-3xl font-semibold outline-none"
          >
            {STEPS[step]}
          </h2>
        </div>

        {/* key={step} replays the small slide-in each time the step changes */}
        <div key={step} className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-2 motion-safe:duration-200">
          {step === 0 && (
            <StepName draft={draft} setDraft={setDraft} errors={errors} nameRef={nameRef} goalRef={goalRef} clearError={clearError} onEnter={next} />
          )}
          {step === 1 && (
            <StepSubjects draft={draft} setDraft={setDraft} error={errors.subjects} clearError={() => clearError('subjects')} />
          )}
          {step === 2 && (
            <StepChapters draft={draft} setDraft={setDraft} error={errors.chapters} clearError={() => clearError('chapters')} />
          )}
          {step === 3 && <StepConfidence draft={draft} setDraft={setDraft} />}
        </div>

        <div className="mt-10 flex items-center justify-between gap-4 border-t border-border pt-6">
          {step > 0 ? (
            <Button variant="ghost" onClick={back}>
              <ArrowLeft aria-hidden="true" /> Back
            </Button>
          ) : (
            <span />
          )}
          <Button onClick={next}>{isLast ? 'Create prep' : 'Next'}</Button>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Nothing is saved until you press Create prep. Closing this tab loses the draft.
        </p>
      </div>
    </>
  )
}
