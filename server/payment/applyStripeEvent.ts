import type Stripe from 'stripe'
import type { PaidOutcome } from './markOrderPaid'
import { readPayment, type Payment } from './readPayment'

/**
 * Money arrived, but the order can't simply be sent: the shop writes to the buyer or pays back.
 * Another delivery of the event would change nothing, so Stripe isn't asked for one. Logged by ids
 * only, no buyer details.
 */
const NEEDS_A_PERSON: ReadonlySet<PaidOutcome> = new Set([
  'paid-out-of-stock',
  'unknown-order',
  'wrong-amount',
])

/** Changes the order an event is about. An error thrown here makes Stripe send the event again. */
export async function applyStripeEvent(
  event: Stripe.Event,
  markPaid: (payment: Payment) => Promise<PaidOutcome>,
): Promise<void> {
  const payment = readPayment(event)
  if (!payment) return
  const outcome = await markPaid(payment)
  if (NEEDS_A_PERSON.has(outcome)) {
    console.error(`Payment needs a look (${outcome}):`, event.id, payment.orderId)
  }
}
