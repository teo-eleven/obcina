// The shopper's own data read from Firestore (5.3): saved addresses and orders. Both are checked
// here, at the boundary, like products: a malformed document is dropped, never shown half-broken.
import { z } from 'zod/mini'
import { ORDER_STATUSES } from '../constants'

// One line of plain text: no control, format or separator characters (same rule as names).
const SINGLE_LINE = /^[^\p{Cc}\p{Cf}\p{Zl}\p{Zp}]*$/u
const ADDRESS_FIELD_MAX_LENGTH = 200
const line = z
  .string()
  .check(z.trim(), z.minLength(1), z.maxLength(ADDRESS_FIELD_MAX_LENGTH), z.regex(SINGLE_LINE))

/** What the checkout shows of a saved address. 5.5 adds the form that writes it, with its rules. */
export const savedAddressSchema = z.object({
  name: line,
  street: line,
  city: line,
  county: line,
})

/** An order as the server writes it (F6); the browser only reads it. */
export const orderSchema = z.object({
  uid: z.string().check(z.minLength(1)),
  status: z.enum(ORDER_STATUSES),
  totalBani: z.int().check(z.nonnegative()),
  createdAt: z.iso.datetime(),
})
