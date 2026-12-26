// What POST /api/checkout answers, checked before the browser acts on it.
import { z } from 'zod/mini'
import { ORDER_ERROR_CODES } from '../constants'

/** Only Stripe's own payment page: the buyer is about to type a card number there. */
export const checkoutPageSchema = z.object({
  url: z.string().check(z.startsWith('https://checkout.stripe.com/')),
})

export const checkoutRefusalSchema = z.object({
  error: z.enum(ORDER_ERROR_CODES),
  productIds: z.array(z.string()),
})
