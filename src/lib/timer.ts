/**
 * Focus timer maths (SPEC F7), as pure functions.
 *
 * The timer never counts ticks. It stores WHEN it started (and how long it
 * has been paused) and works out the time from the clock on every screen
 * update. So it stays right after a refresh, in a hidden tab, or if the
 * laptop sleeps: elapsed = now − startedAt − time spent paused.
 */
import type { ActiveSession } from '../types.ts'

export const HOUR_MS = 60 * 60 * 1000

/** Milliseconds actually studied so far (paused time doesn't count). */
export function elapsedMs(s: ActiveSession, now: number): number {
  // when stopped (ended) or paused, the clock is frozen at that moment
  const until = s.endedAt ?? s.pausedAt ?? now
  return Math.max(0, until - s.startedAt - s.pausedMs)
}

export function pause(s: ActiveSession, now: number): ActiveSession {
  if (s.pausedAt !== null || s.endedAt) return s
  return { ...s, pausedAt: now }
}

/** Resume: the time spent paused is added to pausedMs so it never counts. */
export function resume(s: ActiveSession, now: number): ActiveSession {
  if (s.pausedAt === null) return s
  return { ...s, pausedAt: null, pausedMs: s.pausedMs + (now - s.pausedAt) }
}

/** "End session": freeze the clock (a paused session ends where it was paused). */
export function end(s: ActiveSession, now: number): ActiveSession {
  if (s.endedAt) return s
  return { ...s, endedAt: s.pausedAt ?? now }
}

/** "Back to timer" from the wrap-up screen: carry on as if it had been paused. */
export function reopen(s: ActiveSession, now: number): ActiveSession {
  if (!s.endedAt) return s
  return { ...s, endedAt: null, pausedAt: null, pausedMs: s.pausedMs + (now - s.endedAt) }
}

/** 1 425 000 ms → "23:45"; 3 725 000 ms → "1:02:05". */
export function formatClock(ms: number): string {
  const total = Math.floor(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const sec = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
}

/**
 * How full the ring is, 0–1.
 * With a target: elapsed ÷ target, stopping at 1 (full) once it's reached.
 * Open-ended: the ring goes round once every hour.
 */
export function ringProgress(ms: number, targetMinutes: number | null): number {
  if (targetMinutes) return Math.min(1, ms / (targetMinutes * 60_000))
  return (ms % HOUR_MS) / HOUR_MS
}

/** Minutes to pre-fill in the wrap-up form (rounded to the nearest minute). */
export function wrapUpMinutes(ms: number): number {
  return Math.round(ms / 60_000)
}
