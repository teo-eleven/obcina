import { handleWebhook } from './payment/handleWebhook'
import { readStripeEvent } from './payment/stripeEvent'

export function POST(request: Request): Promise<Response> {
  return handleWebhook(request, {
    readEvent: readStripeEvent,
    // PLAN 7.2 changes the order here. Until then the event is refused, and the webhook must not
    // be registered in Stripe: in test mode it retries only a few times.
    applyEvent: () => Promise.reject(new Error('Orders are not updated yet')),
  })
}
