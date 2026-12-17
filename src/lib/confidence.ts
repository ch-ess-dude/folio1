import type { Confidence } from '../types.ts'

/** The words shown under each confidence level (SPEC F1). */
export const CONFIDENCE_LABELS: Record<Confidence, string> = {
  1: 'Lost',
  2: 'Shaky',
  3: 'Okay',
  4: 'Solid',
  5: 'Could teach it',
}

export const CONFIDENCE_LEVELS: Confidence[] = [1, 2, 3, 4, 5]

/** Turn a form value ("3", "", undefined) into a Confidence or null. */
export function toConfidence(value: string | number | null | undefined): Confidence | null {
  const n = Number(value)
  return Number.isInteger(n) && n >= 1 && n <= 5 ? (n as Confidence) : null
}
