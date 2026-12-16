/**
 * Unique ids like "e_lq3k9x_4f2a": a prefix (p/s/c/e), the current time in
 * base 36, and 4 random characters so two ids made in the same millisecond
 * still differ.
 */
export function makeId(prefix: string): string {
  const time = Date.now().toString(36)
  const random = Math.random().toString(36).slice(2, 6).padEnd(4, '0')
  return `${prefix}_${time}_${random}`
}
