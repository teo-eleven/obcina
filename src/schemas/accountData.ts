// The shopper's orders read from Firestore (5.3), checked at the boundary like products: a
// malformed document is dropped, never shown half-broken. Addresses have their own schema (address.ts).
import { z } from 'zod/mini'
import { ORDER_STATUSES, PAYMENT_METHODS } from '../constants'
import { addressSchema } from './address'

/** An order as the server writes it (F6); the browser only reads it. */
export const orderSchema = z.object({
  uid: z.string().check(z.minLength(1)),
  status: z.enum(ORDER_STATUSES),
  totalBani: z.int().check(z.nonnegative()),
  createdAt: z.iso.datetime(),
  /** Paid, but somebody else paid for the last jar first (PLAN 7.2). */
  isOutOfStock: z.optional(z.boolean()),
})

/** One order with what was bought, as it was priced when it was placed. */
export const orderDetailsSchema = z.extend(orderSchema, {
  /** Missing on orders placed before there was a choice: those are by card. */
  payment: z.catch(z.optional(z.enum(PAYMENT_METHODS)), undefined),
  shippingBani: z.int().check(z.nonnegative()),
  /** Where it goes. Unreadable or missing, the rest of the order is still shown. */
  address: z.catch(z.optional(addressSchema), undefined),
  lines: z.array(
    z.object({
      productId: z.string(),
      name: z.string(),
      priceBani: z.int().check(z.nonnegative()),
      quantity: z.int().check(z.positive()),
    }),
  ),
})
