import { createHash } from 'node:crypto'
import { FieldValue, type Firestore } from 'firebase-admin/firestore'
import {
  ADDRESSES_COLLECTION,
  ORDERS_COLLECTION,
  PRODUCTS_COLLECTION,
  USERS_COLLECTION,
} from '../../src/constants'
import { addressSchema } from '../../src/schemas'
import { OrderError } from './OrderError'
import { quoteOrder, type OrderQuote } from './quoteOrder'
import { readOrderProducts } from './readOrderProducts'
import type { OrderRequest, OrderStatus } from '../../src/types'

const MINUTE_MS = 60_000
/** After this an order isn't reopened: its Stripe page (open for an hour) could close meanwhile. */
const REOPEN_MS = 25 * MINUTE_MS

/** Who is buying, and the address of the shop they are on. */
export interface Buyer {
  readonly uid: string
  readonly email: string | null
  readonly origin: string
}

/** A saved order, with what its payment page needs. */
export type PlacedOrder = Pick<OrderQuote, 'lines' | 'shippingBani' | 'totalBani'> &
  Pick<Buyer, 'email' | 'origin'> & {
    readonly id: string
    readonly createdAt: string
  }

type SavedOrder = PlacedOrder & { readonly status: OrderStatus }

/**
 * The same buyer, request and contents give the same id, so a double click finds the first order. In
 * cash the contents don't count: an order whose answer was lost is already placed, so a retry must
 * find it even if the cart or the address changed since.
 */
function orderId(uid: string, { requestId, addressId, payment, lines }: OrderRequest): string {
  const contents =
    payment === 'cash' ? [] : [addressId, ...lines.map((line) => [line.productId, line.quantity])]
  return createHash('sha256')
    .update(JSON.stringify([uid, requestId, payment, contents]))
    .digest('hex')
    .slice(0, 40)
}

/** Refuses to open the payment page of a card order that can't be paid any more. */
function assertPayable(order: SavedOrder, now: Date): void {
  if (order.status !== 'pending' && order.status !== 'expired') throw new OrderError('already-paid')
  const age = now.getTime() - Date.parse(order.createdAt)
  if (order.status === 'expired' || age > REOPEN_MS) throw new OrderError('order-closed')
}

/**
 * Saves an order, priced and checked against the stock as they are now, in one transaction. By card
 * it is `pending` and the stock goes down only when it is paid (PLAN 7.2). In cash nothing confirms
 * it later, so it is `placed` and takes its stock here; asked again, it is found, not placed twice.
 */
export function placeOrder(
  db: Firestore,
  buyer: Buyer,
  request: OrderRequest,
  now: Date,
): Promise<PlacedOrder> {
  const { uid, email, origin } = buyer
  const id = orderId(uid, request)
  const orderRef = db.collection(ORDERS_COLLECTION).doc(id)
  const addressRef = db
    .collection(USERS_COLLECTION)
    .doc(uid)
    .collection(ADDRESSES_COLLECTION)
    .doc(request.addressId)

  return db.runTransaction(async (transaction) => {
    const [saved, address] = await transaction.getAll(orderRef, addressRef)
    const delivery = addressSchema.safeParse(address?.data())
    if (!delivery.success) throw new OrderError('unknown-address')

    if (saved?.exists) {
      // Written by this function, in this shape.
      const order = saved.data() as SavedOrder
      if (request.payment === 'card') assertPayable(order, now)
      // The address may have been corrected since; Stripe doesn't get it, so its page stays the same.
      if (order.status === 'pending' || order.status === 'placed') {
        transaction.update(orderRef, { address: delivery.data })
      }
      return {
        id,
        createdAt: order.createdAt,
        email: order.email,
        origin: order.origin,
        lines: order.lines,
        shippingBani: order.shippingBani,
        totalBani: order.totalBani,
      }
    }

    const slugs = request.lines.map((line) => line.productId)
    const quote = quoteOrder(request.lines, await readOrderProducts(slugs, db, transaction))

    const createdAt = now.toISOString()
    transaction.create(orderRef, {
      ...quote,
      uid,
      email,
      origin,
      payment: request.payment,
      status: request.payment === 'cash' ? 'placed' : 'pending',
      address: delivery.data,
      createdAt,
    })
    if (request.payment === 'cash') {
      // Checked by quoteOrder against what this transaction read, so no stock goes below 0.
      for (const { productId, quantity } of quote.stockNeeded) {
        const shelf = db.collection(PRODUCTS_COLLECTION).doc(productId)
        transaction.update(shelf, { stock: FieldValue.increment(-quantity) })
      }
    }
    const { lines, shippingBani, totalBani } = quote
    return { id, createdAt, email, origin, lines, shippingBani, totalBani }
  })
}
