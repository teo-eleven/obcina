import type Stripe from 'stripe'
import type { PaidOutcome } from './markOrderPaid'
import { readClosedOrder } from './readClosedOrder'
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

export interface OrderChanges {
  readonly markPaid: (payment: Payment) => Promise<PaidOutcome>
  readonly markExpired: (orderId: string) => Promise<void>
}

/** Changes the order an event is about. An error thrown here makes Stripe send the event again. */
export async function applyStripeEvent(
  event: Stripe.Event,
  { markPaid, markExpired }: OrderChanges,
): Promise<void> {
  const closedOrder = readClosedOrder(event)
  if (closedOrder) return markExpired(closedOrder)

  const payment = readPayment(event)
  if (!payment) return
  const outcome = await markPaid(payment)
  if (NEEDS_A_PERSON.has(outcome)) {
    console.error(`Payment needs a look (${outcome}):`, event.id, payment.orderId)
  }
}
