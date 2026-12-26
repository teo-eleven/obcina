import type Stripe from 'stripe'
import { ORDER_ID_PATTERN } from '../../src/constants'

/**
 * The order whose payment page closed without the money, or null. A refused card isn't such an
 * event: Stripe's page says so and lets the buyer try another, until the page itself expires.
 */
export function readClosedOrder(event: Stripe.Event): string | null {
  if (
    event.type !== 'checkout.session.expired' &&
    event.type !== 'checkout.session.async_payment_failed'
  ) {
    return null
  }
  const orderId = event.data.object.metadata?.orderId
  return orderId && ORDER_ID_PATTERN.test(orderId) ? orderId : null
}
