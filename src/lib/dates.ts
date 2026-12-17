/**
 * LOCAL date helpers (SPEC 3.4). All dates are plain "YYYY-MM-DD" strings
 * in the user's own time zone.
 *
 * Why not new Date().toISOString().slice(0, 10)? toISOString() is UTC.
 * In India (UTC+5:30), between midnight and 5:30 AM that returns YESTERDAY.
 * So "today" is always built from getFullYear / getMonth / getDate, which use
 * local time.
 *
 * Every function that needs "now" takes it as an optional last argument, so
 * tests can pretend it's any time they like.
 */

const DAY_MS = 24 * 60 * 60 * 1000

/** Pad 7 → "07". */
function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/** A Date → "YYYY-MM-DD" using the LOCAL calendar day. */
export function toDateStr(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

/** Today's local date, e.g. "2026-12-16". */
export function todayLocal(now: Date = new Date()): string {
  return toDateStr(now)
}

/**
 * "2026-12-16" → a Date at LOCAL midnight.
 * (new Date("2026-12-16") would be UTC midnight, i.e. 5:30 AM in India.)
 * Returns an invalid Date for anything that isn't a real calendar date.
 */
export function parseLocal(dateStr: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr)
  if (!match) return new Date(NaN)
  const [, y, m, d] = match.map(Number)
  const date = new Date(y, m - 1, d)
  // new Date(2026, 1, 31) quietly becomes 3 March, so reject days that "rolled over"
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
    return new Date(NaN)
  }
  return date
}

/** True for a real "YYYY-MM-DD" date. */
export function isValidDateStr(dateStr: string): boolean {
  return !Number.isNaN(parseLocal(dateStr).getTime())
}

/** "2026-12-16" + 3 → "2026-12-19" (n can be negative). */
export function addDays(dateStr: string, n: number): string {
  const date = parseLocal(dateStr)
  date.setDate(date.getDate() + n) // setDate handles month/year rollover
  return toDateStr(date)
}

/**
 * Whole days from a to b (b − a). "2026-12-10" → "2026-12-16" = 6.
 * Rounded, because a day with a daylight-saving change is 23 or 25 hours long.
 */
export function daysBetween(a: string, b: string): number {
  return Math.round((parseLocal(b).getTime() - parseLocal(a).getTime()) / DAY_MS)
}

/** The last n days, oldest first, INCLUDING today. lastNDays(7) is "this week". */
export function lastNDays(n: number, now: Date = new Date()): string[] {
  const today = todayLocal(now)
  const days: string[] = []
  for (let i = n - 1; i >= 0; i--) days.push(addDays(today, -i))
  return days
}

/** Is dateStr one of the last n days (today counts as day 0)? */
export function isInLastNDays(dateStr: string, n: number, now: Date = new Date()): boolean {
  const ago = daysBetween(dateStr, todayLocal(now))
  return ago >= 0 && ago <= n - 1
}

/** "This week" = the last 7 days including today (rule B.5), not Monday–Sunday. */
export function isInThisWeek(dateStr: string, now: Date = new Date()): boolean {
  return isInLastNDays(dateStr, 7, now)
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2026-12-14" → "Mon 14 Dec". */
export function formatShort(dateStr: string): string {
  const d = parseLocal(dateStr)
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`
}

/** "Today", "Yesterday", or "Mon 14 Dec". Used for history day headers. */
export function formatDay(dateStr: string, now: Date = new Date()): string {
  const ago = daysBetween(dateStr, todayLocal(now))
  if (ago === 0) return 'Today'
  if (ago === 1) return 'Yesterday'
  return formatShort(dateStr)
}

/** Short weekday label for chart axes: "2026-12-14" → "Mon". */
export function weekdayLabel(dateStr: string): string {
  return WEEKDAYS[parseLocal(dateStr).getDay()]
}

/** "today", "yesterday", "6 days ago". Used for "last studied". */
export function formatAgo(dateStr: string, now: Date = new Date()): string {
  const ago = daysBetween(dateStr, todayLocal(now))
  if (ago <= 0) return 'today'
  if (ago === 1) return 'yesterday'
  return `${ago} days ago`
}
