import type { CheckoutErrorCode, CheckoutFailure } from '../types'

/** Why a checkout didn't start, as an error the page can read back with `toCheckoutFailure`. */
export class CheckoutError extends Error implements CheckoutFailure {
  readonly code: CheckoutErrorCode
  readonly productIds: readonly string[]

  constructor(code: CheckoutErrorCode, productIds: readonly string[] = []) {
    super(`Checkout failed: ${code}`)
    this.name = 'CheckoutError'
    this.code = code
    this.productIds = productIds
  }
}

/** Anything else that was thrown counts as our own failure. */
export function toCheckoutFailure(error: unknown): CheckoutFailure {
  if (error instanceof CheckoutError) return { code: error.code, productIds: error.productIds }
  return { code: 'server-error', productIds: [] }
}
