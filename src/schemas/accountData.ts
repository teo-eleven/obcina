// The shopper's orders read from Firestore (5.3), checked at the boundary like products: a
// malformed document is dropped, never shown half-broken. Addresses have their own schema (address.ts).
import { z } from 'zod/mini'
import { ORDER_STATUSES } from '../constants'

/** An order as the server writes it (F6); the browser only reads it. */
export const orderSchema = z.object({
  uid: z.string().check(z.minLength(1)),
  status: z.enum(ORDER_STATUSES),
  totalBani: z.int().check(z.nonnegative()),
  createdAt: z.iso.datetime(),
})
