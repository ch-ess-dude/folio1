import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

/**
 * Join class names, dropping falsy ones (clsx), then resolve Tailwind
 * conflicts so the last one wins (twMerge), e.g. cn("p-2", "p-4") → "p-4".
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
