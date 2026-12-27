import { z } from 'zod/mini'
import {
  ADDRESS_SLOTS,
  MAX_CART_LINES,
  MAX_LINE_QUANTITY,
  PAYMENT_METHODS,
} from '../../src/constants'
import { slugSchema } from '../../src/schemas'
import type { OrderRequest } from '../../src/types'
import { readLimited } from '../http/readLimited'
import { OrderError } from './OrderError'

/** A full 50-line order is under 6 KB of JSON; nothing larger is read. */
export const MAX_ORDER_BODY_BYTES = 8192

// Strict: a price, a total or any other field is a request the shop never sends, so it is refused
// instead of being quietly dropped. Prices come only from Firestore.
const orderRequestSchema = z.strictObject({
  requestId: z.uuid(),
  addressId: z.enum(ADDRESS_SLOTS),
  payment: z.enum(PAYMENT_METHODS),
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

async function readBody(request: Request): Promise<string> {
  // A buyer who closes the page mid-request is not a server error.
  const text = await readLimited(request, MAX_ORDER_BODY_BYTES).catch(() => {
    throw new OrderError('invalid-request')
  })
  if (text === null) throw new OrderError('too-large')
  return text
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
  const result = orderRequestSchema.safeParse(parseJson(await readBody(request)))
  if (!result.success) throw new OrderError('invalid-request')
  return result.data
}
