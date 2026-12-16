import { Link } from 'react-router'
import { useFolio } from '@/state/useFolio'
import { Button } from '@/components/ui/button'

/**
 * "/focus": the timer page, with no sidebar. Phase 6 builds the ring timer
 * and wrap-up. For now it can end a stuck session so the app never locks you out.
 */
export function Focus() {
  const { session, setSession } = useFolio()
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5 text-center">
      <h1 className="font-display text-4xl font-semibold">Focus</h1>
      <p className="text-muted-foreground">The focus timer arrives in Phase 6.</p>
      {session ? (
        <Button variant="outline" onClick={() => setSession(null)}>End session</Button>
      ) : (
        <Button asChild variant="outline"><Link to="/app">Back to Folio</Link></Button>
      )}
    </div>
  )
}
