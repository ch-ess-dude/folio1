/**
 * Reading and writing localStorage (SPEC 3.2). This is the ONLY place data is
 * stored: nothing is sent to a server.
 *
 * Every read/write is wrapped in try/catch, because localStorage can throw
 * (storage full, blocked by browser settings, private mode on some phones),
 * and stored text can be corrupt. When anything goes wrong, fall back to
 * empty data instead of crashing.
 *
 * The keys include a version ("v2") so a future change to the data shape can
 * detect old data and migrate it.
 */
import type { ActiveSession, FolioData } from '../types.ts'

export const DATA_KEY = 'folio.v2.data'
export const SESSION_KEY = 'folio.v2.session'

export function emptyData(): FolioData {
  return { version: 2, preps: [], subjects: [], chapters: [], entries: [] }
}

/** A light shape check: is this object plausibly our saved data? */
function looksLikeData(value: unknown): value is FolioData {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    v.version === 2 &&
    Array.isArray(v.preps) &&
    Array.isArray(v.subjects) &&
    Array.isArray(v.chapters) &&
    Array.isArray(v.entries)
  )
}

export function loadData(): FolioData {
  try {
    const raw = localStorage.getItem(DATA_KEY)
    if (!raw) return emptyData()
    const parsed: unknown = JSON.parse(raw)
    return looksLikeData(parsed) ? parsed : emptyData()
  } catch {
    return emptyData()
  }
}

/** Returns false if the browser refused to save (e.g. storage full). */
export function saveData(data: FolioData): boolean {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

export function loadSession(): ActiveSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as ActiveSession
    return typeof s?.startedAt === 'number' && typeof s?.chapterId === 'string' ? s : null
  } catch {
    return null
  }
}

/** Save the running timer, or pass null to remove it. */
export function saveSession(session: ActiveSession | null): void {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    else localStorage.removeItem(SESSION_KEY)
  } catch {
    // ignore: the timer still works for this page load
  }
}
