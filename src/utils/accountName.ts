import { HEADER_NAME_MAX_LENGTH } from '../constants'
import type { AccountUser } from '../types'

/** The name to greet the shopper with: their first name, else the start of their email, else null. */
export function greetingName(user: AccountUser): string | null {
  const first = user.name?.trim().split(/\s+/)[0]
  const fromEmail = user.email?.split('@')[0]
  const name = first || fromEmail || null
  if (name === null) return null
  // By characters, not UTF-16 units, so an emoji is never cut in half.
  const letters = Array.from(name)
  return letters.length > HEADER_NAME_MAX_LENGTH
    ? `${letters.slice(0, HEADER_NAME_MAX_LENGTH - 1).join('')}…`
    : name
}
