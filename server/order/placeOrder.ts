import { createHash } from 'node:crypto'
import type { Firestore } from 'firebase-admin/firestore'
import { ADDRESSES_COLLECTION, ORDERS_COLLECTION, USERS_COLLECTION } from '../../src/constants'
import { addressSchema } from '../../src/schemas'
import { OrderError } from './OrderError'
import { quoteOrder, type OrderQuote } from './quoteOrder'
import { readOrderProducts } from './readOrderProducts'
import type { OrderRequest } from '../../src/types'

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

/** The same buyer, request and contents give the same id, so a double click finds the first order. */
function orderId(uid: string, { requestId, addressId, lines }: OrderRequest): string {
  const contents = lines.map(({ productId, quantity }) => [productId, quantity])
  return createHash('sha256')
    .update(JSON.stringify([uid, requestId, addressId, contents]))
    .digest('hex')
    .slice(0, 40)
}

/**
 * Saves an order as `pending`, priced and checked against the stock as they are now. The stock goes
 * down only when it is paid (PLAN 7.2). Everything is read and written in one transaction.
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
      const order = saved.data() as PlacedOrder & { readonly status: string }
      const age = now.getTime() - Date.parse(order.createdAt)
      if (order.status !== 'pending' && order.status !== 'expired') {
        throw new OrderError('already-paid')
      }
      if (order.status === 'expired' || age > REOPEN_MS) throw new OrderError('order-closed')
      // The address may have been corrected since; Stripe doesn't get it, so its page stays the same.
      transaction.update(orderRef, { address: delivery.data })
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
      status: 'pending',
      address: delivery.data,
      createdAt,
    })
    const { lines, shippingBani, totalBani } = quote
    return { id, createdAt, email, origin, lines, shippingBani, totalBani }
  })
}
