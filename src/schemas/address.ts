// A delivery address (PLAN 5.5): the form's checks and the check on every address read back from
// Firestore. The rules (firebase/firestore.rules) repeat the same limits on every write.
import { z } from 'zod/mini'
import {
  ADDRESS_CITY_MAX_LENGTH,
  ADDRESS_CITY_MIN_LENGTH,
  ADDRESS_FIELD_ERRORS,
  ADDRESS_NAME_MAX_LENGTH,
  ADDRESS_NAME_MIN_LENGTH,
  ADDRESS_STREET_MAX_LENGTH,
  ADDRESS_STREET_MIN_LENGTH,
  COUNTIES,
  PHONE_PATTERN,
  POSTAL_CODE_PATTERN,
} from '../constants'

// One line of plain text: no control, format or separator characters (same rule as names). The
// address goes to the courier and, later, onto orders and Stripe metadata.
const SINGLE_LINE = /^[^\p{Cc}\p{Cf}\p{Zl}\p{Zp}]*$/u

const text = (min: number, max: number, error: string) =>
  z
    .string()
    .check(
      z.trim(),
      z.minLength(min, { error }),
      z.maxLength(max, { error }),
      z.regex(SINGLE_LINE, { error: ADDRESS_FIELD_ERRORS.characters }),
    )

/** `0722 123 456`, `0722-123-456` or `+40 722 123 456` → `0722123456`. */
export function normalisePhone(raw: string): string {
  const digits = raw.replace(/[\s.\-()]/g, '')
  if (digits.startsWith('+40')) return `0${digits.slice(3)}`
  if (digits.startsWith('0040')) return `0${digits.slice(4)}`
  return digits
}

export const addressSchema = z.object({
  name: text(ADDRESS_NAME_MIN_LENGTH, ADDRESS_NAME_MAX_LENGTH, ADDRESS_FIELD_ERRORS.name),
  phone: z
    .string()
    .check(
      z.overwrite(normalisePhone),
      z.regex(PHONE_PATTERN, { error: ADDRESS_FIELD_ERRORS.phone }),
    ),
  street: text(ADDRESS_STREET_MIN_LENGTH, ADDRESS_STREET_MAX_LENGTH, ADDRESS_FIELD_ERRORS.street),
  city: text(ADDRESS_CITY_MIN_LENGTH, ADDRESS_CITY_MAX_LENGTH, ADDRESS_FIELD_ERRORS.city),
  // Any text goes in (the form starts with none chosen); only a county from the list comes out.
  county: z.pipe(z.string(), z.enum(COUNTIES, { error: ADDRESS_FIELD_ERRORS.county })),
  postalCode: z
    .string()
    .check(z.trim(), z.regex(POSTAL_CODE_PATTERN, { error: ADDRESS_FIELD_ERRORS.postalCode })),
})
