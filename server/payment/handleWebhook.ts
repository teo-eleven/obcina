import type Stripe from 'stripe'
import { answer } from '../http/answer'
import { logFailure } from '../http/logFailure'
import { readLimited } from '../http/readLimited'
import { SignatureError } from './stripeEvent'

/** Stripe's events are a few KB; anything much larger isn't one, and isn't read. */
export const MAX_EVENT_BYTES = 256 * 1024

/** The events that change an order. Any other is acknowledged and left alone. */
const ORDER_EVENTS: ReadonlySet<string> = new Set([
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded',
  'checkout.session.async_payment_failed',
  'checkout.session.expired',
])

export interface WebhookDeps {
  readonly readEvent: (body: string, signature: string | null) => Promise<Stripe.Event>
  readonly applyEvent: (event: Stripe.Event) => Promise<void>
}

/**
 * `POST /api/webhook`, called by Stripe. Nothing in the request is believed before its signature is
 * checked. Any answer but 2xx makes Stripe send the event again later, so a failure of ours is a 500.
 */
export async function handleWebhook(request: Request, deps: WebhookDeps): Promise<Response> {
  try {
    const body = await readLimited(request, MAX_EVENT_BYTES)
    if (body === null) return answer({ error: 'too-large' }, 413)
    const event = await deps.readEvent(body, request.headers.get('stripe-signature'))
    // This shop runs in test mode only (ADR 0002): a real payment never touches its orders.
    if (!event.livemode && ORDER_EVENTS.has(event.type)) await deps.applyEvent(event)
    return answer({ received: true }, 200)
  } catch (error) {
    // Logged too: when it happens to every event, our own STRIPE_WEBHOOK_SECRET is the wrong one.
    logFailure('Webhook', error)
    if (error instanceof SignatureError) return answer({ error: 'bad-signature' }, 400)
    return answer({ error: 'server-error' }, 500)
  }
}
