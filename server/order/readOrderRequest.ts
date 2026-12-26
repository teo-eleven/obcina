import { z } from 'zod/mini'
import { ADDRESS_SLOTS, MAX_CART_LINES, MAX_LINE_QUANTITY } from '../../src/constants'
import { slugSchema } from '../../src/schemas'
import type { AddressSlot, Cart } from '../../src/types'
import { OrderError } from './OrderError'

/** What the checkout page sends: the server looks up everything else. */
export interface OrderRequest {
  /** Made once per checkout, so a retry finds the order already placed. */
  readonly requestId: string
  readonly addressId: AddressSlot
  readonly lines: Cart
}

/** A full 50-line order is under 6 KB of JSON; nothing larger is read. */
export const MAX_ORDER_BODY_BYTES = 8192

// Strict: a price, a total or any other field is a request the shop never sends, so it is refused
// instead of being quietly dropped. Prices come only from Firestore.
const orderRequestSchema = z.strictObject({
  requestId: z.uuid(),
  addressId: z.enum(ADDRESS_SLOTS),
  lines: z
    .array(
      z.strictObject({
        productId: slugSchema,
        quantity: z.int().check(z.gte(1), z.lte(MAX_LINE_QUANTITY)),
      }),
    )
    .check(
      z.minLength(1),
      z.maxLength(MAX_CART_LINES),
      z.refine((lines) => new Set(lines.map((line) => line.productId)).size === lines.length),
    ),
})

/** The body as text, counted while it arrives: Content-Length is only what the client claims. */
async function readLimited(request: Request): Promise<string> {
  if (!request.body) return ''
  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let size = 0
  let text = ''
  for (;;) {
    // A buyer who closes the page mid-request is not a server error.
    const { done, value } = await reader.read().catch(() => {
      throw new OrderError('invalid-request')
    })
    if (done) return text + decoder.decode()
    size += value.byteLength
    if (size > MAX_ORDER_BODY_BYTES) {
      await reader.cancel()
      throw new OrderError('too-large')
    }
    text += decoder.decode(value, { stream: true })
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    throw new OrderError('invalid-request')
  }
}

/** An order request, checked again on the server. The body is never logged. */
export async function readOrderRequest(request: Request): Promise<OrderRequest> {
  const result = orderRequestSchema.safeParse(parseJson(await readLimited(request)))
  if (!result.success) throw new OrderError('invalid-request')
  return result.data
}
