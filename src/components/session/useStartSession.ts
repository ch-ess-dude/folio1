import { createContext, useContext } from 'react'

/** Where the start dialog should begin: any of these already chosen skips that step. */
export interface StartPick {
  prepId?: string
  subjectId?: string
  chapterId?: string
}

export const StartSessionContext = createContext<((pick?: StartPick) => void) | null>(null)

/**
 * Returns a function that opens the "Start session" dialog, e.g.
 * `startSession({ prepId })` on a prep page or `startSession({ prepId, subjectId, chapterId })`
 * from a chapter row. Works anywhere inside AppLayout.
 */
export function useStartSession() {
  const open = useContext(StartSessionContext)
  if (!open) throw new Error('useStartSession() must be used inside <StartSessionProvider>')
  return open
}
