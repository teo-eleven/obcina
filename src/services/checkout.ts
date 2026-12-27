import { cashOrderSchema, checkoutPageSchema, checkoutRefusalSchema } from '../schemas'
import type { OrderRequest } from '../types'
import { CheckoutError } from '../utils'
import { currentIdToken } from './auth'

const TIMEOUT_MS = 30_000

async function post(request: OrderRequest, token: string): Promise<Response> {
  const { requestId, addressId, payment } = request
  const lines = request.lines.map(({ productId, quantity }) => ({ productId, quantity }))
  try {
    return await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ requestId, addressId, payment, lines }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    throw new CheckoutError('network')
  }
}

/** Sends the order to our server and gives its answer, or throws why it was refused. */
async function sendOrder(request: OrderRequest): Promise<unknown> {
  const response = await post(request, await currentIdToken())
  // An answer that isn't JSON (a crashed function) ends below, as a server error.
  const body: unknown = await response.json().catch(() => null)
  if (response.ok) return body
  const refusal = checkoutRefusalSchema.safeParse(body)
  if (refusal.success) throw new CheckoutError(refusal.data.error, refusal.data.productIds)
  throw new CheckoutError('server-error')
}

/** Places a card order and gives the address of its Stripe page. */
export async function startCheckout(request: OrderRequest): Promise<string> {
  const page = checkoutPageSchema.safeParse(await sendOrder(request))
  if (!page.success) throw new CheckoutError('server-error')
  return page.data.url
}

/** Places an order paid in cash on delivery and gives its id. */
export async function placeCashOrder(request: OrderRequest): Promise<string> {
  const placed = cashOrderSchema.safeParse(await sendOrder(request))
  if (!placed.success) throw new CheckoutError('server-error')
  return placed.data.orderId
}

/** Leaves the shop for the Stripe page. */
export function goToPayment(url: string): void {
  window.location.assign(url)
}
