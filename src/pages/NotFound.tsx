import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

export function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5 text-center">
      <h1 className="font-display text-5xl font-semibold">Page not found</h1>
      <p className="text-muted-foreground">That page isn’t part of Folio.</p>
      <Button asChild variant="outline"><Link to="/app">Go to Overview</Link></Button>
    </div>
  )
}
