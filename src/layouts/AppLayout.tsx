import { useState } from 'react'
import { Link, Navigate, Outlet } from 'react-router'
import { Menu } from 'lucide-react'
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

        <main className="mx-auto w-full max-w-[960px] px-5 pb-24 sm:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
