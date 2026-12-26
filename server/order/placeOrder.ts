import { createHash } from 'node:crypto'
import type { Firestore } from 'firebase-admin/firestore'
import { z } from 'zod/mini'
import {
  ADDRESSES_COLLECTION,
  ORDER_LIMITS_COLLECTION,
  ORDERS_COLLECTION,
  USERS_COLLECTION,
} from '../../src/constants'
import { addressSchema } from '../../src/schemas'
import { OrderError } from './OrderError'
import { quoteOrder, type OrderQuote } from './quoteOrder'
import { readOrderProducts } from './readOrderProducts'
import type { OrderRequest } from './readOrderRequest'

const MINUTE_MS = 60_000
/** One buyer can start this many orders per window; a retry of the same order doesn't count. */
export const MAX_ORDERS_PER_WINDOW = 10
const WINDOW_MS = 10 * MINUTE_MS
/** After this an order isn't reopened: its Stripe page (open for an hour) could close meanwhile. */
const REOPEN_MS = 25 * MINUTE_MS

/** A saved order, with what its payment page needs. */
export type PlacedOrder = Pick<OrderQuote, 'lines' | 'shippingBani' | 'totalBani'> & {
  readonly id: string
  readonly createdAt: string
}

const windowSchema = z.object({ startedAt: z.number(), count: z.number() })

/** The same buyer, request and contents give the same id, so a double click finds the first order. */
function orderId(uid: string, { requestId, addressId, lines }: OrderRequest): string {
  const contents = lines.map(({ productId, quantity }) => [productId, quantity])
  return createHash('sha256')
    .update(JSON.stringify([uid, requestId, addressId, contents]))
    .digest('hex')
    .slice(0, 40)
}

/** The buyer's window with one more order in it. */
function countOrder(saved: unknown, now: number): z.infer<typeof windowSchema> {
  const { success, data } = windowSchema.safeParse(saved)
  if (!success || now - data.startedAt >= WINDOW_MS) return { startedAt: now, count: 1 }
  if (data.count >= MAX_ORDERS_PER_WINDOW) throw new OrderError('too-many-orders')
  return { ...data, count: data.count + 1 }
}

/**
 * Saves an order as `pending`, priced and checked against the stock as they are now. The stock goes
 * down only when it is paid (PLAN 7.2). Everything is read and written in one transaction.
 */
export function placeOrder(
  db: Firestore,
  uid: string,
  request: OrderRequest,
  now: Date,
): Promise<PlacedOrder> {
  const id = orderId(uid, request)
  const orderRef = db.collection(ORDERS_COLLECTION).doc(id)
  const limitRef = db.collection(ORDER_LIMITS_COLLECTION).doc(uid)
  const addressRef = db
    .collection(USERS_COLLECTION)
    .doc(uid)
    .collection(ADDRESSES_COLLECTION)
    .doc(request.addressId)

  return db.runTransaction(async (transaction) => {
    const [saved, limit, address] = await transaction.getAll(orderRef, limitRef, addressRef)
    if (saved?.exists) {
      // Written by this function, in this shape.
      const order = saved.data() as PlacedOrder & { readonly status: string }
      const age = now.getTime() - Date.parse(order.createdAt)
      if (order.status !== 'pending' || age > REOPEN_MS) throw new OrderError('order-closed')
      const { createdAt, lines, shippingBani, totalBani } = order
      return { id, createdAt, lines, shippingBani, totalBani }
    }

    const window = countOrder(limit?.data(), now.getTime())
    const delivery = addressSchema.safeParse(address?.data())
    if (!delivery.success) throw new OrderError('unknown-address')
    const slugs = request.lines.map((line) => line.productId)
    const quote = quoteOrder(request.lines, await readOrderProducts(slugs, db, transaction))

    const createdAt = now.toISOString()
    transaction.set(limitRef, window)
    transaction.create(orderRef, {
      ...quote,
      uid,
      status: 'pending',
      address: delivery.data,
      createdAt,
    })
    const { lines, shippingBani, totalBani } = quote
    return { id, createdAt, lines, shippingBani, totalBani }
  })
}
