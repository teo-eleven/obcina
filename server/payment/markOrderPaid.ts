import type { Firestore } from 'firebase-admin/firestore'
import { CURRENCY, ORDERS_COLLECTION, PRODUCTS_COLLECTION } from '../../src/constants'
import type { Cart, OrderStatus } from '../../src/types'
import type { Payment } from './readPayment'

/** What the server saved with the order (server/order/placeOrder.ts), as needed here. */
interface SavedOrder {
  readonly status: OrderStatus
  readonly totalBani: number
  readonly stockNeeded: Cart
}

export type PaidOutcome =
  'paid' | 'paid-out-of-stock' | 'already-paid' | 'unknown-order' | 'wrong-amount'

/**
 * Marks the order paid and takes its products off the shelves, in one transaction. Only an order
 * not paid yet is changed, so the same event sent twice, or two events for one payment, lower the
 * stock once. The money is already taken: if somebody else paid for the last jar first, the stock
 * stops at 0 and the order is paid all the same, marked `isOutOfStock`.
 */
export function markOrderPaid(db: Firestore, payment: Payment, now: Date): Promise<PaidOutcome> {
  const orderRef = db.collection(ORDERS_COLLECTION).doc(payment.orderId)
  return db.runTransaction(async (transaction) => {
    const saved = await transaction.get(orderRef)
    if (!saved.exists || !saved.updateTime) return 'unknown-order'
    const { status, totalBani, stockNeeded } = saved.data() as SavedOrder
    // `expired` too: a payment made in the last second can be reported after the expiry.
    if (status !== 'pending' && status !== 'expired') return 'already-paid'
    if (payment.amountBani !== totalBani || payment.currency !== CURRENCY) return 'wrong-amount'

    const products = db.collection(PRODUCTS_COLLECTION)
    const shelves = await transaction.getAll(
      ...stockNeeded.map(({ productId }) => products.doc(productId)),
    )
    const left = shelves.map((shelf, i) => {
      const stock: unknown = shelf.get('stock')
      return (typeof stock === 'number' ? stock : 0) - (stockNeeded[i]?.quantity ?? 0)
    })
    shelves.forEach((shelf, i) => {
      // A product taken out of the catalogue since has no shelf left to change.
      if (shelf.exists) transaction.update(shelf.ref, { stock: Math.max(0, left[i] ?? 0) })
    })
    const isOutOfStock = left.some((stock) => stock < 0)
    // Only a backstop: the transaction already keeps what it read from changing. Were that ever to
    // fail, nothing here is written, and Stripe sends the event again.
    transaction.update(
      orderRef,
      {
        status: 'paid',
        paidAt: now.toISOString(),
        paymentId: payment.paymentId,
        isOutOfStock,
      },
      { lastUpdateTime: saved.updateTime },
    )
    return isOutOfStock ? 'paid-out-of-stock' : 'paid'
  })
}
