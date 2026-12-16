import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

/** Shown when the URL names a prep that doesn't exist (maybe it was deleted). */
export function PrepMissing() {
  return (
    <div className="py-24 text-center">
      <h1 className="font-display text-4xl font-semibold">That prep doesn’t exist</h1>
      <p className="mt-3 text-muted-foreground">Maybe it was deleted, or the link is from another browser.</p>
      <Button asChild variant="outline" className="mt-6"><Link to="/app">Go to Overview</Link></Button>
    </div>
  )
}
