import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Serializes data to be passed from Server Components to Client Components.
 * This handles Prisma's Decimal type and other non-plain objects by converting them to plain objects.
 */
export function serialize<T>(data: T): T {
  return JSON.parse(JSON.stringify(data))
}
