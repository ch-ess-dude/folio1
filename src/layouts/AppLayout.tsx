import { useState } from 'react'
import { Link, Navigate, Outlet } from 'react-router'
import { Menu, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { StartSessionProvider } from '@/components/session/StartSessionProvider'
import { useStartSession } from '@/components/session/useStartSession'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Sidebar } from '@/components/Sidebar'
import { useFolio } from '@/state/useFolio'

/**
 * The frame around every /app page: the sidebar plus the page itself (<Outlet/>).
 * Desktop (≥ 1024px): a fixed sidebar column. Mobile: a top bar whose menu
 * button opens the same sidebar in a Sheet.
 *
 * Focus lock: while a study session is running, every /app page redirects to
 * /focus, so the rest of Folio stays out of the way until you finish.
 */
export function AppLayout() {
  const { session } = useFolio()
  const [menuOpen, setMenuOpen] = useState(false)

  if (session) return <Navigate to="/focus" replace />

  return (
    <StartSessionProvider>
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="sticky top-0 hidden h-dvh border-r border-border lg:block">
        <Sidebar />
      </aside>

      <div className="min-w-0">
        {/* mobile top bar */}
        <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-background px-3 lg:hidden">
          <Link
            to="/"
            className="rounded-md px-2 font-display text-xl font-semibold tracking-[0.18em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            FOLIO
          </Link>
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              aria-label="Open menu"
              className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Menu className="size-5" aria-hidden="true" />
            </SheetTrigger>
            <SheetContent side="left">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <SheetDescription className="sr-only">Overview, your preps and settings</SheetDescription>
              <Sidebar onNavigate={() => setMenuOpen(false)} />
            </SheetContent>
          </Sheet>
        </div>

        <main className="mx-auto w-full max-w-[960px] px-5 pb-28 sm:px-8">
          <Outlet />
        </main>
      </div>
      <MobileStartBar />
    </div>
    </StartSessionProvider>
  )
}

/** Mobile only: a sticky "Start session" button at the bottom of the screen. */
function MobileStartBar() {
  const { data } = useFolio()
  const startSession = useStartSession()
  if (data.preps.length === 0) return null
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <Button size="lg" className="w-full" onClick={() => startSession()}>
        <Play aria-hidden="true" className="fill-current" /> Start session
      </Button>
    </div>
  )
}
