import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { adminApp } from './firebaseAdmin'
import { countAttempt } from './order/countAttempt'
import { handleCheckout } from './order/handleCheckout'
import { openPaymentPage } from './order/paymentPage'
import { placeOrder } from './order/placeOrder'
import { markOrderExpired } from './payment/markOrderExpired'
import { stripeClient } from './stripe'

export function POST(request: Request): Promise<Response> {
  return handleCheckout(request, {
    env: process.env,
    verifyToken: async (token) => getAuth(adminApp()).verifyIdToken(token),
    place: async (buyer, order) => {
      // Without a usable key, fail before an order is saved. Cash orders don't need Stripe.
      if (order.payment === 'card') stripeClient()
      const db = getFirestore(adminApp())
      const now = new Date()
      await countAttempt(db, buyer.uid, now)
      return placeOrder(db, buyer, order, now)
    },
    paymentUrl: (order) => openPaymentPage(stripeClient(), order),
    close: (orderId) => markOrderExpired(getFirestore(adminApp()), orderId, new Date()),
  })
}
