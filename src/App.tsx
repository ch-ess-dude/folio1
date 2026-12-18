import { createBrowserRouter, RouterProvider } from 'react-router'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { FolioProvider } from '@/state/FolioProvider'
import { AppLayout } from '@/layouts/AppLayout'
import { Landing } from '@/pages/Landing'
import { Overview } from '@/pages/Overview'
import { NewPrep } from '@/pages/NewPrep'
import { PrepDashboard } from '@/pages/PrepDashboard'
import { PrepChapters } from '@/pages/PrepChapters'
import { Focus } from '@/pages/Focus'
import { Todo } from '@/pages/Todo'
import { NotFound } from '@/pages/NotFound'

/**
 * The route table (SPEC 4.1). Pages under /app share AppLayout (the sidebar).
 * The landing page and /focus have no sidebar.
 */
const router = createBrowserRouter([
  { path: '/', element: <Landing /> },
  {
    path: '/app',
    element: <AppLayout />,
    children: [
      { index: true, element: <Overview /> },
      { path: 'todo', element: <Todo /> },
      { path: 'new', element: <NewPrep /> },
      { path: 'p/:prepId', element: <PrepDashboard /> },
      { path: 'p/:prepId/chapters', element: <PrepChapters /> },
    ],
  },
  { path: '/focus', element: <Focus /> },
  { path: '*', element: <NotFound /> },
])

export default function App() {
  return (
    <FolioProvider>
      <TooltipProvider>
        <RouterProvider router={router} />
        <Toaster />
      </TooltipProvider>
    </FolioProvider>
  )
}
