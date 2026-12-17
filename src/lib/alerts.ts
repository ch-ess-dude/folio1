/**
 * Smart alerts (SPEC F6). Every rule is a small pure function that looks at
 * the data and "now" and returns zero or more messages. getAlerts() runs
 * them all, sorts by priority and keeps the top 3.
 *
 * Priority: A0 > A1 > A9 > A2 > A3 > A8 > A4 > A7 > A6 > A5
 * (A9, the exam countdown, is an optional extra added after the core rules.)
 */
import type { FolioData, Prep } from '../types.ts'
import { CONFIDENCE_LABELS } from './confidence.ts'
import { daysBetween, formatAgo, isInThisWeek, toDateStr, todayLocal } from './dates.ts'
import { currentConfidence, latestEntry, toHours, weakestSubject } from './stats.ts'
import { daysUntil } from './countdown.ts'

export type AlertTone = 'warn' | 'info' | 'good'
export type RuleId = 'A0' | 'A1' | 'A2' | 'A3' | 'A4' | 'A5' | 'A6' | 'A7' | 'A8' | 'A9'

export interface Alert {
  id: string // unique, used as the React key
  rule: RuleId
  tone: AlertTone
  text: string
  prepId: string | null
}

const PRIORITY: RuleId[] = ['A0', 'A1', 'A9', 'A2', 'A3', 'A8', 'A4', 'A7', 'A6', 'A5']
export const MAX_ALERTS = 3

/** Hours studied this week and the "pace": how many hours you should have by now. */
export function pace(data: FolioData, prep: Prep, now: Date) {
  const minutes = data.entries
    .filter((e) => e.prepId === prep.id && isInThisWeek(e.date, now))
    .reduce((sum, e) => sum + e.minutes, 0)
  const weeklyGoal = prep.dailyGoalHours * 7
  // a prep created 2 days ago is only expected to have 2 days' worth (max 7)
  const daysElapsed = Math.min(7, daysBetween(toDateStr(new Date(prep.createdAt)), todayLocal(now)) + 1)
  const expected = (weeklyGoal * daysElapsed) / 7
  return { hours: minutes / 60, weeklyGoal, expected }
}

/** Round to the nearest 5 (for "about 45 min"). */
const round5 = (n: number) => Math.max(5, Math.round(n / 5) * 5)

/* ---------- the rules (one prep each, except A4) ---------- */

/** A0: the prep has no sessions yet. */
function noData(data: FolioData, prep: Prep): Alert[] {
  if (data.entries.some((e) => e.prepId === prep.id)) return []
  return [{ id: `A0:${prep.id}`, rule: 'A0', tone: 'info', text: 'Start your first session to get insights.', prepId: prep.id }]
}

/** A1: a subject that has been studied before, but not in the last 4+ days. Date-based. */
function neglected(data: FolioData, prep: Prep, now: Date): Alert[] {
  const today = todayLocal(now)
  return data.subjects
    .filter((s) => s.prepId === prep.id)
    .map((s) => ({ s, last: latestEntry(data.entries.filter((e) => e.subjectId === s.id)) }))
    .filter((x) => x.last)
    .map((x) => ({ ...x, days: daysBetween(x.last!.date, today) }))
    .filter((x) => x.days >= 4)
    .sort((a, b) => b.days - a.days) // most neglected first
    .map(({ s, days }) => ({
      id: `A1:${s.id}`,
      rule: 'A1' as const,
      tone: 'warn' as const,
      text: `${s.name}: no session in ${days} days. A short 25-minute review keeps it from going cold.`,
      prepId: prep.id,
    }))
}

/** A2: more than 1 hour behind this week's pace. Date-based (depends on how long the prep has existed). */
function shortfall(data: FolioData, prep: Prep, now: Date): Alert[] {
  const { hours, expected } = pace(data, prep, now)
  if (hours >= expected - 1) return []
  const behind = expected - hours
  // spread the catch-up over the next 5 days, so the number is realistic
  const perDay = round5((behind * 60) / 5)
  return [{
    id: `A2:${prep.id}`,
    rule: 'A2',
    tone: 'warn',
    text: `You’re ${behind.toFixed(1)} h behind this week’s pace. About ${perDay} min extra a day over the next 5 days catches you up.`,
    prepId: prep.id,
  }]
}

/** A3: a chapter rated 1–2 in a session 3–10 days ago, with no session on it since. Date-based. */
function revisionDue(data: FolioData, prep: Prep, now: Date): Alert[] {
  const today = todayLocal(now)
  return data.chapters
    .filter((c) => c.prepId === prep.id)
    .map((c) => ({ c, last: latestEntry(data.entries.filter((e) => e.chapterId === c.id)) }))
    .filter(({ last }) => last && last.confidence <= 2)
    .map((x) => ({ ...x, days: daysBetween(x.last!.date, today) }))
    .filter(({ days }) => days >= 3 && days <= 10)
    .sort((a, b) => b.days - a.days)
    .map(({ c, last }) => ({
      id: `A3:${c.id}`,
      rule: 'A3' as const,
      tone: 'warn' as const,
      text: `Revisit ${c.name} (rated ${last!.confidence}, ${formatAgo(last!.date, now)}).`,
      prepId: prep.id,
    }))
}

/** A8: a chapter rated 1–2 at onboarding that has never had a session (prep older than 2 days). Date-based. */
function neverStarted(data: FolioData, prep: Prep, now: Date): Alert[] {
  if (daysBetween(toDateStr(new Date(prep.createdAt)), todayLocal(now)) <= 2) return []
  return data.chapters
    .filter((c) => c.prepId === prep.id && c.startConfidence !== null && c.startConfidence <= 2)
    .filter((c) => !data.entries.some((e) => e.chapterId === c.id))
    .map((c) => ({
      id: `A8:${c.id}`,
      rule: 'A8' as const,
      tone: 'info' as const,
      text: `${c.name} is rated ${CONFIDENCE_LABELS[c.startConfidence!]} and hasn’t had a session yet.`,
      prepId: prep.id,
    }))
}

/** A4: after 6 PM and nothing logged today, in any prep. Time-based, and app-wide. */
function nothingToday(data: FolioData, now: Date): Alert[] {
  if (now.getHours() < 18) return []
  const today = todayLocal(now)
  if (data.entries.some((e) => e.date === today)) return []
  return [{ id: 'A4', rule: 'A4', tone: 'info', text: 'Nothing logged today yet. Even one session keeps the week honest.', prepId: null }]
}

/** A7: one subject took more than 60% of this week (only once 3+ hours are logged). */
function lopsided(data: FolioData, prep: Prep, now: Date): Alert[] {
  const week = data.entries.filter((e) => e.prepId === prep.id && isInThisWeek(e.date, now))
  const total = week.reduce((sum, e) => sum + e.minutes, 0)
  if (total < 180) return []
  for (const s of data.subjects.filter((x) => x.prepId === prep.id)) {
    const share = week.filter((e) => e.subjectId === s.id).reduce((sum, e) => sum + e.minutes, 0) / total
    if (share > 0.6) {
      return [{
        id: `A7:${prep.id}`,
        rule: 'A7',
        tone: 'info',
        text: `${s.name} took ${Math.round(share * 100)}% of this week. Balance it out?`,
        prepId: prep.id,
      }]
    }
  }
  return []
}

/** A6: weekly goal met. A5: on pace (but not yet met, and nothing neglected). */
function goalAndPace(data: FolioData, prep: Prep, now: Date, hasNeglected: boolean): Alert[] {
  const { hours, weeklyGoal, expected } = pace(data, prep, now)
  if (hours > 0 && hours >= weeklyGoal) {
    const weakest = weakestSubject(data, prep.id, now)
    return [{
      id: `A6:${prep.id}`,
      rule: 'A6',
      tone: 'good',
      text: weakest
        ? `Weekly goal met. Spend extra time on your weakest subject: ${weakest.name}.`
        : 'Weekly goal met.',
      prepId: prep.id,
    }]
  }
  if (hours > 0 && hours >= expected && !hasNeglected) {
    return [{ id: `A5:${prep.id}`, rule: 'A5', tone: 'good', text: `On pace: ${toHours(hours * 60)} of ${weeklyGoal} h.`, prepId: prep.id }]
  }
  return []
}

/** A9: the exam is 30 days away or less. Points at the chapters still rated 1–2. Date-based. */
function examSoon(data: FolioData, prep: Prep, now: Date): Alert[] {
  if (!prep.examDate) return []
  const days = daysUntil(prep.examDate, now)
  if (days < 0 || days > 30) return []
  const weak = data.chapters
    .filter((c) => c.prepId === prep.id)
    .map((c) => ({ c, conf: currentConfidence(c, data.entries) }))
    .filter((x) => x.conf !== null && x.conf <= 2)
    .sort((a, b) => a.conf! - b.conf!)
  const when = days === 0 ? 'The exam is today.' : days === 1 ? 'The exam is tomorrow.' : `${days} days to the exam.`
  const text = days === 0
    ? `${when} Good luck!`
    : weak.length === 0
      ? `${when} No chapter is rated below Okay: keep revising.`
      : `${when} ${weak.length === 1 ? '1 chapter is' : `${weak.length} chapters are`} still rated 1–2; start with ${weak[0].c.name}.`
  return [{ id: `A9:${prep.id}`, rule: 'A9', tone: days <= 14 ? 'warn' : 'info', text, prepId: prep.id }]
}

/** All the rules for one prep. */
function prepAlerts(data: FolioData, prep: Prep, now: Date): Alert[] {
  const a0 = noData(data, prep)
  if (a0.length) return [...a0, ...examSoon(data, prep, now), ...neverStarted(data, prep, now)] // the rest need sessions
  const a1 = neglected(data, prep, now)
  return [
    ...a1,
    ...examSoon(data, prep, now),
    ...shortfall(data, prep, now),
    ...revisionDue(data, prep, now),
    ...neverStarted(data, prep, now),
    ...lopsided(data, prep, now),
    ...goalAndPace(data, prep, now, a1.length > 0),
  ]
}

/**
 * The alerts to show, most important first, at most 3.
 * prepId = null (the Overview) runs the rules for every prep and puts the
 * prep's name in front: "JEE prep: Chemistry: no session in 6 days…".
 */
export function getAlerts(data: FolioData, prepId: string | null, now: Date = new Date()): Alert[] {
  const preps = prepId === null ? data.preps : data.preps.filter((p) => p.id === prepId)
  const all: Alert[] = [...nothingToday(data, now)]
  for (const prep of preps) {
    for (const a of prepAlerts(data, prep, now)) {
      all.push(prepId === null ? { ...a, text: `${prep.name}: ${a.text}` } : a)
    }
  }
  // stable sort: same-rule alerts keep their order (e.g. most neglected first)
  return all
    .map((a, i) => ({ a, i }))
    .sort((x, y) => PRIORITY.indexOf(x.a.rule) - PRIORITY.indexOf(y.a.rule) || x.i - y.i)
    .map((x) => x.a)
    .slice(0, MAX_ALERTS)
}
