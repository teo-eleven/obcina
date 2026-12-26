import type Stripe from 'stripe'
import { ORDER_ID_PATTERN } from '../../src/constants'

/** A payment Stripe confirms for one of our orders. */
export interface Payment {
  readonly orderId: string
  readonly amountBani: number
  readonly currency: string
  readonly paymentId: string | null
}

/**
 * The payment an event confirms, or null when it confirms none: another kind of event, a page
 * finished with a payment method still waiting for its money, or a page that isn't for an order.
 */
export function readPayment(event: Stripe.Event): Payment | null {
  if (
    event.type !== 'checkout.session.completed' &&
    event.type !== 'checkout.session.async_payment_succeeded'
  ) {
    return null
  }
  const session = event.data.object
  const orderId = session.metadata?.orderId
  if (session.payment_status !== 'paid' || !orderId || !ORDER_ID_PATTERN.test(orderId)) return null
  const { payment_intent: intent } = session
  return {
    orderId,
    amountBani: session.amount_total ?? 0,
    currency: session.currency ?? '',
    paymentId: typeof intent === 'string' ? intent : (intent?.id ?? null),
  }
}
