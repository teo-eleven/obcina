import Stripe from 'stripe'
import { ConfigError } from '../ConfigError'

/** No spaces or line breaks: one pasted along would make every real event look forged. */
const SECRET_PATTERN = /^whsec_\S+$/

/** The message did not come from Stripe, was changed on the way, or is too old. */
export class SignatureError extends Error {
  constructor() {
    super('The Stripe signature is not valid')
    this.name = 'SignatureError'
  }
}

/**
 * The event in a webhook request, once Stripe's signature proves it is theirs. `body` must be the
 * exact text received: parsing it first and writing it back would break the signature. Stripe's
 * library also refuses a signature older than five minutes, so a copied request can't be replayed.
 */
export async function readStripeEvent(
  body: string,
  signature: string | null,
  secret: string | undefined = process.env.STRIPE_WEBHOOK_SECRET,
): Promise<Stripe.Event> {
  if (!secret || !SECRET_PATTERN.test(secret)) {
    throw new ConfigError('STRIPE_WEBHOOK_SECRET must be a whsec_ secret')
  }
  if (!signature) throw new SignatureError()
  try {
    return await Stripe.webhooks.constructEventAsync(body, signature, secret)
  } catch (error) {
    // Any other failure is ours, and Stripe must send the event again.
    if (!(error instanceof Stripe.errors.StripeSignatureVerificationError)) throw error
    throw new SignatureError()
  }
}
