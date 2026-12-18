/**
 * Holds all of Folio's data in React state and keeps localStorage in sync.
 *
 * 1. On first render, read the saved data (lazy useState initialiser, so it
 *    runs once, not on every render).
 * 2. Every action runs a pure function from store.ts to build the next data.
 * 3. A useEffect writes the data back to localStorage whenever it changes.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import type { ActiveSession, FolioData } from '@/types'
import { emptyData, loadData, loadSession, saveData, saveSession } from '@/lib/storage'
import * as store from './store'
import { FolioContext, type FolioContextValue } from './useFolio'

export function FolioProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<FolioData>(loadData)
  const [session, setSessionState] = useState<ActiveSession | null>(loadSession)

  // A ref always holds the latest data, so actions can compute the next
  // state and return a new id straight away (setState alone can't return values).
  const dataRef = useRef(data)

  /** Apply a change: update the ref and React state together. */
  const commit = useCallback((next: FolioData) => {
    dataRef.current = next
    setData(next)
  }, [])

  // Save after every change. If the browser refuses (storage full), say so once.
  const warned = useRef(false)
  useEffect(() => {
    if (!saveData(data) && !warned.current) {
      warned.current = true
      toast.error("Couldn't save to this browser's storage. Your latest changes may be lost.")
    }
  }, [data])

  // If another tab changes the data, pick it up here too.
  useEffect(() => {
    const onStorage = () => {
      const fresh = loadData()
      dataRef.current = fresh
      setData(fresh)
      setSessionState(loadSession())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const value = useMemo<FolioContextValue>(() => {
    const d = () => dataRef.current
    return {
      data,
      getData: d,
      session,

      createPrep: (input) => {
        const r = store.createPrep(d(), input)
        commit(r.data)
        return r.id
      },
      updatePrep: (id, patch) => commit(store.updatePrep(d(), id, patch)),
      deletePrep: (id) => commit(store.deletePrep(d(), id)),

      addSubject: (prepId, name) => {
        const r = store.addSubject(d(), prepId, name)
        commit(r.data)
        return r.id
      },
      renameSubject: (id, name) => commit(store.renameSubject(d(), id, name)),
      deleteSubject: (id) => {
        const subject = d().subjects.find((s) => s.id === id)
        if (!subject) return undefined
        const chapters = d().chapters.filter((c) => c.subjectId === id)
        commit(store.deleteSubject(d(), id))
        return { subject, chapters }
      },
      restoreSubject: (subject, chapters) => commit(store.restoreSubject(d(), subject, chapters)),

      addChapter: (subjectId, name, startConfidence = null) => {
        const r = store.addChapter(d(), subjectId, name, startConfidence)
        commit(r.data)
        return r.id
      },
      updateChapter: (id, patch) => commit(store.updateChapter(d(), id, patch)),
      deleteChapter: (id) => {
        const removed = d().chapters.find((c) => c.id === id)
        commit(store.deleteChapter(d(), id))
        return removed
      },
      restoreChapter: (chapter) => commit(store.restoreChapter(d(), chapter)),

      addEntry: (input) => {
        const r = store.addEntry(d(), input)
        commit(r.data)
        return r.id
      },
      updateEntry: (id, patch) => commit(store.updateEntry(d(), id, patch)),
      deleteEntry: (id) => {
        const removed = d().entries.find((e) => e.id === id)
        commit(store.deleteEntry(d(), id))
        return removed
      },
      restoreEntry: (entry) => commit(store.restoreEntry(d(), entry)),

      addTask: (input) => {
        const r = store.addTask(d(), input)
        commit(r.data)
        return r.id
      },
      toggleTask: (id) => commit(store.toggleTask(d(), id)),
      deleteTask: (id) => {
        const removed = (d().tasks ?? []).find((t) => t.id === id)
        commit(store.deleteTask(d(), id))
        return removed
      },
      restoreTask: (task) => commit(store.restoreTask(d(), task)),

      setSession: (next) => {
        saveSession(next)
        setSessionState(next)
      },
      replaceAll: (next) => commit(next),
      clearAll: () => {
        saveSession(null)
        setSessionState(null)
        commit(emptyData())
      },
    }
  }, [data, session, commit])

  return <FolioContext.Provider value={value}>{children}</FolioContext.Provider>
}
