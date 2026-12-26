import Stripe from 'stripe'
import { ConfigError } from './ConfigError'

/** Stripe, in test mode only: this shop never takes real money (ADR 0002). */
export function stripeClient(key: string | undefined = process.env.STRIPE_SECRET_KEY): Stripe {
  if (!key?.startsWith('sk_test_')) throw new ConfigError('STRIPE_SECRET_KEY must be a test key')
  return new Stripe(key)
}
