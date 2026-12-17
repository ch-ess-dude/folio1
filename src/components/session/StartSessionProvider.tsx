import { useCallback, useState, type ReactNode } from 'react'
import { StartSessionDialog } from './StartSessionDialog'
import { StartSessionContext, type StartPick } from './useStartSession'

/** Holds the one "Start session" dialog for the app and lets any page open it. */
export function StartSessionProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [initial, setInitial] = useState<StartPick>({})

  const openDialog = useCallback((pick: StartPick = {}) => {
    setInitial(pick)
    setOpen(true)
  }, [])

  return (
    <StartSessionContext.Provider value={openDialog}>
      {children}
      <StartSessionDialog open={open} onOpenChange={setOpen} initial={initial} />
    </StartSessionContext.Provider>
  )
}
