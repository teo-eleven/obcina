import { checkoutPageSchema, checkoutRefusalSchema } from '../schemas'
import type { OrderRequest } from '../types'
import { CheckoutError } from '../utils'
import { currentIdToken } from './auth'

const TIMEOUT_MS = 30_000

async function post(request: OrderRequest, token: string): Promise<Response> {
  const lines = request.lines.map(({ productId, quantity }) => ({ productId, quantity }))
  try {
    return await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ requestId: request.requestId, addressId: request.addressId, lines }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    throw new CheckoutError('network')
  }
}

/** Places the order on our server and gives the address of its Stripe page. */
export async function startCheckout(request: OrderRequest): Promise<string> {
  const response = await post(request, await currentIdToken())
  // An answer that isn't JSON (a crashed function) ends below, as a server error.
  const body: unknown = await response.json().catch(() => null)
  const page = checkoutPageSchema.safeParse(body)
  if (response.ok && page.success) return page.data.url
  const refusal = checkoutRefusalSchema.safeParse(body)
  if (refusal.success) throw new CheckoutError(refusal.data.error, refusal.data.productIds)
  throw new CheckoutError('server-error')
}

/** Leaves the shop for the Stripe page. */
export function goToPayment(url: string): void {
  window.location.assign(url)
}
