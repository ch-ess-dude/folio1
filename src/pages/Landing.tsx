import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LoadSampleButton } from '@/components/LoadSampleButton'
import { StorageInfo } from '@/components/StorageInfo'
import { cn } from '@/lib/utils'
import { minutesThisWeek, toHours } from '@/lib/stats'
import { useFolio } from '@/state/useFolio'

const SUGGESTIONS = ['JEE prep', 'NEET prep', 'Board exams', 'SAT prep']

/**
 * The landing page ("/"). It looks like a chat app's home screen, but there's
 * no AI: the box asks what you're preparing for, and pressing Enter opens the
 * new-prep wizard with that name filled in.
 */
export function Landing() {
  const { data } = useFolio()
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [hint, setHint] = useState('')

  const hasPreps = data.preps.length > 0
  const weekHours = toHours(minutesThisWeek(data.entries))

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setHint('Type what you’re preparing for, or pick one below.')
      inputRef.current?.focus()
      return
    }
    // the name travels in the URL (?name=…) to the wizard's first step
    navigate(`/app/new?name=${encodeURIComponent(trimmed)}`)
  }

  /** Chips fill the box (they don't submit), so you can still edit the name. */
  function pick(suggestion: string) {
    setName(suggestion)
    setHint('')
    inputRef.current?.focus()
  }

  return (
    <div className="flex min-h-dvh flex-col px-5">
      <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col justify-center py-16">
        <h1 className="text-center font-display text-7xl font-semibold tracking-[0.2em] motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500 sm:text-8xl">
          FOLIO
        </h1>
        <p className="mt-4 text-center text-muted-foreground text-balance motion-safe:animate-in motion-safe:fade-in motion-safe:delay-100 motion-safe:fill-mode-backwards motion-safe:duration-500">
          A study journal that notices what you’re avoiding.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-12 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:delay-200 motion-safe:fill-mode-backwards motion-safe:duration-500"
        >
          <label htmlFor="prep-name" className="sr-only">What are you preparing for?</label>
          <div
            className={cn(
              'flex items-center gap-2 rounded-2xl border border-input bg-surface-raised p-2 pl-5',
              'transition-[border-color,box-shadow] focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-ring/30',
            )}
          >
            <input
              ref={inputRef}
              id="prep-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (hint) setHint('')
              }}
              maxLength={40}
              autoComplete="off"
              placeholder="What are you preparing for?"
              aria-describedby={hint ? 'prep-name-hint' : undefined}
              className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              aria-label="Set it up"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-[background-color,transform] hover:bg-[color-mix(in_oklch,var(--primary),white_8%)] active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised"
            >
              <ArrowUp className="size-5" aria-hidden="true" />
            </button>
          </div>
          <p id="prep-name-hint" aria-live="polite" className="mt-2 min-h-5 px-5 text-sm text-warn">
            {hint}
          </p>

          <div className="mt-1 flex flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => pick(s)}
                className="min-h-11 rounded-full border border-border px-4 text-sm text-muted-foreground transition-colors hover:border-input hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {s}
              </button>
            ))}
          </div>
        </form>

        <div className="mt-12 flex flex-col items-center gap-3 motion-safe:animate-in motion-safe:fade-in motion-safe:delay-300 motion-safe:fill-mode-backwards motion-safe:duration-500">
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <Button asChild size="lg" variant={hasPreps ? 'default' : 'outline'}>
              <Link to={hasPreps ? '/app' : '/app/new'}>{hasPreps ? 'Continue' : 'Start tracking'}</Link>
            </Button>
            {!hasPreps && (
              <>
                <span className="text-sm text-muted-foreground">or</span>
                <LoadSampleButton label="Try with sample data" />
              </>
            )}
          </div>
          {hasPreps && (
            <p className="text-sm text-muted-foreground">
              <span className="font-mono tabular-nums">{data.preps.length}</span>{' '}
              {data.preps.length === 1 ? 'prep' : 'preps'} ·{' '}
              <span className="font-mono tabular-nums">{weekHours}</span> h in the last 7 days
            </p>
          )}
        </div>
      </main>

      <footer className="flex items-center justify-center gap-1 pb-4 text-xs text-muted-foreground">
        Educational demo · Your data is stored only in this browser.
        <StorageInfo />
      </footer>
    </div>
  )
}
